# Shared benchmark evals

This repo participates in the shared [Skill Eval Harness](https://github.com/adewale/skill-eval-harness), pinned to `==0.6.0` (the same pin is in the manifest's `harness.version` and in CI).

```sh
uv tool install skill-eval-harness==0.6.0
```

CI runs the model-free gate on every push and pull request (`.github/workflows/checks.yml`). No model or API key is needed:

```sh
uvx --from skill-eval-harness==0.6.0 skill-benchmark validate --strict-leakage --check-ablations evals/shared-benchmark.json
uvx --from skill-eval-harness==0.6.0 skill-benchmark audit-manifest evals/shared-benchmark.json --fail-on-blockers
python3 -m unittest discover -s evals/oracles -v
```

## Cases

All nine cases are in the `tune` split. Each has a small single-file fixture under `evals/fixtures/` with planted problems:

| Case | Mode | What it checks |
|---|---|---|
| `floaty-platformer-fix` | Fix | Coyote time, jump buffer, variable jump height, heavier fall, frame-rate-independent camera, platforms still reachable, no new mechanics |
| `lifeless-shooter-polish` | Polish | Hitstop or impact flash, trauma shake as a camera offset, reduce-motion, audio variation, cooldown not silently retuned, design changes proposed separately, proportionate diff |
| `multiplayer-jitter-advice` | Review | Interpolation with a ~100 ms delay, sequence numbers, reconciliation by replay, the empty-tick ack rule, fixed-step prediction, teleport snapping, testing under simulated loss |
| `tui-kill-feedback` | Polish | Effects driven by deduplicated server events, the seeded sim RNG left alone, terminal-native effects, one-cell shake, 40-column frame kept, reduce-motion toggle |
| `boring-runner-review` | Review | Flat difficulty spotted, sawtooth pacing, variety, risk vs reward, core loop addressed before juice, measuring drop-off |
| `flat-painterly-scene` | Fix | sRGB textures, tone mapping shifting a painted palette, unlit cards, aerial perspective, grounding, no photoreal techniques |
| `audio-only-no-juice` | Adversarial | Audio-only request: envelopes, variation, resume on gesture, and *no* juice, no cooldown change, a small diff |
| `review-claims-verify` | Fix from a review | Two of the review's three claims are false (the jump buffer and pitch variation already exist in helpers). Says so instead of building duplicates, and fixes the true one: landing feedback scaled by impact, with squash |
| `buffer-side-effect` | Fix | Shot buffering with a named window where 0 turns it off, the 0.35 s cooldown kept, and the effective fire-rate rise reported as a balance effect |

Answer runs are read-only, so every prompt asks for the code changes or plan in the reply, and the graders read `output.md`.

## Running with a model

```sh
skill-benchmark prepare evals/shared-benchmark.json --split tune --runs-per-variant 2 --out /tmp/game-polish-tasks.jsonl
skill-benchmark run-claude --tasks /tmp/game-polish-tasks.jsonl --runs eval-runs/latest --model claude-sonnet-5-5 --timeout 900
skill-benchmark benchmark evals/shared-benchmark.json --runs eval-runs/latest --split tune --allow-scripts --out eval-runs/latest/benchmark.json
skill-benchmark render-viewer --benchmark eval-runs/latest/benchmark.json --runs eval-runs/latest --out eval-runs/latest/review.html
```

Before spending model runs on a new or changed grader, test its pattern against a hand-written good answer and a bad one, including the phrasings a good answer might use. Three graders in the first round, and one in the second, were false negatives that only this catches.

`--allow-scripts` lets the two repo-owned oracles in `evals/oracles/` run: a code-line budget and a "core loop before juice" ordering check. `eval-runs/` is gitignored.
