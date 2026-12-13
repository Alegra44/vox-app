# Release O: R&B runs in Scale Run, hip-hop flow in Rhythm

Branch `content/o` from `content/n` (d68fd92: the genres with N's reworded tips, Velvet Hour, the label fix; part 6
held out). This file is committed before any code.

## The step (user, 2026-12-13), verbatim

> 3. PARTS 3 AND 4: yes, as release O (branch content/o from content/n). They are new modes beside the existing ones: Scale Run's echo mode and Rhythm's 8-click mode keep exactly their code paths, so their scores must equal master. design/content/RELEASE_O.md with this step verbatim and the design below, committed before any code. Silent, run lock, time limits. The guard voice run: not before Tuesday 15 December, and only on the user's go.
>
> RUNS (Scale Run, a new "Runs" mode):
> - 5–6 original patterns on minor pentatonic and blues (a falling run from the 7th to the root, a turn around the root, a blues riff through the flat 5th and back, a climb and fall over an octave, a grace note into a held note; notes may have their own lengths), at about 4, 6 and 8 notes a second, placed in the user's saved range.
> - The whole run plays once; after it has ended at the speaker (as now), one listening window covers the run plus a margin. The grid is anchored to the user's first sung onset (nobody starts exactly on time). Each note's slot scores its pitch (from the middle of the slot, the level's tolerance) and its timing (its onset against the slot's start). A dot per note; "How this is measured" says so.
> - Checks, synthetic: a correct run scores at least 90 at every speed; one note a semitone off loses that note only; the same run with uneven timing loses timing, not pitch; silence and the reference's bleed score 0. If the detector can't resolve 8 a second cleanly, cap at the fastest speed that passes and say so.
>
> FLOW (Rhythm, a new "Flow" mode):
> - Patterns as target lists over 1–2 bars: straight eighths, a sixteenth burst, triplets, an off-beat pocket with rests, one entering on the "and". Beats the app synthesises: a boom-bap feel at about 90 BPM with light swing, and a half-time feel at about 140.
> - The beat must never score as the user. Build it so the voicing check can't read it as a voice: a noise-only snare and hats (no tonal body), the kick's body below the detector's lowest pitch. An onset counts only when voicing follows within 80 ms (a rapper's consonant comes first). Each onset matches the nearest target within half the pattern's smallest spacing. Results for n targets (hit, offset in ms), in this mode only.
> - Checks: a stand-in voice on the targets scores at least 90 in both feels; early and late syllables move the timing as expected; the beat alone, nobody there, credits 0 on the loop rig at gains 0.125 and 0.58. The real-speakers check goes into Tuesday's guard session: list its exact step.
>
> When O is built: put the tips' pointers back (rnb tip1 names the R&B runs, hiphop tip1 names the flow patterns), full local run against master, secret check, push content/o. REPORT with a deploy plan. Don't merge or deploy.

## Survey (content/n's deploy/index.html, line numbers as of d68fd92)

**Scale Run** (20849–20960). `SCALE_PATTERNS` (scale steps from a root), `currentScaleSteps()` (by level: beginner's
1-2-3-4-5-4-3-2-1, intermediate's `#scaleTypeSel`, professional's arpeggio), `newScaleRoot()` (a root from
`practiceBounds(levelMargin(), max step)`: the saved range through `registerRangeBounds()`), `renderScaleDots()`, and
the Start handler: per note `playTone` (≤ 0.5 s), wait `max(scaleGap, referenceDoneMs(refSec))`, then
`captureAccuracyForTarget(midi, scaleNoteDuration, {accuracyMultiplier})`. Score: the mean of the notes' accuracies,
`recordSkillScore('agility')`, `recordWeeklyLog('agility')`, `registerExerciseCompletion()`. The level's tolerance is
`accuracyMultiplier` (0.45 / 0.6 / 0.9 points per cent of error). Nothing measures timing.

**Rhythm** (24955–25110). `RHYTHM_BPM` 70/100/130; Start: `initAudio`, `sdGate` (the speaker delay), 2 count-in clicks
and 8 scored clicks scheduled on the audio clock; `rhythmTick` on `startAudioTicker` (~5 ms): a rising edge of the raw
path's RMS over `ONSET_RMS_THRESHOLD` (0.02), placed by `edgeSecondsAgo`, less the speaker delay, claims the nearest
beat within half a beat (`claimNearestTarget`); `timingAccuracy(ms) = 100 − 0.6 × |ms|`. Dots, chart, rows and
"n of 8" are built for 8 beats one beat apart. No voicing condition: any loud edge counts.

**The detector.** `autoCorrelate` on the pitch path (two 1500 Hz low-passes, the quiet-singer gain up to +18 dB, a
2048-sample window: 43 ms at 48 kHz) returns −1 below 0.008 RMS, below `VOICE_MIN_HZ` (63 Hz) and below a clarity of
0.6 (`VOICE_MIN_CLARITY`: not periodic). Frames come on animation frames (~16 ms).

**Loop rig.** `scripts/survey-d/bleed.js`'s `LOOP` (the page's output fed back into its mic after a delay, at a gain),
as `scripts/guard-verify/guardreal.js` uses it at part b's gains 0.125 (50 % volume) and 0.58 (100 %).

## Design

Both modes are new paths beside the old ones. The old Start handlers keep their bodies; each gets one line at the top
that hands a take to the new mode when it's selected (`if(scaleMode==='runs') return runsStart();`,
`if(rhythmMode==='flow') return flowStart();`). Echo and 8-click keep every function they call unchanged, so their
scores must equal master's (checked: below).

### Runs (Scale Run)

- **Mode row** in the Scale Run panel: Echo (default, today's exercise) | Runs. In Runs, a pattern picker and a speed
  row (4 · 6 · 8 notes a second) replace the scale-type row; the target line names the root and the pattern.
- **Patterns** (`RUN_PATTERNS`, original; steps in semitones from the root, lengths in units of one note at the speed):
  1. Falling run, b7 to the root (minor pentatonic): 10 7 5 3 0, the root held 2.
  2. Turn around the root (minor pentatonic): 0 3 0 −2 0, the root held 2.
  3. Blues riff through the flat 5th and back (blues): 0 3 5 6 7 6 5 3, the 3rd held 2.
  4. Climb and fall over an octave (minor pentatonic): 0 3 5 7 10 12 10 7 5 3 0, the root held 2.
  5. Grace note into a held note (minor pentatonic): 5 (½) → 7 held 3, 10 (½) → 12 held 3.
  6. Blues turn up to the 5th (blues): 7 6 5 3 5 6 7, the 5th held 2.
  No two neighbouring notes share a pitch, so each onset is a change of note.
- **Placement**: the root from `practiceBounds(levelMargin(), top)` with the lowest step (−2 in the turn) kept inside
  the range too; a repeat avoided as `pickNote` does today.
- **Playback**: one oscillator with the reference's timbre and level, its frequency stepped at each note's start, one
  envelope over the whole run (a run is legato), on the audio clock. Then the wait as now: until
  `referenceDoneMs(run length)`, plus the stored speaker delay when there is one (`sdDelayMs`, no measuring sheet), so
  the loop rig's 120 ms can't reach the window.
- **One listening window**: from the end of that wait, up to 2.5 s for the first sung onset (none: "nothing heard",
  0), then the run's length plus a margin of 400 ms. The first sung onset is the first frame with a pitch that stays
  voiced for 60 ms (a dying tail of the reference can't anchor it). The grid starts there: slot k begins at the sum of
  the lengths before it.
- **Scoring each note**: frames are placed at the middle of the detector's window (the frame time less 21 ms).
  - Pitch: the frames in the middle half of its slot, the mean |cents| against the note, scored as every pitch tool
    scores it: `100 − mean × accuracyMultiplier` (the level's tolerance). None: 0.
  - Timing: its onset is the first frame within ±50 cents of the note from half a slot before the slot's start to
    half a slot after; the offset is that frame's time less the slot's start; scored with Rhythm's
    `timingAccuracy`. No onset found: 0, shown as missed. The first note's onset is the anchor (offset 0).
  - The note's score is the mean of the two; the run's score is the mean of the notes. The result shows the score,
    the pitch and timing averages, a dot per note (coloured by its score) and a row per note (its note, pitch %,
    early/late ms). "How this is measured" (`scale_runs_measure`, four languages) says all of this.
  - Stored as Echo stores it: `recordSkillScore('agility')`, `recordWeeklyLog('agility')`, the completion.
- **Checks** (`scripts/release-o/runs.js`, fake mic, silent, under the run lock): per pattern and speed, a synthetic
  voice (harmonic, ~ a singer's level, legato) started 300 ms late: ≥ 90. One note a semitone off: that note's score
  drops, every other note within 3 of the correct run. Uneven timing (notes alternately 25 ms early and late): timing
  average drops by ≥ 10, pitch average within 3. Silence: 0. The reference's bleed with nobody there, on the loop rig
  at 0.125 and 0.58: 0. If 8 a second fails any of these and 6 passes, the speed row stops at 6 and the report says so.

### Flow (Rhythm)

- **Mode row** in the Rhythm panel: Clicks (default, today's 8 clicks) | Flow. In Flow, a pattern picker and a feel
  row replace the tempo row.
- **Feels** (synthesised, original):
  - Boom-bap, 90 BPM, light swing (off-beat eighths 1/12 of a beat late: 56 %, about 56 ms): kick on 1 and the "and"
    of 2, snare on 2 and 4, closed hats on the eighths.
  - Half-time, 140 BPM, straight: kick on 1 and the "and" of 2, snare on 3, hats on the eighths.
  - The kick: a sine falling from 58 Hz to 42 Hz over 180 ms, no click layer: its body sits under the detector's 63 Hz.
    The snare: white noise through a 1–6 kHz band (wide, so nothing in it is periodic), 140 ms decay. The hats:
    noise over 7 kHz, 40 ms. No oscillator in the beat above 63 Hz. Played through the normal playback chain at a
    level under the reference.
- **Patterns** (`FLOW_PATTERNS`, targets in beats from the first scored downbeat; in the boom-bap feel off-beat eighths
  take the swing):
  1. Straight eighths, 1 bar: 0 ½ 1 1½ 2 2½ 3 3½.
  2. Sixteenth burst, 1 bar: 0 1 1¼ 1½ 1¾ 2 3.
  3. Triplets, 1 bar: 0 ⅓ ⅔ 1 1⅓ 1⅔ 2 3.
  4. Off-beat pocket with rests, 2 bars: ½ 1½ 2½ 3½ 4½ 5½ 7.
  5. Entering on the "and", 2 bars: ½ 1 1½ 2 3½ 4 4½ 5 6.
- **A take**: `sdGate` as in Clicks; one bar of the beat as the count-in (the count-in dots light), then the pattern's
  bars with the beat going on, then half a bar. A "Hear it" button plays one pass of the beat with a soft tick on each
  target first (no mic).
- **Onsets** (`flowTick`, on the audio-clock ticker): the raw path's level over the last 512 samples; a rising edge
  over `ONSET_RMS_THRESHOLD`, or a rise of 9 dB over the lowest level since the last onset (so syllables that don't drop
  to silence still part), placed by `edgeAgoAbove`, less the speaker delay, is a candidate. On animation frames,
  `autoCorrelate` marks voiced frames (their time: the frame less 21 ms). A candidate counts only when a voiced frame
  falls within 80 ms after it; past 80 ms + one frame without one, it's dropped. A counted onset claims the nearest
  target not yet claimed within half the pattern's smallest spacing (`claimNearestTarget`), scored with
  `timingAccuracy`.
- **Results** (Flow only): "n of N hit", the mean accuracy of the hits, dots for the N targets, a chart with each
  target at its place in the bars (offset up/down to ± half the smallest spacing, misses on the row below) and a row
  per target (hit: early/late ms and %; missed). Stored as Clicks stores it: `recordSkillScore('agility')` when one hit.
  "How this is measured" (`rhythm_flow_measure`, four languages).
- **Checks** (`scripts/release-o/flow.js`, fake mic, silent, under the run lock): a stand-in voice (a 15 ms noise
  consonant, then a voiced harmonic syllable, gaps between) on every target: ≥ 90 in both feels, every pattern. The
  same voice 40 ms early and 40 ms late: offsets read −40 ± 15 and +40 ± 15. The beat alone on the loop rig at 0.125 and
  0.58, nobody there, every pattern and feel: 0 hits. Plus the stand-in voice with the beat on the loop rig (the beat
  mustn't mask the voice): ≥ 90.

### What stays equal to master

- Scale Run's Echo and Rhythm's Clicks: the existing checks (batch2's Scale Run and Rhythm cases, scores, house) on the
  branch against master in the same run; the full local run as for every release.

### Tuesday's guard session (not before 15 December, on the user's go): the real-speakers step for Flow

- On this Mac's speakers at 50 % and 100 %, the echo canceller on, nobody singing: Rhythm → Flow, each feel with
  pattern 1 and pattern 4, 2 takes each: hits must be 0 of N. Then the phone playing the stand-in voice track (as in
  guard part c) on pattern 1 in each feel: ≥ 90 and N of N. The command goes into the guard c script list
  (`flowreal.js --real --volumes 50,100`) when it's written.

### Tips

When O is built: rnb tip1 names the R&B runs in Scale Run, hiphop tip1 names Rhythm's flow patterns (four languages,
§7).
