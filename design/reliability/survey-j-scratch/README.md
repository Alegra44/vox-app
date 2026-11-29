# Survey J scratch trial: files that were never committed

Copied 2026-11-29 from the `scratch/stale` worktree (`../voxcoach-scratch-j`, commit 8cd6ab9) before it was removed.
The scratch commit's code is in `../survey-j-scratch.patch`; the write-up is `../SURVEY_J.md`.

- `stale-a.json` … `stale-e.json`, `stale-scratch.log`, `stale-scratch-2.log`: the stale-copy trial runs.
- `lostanswer-scratch.log`: the lost-answer trial run.
- `checks/`: the checks run on the scratch build. `erasecheck`, `levelup`, `outbox`, `progresssave`, `roundtrip`
  and `streak` (with `streak.json`) were only here; `warmup-tracking-rerun1/2` are its reruns. `outoforder.log` and
  `warmup-tracking.log` are identical to `scripts/survey-j/out/scratch/checks/`.
- `stale-untracked.js`: the worktree's uncommitted `stale.js`, an earlier version of `scripts/survey-j/stale.js`
  (superseded there), kept so nothing is lost.
