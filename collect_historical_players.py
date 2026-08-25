#!/usr/bin/env python3
"""Collect historical player/club links for the Footy Tic-Tac-Toe database.

The supplied transfermarkt-datasets snapshot contains transfer-history exports
only for a subset of its players.  Transfermarkt's club ``all transfers`` page
is much cheaper to collect than one request per player and also exposes older
players that are not present in the 2012+ match snapshot.

Only player links in the first ``td.hauptlink`` cell of transfer-table rows are
accepted.  Navigation, sidebar and recommendation profile links are therefore
not accidentally assigned to the club whose page is being processed.
"""

from __future__ import annotations

import argparse
import html
import json
import os
import re
import sys
import threading
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Sequence

import requests
from tqdm import tqdm


BASE_URL = "https://www.transfermarkt.co.uk/x/alletransfers/verein/{club_id}"
USER_AGENT = "Footy-Tic-Tac-Toe/3.0 (local historical data builder)"
PLAYER_HREF = re.compile(r"/profil/spieler/(\d+)(?:[/?#]|$)", re.IGNORECASE)


def clean_text(value: Any) -> str:
    if value is None:
        return ""
    return re.sub(r"\s+", " ", html.unescape(str(value))).strip()


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def write_json_atomic(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    with temporary.open("w", encoding="utf-8", newline="\n") as handle:
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"))
        handle.write("\n")
    os.replace(temporary, path)


class TransferTableParser(HTMLParser):
    """Extract profile IDs/names from first player cells in transfer rows."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.tbody_depth = 0
        self.in_row = False
        self.cell_index = 0
        self.player_cell = False
        self.active_player: tuple[int, str, list[str]] | None = None
        self.players: dict[int, str] = {}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if tag == "tbody":
            self.tbody_depth += 1
            return
        if tag == "tr" and self.tbody_depth:
            self.in_row = True
            self.cell_index = 0
            return
        if tag == "td" and self.in_row:
            self.cell_index += 1
            classes = set((attributes.get("class") or "").split())
            self.player_cell = self.cell_index == 1 and "hauptlink" in classes
            return
        if tag != "a" or not self.player_cell:
            return
        match = PLAYER_HREF.search(attributes.get("href") or "")
        if not match:
            return
        player_id = int(match.group(1))
        self.active_player = (player_id, clean_text(attributes.get("title")), [])

    def handle_data(self, data: str) -> None:
        if self.active_player is not None:
            self.active_player[2].append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self.active_player is not None:
            player_id, title, parts = self.active_player
            name = title or clean_text("".join(parts))
            if name:
                self.players[player_id] = name
            self.active_player = None
            return
        if tag == "td" and self.in_row:
            self.player_cell = False
            self.active_player = None
            return
        if tag == "tr" and self.in_row:
            self.in_row = False
            self.player_cell = False
            self.active_player = None
            return
        if tag == "tbody" and self.tbody_depth:
            self.tbody_depth -= 1


def parse_transfer_page(page: str) -> dict[int, str]:
    parser = TransferTableParser()
    parser.feed(page)
    parser.close()
    return parser.players


class RateLimiter:
    def __init__(self, interval: float) -> None:
        self.interval = max(0.0, interval)
        self.lock = threading.Lock()
        self.next_request = 0.0

    def wait(self) -> None:
        if not self.interval:
            return
        with self.lock:
            now = time.monotonic()
            pause = max(0.0, self.next_request - now)
            self.next_request = max(now, self.next_request) + self.interval
        if pause:
            time.sleep(pause)


_thread_state = threading.local()


def session_for_thread() -> requests.Session:
    session = getattr(_thread_state, "session", None)
    if session is None:
        session = requests.Session()
        session.headers.update(
            {
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml",
                "Accept-Language": "en-GB,en;q=0.8",
            }
        )
        _thread_state.session = session
    return session


def valid_cached_payload(payload: Any, club_id: int) -> bool:
    return (
        isinstance(payload, dict)
        and payload.get("club_id") == str(club_id)
        and isinstance(payload.get("players"), list)
        and all(
            isinstance(item, dict)
            and str(item.get("id", "")).isdigit()
            and clean_text(item.get("name"))
            for item in payload["players"]
        )
    )


def collect_club(
    club: dict[str, Any],
    cache_directory: Path,
    limiter: RateLimiter,
    refresh: bool,
    timeout: float,
    retries: int,
) -> dict[str, Any]:
    club_id = int(club["id"])
    cache_path = cache_directory / f"{club_id}.json"
    if cache_path.exists() and not refresh:
        try:
            cached = json.loads(cache_path.read_text(encoding="utf-8"))
            if valid_cached_payload(cached, club_id):
                cached["cached"] = True
                return cached
        except (OSError, UnicodeError, json.JSONDecodeError):
            pass

    url = BASE_URL.format(club_id=club_id)
    last_error: Exception | None = None
    for attempt in range(1, retries + 1):
        limiter.wait()
        try:
            response = session_for_thread().get(url, timeout=(15, timeout))
            if response.status_code == 429:
                retry_after = response.headers.get("Retry-After", "")
                try:
                    pause = max(float(retry_after), attempt * 3.0)
                except ValueError:
                    pause = attempt * 3.0
                time.sleep(min(pause, 60.0))
                continue
            if response.status_code >= 500:
                raise requests.HTTPError(f"HTTP {response.status_code}", response=response)
            response.raise_for_status()
            response.encoding = "utf-8"
            players = parse_transfer_page(response.text)
            if not players:
                raise RuntimeError("transfer tablosunda oyuncu bağlantısı bulunamadı")
            payload = {
                "club_id": str(club_id),
                "club_name": clean_text(club.get("name")),
                "source_url": str(response.url),
                "fetched_at": utc_now(),
                "players": [
                    {"id": str(player_id), "name": players[player_id]}
                    for player_id in sorted(players)
                ],
            }
            write_json_atomic(cache_path, payload)
            payload["cached"] = False
            return payload
        except (requests.RequestException, RuntimeError) as error:
            last_error = error
            if attempt < retries:
                time.sleep(min(2 ** attempt, 20))
    raise RuntimeError(f"{club_id} {club.get('name', '')}: {last_error}")


def load_teams(path: Path) -> list[dict[str, Any]]:
    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, list):
        raise RuntimeError(f"Takım JSON dizisi değil: {path}")
    teams: list[dict[str, Any]] = []
    seen: set[int] = set()
    for item in payload:
        if not isinstance(item, dict) or not str(item.get("id", "")).isdigit():
            raise RuntimeError(f"Geçersiz takım kaydı: {item!r}")
        club_id = int(item["id"])
        if club_id in seen:
            raise RuntimeError(f"Tekrarlanan takım ID: {club_id}")
        seen.add(club_id)
        teams.append(item)
    if not teams:
        raise RuntimeError("Takım listesi boş.")
    return teams


def build_history(club_payloads: list[dict[str, Any]], target_ids: set[int]) -> dict[str, Any]:
    names: dict[int, Counter[str]] = defaultdict(Counter)
    teams_by_player: dict[int, set[int]] = defaultdict(set)
    association_count = 0
    for payload in club_payloads:
        club_id = int(payload["club_id"])
        if club_id not in target_ids:
            raise RuntimeError(f"Önbellekte hedef dışı kulüp var: {club_id}")
        for player in payload["players"]:
            player_id = int(player["id"])
            name = clean_text(player["name"])
            if club_id not in teams_by_player[player_id]:
                association_count += 1
            teams_by_player[player_id].add(club_id)
            names[player_id][name] += 1

    players = []
    for player_id in sorted(teams_by_player):
        # Highest frequency wins; the secondary keys make ties deterministic.
        name = min(names[player_id], key=lambda item: (-names[player_id][item], -len(item), item.casefold()))
        players.append(
            {
                "id": str(player_id),
                "name": name,
                "teams": [str(club_id) for club_id in sorted(teams_by_player[player_id])],
            }
        )
    return {
        "schema_version": 1,
        "source": "Transfermarkt club all-transfers pages",
        "generated_at": utc_now(),
        "club_count": len(club_payloads),
        "player_count": len(players),
        "association_count": association_count,
        "multi_target_player_count": sum(len(item["teams"]) >= 2 for item in players),
        "players": players,
    }


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--teams", type=Path, default=Path("teams.json"))
    parser.add_argument("--output", type=Path, default=Path("historical_player_clubs.json"))
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=Path(".transfermarkt_source/club_transfer_history"),
    )
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--delay", type=float, default=0.25, help="İstek başlangıçları arasındaki global saniye")
    parser.add_argument("--timeout", type=float, default=60.0)
    parser.add_argument("--retries", type=int, default=5)
    parser.add_argument("--refresh", action="store_true")
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    if args.workers < 1 or args.retries < 1:
        raise RuntimeError("workers ve retries en az 1 olmalı.")
    teams = load_teams(args.teams)
    target_ids = {int(team["id"]) for team in teams}
    args.cache_dir.mkdir(parents=True, exist_ok=True)
    limiter = RateLimiter(args.delay)
    results: list[dict[str, Any]] = []
    failures: list[str] = []

    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = {
            executor.submit(
                collect_club,
                team,
                args.cache_dir,
                limiter,
                args.refresh,
                args.timeout,
                args.retries,
            ): team
            for team in teams
        }
        with tqdm(total=len(futures), desc="Tarihsel kulüp sayfaları", unit=" kulüp") as progress:
            for future in as_completed(futures):
                team = futures[future]
                try:
                    results.append(future.result())
                except Exception as error:  # noqa: BLE001 - report every failed club together
                    failures.append(f"{team['id']} {team.get('name', '')}: {error}")
                progress.update(1)

    if failures:
        details = "\n  - ".join(failures)
        raise RuntimeError(f"{len(failures)} kulüp indirilemedi:\n  - {details}")
    results.sort(key=lambda item: int(item["club_id"]))
    output = build_history(results, target_ids)
    write_json_atomic(args.output, output)
    cached_count = sum(bool(item.get("cached")) for item in results)
    print("\nTamamlandı")
    print(f"  Kulüp:                    {output['club_count']:,}")
    print(f"  Benzersiz oyuncu:         {output['player_count']:,}")
    print(f"  Oyuncu-kulüp bağlantısı:  {output['association_count']:,}")
    print(f"  En az iki hedef kulüp:    {output['multi_target_player_count']:,}")
    print(f"  Önbellekten okunan:       {cached_count:,}")
    print(f"  Çıktı:                    {args.output}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("\nİşlem kullanıcı tarafından durduruldu.", file=sys.stderr)
        raise SystemExit(130)
