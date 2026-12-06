#!/usr/bin/env python3
"""Prepare deterministic catalog pools and a bounded local user pool for AOS JMeter tests."""

from __future__ import annotations

import argparse
import csv
import json
import os
import secrets
import string
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path


DEFAULT_MAIN = "http://localhost:8080"
DEFAULT_ACCOUNT = "http://localhost:8081"
PASSWORD_ALPHABET = string.ascii_letters + string.digits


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


def make_password() -> str:
    while True:
        password = "Qa" + "".join(secrets.choice(PASSWORD_ALPHABET) for _ in range(8)) + "Zz"
        if any(c.islower() for c in password) and any(c.isupper() for c in password) and any(c.isdigit() for c in password):
            return password


def prepare_catalog(main: str, output_dir: Path) -> None:
    status, categories = http_json("GET", main + "/catalog/api/v1/categories")
    if status != 200 or not isinstance(categories, list):
        raise RuntimeError(f"Cannot read categories: HTTP {status}")

    category_rows = []
    product_rows = []
    for category in categories:
        category_id = category.get("categoryId")
        category_name = category.get("categoryName")
        if category_id is None or not category_name:
            continue
        category_rows.append({"categoryId": category_id, "categoryName": category_name})

        selected = 0
        for item in category.get("products") or []:
            product_id = item.get("productId") or item.get("id")
            if product_id is None or item.get("productStatus") != "Active":
                continue
            detail_status, detail = http_json("GET", f"{main}/catalog/api/v1/products/{product_id}")
            if detail_status != 200 or not isinstance(detail, dict):
                continue
            colors = detail.get("colors") or []
            color = next(
                (c for c in colors if isinstance(c, dict) and c.get("code") and int(c.get("inStock") or 0) > 0),
                None,
            )
            if color is None:
                continue
            product_rows.append({
                "productId": product_id,
                "color": color["code"],
                "categoryId": category_id,
                "productName": detail.get("productName") or item.get("productName") or "",
            })
            selected += 1
            if selected >= 3:
                break

    if not category_rows or not product_rows:
        raise RuntimeError("Catalog pools would be empty")

    output_dir.mkdir(parents=True, exist_ok=True)
    with (output_dir / "categories.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=["categoryId", "categoryName"])
        writer.writeheader()
        writer.writerows(category_rows)

    with (output_dir / "products.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=["productId", "color", "categoryId", "productName"])
        writer.writeheader()
        writer.writerows(product_rows)

    print(f"catalog: {len(category_rows)} categories, {len(product_rows)} in-stock products")


def read_users(path: Path) -> list[dict]:
    if not path.exists():
        return []
    with path.open(newline="", encoding="utf-8") as stream:
        return list(csv.DictReader(stream))


def write_users(path: Path, users: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = ["loginName", "email", "password", "userId"]
    with path.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(users)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


def register_and_login(account_base: str, login_name: str, email: str, password: str) -> int:
    payload = {
        "accountType": "USER",
        "address": "1 Load Test Street",
        "allowOffersPromotion": False,
        "aobUser": False,
        "cityName": "Seattle",
        "country": "UNITED_STATES_US",
        "email": email,
        "firstName": "Load",
        "lastName": "Test",
        "loginName": login_name,
        "password": password,
        "phoneNumber": "2065550100",
        "stateProvince": "WA",
        "zipcode": "98101",
    }
    status, registration = http_json("POST", account_base + "/register", payload)
    registration_status = nested_status(registration)
    if status != 200 or not registration_status.get("success"):
        reason = registration_status.get("reason", "unknown registration error")
        raise RuntimeError(f"Registration failed for {login_name}: HTTP {status}, {reason}")

    login_payload = {"email": email, "loginPassword": password, "loginUser": login_name}
    status, login = http_json("POST", account_base + "/login", login_payload)
    login_status = nested_status(login)
    user_id = login_status.get("userId")
    if status != 200 or not login_status.get("success") or not user_id:
        raise RuntimeError(f"Login failed for {login_name}: HTTP {status}, {login_status.get('reason', 'unknown')}")
    return int(user_id)


def prepare_users(account: str, output_dir: Path, count: int, prefix: str) -> None:
    account_base = account.rstrip("/") + "/accountservice/accountrest/api/v1"
    path = output_dir / "users.local.csv"
    users = read_users(path)
    if len(users) > count:
        raise RuntimeError(f"Existing pool contains {len(users)} users, more than requested {count}")

    existing_names = {row["loginName"] for row in users}
    for index in range(1, count + 1):
        login_name = f"{prefix}{index:02d}"
        if login_name in existing_names:
            continue
        email = login_name + "@example.com"
        password = make_password()
        user_id = register_and_login(account_base, login_name, email, password)
        users.append({"loginName": login_name, "email": email, "password": password, "userId": user_id})
        write_users(path, users)
        existing_names.add(login_name)
        print(f"user {index:02d}/{count:02d}: created")

    print(f"user pool: {len(users)} users in {path} (credentials local only)")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--main", default=DEFAULT_MAIN)
    parser.add_argument("--account", default=DEFAULT_ACCOUNT)
    parser.add_argument("--output-dir", type=Path, default=Path("jmeter/data"))
    parser.add_argument("--users", type=int, default=0, help="total desired local user pool size")
    parser.add_argument("--prefix", default="lt" + datetime.now().strftime("%y%m%d"), help="username prefix")
    parser.add_argument("--catalog-only", action="store_true")
    args = parser.parse_args()

    prepare_catalog(args.main.rstrip("/"), args.output_dir)
    if not args.catalog_only:
        if args.users <= 0:
            raise RuntimeError("--users must be positive unless --catalog-only is used")
        prepare_users(args.account.rstrip("/"), args.output_dir, args.users, args.prefix)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)
