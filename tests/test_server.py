from __future__ import annotations

import unittest
from unittest.mock import AsyncMock, patch
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile

from fastapi.testclient import TestClient

import server


class DummySocket:
    def __init__(self) -> None:
        self.messages: list[dict] = []
        self.closed = False

    async def send_json(self, payload: dict) -> None:
        self.messages.append(payload)

    async def close(self, code: int = 1000, reason: str | None = None) -> None:
        self.closed = True


class EloTests(unittest.TestCase):
    def test_equal_ratings_keep_base_changes(self) -> None:
        self.assertEqual(server.ranked_elo_changes(1000, 1000, 20, 20), (20, -20))

    def test_favorite_gets_ten_percent_less_for_expected_win(self) -> None:
        self.assertEqual(server.ranked_elo_changes(1400, 1000, 20, 20), (18, -18))

    def test_underdog_gets_ten_percent_more_for_upset(self) -> None:
        self.assertEqual(server.ranked_elo_changes(1000, 1400, 20, 20), (22, -22))

    def test_rating_effect_is_capped(self) -> None:
        self.assertEqual(server.ranked_elo_changes(3000, 100, 20, 20), (18, -18))
        self.assertEqual(server.ranked_elo_changes(100, 3000, 20, 20), (22, -22))


class PlayerDisplayNameTests(unittest.TestCase):
    def test_duplicate_names_use_only_position_codes(self) -> None:
        with (Path(__file__).resolve().parents[1] / "players.json").open(encoding="utf-8") as handle:
            players = json.load(handle)
        allowed = {"KL", "STP", "SLB", "SĞB", "DOS", "OS", "OOS", "SLK", "SĞK", "SNT", "SF"}
        groups: dict[str, list[dict]] = {}
        for player in players:
            groups.setdefault(str(player.get("base_name") or player.get("name")), []).append(player)
        duplicate_rows = [player for rows in groups.values() if len(rows) > 1 for player in rows]
        self.assertGreater(len(duplicate_rows), 0)
        for player in duplicate_rows:
            base_name = str(player.get("base_name"))
            self.assertTrue(player["name"].startswith(f"{base_name} ("))
            self.assertIn(player["position_code"], allowed)
            self.assertEqual(player["name"], f"{base_name} ({player['position_code']})")
        guilherme = {player["name"] for player in players if player.get("base_name") == "Guilherme"}
        self.assertEqual(guilherme, {"Guilherme (DOS)", "Guilherme (OOS)", "Guilherme (SLB)", "Guilherme (OS)"})


class MatchmakingTests(unittest.TestCase):
    def setUp(self) -> None:
        server.clients.clear()
        server.ranked_queue.clear()
        server.active_matches.clear()

    def tearDown(self) -> None:
        server.clients.clear()
        server.ranked_queue.clear()
        server.active_matches.clear()

    def make_client(self, client_id: str, user_id: str, mmr: int, mode: str = "all") -> server.SocketClient:
        return server.SocketClient(
            client_id,
            DummySocket(),
            user_id,
            client_id,
            mmr,
            "supabase",
            queue_mode=mode,
            queue_started_at=1_000.0,
        )

    def test_closest_eligible_rating_is_preferred(self) -> None:
        me = self.make_client("me", "u1", 1000)
        far = self.make_client("far", "u2", 1300)
        close = self.make_client("close", "u3", 1040)
        wrong_mode = self.make_client("wrong", "u4", 1001, "super")
        server.clients.update({item.id: item for item in (me, far, close, wrong_mode)})
        server.ranked_queue[:] = [item.id for item in (me, far, close, wrong_mode)]
        self.assertEqual(server.choose_ranked_opponent(me, 1001.0), "close")

    def test_far_opponent_waits_then_uses_random_fallback(self) -> None:
        me = self.make_client("me", "u1", 1000)
        far = self.make_client("far", "u2", 1500)
        server.clients.update({item.id: item for item in (me, far)})
        server.ranked_queue[:] = ["me", "far"]
        self.assertIsNone(server.choose_ranked_opponent(me, 1009.9))
        with patch("server.random.choice", side_effect=lambda values: values[0]):
            self.assertEqual(server.choose_ranked_opponent(me, 1010.0), "far")

    def test_cross_mode_opponent_never_matches(self) -> None:
        me = self.make_client("me", "u1", 1000, "all")
        cross_mode = self.make_client("cross", "u2", 1040, "super")
        server.clients.update({item.id: item for item in (me, cross_mode)})
        server.ranked_queue[:] = ["me", "cross"]
        self.assertIsNone(server.choose_ranked_opponent(me, 1001.0))
        self.assertIsNone(server.choose_ranked_opponent(me, 2000.0))


class RankedSessionTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        server.clients.clear()
        server.ranked_queue.clear()
        server.active_matches.clear()

    async def asyncTearDown(self) -> None:
        server.clients.clear()
        server.ranked_queue.clear()
        server.active_matches.clear()
        with server.db() as connection:
            connection.execute("DELETE FROM ranked_match_snapshots WHERE id LIKE 'test-%'")

    async def test_same_account_cannot_queue_from_second_tab(self) -> None:
        first = server.SocketClient("first", DummySocket(), "user-1", "Bir", 1000, "supabase", match_id="match")
        second = server.SocketClient("second", DummySocket(), "user-1", "Bir", 1000, "supabase")
        server.clients.update(first=first, second=second)
        server.active_matches["match"] = {"settled": False}
        with patch.object(server, "SUPABASE_RANKED_SCHEMA_READY", True):
            await server.queue_ranked(second, "all")
        self.assertEqual(second.socket.messages[-1]["code"], "RANKED_SESSION_ALREADY_ACTIVE")
        self.assertNotIn(second.id, server.ranked_queue)

    async def test_active_ranked_player_cannot_change_selected_queue_mode(self) -> None:
        player = server.SocketClient("player", DummySocket(), "user-1", "Bir", 1000, "supabase", match_id="match")
        server.clients[player.id] = player
        server.active_matches["match"] = {"settled": False}
        with patch.object(server, "SUPABASE_RANKED_SCHEMA_READY", True):
            await server.queue_ranked(player, "super")
        self.assertEqual(player.socket.messages[-1]["type"], "error")
        self.assertIsNone(player.queue_mode)
        self.assertNotIn(player.id, server.ranked_queue)

    async def test_ranked_match_can_move_to_reconnected_socket(self) -> None:
        match_id = "test-match-resume"
        old = server.SocketClient("old", DummySocket(), "user-1", "Bir", 1000, "supabase", match_id=match_id, connected=False)
        opponent = server.SocketClient("opponent", DummySocket(), "user-2", "İki", 1100, "supabase", match_id=match_id)
        current = server.SocketClient("current", DummySocket(), "user-1", "Bir", 1000, "supabase")
        server.clients.update(old=old, opponent=opponent, current=current)
        server.active_matches[match_id] = {
            "players": ["old", "opponent"],
            "marks": {"old": "X", "opponent": "O"},
            "board": {"rows": ["A", "B", "C"], "cols": ["D", "E", "F"], "round": 1},
            "cells": [None] * 9,
            "current": "X",
            "turn_version": 1,
            "turn_deadline": 123,
            "room_id": match_id,
            "realtime_private": True,
            "settled": False,
        }
        payload = await server.resume_ranked_session(
            current,
            {"id": "user-1", "auth_source": "supabase"},
            match_id,
        )
        self.assertIsNotNone(payload)
        self.assertEqual(payload["type"], "match_resumed")
        self.assertEqual(current.match_id, match_id)
        self.assertEqual(server.active_matches[match_id]["marks"]["current"], "X")
        self.assertNotIn("old", server.clients)

    async def test_ranked_snapshot_survives_process_memory_reset(self) -> None:
        with tempfile.TemporaryDirectory() as directory, patch.object(
            server, "DB_PATH", Path(directory) / "test.sqlite"
        ):
            server.init_db()
            first = server.SocketClient("first", DummySocket(), "user-1", "Bir", 1000, "supabase", match_id="test-persist")
            second = server.SocketClient("second", DummySocket(), "user-2", "İki", 1100, "supabase", match_id="test-persist")
            server.clients.update(first=first, second=second)
            server.active_matches["test-persist"] = {
                "players": ["first", "second"],
                "marks": {"first": "X", "second": "O"},
                "board": {"rows": ["A", "B", "C"], "cols": ["D", "E", "F"], "round": 1},
                "cells": [{"mark": "X", "player": "Test"}] + [None] * 8,
                "current": "O",
                "turn_version": 2,
                "turn_deadline": 123,
                "room_id": "test-persist",
                "realtime_private": True,
                "league_mode": "all",
                "settled": False,
            }
            server.persist_ranked_match("test-persist")
            server.clients.clear()
            server.active_matches.clear()
            self.assertEqual(server.restore_ranked_match_snapshots(), ["test-persist"])
            restored = server.active_matches["test-persist"]
            self.assertEqual(restored["cells"][0]["player"], "Test")
            self.assertEqual(restored["current"], "O")


class NewMatchApprovalTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self) -> None:
        server.clients.clear()
        server.rooms.clear()
        server.ranked_queue.clear()
        server.active_matches.clear()

    async def asyncTearDown(self) -> None:
        server.clients.clear()
        server.rooms.clear()
        server.ranked_queue.clear()
        server.active_matches.clear()

    def make_client(self, client_id: str, username: str, match_id: str | None = None) -> server.SocketClient:
        return server.SocketClient(client_id, DummySocket(), client_id, username, 1000, "supabase", match_id=match_id)

    @staticmethod
    def discard_task(coroutine) -> None:
        coroutine.close()

    async def test_private_new_match_starts_only_after_opponent_accepts(self) -> None:
        host = self.make_client("host", "Ev Sahibi")
        guest = self.make_client("guest", "Misafir")
        host.room = guest.room = "TEST-ROOM"
        server.clients.update(host=host, guest=guest)
        server.rooms["TEST-ROOM"] = {"members": ["host", "guest"], "duration": 15, "created": 0.0}

        with patch("server.asyncio.create_task", side_effect=self.discard_task):
            await server.request_private_new_match(host, "private-request-1")
        self.assertEqual(guest.socket.messages[-1]["type"], "private_new_match_request")
        self.assertIn("new_match_request", server.rooms["TEST-ROOM"])

        await server.respond_private_new_match(guest, "private-request-1", True)
        self.assertNotIn("new_match_request", server.rooms["TEST-ROOM"])
        self.assertEqual(host.socket.messages[-1]["type"], "private_new_match_started")
        self.assertEqual(guest.socket.messages[-1]["type"], "private_new_match_started")
        await server.request_private_new_match(host, "private-request-2")
        self.assertEqual(host.socket.messages[-1]["code"], "NEW_MATCH_REQUEST_COOLDOWN")
        self.assertGreaterEqual(host.socket.messages[-1]["retry_after"], 1)

    async def test_ranked_new_match_is_disabled(self) -> None:
        match_id = "test-rematch"
        first = self.make_client("first", "Bir", match_id)
        second = self.make_client("second", "İki", match_id)
        server.clients.update(first=first, second=second)
        server.active_matches[match_id] = {
            "players": ["first", "second"],
            "marks": {"first": "X", "second": "O"},
            "board": {"rows": ["A", "B", "C"], "cols": ["D", "E", "F"], "round": 1},
            "cells": [{"mark": "X", "player": "Eski Oyuncu"}] + [None] * 8,
            "current": "O",
            "turn_version": 4,
            "turn_deadline": 123,
            "room_id": match_id,
            "realtime_private": True,
            "league_mode": "all",
            "settled": False,
        }

        await server.request_ranked_new_match(first, {"match_id": match_id, "request_id": "ranked-request-1"})
        self.assertEqual(server.active_matches[match_id]["cells"][0]["player"], "Eski Oyuncu")
        self.assertEqual(first.socket.messages[-1]["code"], "RANKED_NEW_MATCH_DISABLED")
        await server.respond_ranked_new_match(second, {"match_id": match_id, "request_id": "ranked-request-1", "accepted": True})
        self.assertEqual(second.socket.messages[-1]["code"], "RANKED_NEW_MATCH_DISABLED")
        self.assertEqual(server.active_matches[match_id]["cells"][0]["player"], "Eski Oyuncu")

    async def test_private_concede_finishes_for_both_players(self) -> None:
        host = self.make_client("host", "Ev Sahibi")
        guest = self.make_client("guest", "Misafir")
        host.room = guest.room = "TEST-CONCEDE"
        server.clients.update(host=host, guest=guest)
        server.rooms["TEST-CONCEDE"] = {"members": ["host", "guest"], "duration": 15, "created": 0.0}

        await server.concede_private_match(host)

        self.assertEqual(host.socket.messages[-1], {"type": "private_concede_result", "result": "loss", "conceded": True})
        self.assertEqual(guest.socket.messages[-1], {"type": "private_concede_result", "result": "win", "conceded": False})

    async def test_ranked_concede_awards_the_opponent(self) -> None:
        match_id = "test-ranked-concede"
        first = self.make_client("first", "Bir", match_id)
        second = self.make_client("second", "İki", match_id)
        server.clients.update(first=first, second=second)
        server.active_matches[match_id] = {"players": ["first", "second"], "settled": False}

        with patch("server.finish_ranked_match", new_callable=AsyncMock) as finish:
            await server.concede_ranked_match(first, {"match_id": match_id})

        finish.assert_awaited_once_with(match_id, "second", "Rakip maçtan çekildi", "concede")


class HttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client = TestClient(server.app)

    def test_health_and_security_headers(self) -> None:
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["x-content-type-options"], "nosniff")
        self.assertEqual(response.headers["x-frame-options"], "DENY")
        self.assertIn("frame-ancestors 'none'", response.headers["content-security-policy"])
        self.assertNotIn("script-src 'self' 'unsafe-inline'", response.headers["content-security-policy"])

    def test_large_player_payload_is_compressed_and_cacheable(self) -> None:
        response = self.client.get("/players.json", headers={"Accept-Encoding": "gzip"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get("content-encoding"), "gzip")
        self.assertIn("max-age=3600", response.headers["cache-control"])

    def test_game_sounds_are_served_as_cacheable_audio(self) -> None:
        for filename in (
            "match-start.mp3",
            "correct-move.mp3",
            "wrong-move.mp3",
            "countdown.mp3",
            "timeout.mp3",
            "ranked-search.mp3",
            "goal.mp3",
        ):
            response = self.client.get(f"/sounds/{filename}")
            self.assertEqual(response.status_code, 200, filename)
            self.assertEqual(response.headers["content-type"], "audio/mpeg", filename)
            self.assertIn("max-age=604800", response.headers["cache-control"], filename)

    def test_pwa_manifest_and_root_service_worker_are_available(self) -> None:
        manifest_response = self.client.get("/manifest.json")
        self.assertEqual(manifest_response.status_code, 200)
        self.assertTrue(manifest_response.headers["content-type"].startswith("application/manifest+json"))
        self.assertEqual(manifest_response.headers["cache-control"], "no-cache")
        manifest = manifest_response.json()
        self.assertEqual(manifest["name"], "Hattriko - Futbol XOX")
        self.assertEqual(manifest["short_name"], "Hattriko")
        self.assertEqual(manifest["start_url"], "/")
        self.assertEqual(manifest["display"], "standalone")
        self.assertEqual(manifest["scope"], "/")
        self.assertEqual(manifest["theme_color"], "#0f172a")
        self.assertEqual(manifest["background_color"], "#0f172a")
        self.assertEqual({icon["sizes"] for icon in manifest["icons"]}, {"192x192", "512x512"})
        for icon in manifest["icons"]:
            self.assertEqual(self.client.get(icon["src"]).status_code, 200)

        worker_response = self.client.get("/sw.js")
        self.assertEqual(worker_response.status_code, 200)
        self.assertTrue(worker_response.headers["content-type"].startswith("application/javascript"))
        self.assertEqual(worker_response.headers["service-worker-allowed"], "/")
        self.assertEqual(worker_response.headers["cache-control"], "no-cache")
        self.assertIn("/players.json", worker_response.text)
        self.assertIn("/assets/pwa.js", worker_response.text)
        self.assertIn("/sounds/goal.mp3", worker_response.text)

    def test_legacy_login_rate_limit(self) -> None:
        server.http_rate_buckets.clear()
        payload = {"identifier": "test-user", "password": "password123"}
        for _ in range(10):
            self.client.post("/api/auth/login", json=payload)
        limited = self.client.post("/api/auth/login", json=payload)
        self.assertEqual(limited.status_code, 429)
        self.assertIn("Retry-After", limited.headers)


class VercelSQLiteTests(unittest.TestCase):
    def run_vercel_import(self, extra_environment: dict[str, str]) -> subprocess.CompletedProcess[str]:
        environment = os.environ.copy()
        environment.update(
            {
                "VERCEL": "1",
                "HATTRIKO_ENABLE_LEGACY_AUTH": "0",
                **extra_environment,
            }
        )
        return subprocess.run(
            [
                sys.executable,
                "-c",
                "import server; print(server.SQLITE_STATE_ENABLED); print(server.DB_PATH)",
            ],
            cwd=Path(__file__).resolve().parents[1],
            env=environment,
            capture_output=True,
            text=True,
            check=False,
        )

    def test_vercel_import_skips_sqlite_by_default(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "read-only-build" / "hattriko.sqlite"
            result = self.run_vercel_import(
                {
                    "HATTRIKO_ENABLE_VERCEL_SQLITE_STATE": "0",
                    "HATTRIKO_DB_PATH": str(database_path),
                }
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("False", result.stdout)
            self.assertFalse(database_path.exists())

    def test_vercel_import_survives_an_unwritable_sqlite_path(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            blocked_parent = Path(directory) / "not-a-directory"
            blocked_parent.write_text("blocked", encoding="utf-8")
            result = self.run_vercel_import(
                {
                    "HATTRIKO_ENABLE_VERCEL_SQLITE_STATE": "1",
                    "HATTRIKO_DB_PATH": str(blocked_parent / "hattriko.sqlite"),
                }
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("False", result.stdout)

    def test_vercel_ephemeral_sqlite_uses_non_wal_database(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            database_path = Path(directory) / "tmp" / "hattriko.sqlite"
            environment = {
                "HATTRIKO_ENABLE_VERCEL_SQLITE_STATE": "1",
                "HATTRIKO_DB_PATH": str(database_path),
            }
            result = self.run_vercel_import(environment)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertTrue(database_path.exists())
            connection = sqlite3.connect(database_path)
            try:
                journal_mode = connection.execute("PRAGMA journal_mode").fetchone()[0]
            finally:
                connection.close()
            self.assertNotEqual(journal_mode.lower(), "wal")


if __name__ == "__main__":
    unittest.main()
