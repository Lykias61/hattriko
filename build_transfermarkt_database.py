#!/usr/bin/env python3
"""Build the Footy Tic-Tac-Toe data files from transfermarkt-datasets.

The repository ZIP supplied with this project contains DVC pointers rather than
the large tables themselves.  Its README publishes a ready-to-query DuckDB
snapshot; this script downloads that snapshot when necessary and converts it to:

* players.sqlite: all source players and transfers plus game associations
* players.json: browser-friendly players associated with the six target leagues
* teams.json: current-season clubs in those six leagues plus every Turkish club
  represented in the source (historical Turkish clubs are Turkey-mode only)
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import os
import re
import sqlite3
import sys
import unicodedata
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable, Iterator, Sequence

import duckdb
import requests
from tqdm import tqdm


SOURCE_URL = (
    "https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/"
    "data/transfermarkt-datasets.duckdb"
)
USER_AGENT = "Footy-Tic-Tac-Toe/2.0 (local dataset builder)"
TARGET_COMPETITIONS = {
    "GB1": "Premier League",
    "ES1": "La Liga",
    "IT1": "Serie A",
    "L1": "Bundesliga",
    "FR1": "Ligue 1",
    "TR1": "Süper Lig",
}

# TFF's official 2026-2027 fixture list is the live source for the dedicated
# 18-club Süper Lig mode.  Two promoted clubs are newer than the supplied
# DuckDB's top-flight club catalog, so they are added as current-mode-only
# supplemental clubs.  The 43-club Gurme pool remains the supplied DB's TR1
# history exactly as requested.
CURRENT_TURKISH_SEASON = "2026-2027"
CURRENT_TURKISH_SOURCE = "https://www.tff.org/default.aspx?pageID=198"
CURRENT_TURKISH_CLUB_IDS = frozenset(
    {
        36, 114, 120, 126, 141, 152, 449, 820, 1467,
        2293, 2832, 39722, 6890, 7160, 10484, 11282,
        12382, 37951,
    }
)
CURRENT_ONLY_SUPPLEMENTAL_CLUBS: dict[int, dict[str, str]] = {
    12382: {
        "code": "amed-sk",
        "name": "Amed SK",
        "url": "https://www.transfermarkt.co.uk/amed-sk/startseite/verein/12382",
    },
    37951: {
        "code": "corum-fk",
        "name": "Çorum FK",
        "url": "https://www.transfermarkt.co.uk/corum-fk/startseite/verein/37951",
    },
}

# Transfermarkt occasionally exposes legal/corporate club names.  IDs are
# stable, so aliases do not depend on spelling or language changes upstream.
CLUB_ALIASES = {
    5: "AC Milan",
    11: "Arsenal",
    12: "Roma",
    13: "Atlético Madrid",
    27: "Bayern Munich",
    31: "Liverpool",
    36: "Fenerbahçe",
    46: "Inter",
    114: "Beşiktaş",
    120: "Kocaelispor",
    126: "Çaykur Rizespor",
    131: "Barcelona",
    141: "Galatasaray",
    281: "Manchester City",
    398: "Lazio",
    418: "Real Madrid",
    430: "Fiorentina",
    506: "Juventus",
    524: "Gaziantepspor",
    583: "Paris Saint-Germain",
    631: "Chelsea",
    800: "Atalanta",
    820: "Gençlerbirliği",
    868: "MKE Ankaragücü",
    985: "Manchester United",
    1025: "Bologna",
    1041: "Lyon",
    1467: "Göztepe",
    6195: "Napoli",
    6646: "Fatih Karagümrük",
    6890: "İstanbul Başakşehir",
    7160: "Eyüpspor",
    10484: "Kasımpaşa",
    1506: "Kardemir Karabükspor",
    12382: "Amed SK",
    37951: "Çorum FK",
    24245: "Ümraniyespor",
}

PLAYER_COLUMNS = (
    "player_id",
    "first_name",
    "last_name",
    "name",
    "last_season",
    "current_club_id",
    "player_code",
    "country_of_birth",
    "city_of_birth",
    "country_of_citizenship",
    "date_of_birth",
    "sub_position",
    "position",
    "foot",
    "height_in_cm",
    "contract_expiration_date",
    "agent_name",
    "image_url",
    "international_caps",
    "international_goals",
    "current_national_team_id",
    "url",
    "current_club_domestic_competition_id",
    "current_club_name",
    "market_value_in_eur",
    "highest_market_value_in_eur",
)

POSITION_ABBREVIATIONS = {
    "goalkeeper": "KL",
    "centre-back": "STP",
    "center-back": "STP",
    "left-back": "SLB",
    "right-back": "SĞB",
    "defensive midfield": "DOS",
    "central midfield": "OS",
    "attacking midfield": "OOS",
    "left midfield": "SLK",
    "right midfield": "SĞK",
    "left winger": "SLK",
    "right winger": "SĞK",
    "centre-forward": "SNT",
    "center-forward": "SNT",
    "second striker": "SF",
    "striker": "SNT",
    "forward": "SNT",
}
POSITION_FALLBACKS = {"goalkeeper": "KL", "defender": "STP", "midfield": "OS", "attack": "SNT"}
POSITION_GROUP_OPTIONS = {
    "KL": ("KL",),
    "STP": ("STP", "SLB", "SĞB"), "SLB": ("SLB", "STP", "SĞB"), "SĞB": ("SĞB", "STP", "SLB"),
    "DOS": ("DOS", "OS", "OOS", "SLK", "SĞK"), "OS": ("OS", "OOS", "DOS", "SLK", "SĞK"),
    "OOS": ("OOS", "OS", "DOS", "SLK", "SĞK"), "SLK": ("SLK", "SĞK", "OS", "OOS", "DOS"), "SĞK": ("SĞK", "SLK", "OS", "OOS", "DOS"),
    "SNT": ("SNT", "SF"), "SF": ("SF", "SNT"),
}


def clean_text(value: Any) -> str:
    if value is None:
        return ""
    return re.sub(r"\s+", " ", html.unescape(str(value))).strip()


def search_key(value: Any) -> str:
    text = clean_text(value).casefold().replace("ı", "i").replace("ø", "o")
    text = unicodedata.normalize("NFKD", text)
    text = "".join(char for char in text if not unicodedata.combining(char))
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def position_abbreviation(sub_position: Any, position: Any = None) -> str:
    """Map source positions to the compact Turkish labels used in the UI."""
    sub_key = clean_text(sub_position).casefold()
    position_key = clean_text(position).casefold()
    return POSITION_ABBREVIATIONS.get(sub_key) or POSITION_FALLBACKS.get(position_key) or "OS"


def unique_position_code(code: str, used: set[str]) -> str:
    """Keep duplicate labels unique while using only an allowed position code."""
    return next((candidate for candidate in POSITION_GROUP_OPTIONS.get(code, (code,)) if candidate not in used), code)


def as_int(value: Any) -> int | None:
    try:
        return int(value) if value not in (None, "") else None
    except (TypeError, ValueError):
        return None


def iso_value(value: Any) -> Any:
    return value.isoformat() if hasattr(value, "isoformat") else value


def chunks(cursor: duckdb.DuckDBPyConnection, size: int = 5_000) -> Iterator[list[tuple[Any, ...]]]:
    while True:
        rows = cursor.fetchmany(size)
        if not rows:
            return
        yield rows


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def inspect_archive(path: Path | None) -> dict[str, str]:
    """Validate that the supplied repository archive points to our source."""
    if path is None or not path.exists():
        return {}
    with zipfile.ZipFile(path) as archive:
        readme_name = next(
            (name for name in archive.namelist() if name.count("/") == 1 and name.endswith("README.md")),
            None,
        )
        if not readme_name:
            raise RuntimeError(f"Arşivde kök README.md bulunamadı: {path}")
        readme = archive.read(readme_name).decode("utf-8", errors="replace")
        if SOURCE_URL not in readme:
            raise RuntimeError("Arşiv README'si beklenen Transfermarkt DuckDB bağlantısını içermiyor.")
    return {
        "archive_path": str(path.resolve()),
        "archive_sha256": sha256_file(path),
    }


def download_source(url: str, destination: Path, force: bool = False) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists() and not force:
        print(f"Kaynak hazır: {destination} ({destination.stat().st_size / 1024 / 1024:.1f} MB)")
        return

    partial = destination.with_suffix(destination.suffix + ".part")
    if force and partial.exists():
        partial.unlink()
    downloaded = partial.stat().st_size if partial.exists() else 0
    headers = {"User-Agent": USER_AGENT}
    if downloaded:
        headers["Range"] = f"bytes={downloaded}-"

    with requests.get(url, headers=headers, stream=True, timeout=(20, 180)) as response:
        response.raise_for_status()
        if downloaded and response.status_code != 206:
            downloaded = 0
            partial.unlink(missing_ok=True)
        total = int(response.headers.get("Content-Length", 0)) + downloaded
        mode = "ab" if downloaded else "wb"
        with partial.open(mode) as handle, tqdm(
            total=total or None,
            initial=downloaded,
            unit="B",
            unit_scale=True,
            desc="Transfermarkt DuckDB",
        ) as progress:
            for block in response.iter_content(chunk_size=1024 * 1024):
                if block:
                    handle.write(block)
                    progress.update(len(block))
    os.replace(partial, destination)


def display_name(club_id: int, raw_name: Any, code: Any) -> str:
    if club_id in CLUB_ALIASES:
        return CLUB_ALIASES[club_id]
    name = clean_text(raw_name)
    if name and "�" not in name:
        return name
    words = clean_text(code).replace("-", " ").split()
    acronyms = {"ac", "afc", "as", "ca", "cd", "cf", "fc", "fk", "ogc", "rc", "rcd", "sc", "sd", "sk", "ssc", "sv", "ud", "us", "vfb", "vfl"}
    return " ".join(word.upper() if word in acronyms else word.title() for word in words)


def association_rows(source: duckdb.DuckDBPyConnection) -> list[tuple[Any, ...]]:
    target_list = ", ".join(f"'{item}'" for item in TARGET_COMPETITIONS)
    supplemental_rows = ", ".join(f"({club_id})" for club_id in sorted(CURRENT_ONLY_SUPPLEMENTAL_CLUBS))
    query = f"""
        WITH current_seasons AS (
            SELECT domestic_competition_id,
                   MAX(TRY_CAST(last_season AS INTEGER)) AS last_season
            FROM clubs
            WHERE domestic_competition_id IN ({target_list})
            GROUP BY domestic_competition_id
        ), target_clubs AS (
            SELECT CAST(club_id AS INTEGER) AS club_id
            FROM clubs AS club
            JOIN current_seasons AS season
              ON season.domestic_competition_id = club.domestic_competition_id
            WHERE season.last_season = TRY_CAST(club.last_season AS INTEGER)
               OR club.domestic_competition_id = 'TR1'
            UNION ALL
            SELECT club_id
            FROM (VALUES {supplemental_rows}) AS supplemental(club_id)
        ), events AS (
            SELECT player_id, player_club_id AS club_id, date AS event_date,
                   1 AS appearance_count, 0 AS transfer_count, 0 AS current_count
            FROM appearances
            WHERE player_club_id IN (SELECT club_id FROM target_clubs)
            UNION ALL
            SELECT player_id, from_club_id, transfer_date, 0, 1, 0
            FROM transfers
            WHERE from_club_id IN (SELECT club_id FROM target_clubs)
            UNION ALL
            SELECT player_id, to_club_id, transfer_date, 0, 1, 0
            FROM transfers
            WHERE to_club_id IN (SELECT club_id FROM target_clubs)
            UNION ALL
            SELECT player_id, TRY_CAST(current_club_id AS INTEGER), CAST(NULL AS DATE), 0, 0, 1
            FROM players
            WHERE TRY_CAST(current_club_id AS INTEGER) IN (SELECT club_id FROM target_clubs)
        )
        SELECT player_id, club_id,
               CAST(MIN(event_date) AS VARCHAR) AS first_seen,
               CAST(MAX(event_date) AS VARCHAR) AS last_seen,
               SUM(appearance_count)::INTEGER,
               SUM(transfer_count)::INTEGER,
               SUM(current_count)::INTEGER
        FROM events
        WHERE player_id IS NOT NULL AND club_id IS NOT NULL
        GROUP BY player_id, club_id
        ORDER BY player_id, first_seen NULLS LAST, club_id
    """
    return source.execute(query).fetchall()


def load_historical_players(
    path: Path | None,
    target_club_ids: set[int],
) -> tuple[dict[int, tuple[str, list[int]]], dict[str, str]]:
    """Load the reviewed club-page export produced by collect_historical_players.py."""
    if path is None or not path.exists():
        if path is not None:
            print(f"Not: tarihsel ek veri bulunamadı: {path}")
        return {}, {}
    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, dict) or payload.get("schema_version") != 1:
        raise RuntimeError(f"Tarihsel veri şeması desteklenmiyor: {path}")
    raw_players = payload.get("players")
    if not isinstance(raw_players, list):
        raise RuntimeError(f"Tarihsel oyuncu listesi geçersiz: {path}")

    players: dict[int, tuple[str, list[int]]] = {}
    for item in raw_players:
        if not isinstance(item, dict):
            raise RuntimeError(f"Geçersiz tarihsel oyuncu kaydı: {item!r}")
        raw_id = str(item.get("id", "")).removeprefix("TM")
        player_id = as_int(raw_id)
        name = clean_text(item.get("name"))
        raw_teams = item.get("teams")
        if player_id is None or not name or not isinstance(raw_teams, list):
            raise RuntimeError(f"Geçersiz tarihsel oyuncu kaydı: {item!r}")
        team_ids = sorted(
            {
                club_id
                for raw_club_id in raw_teams
                if (club_id := as_int(raw_club_id)) is not None and club_id in target_club_ids
            }
        )
        if team_ids:
            players[player_id] = (name, team_ids)

    metadata = {
        "history_source": clean_text(payload.get("source")),
        "history_generated_at": clean_text(payload.get("generated_at")),
        "history_file": str(path.resolve()),
        "history_sha256": sha256_file(path),
        "history_discovered_players": str(len(players)),
        "history_discovered_associations": str(sum(len(item[1]) for item in players.values())),
    }
    return players, metadata


def create_schema(db: sqlite3.Connection) -> None:
    db.executescript(
        """
        PRAGMA journal_mode = OFF;
        PRAGMA synchronous = OFF;
        PRAGMA temp_store = MEMORY;

        CREATE TABLE meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE competitions (
            competition_id TEXT PRIMARY KEY,
            code TEXT,
            name TEXT NOT NULL,
            display_name TEXT NOT NULL,
            sub_type TEXT,
            type TEXT,
            country_name TEXT,
            url TEXT,
            is_target INTEGER NOT NULL
        );

        CREATE TABLE clubs (
            club_id INTEGER PRIMARY KEY,
            code TEXT,
            name TEXT NOT NULL,
            display_name TEXT NOT NULL,
            domestic_competition_id TEXT,
            last_season TEXT,
            url TEXT,
            is_target INTEGER NOT NULL,
            is_current_season INTEGER NOT NULL,
            is_gourmet INTEGER NOT NULL
        );

        CREATE TABLE club_logos (
            club_id INTEGER PRIMARY KEY REFERENCES clubs(club_id),
            logo_path TEXT NOT NULL,
            source_path TEXT,
            sha256 TEXT NOT NULL
        );

        CREATE TABLE players (
            player_id INTEGER PRIMARY KEY,
            first_name TEXT,
            last_name TEXT,
            name TEXT NOT NULL,
            search_name TEXT NOT NULL,
            last_season TEXT,
            current_club_id INTEGER,
            player_code TEXT,
            country_of_birth TEXT,
            city_of_birth TEXT,
            country_of_citizenship TEXT,
            date_of_birth TEXT,
            sub_position TEXT,
            position TEXT,
            foot TEXT,
            height_in_cm INTEGER,
            contract_expiration_date TEXT,
            agent_name TEXT,
            image_url TEXT,
            international_caps INTEGER,
            international_goals INTEGER,
            current_national_team_id TEXT,
            url TEXT,
            current_club_domestic_competition_id TEXT,
            current_club_name TEXT,
            market_value_in_eur INTEGER,
            highest_market_value_in_eur INTEGER
        );

        CREATE TABLE transfers (
            transfer_id INTEGER PRIMARY KEY,
            player_id INTEGER NOT NULL,
            transfer_date TEXT,
            transfer_season TEXT,
            from_club_id INTEGER,
            to_club_id INTEGER,
            from_club_name TEXT,
            to_club_name TEXT,
            transfer_fee REAL,
            market_value_in_eur REAL,
            player_name TEXT
        );

        CREATE TABLE player_target_clubs (
            player_id INTEGER NOT NULL,
            club_id INTEGER NOT NULL,
            sources TEXT NOT NULL,
            first_seen TEXT,
            last_seen TEXT,
            appearance_count INTEGER NOT NULL,
            transfer_count INTEGER NOT NULL,
            is_current INTEGER NOT NULL,
            PRIMARY KEY (player_id, club_id)
        );
        """
    )


def write_database(
    source: duckdb.DuckDBPyConnection,
    output: Path,
    archive_meta: dict[str, str],
    history_path: Path | None,
) -> tuple[dict[int, tuple[str, str, str]], dict[int, dict[str, Any]], list[tuple[Any, ...]]]:
    temp = output.with_suffix(output.suffix + ".tmp")
    temp.unlink(missing_ok=True)
    output.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(temp)
    create_schema(db)

    generated_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    source_commit = source.execute("SELECT commit_hash FROM version LIMIT 1").fetchone()[0]
    metadata = {
        "source": "transfermarkt-datasets",
        "source_url": SOURCE_URL,
        "source_commit": clean_text(source_commit),
        "generated_at": generated_at,
        "target_competitions": ",".join(TARGET_COMPETITIONS),
        **archive_meta,
    }
    db.executemany("INSERT INTO meta(key, value) VALUES (?, ?)", metadata.items())

    competition_sql = """
        SELECT competition_id, competition_code, name, sub_type, type,
               country_name, url FROM competitions ORDER BY competition_id
    """
    competitions = source.execute(competition_sql).fetchall()
    db.executemany(
        "INSERT INTO competitions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                row[0], row[1], clean_text(row[2]),
                TARGET_COMPETITIONS.get(row[0], clean_text(row[2])),
                row[3], row[4], clean_text(row[5]), row[6],
                int(row[0] in TARGET_COMPETITIONS),
            )
            for row in competitions
        ],
    )

    club_sql = """
        SELECT club_id, club_code, name, domestic_competition_id,
               last_season, url FROM clubs ORDER BY TRY_CAST(club_id AS INTEGER)
    """
    target_list = ", ".join(f"'{item}'" for item in TARGET_COMPETITIONS)
    current_seasons = {
        competition_id: int(last_season)
        for competition_id, last_season in source.execute(
            f"""
            SELECT domestic_competition_id, MAX(TRY_CAST(last_season AS INTEGER))
            FROM clubs
            WHERE domestic_competition_id IN ({target_list})
            GROUP BY domestic_competition_id
            """
        ).fetchall()
        if last_season is not None
    }
    if set(current_seasons) != set(TARGET_COMPETITIONS):
        missing = set(TARGET_COMPETITIONS) - set(current_seasons)
        raise RuntimeError(f"Güncel sezonu bulunamayan hedef ligler: {', '.join(sorted(missing))}")
    db.executemany(
        "INSERT INTO meta(key, value) VALUES (?, ?)",
        {
            "club_scope": "current six leagues plus DB Turkish history and TFF 2026-2027 current supplements",
            "target_competition_seasons": json.dumps(current_seasons, sort_keys=True),
            "current_turkish_season": CURRENT_TURKISH_SEASON,
            "current_turkish_source": CURRENT_TURKISH_SOURCE,
            "current_turkish_club_ids": ",".join(map(str, sorted(CURRENT_TURKISH_CLUB_IDS))),
        }.items(),
    )
    clubs: dict[int, dict[str, Any]] = {}
    club_inserts = []
    for raw_id, code, raw_name, competition_id, last_season, url in source.execute(club_sql).fetchall():
        club_id = as_int(raw_id)
        if club_id is None:
            continue
        shown_name = display_name(club_id, raw_name, code)
        gourmet = competition_id == "TR1"
        current_season = (
            club_id in CURRENT_TURKISH_CLUB_IDS
            if gourmet
            else competition_id in TARGET_COMPETITIONS
            and as_int(last_season) == current_seasons.get(competition_id)
        )
        target = current_season or gourmet
        club_inserts.append(
            (
                club_id, code, clean_text(raw_name), shown_name, competition_id,
                last_season, url, int(target), int(current_season), int(gourmet),
            )
        )
        if target:
            clubs[club_id] = {
                "id": str(club_id),
                "name": shown_name,
                "league": competition_id,
                "league_name": TARGET_COMPETITIONS[competition_id],
                "last_season": clean_text(last_season),
                "current": bool(current_season),
                "gourmet": bool(gourmet),
            }

    source_club_ids = {int(row[0]) for row in club_inserts}
    for club_id, supplemental in CURRENT_ONLY_SUPPLEMENTAL_CLUBS.items():
        if club_id in source_club_ids:
            raise RuntimeError(f"Güncel ek kulüp artık kaynak katalogda mevcut; yapılandırmayı güncelle: {club_id}")
        shown_name = CLUB_ALIASES.get(club_id, supplemental["name"])
        club_inserts.append(
            (
                club_id, supplemental["code"], supplemental["name"], shown_name,
                "TR1", CURRENT_TURKISH_SEASON, supplemental["url"], 1, 1, 0,
            )
        )
        clubs[club_id] = {
            "id": str(club_id),
            "name": shown_name,
            "league": "TR1",
            "league_name": TARGET_COMPETITIONS["TR1"],
            "last_season": CURRENT_TURKISH_SEASON,
            "current": True,
            "gourmet": False,
        }
    db.executemany("INSERT INTO clubs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", club_inserts)

    history_players, history_meta = load_historical_players(history_path, set(clubs))
    if history_meta:
        db.executemany("INSERT INTO meta(key, value) VALUES (?, ?)", history_meta.items())

    player_names: dict[int, tuple[str, str, str]] = {}
    player_count = source.execute("SELECT COUNT(*) FROM players").fetchone()[0]
    select_players = ", ".join(PLAYER_COLUMNS)
    player_cursor = source.execute(f"SELECT {select_players} FROM players ORDER BY player_id")
    insert_player = "INSERT INTO players VALUES (" + ",".join("?" for _ in range(27)) + ")"
    with tqdm(total=player_count, desc="Oyuncular → SQLite", unit=" satır") as progress:
        for batch in chunks(player_cursor):
            prepared = []
            for row in batch:
                values = [iso_value(value) for value in row]
                player_id = int(values[0])
                name = clean_text(values[3])
                nationality = clean_text(values[9])
                position = clean_text(values[11]) or clean_text(values[12])
                player_names[player_id] = (name, nationality, position)
                values[5] = as_int(values[5])
                prepared.append((*values[:4], search_key(name), *values[4:]))
            db.executemany(insert_player, prepared)
            progress.update(len(batch))

    # A historical-only player is useful to the game only if at least two of
    # the target clubs list that player.  Known source players keep even a
    # single supplemental link because their other evidence may come from an
    # appearance/current-club row.
    accepted_history: dict[int, tuple[str, list[int]]] = {}
    historical_only_rows = []
    for player_id, (historical_name, team_ids) in history_players.items():
        if player_id not in player_names and len(team_ids) < 2:
            continue
        accepted_history[player_id] = (historical_name, team_ids)
        if player_id in player_names:
            continue
        values: list[Any] = [None] * len(PLAYER_COLUMNS)
        values[0] = player_id
        values[1] = ""
        values[2] = ""
        values[3] = historical_name
        prepared = (*values[:4], search_key(historical_name), *values[4:])
        historical_only_rows.append(prepared)
        player_names[player_id] = (historical_name, "", "")
    if historical_only_rows:
        db.executemany(insert_player, historical_only_rows)

    transfer_count = source.execute("SELECT COUNT(*) FROM transfers").fetchone()[0]
    transfer_cursor = source.execute(
        """
        SELECT player_id, CAST(transfer_date AS VARCHAR), transfer_season,
               from_club_id, to_club_id, from_club_name, to_club_name,
               CAST(transfer_fee AS DOUBLE), CAST(market_value_in_eur AS DOUBLE), player_name
        FROM transfers
        ORDER BY player_id, transfer_date, from_club_id, to_club_id
        """
    )
    transfer_id = 0
    with tqdm(total=transfer_count, desc="Transferler → SQLite", unit=" satır") as progress:
        for batch in chunks(transfer_cursor):
            prepared = []
            for row in batch:
                transfer_id += 1
                prepared.append((transfer_id, *row))
            db.executemany("INSERT INTO transfers VALUES (?,?,?,?,?,?,?,?,?,?,?)", prepared)
            progress.update(len(batch))

    associations = association_rows(source)
    association_keys = {(int(row[0]), int(row[1])) for row in associations}
    historical_keys: set[tuple[int, int]] = set()
    for player_id, (_, team_ids) in accepted_history.items():
        for club_id in team_ids:
            key = (player_id, club_id)
            historical_keys.add(key)
            if key not in association_keys:
                associations.append((player_id, club_id, None, None, 0, 0, 0))
                association_keys.add(key)
    associations.sort(key=lambda row: (int(row[0]), int(row[1])))
    association_inserts = []
    for player_id, club_id, first_seen, last_seen, apps, transfers, current in associations:
        sources = []
        if apps:
            sources.append("appearance")
        if transfers:
            sources.append("transfer")
        if current:
            sources.append("current")
        if (int(player_id), int(club_id)) in historical_keys:
            sources.append("club_history")
        association_inserts.append(
            (player_id, club_id, ",".join(sources), first_seen, last_seen, apps, transfers, int(bool(current)))
        )
    db.executemany("INSERT INTO player_target_clubs VALUES (?,?,?,?,?,?,?,?)", association_inserts)

    db.executescript(
        """
        CREATE INDEX idx_players_search_name ON players(search_name);
        CREATE INDEX idx_transfers_player ON transfers(player_id);
        CREATE INDEX idx_transfers_from_club ON transfers(from_club_id);
        CREATE INDEX idx_transfers_to_club ON transfers(to_club_id);
        CREATE INDEX idx_player_target_clubs_club ON player_target_clubs(club_id);
        ANALYZE;
        """
    )
    db.commit()
    db.close()
    os.replace(temp, output)
    return player_names, clubs, associations


def write_json_atomic(path: Path, payload: Any) -> None:
    temp = path.with_suffix(path.suffix + ".tmp")
    with temp.open("w", encoding="utf-8", newline="\n") as handle:
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"))
        handle.write("\n")
    os.replace(temp, path)


def write_web_exports(
    player_names: dict[int, tuple[str, str, str]],
    clubs: dict[int, dict[str, Any]],
    associations: Sequence[tuple[Any, ...]],
    players_output: Path,
    teams_output: Path,
) -> tuple[int, int]:
    by_player: dict[int, list[tuple[str | None, str | None, int]]] = defaultdict(list)
    for player_id, club_id, first_seen, last_seen, *_ in associations:
        if player_id in player_names and club_id in clubs:
            by_player[player_id].append((first_seen, last_seen, club_id))

    players = []
    for player_id, history in by_player.items():
        name, nationality, position = player_names[player_id]
        if not name:
            continue
        ordered = sorted(history, key=lambda item: (item[0] is None, item[0] or "9999", clubs[item[2]]["name"]))
        team_names = list(dict.fromkeys(clubs[club_id]["name"] for _, _, club_id in ordered))
        players.append({
            "id": f"TM{player_id}",
            "name": name,
            "base_name": name,
            "position": position,
            "position_code": position_abbreviation(position, position),
            "teams": team_names,
            "nat": nationality,
        })

    name_counts = Counter(search_key(player["base_name"]) for player in players)
    used_codes: dict[str, set[str]] = defaultdict(set)
    for player in players:
        name_key = search_key(player["base_name"])
        if name_counts[name_key] > 1:
            player["position_code"] = unique_position_code(player["position_code"], used_codes[name_key])
            used_codes[name_key].add(player["position_code"])
            player["name"] = f'{player["base_name"]} ({player["position_code"]})'
    players.sort(key=lambda player: (search_key(player["base_name"]), player["id"]))

    league_order = {competition_id: index for index, competition_id in enumerate(TARGET_COMPETITIONS)}
    teams = sorted(
        clubs.values(),
        key=lambda club: (league_order[club["league"]], search_key(club["name"]), int(club["id"])),
    )
    logo_directory = teams_output.parent / "assets" / "logos"
    logo_rows = []
    for team in teams:
        logo_file = next(
            (candidate for suffix in (".png", ".jpg", ".jpeg") if (candidate := logo_directory / f"{team['id']}{suffix}").is_file()),
            None,
        )
        if logo_file:
            relative_logo = logo_file.relative_to(teams_output.parent).as_posix()
            team["logo"] = relative_logo
            logo_rows.append((int(team["id"]), relative_logo, None, sha256_file(logo_file)))
    db.executemany("INSERT INTO club_logos VALUES (?, ?, ?, ?)", logo_rows)
    write_json_atomic(players_output, players)
    write_json_atomic(teams_output, teams)
    return len(players), len(teams)


def verify_outputs(sqlite_path: Path, players_path: Path, teams_path: Path) -> dict[str, int]:
    with sqlite3.connect(sqlite_path) as db:
        counts = {
            "all_players": db.execute("SELECT COUNT(*) FROM players").fetchone()[0],
            "all_transfers": db.execute("SELECT COUNT(*) FROM transfers").fetchone()[0],
            "target_clubs": db.execute("SELECT COUNT(*) FROM clubs WHERE is_target = 1").fetchone()[0],
            "current_clubs": db.execute("SELECT COUNT(*) FROM clubs WHERE is_current_season = 1").fetchone()[0],
            "gourmet_clubs": db.execute("SELECT COUNT(*) FROM clubs WHERE is_gourmet = 1").fetchone()[0],
            "linked_players": db.execute("SELECT COUNT(DISTINCT player_id) FROM player_target_clubs").fetchone()[0],
            "multi_club_players": db.execute(
                "SELECT COUNT(*) FROM (SELECT player_id FROM player_target_clubs GROUP BY player_id HAVING COUNT(*) >= 2)"
            ).fetchone()[0],
        }
    web_players = json.loads(players_path.read_text(encoding="utf-8"))
    web_teams = json.loads(teams_path.read_text(encoding="utf-8"))
    if len(web_players) != counts["linked_players"]:
        raise RuntimeError("JSON ve SQLite bağlantılı oyuncu sayıları uyuşmuyor.")
    if len(web_teams) != counts["target_clubs"]:
        raise RuntimeError("JSON ve SQLite hedef kulüp sayıları uyuşmuyor.")
    if sum(bool(team.get("current")) for team in web_teams) != counts["current_clubs"]:
        raise RuntimeError("JSON ve SQLite güncel kulüp sayıları uyuşmuyor.")
    if sum(bool(team.get("gourmet")) for team in web_teams) != counts["gourmet_clubs"]:
        raise RuntimeError("JSON ve SQLite Gurme kulüp sayıları uyuşmüyor.")
    if any(not team.get("current") and not team.get("gourmet") for team in web_teams):
        raise RuntimeError("Hiçbir oyun moduna ait olmayan kulüp kataloğa sızdı.")
    if any(team.get("gourmet") and team.get("league") != "TR1" for team in web_teams):
        raise RuntimeError("Türkiye dışından kulüp Gurme kapsamına sızdı.")
    return counts


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    default_archive = Path.home() / "Downloads" / "transfermarkt-datasets-master.zip"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, default=default_archive, help="Gönderilen kaynak depo ZIP'i")
    parser.add_argument(
        "--source-db", type=Path,
        default=Path(".transfermarkt_source/transfermarkt-datasets.duckdb"),
        help="İndirilen kaynak DuckDB dosyası",
    )
    parser.add_argument("--players-json", type=Path, default=Path("players.json"))
    parser.add_argument("--teams-json", type=Path, default=Path("teams.json"))
    parser.add_argument("--sqlite", type=Path, default=Path("players.sqlite"))
    parser.add_argument(
        "--history-json",
        type=Path,
        default=Path("historical_player_clubs.json"),
        help="collect_historical_players.py tarafından üretilen tarihsel kulüp bağları",
    )
    parser.add_argument("--force-download", action="store_true")
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    archive_meta = inspect_archive(args.archive if args.archive.exists() else None)
    if archive_meta:
        print(f"Kaynak arşiv doğrulandı: {args.archive}")
    else:
        print("Not: depo ZIP'i bulunamadı; yayımlanmış DuckDB bağlantısı kullanılacak.")
    download_source(SOURCE_URL, args.source_db, args.force_download)

    source = duckdb.connect(str(args.source_db), read_only=True)
    try:
        required = {"players", "clubs", "competitions", "appearances", "transfers", "version"}
        available = {row[0] for row in source.execute("SHOW TABLES").fetchall()}
        missing = required - available
        if missing:
            raise RuntimeError(f"Kaynak DuckDB tabloları eksik: {', '.join(sorted(missing))}")
        player_names, clubs, associations = write_database(
            source, args.sqlite, archive_meta, args.history_json
        )
    finally:
        source.close()

    web_players, web_teams = write_web_exports(
        player_names, clubs, associations, args.players_json, args.teams_json
    )
    counts = verify_outputs(args.sqlite, args.players_json, args.teams_json)
    print("\nTamamlandı")
    print(f"  SQLite oyuncu:       {counts['all_players']:,}")
    print(f"  SQLite transfer:     {counts['all_transfers']:,}")
    print(f"  Karma lig kulübü:    {counts['current_clubs']:,}")
    print(f"  Süper Lig Gurme:     {counts['gourmet_clubs']:,}")
    print(f"  Toplam mod kulübü:   {counts['target_clubs']:,}")
    print(f"  Oyundaki oyuncu:     {web_players:,}")
    print(f"  Çok kulüplü oyuncu:  {counts['multi_club_players']:,}")
    print(f"  Oyundaki takım:      {web_teams:,}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print("\nİşlem kullanıcı tarafından durduruldu.", file=sys.stderr)
        raise SystemExit(130)
