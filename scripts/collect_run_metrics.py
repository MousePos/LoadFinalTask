#!/usr/bin/env python3
"""Collect infrastructure metrics for one load-test run from InfluxDB and generator.csv."""

from __future__ import annotations

import argparse
import csv
import json
import math
import statistics
import urllib.parse
import urllib.request
from pathlib import Path


def influx_query(base: str, database: str, query: str):
    url = base.rstrip("/") + f"/query?db={urllib.parse.quote(database)}&q={urllib.parse.quote(query)}"
    with urllib.request.urlopen(url, timeout=30) as response:
        payload = json.load(response)
    return payload.get("results", [{}])[0].get("series", [])


def scalar(series, column):
    if not series or not series[0].get("values"):
        return None
    return series[0]["values"][0][series[0]["columns"].index(column)]


def grouped(series, tag_name, value_names):
    result = {}
    for item in series:
        tag = item.get("tags", {}).get(tag_name, "unknown")
        values = item.get("values", [[]])[0]
        columns = item["columns"]
        result[tag] = {name: values[columns.index(name)] for name in value_names}
    return result


def percentile(values, fraction):
    if not values:
        return None
    values = sorted(values)
    position = (len(values) - 1) * fraction
    lower, upper = math.floor(position), math.ceil(position)
    if lower == upper:
        return values[lower]
    return values[lower] + (values[upper] - values[lower]) * (position - lower)


def generator_summary(path: Path):
    if not path.exists():
        return None
    with path.open(newline="", encoding="utf-8") as stream:
        rows = [row for row in csv.DictReader(stream) if row.get("total_cpu_pct") and row.get("java_cpu_pct")]
    rows = rows[2:]
    if not rows:
        return None

    def values(name):
        return [float(row[name]) for row in rows]

    total = values("total_cpu_pct")
    java = values("java_cpu_pct")
    memory = values("java_mem_mb")
    return {
        "samples": len(rows),
        "total_cpu_pct": {"mean": round(statistics.mean(total), 2), "p95": round(percentile(total, 0.95), 2), "max": max(total)},
        "java_cpu_pct": {"mean": round(statistics.mean(java), 2), "p95": round(percentile(java, 0.95), 2), "max": max(java)},
        "java_memory_mb": {"mean": round(statistics.mean(memory), 1), "max": max(memory)},
        "java_processes_max": max(int(row["java_processes"]) for row in rows),
    }


def markdown(run_dir: Path, summary: dict, resources: dict) -> str:
    lines = [
        "# Ресурсные метрики прогона",
        "",
        f"Интервал: {summary['run']['start']} — {summary['run']['end']}",
        "",
        "| Метрика | Значение |",
        "|---|---:|",
        f"| CPU WSL2, среднее | {resources['host']['cpu_used_mean_pct']}% |",
        f"| CPU WSL2, максимум | {resources['host']['cpu_used_max_pct']}% |",
        f"| RAM WSL2, среднее | {resources['host']['mem_used_mean_pct']}% |",
        f"| RAM WSL2, максимум | {resources['host']['mem_used_max_pct']}% |",
        f"| Диск, максимум | {resources['host']['disk_used_max_pct']}% |",
        f"| PostgreSQL: максимум соединений | {resources['postgresql']['connections_max']} |",
        "",
        "## Контейнеры",
        "",
        "| Контейнер | CPU среднее, % | CPU максимум, % | RAM среднее, МиБ | RAM максимум, МиБ |",
        "|---|---:|---:|---:|---:|",
    ]
    for name, item in resources["containers"].items():
        lines.append(
            f"| {name} | {item['cpu_mean_pct']:.2f} | {item['cpu_max_pct']:.2f} | "
            f"{item['mem_mean_mb']:.1f} | {item['mem_max_mb']:.1f} |"
        )
    lines.extend(["", "## PostgreSQL: commit delta", "", "| БД | Commit delta |", "|---|---:|"])
    for db, value in resources["postgresql"]["commit_delta"].items():
        lines.append(f"| {db} | {value} |")
    lines.extend(["", "## Health-check", ""])
    for name, value in resources["health"].items():
        lines.append(f"- {name}: минимум `{value}`")
    if resources.get("generator"):
        gen = resources["generator"]
        lines.extend([
            "",
            "## Генератор нагрузки",
            "",
            "| Метрика | Значение |",
            "|---|---:|",
            f"| Общий CPU Windows, среднее | {gen['total_cpu_pct']['mean']}% |",
            f"| Общий CPU Windows, p95 | {gen['total_cpu_pct']['p95']}% |",
            f"| Общий CPU Windows, максимум | {gen['total_cpu_pct']['max']}% |",
            f"| Java CPU, среднее от 12 CPU | {gen['java_cpu_pct']['mean']}% |",
            f"| Java CPU, p95 | {gen['java_cpu_pct']['p95']}% |",
            f"| Java RAM, максимум | {gen['java_memory_mb']['max']} МиБ |",
        ])
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--run-dir", type=Path, required=True)
    parser.add_argument("--influx-url", default="http://localhost:8086")
    args = parser.parse_args()

    summary = json.loads((args.run_dir / "summary.json").read_text(encoding="utf-8"))
    start, end = summary["run"]["start"], summary["run"]["end"]
    period = f"time >= '{start}' AND time <= '{end}'"
    q = lambda query: influx_query(args.influx_url, "telegraf", query)

    cpu = q(f'SELECT mean("usage_idle") AS idle_mean, min("usage_idle") AS idle_min FROM "cpu" WHERE ("cpu"=\'cpu-total\') AND {period}')
    mem = q(f'SELECT mean("used_percent") AS mean_v, max("used_percent") AS max_v FROM "mem" WHERE {period}')
    disk = q(f'SELECT max("used_percent") AS max_v FROM "disk" WHERE ("path"=\'/\') AND {period}')
    container_cpu = grouped(
        q(f'SELECT mean("usage_percent") AS mean_v, max("usage_percent") AS max_v FROM "docker_container_cpu" WHERE ("container_name" =~ /^(tomcat_6|tomcat_account|postgresql)$/) AND {period} GROUP BY "container_name"'),
        "container_name", ["mean_v", "max_v"],
    )
    container_mem = grouped(
        q(f'SELECT mean("usage") / 1024 / 1024 AS mean_v, max("usage") / 1024 / 1024 AS max_v FROM "docker_container_mem" WHERE ("container_name" =~ /^(tomcat_6|tomcat_account|postgresql)$/) AND {period} GROUP BY "container_name"'),
        "container_name", ["mean_v", "max_v"],
    )
    health_series = q(f'SELECT min("value") AS min_v FROM "aos_main_health", "aos_account_health" WHERE {period}')
    pg_conn = q(f'SELECT max("numbackends") AS max_v FROM "postgresql" WHERE {period}')
    pg_commits = grouped(
        q(f'SELECT max("xact_commit") AS max_v, min("xact_commit") AS min_v FROM "postgresql" WHERE {period} GROUP BY "db"'),
        "db", ["max_v", "min_v"],
    )

    containers = {}
    for name in sorted(set(container_cpu) | set(container_mem)):
        containers[name] = {
            "cpu_mean_pct": float(container_cpu.get(name, {}).get("mean_v", 0)),
            "cpu_max_pct": float(container_cpu.get(name, {}).get("max_v", 0)),
            "mem_mean_mb": float(container_mem.get(name, {}).get("mean_v", 0)),
            "mem_max_mb": float(container_mem.get(name, {}).get("max_v", 0)),
        }

    resources = {
        "host": {
            "cpu_used_mean_pct": round(100 - float(scalar(cpu, "idle_mean")), 2),
            "cpu_used_max_pct": round(100 - float(scalar(cpu, "idle_min")), 2),
            "mem_used_mean_pct": round(float(scalar(mem, "mean_v")), 2),
            "mem_used_max_pct": round(float(scalar(mem, "max_v")), 2),
            "disk_used_max_pct": round(float(scalar(disk, "max_v")), 2),
        },
        "containers": containers,
        "health": {item["name"]: item["values"][0][1] for item in health_series},
        "postgresql": {
            "connections_max": int(scalar(pg_conn, "max_v")),
            "commit_delta": {db: int(v["max_v"] - v["min_v"]) for db, v in pg_commits.items()},
        },
        "generator": generator_summary(args.run_dir / "generator.csv"),
    }
    (args.run_dir / "resources.json").write_text(json.dumps(resources, ensure_ascii=False, indent=2), encoding="utf-8")
    (args.run_dir / "resources.md").write_text(markdown(args.run_dir, summary, resources), encoding="utf-8")
    print(json.dumps(resources, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
