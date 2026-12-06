#!/usr/bin/env python3
"""Fail if any term from scripts/vocabulary.txt is missing from the installable skill.

A term counts as covered when its head (the text before the first '/' or '(') appears,
case-insensitively, anywhere in skills/game-polish/**/*.md. Keeps the skill's promise
that every term in the source vocabulary is explained somewhere.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    corpus = " ".join(p.read_text(encoding="utf-8") for p in (ROOT / "skills/game-polish").rglob("*.md")).lower()
    corpus = corpus.replace("’", "'")
    terms = [ln.strip() for ln in (ROOT / "scripts/vocabulary.txt").read_text(encoding="utf-8").splitlines()
             if ln.strip() and not ln.startswith("#")]
    missing = [t for t in terms if re.split(r"\s*[/(]\s*", t)[0].strip().lower() not in corpus]
    if missing:
        print(f"FAIL: {len(missing)}/{len(terms)} vocabulary terms not covered:", file=sys.stderr)
        for t in missing:
            print(f"  - {t}", file=sys.stderr)
        return 1
    print(f"OK: all {len(terms)} vocabulary terms covered")
    return 0


if __name__ == "__main__":
    sys.exit(main())
