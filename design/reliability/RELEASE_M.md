# Release M (app only)

The user's step, verbatim (2026-12-03), committed before any code:

> 2. RELEASE M, app only. Branch fix/m from master after 1. design/reliability/RELEASE_M.md with this step verbatim, committed before any code. Silent, AC power, run lock, time limits.
>
> Part 1, one start per tap: Stay in Key, Emotional Singing, Karaoke, Entrance & Cutoff, Harmony Memory, Bosses, Chaos, Ladder. From the first tap the button is in its Stop state; a tap while the tool is still starting cancels that start cleanly: nothing left running or connected, nothing scored or counted, the button back to Start. Same pattern as L's Your Choir (a starting flag, checked after every await). Breath and Live Feedback already start once: leave them, but include them in the checks.
> - Probes first, on master, for what you found by reading: Stay in Key's counters resetting (and Emotional's, Karaoke's); Harmony Memory and the challenges sampling each note twice (does a score change?); Entrance & Cutoff's ticker staying connected (count them after 3 double starts). Each must fail on master and pass on the branch.
> - All ten tools with the start slowed 1.5 s: a double tap never starts twice; a tap then a stop mid-start leaves nothing running; a normal start unchanged. Scores equal to master on each tool (scores; scores4b by the A/B rule; the choir gate).
>
> Part 2: merge fix/yc-msg in (the damaged-take message).
>
> Part 3, the switch-day reads: vlFetchDayOnce reads the second day only after the first answers. Run the two reads in parallel (same result, half the wait). Release C's switch checks and L's vlcheck (a, b, c, c2) must still pass.
>
> Full local run as for L (slow proxy on), against master's numbers. Secret check, push fix/m. REPORT with a deploy plan. Don't merge or deploy.

Context: release L's second-tap audit (design/reliability/STEP5_AUDIT.md, scripts/stopcheck/secondtap.js).
Decision on scores4b/live (same message): advisory on production, the paired A/B in prod.sh (HANDOFF, the rollback rule).
