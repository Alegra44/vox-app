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
