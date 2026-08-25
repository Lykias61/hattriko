#!/usr/bin/env python3
"""Import matching club logos from the supplied football-logos archive.

Only exact, league-scoped matches and a small set of reviewed aliases are
accepted.  This deliberately avoids assigning the crest of a similarly named
but different club.  Unmatched historical clubs keep the UI's initials badge.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import unicodedata
import zipfile
from collections import Counter
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Any, Sequence

from tqdm import tqdm


LEAGUE_DIRECTORIES = {
    "GB1": "England - Premier League",
    "ES1": "Spain - LaLiga",
    "IT1": "Italy - Serie A",
    "L1": "Germany - Bundesliga",
    "FR1": "France - Ligue 1",
    "TR1": "Türkiye - Süper Lig",
}

# Reviewed differences between our standardized Transfermarkt display names
# and filenames in football-logos.  IDs prevent fuzzy cross-club mistakes.
TEAM_ALIASES = {
    "1123": "Norwich",
    "13": "Atlético de Madrid",
    "897": "Deportivo A Coruña",
    "430": "ACF Fiorentina",
    "46": "Inter Milan",
    "2036": "1.FC Heidenheim 1846",
    "65": "Greuther Fürth",
    "40": "G. Bordeaux",
    "1041": "Olympique Lyon",
    "820": "Genclerbirligi Ankara",
    "19789": "Y. Malatyaspor",
}

CORE_STOP_WORDS = {
    "a", "ac", "afc", "as", "bc", "calcio", "cf", "club", "fc",
    "fk", "football", "jk", "rc", "rcd", "s", "sc", "sd", "sk",
    "ssc", "sv", "ud", "us", "04", "05", "07", "1907", "1909",
    "1913", "1915", "1919",
}
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


@dataclass(frozen=True)
class Candidate:
    name: str
    archive_path: str
    priority: int
    normalized: str
    core: str


def normalized(value: Any) -> str:
    text = str(value or "").casefold().replace("&", " and ").replace("ı", "i")
    text = unicodedata.normalize("NFKD", text)
    text = "".join(char for char in text if not unicodedata.combining(char))
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def core_name(value: Any) -> str:
    return " ".join(word for word in normalized(value).split() if word not in CORE_STOP_WORDS)


def candidate_priority(path: PurePosixPath) -> int:
    parts = path.parts
    if len(parts) > 1 and parts[1] == "logos":
        return 10_000
    if len(parts) > 2 and parts[1] == "history":
        try:
            return int(parts[2].split("-", 1)[0])
        except ValueError:
            return 0
    return 0


def collect_candidates(archive: zipfile.ZipFile) -> dict[str, list[Candidate]]:
    result = {league: [] for league in LEAGUE_DIRECTORIES}
    directory_to_league = {directory: league for league, directory in LEAGUE_DIRECTORIES.items()}
    for info in archive.infolist():
        if info.is_dir() or not info.filename.lower().endswith(".png"):
            continue
        path = PurePosixPath(info.filename)
        league = next((directory_to_league[part] for part in path.parts if part in directory_to_league), None)
        if not league:
            continue
        name = path.stem
        result[league].append(
            Candidate(name, info.filename, candidate_priority(path), normalized(name), core_name(name))
        )
    return result


def latest(matches: list[Candidate]) -> Candidate:
    return max(matches, key=lambda item: (item.priority, item.archive_path))


def match_team(team: dict[str, Any], candidates: list[Candidate]) -> tuple[Candidate | None, str]:
    alias = TEAM_ALIASES.get(str(team["id"]))
    search_names = [name for name in (alias, team["name"]) if name]

    for search_name in search_names:
        exact = [candidate for candidate in candidates if candidate.normalized == normalized(search_name)]
        if exact:
            return latest(exact), "reviewed_alias" if search_name == alias else "exact"

    # Removing generic FC/SC-style tokens resolves safe variants such as
    # "Liverpool" vs "Liverpool FC". Reject ambiguous distinct club names.
    for search_name in search_names:
        search_core = core_name(search_name)
        if len(search_core) < 4:
            continue
        core_matches = [candidate for candidate in candidates if candidate.core == search_core]
        distinct_names = {candidate.normalized for candidate in core_matches}
        if core_matches and len(distinct_names) == 1:
            return latest(core_matches), "reviewed_alias" if search_name == alias else "core"
    return None, "unmatched"


def write_json_atomic(path: Path, payload: Any, *, compact: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    with temporary.open("w", encoding="utf-8", newline="\n") as handle:
        if compact:
            json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"))
        else:
            json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    os.replace(temporary, path)


def extract_logo(
    archive: zipfile.ZipFile,
    candidate: Candidate,
    destination: Path,
) -> tuple[int, str]:
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = destination.with_suffix(destination.suffix + ".tmp")
    digest = hashlib.sha256()
    size = 0
    with archive.open(candidate.archive_path) as source, temporary.open("wb") as target:
        first = source.read(8)
        if first != PNG_SIGNATURE:
            raise RuntimeError(f"Geçersiz PNG: {candidate.archive_path}")
        target.write(first)
        digest.update(first)
        size += len(first)
        while block := source.read(64 * 1024):
            target.write(block)
            digest.update(block)
            size += len(block)
    os.replace(temporary, destination)
    return size, digest.hexdigest()


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--archive", type=Path,
        default=Path.home() / "Downloads" / "football-logos-master.zip",
        help="football-logos kaynak ZIP'i",
    )
    parser.add_argument("--teams", type=Path, default=Path("teams.json"))
    parser.add_argument("--output-dir", type=Path, default=Path("assets/logos"))
    parser.add_argument("--manifest", type=Path, default=Path("assets/logos/manifest.json"))
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    if not args.archive.is_file():
        raise FileNotFoundError(f"Logo arşivi bulunamadı: {args.archive}")
    teams = json.loads(args.teams.read_text(encoding="utf-8"))
    if not isinstance(teams, list):
        raise RuntimeError("teams.json bir dizi olmalı.")

    manifest_entries = []
    unmatched = []
    method_counts: Counter[str] = Counter()
    league_counts: Counter[str] = Counter()
    with zipfile.ZipFile(args.archive) as archive:
        candidates = collect_candidates(archive)
        for team in tqdm(teams, desc="Kulüp logoları", unit=" kulüp"):
            league = str(team.get("league", ""))
            candidate, method = match_team(team, candidates.get(league, []))
            team.pop("logo", None)
            if candidate is None:
                unmatched.append({"id": str(team["id"]), "name": team["name"], "league": league})
                continue
            relative_logo = Path("assets") / "logos" / f"{team['id']}.png"
            output_file = args.output_dir / f"{team['id']}.png"
            size, digest = extract_logo(archive, candidate, output_file)
            team["logo"] = relative_logo.as_posix()
            method_counts[method] += 1
            league_counts[league] += 1
            manifest_entries.append(
                {
                    "team_id": str(team["id"]),
                    "team_name": team["name"],
                    "league": league,
                    "file": relative_logo.as_posix(),
                    "source": candidate.archive_path,
                    "match": method,
                    "bytes": size,
                    "sha256": digest,
                }
            )

    write_json_atomic(args.teams, teams, compact=True)
    manifest = {
        "source_archive": str(args.archive.resolve()),
        "matched": len(manifest_entries),
        "unmatched": len(unmatched),
        "methods": dict(sorted(method_counts.items())),
        "leagues": dict(sorted(league_counts.items())),
        "logos": manifest_entries,
        "unmatched_teams": unmatched,
    }
    write_json_atomic(args.manifest, manifest)
    print(f"Eşleşen logo: {len(manifest_entries):,} / {len(teams):,}")
    print(f"Eşleşmeyen tarihî kulüp: {len(unmatched):,}")
    for league in LEAGUE_DIRECTORIES:
        total = sum(1 for team in teams if team.get("league") == league)
        print(f"  {league}: {league_counts[league]:>2} / {total}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
