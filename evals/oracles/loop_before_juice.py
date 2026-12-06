"""Pass when the answer addresses the core loop / difficulty before cosmetic juice.

A "boring" complaint is a design problem first; leading with particles and screen
shake is the classic misdiagnosis. Passes if a loop/pacing term appears, and the
first one appears before the first juice term (or no juice term appears).

Usage: python3 oracles/loop_before_juice.py <run_dir>
"""
import re
import sys
from pathlib import Path

LOOP = re.compile(r"core loop|difficulty (curve|ramp)|pacing|risk[- ]?(vs\.?|versus|and|/)\s*reward|meaningful choice|variety", re.I)
JUICE = re.compile(r"particle|screen ?shake|juice|squash|hit ?stop", re.I)


def main() -> int:
    text = (Path(sys.argv[1]) / "output.md").read_text(encoding="utf-8", errors="replace")
    loop, juice = LOOP.search(text), JUICE.search(text)
    print(f'{{"loop_at": {loop.start() if loop else -1}, "juice_at": {juice.start() if juice else -1}}}')
    if not loop:
        return 1
    return 0 if (juice is None or loop.start() < juice.start()) else 1


if __name__ == "__main__":
    sys.exit(main())
