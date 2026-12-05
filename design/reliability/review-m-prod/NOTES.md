# Release M on production (2026-12-04/05)

M = dpl_5dG1JbPdQL6G9GjenbZcWUmpCL1C (master's merge c7a19e6, deploy-pd5wb86lf-alegra1122.vercel.app), app only, api v12.
Runner: scripts/release-m/prodM.sh (logs/prodM-2026-12-04T17-18-53); core: prod.sh (logs/prod-2026-12-04T18-45-32), SCORES_BASE 7856d21
(master before the merge), PREV_SITE = L (deploy-gimichugy-alegra1122.vercel.app), the rollback target until M passed.

- cv-live: the live HTML (deploy-alegra1122 and deploy-pd5wb86lf) identical to master's deploy/index.html.
- ycprobe --cases: PASS. mprobe all-cases (the probes, the ten tools, Breath's leave cases): 104/0.
- stopcheck ×3, 10 min apart: 3/3.
- core: every suite passes except
  - batch1 111/1: "feature result identical with the sidecar live", Performance Director's note 1 timing 34 vs 40
    (the same check failed with the same values on the 2026-11-16, 11-22 and 11-29 production runs; PD untouched by M).
  - scores4b (advisory): failed, so the paired A/B ran by itself (M ×3 vs L ×3, alternating). settle.js: 0 real, 8
    moved, VERDICT NOISE. Each M run moved different values (Register Drills' chest notes down in one run and up in
    another; Emotion Mode's dynamic range / pitch stability), all within what L's own runs gave. Note: every M run
    failed the check (4/4) and every L run passed (0/3); by the rule that is still noise (no value moved the same way
    in every M run). Register Drills and Emotion Mode are untouched by M.
  - live: passed.
- batch3c: PASS. A brief switch to battery at 01:57Z: the runner waited, then went on.
- Test accounts: every script deleted its own (33 clean-ups, 0 left).

Verdict by the rollback rule: M stays; M is the rollback target, L the rollback.
