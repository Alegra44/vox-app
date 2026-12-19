// Release N part 5: "Velvet Hour" checked note by note against its chord symbols, from the SONGS entry in deploy/index.html
// (read from the file, not copied). Each chord label's symbol (after the " — ") gives the chord's pitch classes; every note
// of every part must be one of them (for "Fm7–B♭7sus", a note of both chords). Also: Bass on each chord's root, Lead within
// B♭3–E♭5 and its leaps, Soprano above the Lead on every chord (a descant), a 7th or 9th in Alto or Tenor on every chord
// that has one (chord 2's 9th is in the descant, RELEASE_N.md), the two existing songs unchanged in the table.
// Usage: node scripts/release-n/velvet-check.js [path to index.html]   exit 0 = every check passes
const fs = require('fs'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', '..', 'deploy', 'index.html');
const src = fs.readFileSync(file, 'utf8');
const body = src.slice(src.indexOf('const SONGS = {'), src.indexOf('let currentSongId'));
const SONGS = new Function(body.replace('const SONGS =', 'return'))();
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// a chord symbol → { root, tones: pitch classes, has7or9 }
function chord(sym) {
  const m = sym.match(/^([A-G])([♭#]?)(.*)$/); if (!m) throw new Error('bad symbol ' + sym);
  const root = (PC[m[1]] + (m[2] === '♭' ? -1 : m[2] === '#' ? 1 : 0) + 12) % 12, q = m[3];
  const iv = { maj9: [0, 4, 7, 11, 14], maj7: [0, 4, 7, 11], m9: [0, 3, 7, 10, 14], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10],
    '13sus': [0, 5, 7, 10, 14, 21], '7sus': [0, 5, 7, 10] }[q];
  if (!iv) throw new Error('unknown quality ' + q);
  const color = iv.filter(i => [10, 11, 14].includes(i)).map(i => (root + i) % 12); // the 7th and the 9th
  return { root, tones: new Set(iv.map(i => (root + i) % 12)), color };
}
const NAMES = ['C', 'C#', 'D', 'E♭', 'E', 'F', 'F#', 'G', 'A♭', 'A', 'B♭', 'B'], nm = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);
let fail = 0; const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if (!c) fail++; };

const s = SONGS.velvet;
ok(!!s, 'SONGS.velvet exists');
if (s) {
  const parts = ['Soprano', 'Lead', 'Alto', 'Tenor', 'Bass'], n = s.parts.Lead.notes.length;
  ok(s.name === 'Velvet Hour' && s.key === 'E♭ Major' && s.difficulty === 'Intermediate' && s.tempo === 68 && s.beatsPerChord === 4, `name, key, difficulty, tempo, beats per chord (${s.name}, ${s.key}, ${s.difficulty}, ${s.tempo}, ${s.beatsPerChord})`);
  ok(n === 12 && s.chordLabels.length === 12 && parts.every(p => s.parts[p].notes.length === 12), '12 chords, a label and a note per part for each');
  for (let i = 0; i < n; i++) {
    const syms = s.chordLabels[i].split(' — ')[1].split('–'), chords = syms.map(chord);
    const notes = Object.fromEntries(parts.map(p => [p, s.parts[p].notes[i]]));
    const bad = parts.filter(p => !chords.every(c => c.tones.has(notes[p] % 12)));
    ok(!bad.length, `chord ${i + 1} ${s.chordLabels[i]}: ${parts.map(p => `${p} ${nm(notes[p])}`).join(', ')}${bad.length ? ' — NOT chord tones: ' + bad.join(', ') : ''}`);
    ok(notes.Bass % 12 === chords[0].root, `  Bass on the root (${nm(notes.Bass)})`);
    ok(notes.Soprano > notes.Lead, `  Soprano above the Lead (${nm(notes.Soprano)} over ${nm(notes.Lead)})`);
    const color = [...new Set(chords.flatMap(c => c.color))];
    if (color.length) {
      const inner = ['Alto', 'Tenor'].filter(p => color.includes(notes[p] % 12)), sop = color.includes(notes.Soprano % 12);
      ok(inner.length || (i === 1 && sop), `  a 7th or 9th in Alto or Tenor: ${inner.join(', ') || (sop ? 'in the descant (chord 2, by design)' : 'none')}`);
    }
  }
  const L = s.parts.Lead.notes, leaps = L.slice(1).map((x, i) => Math.abs(x - L[i]));
  ok(Math.min(...L) === 58 && Math.max(...L) === 75, `Lead spans ${nm(Math.min(...L))}–${nm(Math.max(...L))} (B♭3–E♭5)`);
  ok(Math.max(...leaps) <= 7, `Lead's largest leap ${Math.max(...leaps)} semitones (singable: ≤ 7)`);
  const S = s.parts.Soprano.notes, sl = S.slice(1).map((x, i) => Math.abs(x - S[i]));
  ok(Math.max(...sl) <= 7, `Soprano descant ${nm(Math.min(...S))}–${nm(Math.max(...S))}, largest leap ${Math.max(...sl)}`);
  for (const p of ['Alto', 'Tenor', 'Bass']) { const v = s.parts[p].notes; console.log(`  ${p} ${nm(Math.min(...v))}–${nm(Math.max(...v))}`); }
}
// the existing two songs, exactly as on master
const H = JSON.stringify(SONGS.hymn), B = JSON.stringify(SONGS.ballad);
ok(H === '{"name":"Demo Hymn","key":"C Major","difficulty":"Beginner–Intermediate","tempo":72,"beatsPerChord":4,"parts":{"Soprano":{"notes":[84,86,84,84,84,84,86,84]},"Lead":{"notes":[72,74,72,72,72,72,74,72]},"Alto":{"notes":[67,71,69,69,67,69,71,67]},"Tenor":{"notes":[64,67,64,65,64,65,67,64]},"Bass":{"notes":[48,43,45,41,48,41,43,48]}},"chordLabels":["I — C Major","V — G Major","vi — A Minor","IV — F Major","I — C Major","IV — F Major","V — G Major","I — C Major"]}', 'hymn unchanged');
ok(B.startsWith('{"name":"Autumn Requiem","key":"A Minor","difficulty":"Professional","tempo":84') && B.includes('"Lead":{"notes":[57,62,71,67,69,74,68,69,65,76,60,69]}'), 'ballad unchanged');
console.log(fail ? `\n${fail} FAILED` : '\nevery check passes');
process.exit(fail ? 1 : 0);
