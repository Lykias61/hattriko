"""HatTriko web and WebSocket server.

Run with:
    .venv\\Scripts\\python.exe -m uvicorn server:app --host 127.0.0.1 --port 8000

Browser registration, e-mail verification and sessions use Supabase Auth.
The SQLite/SMTP auth endpoints remain available only as a development fallback.
"""

from __future__ import annotations

import asyncio
from collections import defaultdict, deque
from contextlib import asynccontextmanager
import hashlib
import hmac
import json
import os
import random
import re
import secrets
import smtplib
import sqlite3
import time
import uuid
from dataclasses import dataclass, field
from email.message import EmailMessage
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

from fastapi import FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from starlette.requests import Request as StarletteRequest
from starlette.responses import JSONResponse, Response
from starlette.middleware.gzip import GZipMiddleware


ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")
IS_VERCEL = bool(os.getenv("VERCEL"))
DATA_DIR = ROOT / "data"
# Vercel deploys application files on a read-only filesystem. Game data comes
# from the JSON files above and account/ranked data comes from Supabase, so the
# legacy SQLite state is intentionally off there by default. Set this to 1 only
# when an ephemeral /tmp snapshot store is explicitly wanted.
ENABLE_VERCEL_SQLITE_STATE = os.getenv("HATTRIKO_ENABLE_VERCEL_SQLITE_STATE", "0") == "1"
SQLITE_STATE_ENABLED = not IS_VERCEL or ENABLE_VERCEL_SQLITE_STATE
DEFAULT_DB_PATH = (
    Path("/tmp/hattriko/hattriko.sqlite") if IS_VERCEL else DATA_DIR / "hattriko.sqlite"
)
DB_PATH = Path(os.getenv("HATTRIKO_DB_PATH", str(DEFAULT_DB_PATH)))
CANONICAL_PUBLIC_URL = "https://www.hattriko.com"
DEFAULT_PUBLIC_URL = CANONICAL_PUBLIC_URL if IS_VERCEL else "http://127.0.0.1:8000"
PUBLIC_URL = os.getenv("HATTRIKO_PUBLIC_URL", DEFAULT_PUBLIC_URL).rstrip("/")
APP_ENV = os.getenv("HATTRIKO_ENV", "production" if IS_VERCEL else "development").lower()
ALLOWED_WEBSOCKET_ORIGINS = {PUBLIC_URL, CANONICAL_PUBLIC_URL}
if vercel_deployment_host := os.getenv("VERCEL_URL", "").strip().strip("/"):
    ALLOWED_WEBSOCKET_ORIGINS.add(f"https://{vercel_deployment_host}")
ENABLE_LEGACY_AUTH = os.getenv(
    "HATTRIKO_ENABLE_LEGACY_AUTH",
    "1" if APP_ENV != "production" and not IS_VERCEL else "0",
) == "1"
DEV_SHOW_CODE = os.getenv("HATTRIKO_DEV_SHOW_CODE", "1" if APP_ENV != "production" else "0") == "1"
APP_SECRET = os.getenv("HATTRIKO_APP_SECRET", "hattriko-local-development-secret")
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://mklvyckqobnpimzvpjpe.supabase.co").rstrip("/")
SUPABASE_PUBLISHABLE_KEY = os.getenv(
    "SUPABASE_PUBLISHABLE_KEY",
    "sb_publishable_49U0GRjfl-_YzuTTvm7PNw__5NkibIa",
).strip()
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY", "").strip()
SUPABASE_RANKED_SCHEMA_READY = False
if ENABLE_LEGACY_AUTH and APP_ENV == "production" and APP_SECRET == "hattriko-local-development-secret":
    raise RuntimeError("Production ortamında HATTRIKO_APP_SECRET tanımlanmalı.")
if APP_ENV == "production" and not SUPABASE_URL.startswith("https://"):
    raise RuntimeError("Production ortamında SUPABASE_URL HTTPS kullanmalı.")
if SUPABASE_PUBLISHABLE_KEY.startswith("sb_secret_"):
    raise RuntimeError("SUPABASE_PUBLISHABLE_KEY alanına secret/service-role anahtarı yazılamaz.")
if SUPABASE_SECRET_KEY and not SUPABASE_SECRET_KEY.startswith("sb_secret_"):
    raise RuntimeError("SUPABASE_SECRET_KEY geçerli bir sb_secret anahtarı olmalı.")
SESSION_SECONDS = 60 * 60 * 24 * 30
VERIFY_SECONDS = 60 * 20
ALLOWED_DURATIONS = {0, 15, 30, 60}
SUPABASE_RESPONSE_LIMIT = 256 * 1024
SUPABASE_TIMEOUT_SECONDS = 8
MATCHMAKING_CLOSE_ELO = 100
MATCHMAKING_RANDOM_AFTER_SECONDS = 10
RANKED_RECONNECT_GRACE_SECONDS = 15
NEW_MATCH_APPROVAL_SECONDS = 6
NEW_MATCH_COOLDOWN_SECONDS = 30
ELO_MAX_RATING_EFFECT = 0.10
ELO_FULL_EFFECT_GAP = 400


class ClosingSQLiteConnection(sqlite3.Connection):
    """Commit/rollback like sqlite3's context manager, then release the file."""

    def __exit__(self, exc_type: Any, exc_value: Any, traceback: Any) -> bool:
        try:
            return bool(super().__exit__(exc_type, exc_value, traceback))
        finally:
            self.close()


def db() -> sqlite3.Connection:
    if not SQLITE_STATE_ENABLED:
        raise sqlite3.OperationalError("Yerel SQLite durumu bu ortamda devre dışı.")
    connection = sqlite3.connect(DB_PATH, timeout=15, factory=ClosingSQLiteConnection)
    connection.row_factory = sqlite3.Row
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        # WAL writes sidecar files and must never be enabled in Vercel's
        # serverless filesystem. Keep it for the existing local SQLite flow.
        if not IS_VERCEL:
            connection.execute("PRAGMA journal_mode = WAL")
    except Exception:
        pass
    return connection


def init_db() -> None:
    global SQLITE_STATE_ENABLED
    if not SQLITE_STATE_ENABLED:
        return
    try:
        # Keep all writes in Vercel's allowed scratch area. On local installs
        # this preserves the existing data/hattriko.sqlite behavior.
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        with db() as connection:
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                  id INTEGER PRIMARY KEY AUTOINCREMENT,
                  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
                  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                  password_hash TEXT NOT NULL,
                  password_salt TEXT NOT NULL,
                  verified INTEGER NOT NULL DEFAULT 0,
                  verification_hash TEXT,
                  verification_expires INTEGER,
                  mmr INTEGER NOT NULL DEFAULT 1000,
                  created_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                  token_hash TEXT PRIMARY KEY,
                  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                  expires_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS ranked_results (
                  id TEXT PRIMARY KEY,
                  winner_id INTEGER NOT NULL REFERENCES users(id),
                  loser_id INTEGER NOT NULL REFERENCES users(id),
                  winner_delta INTEGER NOT NULL,
                  loser_delta INTEGER NOT NULL,
                  created_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS ranked_match_snapshots (
                  id TEXT PRIMARY KEY,
                  state_json TEXT NOT NULL,
                  updated_at INTEGER NOT NULL
                );
                """
            )
    except Exception as error:
        if not IS_VERCEL:
            raise
        SQLITE_STATE_ENABLED = False
        print(f"[HatTriko SQLite] Vercel yerel durum deposu kapatıldı: {type(error).__name__}", flush=True)


def normalize_email(value: str) -> str:
    return value.strip().lower()


def validate_email(value: str) -> bool:
    return bool(re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value))


def hash_password(password: str, salt: bytes | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 310_000)
    return digest.hex(), salt.hex()


def password_matches(password: str, expected: str, salt_hex: str) -> bool:
    actual, _ = hash_password(password, bytes.fromhex(salt_hex))
    return hmac.compare_digest(actual, expected)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def code_hash(email: str, code: str) -> str:
    return hashlib.sha256(f"{APP_SECRET}:{email}:{code}".encode("utf-8")).hexdigest()


def public_user(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "username": row["username"],
        "email": row["email"],
        "verified": bool(row["verified"]),
        "mmr": row["mmr"],
    }


def user_for_token(token: str | None) -> sqlite3.Row | None:
    if not token:
        return None
    now = int(time.time())
    with db() as connection:
        connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
        return connection.execute(
            """SELECT users.* FROM sessions
               JOIN users ON users.id = sessions.user_id
               WHERE sessions.token_hash = ? AND sessions.expires_at > ?""",
            (token_hash(token), now),
        ).fetchone()


class SupabaseAuthError(RuntimeError):
    """A safe, token-free Supabase authentication failure."""


class SupabaseClaimError(RuntimeError):
    """A safe, credential-free ranked claim persistence failure."""


class SupabaseRealtimeError(RuntimeError):
    """A safe, credential-free Realtime Broadcast failure."""


def check_supabase_ranked_schema() -> bool:
    if not SUPABASE_SECRET_KEY:
        return False
    try:
        request = Request(
            f"{SUPABASE_URL}/rest/v1/ranked_elo_claims?select=rating_delta&limit=1",
            headers={
                "Accept": "application/json",
                "Authorization": f"Bearer {SUPABASE_SECRET_KEY}",
                "apikey": SUPABASE_SECRET_KEY,
                "User-Agent": "HatTriko/1.0",
            },
            method="GET",
        )
        with urlopen(request, timeout=SUPABASE_TIMEOUT_SECONDS) as response:
            response.read(1)
            return response.status == 200
    except (HTTPError, URLError, TimeoutError, OSError, ValueError):
        return False


def _supabase_get_json(path: str, access_token: str) -> Any:
    if not SUPABASE_URL or not SUPABASE_PUBLISHABLE_KEY:
        raise SupabaseAuthError("not_configured")
    if not access_token or len(access_token) > 8_192 or any(character.isspace() for character in access_token):
        raise SupabaseAuthError("invalid_token")

    try:
        request = Request(
            f"{SUPABASE_URL}{path}",
            headers={
                "Accept": "application/json",
                "Authorization": f"Bearer {access_token}",
                "apikey": SUPABASE_PUBLISHABLE_KEY,
                "User-Agent": "HatTriko/1.0",
            },
            method="GET",
        )
        with urlopen(request, timeout=SUPABASE_TIMEOUT_SECONDS) as response:
            raw = response.read(SUPABASE_RESPONSE_LIMIT + 1)
    except HTTPError as error:
        status = error.code
        error.close()
        if status not in {401, 403}:
            print(f"[HatTriko Supabase] upstream HTTP {status}", flush=True)
        raise SupabaseAuthError("invalid_token" if status in {401, 403} else "upstream_error") from None
    except (URLError, TimeoutError, OSError, ValueError) as error:
        print(f"[HatTriko Supabase] upstream bağlantı hatası: {type(error).__name__}", flush=True)
        raise SupabaseAuthError("upstream_unavailable") from None

    if len(raw) > SUPABASE_RESPONSE_LIMIT:
        raise SupabaseAuthError("response_too_large")
    try:
        return json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise SupabaseAuthError("invalid_response") from None


def supabase_user_for_token(access_token: str) -> dict[str, Any]:
    auth_user = _supabase_get_json("/auth/v1/user", access_token)
    if not isinstance(auth_user, dict):
        raise SupabaseAuthError("invalid_user")
    try:
        user_id = str(uuid.UUID(str(auth_user.get("id", ""))))
    except (ValueError, TypeError, AttributeError):
        raise SupabaseAuthError("invalid_user") from None

    query = urlencode({"id": f"eq.{user_id}", "select": "username,elo_rating", "limit": "1"})
    profiles = _supabase_get_json(f"/rest/v1/profiles?{query}", access_token)
    if not isinstance(profiles, list) or len(profiles) != 1 or not isinstance(profiles[0], dict):
        raise SupabaseAuthError("profile_not_found")
    profile = profiles[0]
    username = str(profile.get("username") or "").strip()
    if not username or len(username) > 80:
        raise SupabaseAuthError("invalid_profile")
    try:
        elo_rating = int(profile.get("elo_rating"))
    except (TypeError, ValueError):
        raise SupabaseAuthError("invalid_profile") from None
    if elo_rating < 0:
        raise SupabaseAuthError("invalid_profile")
    return {
        "id": user_id,
        "username": username,
        "mmr": elo_rating,
        "auth_source": "supabase",
    }


def upsert_supabase_ranked_claims(
    match_id: str,
    winner_id: str,
    loser_id: str,
    winner_delta: int,
    loser_delta: int,
) -> None:
    if not SUPABASE_SECRET_KEY:
        raise SupabaseClaimError("secret_not_configured")
    if not re.fullmatch(r"[0-9a-f]{32}", match_id):
        raise SupabaseClaimError("invalid_match")
    try:
        winner_uuid = str(uuid.UUID(winner_id))
        loser_uuid = str(uuid.UUID(loser_id))
    except (ValueError, TypeError, AttributeError):
        raise SupabaseClaimError("invalid_user") from None
    if winner_uuid == loser_uuid:
        raise SupabaseClaimError("invalid_players")

    body = json.dumps(
        [
            {
                "match_id": match_id,
                "user_id": winner_uuid,
                "is_winner": True,
                "rating_delta": winner_delta,
            },
            {
                "match_id": match_id,
                "user_id": loser_uuid,
                "is_winner": False,
                "rating_delta": loser_delta,
            },
        ],
        separators=(",", ":"),
    ).encode("utf-8")
    query = urlencode({"on_conflict": "match_id,user_id"})
    try:
        request = Request(
            f"{SUPABASE_URL}/rest/v1/ranked_elo_claims?{query}",
            data=body,
            headers={
                "Accept": "application/json",
                "Content-Type": "application/json",
                "Prefer": "resolution=ignore-duplicates,return=minimal",
                "apikey": SUPABASE_SECRET_KEY,
                "User-Agent": "HatTriko/1.0",
            },
            method="POST",
        )
        with urlopen(request, timeout=SUPABASE_TIMEOUT_SECONDS) as response:
            if response.status not in {200, 201, 204}:
                raise SupabaseClaimError("unexpected_status")
            if len(response.read(SUPABASE_RESPONSE_LIMIT + 1)) > SUPABASE_RESPONSE_LIMIT:
                raise SupabaseClaimError("response_too_large")
    except HTTPError as error:
        status = error.code
        error.close()
        print(f"[HatTriko Supabase] ranked claim HTTP {status}", flush=True)
        raise SupabaseClaimError("upstream_error") from None
    except (URLError, TimeoutError, OSError, ValueError) as error:
        print(f"[HatTriko Supabase] ranked claim bağlantı hatası: {type(error).__name__}", flush=True)
        raise SupabaseClaimError("upstream_unavailable") from None


def supabase_realtime_broadcast(
    room_id: str,
    event: str,
    payload: dict[str, Any],
    *,
    private: bool = False,
) -> None:
    """Publish a validated game event through Supabase Realtime's REST bridge."""
    if not re.fullmatch(r"[0-9A-Za-z_-]{1,128}", room_id):
        raise SupabaseRealtimeError("invalid_room")
    if not re.fullmatch(r"[a-z_]{1,48}", event):
        raise SupabaseRealtimeError("invalid_event")
    api_key = SUPABASE_SECRET_KEY if private else (SUPABASE_SECRET_KEY or SUPABASE_PUBLISHABLE_KEY)
    if not api_key:
        raise SupabaseRealtimeError("key_not_configured")
    topic = f"room_{room_id}"
    query = "?private=true" if private else ""
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    request = Request(
        f"{SUPABASE_URL}/realtime/v1/api/broadcast/{quote(topic, safe='')}/events/{quote(event, safe='')}{query}",
        data=body,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "apikey": api_key,
            "User-Agent": "HatTriko/1.0",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=SUPABASE_TIMEOUT_SECONDS) as response:
            if response.status not in {200, 201, 202, 204}:
                raise SupabaseRealtimeError("unexpected_status")
            if len(response.read(SUPABASE_RESPONSE_LIMIT + 1)) > SUPABASE_RESPONSE_LIMIT:
                raise SupabaseRealtimeError("response_too_large")
    except HTTPError as error:
        status = error.code
        error.close()
        print(f"[HatTriko Realtime] broadcast HTTP {status}", flush=True)
        raise SupabaseRealtimeError("upstream_error") from None
    except (URLError, TimeoutError, OSError, ValueError) as error:
        print(f"[HatTriko Realtime] broadcast bağlantı hatası: {type(error).__name__}", flush=True)
        raise SupabaseRealtimeError("upstream_unavailable") from None


async def broadcast_ranked_event(match: dict[str, Any], event: str, payload: dict[str, Any]) -> None:
    if not match.get("realtime_private"):
        return
    try:
        await asyncio.to_thread(
            supabase_realtime_broadcast,
            match["room_id"],
            event,
            payload,
            private=True,
        )
    except SupabaseRealtimeError:
        # The authenticated WebSocket stream remains an ordered fallback.
        print(f"[HatTriko Realtime] {match['room_id']} için {event} WebSocket yedeğine düştü.", flush=True)


async def authenticate_socket_token(token: str) -> dict[str, Any] | None:
    token = token.strip()
    if not token or len(token) > 8_192:
        return None

    # Supabase access tokens are JWTs. Avoid an unnecessary network request for
    # the opaque local-development tokens generated by the legacy auth flow.
    if token.count(".") == 2:
        try:
            return await asyncio.to_thread(supabase_user_for_token, token)
        except SupabaseAuthError:
            return None

    if ENABLE_LEGACY_AUTH and APP_ENV != "production":
        local_user = await asyncio.to_thread(user_for_token, token)
        if local_user:
            return {
                "id": local_user["id"],
                "username": local_user["username"],
                "mmr": local_user["mmr"],
                "auth_source": "local",
            }
    return None


def bearer_token(authorization: str | None) -> str | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    return authorization.split(" ", 1)[1].strip()


def require_user(authorization: str | None) -> sqlite3.Row:
    user = user_for_token(bearer_token(authorization))
    if not user:
        raise HTTPException(status_code=401, detail="Oturum geçersiz veya süresi dolmuş.")
    return user


def send_verification_email(email: str, username: str, code: str) -> bool:
    host = os.getenv("HATTRIKO_SMTP_HOST")
    if not host:
        print(f"[HatTriko doğrulama] {email} için kod: {code}", flush=True)
        return False
    port = int(os.getenv("HATTRIKO_SMTP_PORT", "587"))
    sender = os.getenv("HATTRIKO_SMTP_FROM", os.getenv("HATTRIKO_SMTP_USER", "noreply@hattriko.local"))
    link = f"{PUBLIC_URL}/?verify_email={quote(email)}&code={quote(code)}"
    message = EmailMessage()
    message["Subject"] = "HatTriko hesabını doğrula"
    message["From"] = sender
    message["To"] = email
    message.set_content(
        f"Merhaba {username},\n\nHatTriko doğrulama kodun: {code}\n"
        f"Doğrulama bağlantın: {link}\n\nKod 20 dakika geçerlidir."
    )
    with smtplib.SMTP(host, port, timeout=15) as smtp:
        if os.getenv("HATTRIKO_SMTP_TLS", "1") == "1":
            smtp.starttls()
        smtp_user = os.getenv("HATTRIKO_SMTP_USER")
        if smtp_user:
            smtp.login(smtp_user, os.getenv("HATTRIKO_SMTP_PASSWORD", ""))
        smtp.send_message(message)
    return True


class RegisterBody(BaseModel):
    username: str = Field(min_length=3, max_length=24)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    password_confirm: str = Field(min_length=8, max_length=128)


class VerifyBody(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    code: str = Field(pattern=r"^\d{6}$")


class LoginBody(BaseModel):
    identifier: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class ResendBody(BaseModel):
    email: str = Field(min_length=5, max_length=254)


@asynccontextmanager
async def app_lifespan(_: FastAPI):
    global SUPABASE_RANKED_SCHEMA_READY
    SUPABASE_RANKED_SCHEMA_READY = await asyncio.to_thread(check_supabase_ranked_schema)
    for match_id in restore_ranked_match_snapshots():
        match = active_matches[match_id]
        for socket_id in list(match["players"]):
            player = clients[socket_id]
            if player.disconnect_token:
                asyncio.create_task(
                    ranked_disconnect_grace(socket_id, match_id, player.disconnect_token)
                )
        asyncio.create_task(ranked_turn_timeout(match_id, match["turn_version"]))
    yield


app = FastAPI(title="HatTriko API", version="1.0.0", lifespan=app_lifespan)
app.add_middleware(GZipMiddleware, minimum_size=1_000, compresslevel=6)
try:
    init_db()
except Exception as error:
    # A deployment must never fail to import merely because the optional local
    # SQLite fallback cannot be opened on Vercel's read-only filesystem.
    if not IS_VERCEL:
        raise
    SQLITE_STATE_ENABLED = False
    print(f"[HatTriko SQLite] Vercel başlangıç deposu atlandı: {type(error).__name__}", flush=True)

HTTP_RATE_LIMITS: dict[str, tuple[int, int]] = {
    "/api/auth/login": (10, 300),
    "/api/auth/register": (5, 3_600),
    "/api/auth/verify": (12, 3_600),
    "/api/auth/resend": (6, 3_600),
}
http_rate_buckets: dict[tuple[str, str], deque[float]] = defaultdict(deque)


def apply_security_headers(response: Response) -> None:
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault(
        "Content-Security-Policy",
        "default-src 'self'; "
        "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; "
        "script-src 'self' https://cdn.jsdelivr.net; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com data:; "
        "img-src 'self' data: https:; "
        "connect-src 'self' ws: wss: https://*.supabase.co",
    )
    if APP_ENV == "production":
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")


@app.middleware("http")
async def secure_and_rate_limit_http(request: StarletteRequest, call_next: Any) -> Response:
    limit = HTTP_RATE_LIMITS.get(request.url.path) if request.method == "POST" else None
    if limit:
        maximum, window_seconds = limit
        address = request.client.host if request.client else "unknown"
        now = time.monotonic()
        bucket = http_rate_buckets[(address, request.url.path)]
        while bucket and now - bucket[0] >= window_seconds:
            bucket.popleft()
        if len(bucket) >= maximum:
            response = JSONResponse(
                {"detail": "Çok fazla deneme yapıldı. Lütfen daha sonra tekrar dene."},
                status_code=429,
                headers={"Retry-After": str(max(1, int(window_seconds - (now - bucket[0]))))},
            )
            apply_security_headers(response)
            return response
        bucket.append(now)

    response = await call_next(request)
    if request.url.path in {"/assets/app.js", "/assets/pwa.js", "/assets/styles.css", "/manifest.json", "/sw.js"}:
        response.headers["Cache-Control"] = "no-cache"
    elif request.url.path.startswith("/assets/"):
        response.headers.setdefault("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800")
    elif request.url.path.startswith("/sounds/"):
        response.headers.setdefault("Cache-Control", "public, max-age=604800, stale-while-revalidate=2592000")
    apply_security_headers(response)
    return response


def require_legacy_auth_enabled() -> None:
    if not ENABLE_LEGACY_AUTH:
        raise HTTPException(status_code=404, detail="Legacy yerel auth bu ortamda devre dışı.")
    if not SQLITE_STATE_ENABLED:
        raise HTTPException(status_code=503, detail="Legacy yerel auth depolaması bu ortamda kullanılamıyor.")


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "HatTriko",
        "public_url": PUBLIC_URL,
        "websocket": "/ws",
        "ranked_configured": bool(SUPABASE_SECRET_KEY),
        "ranked_schema_ready": SUPABASE_RANKED_SCHEMA_READY,
        "sqlite_state": "ephemeral" if IS_VERCEL and SQLITE_STATE_ENABLED else "disabled" if not SQLITE_STATE_ENABLED else "local",
    }


@app.get("/api/online-stats")
async def online_stats() -> dict[str, Any]:
    """Return the current in-process presence and matchmaking snapshot.

    The browser treats this endpoint as an optional enhancement, so static
    deployments can still render the counter with its local fallback value.
    """
    connected_players = sum(1 for client in clients.values() if client.connected)
    active_match_count = sum(1 for match in active_matches.values() if not match.get("settled"))
    waiting_players = sum(
        1
        for client_id in ranked_queue
        if (client := clients.get(client_id)) is not None and client.connected
    )
    return {
        "online": connected_players,
        "active_matches": active_match_count,
        "waiting": waiting_players,
        "updated_at": int(time.time()),
    }


async def issue_verification(row: sqlite3.Row) -> tuple[str, bool]:
    code = f"{secrets.randbelow(900_000) + 100_000:06d}"
    email = normalize_email(row["email"])
    expires = int(time.time()) + VERIFY_SECONDS
    with db() as connection:
        connection.execute(
            "UPDATE users SET verification_hash = ?, verification_expires = ? WHERE id = ?",
            (code_hash(email, code), expires, row["id"]),
        )
    try:
        sent = await asyncio.to_thread(send_verification_email, email, row["username"], code)
    except (OSError, smtplib.SMTPException) as error:
        print(f"[HatTriko SMTP hatası] {error}", flush=True)
        sent = False
    return code, sent


@app.post("/api/auth/register", status_code=201)
async def register(body: RegisterBody) -> dict[str, Any]:
    require_legacy_auth_enabled()
    username = body.username.strip()
    email = normalize_email(body.email)
    if not re.fullmatch(r"[\w.-]+", username, re.UNICODE):
        raise HTTPException(status_code=422, detail="Kullanıcı adı yalnızca harf, rakam, nokta, tire ve alt çizgi içerebilir.")
    if not validate_email(email):
        raise HTTPException(status_code=422, detail="Geçerli bir e-posta adresi gir.")
    if body.password != body.password_confirm:
        raise HTTPException(status_code=422, detail="Şifreler eşleşmiyor.")
    digest, salt = await asyncio.to_thread(hash_password, body.password)
    try:
        with db() as connection:
            cursor = connection.execute(
                """INSERT INTO users
                   (username, email, password_hash, password_salt, created_at)
                   VALUES (?, ?, ?, ?, ?)""",
                (username, email, digest, salt, int(time.time())),
            )
            row = connection.execute("SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)).fetchone()
    except sqlite3.IntegrityError as exc:
        message = "Bu kullanıcı adı veya e-posta zaten kayıtlı."
        raise HTTPException(status_code=409, detail=message) from exc
    code, sent = await issue_verification(row)
    response: dict[str, Any] = {
        "ok": True,
        "email": email,
        "email_sent": sent,
        "message": "Hesap oluşturuldu. Giriş yapmadan önce e-postanı doğrula.",
    }
    if DEV_SHOW_CODE:
        response["dev_verification_code"] = code
    return response


@app.post("/api/auth/resend")
async def resend(body: ResendBody) -> dict[str, Any]:
    require_legacy_auth_enabled()
    email = normalize_email(body.email)
    with db() as connection:
        row = connection.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Bu e-posta ile kayıtlı hesap bulunamadı.")
    if row["verified"]:
        return {"ok": True, "message": "Bu hesap zaten doğrulanmış."}
    code, sent = await issue_verification(row)
    response: dict[str, Any] = {"ok": True, "email_sent": sent, "message": "Yeni doğrulama kodu oluşturuldu."}
    if DEV_SHOW_CODE:
        response["dev_verification_code"] = code
    return response


@app.post("/api/auth/verify")
def verify(body: VerifyBody) -> dict[str, Any]:
    require_legacy_auth_enabled()
    email = normalize_email(body.email)
    now = int(time.time())
    with db() as connection:
        row = connection.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Hesap bulunamadı.")
        if row["verified"]:
            return {"ok": True, "message": "Hesap zaten doğrulanmış."}
        valid = row["verification_hash"] and hmac.compare_digest(row["verification_hash"], code_hash(email, body.code))
        if not valid or not row["verification_expires"] or row["verification_expires"] < now:
            raise HTTPException(status_code=400, detail="Doğrulama kodu hatalı veya süresi dolmuş.")
        connection.execute(
            "UPDATE users SET verified = 1, verification_hash = NULL, verification_expires = NULL WHERE id = ?",
            (row["id"],),
        )
    return {"ok": True, "message": "E-posta doğrulandı. Artık giriş yapabilirsin."}


@app.post("/api/auth/login")
def login(body: LoginBody) -> dict[str, Any]:
    require_legacy_auth_enabled()
    identifier = body.identifier.strip()
    with db() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE",
            (identifier, normalize_email(identifier)),
        ).fetchone()
        if not row or not password_matches(body.password, row["password_hash"], row["password_salt"]):
            raise HTTPException(status_code=401, detail="Kullanıcı/e-posta veya şifre hatalı.")
        if not row["verified"]:
            raise HTTPException(status_code=403, detail="Giriş yapmadan önce e-posta adresini doğrula.")
        token = secrets.token_urlsafe(32)
        connection.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (token_hash(token), row["id"], int(time.time()) + SESSION_SECONDS),
        )
    return {"ok": True, "token": token, "user": public_user(row)}


@app.get("/api/auth/me")
def me(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    require_legacy_auth_enabled()
    return {"ok": True, "user": public_user(require_user(authorization))}


@app.post("/api/auth/logout")
def logout(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    require_legacy_auth_enabled()
    token = bearer_token(authorization)
    if token:
        with db() as connection:
            connection.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash(token),))
    return {"ok": True}


def load_ranked_game_data() -> tuple[list[dict[str, Any]], dict[tuple[str, str], list[dict[str, str]]]]:
    teams = json.loads((ROOT / "teams.json").read_text(encoding="utf-8"))
    players = json.loads((ROOT / "players.json").read_text(encoding="utf-8"))
    target_names = {str(team.get("name", "")).strip() for team in teams if team.get("name")}
    pair_players: dict[tuple[str, str], list[dict[str, str]]] = {}
    for player in players:
        clubs = sorted({str(team).strip() for team in player.get("teams", []) if str(team).strip() in target_names})
        for first_index, first in enumerate(clubs):
            for second in clubs[first_index + 1 :]:
                pair_players.setdefault((first, second), []).append({"id": str(player.get("id", "")), "name": str(player.get("name", ""))})
    return teams, pair_players


RANKED_TEAMS, RANKED_PAIR_PLAYERS = load_ranked_game_data()


def ranked_pair(first: str, second: str) -> tuple[str, str]:
    return tuple(sorted((first, second)))


def ranked_team_pool(mode: str) -> list[str]:
    result: list[str] = []
    for team in RANKED_TEAMS:
        if mode == "gourmet":
            allowed = bool(team.get("gourmet"))
        elif mode == "super":
            allowed = team.get("league") == "TR1" and team.get("current") is not False
        else:
            allowed = team.get("current") is not False
        name = str(team.get("name", "")).strip()
        if allowed and name:
            result.append(name)
    return result


def make_ranked_board(mode: str) -> dict[str, Any]:
    pool = ranked_team_pool(mode)
    if len(pool) < 6:
        raise RuntimeError("Ranked için yeterli takım bulunamadı.")
    for _ in range(4_000):
        cols = random.sample(pool, 3)
        rows = [
            team for team in pool
            if team not in cols and all(RANKED_PAIR_PLAYERS.get(ranked_pair(team, col)) for col in cols)
        ]
        if len(rows) >= 3:
            return {"rows": random.sample(rows, 3), "cols": cols, "current": "X", "round": 1}
    raise RuntimeError("Geçerli ranked tahtası üretilemedi.")


def winning_line(cells: list[dict[str, str] | None]) -> list[int] | None:
    lines = ([0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6])
    for line in lines:
        marks = [cells[index]["mark"] if cells[index] else None for index in line]
        if marks[0] and marks.count(marks[0]) == 3:
            return list(line)
    return None


def ranked_elo_changes(
    winner_mmr: int,
    loser_mmr: int,
    win_base: int | None = None,
    loss_base: int | None = None,
) -> tuple[int, int]:
    """Return winner/loser changes with a rating-gap effect capped at 10%."""
    win_base = win_base if win_base is not None else random.randint(18, 24)
    loss_base = loss_base if loss_base is not None else random.randint(15, 20)
    normalized_gap = max(-1.0, min(1.0, (loser_mmr - winner_mmr) / ELO_FULL_EFFECT_GAP))
    multiplier = 1.0 + ELO_MAX_RATING_EFFECT * normalized_gap
    return max(1, round(win_base * multiplier)), -max(1, round(loss_base * multiplier))


@dataclass
class SocketClient:
    id: str
    socket: WebSocket | None
    user_id: int | str | None
    username: str
    mmr: int
    auth_source: str = "guest"
    ip_address: str = "unknown"
    room: str | None = None
    queue_mode: str | None = None
    queue_started_at: float | None = None
    match_id: str | None = None
    connected: bool = True
    disconnect_token: str | None = None
    message_times: deque[float] = field(default_factory=deque)


clients: dict[str, SocketClient] = {}
rooms: dict[str, dict[str, Any]] = {}
ranked_queue: list[str] = []
active_matches: dict[str, dict[str, Any]] = {}
socket_lock = asyncio.Lock()


async def send(client_id: str, payload: dict[str, Any]) -> bool:
    client = clients.get(client_id)
    if not client or not client.connected or not client.socket:
        return False
    try:
        await client.socket.send_json(payload)
        return True
    except (RuntimeError, WebSocketDisconnect):
        return False


def persist_ranked_match(match_id: str) -> None:
    if not SQLITE_STATE_ENABLED:
        return
    match = active_matches.get(match_id)
    if not match:
        return
    player_snapshots: list[dict[str, Any]] = []
    for socket_id in match["players"]:
        player = clients.get(socket_id)
        if not player or player.user_id is None:
            return
        player_snapshots.append(
            {
                "user_id": player.user_id,
                "username": player.username,
                "mmr": player.mmr,
                "auth_source": player.auth_source,
                "mark": match["marks"][socket_id],
            }
        )
    snapshot = {
        "players": player_snapshots,
        "board": match["board"],
        "cells": match["cells"],
        "current": match["current"],
        "turn_version": match["turn_version"],
        "turn_deadline": match["turn_deadline"],
        "room_id": match["room_id"],
        "realtime_private": match["realtime_private"],
        "league_mode": match.get("league_mode", "all"),
    }
    with db() as connection:
        connection.execute(
            """INSERT INTO ranked_match_snapshots (id, state_json, updated_at)
               VALUES (?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET
                 state_json = excluded.state_json,
                 updated_at = excluded.updated_at""",
            (match_id, json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")), int(time.time())),
        )


def remove_active_match(match_id: str) -> None:
    active_matches.pop(match_id, None)
    if not SQLITE_STATE_ENABLED:
        return
    with db() as connection:
        connection.execute("DELETE FROM ranked_match_snapshots WHERE id = ?", (match_id,))


def restore_ranked_match_snapshots() -> list[str]:
    if not SQLITE_STATE_ENABLED:
        return []
    restored: list[str] = []
    cutoff = int(time.time()) - 60 * 10
    with db() as connection:
        connection.execute("DELETE FROM ranked_match_snapshots WHERE updated_at < ?", (cutoff,))
        rows = connection.execute(
            "SELECT id, state_json FROM ranked_match_snapshots ORDER BY updated_at"
        ).fetchall()
    for row in rows:
        match_id = str(row["id"])
        try:
            snapshot = json.loads(row["state_json"])
            player_data = snapshot["players"]
            board = snapshot["board"]
            cells = snapshot["cells"]
            if len(player_data) != 2 or len(cells) != 9:
                raise ValueError("invalid snapshot shape")
            placeholder_ids: list[str] = []
            marks: dict[str, str] = {}
            for player in player_data:
                placeholder_id = f"restored-{uuid.uuid4().hex}"
                mark = str(player["mark"])
                if mark not in {"X", "O"}:
                    raise ValueError("invalid mark")
                restored_client = SocketClient(
                    id=placeholder_id,
                    socket=None,
                    user_id=player["user_id"],
                    username=str(player["username"]),
                    mmr=max(0, int(player["mmr"])),
                    auth_source=str(player["auth_source"]),
                    match_id=match_id,
                    connected=False,
                    disconnect_token=uuid.uuid4().hex,
                )
                clients[placeholder_id] = restored_client
                placeholder_ids.append(placeholder_id)
                marks[placeholder_id] = mark
            active_matches[match_id] = {
                "players": placeholder_ids,
                "marks": marks,
                "board": board,
                "cells": cells,
                "current": str(snapshot["current"]),
                "turn_version": max(1, int(snapshot["turn_version"])),
                "turn_deadline": int((time.time() + 15) * 1000),
                "room_id": str(snapshot.get("room_id") or match_id),
                "realtime_private": bool(snapshot.get("realtime_private", True)),
                "league_mode": str(snapshot.get("league_mode") or "all"),
                "settled": False,
            }
            restored.append(match_id)
        except (KeyError, TypeError, ValueError, json.JSONDecodeError):
            remove_active_match(match_id)
    return restored


async def leave_room(client: SocketClient, notify: bool = True) -> None:
    code = client.room
    client.room = None
    if not code or code not in rooms:
        return
    room = rooms[code]
    room["members"] = [item for item in room["members"] if item != client.id]
    pending_request = room.get("new_match_request")
    if pending_request and client.id in {pending_request.get("requester"), pending_request.get("recipient")}:
        room.pop("new_match_request", None)
        for member in room["members"]:
            await send(member, {"type": "private_new_match_expired", "request_id": pending_request.get("id", "")})
    if notify:
        for member in room["members"]:
            await send(member, {"type": "room_peer_left", "message": "Diğer oyuncu odadan ayrıldı."})
    if not room["members"]:
        rooms.pop(code, None)


def cleanup_rooms() -> None:
    cutoff = time.time() - 60 * 60 * 2
    for code in [code for code, room in rooms.items() if room["created"] < cutoff]:
        rooms.pop(code, None)


async def create_room(client: SocketClient, duration: int) -> None:
    await leave_room(client)
    cleanup_rooms()
    duration = 15
    code = ""
    while not code or code in rooms:
        code = uuid.uuid4().hex.upper()
    rooms[code] = {"members": [client.id], "duration": duration, "created": time.time()}
    client.room = code
    await send(client.id, {"type": "room_created", "code": code, "duration": duration, "invite_path": f"/?room={code}"})


async def join_room(client: SocketClient, code: str) -> None:
    code = code.strip().upper()
    if client.room != code:
        await leave_room(client)
    room = rooms.get(code)
    if not room:
        await send(client.id, {"type": "error", "message": "Oda bulunamadı veya süresi doldu."})
        return
    if len(room["members"]) >= 2 and client.id not in room["members"]:
        await send(client.id, {"type": "error", "message": "Bu oda dolu."})
        return
    if client.id not in room["members"]:
        room["members"].append(client.id)
    client.room = code
    names = [clients[item].username for item in room["members"] if item in clients]
    for member in room["members"]:
        opponent = next((clients[item].username for item in room["members"] if item != member and item in clients), None)
        await send(member, {"type": "room_ready", "code": code, "duration": room["duration"], "players": names, "opponent": opponent})


def new_match_request_id(value: Any) -> str:
    """Return a bounded request id so a client cannot create unbounded state."""
    request_id = str(value or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{8,128}", request_id):
        raise ValueError("Yeni maç istek kimliği geçersiz.")
    return request_id


async def expire_private_new_match_request(code: str, request_id: str) -> None:
    await asyncio.sleep(NEW_MATCH_APPROVAL_SECONDS)
    async with socket_lock:
        room = rooms.get(code)
        request = room.get("new_match_request") if room else None
        if not room or not request or request.get("id") != request_id:
            return
        room.pop("new_match_request", None)
        cooldowns = room.setdefault("new_match_cooldowns", {})
        cooldown_until = time.time() + NEW_MATCH_COOLDOWN_SECONDS
        for member in room["members"]:
            cooldowns[member] = cooldown_until
        payload = {"type": "private_new_match_expired", "request_id": request_id}
        for member in list(room["members"]):
            await send(member, payload)


async def request_private_new_match(client: SocketClient, raw_request_id: Any) -> None:
    code = client.room
    room = rooms.get(code or "")
    if not room or client.id not in room["members"]:
        await send(client.id, {"type": "error", "code": "NEW_MATCH_UNAVAILABLE", "message": "Aktif arkadaş maçı bulunamadı."})
        return
    if room.get("new_match_request"):
        await send(client.id, {"type": "error", "code": "NEW_MATCH_REQUEST_PENDING", "message": "Bu maç için zaten bekleyen bir yeni maç isteği var."})
        return
    cooldown_until = float(room.get("new_match_cooldowns", {}).get(client.id, 0) or 0)
    if cooldown_until > time.time():
        await send(
            client.id,
            {
                "type": "error",
                "code": "NEW_MATCH_REQUEST_COOLDOWN",
                "retry_after": max(1, int(cooldown_until - time.time() + 0.99)),
                "message": "Yeni maç isteği göndermek için biraz beklemelisin.",
            },
        )
        return
    opponent_id = next((member for member in room["members"] if member != client.id and member in clients and clients[member].connected), None)
    if not opponent_id:
        await send(client.id, {"type": "error", "code": "NEW_MATCH_UNAVAILABLE", "message": "Rakip çevrimiçi değil."})
        return
    request_id = new_match_request_id(raw_request_id)
    expires_at = int((time.time() + NEW_MATCH_APPROVAL_SECONDS) * 1000)
    room["new_match_request"] = {"id": request_id, "requester": client.id, "recipient": opponent_id, "expires_at": expires_at}
    await send(client.id, {"type": "private_new_match_request_sent", "request_id": request_id, "expires_at": expires_at})
    await send(opponent_id, {"type": "private_new_match_request", "request_id": request_id, "requester": client.username, "expires_at": expires_at})
    asyncio.create_task(expire_private_new_match_request(code, request_id))


async def respond_private_new_match(client: SocketClient, raw_request_id: Any, accepted: bool) -> None:
    code = client.room
    room = rooms.get(code or "")
    request_id = new_match_request_id(raw_request_id)
    request = room.get("new_match_request") if room else None
    if not room or not request or request.get("id") != request_id or request.get("recipient") != client.id:
        await send(client.id, {"type": "error", "code": "NEW_MATCH_REQUEST_EXPIRED", "message": "Yeni maç isteğinin süresi doldu."})
        return
    room.pop("new_match_request", None)
    cooldowns = room.setdefault("new_match_cooldowns", {})
    cooldown_until = time.time() + NEW_MATCH_COOLDOWN_SECONDS
    for member in room["members"]:
        cooldowns[member] = cooldown_until
    payload_type = "private_new_match_started" if accepted else "private_new_match_rejected"
    for member in list(room["members"]):
        await send(member, {"type": payload_type, "request_id": request_id})


async def concede_private_match(client: SocketClient) -> None:
    code = client.room
    room = rooms.get(code or "")
    if not room or client.id not in room["members"]:
        await send(client.id, {"type": "error", "code": "CONCEDE_UNAVAILABLE", "message": "Aktif arkadaş maçı bulunamadı."})
        return
    opponent_id = next(
        (member for member in room["members"] if member != client.id and member in clients and clients[member].connected),
        None,
    )
    if not opponent_id:
        await send(client.id, {"type": "error", "code": "CONCEDE_UNAVAILABLE", "message": "Rakip çevrimiçi değil."})
        return
    for member in list(room["members"]):
        await send(
            member,
            {
                "type": "private_concede_result",
                "result": "loss" if member == client.id else "win",
                "conceded": member == client.id,
            },
        )


def choose_ranked_opponent(client: SocketClient, now: float | None = None) -> str | None:
    """Prefer the closest rating inside the selected mode, then widen by rating."""
    now = now if now is not None else time.time()
    candidates = [
        clients[item]
        for item in ranked_queue
        if item != client.id
        and item in clients
        and clients[item].user_id != client.user_id
        and clients[item].auth_source == client.auth_source
        and clients[item].queue_mode == client.queue_mode
        and not clients[item].match_id
    ]
    if not candidates:
        return None

    closest = min(
        candidates,
        key=lambda candidate: (
            abs(candidate.mmr - client.mmr),
            candidate.queue_started_at or now,
        ),
    )
    if abs(closest.mmr - client.mmr) <= MATCHMAKING_CLOSE_ELO:
        return closest.id

    oldest_queue_time = min(
        [client.queue_started_at or now]
        + [candidate.queue_started_at or now for candidate in candidates]
    )
    if now - oldest_queue_time >= MATCHMAKING_RANDOM_AFTER_SECONDS:
        return random.choice(candidates).id
    return None


async def start_ranked_match(client: SocketClient, opponent: SocketClient) -> None:
    ranked_queue.remove(client.id)
    ranked_queue.remove(opponent.id)
    match_id = uuid.uuid4().hex
    turn_deadline = int((time.time() + 15) * 1000)
    match_mode = client.queue_mode or "all"
    board = make_ranked_board(match_mode)
    active_matches[match_id] = {
        "players": [opponent.id, client.id],
        "marks": {opponent.id: "X", client.id: "O"},
        "board": board,
        "cells": [None] * 9,
        "current": "X",
        "turn_version": 1,
        "turn_deadline": turn_deadline,
        "room_id": match_id,
        "realtime_private": opponent.auth_source == "supabase" and client.auth_source == "supabase",
        "league_mode": match_mode,
        "settled": False,
    }
    opponent.match_id = match_id
    client.match_id = match_id
    opponent.queue_mode = None
    client.queue_mode = None
    opponent.queue_started_at = None
    client.queue_started_at = None
    persist_ranked_match(match_id)
    for side, player, rival in (("A", opponent, client), ("B", client, opponent)):
        await send(
            player.id,
            {
                "type": "match_found",
                "match_id": match_id,
                "room_id": match_id,
                "realtime_private": active_matches[match_id]["realtime_private"],
                "side": side,
                "opponent": {"username": rival.username, "mmr": rival.mmr},
                "turn_seconds": 15,
                "deadline": turn_deadline,
                "league_mode": match_mode,
                "board": board,
            },
        )
    asyncio.create_task(ranked_turn_timeout(match_id, 1))


async def try_match_ranked(client_id: str) -> bool:
    async with socket_lock:
        client = clients.get(client_id)
        if not client or client.id not in ranked_queue or client.match_id:
            return False
        opponent_id = choose_ranked_opponent(client)
        if not opponent_id:
            return False
        opponent = clients.get(opponent_id)
        if not opponent or opponent.id not in ranked_queue:
            return False
        await start_ranked_match(client, opponent)
        return True


async def retry_ranked_queue(client_id: str) -> None:
    while client_id in ranked_queue:
        await asyncio.sleep(1)
        if await try_match_ranked(client_id):
            return


async def queue_ranked(client: SocketClient, league_mode: str) -> None:
    if not client.user_id:
        await send(client.id, {"type": "auth_required", "message": "Rekabetçi mod için giriş yapmalısın."})
        return
    if client.auth_source == "supabase" and not SUPABASE_RANKED_SCHEMA_READY:
        await send(
            client.id,
            {
                "type": "server_config_error",
                "code": "SUPABASE_SCHEMA_OUTDATED",
                "message": "Ranked geçici olarak kapalı: güncel Supabase şeması henüz uygulanmamış.",
            },
        )
        return
    if client.match_id and client.match_id in active_matches:
        await send(client.id, {"type": "error", "message": "Zaten aktif bir ranked maçın var."})
        return
    other_session = next(
        (
            other
            for other in clients.values()
            if other.id != client.id
            and other.user_id == client.user_id
            and other.auth_source == client.auth_source
            and (other.match_id in active_matches or other.id in ranked_queue)
        ),
        None,
    )
    if other_session:
        await send(
            client.id,
            {
                "type": "error",
                "code": "RANKED_SESSION_ALREADY_ACTIVE",
                "message": "Bu hesap başka bir sekmede ranked maçta veya eşleşme kuyruğunda.",
            },
        )
        return
    league_mode = league_mode if league_mode in {"all", "super", "gourmet"} else "all"
    client.queue_mode = league_mode
    was_queued = client.id in ranked_queue
    if not was_queued:
        client.queue_started_at = time.time()
        ranked_queue.append(client.id)
    if await try_match_ranked(client.id):
        return
    await send(
        client.id,
        {
            "type": "queue_status",
            "status": "searching",
            "message": "Yalnız aynı oyun modunda ±100 ELO rakip aranıyor; 10 saniye sonra ELO aralığı açılıyor…",
        },
    )
    if not was_queued:
        asyncio.create_task(retry_ranked_queue(client.id))


async def finish_ranked_match(
    match_id: str,
    winner_socket: str | None,
    reason: str = "Online maç tamamlandı",
    reason_code: str | None = None,
) -> None:
    match = active_matches.get(match_id)
    if not match or match["settled"]:
        return
    match["settled"] = True
    remove_active_match(match_id)
    if winner_socket is None:
        await broadcast_ranked_event(
            match,
            "match_end",
            {
                "match_id": match_id,
                "room_id": match["room_id"],
                "event_id": f"{match_id}:end",
                "result": "draw",
                "reason": reason,
                "reason_code": reason_code,
            },
        )
        for socket_id in match["players"]:
            player = clients.get(socket_id)
            if player:
                player.match_id = None
            payload: dict[str, Any] = {"type": "ranked_result", "result": "draw", "match_id": match_id, "reason": reason, "reason_code": reason_code}
            if player and player.auth_source == "local":
                payload.update({"delta": 0, "mmr": player.mmr})
            await send(socket_id, payload)
        return
    loser_socket = next(item for item in match["players"] if item != winner_socket)
    winner = clients.get(winner_socket)
    loser = clients.get(loser_socket)
    if not winner or not loser or not winner.user_id or not loser.user_id:
        for socket_id in match["players"]:
            if socket_id in clients:
                clients[socket_id].match_id = None
        return
    winner_mark = match["marks"][winner_socket]
    await broadcast_ranked_event(
        match,
        "match_end",
        {
            "match_id": match_id,
            "room_id": match["room_id"],
            "event_id": f"{match_id}:end",
            "result": "win",
            "winner_mark": winner_mark,
            "reason": reason,
            "reason_code": reason_code,
        },
    )
    requested_win, requested_loss = ranked_elo_changes(winner.mmr, loser.mmr)
    if winner.auth_source != "local" or loser.auth_source != "local":
        # Supabase ratings are updated by each authenticated browser through an
        # RLS-protected, one-use match claim. Never write Supabase UUIDs or ELO
        # to the legacy local SQLite database.
        winner.match_id = None
        loser.match_id = None
        if not SUPABASE_SECRET_KEY:
            error_payload = {
                "type": "server_config_error",
                "code": "SUPABASE_SECRET_KEY_MISSING",
                "message": "Ranked puan claim'i oluşturulamadı: sunucuda SUPABASE_SECRET_KEY tanımlı değil.",
            }
            await send(winner.id, error_payload)
            await send(loser.id, error_payload)
            return
        try:
            await asyncio.to_thread(
                upsert_supabase_ranked_claims,
                match_id,
                str(winner.user_id),
                str(loser.user_id),
                requested_win,
                requested_loss,
            )
        except SupabaseClaimError:
            error_payload = {
                "type": "server_error",
                "code": "RANKED_CLAIM_FAILED",
                "message": "Ranked sonucu güvenli biçimde kaydedilemedi. Puan değişikliği uygulanmadı.",
            }
            await send(winner.id, error_payload)
            await send(loser.id, error_payload)
            return
        winner.mmr += requested_win
        loser.mmr = max(0, loser.mmr + requested_loss)
        await send(winner.id, {"type": "ranked_result", "result": "win", "match_id": match_id, "reason": reason, "reason_code": reason_code})
        await send(loser.id, {"type": "ranked_result", "result": "loss", "match_id": match_id, "reason": reason, "reason_code": reason_code})
        return
    with db() as connection:
        before_winner = connection.execute("SELECT mmr FROM users WHERE id = ?", (winner.user_id,)).fetchone()["mmr"]
        before_loser = connection.execute("SELECT mmr FROM users WHERE id = ?", (loser.user_id,)).fetchone()["mmr"]
        connection.execute("UPDATE users SET mmr = mmr + ? WHERE id = ?", (requested_win, winner.user_id))
        connection.execute("UPDATE users SET mmr = MAX(0, mmr + ?) WHERE id = ?", (requested_loss, loser.user_id))
        winner.mmr = connection.execute("SELECT mmr FROM users WHERE id = ?", (winner.user_id,)).fetchone()["mmr"]
        loser.mmr = connection.execute("SELECT mmr FROM users WHERE id = ?", (loser.user_id,)).fetchone()["mmr"]
        winner_delta = winner.mmr - before_winner
        loser_delta = loser.mmr - before_loser
        connection.execute(
            "INSERT INTO ranked_results VALUES (?, ?, ?, ?, ?, ?)",
            (match_id, winner.user_id, loser.user_id, winner_delta, loser_delta, int(time.time())),
        )
    winner.match_id = None
    loser.match_id = None
    await send(winner.id, {"type": "ranked_result", "result": "win", "delta": winner_delta, "mmr": winner.mmr, "reason": reason, "reason_code": reason_code})
    await send(loser.id, {"type": "ranked_result", "result": "loss", "delta": loser_delta, "mmr": loser.mmr, "reason": reason, "reason_code": reason_code})


async def process_ranked_answer(client_id: str, message: dict[str, Any], timed_out: bool = False) -> None:
    match_id = str(message.get("match_id", ""))
    match = active_matches.get(match_id)
    if not match or match["settled"] or client_id not in match["players"]:
        await send(client_id, {"type": "error", "message": "Geçerli ranked maç bulunamadı."})
        return
    mark = match["marks"][client_id]
    if match["current"] != mark:
        await send(client_id, {"type": "error", "message": "Şu anda rakibin sırası."})
        return
    try:
        index = int(message.get("index", -1))
    except (TypeError, ValueError):
        index = -1
    if index not in range(9) or match["cells"][index]:
        index = next((position for position, cell in enumerate(match["cells"]) if not cell), -1)
    board = match["board"]
    row = board["rows"][index // 3]
    col = board["cols"][index % 3]
    answers = RANKED_PAIR_PLAYERS.get(ranked_pair(row, col), [])
    player_id = str(message.get("player_id") or "")
    answer = next((item for item in answers if item["id"] == player_id), None)
    correct = bool(answer) and not timed_out
    completed_version = match["turn_version"]
    if correct:
        match["cells"][index] = {"mark": mark, "player": answer["name"]}
    line = winning_line(match["cells"])
    draw = not line and all(match["cells"])
    game_over = bool(line or draw)
    next_mark = mark if game_over else ("O" if mark == "X" else "X")
    if not game_over:
        match["current"] = next_mark
        match["turn_version"] += 1
        match["turn_deadline"] = int((time.time() + 15) * 1000)
    else:
        match["turn_deadline"] = 0
    persist_ranked_match(match_id)
    payload = {
        "type": "ranked_move",
        "match_id": match_id,
        "room_id": match["room_id"],
        "event_id": f"{match_id}:move:{completed_version}",
        "index": index,
        "row": index // 3,
        "col": index % 3,
        "mark": mark,
        "symbol": mark,
        "correct": correct,
        "player": answer["name"] if answer else "",
        "timeout": timed_out,
        "next_mark": next_mark,
        "next_symbol": next_mark,
        "deadline": match["turn_deadline"],
        "game_over": game_over,
        "line": line,
    }
    realtime_task = asyncio.create_task(broadcast_ranked_event(match, "move", payload))
    for socket_id in match["players"]:
        await send(socket_id, payload)
    await realtime_task
    if line:
        await finish_ranked_match(match_id, client_id, "Üçlü seri tamamlandı")
    elif draw:
        await finish_ranked_match(match_id, None, "Tahtada boş kare kalmadı")
    else:
        asyncio.create_task(ranked_turn_timeout(match_id, match["turn_version"]))


async def ranked_answer(client: SocketClient, message: dict[str, Any]) -> None:
    async with socket_lock:
        await process_ranked_answer(client.id, message)


async def concede_ranked_match(client: SocketClient, message: dict[str, Any]) -> None:
    match_id = str(message.get("match_id") or "")
    async with socket_lock:
        match = active_matches.get(match_id)
        if not match or match.get("settled") or client.id not in match.get("players", []):
            await send(client.id, {"type": "error", "code": "CONCEDE_UNAVAILABLE", "message": "Aktif ranked maç bulunamadı."})
            return
        opponent_id = next((player_id for player_id in match["players"] if player_id != client.id), None)
        if not opponent_id or opponent_id not in clients:
            await send(client.id, {"type": "error", "code": "CONCEDE_UNAVAILABLE", "message": "Rakip bulunamadı."})
            return
        await finish_ranked_match(match_id, opponent_id, "Rakip maçtan çekildi", "concede")


async def request_ranked_new_match(client: SocketClient, message: dict[str, Any]) -> None:
    await send(
        client.id,
        {
            "type": "error",
            "code": "RANKED_NEW_MATCH_DISABLED",
            "message": "Rekabetçi modda yeni maç isteği kullanılamaz; mevcut lig maçını tamamlamalısın.",
        },
    )
    return

async def respond_ranked_new_match(client: SocketClient, message: dict[str, Any]) -> None:
    await send(
        client.id,
        {
            "type": "error",
            "code": "RANKED_NEW_MATCH_DISABLED",
            "message": "Rekabetçi modda yeni maç isteği kullanılamaz; ana menüye dönmelisin.",
        },
    )
    return

async def ranked_turn_timeout(match_id: str, version: int) -> None:
    await asyncio.sleep(15.05)
    async with socket_lock:
        match = active_matches.get(match_id)
        if not match or match["settled"] or match["turn_version"] != version:
            return
        current_id = next(socket_id for socket_id, mark in match["marks"].items() if mark == match["current"])
        await process_ranked_answer(current_id, {"match_id": match_id, "index": -1, "player_id": None}, timed_out=True)


def ranked_resume_payload(client: SocketClient, match: dict[str, Any]) -> dict[str, Any]:
    opponent_id = next(item for item in match["players"] if item != client.id)
    opponent = clients.get(opponent_id)
    mark = match["marks"][client.id]
    return {
        "type": "match_resumed",
        "match_id": client.match_id,
        "room_id": match["room_id"],
        "realtime_private": match["realtime_private"],
        "side": "A" if mark == "X" else "B",
        "opponent": {
            "username": opponent.username if opponent else "Rakip",
            "mmr": opponent.mmr if opponent else 0,
        },
        "turn_seconds": 15,
        "deadline": match["turn_deadline"],
        "league_mode": match.get("league_mode", "all"),
        "board": {
            **match["board"],
            "cells": match["cells"],
            "current": match["current"],
        },
    }


async def resume_ranked_session(
    client: SocketClient,
    authenticated: dict[str, Any],
    requested_match_id: str,
) -> dict[str, Any] | None:
    if not requested_match_id or requested_match_id not in active_matches:
        return None
    previous = next(
        (
            other
            for other in clients.values()
            if other.id != client.id
            and other.match_id == requested_match_id
            and other.user_id == authenticated["id"]
            and other.auth_source == authenticated["auth_source"]
        ),
        None,
    )
    if not previous:
        return None

    match = active_matches[requested_match_id]
    try:
        player_index = match["players"].index(previous.id)
        mark = match["marks"].pop(previous.id)
    except (ValueError, KeyError):
        return None

    previous.connected = False
    previous.disconnect_token = None
    if previous.socket:
        try:
            await previous.socket.close(code=1000, reason="Ranked oturumu yeni bağlantıda devam ediyor")
        except RuntimeError:
            pass
    match["players"][player_index] = client.id
    match["marks"][client.id] = mark
    client.match_id = requested_match_id
    clients.pop(previous.id, None)
    persist_ranked_match(requested_match_id)
    return ranked_resume_payload(client, match)


async def ranked_disconnect_grace(client_id: str, match_id: str, disconnect_token: str) -> None:
    await asyncio.sleep(RANKED_RECONNECT_GRACE_SECONDS)
    async with socket_lock:
        client = clients.get(client_id)
        match = active_matches.get(match_id)
        if not client or client.connected or client.disconnect_token != disconnect_token:
            return
        if not match or match.get("settled") or client_id not in match["players"]:
            clients.pop(client_id, None)
            return
        opponent_id = next(
            (
                item
                for item in match["players"]
                if item != client_id and item in clients and clients[item].connected
            ),
            None,
        )
        if opponent_id:
            await finish_ranked_match(match_id, opponent_id, "Rakip 15 saniye içinde yeniden bağlanamadı")
        else:
            for socket_id in list(match["players"]):
                clients.pop(socket_id, None)
            remove_active_match(match_id)
        clients.pop(client_id, None)


async def disconnect(client: SocketClient) -> None:
    client.connected = False
    if client.id in ranked_queue:
        ranked_queue.remove(client.id)
    client.queue_mode = None
    client.queue_started_at = None
    await leave_room(client)
    if client.match_id in active_matches:
        client.disconnect_token = uuid.uuid4().hex
        asyncio.create_task(ranked_disconnect_grace(client.id, client.match_id, client.disconnect_token))
        return
    clients.pop(client.id, None)


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    origin = websocket.headers.get("origin")
    if APP_ENV == "production" and origin not in ALLOWED_WEBSOCKET_ORIGINS:
        await websocket.close(code=1008)
        return
    ip_address = websocket.client.host if websocket.client else "unknown"
    if sum(player.connected and player.ip_address == ip_address for player in clients.values()) >= 8:
        await websocket.close(code=1013)
        return
    await websocket.accept()
    user = None
    client_id = uuid.uuid4().hex
    client = SocketClient(
        id=client_id,
        socket=websocket,
        user_id=user["id"] if user else None,
        username=user["username"] if user else f"Misafir-{client_id[:4].upper()}",
        mmr=user["mmr"] if user else 0,
        auth_source="guest",
        ip_address=ip_address,
    )
    clients[client_id] = client
    await websocket.send_json(
        {
            "type": "hello",
            "authenticated": bool(user),
            "username": client.username,
            "mmr": client.mmr,
            "auth_source": client.auth_source,
        }
    )
    try:
        while True:
            message = await websocket.receive_json()
            if not isinstance(message, dict):
                await send(client.id, {"type": "error", "message": "Mesaj JSON nesnesi olmalı."})
                continue
            now = time.monotonic()
            while client.message_times and now - client.message_times[0] >= 10:
                client.message_times.popleft()
            if len(client.message_times) >= 60:
                await send(
                    client.id,
                    {
                        "type": "error",
                        "code": "RATE_LIMITED",
                        "message": "Çok hızlı mesaj gönderiyorsun; birkaç saniye bekle.",
                    },
                )
                continue
            client.message_times.append(now)
            kind = message.get("type")
            try:
                if kind == "authenticate":
                    if client.match_id or client.id in ranked_queue:
                        await send(client.id, {"type": "error", "message": "Maç veya eşleşme araması sırasında hesap değiştirilemez."})
                        continue
                    raw_token = message.get("token")
                    authenticated = await authenticate_socket_token(raw_token if isinstance(raw_token, str) else "")
                    if not authenticated:
                        await send(client.id, {"type": "auth_required", "message": "Oturum doğrulanamadı."})
                    else:
                        client.user_id = authenticated["id"]
                        client.username = authenticated["username"]
                        client.mmr = authenticated["mmr"]
                        client.auth_source = authenticated["auth_source"]
                        requested_match_id = str(message.get("resume_match_id") or "")
                        async with socket_lock:
                            resumed_payload = await resume_ranked_session(client, authenticated, requested_match_id)
                        await send(
                            client.id,
                            {
                                "type": "auth_ok",
                                "username": client.username,
                                "mmr": client.mmr,
                                "auth_source": client.auth_source,
                            },
                        )
                        if resumed_payload:
                            await send(client.id, resumed_payload)
                        elif requested_match_id:
                            await send(
                                client.id,
                                {
                                    "type": "ranked_session_lost",
                                    "match_id": requested_match_id,
                                    "message": "Önceki ranked maçı sunucuda bulunamadı; maç ELO değişmeden iptal edildi.",
                                },
                            )
                elif kind == "create_room":
                    try:
                        duration = int(message.get("duration", 30))
                    except (TypeError, ValueError):
                        duration = 30
                    await create_room(client, duration)
                elif kind == "join_room":
                    await join_room(client, str(message.get("code", "")))
                elif kind == "private_new_match_request":
                    async with socket_lock:
                        await request_private_new_match(client, message.get("request_id"))
                elif kind == "private_new_match_response":
                    async with socket_lock:
                        await respond_private_new_match(client, message.get("request_id"), bool(message.get("accepted")))
                elif kind == "private_concede":
                    async with socket_lock:
                        await concede_private_match(client)
                elif kind == "room_move" and client.room in rooms and isinstance(message.get("payload"), dict):
                    for member in list(rooms[client.room]["members"]):
                        if member != client.id:
                            await send(member, {"type": "room_move", "payload": message["payload"]})
                elif kind == "queue_ranked":
                    await queue_ranked(client, str(message.get("league_mode", "all")))
                elif kind == "cancel_queue":
                    if client.id in ranked_queue:
                        ranked_queue.remove(client.id)
                    client.queue_mode = None
                    client.queue_started_at = None
                    await send(client.id, {"type": "queue_status", "status": "idle"})
                elif kind == "ranked_answer":
                    await ranked_answer(client, message)
                elif kind == "ranked_concede":
                    await concede_ranked_match(client, message)
                elif kind == "ranked_new_match_request":
                    async with socket_lock:
                        await request_ranked_new_match(client, message)
                elif kind == "ranked_new_match_response":
                    async with socket_lock:
                        await respond_ranked_new_match(client, message)
                elif kind == "ping":
                    await send(client.id, {"type": "pong"})
            except (TypeError, ValueError, KeyError) as error:
                await send(client.id, {"type": "error", "message": f"Geçersiz mesaj: {error}"})
    except (WebSocketDisconnect, json.JSONDecodeError, RuntimeError):
        pass
    finally:
        await disconnect(client)


@app.get("/")
@app.get("/karma-ligler")
@app.get("/super-lig")
@app.get("/super-lig-gurme")
def index() -> FileResponse:
    return FileResponse(ROOT / "index.html", headers={"Cache-Control": "no-cache"})


@app.get("/players.json")
def players() -> FileResponse:
    return FileResponse(
        ROOT / "players.json",
        headers={"Cache-Control": "public, max-age=3600, stale-while-revalidate=86400"},
    )


@app.get("/teams.json")
def teams() -> FileResponse:
    return FileResponse(
        ROOT / "teams.json",
        headers={"Cache-Control": "public, max-age=3600, stale-while-revalidate=86400"},
    )


@app.get("/og-image.png")
def og_image() -> FileResponse:
    return FileResponse(
        ROOT / "og-image.png",
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=86400, stale-while-revalidate=604800"},
    )


# SEO crawler files are served explicitly so they remain available at the
# domain root in both the local FastAPI server and Vercel's Python runtime.
@app.get("/robots.txt")
def robots() -> FileResponse:
    return FileResponse(
        ROOT / "robots.txt",
        media_type="text/plain",
        headers={"Cache-Control": "public, max-age=86400, stale-while-revalidate=604800"},
    )


@app.get("/sitemap.xml")
def sitemap() -> FileResponse:
    return FileResponse(
        ROOT / "sitemap.xml",
        media_type="application/xml",
        headers={"Cache-Control": "public, max-age=86400, stale-while-revalidate=604800"},
    )


@app.get("/favicon.png")
def favicon_png() -> FileResponse:
    return FileResponse(
        ROOT / "favicon.png",
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000"},
    )


@app.get("/favicon.ico")
def favicon_ico() -> FileResponse:
    return FileResponse(
        ROOT / "favicon.ico",
        media_type="image/x-icon",
        headers={"Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000"},
    )


@app.get("/apple-touch-icon.png")
def apple_touch_icon() -> FileResponse:
    return FileResponse(
        ROOT / "apple-touch-icon.png",
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000"},
    )


@app.get("/manifest.json")
def web_manifest() -> FileResponse:
    return FileResponse(
        ROOT / "manifest.json",
        media_type="application/manifest+json",
        headers={"Cache-Control": "no-cache"},
    )


@app.get("/sw.js")
def service_worker() -> FileResponse:
    return FileResponse(
        ROOT / "sw.js",
        media_type="application/javascript",
        headers={"Cache-Control": "no-cache", "Service-Worker-Allowed": "/"},
    )


app.mount("/assets", StaticFiles(directory=ROOT / "assets"), name="assets")
app.mount("/sounds", StaticFiles(directory=ROOT / "sounds"), name="sounds")
