#!/usr/bin/env python3
"""Build lightweight SVG charts from the selected capacity runs."""

from __future__ import annotations

import json
from pathlib import Path


RUNS = [
    ("baseline", "baseline-20vu-20261206", 4.0),
    ("10 TPS", "capacity-tpm30-20261206", 10.0),
    ("20 TPS", "capacity-tpm60-v3-20261206", 20.0),
    ("40 TPS", "capacity-tpm120-20261206", 40.0),
    ("60 TPS", "capacity-60tps-v3-20261206", 60.0),
    ("70 TPS", "capacity-70tps-20261206", 70.0),
]


def data(root: Path):
    rows = []
    for label, directory, target in RUNS:
        summary = json.loads((root / "results" / directory / "summary.json").read_text(encoding="utf-8"))
        rows.append({
            "label": label,
            "target": target,
            "actual": summary["main_transactions"]["throughput_tps"],
            "p95": summary["main_transactions"].get("p95_ms", 0),
        })
    return rows


def svg_chart(rows, key, title, y_title, color):
    width, height = 960, 460
    left, right, top, bottom = 90, 40, 60, 80
    plot_w = width - left - right
    plot_h = height - top - bottom
    max_x = 75
    max_y = 80 if key == "actual" else 1400
    points = []
    for index, row in enumerate(rows):
        x = left + (row["target"] / max_x) * plot_w
        y = top + plot_h - (row[key] / max_y) * plot_h
        points.append((x, y, row))

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#ffffff"/>',
        f'<text x="{left}" y="32" font-family="Segoe UI, Arial" font-size="22" font-weight="600" fill="#1f2937">{title}</text>',
    ]
    for step in range(0, int(max_y) + 1, 20 if key == "actual" else 200):
        y = top + plot_h - (step / max_y) * plot_h
        parts.append(f'<line x1="{left}" y1="{y:.1f}" x2="{left + plot_w}" y2="{y:.1f}" stroke="#e5e7eb"/>')
        parts.append(f'<text x="{left - 12}" y="{y + 4:.1f}" text-anchor="end" font-family="Segoe UI, Arial" font-size="12" fill="#6b7280">{step}</text>')
    for step in [0, 10, 20, 40, 60, 70]:
        x = left + (step / max_x) * plot_w
        parts.append(f'<line x1="{x:.1f}" y1="{top}" x2="{x:.1f}" y2="{top + plot_h}" stroke="#f3f4f6"/>')
        parts.append(f'<text x="{x:.1f}" y="{top + plot_h + 24}" text-anchor="middle" font-family="Segoe UI, Arial" font-size="12" fill="#6b7280">{step}</text>')
    parts.append(f'<line x1="{left}" y1="{top + plot_h}" x2="{left + plot_w}" y2="{top + plot_h}" stroke="#374151"/>')
    parts.append(f'<line x1="{left}" y1="{top}" x2="{left}" y2="{top + plot_h}" stroke="#374151"/>')
    parts.append(f'<text x="{left + plot_w / 2}" y="{height - 22}" text-anchor="middle" font-family="Segoe UI, Arial" font-size="14" fill="#374151">Целевая интенсивность, TPS</text>')
    parts.append(f'<text transform="translate(22 {top + plot_h / 2}) rotate(-90)" text-anchor="middle" font-family="Segoe UI, Arial" font-size="14" fill="#374151">{y_title}</text>')

    parts.append('<polyline fill="none" stroke="' + color + '" stroke-width="3" points="' + " ".join(f"{x:.1f},{y:.1f}" for x, y, _ in points) + '"/>')
    for x, y, row in points:
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{color}"/>')
        parts.append(f'<text x="{x:.1f}" y="{y - 12:.1f}" text-anchor="middle" font-family="Segoe UI, Arial" font-size="12" fill="#111827">{row[key]:.1f}</text>')
        parts.append(f'<text x="{x:.1f}" y="{top + plot_h + 44}" text-anchor="middle" font-family="Segoe UI, Arial" font-size="11" fill="#4b5563">{row["label"]}</text>')
    parts.append("</svg>")
    return "\n".join(parts)


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    output = root / "docs" / "charts"
    output.mkdir(parents=True, exist_ok=True)
    rows = data(root)
    (output / "capacity-tps.svg").write_text(
        svg_chart(rows, "actual", "Фактическая пропускная способность", "Бизнес-транзакции, TPS", "#2563eb"),
        encoding="utf-8",
    )
    (output / "capacity-p95.svg").write_text(
        svg_chart(rows, "p95", "p95 главных транзакций", "p95, мс", "#dc2626"),
        encoding="utf-8",
    )
    print(f"charts written to {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
