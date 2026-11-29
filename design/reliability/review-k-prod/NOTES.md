# Release K on production (2026-11-29/30)

The api Edge Function from fix/k deployed to ccharikhpeqtzpobarxi (**version 12**); apicheckK.js on production: a good
sign-in 200, exp in the past 401, an ended session 401 (6/6); the live app J with K's api: bootcheck 9/9, 5 sign-ups 5/5.
fix/k merged --no-ff (master 16759c4). The user's Vercel deploy: **dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62**; the alias
deploy-alegra1122.vercel.app serves it (vercel inspect; byte-identical to master's deploy/index.html).
Runner: scripts/release-k/prodK.sh, on AC power, under the run lock. J's deployment for the same-run comparison:
https://deploy-dbil9qftj-alegra1122.vercel.app/ (dpl_4gvARESCEVUC1QYcLcWqAkTvHSyv).

| Check | K |
|---|---|
| prod.sh core (25 suites, incl. bootcheck, house, home-shots, youstates) | 21 pass first time; batch1, stopcheck, scores4b, live failed, see below |
| 30 sign-ups through the page, 60 s apart | PASS 0/30 failing |
| signUp via common.js ×10 | PASS 10/10 |
| onboard (J's deployment against K's) | PASS |
| kcheck on production: the first GET /me 503 or dropped, after sign-in and after sign-up | PASS 22/22 (signed in all along, "Create a free account" never shown, notice at ~1.2-1.5 s, the account loaded by the page's retry at 3.7-5.0 s) |
| progresssave / roundtrip / outoforder | PASS / PASS / PASS |

## The four core failures, rerun alternately on K and J in the same run

| suite | K | J |
|---|---|---|
| batch1 (feature result with the sidecar live: timing 5 % vs 4 %; failed alike on 11-16 and 11-22) | ✗ ✓ | ✓ |
| live (7.1 s pitch ct 45 → 42; failed alike in 5 earlier production runs) | ✗ ✓ | ✓ |
| scores4b (Rhythm's averages; Register Drills chest notes, which flip between ~59 and ~70 on either side) | ✗ ✗ ✗ ✓ | ✓ ✗ ✓ |
| stopcheck (a tool left at 800 ms: a vocal-load session's save counted after leaving, "NOT EXPLAINED") | ✗ ✗ ✗ ✓ | ✓ ✓ ✓ |

Order of the runs: K (core) 12:18, K 17:29, J 18:33, K 19:37, J 20:19, K 21:01, J 21:42 (UTC).
No rollback called: every suite passed on K on a rerun, and scores4b failed on J too. **stopcheck is the one to
watch:** 3 of 4 runs failed on K and 0 of 3 on J. Each failure is the same shape: a vocal-load session's save that
finished 6-8 s after its end (a slow answer and a retry) was counted after the tool was left at 800 ms, on different
tools each time (Register Drills, Stay in Key; Harmony Castle; Harmony Memory, Sing With the Choir, Karaoke Coach). K
has no code on that path (the vocal-load outbox, vlEnd, and the PUT are unchanged; the api is the same for both pages),
and K's last run passed. Not settled here.

Test accounts: 0 voxcoach-%@example.com left.
