"""GUARD.md part c: the phone's track, a real voice that isn't the Mac's own output.

Built from VocalSet straight-625.wav (~/VoxCoachTestData/vocalset): its steadiest stretch (3.32-4.90 s, ~A4, ±9 ct),
resampled to each note's pitch (a 1-2 semitone shift) and looped with 40 ms crossfades for long notes, 15 ms fades at
each end. Per tool, one block: a sync beep (2 kHz, 0.3 s), then the voice on the tool's own timeline with its zero
X = 8 s after the beep's start:
  entrance  the Alto part (the rehearsal part), each note sung for its first 70 % (the rest is silence: an entrance each)
  cutoff    the Alto part, each note sung to its end (a release on each cutoff)
  arena     the Alto part (guardvoice.js sets Arena to Alto), each chord for 94 % of it
  memory    the Alto part, each note to its end
  rhythm    8 onsets of A4, 0.2 s each, on the scored beats (100 bpm)
PRE seconds of silence before each beep (the script reloads the page and measures the speaker delay then; the first block
has FIRST_PRE, time to press play). Passes: the blocks for every tool, once per pass (the speakers file: 4 passes).
Usage: [FIRST_PRE=30] python3 -I scripts/guard-verify/phonetrack.py <timeline json> <out.wav> <passes> [tools]   (writes <out>.json, the layout)

Steps mode (GUARD_C_RUN.md, 2026-12-05): one file per step, so the phone plays exactly one block and stops; the runner
(guardvoice.js --steps) names each file when it's listening for it:
  python3 -I scripts/guard-verify/phonetrack.py --steps <timeline json> <out dir> <cond,cond,…>   (cond: approach:volume)
  per condition (a pass) and tool, <out dir>/NN-<approach>-<volume>-<tool>.wav: STEP_PRE s of silence, the sync beep,
  the voice on the tool's timeline (zero X s after the beep), then STEP_END s of silence; <out dir>/steps.json the layout
  (each step's beep and zero relative to its own file's start).
  Levels (2026-12-05, after part c's run): each file used to be normalized to its own peak, which was the beep's, so the
  voice sat ~21 dB under the beep (rms 0.04 against 0.49) and reached the Mac at ~0.003. Now the voice has one fixed
  scale in every file (a held note's peak = VOICE_PEAK) times GAIN (env, 0 < GAIN <= 1: attenuation only, never
  clipping), and the beep a fixed BEEP_PEAK under it. FIRST=<n> numbers the files from n (the soft Memory set).
Calibration file: python3 -I scripts/guard-verify/phonetrack.py --calib <timeline json> <out.wav>   (env GAIN)
  3 s of silence, a held A4 for 20 s at the step files' voice scale × GAIN, 3 s of silence (calib.js listens to it).
"""
import json, sys, wave
import numpy as np

SR = 44100
SRC = '/Users/alegramusenge/VoxCoachTestData/vocalset/straight-625.wav'
SEG = (3.32, 4.90)
import os
X, PRE, FIRST_PRE, TAIL = 8.0, 25.0, float(os.environ.get('FIRST_PRE', 30)), 5.0
STEPS = sys.argv[1] == '--steps'; CALIB = sys.argv[1] == '--calib'
if STEPS or CALIB: sys.argv.pop(1)
TOOLS = sys.argv[4].split(',') if len(sys.argv) > 4 else ['entrance', 'cutoff', 'arena', 'memory', 'rhythm']

STEP_PRE, STEP_END = 3.0, 8.0
VOICE_PEAK, BEEP_PEAK, GAIN, FIRST = 0.9, 0.3, float(os.environ.get('GAIN', 1)), int(os.environ.get('FIRST', 1))
assert 0 < GAIN <= 1, 'GAIN attenuates only (0 < GAIN <= 1)'
tl = json.load(open(sys.argv[1])); out = sys.argv[2]; passes = 0 if (STEPS or CALIB) else int(sys.argv[3])
w = wave.open(SRC); src = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
seg = src[int(SEG[0] * SR):int(SEG[1] * SR)]

def f0_of(s):  # median f0 over 2048-sample frames (autocorrelation)
    fs = []
    for i in range(0, len(s) - 2048, 441):
        a = s[i:i + 2048] - s[i:i + 2048].mean(); ac = np.correlate(a, a, 'full')[2047:]
        lo, hi = SR // 1100, SR // 80; k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.5 * ac[0]:  # parabolic refinement
            y0, y1, y2 = ac[k - 1], ac[k], ac[k + 1]; d = 0.5 * (y0 - y2) / (y0 - 2 * y1 + y2); fs.append(SR / (k + d))
    return float(np.median(fs))
F0 = f0_of(seg)

def fade(n, ms):
    m = int(SR * ms / 1000); e = np.ones(n)
    r = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, m)); e[:m] = r; e[-m:] = r[::-1]; return e

def note(midi, dur):
    f = 440 * 2 ** ((midi - 69) / 12); ratio = f / F0
    t = np.arange(0, len(seg) - 1, ratio); res = np.interp(t, np.arange(len(seg)), seg)  # resampled: pitch × ratio
    n = int(dur * SR); xf = int(0.04 * SR); L = len(res); y = np.zeros(n + L)
    win = np.ones(L); win[:xf] = np.linspace(0, 1, xf); win[-xf:] = np.linspace(1, 0, xf)
    pos = 0
    while pos < n:  # overlap-add, 40 ms linear crossfades
        wv = win.copy()
        if pos == 0: wv[:xf] = 1
        y[pos:pos + L] += res * wv; pos += L - xf
    y = y[:n]
    return y * fade(n, 15)

def beep():
    n = int(0.3 * SR); return 0.5 * np.sin(2 * np.pi * 2000 * np.arange(n) / SR) * fade(n, 5)

alto = [(nt['midi'], nt['start'], nt['end']) for nt in tl['lead']]
cd = tl['chordDur']; beat = 60 / tl['rbpm'][tl['rtempo']]
def events(tool):
    if tool == 'entrance': return [(m, s, s + 0.7 * (e - s)) for m, s, e in alto]
    if tool in ('cutoff', 'memory'): return [(m, s, e) for m, s, e in alto]
    if tool == 'arena': return [(m, k * cd, k * cd + cd * 0.94) for k, m in enumerate(tl['hparts']['Alto'])]
    return [(69, j * beat, j * beat + 0.2) for j in range(8)]

def write(path, y):
    y = y * (0.7 / np.max(np.abs(y)))
    with wave.open(path, 'wb') as o:
        o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y * 32767).astype(np.int16).tobytes())

VSCALE = VOICE_PEAK / np.max(np.abs(note(69, 2.0)))  # one voice scale for every file: a held A4's peak = VOICE_PEAK
def write_raw(path, y):
    assert np.max(np.abs(y)) <= 0.99, f'{path}: would clip ({np.max(np.abs(y)):.2f})'
    with wave.open(path, 'wb') as o:
        o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y * 32767).astype(np.int16).tobytes())

if CALIB:
    v = note(69, 20.0) * VSCALE * GAIN; y = np.concatenate([np.zeros(3 * SR), v, np.zeros(3 * SR)])
    write_raw(out, y)
    print(f'{out}: held A4 20 s, voice scale {VSCALE:.2f} × gain {GAIN}, peak {np.max(np.abs(y)):.2f}')
    sys.exit(0)

if STEPS:
    os.makedirs(out, exist_ok=True)
    conds = [dict(zip(('approach', 'vol'), c.split(':'))) for c in sys.argv[3].split(',')]
    steps, n = [], FIRST - 1
    for p, cond in enumerate(conds):
        for tool in TOOLS:
            n += 1; ev = events(tool); beepAt = STEP_PRE; zero = beepAt + X; end = zero + max(e for _, _, e in ev) + STEP_END
            y = np.zeros(int(end * SR)); bp = beep() * (BEEP_PEAK / 0.5); y[int(beepAt * SR):int(beepAt * SR) + len(bp)] += bp
            for m, s0, e in ev:
                v = note(m, e - s0) * VSCALE * GAIN; j = int((zero + s0) * SR); y[j:j + len(v)] += v
            name = f'{n:02d}-{cond["approach"]}-{cond["vol"]}-{tool}' + os.environ.get('SUFFIX', '')
            write_raw(os.path.join(out, name + '.wav'), y)
            steps.append({'n': n, 'pass': p + 1, 'approach': cond['approach'], 'vol': int(cond['vol']), 'tool': tool, 'file': name,
                          'beep': beepAt, 'zero': zero, 'secs': round(end, 2), 'events': ev})
    json.dump({'source': SRC, 'segment': SEG, 'f0': F0, 'X': X, 'stepPre': STEP_PRE, 'stepEnd': STEP_END, 'voicePeak': VOICE_PEAK,
               'voiceScale': VSCALE, 'gain': GAIN, 'beepPeak': BEEP_PEAK, 'steps': steps},
              open(os.path.join(out, 'steps.json'), 'w'), indent=1)
    print(f'{out}: {len(steps)} files, {sum(s["secs"] for s in steps) / 60:.1f} min of audio, source f0 {F0:.1f} Hz')
    sys.exit(0)

blocks, t = [], 0.0
for p in range(passes):
    for tool in TOOLS:
        t += FIRST_PRE if not blocks else PRE
        ev = events(tool); blocks.append({'pass': p + 1, 'tool': tool, 'beep': round(t, 3), 'zero': round(t + X, 3), 'events': ev})
        t += X + max(e for _, _, e in ev) + TAIL
y = np.zeros(int((t + 1) * SR))
for b in blocks:
    i = int(b['beep'] * SR); bp = beep(); y[i:i + len(bp)] += bp
    for m, s, e in b['events']:
        v = note(m, e - s); j = int((b['zero'] + s) * SR); y[j:j + len(v)] += v
y *= 0.7 / np.max(np.abs(y))
with wave.open(out, 'wb') as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y * 32767).astype(np.int16).tobytes())
json.dump({'source': SRC, 'segment': SEG, 'f0': F0, 'X': X, 'pre': PRE, 'firstPre': FIRST_PRE, 'blocks': blocks}, open(out + '.json', 'w'), indent=1)
print(f'{out}: {t:.0f} s, {len(blocks)} blocks, source f0 {F0:.1f} Hz')
