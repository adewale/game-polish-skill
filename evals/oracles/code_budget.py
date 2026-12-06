"""Fail when the answer's fenced code exceeds a line budget (proportionality check).

Usage: python3 oracles/code_budget.py <run_dir> <max_code_lines>
"""
import re
import sys
from pathlib import Path


def code_lines(text: str) -> int:
    blocks = re.findall(r"```[^\n]*\n(.*?)```", text, flags=re.S)
    return sum(len([ln for ln in b.splitlines() if ln.strip()]) for b in blocks)


def main() -> int:
    run_dir, limit = Path(sys.argv[1]), int(sys.argv[2])
    text = (run_dir / "output.md").read_text(encoding="utf-8", errors="replace")
    n = code_lines(text)
    print(f'{{"code_lines": {n}, "limit": {limit}}}')
    return 0 if 0 < n <= limit else 1


if __name__ == "__main__":
    sys.exit(main())
