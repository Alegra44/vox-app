# Survey I2: the octave "first strong peak" rule (silent, low priority)

Branch `survey/octave2`, from master e9de2ef (release K live, dpl_FVSxDQz1TrRWonDPV7tiQS3gHp62). No app changes on this
branch: the trial build is a local scratch branch only. Background: Survey I (design/accuracy/SURVEY_I.md, on
`survey/octave`) found 99 % of wrong octaves in noise are the detector reading low, and that taking the first ACF peak
within 0.85 × the highest cut 10 dB babble from 15.5 % to 8.5 %, but moved 246 clean frames (125 to another octave).

## The user's step (verbatim, 2026-11-29)

> 4. THEN, silent and low priority: Survey I2, the octave "first strong peak" rule. Branch survey/octave2 from master; save this step as design/accuracy/SURVEY_I2.md and commit it first. On Survey I's VocalSet noise set, measure the rule "take the first peak within 85% of the highest" (and 80% and 90%): wrong-octave frames at 10 and 20 dB, and every clean frame it changes (which tools, by how many points). Scratch branch only, no app change. Push survey/octave2. REPORT, then stop.

## Method

- **Frames** (scripts/survey-i2/octave.js, Survey I's script unchanged except that it lists every clean frame a rule
  changes): 18 VocalSet takes (11,930 voiced frames), each mixed with white, babble, talker and TV noise at 20 and 10 dB,
  through the pitch path's two 1.5 kHz low-passes, 60 frames a second; truth is the same frame of the clean take; a wrong
  octave is 9–15 st from it. The rule: the first ACF peak (from the first descent on) at least k × the highest, then the
  app's own checks (lowest pitch, clarity); if those refuse it, the highest peak as before. k 0.80, 0.85, 0.90.
  Each clean frame changed is judged against the clean take's own neighbours (the median of the app's readings 5 frames
  either side): **fixes** (the app's reading 9–15 st off that median, the rule's within 1.5 st), **breaks** (the app's
  within 1.5 st, the rule's not), else unclear. Output: scripts/survey-i2/out/full.log, full.json.
- **Tools** (local only): `scratch/octave2`, never pushed, the rule inside the app's `autoCorrelate` (the change is
  design/accuracy/survey-i2-scratch.patch). On the local stack through the slow proxy, master in the same run, for each k:
  bootcheck, scores (the 4a tools), scores4b (the take tools), scores6 (5 runs a side), gamestates (one run a side),
  survey.js against master's (checksI2.sh, out/checksI2-…). Then the tools on real voices: survey.js's --voice mode
  (Performance Director, Karaoke Coach, Emotional Singing; each take's steady stretch at −20 dBFS, release E's table) on
  the 5 vibrato takes the rule changes, plus one vibrato and two straight controls, master and each k (vsI2.sh,
  out/vsI2-…/summary.txt).

## 1. Wrong-octave frames

| | master | k 0.80 | k 0.85 | k 0.90 |
|---|---|---|---|---|
| 10 dB babble | 15.47 % | 8.57 % | **8.51 %** (−45 %) | 9.32 % |
| 10 dB talker | 9.09 % | 8.14 % | 7.87 % (−13 %) | 7.90 % |
| 10 dB TV | 11.17 % | 8.16 % | 8.08 % (−28 %) | 8.14 % |
| 20 dB babble | 1.74 % | 1.93 % | 1.33 % | 1.04 % |
| 20 dB talker | 2.45 % | 2.32 % | 1.84 % | 1.72 % |
| 20 dB TV | 2.41 % | 2.20 % | 1.65 % | 1.63 % |
| 20 dB white | 0.02 % | 1.77 % | 1.05 % | 0.65 % |
| 10 dB white | 0.15 % | 1.88 % | 1.16 % | 0.77 % |
| of them reading high (10 dB babble) | 23 | 237 | 161 | 101 |

k 0.85 reproduces Survey I's figures exactly (8.51 %, 246 clean frames). The rule turns the detector's octave-low errors
into fewer, but adds octave-high ones: in white noise (where master is almost never wrong) every added error reads an
octave high, and those are the same errors the rule makes on the clean voice (section 2). Only 10 dB babble comes near
half; talker and TV fall 13–28 %; at 20 dB no setting reaches 1 % in talker or TV.

Windows losing ≥ 25 % of their voiced frames to octave errors, at each tool's length (Survey I's grouping), 10 dB:

| tools (window) | of | babble: master → 0.80 / 0.85 / 0.90 | talker | TV |
|---|---|---|---|---|
| the 1.6 s captures (Pitch Match, Interval, custom notes, Harmony Memory, Eve, Boss training) | 279 | 73 → 32 / 27 / 32 | 38 → 32 / 32 / 34 | 45 → 28 / 30 / 30 |
| Sing It 5 Ways (1.5 s) | 298 | 74 → 30 / 29 / 35 | 45 → 41 / 39 / 41 | 53 → 35 / 32 / 35 |
| Scale Run, the Rift quick (0.65 s) | 643 | 155 → 82 / 76 / 84 | 91 → 80 / 77 / 74 | 107 → 79 / 74 / 73 |
| the Rift pitch (1.4 s) | 319 | 79 → 32 / 32 / 35 | 50 → 42 / 42 / 44 | 57 → 35 / 39 / 40 |
| Karaoke, Performance Director, Emotional Singing, Harmony Arena, Pitch Dragon, the bosses (2.86 s) | 154 | 36 → 13 / 12 / 16 | 19 → 14 / 13 / 14 | 26 → 16 / 16 / 17 |

At 20 dB the same windows go from 3–25 to 0–21 (out/full.log). No real leap is recognised later than on master, at any
k, clean or in any noise (the synthetic A3↔A4, fifth, D3→D4, D5→D4 leaps).

## 2. Every clean frame it changes

| | k 0.80 | k 0.85 | k 0.90 |
|---|---|---|---|
| clean frames changed (of 11,930) | 468 | 246 | 146 |
| **breaks a right reading** | **443** (all an octave up) | **228** (all an octave up) | **130** (128 an octave up) |
| fixes the clean reading's own slip | 11 | 9 | 9 |
| unclear | 14 | 9 | 7 |
| takes affected | 7 | 5 | 4 |

Every frame it breaks is a right reading moved an octave **up**, and they sit in the vibrato takes (k 0.85:
vibrato-2417 72, vibrato-3131 70, vibrato-2961 56, vibrato-1154 17, vibrato-628 13); at 0.80 also breathy-3002 and
straight-625. A voice with vibrato and strong low harmonics has an ACF peak near half its period within 10–20 % of the
true one; the rule takes it. The 9 frames it fixes are one slip in vibrato-3131 (≈ 3.2–3.6 s), where master read an
octave low on the clean voice.

## 3. In the tools

**Synthetic stimuli (the gated checks; steady notes without vibrato, on which the rule should rarely fire):**

| check | k 0.80 | k 0.85 | k 0.90 |
|---|---|---|---|
| bootcheck | 9/9 | 9/9 | 9/9 |
| scores (the 4a tools) | within the gate | within the gate | within the gate |
| scores4b | within the gate | ✗ Register Drills chest notes 57–58 → 57–68 | ✗ Emotion Mode dynamic range 103 → 98, take 1 stability 77 → 80, pitch stability points 0 → −4 |
| scores6 (5 runs a side) | ✗ Performance Director note 7 timing 89 → 96 | within the gate | ✗ Performance Director note 3 timing 89 → 96 |
| gamestates (one run a side) | ✗ Harmony Castle timing 48 → 36, overall 75 → 72 | within | ✗ Harmony Castle timing 48 → 26, overall 75 → 69 |
| survey.js vs master (109 values) | 2 moved > 2 (Timing, largest 3) | 2 moved > 2 (Timing, 2.5) | 9 moved > 2 (Timing with "loud" 88.5 → 76.5) |

These don't follow k (0.85 passes what 0.80 and 0.90 fail), they are timing values, and Register Drills' chest notes
flip between about 58 and 70 on either side in production too (release K's checks, design/reliability/review-k-prod):
they read as run-to-run noise, not the rule. On steady synthetic notes the rule leaves the tools within their gates.

**Real voices (survey.js --voice, one run each; Performance Director, Karaoke Coach, Emotional Singing):**

| take | changed (master → 0.80 / 0.85 / 0.90) |
|---|---|
| vibrato-1154, vibrato-2417 | nothing beyond 1 point |
| vibrato-2961 | Performance Director timing 11 → 0 / 0 / 0, technique 6 → 0; Karaoke timing 0 → 0 / 0 / 2 |
| vibrato-3131 | Performance Director timing 10 → 11 / 21 / 22, technique 5 → 6 / 11 / 11 |
| vibrato-628 | pitch ±1 in all three tools; Karaoke song best 55 → 55 / 55 / 56 |
| vibrato-772 (control) | Performance Director timing 33 → 20 / 20 / 20, technique 17 → 10 / 10 / 10 |
| straight-286, straight-625 (controls) | Performance Director timing 9 → 11 / 9 / 11 and 11 → 22 / 11 / 22 (flips with no pattern) |

Karaoke Coach and Emotional Singing barely move (≤ 2). Performance Director's timing moves by 10–13 points on four
takes, both ways, including the straight controls; with one run a side and a note's timing counted or not, most of that
is the run, not the rule. The one that holds at every k is vibrato-772 (−13 timing). These stretches aren't sung on the
tools' target notes, so their pitch scores are near 0 and can't show the octave-up frames directly: the frame counts in
section 2 are the measure of that cost (a pitch tool scoring the share of in-tune frames would lose those frames).

## Conclusion

The first-strong-peak rule is the biggest cut seen at 10 dB babble (15.5 → 8.5 % at k 0.85, the tools' windows lost to
octave errors more than halved there), but it falls short of half in talker and TV (−13 to −28 %), and it gets its cut
by trading octave-low errors for octave-high ones: on clean voices with vibrato it moves right readings an octave up
(228 frames at 0.85, 130 at 0.90, 443 at 0.80), and in clean white noise it adds 0.7–1.9 % wrong frames where master
has almost none. A higher k costs fewer clean frames and gains less in babble (0.90: 9.32 %). No k leaves clean vibrato
voices alone. The gated tool checks, on synthetic notes without vibrato, stay within their gates apart from run noise;
the real-voice runs show small, mostly noisy moves (Performance Director's timing on vibrato-772: −13 at every k).

Not shipping as measured. The octave-up readings come where the half-period peak is nearly as strong as the period's,
which is what vibrato with strong low harmonics looks like. Taking the earlier peak only when it continues a steady pitch
was already tried in Survey I (k 0.5–0.85: 10.7–12.2 % at 10 dB babble, no better than the continuity rule), because
most wrong runs have no steady pitch before them. So neither form of the rule reaches the aim without costing clean
vibrato voices; nothing further is proposed here.

Nothing in the app changed; master and production are untouched. scratch/octave2 stays local.
