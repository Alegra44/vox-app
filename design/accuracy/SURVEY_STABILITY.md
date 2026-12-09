# Score stability survey

Branch `survey/stability` from master 5e9ab5b (release M live). No app change. The step (user, 2026-12-09), verbatim:

> 2. SCORE STABILITY SURVEY (branch survey/stability from master; design/accuracy/SURVEY_STABILITY.md first). The same take scores differently run to run: Resonance ripple by up to 54, Voice Quality centroid by 6 Hz, Register Drills/Coach chest by 6, Live Feedback by 10 cents, plus Emotion Mode, Mirror, Rhythm, Scale Run and Performance Director's first note. A singer sees that too.
> - Each tool: the same take 10 times, with start offsets (0, 5, 11, 23 ms) and once with the CPU loaded; the spread of each value.
> - The cause per value: where the take starts against the analysis frames, dropped or late frames, a value sitting on a category boundary (chest/mix), anything random.
> - For each value that spreads more than 3 points (or 5 cents, 5 Hz, 10 ms): a fix and its spread after, with accuracy against the take's known truth no worse.
> A ranked list. No app change.

Standing rules from the same message: overnight, silent, no deploy, no production runs; AC power, caffeinate, the run
lock, time limits; a hard stop by 08:30 IST with the local stack stopped.

## How it was measured

- **Step 0, the logs** (`scripts/stability/mine.js`): every scores.js and live.js run since release L whose base build is
  7856d21 (master from L to M), its base side only: 63 files, up to 153 runs per value of the same stimulus files.
- **The same take, controlled** (`scripts/stability/stab.sh`, `spread.js`; logs `scripts/stability/logs/`). In the logged
  runs the take is a 40 s file that Chrome's fake mic plays from when the device opens, and the tool starts a variable time
  later, so each run hears a different stretch of a real voice. Here every take goes through the synthetic mic
  (`synthmic.js`, `STAB_SYNC`), restarted from its first sample when the harness starts the tool (`window.__t0`), plus a
  start offset (`STAB_OFFSET_MS`: 0, 5, 11, 23 ms; Rhythm's onsets and Performance Director's line move with it), and
  once with every core busy (10 busy loops). Each condition: scores.js and live.js with `--branch-ref master` (both sides
  master's build): 10 runs of each take. Tools: Scale Run, Mirror, Rhythm, Register Drills, Voice Quality, Emotion Mode,
  Performance Director (scores.js; takes steady, sharp, onbeat, louder, lead), Register Coach, Live Feedback, Resonance
  (live.js; readouts at 4.1, 5.1, 7.1 s; steady, sharp, and for the fixes vibrato and a 48-cents-sharp take).
- Thresholds (the step's): 3 points, 5 cents, 5 Hz, 10 ms. Timing values are compared offset-corrected (the take really
  is that much later).
- Candidate fixes in a local scratch build only (`scratch/stability`, never pushed; the diffs are quoted below).
- **Not measurable this way:** Voice Quality (`ok: 0`), Register Drills (every note "not heard") and Performance
  Director's timing (0) don't take the synthetic mic's restarted take; for those only the logged spread and the code.

## Results

### The logged spread was mostly the take, not the app

| value | logs (file mic, different stretch each run) | the same take, 10 runs (offsets 0–23 ms, CPU) |
|---|---|---|
| Resonance ripple | 18–100 (steady), 18–100 (sharp) | **9–54 within one offset**: random |
| Resonance steadiness | 82–88 steady, 45–60 sharp | 91–96, spread ≤ 2 |
| Register Coach chest | 65–71 (two clusters) | 70–71 |
| Live Feedback cents, sharp (+40) | 33–48, one −45 | 37–40, spread ≤ 1 |
| Live Feedback, steady | 0, sometimes 9–16 | 0 |
| Emotion Mode (louder) | dynamic range 99–103, pitch stability −4…0 | spread ≤ 1 |
| Mirror | ≤ 2 | ≤ 1 |
| Scale Run (sharp) | 63/67 swaps | each take within 2 (only the CPU run moves) |
| Performance Director, note 1 pitch (lead) | — | 88–91 (3, the CPU run) |
| Rhythm, beat ms (onbeat) | 12–20 | 36–41 offset-corrected (≤ 5); CPU 4 / −12 / 44 |
| Voice Quality centroid | 970–987, one 891 (sharp 1007–1018) | not measurable here |
| Register Drills chest | 56–68 | not measurable here |

397 values over the controlled runs; 60 over the threshold, all of them Resonance's ripple or Rhythm.

### Causes

- **Resonance ripple: random.** It counts how often the last 45 pitch readings cross their own mean, × 9. On a steady
  note the readings differ by fractions of a cent, so the count is noise: 27–54 between two runs at the same offset, and a
  steady note shows "rippling" (it should be calm).
- **Rhythm: dropped/late work under load, and one-step jumps.** Offset-corrected, its beats land within 5 ms. With every
  core busy the beats moved by −48 to +8 ms (one CPU run's average 98 % against 78 %); the synthetic mic's own scheduling runs on the
  same loaded machine, so this can't be split between the app and the rig: **open**. With a held tone (steady, sharp), and on
  two beats of the onbeat take, some beats step by 16 ms between runs (36 ↔ 20): which tick first finds the rise.
- **The rest: where the take starts.** Register Coach's two clusters, Live Feedback's outliers, Emotion Mode's and Scale
  Run's swaps, Resonance's steadiness: with the take fixed they hold within 1–2. In the logs each run heard a different
  stretch of the recording (a real voice drifting ±9 cents, its brightness moving); a singer's takes differ the same way,
  which is not instability.
- **Live Feedback at ±50 cents, a category boundary:** a note sung near half-way can read "+48 of A" or "−52 of A#". On a
  fixed take drifting across +50 (the steady note raised 48 cents) master read +45…+48 in all 6 runs: no flip.
- **Voice Quality centroid, Register Drills chest:** not measured on a fixed take. Both are medians over the take's
  frames (Voice Quality's of the spectral centroid, Drills' chest score per note), so a different stretch moves them as it
  moved the others; the one 891 Hz run is the only outlier in 21.

### Fixes

**1. Resonance ripple: a hysteresis band** (scratch, `resonanceLoop`): a crossing counts only when the pitch has gone 4
cents past the mean on the other side.

```js
let crossings=0, side=0;
for(const c of resonanceCentsBuffer){
  const d = c-mean, s = d>RES_RIPPLE_BAND ? 1 : d<-RES_RIPPLE_BAND ? -1 : 0;   // RES_RIPPLE_BAND = 4
  if(s){ if(side && s!==side) crossings++; side = s; }
}
```

| take (truth) | master: ripple / "rippling" | fixed: ripple / "rippling" |
|---|---|---|
| steady (calm) | 9–54 / rippling in most readings | **0–9 / calm in every reading** |
| sharp +40, steady (calm) | 9–54 / rippling | **0–9 / calm** (one 9) |
| vibrato 5.5 Hz ±40 ct (rippling) | 54–72 / rippling | **72 / rippling, every reading** |

Spread after: 0 (steady, vibrato), 9 once (sharp). Accuracy better: a steady note now reads calm, a vibrato still
ripples. Steadiness unchanged (≤ 2). Effort: a few lines; Resonance's score checks (live.js) and its RANGED gate entry
would be narrowed.

**2. Live Feedback note hysteresis: tried and rejected.** Keeping the last note while within 65 cents (scratch) read
**−52** at 5.1 s on the +48 take, where master read +48: it latched onto A# after one drift past +50 and kept it. Master
is stable on a fixed take; no change proposed.

**3. Rhythm under CPU load: no fix proposed yet.** Needs a take that doesn't depend on JS scheduling (a file with the
onsets in it) before it can be pinned on the app.

## Ranked list

1. **Resonance ripple**: up to 45 points between identical takes, and a steady note shown as "rippling". Fix 1 above:
   spread 0–9, accuracy better. Small.
2. **Rhythm under load**: up to 48 ms (CPU busy). Cause open (app or rig); next: a file take with fixed onsets, CPU busy.
3. **Rhythm one-tick steps with a held tone**: 16 ms between runs on some beats (above 10 ms). Cause: which detector tick
   first sees the rise; not yet fixed.
4. **Voice Quality centroid, Register Drills chest, Performance Director's first note**: their logged spreads (17 Hz,
   12 points, 7 points) follow the take's stretch, like the values that did measure; to confirm, the harness needs to
   restart their takes too.
5. Everything else named in the step (Register Coach chest, Live Feedback, Emotion Mode, Mirror, Scale Run, Resonance
   steadiness): within the thresholds on a fixed take. No change.

A note on the score checks themselves: the A/B noise in release L/M's scores4b and live came largely from the harness
playing a different stretch of each file per run; a synced take (this survey's `STAB_SYNC`) would make them far
quieter, for the tools that take it.
