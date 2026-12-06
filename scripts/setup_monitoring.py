#!/usr/bin/env python3
"""Create local monitoring secrets and a read-only PostgreSQL role for Telegraf."""

from __future__ import annotations

import argparse
import secrets
import string
import subprocess
import sys
from pathlib import Path


def parse_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip()
    return values


def random_password(length: int = 28) -> str:
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def docker_socket_gid() -> str:
    result = subprocess.run(
        ["wsl.exe", "-d", "Ubuntu", "--", "stat", "-c", "%g", "/var/run/docker.sock"],
        text=True,
        capture_output=True,
        timeout=30,
    )
    if result.returncode != 0:
        raise RuntimeError((result.stderr or "cannot read docker socket GID").strip())
    value = result.stdout.strip()
    if not value.isdigit():
        raise RuntimeError("invalid docker socket GID")
    return value


def run_psql(sql: str) -> None:
    command = [
        "wsl.exe",
        "-d",
        "Ubuntu",
        "--",
        "docker",
        "exec",
        "-i",
        "postgresql",
        "psql",
        "-U",
        "aos",
        "-d",
        "aos",
        "-v",
        "ON_ERROR_STOP=1",
        "-f",
        "-",
    ]
    result = subprocess.run(command, input=sql, text=True, capture_output=True, timeout=60)
    if result.returncode != 0:
        message = (result.stderr or result.stdout or "psql failed").strip()
        raise RuntimeError(message[-1000:])


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--env-file", type=Path, default=Path("monitoring/.env"))
    parser.add_argument("--database", default="aos")
    parser.add_argument("--monitor-user", default="telegraf_ro")
    args = parser.parse_args()

    env = parse_env(args.env_file)
    env.setdefault("GRAFANA_ADMIN_PASSWORD", random_password())
    env.setdefault("POSTGRES_MONITOR_USER", args.monitor_user)
    env.setdefault("POSTGRES_MONITOR_PASSWORD", random_password())
    env["POSTGRES_MONITOR_USER"] = args.monitor_user
    env["DOCKER_GID"] = docker_socket_gid()

    monitor_user = env["POSTGRES_MONITOR_USER"]
    monitor_password = env["POSTGRES_MONITOR_PASSWORD"]
    if not monitor_password.isalnum():
        raise RuntimeError("POSTGRES_MONITOR_PASSWORD must be alphanumeric for URL use")

    sql = rf"""
DO $do$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '{monitor_user}') THEN
    CREATE ROLE {monitor_user} LOGIN PASSWORD '{monitor_password}' NOSUPERUSER NOCREATEDB NOCREATEROLE;
  ELSE
    ALTER ROLE {monitor_user} WITH LOGIN PASSWORD '{monitor_password}' NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$do$;
SELECT format('GRANT CONNECT ON DATABASE %I TO %I', datname, '{monitor_user}')
FROM pg_catalog.pg_database
WHERE NOT datistemplate
\gexec
GRANT USAGE ON SCHEMA public TO {monitor_user};
GRANT pg_monitor TO {monitor_user};
"""
    run_psql(sql)

    args.env_file.parent.mkdir(parents=True, exist_ok=True)
    content = "\n".join(f"{key}={value}" for key, value in env.items()) + "\n"
    args.env_file.write_text(content, encoding="utf-8")
    print(f"monitoring env written: {args.env_file}")
    print(f"postgresql read-only role ready: {monitor_user}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
