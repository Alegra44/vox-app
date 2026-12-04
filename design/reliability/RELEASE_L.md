# Release L: a stopped Your Choir take stops; a time limit on the vocal-load start

App only (deploy/index.html). No api, no database. Branch `fix/l` from master, with `fix/stopcheck` merged in first
(--no-ff) so every check here runs with the fixed stopcheck (design/reliability/STOPCHECK.md).

## The step, verbatim (2026-12-01)

> Good catch on Your Choir, and the right call not to merge. Decision: option 1, shipped soon as release L (app only): the Your Choir fix plus the vocal-load time limit. It does not wait for the speaker guard. Silent, AC power, run lock and time limits on.
>
> 0. Move VL_READ_LIMIT.md and vlcheck.js out of the scratchpad into the repo now (on the branch below); /private/tmp can be cleared.
>
> 1. Branch fix/l from master. Merge fix/stopcheck into it first (--no-ff), so every check here runs with the fixed stopcheck. Write design/reliability/RELEASE_L.md (both parts below, with this step verbatim) and commit it before any code.
>
> 2. PART 1: A STOPPED YOUR CHOIR TAKE STOPS. A take is one take from the tap on Record: a stop, a leave or a second tap at any point while it is starting ends it cleanly. Studio's Record (studioRecordBtn: the gen check and stopSoon in onStart) is the model.
> - In ycRecord's onStart: if the take was stopped (rec.cancelled, or yourChoir.recording isn't rec), stop the recorder and return; the choir never starts.
> - In the start chain, after await playChoir: if stopped meanwhile, schedule nothing more (no count-in, no other parts' takes, no ycRecTick).
> - After the loop that decodes the other parts' takes: check startGen again (leaving while they decode currently still starts the take).
> - A second tap on Record while the first take is still starting (initAudio, sdGate, the decodes; yourChoir.recording is still null then) must not start a second take.
> - Checks (extend ycprobe.js): a stop and a leave in each window (during the decodes, after Record before the recorder starts, during playChoir's await), plus a double tap. Each: within 1 s no recorder recording, no choir or take source playing, the vocal-load session ended, the "nothing was saved" status, nothing saved. Say which window stopcheck was hitting. A normal take still records, saves and plays back; the Your Choir and choir checks equal to master.
> - Audit, report only: any other tool where a stop can arrive before its recorder or session exists and get lost the same way. Fix it here only if it's the same small pattern; otherwise list it.
>
> 3. PART 2: THE VOCAL-LOAD TIME LIMIT, as specified in step 2 of my last prompt (checks a-d), on the same branch.
>
> 4. Full local run, slow proxy on: stopcheck (fixed) 10 times, must be 10/10; plus batch1, batch3c, the vocal-load checks, warm-up entries, bootcheck, house, scores4b, live and the choir scripts, against master's numbers. Known flakes rerun once. Stop the local stack after.
>
> 5. Secret check, push fix/l. REPORT with the numbers and a deploy plan (app only: what runs on production after, and the rollback: dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62). Don't merge to master, don't deploy: I'll give the deploy step after reading the report.

## Part 1: a stopped Your Choir take stops

### What happens today (STOPCHECK, scripts/stopcheck/ycprobe.js)

`ycRecord(part)` goes: `initAudio` → `sdGate` (the speaker-delay sheet) → decode the other parts' takes →
`yourChoir.recording = rec` → `singingSession(...)` → `recordShortClip(..., onStart)`; `onStart` (the recorder's
`start` event) starts `playChoir` and, once it resolves, the count-in, the other parts' takes and `ycRecTick`.
`ycStop()` only acts once `yourChoir.recording` is set, and then only sets `rec.cancelled` and stops a recorder that
already exists. So:

- **Before `yourChoir.recording` is set** (initAudio, sdGate, the decodes): Stop does nothing; leaving bumps `startGen`,
  which is checked after initAudio and sdGate but not after the decodes, so leaving while they decode still starts the
  take. A second tap starts a second take (the guard is `yourChoir.recording`, still null).
- **After it is set, before the recorder starts**: Stop or leaving sets `rec.cancelled` and nothing else. `onStart` never
  looks at it: the whole song is recorded, the choir plays, the mic feeds the vocal load (the session's condition is
  still true: no recorder yet, then a running one), and the take is thrown away as cancelled only at the end.
- **During `playChoir`'s await**: Stop stops the recorder, but the chain then schedules the count-in, the other parts'
  takes and `ycRecTick` anyway (the takes and the count-in play into a stopped take until `stopChoir`).

### The change (deploy/index.html only), modelled on Studio's Record

1. **A take exists from the tap.** `ycRecord` creates `rec` at once and keeps it in `yourChoir.starting` until it
   becomes `yourChoir.recording` (where it does today, so the busy state, the view and the vocal-load session start
   where they do now). `stopped()` = `rec.cancelled`, or `startGen` moved, or (after promotion) `yourChoir.recording`
   isn't `rec`.
2. **Every await in the start checks it**: after initAudio, sdGate and the decode loop (new). A stopped start clears
   `yourChoir.starting` and returns; it doesn't overwrite the status.
3. **A second tap** while `yourChoir.starting` or `yourChoir.recording` is set returns (no second take).
4. **Stop and leave while starting**: `ycStop()` (Stop, the Choir stop button, leaving through `ycCancelAll`, losing
   Choir World access) sets `rec.cancelled` on the starting take, clears `yourChoir.starting`, shows
   `yc_cancelled` ("Recording stopped — nothing was saved.") and re-renders.
5. **onStart**: if `stopped()`, stop the recorder and return: the choir never starts. The main path then sees
   `rec.cancelled` and finishes as a cancelled take (status, nothing saved), as today.
6. **After `await playChoir`**: if `stopped()`, schedule nothing more; the main path's `stopChoir` silences what
   playChoir scheduled.
7. **The vocal-load session's condition** gains `!rec.cancelled`, so it ends on the stop, not when the recorder's
   `stop` event arrives.

Unchanged: a take that isn't stopped (same calls, same order, same timing); the view's busy state; recordShortClip.

### Checks (scripts/stopcheck/ycprobe.js, extended; local stack, slow proxy on)

Windows, each held open on purpose so the stop lands in it:
- **decodes**: another part's take exists; `audioCtx.decodeAudioData` is held 2 s;
- **before the recorder starts**: the recorder's `start` (so `onStart`) is held 1.5 s;
- **playChoir's await**: `playChoir` is held 1.5 s before it schedules.

In each, a **stop** (the Stop button) and a **leave** (stopAllActiveSessions, as stopcheck does), plus a **double tap**
on Record. Each, 1 s after: no MediaRecorder recording, no choir oscillator or take source playing, the vocal-load
session ended (`vlRun` null or ending), the status `yc_cancelled`, no take saved (localStorage and memory), and (double
tap) one take started. Master's numbers for the same cases, for contrast. The window stopcheck's "starts again" step
hits is recorded (the state at its stopAllActiveSessions). A normal take records, saves and plays back. The Your Choir
and choir scripts (scripts/choir-verify, design-verify's choir checks): equal to master.

### Audit (report only)

Every other tool that starts a recorder or session after an await: can a stop arrive before it exists and be lost the
same way? Fixed here only when it is the same small pattern; otherwise listed in the report.

## Part 2: a time limit on the vocal-load start

As specified in STOPCHECK.md ("Step 2", part 2, verbatim there); the design is design/reliability/VL_READ_LIMIT.md,
its checks scripts/vl-read-limit/.

## Part 3: the full local run

stopcheck (fixed) 10 times (must be 10/10); batch1, batch3c, the vocal-load checks, warm-up entries, bootcheck, house,
scores4b, live and the choir scripts, against master's numbers in the same session. Known flakes rerun once.

## Results (2026-12-01/02, local stack, slow proxy on; logs scripts/release-l/logs/, choir: scripts/choir-verify/logs/regress-2026-12-01T*)

- Part 1, ycprobe --cases: branch 7/7 stop cases (decodes / before the recorder / playChoir's await × stop, leave; a
  double tap), master 0/7. stopcheck's "starts again" step hits **after Record, before the recorder starts** (5/5,
  2-32 ms after the tap). A normal take records (count-in once, 40 oscillators, vocal load on), saves, plays back.
- Part 2, vlcheck: branch a, b, c, c2 all pass (17/0); master case a loses the session (no outbox entry, no row).
- stopcheck (fixed): branch **10/10**; master 0/2 (only Your Choir take's two cases).
- Pairs, master → branch: batch1 112/0 → 112/0; batch2 149/1 → 150/0 (master's miss again on rerun: the gauge read 3 s
  in, before the slow proxy's day read); batch3a 169/0 → 168/1, rerun 169/0 (the same timing miss); batch3b 179/0 =;
  batch3c 40/0 =; verify 118/0 =; outbox 40/0 =; hearme equal (+66.31 / +66.36 over 26.7 s); warmup-entries 52/0 =;
  bootcheck 9/0 =; persist: the script's own TypeError (line 128) on both; pilot 28/3 on both (same three).
- house --base master 1051/0. live: 2 values moved (Live Feedback sharp), rerun PASS. scores4b: 1 moved (Register Drills
  chest), rerun 6 others moved (VQ brightness, Mirror note 2, Register Drills chest in the other direction); A/A
  (master vs master, registerdrills, voicequality, mirror) clean this time. Neither tool's code differs.
- Choir gate (choirregress working master, 126 runs, all exit 0): 19/21 pass; p5 1 moved → rerun pass; p7 4 moved →
  rerun 4 others moved; p7 A/A (master vs master) also moves (timing 11 → 21 ms): p7's values are noise.

## The fix before deploy (2026-12-02, review of the report)

The review found that ycRecord's start could throw with `yourChoir.starting` still set: `ycDecode` rejects on a damaged
take (`atob` throws, or `decodeAudioData` rejects), and then every Record tap returned early until a Stop or a leave.
The start phase (initAudio through the decode loop) is now inside one `try`: any error logs, shows `yc_failed` (unless
the take was already stopped, whose status is ycStop's), and clears `starting` (`quit()`). A take that doesn't throw is
unchanged (same calls, same order; the takes are still read after sdGate).

- ycprobe --cases, new case "a damaged take": a damaged Soprano take (once garbage audio, once broken base64), Record twice:
  each shows `yc_failed` ("Recording isn’t available — check microphone access."), `starting` and `recording` clear, no recorder started; the take deleted, Record records (count-in
  once, the choir sounding, vocal load on) and saves. Branch **8/8** + the normal take (logs fix1-2026-12-02T06-06-46,
  yc-fixprobe-*). Master 0/8: there a damaged take fails with no status at all.
- stopcheck (fixed) ×3 on the local stack (slow proxy on): **3/3** (fix1-2026-12-02T06-06-46).
- The probe's choir-oscillator count now counts only oscillators still sounding: a take that runs to its natural end
  leaves its ended oscillators in `choirActiveOscillators` (stopChoir isn't called once choirIsPlaying is already false;
  master the same, nothing audible), which the new case's full take left behind for the steps after it.
- scripts/hooks/pre-push: the secret check as a pre-push hook (`git config core.hooksPath scripts/hooks`); it refused a
  planted fake key (and a `.env` file) on a throwaway branch, pushing to a local bare repo, printing file:line only.

## Follow-ups

- **A proper message for a damaged take** (user, 2026-12-02; branch fix/yc-msg from master, ships with the next
  release, no deploy). When decoding another part's take fails (`atob` throws or `decodeAudioData` rejects), the status
  names that part; any other start failure keeps `yc_failed`. New key `yc_take_damaged_tpl` ({part} = `partName(part)`):
  en "The {part} take can't be played. Delete it and record it again." · fr "La prise {part} est illisible.
  Supprimez-la et enregistrez-la à nouveau." · es "La toma de {part} no se puede reproducir. Bórrala y grábala de
  nuevo." · tr "{part} kaydı oynatılamıyor. Silip yeniden kaydedin." Checked against HOUSE_LIGHTS.md §7 (what happened,
  then what to do; no banned words; en, fr, es, tr together). ycprobe's damaged-take case asserts the text in all four
  languages.
