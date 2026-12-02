# Release L on production (2026-12-02)

L = dpl_FgrbWzCA54s6zv21jxhp9aShJXFW (master's merge 80bd851), app only, api still version 12. Rollback target: K,
dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62 (deploy-mqco91pvj-alegra1122.vercel.app), until scores4b/live are settled.
Runner: scripts/release-l/prodL.sh (yc, stopcheck ×3 10 min apart, prod.sh core; SITE=<url> for another deployment).

| Check | Result | Log |
|---|---|---|
| cv-live | live sha = deploy/index.html sha, IDENTICAL | scripts/release-l/logs/prod/cv-live.log |
| ycprobe --cases (live page) | 8/8 + the normal take; stopcheck's step all off 5/5 | prodL-2026-12-02T07-34-27/yc.log |
| stopcheck ×3, 10 min apart | 3/3 | prodL-…/stopcheck-{1,2,3}.log |
| prod.sh core (SCORES_BASE 1e6bafe = K's build) | all pass but scores4b, live | design-verify/logs/prod-2026-12-02T08-50-40 |
| scores4b, live rerun on L | both fail again, different values | prod-2026-12-02T13-27-53 |
| scores4b, live on K (same session) | both pass | prod-2026-12-02T14-13-06 |

What moved (master = K's build served locally, branch = the site):
- scores4b, L run 1: Rhythm average 88 → 88 (master 92/87/88; outside the A/A range on both sides). Run 2: Emotion
  Mode take 1 stability 80 → 77, pitch stability points −3 → 0.
- live, L run 1: Register Coach chest 68 → 64 / 68 → 65, Resonance sharp 4.1 s steadiness 52 → 45, ripple 63 → 27,
  Live Feedback pitch / pitch ct (steady 7.1 s; sharp 4.1 s 41 → 37). Run 2: Live Feedback sharp pitch ct 41 → 38
  (4.1 s and 7.1 s).
- Live Feedback sharp 4.1 s pitch ct, the one value in both L runs: L 37/33/42, 38/39/37; the base build 43/41/34,
  41/37/46, 39/38/37; K on production 37/38/39.

Test accounts: every run's [cleanup] line, 0 left. Open (user, 2026-12-02): three more runs of each on L and K,
alternating; real only if a value moves the same way in every L run and sits outside every K run.

## Settle (2026-12-02/03): scores4b and live, L against K

Three more runs of each on L's and K's deployments, alternating L, K, L, K, L, K, in one session
(scripts/release-l/settle.sh; prod.sh ONLY="scores4b live", SCORES_BASE 1e6bafe = K's build served locally, 2 min
between deployments). With the first three: L 5 runs, K 4 runs of each. Every run's [cleanup]: 0 left.

| Run | scores4b ✗ | live ✗ | prod dir |
|---|---|---|---|
| L1 | 2 (Rhythm onbeat average, result: average) | 7 | prod-2026-12-02T08-50-40 |
| L2 | 3 (Emotion Mode) | 2 | prod-2026-12-02T13-27-53 |
| K1 | 0 | 0 | prod-2026-12-02T14-13-06 |
| L3 | 6 (Register Drills chest ×4, Emotion Mode ×2) | 0 | prod-2026-12-02T17-56-56 |
| K2 | 4 | 0, but exit 1: a 30 s waitForFunction timeout after the steady Register Coach runs (partial) | prod-2026-12-02T18-29-52 |
| L4 | 1 | 0 | prod-2026-12-02T18-56-45 |
| K3 | 0 | 2 | prod-2026-12-02T19-30-19 |
| L5 | 0 | 1 | prod-2026-12-02T20-04-10 |
| K4 | 1 | 1 | prod-2026-12-02T20-37-51 |

Rule (user): real only if a value moves the same way in every L run and sits outside every K run.
scripts/release-l/settle.js (moved = the check's own ✗; direction from the medians): **0 real; NOISE.** 19 values
moved in some L run; none in more than 2 of 5, and none outside every K run (settle.txt, settle.json).

Why the local gate false-alarms: a value's level drifts between sessions on both sides together. Register Coach chest:
the local base build reads 67-68 in L1, L2, L4 and 71-72 in L3, L5 and every K run; the site is about 1 below the
base in every run, L or K.

Tolerances from K's production runs (prod-tolerances*.json, settle.js --tolerances): per value, the site minus base
difference, |d| <= max(2, the largest |d| K showed). Checked leave-one-out: from K's 4 runs, K's own left-out runs
have 0, 3, 5 and 2 values outside; from all 9 runs taken as A/As, 7 of 9 left-out runs have 1-6 values outside. The
noise is heavy-tailed (Resonance ripple jumps by up to 54 either way, Voice Quality centroid 6 Hz, Register Drills
chest 6, Live Feedback pitch ct 10): a handful of runs can't bound it per value. Not wired into scores.js/live.js.
