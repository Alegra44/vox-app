# The speaker guard, again: a real-device survey

Branch `survey/guard` from master (b08a3ca, release D live). No app changes yet. Release D's D3 (the guard) passed the
loop rig and failed on this Mac's own speakers; it was reverted (RELEASE_D.md, "Review and deploy"). The step, from the
user's review of 2026-11-18 (also in design/accuracy/RELEASE_D.md), verbatim:

> 5. THEN THE GUARD AGAIN, AS A REAL-DEVICE SURVEY (no app changes yet). Branch survey/guard from master. Save this step as design/accuracy/GUARD.md and commit it first. It plays sound out loud: only between 09:00 and 21:00 my time, and tell me before each loud part.
> a) Release B's speaker-delay sheet on this Mac with the echo canceller on: 10 runs at 50% volume and 10 at 100%. How often it hears the clicks, and what it reads against a reference taken with the canceller off. If it often misses them, try a short chirp or a held chord for the measurement, and a separate canceller-off stream used only for those 4 seconds, and compare.
> b) The guard on this Mac's speakers, canceller on, nobody singing, at 50% and 100%: your held chord plus a cautious default together, and learning during the lead-in made robust (a low quantile of the lead-in, with a cap so an early singer can't raise it much). Pass: nothing credited in Entrance & Cutoff, Rhythm, Harmony Arena and Harmony Memory.
> c) A real voice that isn't the Mac's own output: tell me which VocalSet file to put on my phone and when to play it next to the Mac (or I'll sing). Pass: each approach scores that voice within ±3 of the same recording with headphones on the Mac.
> Write the numbers in GUARD.md with your recommendation and its effort. Secret check, push survey/guard. REPORT, then stop.

Standing rules from the same message: AC power, the run lock and time limits on.

## How it's measured

Scripts in scripts/guard-verify/ (on this branch); the approaches live in a local scratch build, `scratch/guard`
(master + D3's output bus and guard, never pushed), switched per page by `window.__guard`; no app change on this branch.

- **a, `sdreal.js`:** release B's own `sdMeasure` ×10 per volume with the canceller on (the app's stream) and ×5 on a
  page whose mic has the canceller off (the reference); then three probes ×10 each, on the app's stream and on a
  separate canceller-off stream opened for that measurement only: the 2 ms click, a 20 ms chirp (0.5–6 kHz), a held
  chord (0.3 s, C major). Per run: how many it hears, the delay, and the gain (output → mic amplitude).
- **b, `guardreal.js --real`:** per page the scratch build's measurement (clicks, then three held chords: the chord's gain),
  stored as the app stores it, then the tool, nobody singing, at 50 % and 100 %:
  - `off`: no guard, the control (what the room's bleed credits);
  - `chord`: the chord's gain, the larger of it and a cautious default (`--def`);
  - `leadin`: learned in the take's lead-in (the count-in, with a pad of the first chord added so there's a sustained
    sound; Arena gets a 4-beat lead-in it doesn't have now): mic ÷ the output one delay earlier over 100 ms blocks, the
    20 % quantile, at most a cap (`--cap`); none learned → the default.
  The lead-in pad and Arena's lead-in are app behaviour changes the leadin approach needs; they're in the scratch build
  only. Checked silently on the loop rig first (−10 and 0 dB): `off` credits Entrance and Cutoff 8/8, Arena 94–95 %, Rhythm
  8/8; `chord` and `leadin` 0 in every tool (learned 0.26–0.31 against a true 0.3; capped at 0.6 at 0 dB).
- **c, `phonetrack.py` + `guardvoice.js`:** the phone plays a track built from VocalSet straight-625.wav (its steadiest
  1.6 s, ~A4, pitched to each note and looped): per tool a 2 kHz sync beep, then the voice on that tool's timeline (the
  Alto part for Entrance & Cutoff, Memory and Arena; 8 onsets for Rhythm). The script hears the beep on the app's mic path
  and starts the tool so its timeline lines up with the voice (a fixed delay stored in every condition, so only the guard
  differs). Headphones file (1 pass, guard off): the reference. Speakers file (4 passes): chord and leadin at 50 % and
  100 %. Pass: each within ±3 of the headphones pass. Checked silently (the track fed in as the mic): Entrance 8/8 acc 96,
  Cutoff 8/8 acc 92, Arena 98 %, Memory 8/8 100, Rhythm 8/8 acc 99; the beep found within 7 ms.

## Results

### a. The sheet on this Mac (2026-11-19 09:01–09:11, quiet room; `guard/sdreal.json`, `guard/sdreal.log`)

| volume | reference, canceller off | sheet, canceller on (×10) |
|---|---|---|
| 50 % | ok 5/5, 108 ms (10/10 clicks heard) | ok **3/10**, clicks heard 0/5/0/2/1/3/4/5/0/2 of 10, 97 ms when ok |
| 100 % | ok 5/5, 109 ms | ok **2/10**, heard 8/5/0/0/0/0/0/0/0/0, 98 ms when ok |

The probes (heard of 10, chord of 6; median delay; gain = recorded ÷ sent amplitude):

| probe | stream | 50 % | 100 % |
|---|---|---|---|
| click | app's (canceller on) | 0–5 heard, 97 ms, gain 0.04 | 0 heard |
| chirp | app's | 0–3 heard, gain 0.03 | 0–1 heard |
| chord | app's | **0** | 1 run of 10 (a false 0 ms) |
| click | separate, canceller off | 10/10 every run, 76 ms, gain 0.28 | 10/10, 80 ms, gain 1.58 |
| chirp | separate, canceller off | 10/10, 76 ms, gain 0.14 | 10/10, 80 ms, gain 0.63 |
| chord | separate, canceller off | 6/6, 86 ms, gain **0.125** | 6/6, 89 ms, gain **0.58** |

- With the canceller on, as the app asks, Chrome's echo canceller removes the sheet's own clicks most of the time: the
  sheet stores a measured delay in 3 and 2 runs of 10 (the estimate otherwise), 11 ms shorter than the reference when it
  does. The chirp and the held chord do no better on that stream: the canceller removes what the page itself plays.
- A separate canceller-off stream, opened only for the measurement, hears every probe in every run, with a steady gain
  (±2 %). Its delay is 20–30 ms shorter than the reference's: a different capture path, so a delay from it can't be stored
  for the app's stream as it is.
- So the room's coupling (output → mic before the canceller) is 0.125 at 50 % and 0.58 at 100 % for a held chord. Part b
  uses a default of 0.3 and a cap of 0.6 (the 100 % chord gain: the most the bleed can be).

### b. The approaches, nobody singing (09:12–10:02; `guard/guardreal-app.*`, `guard/guardreal-aecoff.*`)

Each cell: run 1, run 2 (credited of 8; Arena: its overall accuracy). Pass: nothing credited.

| volume | approach | Entrance | Cutoff | Memory | Rhythm | Arena |
|---|---|---|---|---|---|---|
| 50 % | off (control) | 4, 7 | 4, 4 | 1, 0 | 0, 0 | 12 %, 20 % |
| 50 % | chord (app stream; default 0.3) | **0, 0** | **0, 0** | **0, 0** | **0, 0** | 17 %, 2 % |
| 50 % | chord, gain from a canceller-off stream | **0, 0** | **0, 0** | **0, 0** | **0, 0** | 1 %, 5 % |
| 50 % | leadin | 5, 4 | 5, 6 | 0, 0 | 0, 0 | 17 %, 21 % |
| 100 % | off (control) | 8, 7 | 7, 5 | 0, 0 | 2, 3 | 20 %, 45 % |
| 100 % | chord (app stream) | **0, 0** | **0, 0** | **0, 0** | 0, **1** | 34 %, 22 % |
| 100 % | chord, canceller-off stream | **0, 0** | **0, 0** | **0, 0** | **0, 0** | 18 %, 51 % |
| 100 % | leadin | 5, 4 | 7, 4 | 0, 0 | 0, 0 | 35 %, 31 % |

- **The bleed is real through the canceller:** with no guard the music alone is credited as entrances and cutoffs (up to
  8/8), Rhythm onsets at 100 % (2–3/8) and 12–45 % in Arena.
- **chord** stops it in Entrance & Cutoff and Memory. On the app's stream the chord is never heard (part a), so it runs on
  the default 0.3, which let 1 Rhythm onset through in one run at 100 %. With the gain from the canceller-off stream
  (0.12–0.14 at 50 %, 0.60 at 100 %) Rhythm is 0 too.
- **leadin fails:** the learned gain is 0.0023–0.0026 in Entrance & Cutoff (the floor), because the canceller has adapted
  to the steady count-in pad and removes it; the bleed that gets through comes once the music moves. Learning in the
  lead-in measures the canceller's best case, not the take.
- **Arena fails with every approach** (1–51 %), also with the gain at 0.6. On the loop rig (no room) both chord variants
  gave 0 %, so it is something the room adds; not yet tested: the room's tail after each chord change (the prediction
  uses the output's level one delay earlier, and the tail outlasts it), or Arena's own scoring path.
- Pass for part b: chord with the canceller-off gain passes four tools of five; nothing passes Arena.


### c. A real voice: the 20-step run (2026-12-05 21:28–21:46 IST, run at the user's go past 21:00; `logs/guardc-run-2026-12-05T15-58-59/`)

Clean run: 20/20 steps, no errors, the device checks worked (it waited for the headphones, then for them out), the test
account deleted. Each cell: credited of 8 and accuracy (Memory: held and score). Gain used by the guard in brackets.

| pass | Entrance | Cutoff | Memory | Rhythm |
|---|---|---|---|---|
| off 50, headphones (the reference) | 7/8, acc 0 | 4/8, acc 0 | **8/8, 100** | **0/8** |
| chord 50 (0.3, default) | 0/8 | 0/8 | 0/8, 0 | 0/8 |
| chordoff 50 (0.3: measured 0.11–0.12, the default is larger) | 0/8 | 0/8 | 0/8, 0 | 0/8 |
| chord 100 (0.3) | 1/8, acc 0 | 0/8 | 0/8, 0 | **7/8, acc 59** |
| chordoff 100 (0.53–0.58, measured) | 0/8 | 0/8 | 0/8, 0 | 0/8 |

- **The reference fails the timing tools**, so the pass rule (±3 of the headphones pass) can't be applied to Entrance,
  Cutoff or Rhythm. The phone at 30 cm is quiet at the Mac's mic: the beep's level 0.03 (0.03–0.10), against 0.49 in the
  dry runs. **Correction (same night): 0.03 is the beep, not the voice.** Each file was normalized to its own peak, the
  beep's, and the voice sat ~21 dB under it (rms 0.04 against the beep's 0.49 in the file), so the phone's voice reached
  the mic at **~0.003**, under the timing tools' onset threshold (0.02). The files are rebuilt with the voice at one fixed
  scale (a held note's peak 0.9, rms ~0.36; the beep at 0.3 peak under it), ~19 dB louder, no clipping. A silent check at that level (each file fed in at 0.065 so the beep reads 0.032, guard off;
  `logs/guardc-dry-2026-12-05T16-1*`): Entrance 0/8, Cutoff 0/8, Rhythm 0/8, Memory 8/8 100, the same as the real
  reference. So the timing tools don't hear a voice this quiet at all; the reference's 7/8 and 4/8 at accuracy 0 are
  other sounds (room, the Mac), not the voice.
- **Memory** hears it (100) and **every guard approach silences it** (0 at 50 % and 100 %): the guard's predicted bleed
  (gain × the output) is above a voice this quiet.
- With nobody to credit, chord 100 let the music through in Rhythm (7/8, as part b's 1/8 at 100 % hinted) and 1 entrance.
- Different from part a: this time the app's own stream heard the clicks (the sheet `ok` in every speakers step, 92 ms).
- **Next (the user's decision, 2026-12-05):** measure the user's voice at the Mac (voicelevel.js: normal held, soft
  held, 8 short notes; the app's stream and a raw one), calibrate the phone to it (calib.js: a held note from the phone,
  ±20 %, the distance or the file gain), then the headphones pass (the reference must credit the voice), the 16 speaker
  steps, and Memory's 4 speaker steps at the soft level. The user's rule: normal held ≥ 0.09 → go; under → stop.
- Silent checks of the new files: fed in at 0.1 (voice ~0.036 at the mic), the headphones pass credits 8/8 in every tool
  (Entrance acc 70, Cutoff 34, Memory 100, Rhythm 94; `logs/guardc-dry-2026-12-05T16-3*`); calib.js says CALIBRATED at
  the matching target and "MOVE to 15 cm" at twice it.

#### Earlier attempts (2026-11-19, 2026-11-21)

Not measured. Two tries, no numbers:

- **2026-11-19 18:09**, headphones pass: `no sync beep heard` in the first block (`guard/guardvoice-headphones.log`).
- **2026-11-21 00:10–00:45**, a beep check first (a 64 s file of 15 beeps, 4 s apart, the Mac listening on the app's
  stream and on a raw stream side by side): the two streams heard the same, so neither the canceller nor macOS's mic
  mode removes the beep. The few beeps heard were clear (2 kHz share 0.98, level 0.03–0.07 against a threshold of
  0.003). A raw recording of the mic showed why so few: the phone was playing a voice file (the Alto part, pitch-tracked
  G4 B4 A4 A4 G4 A4 B4 G4, 3.3 s each), not the beep file, and it went on playing into the next test (its player moved
  to the next file). The detector is fine; the phone has to play exactly one file.
- In both voice files every sync beep has 25–30 s of silence before it and ≥ 7.7 s after it (nothing within 0.5 s
  either side), so nothing masks it; the files don't need rebuilding.
- guardvoice.js now launches its window with Chrome's timer throttling off (1203aca), so the 20 ms beep listener can't
  slow to once a second if the window is behind another.

**Ready to run (2026-12-05): `design/accuracy/GUARD_C_RUN.md`**, the user's page. The phone files are rebuilt one per
step (`phonetrack.py --steps`, 3 s before the beep, 8 s of silence after), so the phone plays exactly one block;
`guardvoice.js --steps` names each file when it's listening, checks the Mac's input and output before each step, and
saves after every step; `guardc.sh build|run|dry` is the one command.
**The plan, cut 2026-12-05 (user):** leadin dropped (part b: 4–7 of 8 credited with nobody singing) and Harmony Arena
dropped (no approach passed it in part b, so it won't get this guard; its own look later). Part c is 4 tools (Entrance,
Cutoff, Harmony Memory, Rhythm) × 5 passes: off:50 with headphones (the reference), then chord and chordoff at 50 % and
100 % on the speakers: 20 steps, files 01–20, about 22 minutes. Pass: each approach within ±3 of the headphones pass in
every tool. Dry runs: the 35-step list 35/35; the 20-step list, 2 steps, 2/2.
The list below is the earlier plan (single long files), kept for the record.

**What was left (needs the user, somewhere quiet, 09:00–21:00 IST):**

1. Rebuild the three phone files (the session scratchpad holding them is temporary): `timeline.json` dumped from the
   scratch build (`songTimeline()`: the Alto part, chordDur 3.33 s; `SONG.parts.Alto.notes`; `RHYTHM_BPM`, tempo
   medium), then `python3 -I scripts/guard-verify/phonetrack.py timeline.json 1-headphones.wav 1` and
   `… 2-speakers.wav 6`, `afconvert -f m4af -d aac -b 192000` each; AirDrop to the phone.
2. Phone setup: play from the **Files app** (one file, no next track; or Music with Autoplay and Repeat off),
   **Do Not Disturb on**, full volume, ~30 cm from the Mac, speaker facing it. The Mac's input on **MacBook
   Microphone** (System Settings → Sound → Input), headphones without a mic for the first pass.
3. The local stack (`colima start`, `supabase start`), AC power, the run lock.
4. **Headphones pass** (5 min, the reference): `guardvoice.js --track 1-headphones.wav.json --conditions off:50
   --out guard/guardvoice-headphones.json`; press play at READY (the first beep is 30 s in).
5. **Speakers pass** (30 min, loud, headphones out): `--track 2-speakers.wav.json --conditions
   chord:50,chordoff:50,leadin:50,chord:100,chordoff:100,leadin:100` (six passes: chordoff, the gain from a canceller-off
   stream, is part b's best approach, so it's added to chord and leadin).
6. Pass: each approach's score within ±3 of the headphones pass in every tool; then the recommendation and its effort
   here, secret check, push survey/guard, report.

### d. Harmony Arena's guard (2026-12-09/10 overnight, silent; `logs/partd-2026-12-09T18-23-54/`)

The step (user, 2026-12-09), verbatim:

> 1. HARMONY ARENA'S GUARD (survey/guard; add it to GUARD.md as part d). Part b: every approach fails Arena on real speakers (1–51 % credited with nobody singing) but passes on the loop rig (0 %), so it's something the room adds. Test the two open explanations without real speakers:
> - The room's tail: add a room to the loop rig (the output convolved with a small room's response, about 0.3 s and 0.6 s decay, at part b's gains 0.125 and 0.58). Does Arena's failure appear, and do Entrance, Cutoff, Memory and Rhythm stay at 0? If it does: a prediction that follows the output's decaying tail (not only its level one delay earlier), and its effect on all five tools.
> - Arena's own scoring path: does it read the guard the same way the others do (same stream, same frames, same gate)?
> Report which explanation holds and a candidate fix with its silent numbers. No app change.

**How.** `guardreal.js --room <decay> [--drr dB]`: the loop rig's looped output through a convolver (a direct path plus a
noise tail decaying 60 dB in 0.3 or 0.6 s; direct : reverberant energy 0 dB or +10 dB), scaled so a held tone comes back
at the gain (0.125, 0.58). Nobody singing, one run per cell. Per take also the frames the guard let through with a level
over 0.012 ("leaked") and Arena's heard frames. Candidate changes in the scratch build only (`scratch/guard` 10817f1,
ff69cd9: `G.tail`, `G.arenaMin`, `G.ahead`), never the app.

**Arena's scoring path (reading `harmonyLoop`, `harmonyFinalizeNote`, `finishHarmonyArena`).** Same stream (the raw
mic), same frames (one per animation frame), same gate (`overBleed` before the pitch is read); its timing onsets need 3
on-note pitch frames, so they are gated too. What differs is the scoring: **a note gets a result from a single heard
frame** (`harmonyFinalizeNote`), and **the pitch score needs only 11 readings, whatever share of the piece they are**.
Harmony Memory asks for a held note, Entrance, Cutoff and Rhythm for an onset with a 9 dB rise. So the same handful of
leaked frames that the others ignore gives Arena a full pitch score.

**Results** (credited of 8, Memory held of 8, Arena overall with its heard frames of ~1600; the chord guard at
max(measured, 0.3)):

| room | gain | chord | chord + tail 0.6 s | chord + Arena note gate 0.3 | both |
|---|---|---|---|---|---|
| none | 0.125 | E 7 · C 8 · M 0 · R 0 · **Arena 58 % (56 frames)** | 0 · 0 · 0 · 0 · Arena 6 % | 7 · 7 · 1 · 0 · **Arena 0 %** | **all 0** · Arena 0 % |
| none | 0.58 | 8 · 8 · 1 · 8 · Arena 55 % | 8 · 8 · 0 · 8 · 6 % | 8 · 8 · 0 · 8 · **0 %** | 8 · 8 · 1 · 8 · 0 % |
| 0.3 s | 0.125 | 7 · 7 · 0 · 0 · Arena 56 % (12 frames) | 0 · 0 · 0 · 0 · 6 % | 7 · 6 · 2 · 0 · **1 %** | **all 0** · 0 % |
| 0.3 s | 0.58 | 7 · 8 · 2 · 8 · 8 % | 7 · 8 · 0 · 6 · 56 % | 7 · 8 · 1 · 8 · **1 %** | 7 · 8 · 1 · 2 · 1 % |
| 0.6 s | 0.125 | 7 · 8 · 1 · 0 · Arena 56 % (27 frames) | 0 · 0 · 0 · 0 · 56 % (12 frames) | 7 · 8 · 1 · 0 · **0 %** | **all 0** · 0 % |
| 0.6 s | 0.58 | 8 · 8 · 1 · 8 · 58 % | 8 · 8 · 1 · 8 · 58 % | 8 · 8 · 1 · 8 · **2 %** | 8 · 8 · 1 · 8 · 2 % |
| 0.6 s, +10 dB | 0.125 | 7 · 7 · 1 · 0 · 62 % | 0 · 0 · 0 · 0 · 6 % | — | **all 0** · 0 % |
| 0.6 s, +10 dB | 0.58 | 8 · 8 · 1 · 8 · 6 % | 8 · 8 · 1 · 4 · 55 % | — | 8 · 8 · 1 · 6 · 0 % |
| 0.3 s, +10 dB | 0.125 | 7 · 8 · 1 · 0 · 62 % | 0 · 0 · 0 · 0 · 6 % | — | **all 0** · 0 % |
| 0.3 s, +10 dB | 0.58 | 8 · 8 · 1 · 8 · 55 % | 8 · 8 · 0 · 6 · 55 % | — | 7 · 8 · 1 · 6 · 0 % |

(E Entrance, C Cutoff, M Memory, R Rhythm. No guard, for reference: 0.125 → E/C 8/8, Arena 55–56 %; 0.58 → E/C 1/8
(their own bleed detection), Rhythm 8/8, Arena 56–57 %.)

- **The rig no longer gives part b's 0.** Today the chord guard leaks with no room too (Entrance 7/8, Arena 58 % at
  0.125). The leaked frames' diagnostics: the mic at rms ~0.025 while the prediction (the output one delay earlier, ±50 ms)
  is ~0 and often the output now is 0 as well, so the bleed reaches the mic at a time that doesn't match the measured
  delay (172–204 ms against the rig's 120 ms plus its path). Looking 100 ms further ahead (`G.ahead`) didn't remove them
  (`ahead-*`: Entrance 3–8/8). This rig crosses two audio contexts through a MediaStream, whose buffering varies; it can't
  isolate a room's tail any more, so the room explanation is **not confirmed and not ruled out** by it.
- **Arena's scoring path holds in every condition:** with 12–73 frames heard out of ~1600 (under 5 %), Arena scores
  55–62 % in 8 of the 10 chord-only cells (Pitch 98–99 %, two notes "landed"; the other two 6–8 %), while Memory, with
  the same leaked frames, holds 0–2 of 8. The note gate (a note counts only if ≥ 30 % of its frames were heard) takes
  Arena to **0–2 % in all 22 cells** it was in (alone, with the tail, with the look-ahead).
- **The tail prediction (0.6 s)** removes every leak for Entrance, Cutoff, Memory and Rhythm at gain 0.125 in every room,
  but not at 0.58, and alone it doesn't fix Arena (12 frames still give 56 %).
- **A singer's cost, silent** (`singer-*`: the Alto part fed in as the mic, levels 0.1 and 0.3; no bleed): Arena 74 %
  (Pitch 97–98, Part 100) with no guard, the gate alone, chord, and chord + gate, identical. (Timing reads 0 for this
  synthetic singer in every condition: the rig's sync, not the gate.)

**Which explanation holds:** Arena's own scoring path. The guard lets a few frames through in every rig and room tried; the
other tools need an onset or a held note, so a few frames don't credit them, and Arena gives a note a result from one
frame and a pitch score from 11. That is why part b's real speakers failed Arena alone.

**Candidate fix:** Arena's note gate: a note counts (its result and its readings in the pitch score) only when at least
30 % of its frames were heard. Silent numbers: nobody singing, Arena 0–2 % in all 22 cells (from up to 55–62 %); a singer, 74 %
unchanged. Effort: small (`harmonyFinalizeNote` and the mid-note stop in `finishHarmonyArena`; a per-note frame count),
plus the usual score checks (Arena with the choir gate scripts). The tail prediction is a possible second step for the
other tools at low volume; it needs real speakers to judge, since this rig can't separate it from its own timing.
