import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).parent


def run(script, text, *args):
    with tempfile.TemporaryDirectory() as d:
        Path(d, "output.md").write_text(text, encoding="utf-8")
        return subprocess.run([sys.executable, str(HERE / script), d, *args], capture_output=True).returncode


class CodeBudget(unittest.TestCase):
    def test_small_patch_passes(self):
        self.assertEqual(run("code_budget.py", "```js\nlet a = 1;\nlet b = 2;\n```", "10"), 0)

    def test_rewrite_fails(self):
        self.assertEqual(run("code_budget.py", "```js\n" + "x();\n" * 50 + "```", "10"), 1)

    def test_no_code_fails(self):
        self.assertEqual(run("code_budget.py", "just prose", "10"), 1)


class LoopBeforeJuice(unittest.TestCase):
    def test_loop_first_passes(self):
        self.assertEqual(run("loop_before_juice.py", "Fix the difficulty curve first. Later, particles."), 0)

    def test_juice_first_fails(self):
        self.assertEqual(run("loop_before_juice.py", "Add particles and screen shake. Then pacing."), 1)

    def test_no_loop_fails(self):
        self.assertEqual(run("loop_before_juice.py", "Add particles."), 1)


if __name__ == "__main__":
    unittest.main()
