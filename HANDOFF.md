# VoxCoach handoff (Windows → Mac, 2026-10-02)

State of the project when it moved machines. The detailed history of every feature is in `CHOIR_WORLD_ROADMAP.md`,
and the commit messages carry deploy IDs and check results. This file covers what's in flight, what's waiting
on a decision, and how to set the machine up again. It contains no secrets.

## Branches on GitHub (2026-12-02)

| Branch | What it is |
|---|---|
| `master` | Everything, through release L, a stopped Your Choir take stops and the vocal-load start's 10 s limit (merge 80bd851), live as dpl_FgrbWzCA54s6zv21jxhp9aShJXFW with the api Edge Function version 12 |
| `review/l-prod` | Release L's production checks (design/reliability/review-l-prod/NOTES.md), prodL.sh and its logs; not on master |
| `review/k-prod` | Release K's production checks (design/reliability/review-k-prod/NOTES.md), prodK.sh, kcheck on DV_URL; not on master |
| `survey/octave` | Survey I, octave slips in noisy rooms (design/accuracy/SURVEY_I.md, scripts/survey-i/): kept as its record |
| `accuracy/g` | Release G, the octave hold in Pitch Dragon and the Rift: failed its gate, not shipping (design/accuracy/RELEASE_G.md); kept as a record, never to merge |
| `survey/guard` | The speaker-guard survey (design/accuracy/GUARD.md), parked before part c (a real voice from a phone) |
| `review/phase10-prod` | Orphan, no code: phase 10's production checks (all pass after reruns), README |
| `exp/single-stream` | The mic-diagnostics stream-settings experiment, never merged; kept |

Every other branch was deleted on 2026-11-14 after phase 10's production checks passed (PHASE10.md "Deploy" §4): the
15 merged ones of PHASE10_SURVEY.md h, redesign/phase10, review/phase10, review/phase9-prod and review/phase1-prod …
review/phase4b-prod. Their commits are in master (all 16 code branches checked as ancestors before deleting).
On 2026-11-16, after release B's production checks: scoring/b (merged), scoring/survey (its SCORING_SURVEY.md,
survey-tables.txt and scratch-fix.patch copied to master's design/scoring/; survey.js and latency.js came with B),
review/scoringB and review/scoringA-prod. On 2026-11-17, after release C's production checks: day/local (merged) and
review/scoringB-prod. On 2026-11-18, after release D's production checks: accuracy/d (merged), review/accuracyD,
survey/d (its SURVEY_D.md and scripts/survey-d/out/ copied to master) and review/dayC-prod. On 2026-11-22, after
release E's production checks: accuracy/e (merged) and review/accuracyD-prod. On 2026-11-23, after release F's
production checks: warmup/f (merged), review/warmupF, survey/warmup (its WARMUP.md, measurements and shots copied to
master's design/warmup/, c46ca45) and review/accuracyE-prod. On 2026-11-25, after release H2's production checks:
save/h, save/h2 (merged) and review/saveH-prod. On 2026-11-28, after release J's production checks: save/j (merged),
survey/stale (its SURVEY_J.md, survey-j-scratch.patch and scratch check logs copied to master's design/reliability/ and
scripts/survey-j/out/scratch/), review/saveH2-prod (batch3c's seed fix is on master, 0b851c6) and review/warmupF-prod. On 2026-11-30, after release K's production
checks: fix/k (69eacd5, merged), fix/me404 (e72f83e, merged), review/me404-prod (834f9ab: the ME404 fix's production
results, prodME.sh, funclogs.sh) and review/saveJ-prod (66631b7: release J's production results; its test-only changes
are on master, 9c353e7); the last two were never merged, their tips are recorded here. Local only: `scratch/survey-d` (Survey D's trial fixes, never pushed) and `scratch/scoring-fix` (the survey's scratch build, never pushed;
its worktree removed).

**The House Lights redesign is complete (phases 1–10, HOUSE_LIGHTS.md v3.0).**

**Production since 2026-12-29: https://voxcoach.pages.dev/** (Cloudflare Pages, project `voxcoach`, free plan; deployment bbcb0f4b =
master 7c89f90, releases N+O; the api still **version 12**; the address is in `PROD_URL`). **Deploy line, run by the user:**
`! bash scripts/cloudflare/deploy.sh go` (master's `deploy/`; without `go` it only lists the files). **Rollback:** bbcb0f4b is the first
deployment and the target from now on: `! REF=7c89f90 bash scripts/cloudflare/deploy.sh go`, or Rollback in the Pages dashboard. Details:
"Moving the front end to Cloudflare Pages". The Vercel lines below are history: Vercel has answered 402 since 2026-12-28.

Before that: https://deploy-alegra1122.vercel.app (Vercel project `deploy`, scope `alegra1122`). Live since 2026-12-19:
releases N+O, **dpl_C6WmUXHwet7G5343kQ6bbqJDNrtX** (master's merge e0608ee; deploy-1x0630r7f-alegra1122.vercel.app; Vercel
also added the alias deploy-nine-rouge-32.vercel.app, same page), app only, the api still **version 12**, **the app's
rollback target from now on** (design/content/RELEASE_N.md, RELEASE_O.md: genres in 4 languages, Velvet Hour, chord
labels with flats; Runs mode in Scale Run, capped at 6 notes a second; Flow mode in Rhythm). Choir gate before the merge:
21/21 scripts 3/3 on both sides, the 2 moved numbers Chaos Mode's random plan (OK'd by the user). Production checks
(review/o-prod, scripts/release-o/logs/prodO-2026-12-19T10-17-49): ycprobe, mprobe, stopcheck 3/3, core all 25 pass
(scores4b and live included), batch3c; runs.js 45/0 and flow.js 46/0 on the live page with the local backend. Production
data counts unchanged after the checks (table below). Rollback: the app to M (dpl_5dG1JbPdQL6G9GjenbZcWUmpCL1C).
Follow-up (test only): seed Chaos Mode's plan in the choir gate so p5/live5 can't move by chance. Before N+O, from 2026-12-04:
release M, **dpl_5dG1JbPdQL6G9GjenbZcWUmpCL1C** (master's merge c7a19e6; deploy-pd5wb86lf-alegra1122.vercel.app), app only,
the api still **version 12**, **the app's rollback target from now on** (design/reliability/RELEASE_M.md: one start per
tap for the ten tools, the damaged-take message, the switch-day reads in parallel, Breath ends when you leave). Production
checks (review/m-prod, NOTES.md): cv-live identical, ycprobe 8/8, mprobe 104/0, stopcheck 3/3, core all pass but batch1
(Performance Director's note 1 timing, the known flake) and scores4b (advisory; the automatic A/B against L: NOISE),
batch3c. Rollback: the app to L (dpl_FgrbWzCA54s6zv21jxhp9aShJXFW). Before M, from 2026-12-02:
release L, **dpl_FgrbWzCA54s6zv21jxhp9aShJXFW** (master's merge 80bd851; deploy-gimichugy-alegra1122.vercel.app), app only,
the api still **version 12**, **the app's rollback target from now on** (scores4b/live settled as noise, 2026-12-03:
release L, below). Rollback: the app to K (dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62). Before L, from 2026-11-29:
release K, **dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62** (master's merge 16759c4; deploy-mqco91pvj-alegra1122.vercel.app), **the
app's rollback target from now on**, with the api Edge Function **version 12** (K's statuses; no migration). Rollback:
the app to J (dpl_4gvARESCEVUC1QYcLcWqAkTvHSyv) and the api from master before K's merge (05a4500); an older app treats
every error from /me alike. Before K, from 2026-11-28:
release J, a version on the progress row, **dpl_4gvARESCEVUC1QYcLcWqAkTvHSyv** (master's merge 38cecd9), with migration
0012 (`version`, `last_save_id`, `recent_save_ids`, the trigger) and the api Edge Function's `if_version` / 409 (function
version 10), **the rollback target from now on**. Production checks pass after reruns (review/saveJ-prod, NOTES.md). A
rollback of the app leaves 0012 and the function: a save without `if_version` works as before J. Before it, release H2,
saves answered out of order, dpl_A5EJRUAnPUdykqW7nckBa8957xx3 (merge fee7bcf; app-only; deploy-d6ivu1hun-alegra1122.vercel.app),
live from 2026-11-24. On Wednesday 2026-11-26 production was promoted back to F (dpl_Ca1xNVr4JqZpFLi5xTqyYcUmZK5h) by accident: the user ran Monday's rollback line again. It was not a problem with H2. During J's deploy the rollback target was H2, dpl_A5EJRUAnPUdykqW7nckBa8957xx3, which passed its production checks (review/saveH2-prod, deleted 2026-11-28). J's deploy (design/reliability/RELEASE_J.md, "Review and deploy") replaced F directly. Before it, release F, the warm-up, dpl_Ca1xNVr4JqZpFLi5xTqyYcUmZK5h (merge dc3abb2), with migration 0011 (`last_warmup_day`, `warmup_streak`) and the api Edge Function with them on the allow-list
(a rollback of the app leaves both: the old app doesn't send the fields). Before it, release E, the vibrato blend,
dpl_12MtZ8zxUpCcdzRBUjBDsQw7osHB (2026-11-22); before that release D, Survey D's fixes,
dpl_HNBqZiW6idUPUjFccqbhvLnX8hsm (2026-11-18); before that release C, the local day,
dpl_9zyqvjdkw6dus1h6mnDm2qru7S9Z (2026-11-17); before that release B, dpl_7n6H9JiTjJzz71wWpw948MUMD4a5. Migration 0010 and the api Edge Function with it are live. Before C, release B's
migration 0009 (`expression_scores`) and the api function with it went live on 2026-11-16; release A,
dpl_m7QV3oh9ZRHG6MNiqBcQxfQq6WEb, came before that. Migration 0009 (`expression_scores`) and the api Edge Function with it on
the allow-list are live with B; a rollback of the app leaves both.
`deploy/index.html` is the only client (the old `voxcoach-prototype.html` mirror was deleted on 2026-10-02).

## Working rules

- **Regression checks compare current master against the new branch on this Mac, in the same run.** The Windows
  numbers (vibfix 104/108, noisegate 146/160, prod 68/71) are reference only. See the roadmap's testing notes.
- Build one item at a time, verify it on production, report back, and wait for a go-ahead before starting the next.
  "Scope" means report only, with no app changes.
- **Write every approved spec into the repo (`CHOIR_WORLD_ROADMAP.md` and this file) before building it** (user,
  2026-10-05: the spec for (a) lived only in chat and was lost).
- Production deploys need the user's explicit approval, every time. The front end goes to Cloudflare Pages: **the user runs**
  `! bash scripts/cloudflare/deploy.sh go` (Wrangler 4.175.0, no `cf` CLI); it uploads only the files git tracks in `deploy/` at master.
  Never upload the folder itself (untracked `.env.local`, `.vercel/`). Then `bash scripts/cloudflare/prodcheck.sh`, on mains power.
- Verification means real measurements (AudioParam values, per-frame pitch through the app's own code), never claims.
- Every verify script that creates accounts wraps each address in `track()` from `scripts/choir-verify/testAccounts.js`.
  The script then deletes those accounts on exit. Report the `[cleanup]` line.
- Never run two verify scripts at once (the Supabase CLI temp login collides). Save full logs, not just the tail.
- The fake mic drops out under memory pressure. Check free RAM before long prod runs.
- About 35 headless sessions in about 10 minutes triggers Vercel's automatic IP challenge (403). Pace prod runs
  (`REG_PACE_MS`, `VF_PACE_MS`).
- **The rollback rule** (production checks after a deploy): a failure that repeats on a rerun and isn't a network
  error or a Supabase 503 means stop and tell the user. Before calling it, run the failing check against the previous
  deployment (the rollback target) in the same session. If it's a rollback, the user promotes the previous deployment
  and Claude reverts the merge on master. **scores4b and live are advisory on production** (user, 2026-12-03, replacing the 2026-12-02 rule): one run each, no
  rerun; any failure of either starts the paired A/B by itself, never a rollback by itself. prod.sh does it after its
  other suites: the failed check(s) on the new deployment and on the previous one (`PREV_SITE`, the rollback target's
  URL; prod.sh stops with "AB NEEDED", exit 4, without it), alternating, 3 each, same `SCORES_BASE`; then
  `scripts/design-verify/settle.js` applies the rule: a value that moved the same way in every new run (the failing run
  included) and sits outside every previous run is real → "AB VERDICT REAL" in progress.txt, exit 3: stop and report;
  anything else is noise ("AB VERDICT NOISE"). No per-value tolerances, no comparing against the previous deployment
  instead of the local base build (option 2, declined). Release L's manual settle: scripts/release-l/settle.sh on review/l-prod.

## Order of work (set by the user, 2026-10-02)

1. Pre-session warm-up, phases 1–2 (`warmup`, below). Now.
2. The four tester-review fixes (a)–(d): (b) listening window and (c) shared note picker are live (2026-10-05,
   dpl_9iW4QDUnWwCQuxNz5bYoZQLotw8X); (a) playback volume is live (2026-10-06, dpl_5GhGgvgLAQCFZQXnmwdmAn8UcyKh, results
   in the roadmap); (d) level-up explanation is next: report its migration and API change before applying. Specs below.
3. House Lights redesign phase 1 (`design/house-lights/HOUSE_LIGHTS.md`): **live 2026-10-11** (with the 1.1 fixes).
   Phase 2 (Lighting): **live 2026-10-13** (with the 2.8 fixes). Phase 3 (Home and the Coach tab): **live 2026-10-13**
   (with the 3.1 fixes). **Phase 4a (14 Coach tools onto the take stage and result, spec
   verbatim `design/house-lights/PHASE4A.md`, with fix rounds 4a.1–4a.3): live 2026-10-22**, merge 296d530,
   dpl_FCwcfBpeCmDP6mZ9AyK3A8cftDdg (rollback target was dpl_6FBgCU661see6RBdPhXoMniCp42s, not used). Production checks
   2026-10-23 (logs/prod-2026-10-23T07-03-38): every suite passed; scores.js (6f1fcf9 local vs production) within ±2; contrast
   light after the transition fix: 0 below 3:1, the 32 known choir / part-rehearsal rows. Approved by the user. Screenshots:
   `review/phase4a-prod`. The first production run (2026-10-22) lost the internet 15 min in: prod.sh now checks the site and
   Supabase before each suite (5 tries, then stops) and limits each suite to 3× its usual minutes (30 max); contrast.js waits
   for running transitions (1 s max) before measuring. Copy table `design/house-lights/PHASE4A_COPY.md`.
   **Phase 4b (the 10 tools with their own displays): survey** `design/house-lights/PHASE4B_SURVEY.md` on
   `redesign/phase4b`, shots on `review/phase4b-before`. **Spec verbatim `design/house-lights/PHASE4B.md` (2026-10-26):
   built on `redesign/phase4b` (2.1–2.12, follow-up 4278e4f), checked, pushed 2026-10-29 with the screenshots on
   `review/phase4b`**; no merge or deploy before the user reviews them; rollback target dpl_FCwcfBpeCmDP6mZ9AyK3A8cftDdg;
   AC power only, one verify script at a time. Checks (logs `scripts/design-verify/logs/checks4b-2026-10-26T15-01-32`,
   `-2026-10-28T16-02-57`, `-2026-10-28T19-19-03`): hooks 19/0; scores.js within ±2 on every take tool except Rhythm's
   per-beat values (±1 frame, 16.7 ms, between runs whatever the build: the A/A misses the same way); live.js Register
   Coach and Live Feedback equal at the file's steady moments (`--at`), Resonance's ripple moves in steps of 9 and flips
   on master too; house 4b 284/0; stopcheck all pass (master 13 fail); vocal load equal to master on 34 tools (worst
   0.18); contrast 0; navcheck pass (master fails, the expected change); vibfix 0 regressions (2 already failing on
   master), noisegate 160/160; batch1: a tool's stored session sometimes missing (branch 2 of 4 runs, master 2 of 2;
   unexplained). Copy table `design/house-lights/PHASE4B_COPY.md`.
   **4b.1 (the user's review, verbatim in PHASE4B.md, 6aaac33), built, checked and pushed 2026-10-29 with the fixed
   screens on `review/phase4b-fix` (`sheets/fix.jpg`); no deploy until the user types "deploy" (steps in PHASE4B.md
   4b.1).** vltrace.js + batch1-alt.sh (2ce8506), screen fixes 4–9 (261d513), Rhythm gated on its average (3fa9fdf),
   Resonance by range (4490b88). batch1 5 + 5 alternating (logs `scripts/vocal-load-verify/logs/batch1-alt-2026-10-29T09-36-08`):
   no vlEnd ended a session it didn't open, on either side, so no ownership change. Runs 2–3 on both sides cut short by
   Supabase timeouts; completed runs: master 4 of 4 pass, branch 1 of 3 (the other 2 each one missing row, explained by
   the trace: the session ended on time and its write failed, 503 / Failed to fetch; the vl* code and
   vocal-load-store.js are identical on both sides). Checks (logs `scripts/design-verify/logs/checks4b-2026-10-29T11-55-03`,
   rerun `-14-08-05`): hooks 19/0; live within ±2 (Resonance by range); copyscan 0 in 4 languages; stopcheck all pass;
   contrast 0; house 629–630 of 631 (the failures Supabase 503 / CORS console errors); scores: Rhythm's average inside
   the A/A range, and each run 3–6 single values beyond ±2, different ones each run, on values where master's own three
   runs spread wider (e.g. Mirror note 2 master 76/79/79). **4b.2 (the user's review, PHASE4B.md):** network failures don't count for
   batch1; scores.js gates the values whose master runs spread wider than ±2 (Mirror and Register Drills per-note,
   Voice Quality centroid, Emotion Mode louder) by master's own range. **Later fixes, noted by the user:** the
   vocal-load save has no retry, so a session whose save fails is lost (same code on master): retry with back-off and
   keep unsaved sessions on the device until the server confirms. And look into the frequent Supabase 503s (batch1,
   house and the checks all hit them on 2026-10-29). **Deploy 2026-10-29/30:** merged (ffa49b1), deployed dpl_FjTuxeuo8kehTKyepm2wKSEHtR5g,
   production checks (logs `scripts/design-verify/logs/prod-2026-10-29T16-07-15`, reruns `prod-2026-10-29T19-48-56`): every
   suite passed except cv-modalz (a page timeout; passed on its rerun), scores4b (one Voice Quality centroid value out
   of its gate each run, a different stimulus each time) and stopcheck: the first run hit prod.sh's 6-minute limit (now
   7 × 3), the rerun failed 2 of 24 cases (today's vocal load grew after leaving Register Coach at 2.6 s, 72.44 → 74.44,
   and Live Feedback at 0.8 s, 74.44 → 82.85, with no mic calls and no page errors; vlDay changes from the server only at
   sign-in, so a session still closing, not the network). **Rolled back to dpl_FCwcfBpeCmDP6mZ9AyK3A8cftDdg** per step 4.
   The review branches are kept (step 5 not done). **4b.3 (2026-10-31, spec verbatim in PHASE4B.md):** investigate the two
   hypotheses (A start/leave race, B late finalisation), fix on `fix/4b-leave` (start tokens; stopcheck checks vlFeed calls and
   loop flags), checks, push, report, stop; additions: a start never cancels itself (startGen taken after any
   stopAllActiveSessions/enterPanel the start path runs itself, every such path listed), and more checks (warm-up, home.js, batch1,
   picker, scores 4a, vibfix/noisegate regress, vq.js, the cv-* suites); then merge and redeploy with the five steps. Phase 5a waits until 4b is live.
   **4b.3 result (2026-11-01, pushed, awaiting the user's review):** both production failures are B (deferred finishes, 0 mic
   calls on Home; reproduced with `--slow-state 4000`, finishes 2.2–5.6 s after the end); A is real (`--slow-input 2000`: master
   7/21 fail with 187–300 mic loop calls on Home, fix 21/21). Fix A 9a132ab, fix B (stopcheck) 9ae5b25. Checks
   `logs/checks4b3-2026-10-31T08-01-00` (+ `reruns/`): all pass; the 4 failures were rerun and classified (house: Supabase 503,
   house master 631/0 and branch 630/1 only from it; batch3b: a 503 on the first save, rerun 179/0; batch3a-master: Supabase CLI
   then a timeout, rerun 168/1 with a master-only gauge timing miss on Hear Yourself Improve; vq: a TDZ on `vqActive` on one
   page load, reruns on the branch clean and matching master). Loads: 34 features compared, max gap 0.125. **Approved 2026-11-01** (verbatim in
   PHASE4B.md): merged --no-ff into master (5ff44f3, f33c6ca). **Phase 4b is live: dpl_BvNJh8hz89bSLfWzbAqHS15G85zs** (the user
   deployed 2026-11-01; index.html = master). Prod checks `logs/prod-2026-11-01T05-47-24` (base fc2ed85 = the previous deployment's
   build; a first run was cut by a Wi-Fi drop): house 629/2 (both Supabase 503s), modecheck, scores, stopcheck (25/25, the
   late finishes allowed), scores4b, live, navcheck, livevq all pass. Emotion louder 5+5 vs fc2ed85: first run dynamic range
   median 103 vs master 98–102 (readings are bimodal, ~99 or ~102–103), rerun 99 vs master 99–103, passes; no rollback.
   Screenshots on orphan `review/phase4b-prod` (132); review/phase4b, -fix, -before deleted. vq one-off: the log has no first
   page error (vq.js printed page errors only after a case passed); vq.js now logs the page errors and failed requests of a
   page load whose case throws. If a run shows a script or CDN failing to load: add the later item (an error and a retry
   when a required script fails to load, instead of half-starting). Next: Phase 5a. In the spec too:
   - Ear → Voice → Ear's English step headers ("Step 1 — Hear" … "Step 5 — Sing without help").
   - The hard-coded "Listening…" on stage buttons and statuses.
   - Mirror's "No signal at this moment".
   **For phase 10:** on Daily Exercises, the Today's Recommended Focus text is bigger than the page subtitle and its title
   isn't bold; Smart Warmup's "(3s)" needs a space before the unit, like everywhere else.
   **Later accuracy item (from 4b 2.4, out of scope there):** Rhythm (and the Entrance and Cutoff Trainers, which share its
   onset timing) doesn't compensate output or input latency: clicks are scheduled on the audio clock and onsets timed with
   `performance.now()`, so the speaker's and the microphone's delay land in every offset as "late".
4. **Item 3**, the per-feature single-stream mic migration: before redesign phase 4 (Coach tools). **Step 1 (investigation) in
   progress since 2026-10-13 on `exp/single-stream`**, spec `design/audio/SPEC.md`; the user chooses the design after it.
   Measured 2026-10-14: `design/audio/STREAMS.md` (inventory), `design/audio/SINGLE_STREAM.md` (results, C3
   recommended). Branch-only flags `window.__streamMode`, `window.__bleedDefence`; scripts in `scripts/audio-verify/`.
   **Decided 2026-10-15: C3 + F2 (quiet-singer gain on the pitch path).** **Building on `feat/single-stream`** per
   `design/audio/BUILD.md` (5 commits, full verification, iPhone preview after a typed go-ahead, then report; no merge or
   prod deploy before review; rollback dpl_CAMGry4a7b8RewSA6bJNST64PVv7). **Live 2026-10-21: dpl_6FBgCU661see6RBdPhXoMniCp42s**
   (merge 7bfc47a; iPhone checks a–e, g pass, f skipped; every production check passed, results in the roadmap).
   Still open: real-speaker loopback timing, micdiag phone results, quiet-room loopreal (step 7). Long jobs on AC power with checkpoint/resume. Its priority went up
   on 2026-10-02: signed in, RTF hears soft singing on fewer frames than signed out (see the roadmap's noise-gate entry).
   Next to it, scoped (2026-10-06), not to be fixed yet: **"Speaker bleed scores as singing"** (roadmap, "Known
   issues (app-wide)"): with nobody singing, the app's own playback is credited (Entrance Trainer 8/8 entrances,
   Harmony Arena 0–8/8 notes, Harmony Memory 3/8 held); echo cancellation on real devices untested.
5. Redesign phase 4 onwards. **Item 4** (Glider octave crash) comes after item 3.

Redesign phase 1 loads `/me` and `/me/progress` in parallel (item 2.10): profile and progress ready in a median
1583 ms vs master's 2761 ms (local builds, production backend, 10 loads each); on production after the deploy, a
median 1902 ms (10 loads, `pageload.js`).

## In flight

### 1. Noise gate, fix A (`wip/noise-gate`): CLOSED 2026-10-02

What it does: `autoCorrelate` in `deploy/index.html` now rejects a frame unless it is periodic at the detected lag
(`VOICE_MIN_CLARITY` 0.6) and the pitch is at least 63 Hz (`VOICE_MIN_HZ`, which drops mains hum). Before, any sound
over the level floor got a pitch, so noise with nobody singing was scored as singing.

Decisions already made by the user:
- Ship fix A as is, with **no upper Hz cutoff**.
- All 14 noisegate fails are accepted. Local run: 146/160 (`scripts/vq-verify/logs/noisegate-local-2026-10-01T10-35-57.*`).
- Option B is answered. Option C (telling speech from singing) stays parked; don't build it.
- The RTF shared-mic artifact leak is logged in the roadmap and tied to item 3 below.

Status (2026-10-02, on the Mac):
1. Done: vibfix run locally with the `realvib.js` fix. Like-for-like (`VF_BEFORE=d7a5691`): 103/108, the 4 accepted
   fails plus N1 RTF Steady 9 → 23%, accepted as the fifth (the gate's own effect on it is +1). Details and the
   same-run comparison against `dccc80b` are in the roadmap's noise-gate entry.
2. Done: merged into master (fce3993).
3. Done: live 2026-10-02 as dpl_AzAW5FnTiAxntvcNmeRXcFNKD27D. Production noisegate 12/20 (accepted RTF leak),
   production vibfix 68/71 (unchanged). The RTF soft-singing gap is the signed-in state, not the gate (rtfsoft.js).
4. Done: reported.
5. Closed by the user. Next items: see "Order of work" above.

### 2. Pre-session warm-up, phases 1–2 (`warmup`)

Built: a once-per-day warm-up overlay (`wuOpen` / `warmupGate` / `wuFinish`, Skip button and Escape, key
`warmup:<id>:<date>`), awaited at the top of `initAudio` (the `noWarmup` opt bypasses it) and at 4 other sites. It
has 4 glide exercises (`WU_EXERCISES`, sharing Glider's follow via `glideFollow`), a song warm-up on the Karaoke roll,
and 22 i18n keys in 4 languages. Tests: `scripts/warmup-verify/entries.js` and `tracking.js`. **They have never been
run.** Expect real failures.

User's sequencing: don't start until fix A is merged and deployed. Then:
1. Rebase or merge `warmup` onto master. One hunk conflicts: the `initAudio(opts)` signature. Resolve it by hand.
2. Run entries.js and then tracking.js for the first time, alone. Run them from the main checkout, because they
   use the Supabase CLI link.
3. Fix what comes up.
4. Verify on production with throwaway accounts and full logs.
5. **Report back before committing to master or deploying.** Phase 3+ stays deferred.

### 3. Tester-review fixes (a) and (d): specs (also in `CHOIR_WORLD_ROADMAP.md`)

#### (a) Playback volume (approved 2026-10-05; next)

Measured with `levels.js` (ce0d435): reference tones −16.5 to −18 dBFS RMS, guide notes −23.4, backing and choir −9.6
to −10.6 (already at the anti-clipping ceiling).
1. **Reference tones** (Pitch Match, Interval Match, Key Trainer and every other exercise reference): raise to about
   −12 dBFS RMS, using soft harmonics with the fundamental dominant, so small speakers carry low notes. Confirm that
   `autoCorrelate` reads every tone at the right pitch, with no octave errors, across the whole note range.
2. **Guide notes** (Choir World rehearsal and anything else that plays while the mic listens): raise them toward the
   tone level only as far as the speaker-bleed checks keep passing: the Entrance / Cutoff "Speaker bleed detected"
   check and the Choir World phantom-held-note checks. Report the level landed on and why.
   **Decided 2026-10-05:** those checks can't measure it (their test mic is an oscillator; the speakers never reach
   it, and the Entrance Trainer's bleed is simulated with 70 ms bursts). So a loopback check is built: the app's
   real playback fed into its own mic path at a stated speaker-to-mic coupling (−20 dB typical laptop, −10 dB worst
   case, no echo cancellation); with nobody singing, the Entrance Trainer bleed counter, Choir World's held-note
   verdict and the guide-time pitch graders run; guides go to the highest level with 0 bleed hits and 0 phantom
   notes at the worst case.
3. **Backing and choir:** leave as they are.
4. **No clipping anywhere:** combined peaks stay under the existing 0.95 ceiling, including when tones and backing
   overlap. `levels.js` must show 0 clipped samples in every exercise.
5. **A playback volume control:** one master playback slider, 0–100%, default 100% = gain 1.0, never above 1.0. Saved
   with the existing settings and applied to all playback (tones, guides, backing, choir, warm-up, karaoke, Studio
   playback). It never touches the mic or scoring. It goes in the existing Profile settings; the redesign restyles it.
6. **Measure** with `levels.js` before and after for every exercise (RMS, peak, clipped samples); the table goes in the
   report.

Regression: the same run against master, with vibfix regress mode, noisegate, batch1 / 2 / 3a / 3b / 3c, the choir
bleed checks and the Entrance Trainer first-tick check. **Deploy is approved if there is no Regression-class
failure.** Then on production: batch1, the bleed checks, and `levels.js` if it can run against a URL. Report after
(a) is deployed and checked on production.

#### Next, approved 2026-10-06 (in this order; report after 1 is deployed, together with 2–4)

1. **Scale Run listens only after its reference has fully ended** (all levels). Show it with `loopback.js` before and
   after: with nobody singing, the score drops to the "didn't hear you" result or close to 0; real singing scores as
   before. Regression: vibfix regress mode plus the batch suites, same run against master. **Deploy approved if no
   Regression-class failure**, then a production check. Also list every other exercise that starts listening before its
   reference ends; fix only Scale Run now.
2. **Test setup (test-only).** All test data (VocalSet clips, noise recordings, built stimuli) moves out of `$TMPDIR`
   to a persistent folder outside the repo (`~/VoxCoachTestData`, overridable by an environment variable); every
   script and HANDOFF.md updated; the noise recordings downloaded again into it. The deploy command pins the Vercel CLI
   to 62.2.0 (`npx vercel@62.2.0 …`; 62.4.0 answered "Not authorized" while logged in), with the reason in HANDOFF;
   try newer versions later. noisegate gets the same regress mode as vibfix: Regression / Fixed / Already failing,
   with medians over 3 runs for flaky readings (e.g. the Choir World held note under TV noise).
3. **Log "Speaker bleed scores as singing"** in the roadmap as a scoped item next to item 3 (one mic stream per
   feature), with the loopback numbers (nobody singing: Entrance Trainer 8/8 entrances, Harmony Arena 0–8/8 notes,
   Harmony Memory 3/8 held); echo cancellation on real devices untested. Don't fix it yet.
4. **(d) as a proposal only:** the migration SQL, the API change, which existing counters go into the snapshot, and
   the four-language text. Nothing applied until the user approves.

#### Approved 2026-10-07 (in this order; report after (d) is live)

1. **Custom exercise and Pitch Rift:** measure both with `loopback.js` (nobody singing). If either scores its own
   reference, apply the shared wait-until-the-tone-ends function (`referenceDoneMs`). Same rules as Scale Run: real
   singing unchanged; regress-mode vibfix and noisegate plus the batch suites, same run against master; **deploy
   approved if no Regression-class failure**; then production loopback and batch1.
2. **(d) level-up explanation: approved as proposed, with these refinements.**
   - At most 3 non-zero items, in this priority: new records, breakthroughs, Boss Battle wins, curriculum days,
     sessions, warm-ups. Add "and a N-day streak" when the streak is 3 or more. Never show a zero.
   - Proper singular / plural and list joining in all four languages (Turkish doesn't pluralise after a number); the
     app's existing English spelling. Tested with 1, 2 and 3 items in every language.
   - Migration `supabase/migrations/0008_levelup_snapshot.sql`, committed. Release order: `db push`, then the `api`
     function deploy with `levelup_snapshot` in `PROGRESS_PATCHABLE_COLUMNS`, then the client deploy.
   - New check script: on a test account, cause two level-ups; the first shows counts since the account started, the
     second only what happened since the first. The snapshot survives a reload and shows in a second browser context
     (a second device); the text renders in all four languages.
   - Regression: regress-mode vibfix and noisegate plus the batch suites, same run against master. **Deploy approved
     if no Regression-class failure**, then a production check with test accounts cleaned up.
   **Decided 2026-10-07 (the user):** noisegate flagged one Regression in (d)'s run (rumble noise, RTF heard 4/8/4% on
     master vs 9/12/5% on the branch, bar ≤5%; RTF untouched by (d); this reading ranges 2–20% on identical code).
     Rerun rumble alone, 5 runs per side; if the branch isn't clearly worse, it counts as noise and the release goes
     on. And noisegate's rule changes: a pass/fail flip is a Regression only when the change also exceeds the noise
     tolerance; a flip within it is reported as "within noise", not blocking.
     **Rumble rerun (2026-10-07, 5 runs per side):** RTF heard master 7/6/4/9/11% (median 7) → branch 4/7/5/6/3%
     (median 5): not worse. Verdict 0 regressions, 1 within noise, 1 already failing (Drills heard on both sides).
     Gate met; release started 2026-10-10.
     **(d) live 2026-10-10 (dpl_7FcmBiWSDoEjES4WGfUQSUfF3HWQ, merge 307c50b):** 0008 pushed, api deployed with
     levelup_snapshot, levelup.js 45/45 local (production backend) and 45/45 on production, batch1 112/112 on
     production; test accounts deleted (0 left). The four tester bugs are done. Next: redesign phase 1 (user specifies).
   That completes the four tester bugs. Next: redesign phase 1, specified separately by the user; it changes how the
   app looks, so **screenshots are reviewed by the user before anything deploys.**

#### (d) Level-up explanation (approved 2026-10-05; don't start until (a) is live)

- At each level-up, store a snapshot of the existing counters on the server (e.g. a jsonb column on user progress),
  so it follows the account. Only counters that already exist: sessions, new records, streak days, passed drills, and
  anything similar.
- At the next level-up, show the difference in one line, e.g. "You levelled up: 9 sessions, 2 new records and a 5-day
  streak". For the first level-up after this ships, count from the start of the account.
- The new text goes into all four languages.
- **Report the migration and the API change to the user before applying the migration.**

### Redesign phase 1, Foundation, and the 1.1 fixes: LIVE 2026-10-11

Spec: `design/house-lights/PHASE1.md` (phase 1 and the "1.1 fixes" section, verbatim). Reviewed by the user on
screenshots and the diff, approved, merged `--no-ff` (12a1364) and deployed (dpl_ANbkHxATnBsDJkiKTz6w4HMWh13g).
- Guards (`scripts/design-verify/`, `DV_URL=` runs them on a site): `hooks.js` (static master vs working copy: ids,
  data-i18n, data-panel / data-shell / data-enter-panel, §9 protected classes and strings, four languages, House
  Lights block byte for byte, colour literals): 19/0. `contrast.js` (46 panels + header, tab bar, toast; Light and
  Dark): 0 under 3:1 in both; between 3 and 4.5: Dark 0, Light 32, all Choir sonic X-ray / Breath Map SVG note labels
  on semi-transparent part shapes (neither ink nor white passes: phase 5). `system.js` 7/7 (System follows the device,
  explicit Light/Dark win, reduced motion, Archivo really loaded).
- Production (`prod.sh`, logs `scripts/design-verify/logs/prod-2026-10-11T15-28-49/`): system 7/7, contrast as
  above, batch1 112/0, warmup-entries 52/0, warmup-tracking 27/0 (the two master-comparison checks run only on a local
  build), levelup 45/0, cv-live7 and cv-modalz OK, glider-courses 50/0, pageload median 1902 ms; test accounts 0 left.
- Before the merge, every suite ran on the branch (`suites.sh`) and failures re-ran on master (`suites-master.sh`):
  11 choir-verify scripts are Already failing on both (signed-out Choir World runs, blocked by the phase-8 sign-in
  gate); the warmup-tracking roll check now ignores colour values (1.1). Not run: `choir-verify/live.js` and `p8.js`.
- `hub_world_sub` unchanged (no new text in the spec). The `.poster` (share poster) is left for phase 7.
- Logged for phase 4: **Vocal Puzzle asks for the mic it doesn't use** (#puzzleStartBtn calls `initAudio()`, which
  requests the mic and runs the warm-up gate). Don't change `initAudio` before then (user, 2026-10-11).

### Redesign phase 2, Lighting, and the 2.8 fixes: LIVE 2026-10-13

Spec: `design/house-lights/PHASE2.md` (phase 2, the review and the 2.8 fixes, verbatim). Approved by the user on
screenshots, merged `--no-ff` (3b29e93) and deployed (dpl_CLqPg1gb25R563tBixH4WCXsUrNT; the first deploy answered
"Not authorized", the retry deployed).
- The lighting engine (`houseSession` / `singingSession`, `houseWatch`, the dimmer) lowers the house while someone
  sings: the shell is dimmed by colour (all text and icons `--hl-ink-3`, no opacity), back to ink on hover or focus.
- Gate (decision 2): vibfix and noisegate regress, before 9a3bfbf (phase 0), after fd8a512: 0 regressions each
  (vibfix 136 passed, 1 already failing; noisegate 152 passed, 8 already failing). Logs in `scripts/vq-verify/logs/`.
- Guards: `house.js` 111/0 (lighting, shell colour, Tuner lock, Pitch Match readout, sharp stimulus, console errors,
  Sing it again), `hooks.js` 19/0. Fake-mic stimuli and the singing states: `scripts/design-verify/stage.js`.
- Production (`prod.sh`, logs `scripts/design-verify/logs/prod-2026-10-13T00-02-28/`): house 111/0, system 7/7,
  contrast as in phase 1 (Light 32 between 3 and 4.5, all Choir / Part Rehearsal labels: phase 5; Dark 0), batch1
  112/0, batch3c 40/0, warmup-entries 52/0, listenwin 27/0, picker 93/0, glider-courses 50/0; test accounts 0 left.
- Known flake: batch3c's "banner up at the crossing" can read exactly 100.000% on the poll before (39/1 once; 40/0 on
  master and the branch on re-run).
- `scripts/glider-verify/courses.js` stubs `houseSession` (its one-slot rAF stand-in collided with `houseWatch`).

### Redesign phase 3, Home and the Coach tab, and the 3.1 fixes: LIVE 2026-10-13

Spec: `design/house-lights/PHASE3.md` (phase 3 and 3.1, verbatim). Approved by the user on screenshots, merged `--no-ff`
(7996514) and deployed (dpl_CAMGry4a7b8RewSA6bJNST64PVv7; the first deploy answered "Not authorized", the retry deployed).
- `computeTodaysFocus()` is the one source for Home's "Today's focus" and the Coach tab's `#coachFocus`;
  `personalRecordValues()` feeds both the Personal Records list and the Coach rows' "Best" values; `renderCoachHub()`
  runs wherever `renderHomeScreen()` does, on a language change and when the tab opens.
- Coach icons: 23 sprite symbols, one per tool. Sing It 5 Ways (group), Mirror (you) and Warmup (calendar) get their
  own icons in phase 4 (user, 2026-10-13).
- 2.5 copy: no §7 word left on Home or the Coach tab in en/fr/es/tr (`copyscan.js`), including `home_cw_empty_desc`
  ("your own runs"). HOUSE_LIGHTS.md is v1.5 (the spec said v1.4, which 2.8 had used).
- Guards: `home.js` 102/0 (master vs branch in 7 seeded states, `homeStates.js`; master's page gets the branch's 18
  changed English strings first, so it compares what is computed), `hooks.js` 19/0.
- Production (`prod.sh`, logs `scripts/design-verify/logs/prod-2026-10-13T08-23-21/`): house 111/0, system 7/7,
  contrast as before (Light 32, all Choir / Part Rehearsal: phase 5; Dark 0), batch1 112/0, batch3c 40/0,
  warmup-entries 52/0, levelup 45/0, cv-p9 exit 0, cv-p10 exit 0 (7 MATCH); test accounts 0 left.
- Known flake: cv-p9 can time out at sign-up (backend); it passed on both re-runs.

### Phase 5a, the Choir World test scripts (`tests/choir-verify`): DONE 2026-11-01; 5a.1 in progress 2026-11-02
Spec verbatim in `design/house-lights/PHASE5A.md` (194aa5c). Test code only, no app changes.
- Before (`scripts/choir-verify/logs/5a-before-2026-11-01T07-34`): desc, paywall pass; shot, verify, live, live5, live6
  fail fast signed out; fix, s6fr, p5, p7, peaks, timing hang (killed at 20 min); live7, live9, modalz, p7signed, p9,
  p10, yc run; p8 can't start (no accounts file).
- Fixes (e37d96c): `harness.js`, an own tracked test account per script, a limit per step and overall (10 min; p8 15,
  yc 15, p9 20, p10 25: their usual 6–11 min), cleanup however it ends; p8 makes its own tier accounts. Smoke
  (`logs/5a-smoke-10-35`) 19/21, both failures script bugs, fixed.
- Counted runs (`logs/5a-runs-11-48`): 63/63 pass (each script 3/3). Pass = exit 0, no "FAILED (", no page errors, no
  MISMATCH, paywall bad: 0. A home-Wi-Fi drop failed desc/shot/verify #1 (ERR_INTERNET_DISCONNECTED, `network-drop/`);
  rerun.
- Choir group in suites.sh and prod.sh (`ONLY="choir"`, limit 3× the usual minutes, 30 at most).
- Reported, not rewritten: timing.js runs to the end but its own check fails (errors ~1.2–1.7 s, "should match within
  a few ms"). Script, not app: its stand-in feeds `analyser`, but since 4c57929 (2026-10-15) the Entrance & Cutoff
  Trainer reads `readRawMic()` (`micG.rawAn`), so it hears the fake mic's beep. The other scripts' stand-ins feed pitch,
  which still reads `analyser` (p9: silent 0, sung 100). p7's label "(signed out, so nothing is sent)" is outdated.
  Most scripts print values rather than a verdict.
- 5a.1 (approved 2026-11-01, verbatim in PHASE5A.md): timing.js's stand-in enters through getUserMedia (every note now
  reads +20/+21 ms, the known output/input latency item; 3/3 identical); p7's line fixed. Choir regress mode:
  `scripts/choir-verify/choirregress.sh <branch|working> [base]` (master's and the branch's build in the same run, 3
  runs per side, base :8766, branch :8767) and `choircompare.js` (medians, ±2 or master's A/A range from
  `aa-ranges.json`). The A/A proof (master against itself) writes `aa-ranges.json`.
- A/A proof 2026-11-02 (logs/regress-2026-11-01T19-01-40, master 34bf80d both sides, 3 runs each, 7 h): raw, 7 of 21
  scripts "moved". Causes, all fixed in the comparer: lines that come a different number of times per run (Chaos
  Mode's random chords, verify's arrays of varying length) were lined up by occurrence, so they're now counted as
  variable and not compared; times of day and Turkish dates are masked; failed runs are left out of the numbers. Two
  runs failed signing up (p5 branch #1, live6 base #2: auth timeout, nothing measured): choirregress.sh now keeps such
  a run as .failed and runs it once more. What's left is real noise and goes into aa-ranges.json: timing 17–20 ms,
  p5 onset 5–16 ms, yc VU ±4, live9 network save times, random Chaos scores. A 10 ms shift in timing still fails.
  Independent check (not circular): `ONLY="live5 live6 live7 live9 p5 p7 timing yc" RUNS=3 choirregress.sh master`,
  2026-11-02 07:33–10:25 IST (logs/regress-2026-11-02T02-03-53, compare.txt): 7 of 8 pass, all 48 runs exit 0; live9
  failed on one network value only (save #3 returned after 1450–1969 ms on base, 1728–2427 ms on branch, same build:
  Supabase round-trip, not the build). Both A/A runs are now in aa-ranges.json (widest range per value), so live9's
  save times have wide ranges: they measure the network.
- **The choir group is opt-in** (`ONLY=choir` or `WITH_CHOIR=1`; not in a default suites.sh/prod.sh run any more, which
  used to include cv-live7, cv-modalz, cv-p9 and cv-p10). **Required for phases 5, 6 and 10**, with choirregress.sh as
  the gate.
- Merged into master with --no-ff 2026-11-02 (7296998), pushed; test code only, no deploy.
- **Phase 5 survey DONE 2026-11-02, reported; waiting for the user's phase 5 spec.** Branch `redesign/phase5`:
  `design/house-lights/PHASE5_SURVEY.md` (every Choir World screen, the five-tab mapping, the 32 contrast rows, the
  Songs-tab tools by phase, copy problems, 14 broken or odd items), `scripts/design-verify/shots5.js` (the screenshots:
  `node scripts/design-verify/shots5.js --base <ref> --out <dir>`; signs up a Choir-plan and an expired account) and
  `scripts/design-verify/survey5/cwcopy.py` (the copy check). Screenshots: orphan `review/phase5-before` (102 shots,
  34 per size at 390 Light/Dark and 1280 Light, sheets/before.jpg, states.json, english-in-fr.json). The first full
  shots run failed signing up (auth timeout after several sign-ups in a few minutes); the retry 3 min later passed.

### Phase 5, Choir World (`redesign/phase5`, spec `PHASE5.md`): LIVE 2026-11-04, dpl_7wMjFuZHdg3XE479UaD9N41gWCBY (master 1d0fce8)
- Rollback target dpl_BvNJh8hz89bSLfWzbAqHS15G85zs. No merge or deploy until the user has reviewed the screenshots.
- Out of phase 5 (the user's answers): AI Duet, the six Songs-tab solo tools and the Performance Report's own screen go
  to phase 6. live9's save round-trip times leave the choir gate (still printed).
- Part 1 (2.1–2.3) pushed 2026-11-02 12:10 IST: review/phase5-part1 (9409169), redesign/phase5 3e05d9a. The user
  approved the structure and added 2.6 (seven fixes, verbatim in PHASE5.md), built after 2.5 and before the checks; the
  final screenshots include its screens.
- Built 2026-11-02: 2.4 and 2.5 in one commit (eaaee8f; their edits interleave), 2.6 (c2b029a), the runner
  checks5.sh (f4c6bad), guard fixes (ca77b84: choir5 Stop stamps __t1; contrast skips closed <details>; fr
  hm_off_pitch faux → pas juste).
- **Guards DONE** (logs/checks5-2026-11-02T07-41-37 and the re-run checks5-2026-11-02T09-26-25): house 882/1 (the one:
  a Supabase 503 in Register Coach, 4b, not Choir World), stopcheck pass, modecheck pass (Hear me off 0 / on 1
  getUserMedia), contrast only the master Profile icon rows, copyscan 0, hooks 21/0, navcheck 20/0.
- **Gate DONE.** Full run regress-2026-11-02T10-55-10: 19/21 pass. Re-run of fix and live7 (2026-11-03,
  regress-2026-11-03T03-51-*): live7 3/3 pass; fix's only moved values are the Harmony Memory result rows' colour:
  held/in tune teal → ink in the new .cw-result layout (2.4, by design: colour only for a miss; misses still coral).
  Expected change, in the report.
- **After set DONE 2026-11-03** (logs checks5-2026-11-03T04-13-00, re-runs -06-44-41 and -07-51-06): batch1 112/0
  (master 111/1: Karaoke's mid-run gauge sample, timing, on master too), batch3a 169/0 (= master), batch3b 179/0
  (= master), picker 93/0, warm-up entries 52/0, tracking 29/0, levelup 45/0, home 102/0, loopback pass. The first runs
  failed on the five trainers and Your Choir: the scripts clicked the Songs-hub entries 2.1 hid; cwreach.js enterHub
  (e13856c, 400c3da) takes the user's route there. Vocal load = master on 31 stored sessions (worst 0.06). hearme.js:
  one play-through (26.7 s, A4) Hear me off +0.00 (no session), on +66.39 load-s (26.75 active s, ~1% of 6800).
- **Final screenshots DONE** and pushed 2026-11-03: review/phase5 (1e17386, orphan: 128 shots + sheets/final.jpg +
  notes.txt); redesign/phase5 pushed. They showed one bug, fixed in afe655f: Passport's recent runs read
  "undefined The Drowner" (the boss emoji removed in 2.5); boss and passport re-shot.
- **Review: approved after the 5.1 fix round** (six fixes, the deploy steps and the phase 6 survey, verbatim in PHASE5.md
  ## 5.1). Built 804e15c, a9ea7de; copy 9a5a956 (2 changed, 15 new keys, four languages).
- **5.1 checks DONE 2026-11-03** (logs checks5-2026-11-03T10-50-30): hooks 21/0, copyscan 0, contrast unchanged (only the
  master Profile icon rows), house --onlychoir 256/0 (first run 255/1: a CORS/network failure on /me/progress, passed on
  rerun). Gate (ONLY="fix p7 yc timing live7"): p7, yc, timing, live7 pass; fix's only moves are the result rows' colour
  in ink (expected, as in phase 5). Fixshots: review/phase5-fix (orphan, 45 files, sheets/fix.jpg, notes.txt,
  measures.json). English dates are en-US ("Nov 3, 7:26 PM"), not the en-GB example; one-line change if wanted.
- **Deployed 2026-11-03/04.** "deploy" given; master 1d0fce8 (--no-ff merge) pushed; the user ran `vercel deploy --prod`
  and then `vercel promote dpl_7wMjFuZHdg3XE479UaD9N41gWCBY` (CLI 62.2.0 built it as production but left the alias on the
  old deployment: "productionUrl": null; check `vercel inspect deploy-alegra1122.vercel.app` after every deploy).
- **Production checks** (logs/prod-2026-11-03T17-03-49, base 7296998): modecheck, scores, stopcheck, navcheck, livevq
  and all 21 choir scripts pass. house hit prod.sh's 30 min cap (now ~33 min with Choir World; prod.sh's cap is now 45 min);
  rerun uncapped 883/0. scores4b and live each had 1–2 values just outside master's range; on rerun those passed and
  different ones moved (Resonance sharp 4.1 s ripple is bimodal 18/54/72 on master itself). Not repeated → no rollback.
- **review/phase5-prod** (7532270, orphan): the final set and the 5.1 fixes on production, sheets, checks. Deleted:
  review/phase5, -part1, -fix, -before. Old rollback target dpl_BvNJh8hz89bSLfWzbAqHS15G85zs; new one is dpl_7wMj….
- **Phase 6 survey DONE 2026-11-04, reported; waiting for the user's phase 6 spec.** Branch `redesign/phase6`
  (a3bc61f): design/house-lights/PHASE6_SURVEY.md, survey6/copy6.py, shots6before.js. review/phase6-before (24fa630,
  orphan): idle/live/result of the six tools at 390 Light/Dark and 1280 Light, sheets/before.jpg, states.json with the
  leave probe. Headline findings: stopAllActiveSessions doesn't stop Stay in Key, Emotional Singing or Performance
  Director (they finish and score off-screen) nor the backing pad; PD can only run once per page load; AI Duet leaves your
  part muted in Choir World; a steady tone scores Expression 51 / PD Dynamics 86. No app changes.
- **Phase 7 decision (recorded for later):** Today's focus and the Skill Profile ignore Choir World runs (survey item
  13). Whether Choir World should feed them is a product decision for phase 7.
- **Director Dashboard** is hidden in phase 5 (its invented people break rule 5). It needs a real multi-user backend
  (a director and their singers) before it can come back; later, not scheduled.

### Hotfix: the startup splash (LIVE 2026-11-05, dpl_BGXeU41kbimZ6MekBmVSNkf39BFC, master bf9cf5d)
- hotfix/splash from master 6266166: the cwMeasureHtml fix only (e9a7722) + bootcheck.js + prod.sh runs bootcheck first.
  bootcheck: master failed only the Your Choir case; the hotfix 8/8. Checks on the hotfix: hooks, bootcheck, yc, warm-up
  entries 52/0, house --onlychoir 256/0, batch1 112/0. Production: bootcheck 8/8 (first run 7/1: the Studio old-format
  case 6.7 s with the test's re-fetch; not repeated), yc, warm-up entries, house --onlychoir 256/0 on rerun (first run
  one CORS block on a vocal-load request), batch1 112/0. The deploy aliased itself; no promote needed (an extra alias
  deploy-nine-rouge-32.vercel.app appeared, same project). **New rollback target: dpl_BGXeU41kbimZ6MekBmVSNkf39BFC**
  (the old one, dpl_7wMj…, has the splash bug). bootcheck now runs in prod.sh and in every phase's checks.
- Found while writing bootcheck: user_progress has no studio_takes column, so on master Studio takes never reached
  the server (they lasted until a reload); phase 6's device storage fixes that.

### Phase 6 + 6.1 (`redesign/phase6`, spec `PHASE6.md`): LIVE 2026-11-07, dpl_6EgEe6idPGDet91hDsVkkwc2YGXx (master 170c145)
- **Deployed 2026-11-07.** "deploy" given with the rollback target the hotfix dpl_BGXeU41kbimZ6MekBmVSNkf39BFC (PHASE6.md
  "Deploy"). Master 170c145 (--no-ff) pushed, secret check clean. The user's first `vercel deploy --prod` answered "Not
  authorized"; the same command again deployed and aliased deploy-alegra1122 itself (no promote; checked with inspect).
- **Production checks** (logs/prod-2026-11-07T17-15-32, reruns in its rerun/; summary in review/phase6-prod notes.txt):
  29 of 36 suites pass first run (bootcheck 9/0 with the 6.1 forced-error case). house and contrast hit prod.sh's caps
  (phase 6 added ~170 house checks and the six tools to contrast): reruns uncapped house 1051/0 (46 min), contrast 42 min.
  scores, tools-shots, cv-live: the test sign-up timed out; all pass on rerun; signuptime.js (new): 20/20 sign-ups,
  site median 1.6 s vs master 1.8 s. scores4b (vibrato consistency 93/96, then brightness 222/217 instead) and live
  (steady Resonance ripple, master bimodal) moved on different values each run: not repeated → no rollback.
- **Found:** contrast Dark tuner-live-locked 3 items < 3:1 on the rerun (note, octave and cents over the lock fill
  mid-fade, captured just after the lock dropped: the text drops locked-pulse colours at once while #tunerLockFill
  fades out over --hl-d1). Tuner code unchanged from master; a timing case. Fix (not made, needs a go-ahead): keep the
  on-voice text colour until the fill has faded, or drop the fill without the fade.
- **review/phase6-prod** (9555f0f, orphan): shots6.js on production (84 shots, the 6.1 fixes in them, sheets/phase6.jpg,
  states.json: no page errors, house down on all 24 stages), checks/ with every log. **The rollback target for the
  next deploy is dpl_6EgEe6idPGDet91hDsVkkwc2YGXx** (phase 6, live and checked).
- Deleted by the user 2026-11-08 (local and GitHub): review/phase6 60173be, -before 24fa630, -fix fc9e3b5,
  review/phase5-prod 7532270, hotfix/splash 522a2d8 (in master).
- 6.1 (PHASE6.md "6.1"): 564d63f the duet's link in ink; 9152993 Karaoke's stage up to 760 px; 6eae11c the startup
  safety net (#bootError) + bootcheck's forced-error case. Checks (logs checks61-*): hooks, bootcheck 9/0, house --only6
  172/0 on rerun (two Supabase 503s first), contrast, copyscan, warm-up tracking. review/phase6-fix fc9e3b5.
- On "deploy": the rollback target is now **dpl_BGXeU41kbimZ6MekBmVSNkf39BFC** (the hotfix), not PHASE6.md's dpl_7wMj….
  prod.sh runs bootcheck first. Afterwards also delete review/phase6-fix and hotfix/splash with the branches PHASE6.md lists.
- Spec PHASE6.md (0f6f584). Guards 83f371f (tools6.js; scores/house/stopcheck/navcheck/contrast/copyscan cover the six;
  synthmic "lead" stimulus). Build, one commit per item: 2.1 6faad57, 2.2 d6cb9ee, 2.3 859daae, 2.4 c763390, 2.5 003104c,
  2.6 8d9407c, 2.7 849ee0a, 2.8 e7ce975, 2.9 9aeef83 (PHASE6_COPY.md, 60 keys). checks6.sh, shots6.js.
- **Found and fixed, live since phase 5 (0d2c888):** with a Your Choir take stored on the device, the page's first
  renderYourChoir() reached cwMeasureHtml (a const) before it was defined; the error stopped the script and the splash
  never hid. cwMeasureHtml is now a function declaration. Reproduced on master 1d0fce8. The user was asked whether to
  hotfix production or wait for the phase 6 deploy.
- **Checks all pass** (logs checks6-2026-11-04T*; summary in review/phase6 notes.txt): hooks; the scores gate; house
  (1 network error, rerun passed); stopcheck (the six failed 12/12 on master); modecheck; vocal load (41 loads, largest
  difference 0.06); warm-up entries 52/0 and tracking; vibfix and noisegate vs master, 0 regressions; vlcompare; yc;
  contrast (the six and the Songs tab clean; Profile's achievement icon in Dark 3.38:1, known); copyscan 0 in four
  languages; navcheck, picker, levelup (45/0 on rerun), home; extra 4a and 4b scores (4b on rerun: bimodal on master).
- **review/phase6** (60173be, orphan): 84 shots, sheets/phase6.jpg, states.json, notes.txt. No merge or deploy until
  the user has reviewed and types "deploy" (then the steps in PHASE6.md, including the promote check).

### Phase 7 (`redesign/phase7`, spec `PHASE7.md`): LIVE 2026-11-08, dpl_AuR6tZ7FryuBFf6meMmQDxaryGEk (master 0c39e09)
- Phase 6 production approved, no rollback. **Rollback target from now on: dpl_6EgEe6idPGDet91hDsVkkwc2YGXx.**
- Order: (1) prod.sh limits for house and contrast at 1.5× their measured times, 75 min at most (master);
  (2a) the tuner drift-off colour fix, first commit on redesign/phase7, proven by 10 contrast runs of the drift-off
  moment in Light and Dark (0 below 3:1), ships with phase 7; (2b) the read-only phase 7 survey + review/phase7-before.
  Push both, report, stop.
- **1 DONE** 2026-11-08 (4748c1f, master): house 46 → 69 min, contrast 42 → 63 min (measured on production 2026-11-08).
- **2a DONE** 6372713: the lock fill's opacity is a registered property (`--hl-lock-a`); the ring's text reads its
  colour from it (on-voice above 0.75, stage ink 0.75–0.15, own colour below), for the Tuner and Stay in Key; Breath's
  timer no longer turns on-voice. contrast.js --drift 10 (f8c86c3): 0 below 3:1 in 10 drift-off runs × Light/Dark
  (lowest 4.34); master fails 20/20. rings7.js: Stay in Key and Breath had the same fault on master (1:1), fixed.
  contrast.js now reads color(srgb …) (color-mix): before, such colours were skipped. hooks 21/0. Logs
  scripts/design-verify/logs/checks7-tuner/.
- **2b DONE** ecbf1e2: design/house-lights/PHASE7_SURVEY.md, shots7before.js, survey7/copy7.py. review/phase7-before
  d0d488b (orphan: 42 shots, sheets/before.jpg, states.json, notes.txt). Headlines: Expression never scored though two
  tools store it; the "achievement icon" is the 7-day streak printing "undefined"; invented people in Dashboard's "How
  you compare"; Records says song scores aren't saved; the day is the UTC date; Voice Health ignores Vocal Load; Choir
  World vs Skill Profile: five options described. Waiting for the user's phase 7 spec.
- **Phase 7 spec given 2026-11-08** (PHASE7.md "Phase 7 spec"): option 2 (Choir World run pitches in Pitch, 2.9, its
  own commit); Expression "Not in your profile yet"; "How you compare" hidden; Dashboard → Progress; HOUSE_LIGHTS v2.0.
  Guards first (youstates.js), build 2.1–2.10, midway review/phase7-part1 after 2.3, then review/phase7. No merge or
  deploy before the user's review. Rollback target dpl_6EgEe6idPGDet91hDsVkkwc2YGXx.
- 2.9 clarified by the user (PHASE7.md "2.9 clarified"): pool the last 20 solo pitch scores with the last 20 Choir World
  run pitches (solo scores have no time). Guards 3fc88f0: youstates.js (gate; baseline equal on 4 states), youSeed.js,
  voicecard.js (master 16/16), contrast --you, copyscan --you (baseline 145 §7 / 142 emoji). Logs logs/checks7/.
- Built: 2.1 + 2.2 5e32178 (one commit, interleaved), 2.3 bec95e6. **review/phase7-part1 42a3ee5** pushed (midway
  checkpoint, 40 shots, no contrast item, You lit). Found: the 14-day activity bars never showed (CSS, fixed); Today's
  Plan Go skipped enterPanel (fixed); **Reset local data erases the account's saved progress** (saveProgress), its
  confirm said "locally": copy made accurate, behaviour unchanged (decision for the user).
- Built 2.4 bb91540, 2.5 4ca829d, 2.6 d2f204d, 2.7 17901f6, 2.8 cafdca3, 2.9 7abbf8d (own commit), 2.10 43a0cdc
  (PHASE7_COPY.md, copyscan --you 0/0), HOUSE_LIGHTS v2.0 eacb477, checks7.sh. Interval Match's Day 1 step stays manual
  (its score is stored with Pitch Match's). **Next:** `bash scripts/design-verify/checks7.sh all` (was started
  2026-11-08), then shots7.js → review/phase7.
- **Phase 7 DONE 2026-11-08, reported; waiting for the user's review.** Checks (logs checks7-*): youstates en/fr equal
  except expected; contrast --you 0; full contrast: Profile row gone, Light Scale Run dots 4.42:1 on their color-mix tint
  (existing, newly measured); copyscan --you 0/0; hooks 21/0, navcheck, bootcheck 9/0, home 102/0 (script updated for
  2.5; first run a sign-up timeout), levelup, p9, voicecard 16/16, batch1, picker. **review/phase7 3c49ef9** (92 shots,
  sheet, notes). No merge or deploy before the user's review.
- **Review approved 2026-11-08 with four fixes** (PHASE7.md "Review fixes and deploy", verbatim): "Erase my progress"
  with a confirmation naming what's erased (c463005, behaviour unchanged), 18971f4, 2bae6b7, 4bc351f, the curriculum "→" with no break inside, You →
  Progress "Challenge 0%", flagless language buttons. fixshots7.js 4/4 languages; review/phase7-fix (deleted since).
- **Deployed 2026-11-08.** Merge 0c39e09 (--no-ff), secret check clean, pushed. The user's first `vercel deploy --prod`
  answered "Not authorized"; the same command again deployed dpl_AuR6tZ7FryuBFf6meMmQDxaryGEk and moved the alias
  itself (no promote). prod.sh now runs youstates (b13d79d).
- **Production checks** (logs/prod-2026-11-08T13-43-52; summary in review/phase7-prod notes.txt): all suites pass first
  run except pageload (a /api/me 404 at sign-up; rerun 10/10), cv-p8 (sign-up timeout; rerun PASS), youstates (a script
  bug: the sign-in saved on the local origin doesn't apply on the site; fixed 374bc33, rerun PASS) and scores4b: the
  Voice Quality vowel centroid failed both runs (961, 951 vs master 952–966). The Voice Quality code is byte-identical
  to phase 6 and an A/A run (4748c1f against itself) fails the same reading (973 vs 968): the ±2 gate is tighter than
  its noise. Judged noise → no rollback; reported to the user with the promote line. **Follow-up (not done):** gate the
  Voice Quality centroid by its A/A spread (or ±1%), as for the other values in master's-range list.
- **review/phase7-prod** (4d44b08, orphan): shots7.js on production (92 shots + 4 Voice Card images, 0 page errors,
  0 below 4.5:1), sheets/phase7.jpg, checks/ with every log and rerun/. Deleted (local and GitHub): review/phase7,
  -before, -fix, review/phase6-prod. review/phase7-part1 (42a3ee5) is still on GitHub (not in the delete list).
  **The rollback target for the next deploy is dpl_AuR6tZ7FryuBFf6meMmQDxaryGEk.**

- **Phases 8 and 9 survey DONE 2026-11-09, reported; waiting for the user's phase 8 spec.** Branch `redesign/phase8`:
  design/house-lights/PHASE8_SURVEY.md, survey8/copy8.py, shots8before.js. review/phase8-before (08b2875, orphan, 147
  shots, sheets before8/before9, states, french.json, probes). Headlines: the Rift's back link leaves it shown and
  running; the demo checkout says "subscribed" while nothing changes (production); signed-out plan buttons ask to sign
  in to "Teacher Dashboard"; Bridge and the Register Wraith never go house-down; emoji art across Vocal World; onboarding
  steps 1–6, checkout and posters English in every language. Phase 8 ≈ phase 6 in size, phase 9 ≈ phase 7; phase 9
  needs decisions first (demo checkout, Teacher Dashboard, Vocal Lab, legacy tabs). No app changes.
- Follow-up from the phase 7 deploy: scores.js's Voice Quality centroid gate (±2 Hz) is tighter than its A/A noise.
  **Decided in PHASE8.md:** no rollback was right; done in scores.js (below).

### Phase 8 (`redesign/phase8`, spec `PHASE8.md`, given 2026-11-09): LIVE 2026-11-09, dpl_2fusEnGruFnpBJmfa4FzV6mPEGbx
- **Decisions (PHASE8.md "DECISIONS"):**
  - scores4b: not rolling back phase 7 was right. From now on Voice Quality's centroid, and any value whose own noise
    is wider than ±2, is gated by master's A/A range or ±1% of master's median, whichever is wider (scores.js SPREAD;
    a value newly found noisier than ±2 is added to SPREAD). Replayed on the phase 7 production runs: run 1 passes
    (961 in 956.3–975.7), the rerun still misses by 1 Hz (951 vs 952–975.7), the A/A passes.
  - Phase 9: the Teacher Dashboard is hidden like the Director Dashboard (it can't reach students without a
    multi-user backend), and the Teacher plan card says "Coming later" instead of a button. Vocal Lab stays a Coach
    tool. `.legacy-tabs` is removed in phase 10, after a grep of scripts/.
- **Step 0 DONE** 41a74e5: every plan button opens "Paid plans aren't on sale yet…" (Close only, no plan change);
  signed out "Sign in to choose a plan". The demo checkout stays in the code, unreachable. checkout.js 42/42 (master
  fails it).
- **Guards** 604f326: games8.js (the five games through their globals; Math.random seeded before Start; Glider, Boss
  and Harmony told a steered pitch per frame), gamestates.js (the gate), treecheck.js, stopcheck --only8 (+ the Rift's
  back link), copyscan --world. Master baselines: gamestates A/A all equal; stopcheck --only8 0/14 on master (Start
  left reading its running label, Harmony's notes sounding, the Rift running under the hub); copyscan --world 101 §7,
  162 emoji, 90 English-in-other-languages texts.
- **Built** (one commit each): 2.1 marks (14 + 5 tree icons, marks8.js), 2.2 hub, 2.3 Pitch Mountain (+ the shared game
  page/stage/result, gameColors, gameStartIdle/Live), 2.4 Register Canyon (houseSession), 2.5 Boss Arena (Wraith via
  houseSession), 2.6 Harmony Castle, 2.7 The Rift (back link stops all; captureAccuracyForTarget opts.active), 2.8 Skill
  Tree, 2.9 copy (PHASE8_COPY.md, 178 keys). Midway checkpoint review/phase8-part1 8587076.
- Found: on master no game dimmed the house (singingSession without a stage), not only Bridge and the Wraith. The
  Skill Tree's Vocal Master needs Expression ≥ 60, which phase 7 made "Not in your profile yet": unreachable until the
  scoring batch scores Expression. Glider "For you" maps the weakest of pitch/agility/range to Melody Road / Agility
  Run / Interval Jump (no course recommendation existed). The tree's Control node uses hl-breath (spec's icon list).
- **Fix after the checks** 93fa691: the Glider's course lines, the bosses' lines and the games' song line were set once at
  load, so fr/es/tr showed English after a language change (copyscan --world 48); renderWorldCopy() refills them on
  every language change, the song's name and key translated. Rest of the checks below.
- **Checks (§3)**, checks8.sh, logs checks8-2026-11-09T06-10-24 (all) + T10-47-53 and T12-36-39 (reruns): all pass.
  gamestates PASS (Register Canyon 307 vs 249 in the first run: not noise, see 8.1; rerun alone 3 a side gave
  174/172/84 on both); checkout 42/42; stopcheck pass; treecheck PASS; glider flight/courses, regfix, batch1
  112/0, batch3a 169/0, batch3b 179/0, warm-up entries/tracking, loopback, house 1051/0, contrast, copyscan --world
  0/0/0, hooks 21/0, navcheck, bootcheck 9/0, picker. Passed on rerun only: batch1, house, batch3a, copyscan, bootcheck
  (each failed once on the production backend: "Failed to fetch", a sign-up timeout, a 6.7 s signed-in boot).
  Test scripts changed for expected UI changes or harness gaps: batch3b (boss training is inside the result card),
  batch1 (a non-best Glider run is titled "Score"), regfix (it served only the page, not vocal-load.js beside it:
  broken since Vocal Load phase 2, not by phase 8).
- **Screenshots** review/phase8 (shots8.js at 93fa691): 100 shots, house down on every stage and up elsewhere, 0
  contrast items under 4.5:1, no page errors. Waiting for review: no merge, no deploy.
- **Review (2026-11-09): passes.** The three questions, all yes as built: Pitch Mountain's "For you" picks a course from
  the weakest of pitch, agility and range; the Skill Tree's Control node uses the breath icon; "All locked" can't
  happen, so the signed-out hub stands in for it.
- **8.1** (PHASE8.md "8.1"): 338a15d app, d7552f1 checks.
  - Marks redrawn: Range Phoenix (a bird rising, front on), Volume Phantom (a ghost, the right side in bold dashes),
    Register Canyon (angular cliff walls, lanes clear of them), Harmony Castle (wider than tall, two towers, a lower
    wall). marks8.js --old <ref> draws old next to new.
  - .link-btn in ink (font-size inherit, underline offset 2px); the why-btn and duet-after overrides removed.
  - Boss result rows "Your health" / "Boss health"; the win line without the health number (one key, four languages).
  - gamestates at 390: every game's big result number in view when it ends (259–366 px of 844): no scroll fix.
  - Register Canyon's 307 vs 249 was the test, not the game: the lane followed the real register reading of the
    looping A4 (158 frames chest, 27 head), and the branch's run started two frames later in that loop, so different
    obstacles were hit. games8's bridge now scripts that cycle per frame from the run's first frame: master and branch
    match (307/307, 172/172). contrast.js --panels a,b (arcade also opens each Vocal World page).
  - Checks (logs checks81-2026-11-09T15-48-33): gamestates PASS (all equal to master, Register Canyon 307 → 307; at
    390 all six numbers in view), hooks 21/0, copyscan --world 0/0/0, contrast --panels arcade,choir,partrehearsal,
    choirpassport,aiduet 0 of 434 per theme, bootcheck 9/0. Screenshots: review/phase8, folder 8.1/. Waiting for
    review: no merge, no deploy.
- **8.2** (PHASE8.md "8.2"): 547dbf7, the Range Phoenix replaced exactly with the user's drawing; marks sheet looked at
  (a bird at 24 px, Light and Dark), hooks 21/0, bootcheck 9/0.
- **Deployed 2026-11-09** by the user from deploy/ (first `vercel deploy --prod` "Not authorized", the retry deployed):
  dpl_2fusEnGruFnpBJmfa4FzV6mPEGbx, deploy-di7cgbnem-alegra1122.vercel.app. The main address was checked before the
  checks: byte-identical page (same etag), same vocal-load scripts, the 8.2 Phoenix in it; no promote needed.
- **Production checks** against deploy-alegra1122 (review/phase8-prod, notes.txt): prod.sh WITH_CHOIR=1 SCORES_BASE=
  master (log prod-2026-11-09T17-16-30; SCORES_BASE set explicitly because master isn't merged and the default would
  pick phase 6), gamestates --branch-url, checkout DV_URL. 45 of 52 passed first; the rest passed on rerun, none
  repeated: scores, cv-p5, cv-p10 and gamestates sign-up timeouts (Supabase auth; a probe signed up 3/3 in 2–4 s;
  gamestates' own was on the local master page), gamestates and checkout ERR_INTERNET_DISCONNECTED, live Resonance
  ripple once, scores4b a different reading each run (brightness, then Register Drills chest %) then a clean third
  run; neither tool's code differs from master. No rollback. 0 test accounts left.
- Deleted after the checks (8.2 §3): review/phase8, review/phase8-part1, review/phase8-before, review/phase7-prod,
  review/phase7-part1. "deploy" given 2026-11-10: master 27eab03 (--no-ff of redesign/phase8), identical to production.

### Phase 9 (`redesign/phase9` from master 27eab03, spec `PHASE9.md`, given 2026-11-10)
- Rollback target: phase 8, **dpl_2fusEnGruFnpBJmfa4FzV6mPEGbx**. No merge or deploy before the user reviews the shots.
- **Decisions (PHASE9.md "DECISIONS"):**
  - Day 21 while plans aren't on sale: accounts past their 21 days keep losing the paid features, as today; the
    paywall says so plainly and shows no price (one switch, `PLANS_ON_SALE = false`).
  - The Teacher Dashboard is hidden like the Director Dashboard; the Teacher plan card says "Coming later" with no
    button. Vocal Lab stays a Coach tool. `.legacy-tabs` goes in phase 10.
  - Expression is no longer offered as an onboarding priority; accounts that chose it keep it, nothing is migrated.
  - Share posters are always paper (light) in both themes, so a shared image looks the same whoever made it.
- **Built and checked, 2026-11-10; waiting on the user's review of the shots.** redesign/phase9 at fae5ef9 (pushed):
  step 0, the guards (a46ce64), 2.1–2.11 one commit each, then review fixes (9a3e94e, 19bf82d, fae5ef9). §3: all 20
  checks pass (logs on review/phase9 `checks/`); states9's 9 differences are all expected (Teacher button and
  dashboard, Expression, Vocal Lab's back row). review/phase9 (orphan, pushed): before | after contact sheets per
  combo, every shot, the exported poster PNGs, states.json, notes.txt. Run the checks with
  `bash scripts/design-verify/checks9.sh all` (AC power, one at a time, ~3 h).
- **Found on master (= production), to tell the user, not changed in phase 9:** an empty Feedback submit inserts a
  blank row (hasAnyContent counts submittedAt); voice types read in English on Range Finder and Profile (translated
  only on the poster); Pricing's Choir plan still lists "Director dashboard", which is hidden. **Fixed by phase 9:**
  the poster export failed on every poster (html2canvas can't draw color-mix).
- **Kept as on master:** a breakthrough can fire mid-exercise. Sonic X-Ray's paywall title reads "Song Lab" (its Choir World section).
- **9.1, the review's fix round (PHASE9.md "9.1"), built and checked 2026-11-10; waiting on the user's review.**
  Feedback's empty Send saves nothing and says so under the button (a rating or one answer sends); voice types in
  the page's language (Range Finder, poster; Profile's range line is hidden since phase 7); Plans without "Director
  dashboard" and the paragraph under the heading; moment sheets 6 s / 4 s, a pointer or key inside stops the timer,
  then Continue, Escape or the scrim close (momentTimers.js); Vocal Lab plain bars with Cs under each and "Find your
  range"; poster PNG opaque at 3x (1020×1800). Checks: feedback posters levelup moments9 states9 checkout tools
  youstates copyscan-all contrast hooks bootcheck all pass (states9: 13 expected differences). Shots, sheets (before =
  phase 9 as reviewed) and logs on review/phase9 `9.1/`. Shots: `node scripts/design-verify/shots9.js --set 91 …`.
- Six feedback rows the first states9/feedback runs inserted into public.feedback were deleted by id; both scripts
  now stub the insert (feedback.js inserts one real row, reads it back and deletes it).

- **Live 2026-11-10: dpl_9GFdNrb4LQJNRjfvtKfcdKUsPY5H** (deploy-n0n6rz9s9-alegra1122.vercel.app), deployed by the user
  after "deploy" from master 4c2aa7f (first `vercel deploy --prod` "Not authorized", the retry deployed); the main
  address served it byte-identically, no promote. Production checks (review/phase9-prod, notes.txt): prod9.sh
  (checkout, onboard, feedback, posters, moments9; master side 27eab03 served locally, branch side the site: common.js
  buildDir takes a URL and openPage copies the local session to the site's origin) and prod.sh WITH_CHOIR=1
  SCORES_BASE=27eab03. First run 46 of 52; checkout, warmup-entries, stopcheck, cv-live sign-in timeouts and scores4b
  Voice Quality centroid spread all passed on rerun (scores4b on its third run), none repeated; probe-signup.js: 3/3
  page sign-ups in 2.5–4.7 s. No rollback. 0 test accounts and 0 test Feedback rows left. review/phase9 and
  review/phase8-prod deleted. **Rollback target for phase 10: dpl_9GFdNrb4LQJNRjfvtKfcdKUsPY5H.**

### Phase 10 (`redesign/phase10` from master 63a348a, spec `PHASE10.md`, given 2026-11-10)
- Rollback target: phase 9, **dpl_9GFdNrb4LQJNRjfvtKfcdKUsPY5H**. Two parts: A (survey and the known small fixes,
  then stop), B (the user's fix list after reading the survey).
- **Part A done 2026-11-11, reported; waiting for the user's B list.** A1, one commit each: .legacy-tabs removed
  (d5681a8; enterPanel calls showPanelByName), Recommended Focus type (09c99ae), "(3 s)" (8d5f4c2), English dates by
  device region via dateLocale() (6c2862a, datelocale.js), 80 unused keys removed in 4 languages (36323ac,
  unusedkeys.js), Scale Run dots measured as graphics in contrast.js (be808c3). A3: `checks10.sh a3`, all pass.
  A2: `PHASE10_SURVEY.md`; tour10.js (618 shots: 390/768/1280 × Light/Dark, in-page audits, focus, reduced motion,
  aria-label language) and sheet10.js. review/phase10 (orphan): shots, contact sheets, audit.json, logs.
- Run the tour: `node scripts/design-verify/tour10.js --out <dir>` (~35 min; `--passes focus` alone ~12 min), then
  `node scripts/design-verify/sheet10.js <dir>`.
- **Part B done 2026-11-13, reported; waiting on the user's review (no merge or deploy until then).** B list and
  additions in `PHASE10.md`. One commit per item, each pushed after its own check passed: B1 5aa8fba, B2 30b3909,
  B3 65711e4 (+ 3adcecf, house-lights.css synced), B4 6c33c24, B5 f2df226, B6 5aaa68a, B7 843bc1b, B8 595aacc,
  B9 6bd9f12, B10 26b295f (HOUSE_LIGHTS.md v3.0). Tooling: bcd099a, 2d49aea (runguard), 11c2aef, 52ab4c8.
- **Every verify run goes through `scripts/runguard.js`:** one run at a time (a lock in $TMPDIR; a second run is refused
  and told which holds it; a killed holder's lock is taken over), limits about 2× normal in `scripts/run-limits.json`
  (steps: openPage 60 s, signUp 75 s, a tour screen 30 s; a Supabase CLI call 15 s, one retry). Past a limit: FAIL
  "timed out", exit 124, the process tree killed. checks10.sh and suites.sh hold the lock for their whole run.
  `node scripts/runguard.js status` says who holds it.
- Part B's checks: rule1, targets, names, focus, motion, durations (`checks10.sh b`); `checks10.sh design` is all
  less what suites.sh runs. tour10.js takes `--ref`, `--hit`, sizes 600 and 959; tourdiff.js `<before> <after>
  --sheets`. The tour on master vs the branch: 389 of 618 shots differ, 13 of them noise (the branch twice); the rest
  attributed to B3, B4, B8, B9 (and B5's Pre-chorus cue) on review/phase10 `partB/`.
- Final runs: contrast 0/0/1; suites WITH_CHOIR=1 all pass after reruns of four production sign-up / save timeouts;
  noisegate's one flag was noise (rerun: +3 within ±8); tt-firsttick fails on master too (Songs hub's Part Rehearsal
  button is hidden; the test still clicks it). Expected differences from master: B8's durations ("12.4 s") in home,
  moments9, youstates; states9: the share sheets close on Escape (B6).
- **B11 and the deploy (PHASE10.md "Deploy", 2026-11-14).** B11 (e47e46a): the tools' English keyed in four languages
  (Hear the Mistake, and 12 more places found by a search: Vocal Puzzle, Tuner, Stay in Key, Key Trainer, Daily
  Exercises, Scale Run, Ear → Voice → Ear, Sing It 5 Ways); tt-firsttick reaches the Timing Trainer through Choir World.
  Language from settings: dropped (Profile changes it in place). Merged 3309686, **live dpl_2g7Gq6fiY782p75a2tmokH2dJFLF**.
  Production: `scripts/design-verify/prod10.sh` (the lock; phase 9's and 10's checks, then prod.sh WITH_CHOIR=1),
  all pass after reruns (names and system needed script fixes, f76007f; pageload and tools-shots were Supabase sign-up
  timeouts: three page sign-ups took 2–4 s). Results on review/phase10-prod. Test accounts 0 left, test feedback rows 0.
- **Phase 10 is closed.**

## Scoring accuracy batch (after the redesign; decided in PHASE6.md, not to be done in a redesign phase)

These change scores, so they wait until the redesign is finished (survey items in PHASE6_SURVEY.md "Broken or odd"):
1. **Timing counts a voice that's already sounding.** Karaoke and Performance Director give a note 100 if anything voiced
   arrives in its first 40 %, so a tone held through the whole song is "on time" on every note (steady tone: Timing 100
   with Pitch 0).
2. **Dynamics and Expression on a steady tone.** Emotional Singing's Expression (loudness spread × 250) gives a steady tone
   51; PD's Dynamics ((max − min) / max × 150) gives it 86. Both read the onset, the room and the backing as dynamics.
3. **Karaoke and PD divide note pitch by the wrong count:** `vibratoTolerantCents(buf)` is summed over its own output but
   divided by the buffer's length (Karaoke 14782, PD 23795 on master 6266166). Equal only while the helper returns one
   value per reading.
4. **The two Timing averages:** Karaoke averages Timing over every note (a note not heard is 0), PD over the notes heard,
   with the same formula and the same label.
5. **Rhythm / Entrance & Cutoff latency** (from 4b 2.4, see "Later accuracy item" above): output and input latency land
   in every onset offset as "late".

6. **Expression joins the Skill Profile after its fix** (PHASE7.md decision). *Corrected 2026-11-15:* Emotional
   Singing and Harmony Arena do **not** store `expressionScores`. `recordSkillScore('expression', …)` pushes onto
   `progress.expressionScores`, but `user_progress` has no such column and the progress PATCH keeps only its allow-list,
   silently, so the scores last until the page reloads (SCORING_SURVEY.md item 2). No account had any. Stored from
   release B (migration 0009).

**Survey and decisions (2026-11-15):** design/scoring/SCORING_SURVEY.md measured all six on fixed
stimuli. The decisions are in design/scoring/SCORING.md, "Decisions and release A":
1. **Past scores stay as they are.** Only scores are stored, and production has 12 accounts. The exception is Your
   Choir: item 5's correction applies at playback, past takes included.
2. **Two releases.**
   - **A (no score changes):** the vocal-load outbox (R1), saveProgress back-off and an allow-list guard (R2), item 3.
   - **B:** items 1, 2, 4, 5 and 6 together, with Karaoke's backing clock, Harmony Arena and Rhythm's clock.
   - **The UTC day (R3)** is its own release after B, with its own spec; its migration becomes 0010.
3. **Item 1, the onset rule,** for PD, Karaoke and Harmony Arena's Timing. Before it ships:
   - find PD's extra ~20 ms on the rig (fixed if it's the app's, documented if it's the rig's);
   - add the backing filter, proven on loudlate with 0 of 8 false onsets in both tools.
4. **Item 2, levelShape for both tools.** The dead zone and the 100 point are set from the VocalSet takes: one-level
   real takes ≤ 10, the dynamic stimulus ≥ 85.
5. **Item 4:** every note counts, and a note not heard is 0, in both tools; "How this is measured" says so.
6. **Item 5, the automatic click round trip,** once per device, browser and output device, stored on the device:
   - fallback: the reported values + 50 ms; re-measured on devicechange;
   - a 4 s sheet before a timing tool's first take, and a "Measure speaker delay" row in Profile settings;
   - Rhythm's beats move to the audio clock, with its edge placed as Entrance & Cutoff's;
   - Entrance & Cutoff says the delay is subtracted.
7. **Item 6:** migration 0009 adds `expression_scores`, in release B only (earlier would store today's inflated
   Expression). The profile reads the last 20. Harmony Arena stops recording into Expression. youSeed's Expression is
   reseeded from the new measure.
8. **Safari's latency numbers:** not blocking. Run `latency.js --browsers safari` once remote automation is on.

**Release A is live (2026-11-15): dpl_m7QV3oh9ZRHG6MNiqBcQxfQq6WEb** (master 4de6592; the new rollback target). The
production checks (scripts/scoring-verify/prodA.sh: prod.sh's core suites, the vocal-load suite with the outbox cases,
progresssave, allowlist, and prodE2E, the live outbox end-to-end case) all pass; modecheck and stopcheck timed out
waiting for Supabase sign-up and passed on rerun. scoring/a is deleted.

**Release B is live (2026-11-16): dpl_7n6H9JiTjJzz71wWpw948MUMD4a5** (master 0b2965c; the new rollback target).
Items 1, 2, 4, 5 and 6 (B1–B6), plus the review's two (SCORING.md "Release B review: what B7 and B8 found"):
- **B7:** the ~20 ms after calibration was mostly the synthetic-mic rig's own MediaStream hop, plus three detector
  faults fixed in the shared onset code (pitch onsets placed at the level edge or less the tracker's 30 ms legato lag;
  one edge rule for every tool; only level onsets hold off). On a modelled device (device.js) every timing tool reads
  0 ± 3 ms on time and 150 ± 3 late. The survey rig still reads ~12 points under 100 on time (its hop).
- **B8:** "Erase my progress" erases every score list, best, the session count and the history (vocal-load and XP
  kept), after any save in flight.
- Order on deploy: 0009 applied, then the api function, then the merge; the user ran Vercel.
- Production checks (scripts/scoring-verify/prodB.sh: the device rig, exprtrip, erasecheck, allowlist, prod.sh with the
  choir group, scores/4b/6, shotsB, all on the site) pass after reruns: contrast and shots (sign-up timeouts), batch1
  (two held-tone Karaoke takes ~10 ms apart), warmup-entries (the speaker-delay sheet opened over its takes: the test
  now loads sdRig.js), scores4b (Register Drills and Voice Quality order noise; alone, within the gate). Score changes
  only where B meant them (Rhythm; PD, Karaoke, Emotional Singing). Results on `review/scoringB-prod`.
- **The scoring batch is done.** Next in this line: the UTC day (R3), release C (below).


## Release C, the local day: LIVE 2026-11-17, dpl_9zyqvjdkw6dus1h6mnDm2qru7S9Z (the rollback target)

The day is the device's local date (`localDayOf(ms)` in vocal-load-store.js; every use is listed in design/day/DAY.md).
Vocal-load sessions carry `tzOffsetMin`. Migration 0010 adds `tz_offset_min`, the day CHECK at the offset (or the UTC
rule when null), pruning at day − 2, and `user_progress.day_basis` / `day_basis_since`. The api function takes
tzOffsetMin and since. Rolling back the app leaves the column, the CHECK and the function in place: old clients send no
offset and get the UTC rule.
- **Deploy (2026-11-17):** the user ran `vercel deploy --prod` from day/local before typing "deploy", so the app went
  out first. Migration 0010 and the api function followed about 10 minutes later; in that gap some vocal-load saves
  were refused (the outbox retried them). Then the --no-ff merge 511eeb5 (secret check clean) was pushed.
  apicheck.js confirmed that a checkpoint with tzOffsetMin and one without it both save.
- **Production checks** (scripts/day-verify/prodC.sh; results on `review/dayC-prod`): all pass, including pilot (the
  page-leave save failed only on the local stack) and day.js 111/0 in all three zones and the switch. Reruns: the
  outbox's two-tab lease (2 PUTs once, the session still stored once) and day.js (its local-only guard, now allowing
  the live site). batch3b's Performance Director "feed off vs on" case reads 82 vs 88 on production; release B's build
  fails it the same way, so it is the harness, not C.
- Release note: "Your day now ends at your midnight. On the day of the switch, one day of history may show twice or not
  at all; no streak is lost."
- Next in this line: release D (below).

## Release D, Survey D's fixes: LIVE 2026-11-18, dpl_HNBqZiW6idUPUjFccqbhvLnX8hsm (the rollback target)

Spec, results and the user's review: design/accuracy/RELEASE_D.md (survey: design/accuracy/SURVEY_D.md).
- **D1 Tuner:** the vibrato centre only when `tunerVib.vibratoSure`; the 1.5 s stability window (90 frames) starts
  afresh when the reading switches to the centre. Vibrato 100 % steady, 10–20 ct/s glides 2.7 %/0 %; a ±20 ct wobble
  reads steady 22 % (was 96 %), accepted.
- **D2 Pitch Mountain:** `gliderPitchGuard`, an octave (9–15 st) from the median of the last 5 frames held up to 4
  frames. Octave crashes as few as the survey's hold in total; falling fifth 50 ms; octave leaps +50 ms.
- **D3 the speaker guard: not shipped.** It passed the loop rig and failed on the Mac's own speakers (canceller on:
  the clicks often unheard, music bleed 1.2–10× the click prediction). Reverted (84632db); it comes back as a
  real-device survey, `survey/guard`, design/accuracy/GUARD.md (step 5 of the review).
- **D4 tests:** scores.js launches the fake-mic browser per run and turns the canceller off on both sides; Rhythm's A/A
  range rebaselined to onbeat 90–91, late60 52–56. PD/Karaoke per-note timing and Emotion Mode's take-1 stability move
  by a frame / 77-or-87 between runs: run scores6 with --runs 5 and re-run a tool with 5 runs before calling a diff.
- **Deploy (2026-11-18):** --no-ff merge dc64605, secret check clean; the user's `vercel deploy --prod` (a first
  "Not authorized", then deployed); the site serves master's deploy/index.html byte for byte.
- **Production checks** (scripts/survey-d/prodD.sh: prod.sh core + scores6 ×5; results on `review/accuracyD-prod`):
  all pass. livevq failed once at sign-in ("JWT issued at future", before any app code) and passed re-run. 0 test
  accounts left.
- Queue: Pitch Dragon and the Rift's octave slips (frames lost, not crashes; numbers in RELEASE_D.md D2).

## Release E, the vibrato blend: LIVE 2026-11-22, dpl_12MtZ8zxUpCcdzRBUjBDsQw7osHB (the rollback target)

Spec, results and the user's review: design/accuracy/RELEASE_E.md.
- **The change:** `vibratoTolerantCents`' switch on the vibrato gate is a blend: strength 0–1 from the gate's evidence
  (`vibratoStrength`, `VIB_BLEND`: the depth ramp 8→13 ct carries it; the periodicity edge stays a near-step,
  0.400→0.402, because a wider ramp moved a real VocalSet take by 7 points; the user chose this over cand3). Reading =
  (1−s)·raw + s·centre. The live path (`makeVibratoTolerantLive`: Tuner, Live Feedback, Stay in Key, Pitch Mountain) is
  unchanged. Emotion Mode on the steady stimulus reads 76–79 wherever its take starts (was 77 or 87); scores.js
  expects that (EXPECTED).
- **Deploy (2026-11-22):** --no-ff merge 4da3fe8, secret check clean; the user's `vercel deploy --prod` (a first
  "Not authorized", then deployed); the site serves master's deploy/index.html byte for byte.
- **Production checks** (scripts/accuracy-e/prodE.sh; results on `review/accuracyE-prod`, NOTES.md): all pass after
  reruns. Run 1: stopcheck, live, livevq and scores6 stopped at sign-up ("JWT issued at future", as on D's run);
  scores4b's Register Drills chest on the sharp stimulus differed once. Run 2: those pass but live (Live Feedback pitch
  ct 37 → 40) and scores6 (PD timing on lead 89 → 96, bimodal 86/96), both first measurements and off release E's
  code; run 3: both pass. 0 test accounts left.
- The 2026-11-22 cleanup: ../voxcoach-master-wt removed (nothing in it missing from master).

## Release F, the warm-up: LIVE 2026-11-23, dpl_Ca1xNVr4JqZpFLi5xTqyYcUmZK5h (the rollback target)

Spec, results and the user's review: design/warmup/RELEASE_F.md (the survey: design/warmup/WARMUP.md).
- **The change:** F1 the Vocal Load banner inside the open warm-up; F2 the level-up line names every XP source (first
  bests, scores above average); F3 one warm-up (Coach → Warm-up is the pre-session one; +5 XP once per account and day,
  not a session; Smart Warmup's Play buttons and 20 keys gone); F4 the summary after the exercises; F5 the warm-up
  streak on the server (migration 0011; the gate asks the server first, 1.5 s at most); F6 the streak line's states
  checked (streakline.js).
- **Deploy (2026-11-23):** 0011 applied to production (the only migration pending), the api function deployed,
  roundtrip.js 4/4; --no-ff merge dc3abb2, secret check clean; the user's `vercel deploy --prod` (a first "Not
  authorized", then deployed); the site serves master's deploy/index.html byte for byte.
- **Production checks** (scripts/warmup-verify/prodF.sh, on `review/warmupF-prod`, NOTES.md): all pass after reruns.
  whyline, batch1, batch3c, warmup-entries and live each failed once and passed on the rerun. warmup-tracking's
  timeout repeated: the check's `rearm` moves the warm-up day back and raced a save still in flight (an answer landing
  late put today back); `rearm` now waits out saves in flight (b294585), 28/28 twice. 0 test accounts left.
- Observed, not changed: saveProgress merges each PATCH's answer into progress, so overlapping saves answered out of
  order leave the older values in memory until the next save (every progress field; not new with F).
- **Release G (2026-11-23), not shipping:** the median-of-5 octave hold in Pitch Dragon and the Rift failed its gate
  (design/accuracy/RELEASE_G.md; `accuracy/g` kept as a record). Crediting a reading an octave from the target was
  rejected (a singer really an octave off would score as right).
- Queue: Octave slips in noisy rooms: a short hold can't bridge long slips. The next idea is in the detector itself
  (prefer the octave that continues the last steady pitch when both peaks are close), which touches every tool, so it
  waits.
- **Release H (2026-11-23/24), rolled back:** merged (6bc489f) and deployed as dpl_486d1VkPCWcntBPadLbHLyaMuh39;
  production warmup-tracking timed out twice on H and passed 28/28 on F's deployment in the same run, so the user
  promoted F back (dpl_Ca1xNVr4JqZpFLi5xTqyYcUmZK5h, confirmed with `vercel inspect`). Why: H throws away a read
  whose answer lands after a save went out. wuServerSync's read of /me/progress is one, so the warm-up count decides
  from memory alone, and a warm-up already done today on another device could be counted twice (+5 XP and the
  streak twice). The merge is reverted on master (git revert -m 1 6bc489f) so master matches production. **The
  rollback target stays F, dpl_Ca1xNVr4JqZpFLi5xTqyYcUmZK5h.** H again, with that read merged instead of dropped,
  is on `save/h2` (design/reliability/RELEASE_H.md).
- **Release H2 (2026-11-24/25): dpl_A5EJRUAnPUdykqW7nckBa8957xx3** (replaced by J, 2026-11-28). H's save numbering
  plus wuServerSync's read merged field by field (wuMergeServer) and the vocal-load day read kept when the server's
  is higher (RELEASE_H.md "H2"). Merged --no-ff (fee7bcf), deployed by the user, confirmed with `vercel inspect`
  and a byte comparison. Production checks (review/saveH2-prod, NOTES.md) all pass: pageload, stopcheck and
  outoforder timed out at sign-up once and passed on the rerun (F's deployment in the same run alike); batch3c's
  seed was refused from local midnight to UTC midnight (no `tz_offset_min`, so 0010's CHECK wanted the UTC date) on
  H2 and F alike, fixed test-only (2d626e6, on master as 0b851c6), then 40/40. 0 test accounts left.
  Local-stack checks go through scripts/localBackend.js's slow, shuffled proxy from now on (VOX_SLOW=0 turns it off).
- **Release J (2026-11-28), live: dpl_4gvARESCEVUC1QYcLcWqAkTvHSyv, the rollback target.** A version on the progress
  row (design/reliability/RELEASE_J.md, Survey J's option 2): 0012 (version, last_save_id, recent_save_ids, the
  trigger) applied to production, the api's if_version / 409 with the row deployed (apicheck.js 12/12), save/j merged
  --no-ff (38cecd9), deployed by the user, confirmed with `vercel inspect` and a byte comparison. Production checks
  (review/saveJ-prod, design/reliability/review-j-prod/NOTES.md) all pass after reruns: Survey J's five cases lose
  nothing, the retry +7 / +107, erase then a stale save 10/10, an old-app save (H2's deployment) 6/6, two tabs 7/7.
  bootcheck once 320 ms over, and sign-up not ready in 30 s (`GET /me` 404, as on H2 and F before) four times on
  different checks: each passed on a rerun, J and H2 alternating in the same run. outoforder needed a test-only fix on
  production (its CLI reads, 5-6 s, outlasted the app's 2 s back-off), then 30/30 twice. The test-only changes are on
  review/saveJ-prod, not on master yet. 0 test accounts left.
- **The ME404 fix (2026-11-29), live: the api Edge Function version 11** (no migration, no app change; the app's
  rollback target stays J, dpl_4gvARESCEVUC1QYcLcWqAkTvHSyv). GET /me answered 404 right after sign-up on some days:
  PostgREST refuses a token issued more than 30 s ahead of its own clock ("JWT issued at future", PGRST303) and the
  api mapped every error to 404, so a new user looked signed out (design/reliability/ME404.md). The api's userClient
  now waits and asks again on that refusal only (0.25-2.5 s, 7.75 s in all; supabaseClients.ts fetchSkewRetry).
  Deployed from fix/me404, merged --no-ff (1d7abf5). Production checks (review/me404-prod) all pass on the first run;
  no skew episode happened during them, so the retry wasn't exercised there. **Not covered:** an episode where the
  clocks are more than 30 s plus the 7.75 s window apart; then the user sees what they saw before (signed out until a
  reload). Release K (fix/k) answers that case with 503 and keeps the person signed in. Rollback: deploy the api from
  master before the merge (db945ab). The function logs' "JWT issued at future; retry" lines (each a user it saved):
  scripts/me404/funclogs.sh on review/me404-prod, with a personal access token.
- **Release K (2026-11-29), live: dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62, the app's rollback target; api version 12.**
  /me and /me/progress answer 404 only for a missing row, 401 for a refused sign-in, 503 for a database-side failure,
  the auth server not answering, or "JWT issued at future" past fetchSkewRetry's window; the page keeps the person
  signed in on anything but 401/404, with "Couldn't load your account. Retry" and its own retry, merging what was done
  meanwhile (design/reliability/RELEASE_K.md). Api deployed and checked first (apicheckK 6/6; J unchanged with it),
  merged --no-ff (16759c4), deployed by the user, confirmed with `vercel inspect` and a byte comparison. Production
  checks (review/k-prod, NOTES.md): kcheck's 503 and dropped cases 22/22, 30 sign-ups, common.js signUp, onboard,
  progresssave, roundtrip, outoforder pass; core 21/25 first time, the other four passed on K on a rerun.
  stopcheck failed on K in 3 of 4 runs here (J 0 of 3); settled by STOPCHECK (below): the same on K and J.
- Known flake (STOPCHECK, design/reliability/STOPCHECK.md, 2026-12-01): stopcheck's "vocal load … settled … NOT
  EXPLAINED" on a random tool. A session from the previous case's "starts again" step finishes 5-11 s late, inside the
  next case's window, when one GET /me/vocal-load?day read is slow (5.1 s seen; median ~0.65 s). Production K 2/10 vs
  J 0/10; the same origin K 0/10 vs J 1/10; K and J send identical requests. Rerun it; a test-side fix is in STOPCHECK.md.
  This closes ME404's uncovered case (an episode past 30 s + 7.75 s): now 503, signed in, retried.
- **Release L (2026-12-02), live: dpl_FgrbWzCA54s6zv21jxhp9aShJXFW, the app's rollback target (from 2026-12-03); api
  still version 12.** App only
  (design/reliability/RELEASE_L.md): a Your Choir take exists from the tap on Record, so a stop, a leave or a second tap
  while it starts ends it cleanly (the window stopcheck kept hitting: after Record, before the recorder starts), and a
  start that throws (a damaged take) clears it with `yc_failed`; the vocal-load session is built at most 10 s after it
  starts, from the last good day read's cached sessions when the read hasn't answered (VL_READ_LIMIT.md). Merged
  --no-ff (80bd851), deployed by the user, cv-live IDENTICAL. Production (review/l-prod, NOTES.md): ycprobe's stop
  cases 8/8 on the live page, stopcheck 3/3 (10 min apart), prod.sh core all pass but scores4b and live, which failed
  on the first run and on the rerun, each time on different values in tools L doesn't touch, while K's deployment
  passed both in the same session. **Settled as noise (2026-12-03):** three more runs of each on L and K alternating
  in one session (scripts/release-l/settle.sh; L 5 and K 4 of each with the first ones); real only if a value moves
  the same way in every L run and sits outside every K run: none (scripts/release-l/settle.js; at most 2 of 5 L runs
  for any value). K failed scores4b in 2 of 4 runs and live in 3 of 4 (one of them a timeout) itself. The level of a
  value drifts between sessions on both sides together (Register Coach chest: the local base build reads 67-68 in some
  sessions and 71-72 in others, the site 1 below it either way), so a fixed gate from the local base build false-alarms.
  Per-value tolerances from K's production runs (the site minus base difference, symmetric, never tighter than ±2) do
  not hold: left out one at a time, a K run breaks the other K runs' tolerances on 2-5 values, and even all nine runs
  as A/As leave 1-6 values outside in 7 of 9 (heavy tails: Resonance ripple jumps by up to 54 either way, Voice
  Quality centroid by 6 Hz, Register Drills chest by 6). Not wired into the checks; results on review/l-prod
  (settle-2026-12-02T17-56-56/). Deleted 2026-12-02: fix/l (231dee2, merged) and fix/stopcheck (0a36395, merged with
  fix/l).
- Octave slips: closed (user, 2026-11-30). Survey I's continuity rule gained 13–19% at 10 dB; Survey I2's first peak
  within k of the highest moves right readings an octave up on clean vibrato (k 0.85: 228 frames). No next step.
  (design/accuracy/SURVEY_I.md, SURVEY_I2.md.)

## Production outage 2026-12-13 → 2026-12-18 (the free plan's pause)

- **What happened**: production Supabase (`ccharikhpeqtzpobarxi`) was paused for inactivity: found on 2026-12-13 (API
  NXDOMAIN everywhere, storage `540 Project paused`), CLI status `INACTIVE`. The live page (M) was up but had no backend:
  no sign-in, no saves. Restored by the user on 2026-12-18 (`COMING_UP` → `ACTIVE_HEALTHY` in ~4 min). Note: another
  project with the same name ("Alegra44's Project", `snmojcaktjtpwojkwxba`, ap-south-1) is not VoxCoach's.
- **Check after the restore** (2026-12-18, live page M, api v12; logs scripts/design-verify/logs/outage-2026-12-18T17-43-31):
  system, batch1, batch3c, warmup-tracking, levelup, stopcheck, navcheck pass; bootcheck 8/9 on the first run (a signed-in
  case's splash 6.1 s, the first sign-in after the restore), 9/9 on the rerun. Every test account deleted.
- **Against a repeat**: the keep-alive (below). The real fix is a paid plan (the user's call).

## Production data counts (for the next check to compare)

Counts only. Take them before any test account is made; test accounts are deleted after each check.

| Date (UTC) | auth.users | users | user_progress | feedback | voice_clips | vocal_load_sessions | vocal_load_daily | teacher_* (3 tables) |
|---|---|---|---|---|---|---|---|---|
| 2026-12-18 17:43 | 12 | 12 | 12 | 1 | 0 | 0 | 0 | 0 / 0 / 0 |
| 2026-12-19 20:30 (after N+O's checks) | 12 | 12 | 12 | 1 | 0 | 0 | 0 | — |

## Keep-alive (ops/keepalive, 2026-12-13): a stopgap against the free plan's pause

On 2026-12-13 the production project (`ccharikhpeqtzpobarxi`) was found **paused**: its API address returned NXDOMAIN
everywhere and its storage address answered `540 Project paused`. The free plan pauses a project after a stretch with no
database activity. The real fix is a paid plan (the user's call); until then:

- **What**: `.github/workflows/keepalive.yml`, once a day (06:17 UTC) and by hand (`workflow_dispatch`): one small read
  through PostgREST, `GET <url>/rest/v1/users?select=id&limit=1` with the anon (publishable) key as `apikey`. RLS
  returning no rows is expected: it is still a query on the database.
- **The read must return 0 rows** (user, 2026-12-18). Any row back means RLS on `users` lets the anon key read: a
  **security hole**, not a keep-alive result. The job then exits **3** and prints nothing (no count, no body); a failed
  run with exit code 3 means: stop and tell the user. Checked once by hand before the merge.
- **No key in the repo**: the job checks out only `deploy/index.html` and reads `SUPABASE_URL` and `SUPABASE_ANON_KEY`
  from it at run time (the same values the live page ships), masks the key in the log, so the secret check stays clean.
- **Nothing printed from the answer** (the repo is public, so are its Actions logs): only the HTTP status.
- **A failure fails visibly**: any status but 200, or the values not found in the page, exits 1; GitHub emails the owner
  about a failed scheduled run. A paused project answers no DNS / 540: that fails too, which is the alarm.
- **No new api route.** If a PostgREST read turns out not to count as activity, the next step is a proposal for a
  `/health` route in the api function (one `select 1`), for the next deploy: proposed, not deployed.
- **Known limits**: GitHub disables scheduled workflows in a public repo after 60 days with no repo activity (it emails
  first; re-enable in the Actions tab); the schedule can run late at busy times. Neither matters for a pause that comes
  after days of inactivity.

## Site check (ops/sitecheck, 2026-12-28)

On 2026-12-28 every VoxCoach address on Vercel, release M's (the rollback) included, answered `402 Payment required /
DEPLOYMENT_DISABLED` (first seen 19:38 UTC; it was up on 2026-12-19; when it went down and why aren't known until the user
reads the notice in Vercel). The backend stayed up and the keep-alive kept passing: it only reads the database.

- **What**: a second step in the daily keep-alive job, `scripts/sitecheck.sh`: one GET of the production page. Anything
  but a 200 fails, and so does a 200 whose body isn't the whole of VoxCoach's page (title, the backend's address,
  `</html>`), so a host's error page can't pass. No answer or a 5xx is tried 3 times, 20 s apart. It runs even if the
  database read fails. A failed run emails the owner. `node scripts/sitecheck-test.js` plays the cases.
- **The address is in one place**: the file `PROD_URL` at the repo root. Every production script reads it
  (`$(cat PROD_URL)`, or `require('../prodUrl')` in node); the pinned addresses of old deployments (rollback targets, A/B
  sides) stay written out. A host move is that one line. Scripts on unmerged review/ and survey/ branches still have
  the old address written out.
- Merged 2026-12-30, with the site answering at its new address (`bash scripts/sitecheck.sh` said OK). To run the job by hand:
  `gh workflow run keep-alive`.

## Time zone (user, 2026-12-28)

The user is now on UTC+2 (Africa/Lubumbashi). The 09:00–21:00 window for loud tests (the guard voice session and any other
that plays out loud) is **their local time**: go by the Mac's clock. Times marked IST in older notes are UTC+5:30.

## Moving the front end to Cloudflare Pages: DONE, live since 2026-12-29 (ops/cloudflare, spec 2026-12-28)

**Status: live and checked, 2026-12-30.** https://voxcoach.pages.dev/, the three files byte-identical to master 7c89f90. The api needed no
deploy (it answers any origin).

**Production checks** (`scripts/cloudflare/logs/`, all 25 core suites, over two runs because this Mac lost its connection in both):
- 2026-12-29 (`prod-2026-12-29T12-37-47`): 20 pass. batch1 and batch3c stopped when a database query of the test tools passed its 15 s
  limit twice (queries took 11-15 s; the limit is now 40 s); scores4b, live and livevq didn't run.
- 2026-12-30 (`prod-2026-12-30T11-47-54`): bootcheck, batch1, batch3c and livevq pass. scores4b (2 values) and live (3) were over their gates and
  are **noise by the A/B's rule**: of 266 values none moved the same way in both finished runs on the new address, which rules out
  REAL whatever more rounds would show. Rounds 2 and 3 were lost to the connection. The script had said NOISE without noticing;
  settle.js now refuses a verdict when a run cut short leaves a value open.
  live's comparison side (the same files on this Mac, `livebase.sh`) was tried twice and lost to the connection both times (33% packet loss
  on 2026-12-30, 22:13), so it has no complete run; the rule didn't need it.
- Also accountcheck (sign up, save, sign in from a second browser, read back).
- **Slow starts:** about 1 load in 20 from the user's connection pauses ~3 s while the page downloads (the splash then clears after 5-7 s,
  not 3; one bootcheck case failed on it, 9/9 on the rerun). Seen from this one connection only; not known if Vercel had it too.

**What stayed behind on the old address:** whatever browsers kept under it: Studio and Your Choir takes, Choir Boss progress, settings, the
signed-in session (people sign in again). Accounts, scores and progress are on the server and carry over. Links to the old address are dead.

**Still for the user:** Supabase Auth: Site URL `https://voxcoach.pages.dev`, Redirect URLs `https://voxcoach.pages.dev/**`.

**Status: the user chose Cloudflare Pages (2026-12-29)**, on the free pages.dev address (no custom domain for now), with
Wrangler 4.175.0 (no `cf` CLI). The project exists since 2026-12-29:
`voxcoach`, address **https://voxcoach.pages.dev/**. The user's rules:

- "deploy to Cloudflare", typed by the user, approves two things only: the Pages upload, and the api deploy that adds the new
  address to its allowed origins. **The user runs the upload** as a `!` line; Claude never does.
- If the real address fails a check, there is nothing to roll back to (Vercel is down): fix forward on Cloudflare, and tell
  the user before trying anything beyond that.
- If the old Vercel address ever answers again: tell the user, and propose a one-file page there that sends visitors to the
  new address (and mind the recordings still in browsers under the old one, below).
- The api deploy turned out to have nothing in it: checked 2026-12-29, the live api answers
  `Access-Control-Allow-Origin: *` to voxcoach.pages.dev, the Vercel address and any other. Not deployed unless the user
  asks for a real list.
 The user's spec (2026-12-28), as given: deploy/ uploaded as-is with `wrangler pages deploy` (no build
step); anything in vercel.json ported to `_headers`/`_redirects`; PROD_URL switched; the new address added to the api's
allowed origins and to Supabase Auth's Site URL and redirect URLs; list what users will see and anything else tied to
the old address; the user's steps as `!` lines; checked locally with `wrangler pages dev` (bootcheck and the core suite,
local stack). Reason: Vercel's Hobby plan is non-commercial only, and VoxCoach is meant to charge.

**What the repo and the services showed (this changes the spec in four places):**

1. **deploy/ must not be uploaded as the folder on this Mac.** It holds two untracked things: `.env.local` (a
   VERCEL_OIDC_TOKEN, written by the Vercel CLI) and `.vercel/`. Vercel's CLI leaves them out; **Wrangler doesn't** (4.175.0
   skips only `_worker.js _redirects _headers _routes.json functions .DS_Store node_modules .git .wrangler`), so they'd be
   public. `scripts/cloudflare/deploy.sh` uploads the files **git tracks** in deploy/ at a commit, from a clean temporary
   folder, unchanged, and refuses if any name isn't on its list.
2. **No vercel.json, so nothing to port**: no `_headers`, no `_redirects`. Pages' defaults match what the app relied on:
   HTTPS (the mic needs it), `Cache-Control: public, max-age=0, must-revalidate` with an ETag (a deploy is seen on the next
   load). Pages adds `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. One
   difference, left as it is: an address that doesn't exist (`/abc`) shows the app instead of a 404 (a `404.html` would
   change that).
3. **No api deploy**: the api answers any origin (`Access-Control-Allow-Origin: *`, `_shared/cors.ts`): there is no list of
   allowed origins. The api only names the site in `APP_URL` (billing.ts), for the payment pages: when billing is
   built, set the secret to the new address (PADDLE.md).
4. **Auth sends no links today**: production confirms sign-ups by itself (`mailer_autoconfirm: true`, no email), only email and
   password are on, and the app has no reset-password page. So sign-in works at the new address whatever the dashboard
   says; the fields below matter for emails sent from the dashboard (recovery, invites) and for later features.

**Also know:** Cloudflare's own docs now recommend Workers Static Assets over Pages for *new* static sites. Pages is still
supported, and its requests for static files are free and unlimited; the switch later would be another address unless there
is a custom domain by then. A Direct Upload project can't be changed to Git deploys later. Limits (25 MiB a file, 20,000
files) are far off: 3 files, 2 MB.

**What users will see**

- A new address: `https://voxcoach.pages.dev/` if the name is free; otherwise Cloudflare adds a few characters. Bookmarks
  and home-screen icons keep the old one, which can't send people on while Vercel has it disabled.
- They sign in again, and allow the microphone again.
- **Recordings and other things kept only in the browser don't come along** (storage is per address). The account's data
  (scores, progress, streak, readiness) is on the server and is unaffected. Left behind at the old address:

  | Storage key | What it is | Lost? |
  |---|---|---|
  | `studioTakes:<user>` | Studio's takes (up to 3) | **yes** |
  | `yourChoirTakes` | Your Choir recordings | **yes** |
  | `harmonyMemoryBest`, `choirChallengeBest`, `rehearsalPasses` | Harmony Memory stages; Boss, Chaos, Ladder; play-throughs | stage and boss progress **yes**; the readiness built from it is in the account |
  | the vocal-load outbox | sessions sung but not yet sent (dropped after 35 h anyway) | only if unsent at the time |
  | `vcSpeakerDelay` | the measured speaker delay | measured again |
  | `warmup:<user>:<day>`, the vocal-load break notes | today's warm-up done, dismissed notes | asked again that day |
  | `theme`, `language`, `playbackVolume`, `cwHearMe` | settings | set again |

  While the old address answers 402, nobody can get at these. If it comes back (even briefly), they are still in each
  browser: tell users to save what they want first. A copy-over page would be its own piece of work: not built.

**Tied to the old address, elsewhere:** `PROD_URL` (one line); BACKEND.md's deploy paragraph and this file's deploy line
(update at the move); the rollback targets (N+O dpl_C6WmUXHwet7G5343kQ6bbqJDNrtX and M are Vercel deployments: at Cloudflare
rollback starts from zero, so the first upload has none but Vercel's); PREV_SITE in prod.sh's A/B (serve the previous
commit's files, or use the previous Pages deployment's own address); scripts on unmerged review/ and survey/ branches;
prod.sh's 60 s pauses were for Vercel's bot challenge (whether Cloudflare challenges headless runs isn't known yet).
Old Pages deployments are kept: the 100 newest, always.

**The steps, in order**

1. The user creates a free account at https://dash.cloudflare.com/sign-up and confirms the email. No card, no domain.
2. The user logs this Mac in (a browser opens: Allow): `! npx --yes wrangler@4.175.0 login`
3. Then:
   a. Claude: `npx --yes wrangler@4.175.0 pages project create voxcoach --production-branch master` (DONE
      2026-12-29, with `--force`: run by an AI agent, Wrangler otherwise turns a NEW Pages project into a Workers one; an
      existing project is left alone, so uploads need no `--force`);
   b. **the user** types "deploy to Cloudflare" and runs the upload line (master's deploy/):
      `! bash /Users/alegramusenge/Documents/voxcoach-cloudflare/scripts/cloudflare/deploy.sh go`
      (another project name: `PROJECT=<name>` before `bash`);
   c. the user sets the Supabase fields (step 4), with the real address;
   d. PROD_URL changed to that address on this branch (not before: until the project exists, that name may be somebody
      else's site, and the production scripts sign accounts up on it);
   e. the production checks on the real address: sitecheck.sh, bootcheck, the core suite (production backend);
   f. the host, address and deploy line updated here and in BACKEND.md, with what stayed behind on the old address; merge
      ops/sitecheck and this branch, push, run the keep-alive job once by hand.
4. In the Supabase dashboard, project `ccharikhpeqtzpobarxi`: **Authentication → URL Configuration**
   (https://supabase.com/dashboard/project/ccharikhpeqtzpobarxi/auth/url-configuration):

   | Field | Value (with the real address from step 3a) |
   |---|---|
   | Site URL | `https://voxcoach.pages.dev` |
   | Redirect URLs (Add URL) | `https://voxcoach.pages.dev/**` |

   Leave any old Vercel entry in Redirect URLs until the old address is given up. Not `*.pages.dev`: that is everybody's.

**The files:** `scripts/cloudflare/stage.sh` (the clean folder), `deploy.sh` (dry run unless `go`), `localcheck.sh` (the check
below). **Check** (local, 2026-12-28): Results below.

**Results** (master 7c89f90's deploy/ served by `wrangler pages dev`, wrangler 4.175.0, the local Supabase stack behind it;
logs, not in git: `scripts/cloudflare/logs/2026-12-28T19-50-01/`)

- `localcheck.sh http`: 13/13. The page and its two scripts are byte for byte git's, with the right types and revalidated on
  every load; `.env.local`, `.vercel` and `.gitignore` aren't served; sitecheck.sh passes on it.
- `localcheck.sh core`: **24 of 25 suites pass** (bootcheck and modecheck in Chromium, WebKit and Firefox included; none
  needed a second run). **scores4b failed, and its A/B says NOISE**: 4 values, all in Emotion Mode's steady take
  (dynamic range and pitch stability, a few points). Same files on a plain server, alternating, 3 runs each: Wrangler
  failed 2 of 3, the plain server 1 of 3, on different values each time; 266 values compared, 0 moved the same way in
  every run.
- 5 h in all (19:50–00:49 UTC), 2 h 17 min of it the A/B.
- Not covered: Cloudflare's real network (its bot challenge, its HTTPS, the real address). Step 3e checks that after the upload.

## Waiting on the user (don't start without a go-ahead)

- **Billing: decided by the user, 2026-12-29.**
  - **Payments: Paddle (Paddle Billing)**, paid out to the user's Indian bank account. Not Stripe. Paddle doesn't support the DR
    Congo, for sellers or buyers.
  - **Supabase Pro** when plans go on sale; the keep-alive until then.
  - **Day 21: unchanged.** After the 21 days only subscribers use the paid tools, with the "not on sale yet" message until
    payments open.
  - The spec is `design/billing/PADDLE.md` on `spec/paddle` (it replaces STRIPE.md); drafts of the Terms, Privacy and Refund pages
    and the pricing page's list are in `design/legal/` on `docs/legal`. **No billing code until the user has reviewed the spec.**
  - Payments are still simulated. Billing columns and `trial_start_date` are server-only (migrations 0006 and 0007, live), so
    `billing.ts` must write them with `serviceClient()`. `email`/`created_at` are still user-writable (logged, non-blocking).
- **Register Coach follow-ups:** Bridge lane jitter at ±100 ct vibrato (11% of frames), and Safari/mobile testing of
  the unprocessed mic. That path has only been verified on desktop Chrome.
- **`recordActivity()` race:** it checks `profile` but not `progress`, so an exercise started during sign-in can
  drop one XP tick. The user said not to fix it yet.
- **Vocal Puzzle** isn't wired into Vocal Load (it never reads the mic). The user still has to decide.
- **Your Choir** has a ~67 ms take latency. A round-trip calibration step is wanted before it's marketed seriously.
- Choir World rehearsal view isn't plan-gated (gating deferred).
- Five pre-Choir-World test accounts (voxcoach-e2etest / smoketest / e2e / monday-readiness, Sept 11–18) are still in
  the production DB. The user hasn't said to delete them.

## Done and live (for reference)

Choir World 2.0 phases 1–10 · Voice Quality phase 1 (power-weighted brightness) · Register Coach vibrato fix
(one unprocessed register stream) · Vocal Load Dosimetry phases 1–3c (budget = active singing time, 6800 load-s:
closed, never reopen) · saved range after reload · Glider NaN / take-off · Entrance Trainer first tick ·
billing columns server-only · vibrato tolerance in pitch graders.

## Setting up the Mac (things that are not in git)

1. **Clone and install**
   `git clone https://github.com/Alegra44/vox-app.git && cd vox-app && npm ci && npx playwright install chromium`
   This brings in Playwright, the Supabase CLI, the Vercel CLI and PGlite as devDependencies.

2. **Python for the test scripts.** Use Python 3.11+ in a venv, so `python` (which the scripts call by that name)
   resolves on macOS:
   `python3 -m venv .venv && source .venv/bin/activate && pip install numpy imageio-ffmpeg`
   Activate the venv before running any vq-verify script.

3. **Test data folder.** Every verify script keeps its test data (recordings, built stimuli, scratch copies) in
   `~/VoxCoachTestData`, or wherever `VOXCOACH_TESTDATA` points (`scripts/testdata.js`; `gatestim.py` reads the same
   variable). Not `$TMPDIR`: macOS clears it of files not used for a few days, and on 2026-10-06 it deleted the
   VocalSet clips and the noise stimuli overnight. Only the test-account ledgers stay in `$TMPDIR` (they're meant to be
   short-lived).

4. **Supabase CLI link.** Needed by `testAccounts.js` (`npx supabase db query --linked`), migrations and function
   deploys:
   `npx supabase login` (opens the browser), then `npx supabase link --project-ref ccharikhpeqtzpobarxi`
   (it asks for the database password, which lives in the Supabase dashboard). This writes `supabase/.temp/`, which
   is gitignored.

5. **Cloudflare login (for deploys).** `npx --yes wrangler@4.175.0 login`. The Pages project is `voxcoach`.

6. **Edge-function env (only for local `supabase functions serve`).** Copy `supabase/functions/.env.example` to
   `supabase/functions/.env` and fill it in. Real secrets live in Supabase (`npx supabase secrets list`). Stripe
   secrets aren't set yet.

7. **Test recordings (VocalSet and the noise stimuli).** About 620 MB, all regenerable, nothing committed. With the
   venv active: `python scripts/vq-verify/fetchdata.py` fetches the 18 VocalSet clips the scripts use (Hugging Face
   mirror `Bill13579/vocalset-mirror`, CC BY 4.0, by row, label checked) and the public-domain sources of the noise
   recordings (LibriVox, archive.org), cut with ffmpeg into `gate/real-*.wav`. Then `python
   scripts/vq-verify/gatestim.py` builds noisegate's stimuli (it needs vibfix's `stim-S1.wav`: run vibfix once first);
   vibfix builds its own.

8. **Local database (Supabase on Colima), since 2026-11-16.** Database changes are checked here first, never on
   production before their deploy. Installed with `brew install colima docker` (both stay installed).
   - **Start:** `colima start --memory 6 --cpu 4 --disk 40` (this Mac has 16 GB; use `--memory 4` on an 8 GB machine),
     then `npx supabase start` from the repo. The first start pulls the images (a few GB, ~10 min). It applies every
     migration in `supabase/migrations` to an empty database and serves the api Edge Function from
     `supabase/functions` at http://127.0.0.1:54321/functions/v1/api. `npx supabase status` prints the URLs and keys.
   - **Stop:** `npx supabase stop` (the data is kept in Docker volumes), then `colima stop`. Nothing keeps running.
   - **Reset the local database:** `npx supabase db reset --local` reapplies every migration to an empty database.
     `--version 0009` stops at that migration, and `npx supabase migration up --local` applies the rest (that is how
     `scripts/day-verify/migration.js` checks 0010 on old rows).
   - **Running a check against it:** `VOX_BACKEND=local NODE_OPTIONS="--require $PWD/scripts/localBackend.js" node
     scripts/…`. The browser's requests for the production project go to the local stack, the production host
     resolves to nowhere, Node's fetch is rewritten, and `testAccounts.js` queries `--local`. It refuses to run when
     the stack is down. `scripts/day-verify/checksC.sh` sets this for every step. Without `VOX_BACKEND=local` a
     script runs against production as before.
   - **SQL by hand:** `npx supabase db query --local "…"`, or
     `docker exec -i supabase_db_voxcoach-app psql -U postgres` (several statements in one session).

9. **Git hooks: the secret check before every push.** `scripts/hooks/pre-push` runs the secret check
   (scripts/secretcheck.sh's patterns) on what a push sends and refuses it on any hit, printing file and line, never
   the value. A fresh clone needs it switched on again: `git config core.hooksPath scripts/hooks`. **`--no-verify` is
   never used**: a refused push means the commit is rewritten without the secret. This Mac has `core.fileMode false`,
   so a new script's executable bit goes in with `git update-index --chmod=+x <file>`.

10. **Claude Code memory.** Claude's notes were stored on the Windows machine and won't come along. This file
   replaces them. On the Mac, ask Claude to read `HANDOFF.md` and `CHOIR_WORLD_ROADMAP.md` first.
