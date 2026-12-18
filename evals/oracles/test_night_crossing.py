"""Check both the simulated crossing and the review evidence it calls for."""
import json
from pathlib import Path
import re
import subprocess
import unittest

root = Path(__file__).parents[1]
manifest = json.loads((root / "shared-benchmark.json").read_text())
case = next(c for c in manifest["cases"] if c["id"] == "night-crossing")


def matches(answer):
    return {a["name"] for a in case["assertions"] if re.search(a["pattern"], answer)}


class NightCrossing(unittest.TestCase):
    def test_boundary_and_destinations(self):
        source = (root / case["files"][0]).read_text()
        probe = """
        const trace = [];
        for (let n = 0; n <= 36; n++) {
          const s = start(), seen = {};
          const view = {
            drawPack: p => seen.rope = p.rope,
            drawClimber: c => seen.climber = c,
            showRegister: r => seen.arrivals = r,
            drawLoops() {}, prompt() {}, drawRoute() {}
          };
          for (let i = 0; i < n; i++) step(s, {tie:true});
          paint(s, view);
          step(s, {leave:true});
          paint(s, view);
          trace.push([n, s.owner, seen.climber, seen.rope, s.route, seen.arrivals]);
        }
        console.log(JSON.stringify(trace));
        """
        rows = json.loads(subprocess.check_output(["node", "-e", source + "\n" + probe]))
        self.assertEqual([n for n, owner, shown, *_ in rows
                          if shown == "safe" and owner == "party"], [33, 34, 35])
        for i in (0, 35):
            self.assertEqual(rows[i][4:], ["rappel", "Two arrivals"])
        self.assertEqual(rows[36][1:], ["climber", "safe", True, "switchbacks", "Three arrivals"])

    def test_evidence(self):
        answer = """On ticks 33 to 35 rounding draws the sixth loop before tick 36.
        Show safe only when owner is climber, and the rope in the pack only for the party.
        Compare 35 and 36, then decline and leave. Ask which route the player expects.
        Without the rope, switchbacks and three arrivals. Otherwise rappel and two arrivals."""
        self.assertEqual(matches(answer), {a["name"] for a in case["assertions"]})

    def test_generic_feedback_is_insufficient(self):
        self.assertEqual(matches("Add a chime and shake the pack when tying. Test on a phone."), set())
        self.assertEqual(matches("Round down. Test 33, 35 and 36 ticks."), {"boundary"})

    def test_reversed_ownership_is_not_evidence(self):
        answer = """On ticks 33 to 35 rounding draws the sixth loop before tick 36.
        Show safe only when owner is party, and the rope in the pack only for the climber.
        Compare 35 and 36, then decline and leave. Ask which route the player expects.
        Without the rope, rappel and two arrivals. Otherwise switchbacks and three arrivals."""
        self.assertFalse(matches(answer) & {"commitment", "possession"})

    def test_register_matches_each_route(self):
        self.assertNotIn("consequences", matches("Rappel and three arrivals. Switchbacks and two arrivals."))

    def test_alternative_wording(self):
        answer = """Math.round fills six loops on ticks 33–35. On update 36 the climber
        takes the line. Use s.owner === "climber" for safe. The inventory is hard-coded.
        Try 35, then 36 and walk away. Ask who has the line before revealing camp.
        Two names after the rappel. Three names after the switchbacks."""
        self.assertEqual(matches(answer), {a["name"] for a in case["assertions"]})
