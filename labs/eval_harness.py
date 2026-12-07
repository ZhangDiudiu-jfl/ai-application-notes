"""Rule-based evaluation harness for answer and citation checks.

Usage:
    python labs/eval_harness.py templates/evaluation-set.csv

CSV fields use a pipe character to separate multiple values. The harness
checks required phrases, forbidden phrases, citations, and answer decisions.
It is deliberately simple so every score can be inspected.
"""

from __future__ import annotations

import csv
import sys
from pathlib import Path


def split_values(value: str) -> list[str]:
    return [item.strip() for item in value.split("|") if item.strip()]


def check_row(row: dict[str, str]) -> dict[str, bool]:
    answer = row.get("actual_answer", "").strip()
    sources = set(split_values(row.get("actual_sources", "")))
    expected_sources = set(split_values(row.get("expected_sources", "")))
    must_include = split_values(row.get("must_include", ""))
    must_not_include = split_values(row.get("must_not_include", ""))
    should_answer = row.get("should_answer", "").strip().lower() == "true"
    answered = row.get("actual_should_answer", "").strip().lower() == "true"

    return {
        "decision": answered == should_answer,
        "required_facts": all(term in answer for term in must_include),
        "forbidden_facts": not any(term in answer for term in must_not_include if term),
        "citations": (
            bool(expected_sources.intersection(sources))
            if should_answer and expected_sources
            else True
        ),
        "non_empty": bool(answer) if should_answer else True,
    }


def main() -> None:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("templates/evaluation-set.csv")
    if not path.exists():
        raise SystemExit(f"找不到评估文件：{path}")

    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))

    if not rows:
        raise SystemExit("评估文件没有数据行。")

    totals: dict[str, int] = {}
    passed = 0
    print(f"评估文件：{path}")
    print(f"样例数：{len(rows)}\n")

    for row in rows:
        checks = check_row(row)
        row_passed = all(checks.values())
        passed += int(row_passed)
        status = "PASS" if row_passed else "FAIL"
        failed = [name for name, ok in checks.items() if not ok]
        print(f"{row.get('id', '<missing>'):12} {status:4} {', '.join(failed)}")
        for name, ok in checks.items():
            totals[name] = totals.get(name, 0) + int(ok)

    print("\n分项通过率：")
    for name, count in totals.items():
        print(f"- {name:16} {count / len(rows):.1%}")
    print(f"\n整行通过率：{passed / len(rows):.1%}")


if __name__ == "__main__":
    main()

