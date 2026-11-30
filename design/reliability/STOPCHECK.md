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
