# STOPCHECK: is K worse than J on stopcheck?

Release K's production checks (design/reliability/review-k-prod/NOTES.md): stopcheck failed on K 3 of 4 runs and on J
0 of 3, each time a vocal-load session's save that finished 6-8 s late counted after a tool was left at 800 ms.

## The step (the user's message, verbatim)

> K and Survey I2: thanks, both well done. I2 is closed: no next step for the octave rule.
>
> 1. STOPCHECK FIRST, silent. Branch fix/stopcheck from master. Save this step as design/reliability/STOPCHECK.md and commit it first. AC power, the run lock and time limits on.
> - Settle it: stopcheck 10 times on K's deployment and 10 times on J's, alternating, in one session.
> - If K is clearly worse: find why. Bisect K's page changes (the account-pending state, its timers, its online listener, the notice), build J's page plus each piece in turn, and run stopcheck on each. Show which line, explain the mechanism (how it delays a vocal-load save finishing after a tool is left), fix it on the branch, and rerun 10 and 10. Don't deploy.
> - If they come out the same: say so with the numbers, and add the case to HANDOFF's known flakes with what fails.
> - Secret check, push fix/stopcheck. REPORT, then stop.
>
> 2. HOUSEKEEPING, after 1:
> - Copy SURVEY_I.md, SURVEY_I2.md, RELEASE_G.md and their measurements into master's design/accuracy/ (whatever isn't there yet). Then delete survey/octave, survey/octave2, accuracy/g, scratch/octave2 and the worktree ../voxcoach-scratch-i2. Keep survey/guard (parked).
> - Secret check, push master.

## Result: the same (2026-11-30/12-01)

stopcheck.js against the production backend, under the run lock, on AC power, each run under a 21 min limit (18 min
each). Runner: `scripts/stopcheck/ab.sh`; logs: `scripts/stopcheck/logs/`.

| Set | K | J |
|---|---|---|
| Production, K's alias vs J's deployment URL, alternating (`ab-2026-11-30T06-47-09`) | 2 of 10 fail (#3, #7) | 0 of 10 |
| The same origin: each build served from localhost (`--base 16759c4` vs `--base 16759c4^1`, J's page byte-identical to its deployment), alternating, with the request log (`local-2026-11-30T12-51-11`) | 0 of 10 | 1 of 10 (#7) |
| Release K's production run (review/k-prod), for reference | 3 of 4 | 0 of 3 |

Today's production set alone isn't a difference (one-sided Fisher p = 0.24). From the same origin J failed and K didn't.
Over every run, K 5 of 24 and J 1 of 23 (p = 0.10). No bisect: K is not clearly worse, and the failure has the same
shape on J's page.

**What fails.** Every failure is one case's "vocal load settled" check, NOT EXPLAINED: a session started by the
*previous* case's "back: starts again" step (stopped 3.5 s later with stopAllActiveSessions) finishes inside this case's
window, 5.6-10.8 s after its end. vlEnd deferred it because its vlStart hadn't finished its server round trips yet
(vlDrain, then vlFetchDay's GET /me/vocal-load?day=…, read up to three times). The check only accepts a finish from a session
started in its own case, so the late one counts against whichever tool comes next. That's why a different tool fails
each time (Register Drills, Stay in Key, Harmony Castle, Harmony Memory, Sing With the Choir, Karaoke Coach, Register
Canyon).

**Why it's late: the server.** The request log (new in stopcheck.js: every backend request on the page's clock, printed
around a failed case, and a count by kind at the end) shows J's local failure: a GET /me/vocal-load?day answered in
**5,090 ms** (median 643 ms) during the previous case's restart, so that session's deferred finish landed 5.9 s after
its end, in the next window. Across the 20 local runs, the slowest of the ~260 vocal-load reads per run ranged from 1.9 s to 5.1 s.
K and J send the same requests: 1 GET /me, 1 GET /me/progress, ~260 vocal-load reads, ~115 progress PATCHes, ~99
vocal-load PUTs, all 200. With the account loaded, K's added code does nothing: no timer, no request, the notice hidden.

**Known flake** (HANDOFF): stopcheck "vocal load … NOT EXPLAINED" on a random tool, when one vocal-load read takes over
~4 s. A test-side fix, not made here: wait in the "starts again" step until vlRun's session has finished
(`vlDaySeq` moves) before the next case, or let a case accept a finish from a session the previous case started.

## Step 2: fix the test (the user's message, verbatim)

> STOPCHECK: agreed, it's the test, not K. Housekeeping: thanks. Overnight, silent, no deploy. AC power, caffeinate, the run lock and time limits on. Delete test accounts after each production run.
>
> 1. FIX THE TEST (fix/stopcheck). Add this step to STOPCHECK.md and commit it first.
> - Reproduce it on purpose: a local proxy option that holds one GET /me/vocal-load?day for 6 s during a case's "starts again" step. Show the current stopcheck fails on it.
> - Fix: in the "starts again" step, after stopAllActiveSessions, wait until that session has finished (vlDaySeq moves) before the next case starts, with a 20 s cap. Hitting the cap is a failure that names the step. The check itself stays strict: a case still accepts a finish only from its own session.
> - Show the fixed stopcheck passes the 6 s reproduction, then 10 runs on the local stack with the slow proxy on, then 3 on production K, paced. If K still fails on production with the fixed test, stop and report.
> - Secret check. Merge fix/stopcheck into master (--no-ff; tests and docs only, nothing to deploy), push. Record the branch tip in HANDOFF, delete the branch.
>
> 2. A TIME LIMIT ON THE VOCAL-LOAD START (branch fix/vl-read-limit from master after 1). Spec first: design/reliability/VL_READ_LIMIT.md, committed before any code.
> The problem: vlStart waits for vlDrain and vlFetchDay before the session exists. Until then frames sit in r.buffer, in memory only, and apiFetch has no time limit. If the read hangs, nothing reaches the outbox; if the tab closes meanwhile, that singing is lost.
> - If the session isn't ready 10 s after vlStart, build it from what the device has, once (a flag so a late answer can't build it a second time):
>   - prior: vlDay.load when it's the same day (as the error path does today);
>   - baseline: the sessions from the last successful day read for this user (cache them where vlFetchDay's answer arrives: loadVocalLoadToday and vlStart), plus progress's saved range, so the load is computed the same way as with the server's answer. No cache: the error path as it is now.
> - A late answer that arrives while the session is still running only updates r.prior (what's shown), never the baseline.
> - Don't change loadVocalLoadToday's own behaviour, the outbox or the server.
> - Checks, local, slow proxy on:
>   a) the read held forever: the session is ready by 10 s, its checkpoints reach the outbox, and a tab closed at 12 s still delivers the session after reload;
>   b) the same recorded singing with a normal read and with the 10 s fallback from the cache gives the same session load;
>   c) a read answering at 12 s: one session, not two; the shown total updates;
>   d) unchanged against master: stopcheck (fixed), batch3c, the vocal-load checks, warm-up entries, bootcheck, scores4b, live.
> - Secret check, push fix/vl-read-limit. Don't merge, don't deploy: it ships with the next app release (the speaker guard).

## Step 2, part 1: result (2026-12-01): the test is fixed; it now finds an app bug, so not merged

**Reproduced on purpose.** `scripts/localBackend.js` `hold(re, ms)`: the slow proxy holds the next matching request
`ms` longer (Infinity: never). `stopcheck.js --hold-read 6000 --hold-case 2` arms it in case 2's "starts again" step.
`scripts/stopcheck/fixcheck.sh repro` runs Sing With the Choir then Stay in Key. Case 2 is Sing With the Choir at
2600 ms; its restart opens a vocal-load session at once. The next case is Stay in Key at 800 ms, as in K's production
failure. Register Drills and a single tool didn't work for this: Register Drills' restart is stopped before it opens a
session, and a 2600 ms case leaves after the late finish.
- The stopcheck as it was (9a9a778): **fails**. Stay in Key at 800 ms: "#4 10769 ms after its end … NOT EXPLAINED"
  (`logs/repro-old-…`).
- Fixed (2bc7df2, 3f75c87): **passes**. The step waited 4.2 s more for the held session (`logs/repro-fixed-…`,
  `repro-fixed2-…`).
- A read held forever fails at the cap, naming the step: "Sing With the Choir at 2600 ms, "starts again": the session
  it opened (#4) didn't finish within 20 s" (`logs/cap-…`).

**The fix.** Every "starts again" step (and Eve/Five's and the Rift's restarts) marks the trace before Start. After
stopAllActiveSessions it waits until every session opened since the mark has finished (vlFinish: vlDaySeq moves) and
none is running. The cap is 20 s from stopAllActiveSessions; past it, the case fails and names the step. A case still
accepts a finish only from its own session.

**What the fixed test found: an app bug in Your Choir.** In every run, local 10/10 (slow proxy on,
`logs/local10-2026-11-30T21-02-36`) and production K 3/3, 10 min apart (`logs/prod3-2026-12-01T00-03-21`, 0 test
accounts left after each), the only failures were Your Choir take's two "starts again" steps. The session it opened was
still running 20 s after stopAllActiveSessions. Nothing else failed, and there was no "NOT EXPLAINED" in any of the 13
runs.
- `scripts/stopcheck/ycprobe.js` (`logs/ycprobe-…`): Start, then stopAllActiveSessions 35-60 ms later, sampled every
  0.5 s for 20 s. The take stays "cancelled" but its recorder runs, the choir plays (40 oscillators), and the mic feeds
  the vocal load (~60 calls/s) for the whole take. Only at its end is it discarded as cancelled.
- The mechanism: `ycStop()` (deploy/index.html:18894) sets `rec.cancelled` and stops `rec.recorder` only if it already
  exists. A stop between `yourChoir.recording = rec` (18809) and recordShortClip's `onstart` (the awaits of
  ycDecode, initAudio and MediaRecorder start) sets only the flag. `ycRecord` never checks it again: the recorder
  starts, `onStart` plays the choir (`playChoir`), and the singing session's condition (18812: the recording is this
  one and its recorder active) stays true for the whole take.
- The old stopcheck didn't see it. Its "starts again" step waited at most 15 s for the take, with the timeout
  swallowed, and the next tool's start covered the rest. On the first fixed run, with the cap counted from the end of
  the step's waits, the take ran out inside the wait, its choir oscillators stayed listed, and Studio Mode and
  Performance Director failed on "flags on choirOsc" (`logs/local10-2026-11-30T19-43-21`, stopped after 3 runs).
  Counting the cap from stopAllActiveSessions puts the failure on Your Choir's own step.
- Who it affects: someone who taps Record and leaves or stops within the take's first moments (before the recorder
  starts: longer on a slow device, or with other parts' takes to decode). The choir plays on wherever they went, the
  mic stays open, and the vocal load counts singing after the stop.
- A likely fix (an app change, not made here): in ycRecord's onStart callback, `if(rec.cancelled){ recorder.stop();
  return; }` before playChoir. That stops the recorder at once, so recordShortClip resolves and ycRecord ends as
  cancelled.

Not merged (it would leave stopcheck failing on master); step 2 (VL_READ_LIMIT) not started.
