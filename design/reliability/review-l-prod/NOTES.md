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
