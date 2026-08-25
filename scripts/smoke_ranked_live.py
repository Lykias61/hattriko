"""Run a disposable end-to-end ranked match against Supabase and local Uvicorn.

The script creates two confirmed test users, authenticates both WebSocket
clients, matches them, settles the game by disconnect forfeit, applies both ELO
claims, validates ranked stats, and deletes the test users in a ``finally``
block. It never prints credentials or access tokens.
"""

from __future__ import annotations

import asyncio
import json
import os
import secrets
from dataclasses import dataclass
from typing import Any

import requests
import websockets
from dotenv import load_dotenv


load_dotenv()

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_PUBLISHABLE_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]
SUPABASE_SECRET_KEY = os.environ["SUPABASE_SECRET_KEY"]
WEBSOCKET_URL = os.getenv("HATTRIKO_SMOKE_WEBSOCKET_URL", "ws://127.0.0.1:8000/ws")
TIMEOUT_SECONDS = 30


@dataclass
class TestUser:
    user_id: str
    email: str
    password: str
    access_token: str = ""


def admin_headers() -> dict[str, str]:
    return {
        "apikey": SUPABASE_SECRET_KEY,
        "Authorization": f"Bearer {SUPABASE_SECRET_KEY}",
        "Content-Type": "application/json",
        "User-Agent": "hattriko-ranked-smoke/1.0",
    }


def create_test_user(index: int, run_id: str) -> TestUser:
    email = f"ranked-smoke-{run_id}-{index}@example.com"
    password = f"Smoke-{secrets.token_urlsafe(18)}!"
    response = requests.post(
        f"{SUPABASE_URL}/auth/v1/admin/users",
        headers=admin_headers(),
        json={
            "email": email,
            "password": password,
            "email_confirm": True,
            "user_metadata": {"username": f"Smoke{run_id}{index}"},
        },
        timeout=20,
    )
    response.raise_for_status()
    user_id = str(response.json()["id"])
    return TestUser(user_id=user_id, email=email, password=password)


def login(user: TestUser) -> None:
    response = requests.post(
        f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
        headers={
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Content-Type": "application/json",
            "User-Agent": "hattriko-ranked-smoke/1.0",
        },
        json={"email": user.email, "password": user.password},
        timeout=20,
    )
    response.raise_for_status()
    user.access_token = str(response.json()["access_token"])


def call_rpc(user: TestUser, function_name: str, body: dict[str, Any]) -> Any:
    response = requests.post(
        f"{SUPABASE_URL}/rest/v1/rpc/{function_name}",
        headers={
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": f"Bearer {user.access_token}",
            "Content-Type": "application/json",
            "User-Agent": "hattriko-ranked-smoke/1.0",
        },
        json=body,
        timeout=20,
    )
    response.raise_for_status()
    return response.json()


def delete_test_user(user: TestUser) -> None:
    response = requests.delete(
        f"{SUPABASE_URL}/auth/v1/admin/users/{user.user_id}",
        headers=admin_headers(),
        timeout=20,
    )
    if response.status_code not in {200, 204, 404}:
        response.raise_for_status()


async def receive_type(socket: Any, expected: str) -> dict[str, Any]:
    async with asyncio.timeout(TIMEOUT_SECONDS):
        while True:
            message = json.loads(await socket.recv())
            if message.get("type") == expected:
                return message
            if message.get("type") in {"error", "server_error", "server_config_error", "auth_required"}:
                raise RuntimeError(f"WebSocket failure: {message.get('code') or message.get('message')}")


async def authenticate(socket: Any, user: TestUser) -> None:
    await receive_type(socket, "hello")
    await socket.send(json.dumps({"type": "authenticate", "token": user.access_token}))
    authenticated = await receive_type(socket, "auth_ok")
    if authenticated.get("auth_source") != "supabase":
        raise RuntimeError("Socket did not authenticate through Supabase")


async def run_match(first: TestUser, second: TestUser) -> tuple[str, dict[str, Any], dict[str, Any]]:
    first_socket = await websockets.connect(WEBSOCKET_URL, origin="http://127.0.0.1:8000")
    second_socket = await websockets.connect(WEBSOCKET_URL, origin="http://127.0.0.1:8000")
    try:
        await authenticate(first_socket, first)
        await authenticate(second_socket, second)

        await first_socket.send(json.dumps({"type": "queue_ranked", "league_mode": "all"}))
        await receive_type(first_socket, "queue_status")
        await second_socket.send(json.dumps({"type": "queue_ranked", "league_mode": "all"}))

        first_match, second_match = await asyncio.gather(
            receive_type(first_socket, "match_found"),
            receive_type(second_socket, "match_found"),
        )
        if first_match.get("match_id") != second_match.get("match_id"):
            raise RuntimeError("Matched clients received different match ids")
        if first_match.get("league_mode") != "all" or second_match.get("league_mode") != "all":
            raise RuntimeError("Matched clients did not receive their selected ranked mode")

        # Exercise the reconnect-grace/forfeit path and produce a real claim.
        await second_socket.close()
        result = await receive_type(first_socket, "ranked_result")
        if result.get("result") != "win":
            raise RuntimeError("Connected player did not win the disconnect forfeit")
        return str(first_match["match_id"]), first_match, second_match
    finally:
        await first_socket.close()
        await second_socket.close()


async def main() -> None:
    run_id = secrets.token_hex(4)
    users: list[TestUser] = []
    try:
        users = [create_test_user(1, run_id), create_test_user(2, run_id)]
        for user in users:
            login(user)

        match_id, first_match, second_match = await run_match(users[0], users[1])
        winner_result = call_rpc(users[0], "apply_match_elo", {"p_match_id": match_id})
        loser_result = call_rpc(users[1], "apply_match_elo", {"p_match_id": match_id})
        winner_change = int(winner_result[0]["point_change"])
        loser_change = int(loser_result[0]["point_change"])
        if winner_change <= 0 or loser_change >= 0:
            raise RuntimeError("ELO claim directions are invalid")

        winner_stats = call_rpc(users[0], "get_my_ranked_stats", {})
        loser_stats = call_rpc(users[1], "get_my_ranked_stats", {})
        if int(winner_stats[0]["wins"]) != 1 or int(loser_stats[0]["losses"]) != 1:
            raise RuntimeError("Ranked stats were not recorded")

        print(
            "ranked_smoke=passed "
            f"same_match={first_match['match_id'] == second_match['match_id']} "
            f"winner_delta={winner_change} loser_delta={loser_change}"
        )
    finally:
        for user in reversed(users):
            try:
                delete_test_user(user)
            except requests.RequestException as error:
                print(f"cleanup_warning={type(error).__name__}")


if __name__ == "__main__":
    asyncio.run(main())
