# Release N: Hip-hop and R&B / Soul, Velvet Hour, the resonance ripple

Branch `content/n` from master. Started 2026-12-12. The user's step, verbatim, then the survey of where each part plugs in.

## The step (verbatim)

> Release N: Hip-hop and R&B / Soul, plus two fixes from your 10 December surveys (both read; good work). Branch content/n from master. Silent, AC power, run lock, time limits. The guard voice run has priority: when the user says go, commit at a clean point, run the guard, then resume N.
>
> RULES FOR ALL OF N: everything original. No real songs, no artist names, no beats or melodies copied from records. Chord progressions and scale patterns are common property; arrangements and recordings are ours.
>
> 0. Tests first (branch test/sync from master, tests only): scores4b and live take the synced take (STAB_SYNC) for every tool that allows it. Show master A/A before and after (3 runs each). Merge to master and push.
>
> 1. Write design/content/RELEASE_N.md with this step verbatim, then a survey of where each part plugs in (GENRES, onboarding's genre list, Scale Run's patterns, Rhythm's patterns and beat, SONGS and everything that reads it). Commit before any code. If a part needs a new tool or a change to an existing tool's scoring engine (not just new presets or content), stop that part and report; build the rest.
>
> 2. GENRES: two entries, four languages (translate in the existing style; check §7), also in onboarding.
> - rnb: name "R&B / Soul", sub "runs, riffs, groove", warmupScale 'blues'.
>   tip1: Runs and riffs (fast, ornamented turns between notes) are the signature: build them slowly on the pentatonic and blues scales before adding speed. The R&B runs in Scale Run pair directly.
>   tip2: Phrasing sits in the groove, often a little behind the beat, with syncopated entries: that timing is part of the feel, not a mistake.
>   tip3: Moving between chest, mix and a light head voice or falsetto is common for colour; Register Coach practice around the break helps the switches sound intentional.
>   vibrato: Vibrato is often held back at the start of a note and let in at the end of a phrase: delayed vibrato is stylistic here.
> - hiphop: name "Hip-hop", sub "flow, breath, rhythm", warmupScale 'minor'.
>   tip1: A limit to know: rap verses are spoken rhythm, not sung pitch, and most tools here score pitch. For verses use Rhythm's flow patterns and Breath; for sung hooks the pitch tools work as usual.
>   tip2: Flow is timing: landing syllables on the beat, or deliberately around it. Practise straight, double-time and triplet patterns slowly before speeding up.
>   tip3: Long bars need planned breaths: decide where you breathe, and support from the ribs so the last words stay clear.
>   vibrato: Rarely used in verses; on sung hooks it's usually light and short.
>
> 3. R&B RUNS in Scale Run: 5–6 original run and riff patterns on minor pentatonic and blues (for example a falling pentatonic run from the 7th to the root, a turn around the root, a blues riff through the flat 5th and back, a climb-and-fall over an octave, a quick grace note into a held note), each at three speeds (about 4, 6 and 8 notes a second), placed in the user's saved range. Scored as Scale Run scores today (each note's pitch and timing); listening after its own tone as now.
>
> 4. HIP-HOP FLOW in Rhythm: patterns (straight eighths, sixteenth double-time bursts, triplets, an off-beat pocket with rests, a pattern that starts on the "and") over original beats the app synthesises (kick, snare, hats; a boom-bap feel about 90 BPM with light swing, and a half-time feel about 140). Scored on onset timing. The rule that matters: the app's own drums must never score as the user. Count only voiced onsets (a voicing or pitch reading in the onset's frames), keep the speaker guard on the beat, and suggest headphones in the copy. Check: the beat playing with nobody there credits 0 on the loop rig and on the Mac's speakers at 50 % and 100 % (silent rig; the speaker check only if you can do it without the user, otherwise list it for the guard session).
>
> 5. SONG "Velvet Hour": an original soul-choir arrangement for SONGS. E-flat major, tempo 68, 4 beats per chord, 12 chords with extended harmony (maj7, m7/m9, 13sus resolving, for example Ebmaj9, Cm9, Abmaj7, Bb13sus, Gm7, Cm7, Fm9, Bb7, Ebmaj7, Abmaj7, Fm7–Bb7sus, Ebmaj9). Soprano a real descant, Lead singable (about Bb3 to Eb5), the 7ths and 9ths in Alto and Tenor, Bass on roots; every note verified to be a chord tone, as the ballad's comment does. Difficulty Intermediate; chordLabels like the others; its name in four languages. It must work in every tool that reads SONGS (Choir World's tabs, Harmony Memory, the bosses, Karaoke, Stay in Key and the rest). The choir gate passes on the existing two songs unchanged, plus the new song's own runs.
>
> 6. RESONANCE RIPPLE: your fix 1 (the 4-cent hysteresis band, RES_RIPPLE_BAND = 4), with its checks: steady reads calm, vibrato ripples; live.js's ranges narrowed as your survey says.
>
> 7. Full local run (slow proxy on) against master's numbers; scores and the choir gate equal on everything N doesn't change. Secret check, push content/n. REPORT with a deploy plan. Don't merge, don't deploy.

## Survey: where each part plugs in

Line numbers are master's `deploy/index.html` at 5e9ab5b.

### Part 2: GENRES and onboarding: content only, built

- `GENRES` (16676) is a table of getters over translation keys `genre_<key>_name|sub|tip1..3|vibrato`, plus
  `warmupScale`. Nothing reads `warmupScale` today (it's data only) and nothing reads `GENRE_ICONS` either; both are
  filled in for the new entries so the tables stay whole.
- The Genre Coach grid (`renderGenreGrid`), onboarding's genre step (`populateOnboardingGrids`, 23735: every key of
  `GENRES`), the onboarding summary (23784) and the vibrato note in Vibrato's feedback (16170:
  `GENRES[profile.genre].vibratoNote`) all read the table, so two entries plus their keys in en, fr, es and tr
  (`TRANSLATIONS`, 7033/8826/10618/12410) are the whole change.
- The backend stores `users.genre` as free text (0001_init.sql), with no list of allowed values. No api change.
- §7 (HOUSE_LIGHTS.md): none of the banned words appear in the eight English strings. The translations follow the
  existing entries' style (the genre's own English terms kept where the other entries keep them, e.g. "Bluegrass").
- **Copy that points at parts 3 and 4.** rnb tip1 ends "The R&B runs in Scale Run pair directly" and hiphop tip1 says
  "For verses use Rhythm's flow patterns". Neither exists unless parts 3 and 4 are built (below). The strings are
  written verbatim on the branch. The report asks whether to keep them, or to use the alternative wording given
  there, if N ships without parts 3 and 4.
- **The user's decision (2026-12-13): reworded for N** (four languages, §7 checked), so nothing points at what isn't built:
  rnb tip1 "Runs and riffs (fast, ornamented turns between notes) are the signature: build them slowly before adding
  speed. Scale Run on the pentatonic and blues scales is the place to start." hiphop tip1 "A limit to know: rap verses
  are spoken rhythm, not sung pitch, and most tools here score pitch. For verses, Rhythm and Breath are the closest
  practice; for sung hooks the pitch tools work as usual." Release O puts the pointers back.

### Part 3: R&B runs in Scale Run: STOPPED (needs a change to Scale Run's scoring engine)

- Today Scale Run (20759–20845) is an echo exercise, one note at a time. For each note of `SCALE_PATTERNS[…]`,
  `playTone` plays the note (up to 0.5 s), the tool waits until the tone has ended at the speaker
  (`referenceDoneMs`), and then `captureAccuracyForTarget` listens for `scaleNoteDuration` ms (1100/900/650 by level).
  That loop runs once per note. The score is each note's pitch only. Nothing in Scale Run measures timing: the
  window opens at the first voiced frame (`waitForVoiceMs` isn't even set, so it opens at once), and no onset is
  compared with anything.
- A run at 4, 6 and 8 notes a second (250, 167, 125 ms a note) can't be sung one note at a time with a tone before
  each note. It needs the whole run played first, then a single listening window over the whole run, with each
  note scored on its own time slot for pitch, plus a timing score per note (its onset against the slot). That's a
  new capture and scoring path in Scale Run. `captureAccuracyForTarget` scores one target over one window, and
  there's no per-slot segmentation or timing measure to reuse there. The level system's `scaleType` and the pattern
  table could carry the patterns, but the patterns alone would be sung as slow echoes, not runs.
- Per the step's rule: **stopped and reported, not built.** What building it would take is in the report.

### Part 4: hip-hop flow in Rhythm: STOPPED (needs a change to Rhythm's scoring engine)

- Today Rhythm (24864–25040) is 2 count-in clicks plus 8 scored clicks at one of three tempos (70/100/130). The
  targets are fixed (`rhythmBeatTimestamps`: 8 beats). Each rising loudness edge over `ONSET_RMS_THRESHOLD` 0.02
  (`rhythmTick`, on the audio-clock ticker) claims the nearest beat within half a beat. The dots, the chart, the rows
  and "n of 8" are all built for 8 targets one beat apart. Nothing checks voicing or pitch: any loud enough edge
  counts. Master has no speaker guard on Rhythm either (`overBleed` exists only in the scratch/guard build; master's
  Rhythm relies on `sdGate`, the speaker-delay measurement, and the clicks are short).
- Flow patterns need targets that aren't beats: eighths, sixteenths, triplets, rests, entries on the "and". That
  means a target list per pattern, a matching window from the pattern's own spacing instead of half a beat, and
  results, dots and a chart for n targets. The drum beat (kick, snare, hats, synthesised, with swing) is new audio
  that plays the whole time into the same mic path the onset detector reads.
- The step's own rule, "count only voiced onsets (a voicing or pitch reading in the onset's frames)", is a new
  condition inside Rhythm's onset detection (`rhythmTick`), which today counts any loudness edge. The speaker guard
  on the beat is also new to master's Rhythm. Both change what Rhythm scores, which makes this a change to Rhythm's
  scoring engine, not presets. Per the step's rule: **stopped and reported, not built.** The silent loop-rig check
  (the beat with nobody there credits 0) belongs to that build, so it isn't run either.

### Part 5: "Velvet Hour" in SONGS: content, plus one display fix, built

Everything that reads `SONGS` or the live `SONG` reference:

| Reader | Where | Generic? |
|---|---|---|
| Choir World landing song list (`cwSongList`) | 19797 | yes: `Object.keys(SONGS)`; needs `choir_song_<id>_name` and `_tag` keys |
| Song Lab header (`cwRenderScore`), Song DNA, difficulty stars, Sonic X-Ray | 19823, 21176–21260 | yes: from the notes |
| The hidden Song Lab song buttons (`#songSelectRow`) | 5020 | markup per song: a third button added for consistency (`selectSong` toggles them) |
| `selectSong` / per-song resets | 24223 | yes |
| Rehearsal (lanes, chord labels, Breath Map, mixer) | 17497–17970 | yes (`SONG.chordLabels`, tempo, key) |
| Harmony Memory (6 stages, best per song/part in localStorage) | 18308– | yes |
| Bosses (`CH_BOSSES`: Drowner, Drifter, Sprinter, Ghost, Shifter, Silence), Chaos, Ladder (`TK_RUNGS`) | 18503– | yes, except that `transposeChordLabel` (18549) only transposes labels of the form "C Major" / "A Minor" with sharps (`NOTE_NAMES`). An E♭ key or chord symbols (E♭maj9, Fm7–B♭7sus) would keep their written names on a shifted rung. **Display fix:** chord symbols and flats are transposed too (flats stay flats). Existing labels give exactly the same text as before. |
| Entrance & Cutoff (`songTimeline`) | 17775 | yes |
| Readiness, Choir DNA, Passport, Your Choir counts (`RD_SONGS = ['hymn','ballad']`) | 19213 | **hard-coded list**: `velvet` added, so the new song's runs count toward readiness and show in DNA and the Passport. This adds a third row to those screens. |
| Stay in Key, Emotional Singing, Performance Director, Karaoke (roll, best per song, Song Mission) | 16480–, 24xxx | yes (`SONG` at run time) |
| Warm-up song mode (`Object.keys(SONGS)`, name · key · difficulty) | 22129 | yes (shows `s.name`, `s.key`, `s.difficulty` as the other songs do) |
| Vocal World's song line (`songNameText`, `songLabelText`: `song_key_<key>` keys) | 24245 | yes: needs `song_key_e♭_major` in four languages |
| Studio (key, tempo) | 26401 | yes |
| Backend | `choir_readiness` jsonb, no song list | no change |

- Song id `velvet`. Key written "E♭ Major". Chord labels use chord symbols with the roman numeral, like the other
  songs' "I — C Major" ("I — E♭maj9"). The symbols read the same in every language, as the existing labels'
  "Major/Minor" already do untranslated.
- Note names stay the app's sharps (`NOTE_NAMES`: E♭4 shows as D#4 in the lanes, Karaoke's roll and Song DNA, as
  A minor's G♯ already does). Flat spelling by key would change `noteNameFromMidi` everywhere, so it's out of scope.
- The arrangement, every note checked as a chord tone of its chord symbol (by `scripts/release-n/velvet-check.js`,
  not by eye):

| # | Chord | Bass | Tenor | Alto | Lead | Soprano |
|---|---|---|---|---|---|---|
| 1 | I E♭maj9 | E♭3 root | D4 maj7 | F4 9 | G4 3 | B♭4 5 |
| 2 | vi Cm9 | C3 root | B♭3 ♭7 | G4 5 | E♭4 ♭3 | D5 9 |
| 3 | IV A♭maj7 | A♭2 root | A♭3 root | G4 maj7 | C4 3 | C5 3 |
| 4 | V B♭13sus | B♭2 root | A♭3 ♭7 | G4 13 | B♭3 root | E♭5 sus4 |
| 5 | iii Gm7 | G2 root | B♭3 ♭3 | F4 ♭7 | D4 5 | D5 5 |
| 6 | vi Cm7 | C3 root | B♭3 ♭7 | E♭4 ♭3 | G4 5 | E♭5 ♭3 |
| 7 | ii Fm9 | F2 root | G3 9 | E♭4 ♭7 | A♭4 ♭3 | C5 5 |
| 8 | V B♭7 | B♭2 root | A♭3 ♭7 | F4 5 | D5 3 | F5 5 |
| 9 | I E♭maj7 | E♭3 root | G3 3 | D4 maj7 | E♭5 root | G5 3 |
| 10 | IV A♭maj7 | A♭2 root | G3 maj7 | E♭4 5 | C5 3 | E♭5 5 |
| 11 | ii–V Fm7–B♭7sus | F2 root | A♭3 (♭3 / ♭7) | E♭4 (♭7 / sus4) | A♭4 (♭3 / ♭7) | F5 (root / 5) |
| 12 | I E♭maj9 | E♭2 root | F3 9 | D4 maj7 | G4 3 | E♭5 root |

  - **Chord 11** is one slot of 4 beats, and each part holds one note. Every note is in both chords (F, A♭, E♭).
  - **Lead** runs B♭3–E♭5: it falls to B♭3 over the 13sus, then climbs through D5 over B♭7 to E♭5 at the return
    home. Its largest leap is 6 semitones.
  - **Soprano** is a descant above the Lead on every chord, B♭4–G5, with no leap over 5.
  - **Alto and Tenor** carry the colour. The 7th or 9th is in one of them on every chord with one, except chord 2,
    whose 9th (D) is in the descant: Alto's D under the Lead's E♭ was a semitone cluster.
  - **Bass** is on the root of every chord.
- The choir gate: its scripts are written for the hymn and the ballad (fixed times and notes), so on the existing two
  songs they must show no change. The new song gets its own runs in a new script (`scripts/choir-verify/velvet.js`,
  branch only, added to the gate's list). It checks the arrangement (chord tones, ranges, roots); the song list,
  title and tag in four languages; Song Lab, DNA and difficulty with no page errors; Harmony Memory stage 1 and a
  boss with a stand-in singer on the part's own notes (pass), and silent (no pass); Stay in Key, Emotional Singing,
  Karaoke and Performance Director on the Lead with the stand-in; the Ladder's shifted chord labels; the warm-up song
  list; the 5-part backing and choir bus peaks under the ceiling; readiness counting a Velvet Hour pass.

### Part 6: the resonance ripple: built

- `resonanceLoop`'s ripple counts crossings of the mean over the last 45 frames × 9. The fix (scratch/stability
  ac13c92, SURVEY_STABILITY.md fix 1) counts a crossing only between the two sides of a ±`RES_RIPPLE_BAND` (4 cents)
  band around the mean. It's a change to how one reading is computed, not a new tool. The user named it as a fix.
- `live.js` compares Resonance's ripple and steadiness by range (4b.1: "ripple moves in steps of 9 and flips between
  values on master itself"; any overlap ±2 passes, so 9–54 against 9–54 always passed). With the band the survey
  measured a spread of 0–9 (steady, sharp) and 0 (vibrato). In live.js:
  - **branch has the band, master doesn't** (this release's A/B): the branch's ripple is checked against what it
    should read, not against master: steady and sharp ripple ≤ 9 and calm (`rippling` 0) in every reading; the new
    `vibrato` stimulus (5.5 Hz ±40 ct on A4) ripple ≥ 54 and rippling in every reading.
  - **both have it** (after N ships): ripple is compared ±9 (one step) on the medians, `rippling` must be equal. This
    replaces the overlap-of-ranges gate, which let anything through.
  - **neither has it:** as before. Steadiness keeps its range gate (unchanged by the fix, ≤ 2).

### Order

0 (test/sync, merged to master first). Then on content/n: 2 (genres), 5 (Velvet Hour plus the label fix plus
`velvet.js`), 6 (ripple). Then 7 (the full local run against master), secret check, push, report. 3 and 4 are reported
only.

## Part 6 finding (2026-12-12 evening): the band doesn't make the gate's steady take read calm

- The full run's live check (synced take, 3 runs a side): the branch's ripple is repeatable but not calm. Steady reads
  45/36/45 and "rippling" (master 90/63–72/81); sharp reads 18/36/18 (master 18–72). The vibrato take ripples on the
  branch as it should (ripple-vibrato passed).
- The survey's 0–9 came from takes that read steadiness 91–96 (steady and sharp alike). Every other run of the same files,
  before and since (release M's logs, this afternoon's A/A with and without sync, tonight), reads steady at 80–88 and sharp
  at 19–53. Steadiness = 100 − 2.2 × the spread in cents, so the gate's steady take wobbles by about 5–9 cents, more than
  the 4-cent band. The survey's figure doesn't hold for the take the gate uses. Why the survey's takes were smoother is
  open: the same code and files tonight (the survey's live.js beside today's) read 82–86 and 19–84.
- So the step's check ("steady reads calm") fails with RES_RIPPLE_BAND = 4. Not widened on the branch: that's the
  user's number, and a band wide enough for a 5–9 cent wobble starts to swallow a light vibrato. Reported for a decision.
- Also found: tools6.js timed out every Velvet Hour take (a 40 s limit, a 42 s song): 60 s for another song now; the
  Velvet Hour score run is to be rerun.
- **The user's decision (2026-12-12, 21:10 IST): part 6 is held out of N.** The band is reverted on content/n (live.js's
  ripple expectations apply only to a build with the band, so its gate is as before). Next for part 6: find why the
  survey's takes read steadier, then propose a band from that.
