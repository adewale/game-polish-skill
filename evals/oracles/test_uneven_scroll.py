"""Smoke-test the text graders on a useful answer and plausible shortcuts."""
import json
import re
import unittest
from pathlib import Path

manifest = json.loads((Path(__file__).parents[1] / "shared-benchmark.json").read_text())
case = next(c for c in manifest["cases"] if c["id"] == "uneven-scroll")


def matches(answer):
    return {a["name"] for a in case["assertions"] if re.search(a["pattern"], answer)}


class UnevenScroll(unittest.TestCase):
    def test_trace_reading(self):
        analysis = """The HUD counts rAF callbacks. Submissions run at 58.2 and 29.9 per second.
        Both have a 33.33 ms P99. Try B for consistency. Five-beat stalls double, though,
        and tap delay rises 17 ms. Keep input, fixed ticks and music independent of drawing.
        Paint the sky once and compare the same bridge crossing on device."""
        for evidence in ("Off cadence: 102/3492 vs 4/1794.", "Uneven: 2.92% versus 0.22%."):
            with self.subTest(evidence=evidence):
                self.assertEqual(matches(analysis + evidence), {a["name"] for a in case["assertions"]})

    def test_average_and_cap_are_insufficient(self):
        answer = "The counter says 60 FPS. Cap at 30 and halve the physics rate. Remove the water."
        self.assertEqual(matches(answer), set())

    def test_better_spacing_does_not_prove_fewer_stalls(self):
        answer = "A misses 2.92% and B 0.22%. Therefore all long gaps are gone."
        self.assertEqual(matches(answer), {"cadence-evidence"})

    def test_p99_alone_misses_the_tradeoff(self):
        answer = "Both have a 33.3 ms P99. They play exactly the same."
        self.assertEqual(matches(answer), {"same-p99"})
