#!/usr/bin/env python3
"""Clear carts for the local user pool or administrator-delete those users.

Admin credentials are accepted only through environment variables and are never printed:
  AOS_ADMIN_LOGIN
  AOS_ADMIN_EMAIL
  AOS_ADMIN_PASSWORD
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path


DEFAULT_MAIN = "http://localhost:8080"
DEFAULT_ACCOUNT = "http://localhost:8081"


def http_json(method: str, url: str, payload: dict | None = None, token: str | None = None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Accept": "application/json"}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            body = response.read().decode("utf-8", "replace")
            return response.status, json.loads(body) if body else None
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")
        try:
            parsed = json.loads(body) if body else None
        except json.JSONDecodeError:
            parsed = body[:300]
        return exc.code, parsed


def nested_status(data):
    if isinstance(data, dict):
        for key in ("statusMessage", "response"):
            if isinstance(data.get(key), dict):
                return data[key]
    return data if isinstance(data, dict) else {}


def load_users(path: Path) -> list[dict]:
    if not path.exists():
        raise RuntimeError(f"User pool not found: {path}")
    with path.open(newline="", encoding="utf-8") as stream:
        users = list(csv.DictReader(stream))
    required = {"loginName", "email", "password", "userId"}
    if not users or not required.issubset(users[0]):
        raise RuntimeError(f"Invalid user pool: {path}")
    return users


def login(account_base: str, login_name: str, email: str, password: str) -> dict:
    status, body = http_json(
        "POST",
        account_base + "/login",
        {"email": email, "loginPassword": password, "loginUser": login_name},
    )
    state = nested_status(body)
    if status != 200 or not state.get("success") or not state.get("token") or not state.get("userId"):
        raise RuntimeError(f"Login failed for {login_name}: HTTP {status}")
    return state


def logout(account_base: str, account_id, token: str) -> None:
    http_json(
        "POST",
        account_base + "/logout",
        {"accountId": str(account_id), "token": token},
    )


def clear_carts(main: str, account: str, users: list[dict]) -> None:
    account_base = account.rstrip("/") + "/accountservice/accountrest/api/v1"
    main_base = main.rstrip("/")
    failures = 0
    for index, user in enumerate(users, start=1):
        try:
            state = login(account_base, user["loginName"], user["email"], user["password"])
            user_id = state["userId"]
            status, _ = http_json("DELETE", f"{main_base}/order/api/v1/carts/{user_id}", token=state["token"])
            if status not in (200, 204):
                raise RuntimeError(f"HTTP {status} while clearing cart")
            logout(account_base, user_id, state["token"])
            print(f"cart {index:02d}/{len(users):02d}: cleared")
        except Exception as exc:
            failures += 1
            print(f"cart {index:02d}/{len(users):02d}: FAILED: {exc}", file=sys.stderr)
    if failures:
        raise RuntimeError(f"Cart cleanup failed for {failures} user(s)")


def admin_delete(account: str, users: list[dict], extra_ids: list[int]) -> None:
    admin_login = os.environ.get("AOS_ADMIN_LOGIN")
    admin_email = os.environ.get("AOS_ADMIN_EMAIL")
    admin_password = os.environ.get("AOS_ADMIN_PASSWORD")
    if not all((admin_login, admin_email, admin_password)):
        raise RuntimeError("Set AOS_ADMIN_LOGIN, AOS_ADMIN_EMAIL and AOS_ADMIN_PASSWORD")

    account_base = account.rstrip("/") + "/accountservice/accountrest/api/v1"
    admin_state = login(account_base, admin_login, admin_email, admin_password)
    if str(admin_state.get("role", "")).upper() not in ("", "ADMIN"):
        raise RuntimeError("Supplied account is not confirmed as administrative")

    targets = [(user["loginName"], int(user["userId"])) for user in users]
    targets.extend((f"extra-{account_id}", account_id) for account_id in extra_ids)
    failures = 0
    for index, (label, account_id) in enumerate(targets, start=1):
        try:
            status, body = http_json(
                "DELETE",
                account_base + "/delete",
                {"accountId": account_id},
                token=admin_state["token"],
            )
            state = nested_status(body)
            if status not in (200, 204) or state.get("success") is False:
                raise RuntimeError(f"HTTP {status}: {state.get('reason', 'delete failed')}")
            print(f"delete {index:02d}/{len(targets):02d} ({label}): deleted")
        except Exception as exc:
            failures += 1
            print(f"delete {index:02d}/{len(targets):02d} ({label}): FAILED: {exc}", file=sys.stderr)
    logout(account_base, admin_state["userId"], admin_state["token"])
    if failures:
        raise RuntimeError(f"Administrative deletion failed for {failures} user(s)")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--main", default=DEFAULT_MAIN)
    parser.add_argument("--account", default=DEFAULT_ACCOUNT)
    parser.add_argument("--users-file", type=Path, default=Path("jmeter/data/users.local.csv"))
    parser.add_argument("--carts", action="store_true", help="clear carts through user login")
    parser.add_argument("--admin-delete", action="store_true", help="permanently delete pool through admin API")
    parser.add_argument("--extra-id", type=int, action="append", default=[], help="extra account id to delete administratively")
    args = parser.parse_args()
    if args.carts == args.admin_delete:
        parser.error("choose exactly one of --carts or --admin-delete")
    if args.carts and args.extra_id:
        parser.error("--extra-id is supported only with --admin-delete")

    users = load_users(args.users_file)
    if args.carts:
        clear_carts(args.main, args.account, users)
    else:
        admin_delete(args.account, users, args.extra_id)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
