"""Deploy the idempotent HatTriko schema through Supabase Management API.

Requires SUPABASE_ACCESS_TOKEN (a Supabase personal access token with database
write permission). API secret/service-role keys are intentionally rejected:
they authorize application data access, not project-level DDL operations.
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from dotenv import load_dotenv


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SCHEMA = ROOT / "supabase_schema.sql"


def project_ref(supabase_url: str) -> str:
    match = re.fullmatch(r"https://([a-z0-9]+)\.supabase\.co/?", supabase_url.strip())
    if not match:
        raise ValueError("SUPABASE_URL beklenen https://<project-ref>.supabase.co biçiminde değil.")
    return match.group(1)


def main() -> int:
    parser = argparse.ArgumentParser(description="HatTriko Supabase şemasını dağıt")
    parser.add_argument("--schema", type=Path, default=DEFAULT_SCHEMA)
    parser.add_argument("--dry-run", action="store_true", help="İstek göndermeden girdileri doğrula")
    args = parser.parse_args()

    load_dotenv(ROOT / ".env")
    schema_path = args.schema.resolve()
    if not schema_path.is_file():
        print(f"Şema dosyası bulunamadı: {schema_path}", file=sys.stderr)
        return 2
    try:
        reference = project_ref(os.getenv("SUPABASE_URL", ""))
    except ValueError as error:
        print(str(error), file=sys.stderr)
        return 2
    sql = schema_path.read_text(encoding="utf-8")
    if not sql.strip().lower().startswith("-- hattriko") or "commit;" not in sql.lower():
        print("Şema dosyası HatTriko tam migrasyonu gibi görünmüyor.", file=sys.stderr)
        return 2

    if args.dry_run:
        print(f"Hazır: project={reference}, schema={schema_path.name}, bytes={len(sql.encode('utf-8'))}")
        return 0

    access_token = os.getenv("SUPABASE_ACCESS_TOKEN", "").strip()
    if not access_token:
        print("SUPABASE_ACCESS_TOKEN tanımlı değil.", file=sys.stderr)
        return 2
    if access_token.startswith("sb_secret_") or access_token.count(".") == 2:
        print("API secret/service_role anahtarı DDL için kullanılamaz; Supabase PAT gerekli.", file=sys.stderr)
        return 2

    request = Request(
        f"https://api.supabase.com/v1/projects/{reference}/database/query",
        data=json.dumps({"query": sql, "read_only": False}, separators=(",", ":")).encode("utf-8"),
        headers={
            "Accept": "application/json",
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
            "User-Agent": "HatTriko-Schema-Deploy/1.0",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=90) as response:
            response.read()
            if response.status not in {200, 201}:
                print(f"Beklenmeyen Management API durumu: {response.status}", file=sys.stderr)
                return 1
    except HTTPError as error:
        status = error.code
        error.close()
        print(f"Supabase şema dağıtımı reddedildi (HTTP {status}).", file=sys.stderr)
        return 1
    except (URLError, TimeoutError, OSError) as error:
        print(f"Supabase Management API bağlantısı kurulamadı: {type(error).__name__}", file=sys.stderr)
        return 1

    print("Supabase şeması başarıyla uygulandı. Uygulama sunucusunu yeniden başlat.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

