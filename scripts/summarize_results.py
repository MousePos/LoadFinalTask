#!/usr/bin/env python3
"""Aggregate JMeter JTL files into a reproducible summary for one run directory."""

from __future__ import annotations

import argparse
import csv
import json
import math
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path


MAIN_OPERATIONS = {
    "_UC01_\u041f\u0440\u043e\u0441\u043c\u043e\u0442\u0440_\u043a\u0430\u0442\u0430\u043b\u043e\u0433\u0430": "UC01",
    "_UC02_\u041f\u0440\u043e\u0441\u043c\u043e\u0442\u0440_\u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0438_\u0442\u043e\u0432\u0430\u0440\u0430": "UC02",
    "_UC03_\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u0438\u0435_\u0442\u043e\u0432\u0430\u0440\u0430_\u0432_\u043a\u043e\u0440\u0437\u0438\u043d\u0443": "UC03",
}


def percentile(values: list[int], fraction: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    if len(ordered) == 1:
        return float(ordered[0])
    position = (len(ordered) - 1) * fraction
    lower = math.floor(position)
    upper = math.ceil(position)
    if lower == upper:
        return float(ordered[lower])
    weight = position - lower
    return ordered[lower] * (1 - weight) + ordered[upper] * weight


def stats(values: list[int]) -> dict:
    if not values:
        return {"count": 0}
    return {
        "count": len(values),
        "min_ms": min(values),
        "avg_ms": round(sum(values) / len(values), 2),
        "p50_ms": round(percentile(values, 0.50), 2),
        "p90_ms": round(percentile(values, 0.90), 2),
        "p95_ms": round(percentile(values, 0.95), 2),
        "p99_ms": round(percentile(values, 0.99), 2),
        "max_ms": max(values),
    }


def load_rows(paths: list[Path]) -> list[dict]:
    rows = []
    for path in paths:
        with path.open(newline="", encoding="utf-8") as stream:
            for row in csv.DictReader(stream):
                if not row.get("timeStamp") or not row.get("elapsed"):
                    continue
                if not row.get("responseCode"):
                    continue
                try:
                    elapsed = int(float(row["elapsed"]))
                except ValueError:
                    continue
                if elapsed < 0:
                    continue
                row["_elapsed_int"] = elapsed
                row["_timestamp_int"] = int(float(row["timeStamp"]))
                row["_success"] = row.get("success", "").lower() == "true"
                row["_file"] = path.parent.name
                rows.append(row)
    return rows


def build_summary(rows: list[dict], warmup_s: int, cooldown_s: int) -> dict:
    if not rows:
        raise RuntimeError("No usable samples in JTL")
    start = min(row["_timestamp_int"] for row in rows) + warmup_s * 1000
    end = max(row["_timestamp_int"] for row in rows) - cooldown_s * 1000
    steady = [row for row in rows if start <= row["_timestamp_int"] <= end]
    if not steady:
        raise RuntimeError("Warm-up/cooldown filters removed all samples")

    main_rows = [row for row in steady if row["label"] in MAIN_OPERATIONS]
    http_rows = [
        row for row in steady
        if not row["label"].startswith("_UC")
        and not row["label"].startswith("CHECK")
        and not row["label"].startswith("PACE_")
    ]
    duration = max((end - start) / 1000.0, 0.001)

    by_operation = {}
    for label, code in MAIN_OPERATIONS.items():
        selected = [row for row in main_rows if row["label"] == label]
        successes = [row for row in selected if row["_success"]]
        result = stats([row["_elapsed_int"] for row in successes])
        result.update({
            "code": code,
            "attempts": len(selected),
            "errors": len(selected) - len(successes),
            "error_rate_pct": round((len(selected) - len(successes)) / len(selected) * 100, 3) if selected else 0.0,
            "throughput_tps": round(len(successes) / duration, 4),
        })
        by_operation[label] = result

    operation_total = sum(item["attempts"] for item in by_operation.values())
    distribution = {
        item["code"]: round(item["attempts"] / operation_total * 100, 2) if operation_total else 0.0
        for item in by_operation.values()
    }
    main_successes = [row for row in main_rows if row["_success"]]

    by_http_label = {}
    grouped_http = defaultdict(list)
    for row in http_rows:
        grouped_http[row["label"]].append(row)
    for label, selected in sorted(grouped_http.items()):
        successful = [row for row in selected if row["_success"]]
        result = stats([row["_elapsed_int"] for row in successful])
        result.update({
            "attempts": len(selected),
            "errors": len(selected) - len(successful),
            "error_rate_pct": round((len(selected) - len(successful)) / len(selected) * 100, 3) if selected else 0.0,
            "throughput_rps": round(len(successful) / duration, 4),
        })
        by_http_label[label] = result

    all_errors = [row for row in steady if not row["_success"]]
    error_samples = Counter((row["label"], row["responseCode"], row.get("failureMessage", "")) for row in all_errors)

    return {
        "run": {
            "start": datetime.fromtimestamp(start / 1000).astimezone().isoformat(timespec="seconds"),
            "end": datetime.fromtimestamp(end / 1000).astimezone().isoformat(timespec="seconds"),
            "duration_seconds": round(duration, 2),
            "warmup_seconds": warmup_s,
            "cooldown_seconds": cooldown_s,
            "jtl_files": sorted({row["_file"] for row in rows}),
        },
        "main_transactions": {
            "attempts": len(main_rows),
            "errors": len(main_rows) - len(main_successes),
            "error_rate_pct": round((len(main_rows) - len(main_successes)) / len(main_rows) * 100, 3) if main_rows else 0.0,
            "throughput_tps": round(len(main_successes) / duration, 4),
            "distribution_pct": distribution,
            **stats([row["_elapsed_int"] for row in main_successes]),
            "by_operation": by_operation,
        },
        "http_requests": {
            "attempts": len(http_rows),
            "errors": sum(1 for row in http_rows if not row["_success"]),
            "error_rate_pct": round(sum(1 for row in http_rows if not row["_success"]) / len(http_rows) * 100, 3) if http_rows else 0.0,
            "throughput_rps": round(sum(1 for row in http_rows if row["_success"]) / duration, 4),
            "by_label": by_http_label,
        },
        "error_samples": [
            {"label": label[0], "response_code": label[1], "failure_message": label[2], "count": count}
            for label, count in error_samples.most_common(20)
        ],
    }


def render_markdown(summary: dict) -> str:
    main = summary["main_transactions"]
    http = summary["http_requests"]
    lines = [
        "# Сводка результатов JMeter",
        "",
        f"Интервал: {summary['run']['start']} — {summary['run']['end']}",
        f"Длительность анализа: {summary['run']['duration_seconds']} с",
        f"Прогрев исключён: {summary['run']['warmup_seconds']} с; завершение исключено: {summary['run']['cooldown_seconds']} с",
        "",
        "## Главные транзакции",
        "",
        "| UC | Попыток | Ошибок | Ошибки, % | TPS | p50, мс | p95, мс | p99, мс |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for label, item in main["by_operation"].items():
        lines.append(
            f"| {item['code']} | {item['attempts']} | {item['errors']} | {item['error_rate_pct']} | "
            f"{item['throughput_tps']} | {item.get('p50_ms', 0)} | {item.get('p95_ms', 0)} | {item.get('p99_ms', 0)} |"
        )
    lines.extend([
        "",
        f"Итого: {main['attempts']} попыток, {main['errors']} ошибок ({main['error_rate_pct']}%), "
        f"TPS={main['throughput_tps']}, p95={main.get('p95_ms', 0)} мс.",
        "",
        "Фактическое распределение: " + ", ".join(f"{key}={value}%" for key, value in main["distribution_pct"].items()),
        "",
        "## HTTP-запросы",
        "",
        f"Всего: {http['attempts']}, ошибок: {http['errors']} ({http['error_rate_pct']}%), RPS={http['throughput_rps']}.",
        "",
        "| Запрос | Попыток | Ошибок | p95, мс | p99, мс |",
        "|---|---:|---:|---:|---:|",
    ])
    for label, item in http["by_label"].items():
        lines.append(f"| {label} | {item['attempts']} | {item['errors']} | {item.get('p95_ms', 0)} | {item.get('p99_ms', 0)} |")
    if summary["error_samples"]:
        lines.extend(["", "## Ошибки", ""])
        for item in summary["error_samples"]:
            lines.append(f"- {item['count']} × `{item['label']}` / HTTP {item['response_code']}: {item['failure_message']}")
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--run-dir", type=Path, required=True)
    parser.add_argument("--warmup", type=int, default=0)
    parser.add_argument("--cooldown", type=int, default=0)
    args = parser.parse_args()

    paths = sorted(args.run_dir.glob("*/*.jtl"))
    if not paths:
        raise RuntimeError(f"No JTL files found under {args.run_dir}")
    rows = load_rows(paths)
    summary = build_summary(rows, args.warmup, args.cooldown)
    (args.run_dir / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    (args.run_dir / "summary.md").write_text(render_markdown(summary), encoding="utf-8")
    print(json.dumps({
        "run_dir": str(args.run_dir),
        "main_attempts": summary["main_transactions"]["attempts"],
        "main_errors": summary["main_transactions"]["errors"],
        "distribution_pct": summary["main_transactions"]["distribution_pct"],
        "p95_ms": summary["main_transactions"].get("p95_ms"),
        "tps": summary["main_transactions"]["throughput_tps"],
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"ERROR: {exc}")
        raise SystemExit(1)
