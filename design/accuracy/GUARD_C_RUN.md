# Guard part c: your run (one page)

The phone is the singer: it plays a recorded voice next to the Mac, and the Mac scores it with each guard approach.
**You don't sing.** At each step you tap one file on the phone and stay quiet. About **22 minutes**: 20 steps, each
about a minute (the phone plays 23–45 s; the Mac reloads and checks its speakers in between). Four tools: Entrance,
Cutoff, Harmony Memory, Rhythm (leadin and Harmony Arena dropped, 2026-12-05: part b ruled both out). Between 09:00 and 21:00 IST.

## Before starting

1. **The files:** AirDrop the folder `~/Desktop/voxcoach-guard-files` (20 files, `01-…` to `20-…`) to the phone and save
   it in the **Files** app (On My iPhone). Play them from Files: tap a file, it plays once and stops. Not from Music.
2. **Phone:** **Do Not Disturb on** (no rings or alerts during a step); **volume all the way up**; about **30 cm from the
   Mac**, speaker facing it, lying still.
3. **Mac:**
   - **AC power** connected, **lid open**.
   - **Input: MacBook Pro Microphone** (System Settings → Sound → Input). The runner checks this before every step and
     waits if it's anything else (AirPods take the input over: use wired headphones or ones without a mic).
   - **Focus / Do Not Disturb off on the Mac**, so its prompts show.
   - Don't touch the Mac's volume: the runner sets it for each step (50 % or 100 %) and puts yours back at the end.
   - **Headphones plugged into the Mac for steps 1–4** (the reference pass). The runner waits until they're in, and before
     step 5 it waits until you take them out.
4. A quiet room; the Mac's other apps quiet.

## The steps

Each step: the Mac reloads the app and plays a few clicks and chords (its speaker check; that's expected). Then a box
pops up on the Mac: **"STEP n of 20: play NN-… on the phone now (stay silent)"**. Tap that file on the phone and stay
quiet until the box for the next step appears. If the Mac doesn't hear the file's beep in 90 s it asks once more ("NO
BEEP HEARD, AGAIN"); tap the same file again.

| steps | files (in this order: entrance, cutoff, memory, rhythm) | the Mac's sound | you |
|---|---|---|---|
| 1–4 | `01-off-50-entrance` … `04-off-50-rhythm` | **headphones**, 50 % | tap, stay silent |
| — | *take the headphones out (the runner waits for it)* | | |
| 5–8 | `05-chord-50-entrance` … `08-chord-50-rhythm` | speakers, 50 % | tap, stay silent |
| 9–12 | `09-chordoff-50-entrance` … `12-chordoff-50-rhythm` | speakers, 50 % | tap, stay silent |
| 13–16 | `13-chord-100-entrance` … `16-chord-100-rhythm` | speakers, **100 % (loud)** | tap, stay silent |
| 17–20 | `17-chordoff-100-entrance` … `20-chordoff-100-rhythm` | speakers, 100 % (loud) | tap, stay silent |

Within each group of four the order is always Entrance, Cutoff, Harmony Memory, Rhythm. Each file:
3 s of silence, a short beep, the voice (Rhythm: 23 s in all, the others 45 s), 8 s of silence at the end.

To follow along in a Terminal window: `tail -f ~/Documents/voxcoach-guard/scripts/guard-verify/logs/guardc-live.log`.
To stop at any time: tell me (or press Ctrl-C in that run); every finished step is already saved.

## The command (I run it when you say you're ready)

```
cd ~/Documents/voxcoach-guard && bash scripts/guard-verify/guardc.sh run
```

It runs under the run lock and caffeinate, waits on battery, has a 75-minute limit (about 22 minutes expected), and logs to
`scripts/guard-verify/logs/guardc-run-<time>/` (`guardc.json` is written after every step). Its test account is deleted at
the end. The local stack must be up (I start it).

*Built and checked: `guardc.sh build` (the files, from the scratch build's timeline) and `guardc.sh dry` (silent, each file
fed in as the mic: the earlier 35-step list 35 of 35, no errors; after the cut to 20 steps a 2-step dry run, steps 03 and
08, 2 of 2, no errors, the account deleted; logs `scripts/guard-verify/logs/guardc-dry-2026-12-05T*/`). In the dry run chord and chordoff credit nothing in Entrance,
Cutoff and Memory and Rhythm's accuracy drops: a synthetic mic has no room, so those numbers say nothing about the real result; they only show the plumbing.*
