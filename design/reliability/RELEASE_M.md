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

Added 2026-12-04 (the user's message, verbatim), committed before its code:

> Decision: yes, fix/m-bl goes into M. [...] 1. Merge fix/m-bl into fix/m (--no-ff).
>
> 2. PART 4, BREATH ENDS WHEN YOU LEAVE. Spec line in RELEASE_M.md first. stopAllActiveSessions never clears breathActive, so a hold keeps breathLoop reading the mic (and driving the voice ambient) on the next screen; with fewer than 20 voiced frames it never auto-stops, and a hold that does auto-stop later records a result from another screen. On leaving: end the hold the way the other tools end on a leave (breathActive false, its frame cancelled, the ambient cleared, the button back to Start), and keep nothing: no result, no XP, no completion. A stop with the button records as today.
> - Probe: start a hold, sing 1 s, leave: within a frame no breathLoop, no ambient, the vocal-load session ended, nothing recorded. Start and leave at once without singing: the same. A normal hold and stop records as before. Fails on master, passes on the branch.
> - Delete secondtap.js (mprobe.js replaces it); note it in RELEASE_M.md.
>
> 3. Targeted rerun on fix/m, local, slow proxy on: mprobe (all ten tools plus the Breath leave cases), ycprobe --cases, stopcheck ×3, bootcheck, batch2, batch3a, livevq, live (by the A/B rule), house. Against master's numbers. Stop the local stack after.
>
> 4. Secret check, push fix/m, delete fix/m-bl. Say READY and wait for my deploy. Use the deploy plan you wrote, with mprobe's Breath leave cases added to the production checks.

Context: release L's second-tap audit (design/reliability/STEP5_AUDIT.md, scripts/stopcheck/secondtap.js).
Decision on scores4b/live (same message): advisory on production, the paired A/B in prod.sh (HANDOFF, the rollback rule).

## Results (local stack, slow proxy on; full run scripts/release-m/logs/full-2026-12-03T08-55-19/)

A first full run lost the network at 08:13Z (supabase-js from the CDN didn't load, every step failed in seconds:
logs/full-netdrop-*); mcheck.sh now waits for the CDNs before each step, and settle.js refuses a verdict on empty logs.

- **Part 1 probes (mprobe.js):** master 41 passed / 54 failed; branch 93 / 2 (the 2: Breath and Live Feedback, left as asked).
  - Stay in Key, Emotional Singing, Karaoke on master: two starts, ~197 frames with a second loop call in 4 s, the run
    restarts (counter reset). Branch: none.
  - Harmony Memory on master: each note sampled twice (~360 frames a note vs 182); score unchanged with the steady
    stimulus (38 vs 38; median of duplicated readings). Branch: once.
  - Bosses, Chaos, Ladder on master: two starts, but NOT sampled twice (the second start ends the first: L's audit
    reading was wrong there); scores unchanged. Branch: one start.
  - Entrance & Cutoff on master: 3 tickers left connected after 3 double starts, up to 4 at once. Branch: 0, 0.
  - All ten, start held 1.5 s, on the branch: the eight never start twice, a second tap or a leave mid-start leaves
    nothing running, sounding or connected, nothing scored, the button at Start; Stop from the first tap; a normal
    start unchanged (one start, one loop, the stop tap stops it).
  - **Breath and Live Feedback start twice on a held double tap** (two loop chains), on master and the branch: L's
    audit missed it. Fixed the same way on **fix/m-bl** (not in fix/m; the user's decision): mprobe 99/0 there.
- **Part 2:** ycprobe --cases PASS (the damaged-take message, four languages).
- **Part 3 (switchwait.js):** both reads held 2 s: master 5.9 s, branch 3.1 s; the same result; the other key failing:
  no throw, today's share; today's failing: the read fails, on both. L's vlcheck a, b, c, c2 17/0; release C's day.js 111/0.
- **stopcheck** 10/10 (and 2/2 on master). **house** 1051/0. **bootcheck** both sides pass.
- **Pairs** (master | branch): batch1, batch2, batch3a, verify, persist, outbox, hearme, warmup-entries: pass | pass;
  batch3b fail | fail (the same single value, 82 vs 88, both sides); batch3c fail | pass (master's poll-timing flake);
  pilot fail | fail (the local keepalive save, known).
- **scores** (4a tools): 3 values moved, Scale Run's sharp takes swapping 61/63/64/67 on both sides: noise. **scores6**:
  1 moved, Performance Director note 1 timing (lead) 90 → 83; Release M doesn't touch Performance Director (on the known
  master-flake list). Stay in Key, Karaoke, Emotional Singing: no value moved.
- **scores4b and live** failed → the A/B rule ran by itself (branch vs master ×3, master vs master ×3): **NOISE**,
  0 real, 14 moved in some branch run; master against itself failed all 6 of its runs.
- **Choir gate** 18/21; rerun of the 3 moved: live pass (0 moved); live5 moved again (Chaos "cents from target"), its
  master A/A shows the same values {35, 47, 58, 69} → noise; p7 moved different values in both directions each time
  (noisy in A/A since L). Gate holds.

## Part 4 and the targeted rerun (2026-12-04; scripts/release-m/logs/part4/, rerun-2026-12-04T11-51-23/)
- fix/m-bl merged (--no-ff): Breath and Live Feedback one start per tap, as the eight.
- Part 4: stopAllActiveSessions calls breathLeave(): breathActive false, its frame cancelled, the ambient dropped at once
  (dropVoiceAmbient: nothing ticks the fade after the loop ends), the button at Start; nothing kept. A stop with the
  button is unchanged (finishBreathHold).
- mprobe breathleave (a real leave, enterPanel): master fails 4 of 5 (after the leave the hold runs on with the ambient
  lit and the vocal-load session open; sung, it auto-stopped on the next screen and recorded a completion, 5 XP;
  silent, it never stopped), the branch passes 5/5; the normal hold records on both.
- secondtap.js deleted: mprobe.js replaces it (its tap sequence no longer fit the cancel semantics).
- Rerun (local, slow proxy on, against master): mprobe all-cases branch 104/0 (master 62 fail); ycprobe --cases 8/8;
  stopcheck 3/3; bootcheck, batch3a, livevq pass on both; batch2 master 150/0, branch 149/1 then 150/0 twice (the one
  fail: Scale Run's last dot in the branch's own off/on pair, 24% vs 12%; Scale Run untouched, this check has flaked the
  same way before); live failed, the A/B ran by itself: NOISE (0 real, 3 moved; master against itself failed 1 of 3);
  house 1050/1 (one net::ERR_FAILED resource load on Ear → Voice → Ear) then 1051/0.

## Deploy plan (on "deploy"; app only, api stays v12)
1. Merge fix/m into master --no-ff (fix/m-bl is in it), secret check, push master, say "pushed",
   wait for the user's Vercel line.
2. On production: cv-live (live HTML identical); ycprobe --cases; mprobe.js all-cases (the probes, the ten tools and
   Breath's leave cases; holds are in the page) with DV_URL; stopcheck ×3, 10 min apart; prod.sh core with PREV_SITE=https://deploy-gimichugy-alegra1122.vercel.app/
   (L, the rollback target) and SCORES_BASE = master before the merge: scores4b/live advisory, the A/B runs by itself
   on a failure; batch3c. Test accounts deleted after each.
3. Rollback rule as in HANDOFF; rollback target L (dpl_FgrbWzCA54s6zv21jxhp9aShJXFW) until M passes.
4. All good: review/m-prod with the runner and logs, HANDOFF (M live, the rollback target), delete fix/m.
