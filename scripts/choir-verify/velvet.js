// Release N part 5: Velvet Hour's own runs (design/content/RELEASE_N.md). The other choir scripts are written for the hymn
// and the ballad and must show no change; this one runs the new song through what reads SONGS, signed in (its own test
// account, harness.js):
//   arrangement  velvet-check.js on the served page (every note a chord tone, ranges, roots)
//   lists        the Choir World song list, the Song Lab header and tag in en/fr/es/tr; the warm-up's song list
//   songlab      difficulty, Song DNA and its moments, with no page errors
//   hm           Harmony Memory stage 1 on Alto with a stand-in singer on Alto's notes (must pass, ≥ 75 %), then silent
//                (must not pass); the best stored under velvet; readiness counts it (rdInputs hm[0], status), DNA row
//   boss         Boss 1 (the Drowner) on Tenor with the stand-in in tune (must win)
//   ladder       the shifted rung's key and chord labels (+1: E Major, Emaj9…; −2: D♭ Major, B♭m9…)
//   songs tab    Stay in Key's first chord label, Karaoke's roll range, the games' song line
//   peaks        the 5-part backing pad's true peak under CHOIR_PEAK_CEILING
// Every number and word is printed, so choirregress.sh / choircompare.js compare it run to run.
// Usage: node scripts/choir-verify/velvet.js [url]
const H = require('./harness');
require('../warmup-verify/noWarmup');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = process.argv[2] || 'http://localhost:8765/';
let fail = 0; const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if (!c) fail++; };

(async () => {
  H.start('velvet', { limitMin: 12 });
  const browser = await H.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ permissions: ['microphone'] });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  H.step('load'); await page.goto(url, { waitUntil: 'load' }); await sleep(3000);
  await H.signUp(page, 'cvvel');
  const ev = (f, a) => page.evaluate(f, a);

  H.step('arrangement');
  { const html = await (await page.request.get(url)).text(), fs = require('fs'), os = require('os'), path = require('path');
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'velvet-')), 'index.html'); fs.writeFileSync(f, html);
    const r = require('child_process').spawnSync('node', [path.join(__dirname, '..', 'release-n', 'velvet-check.js'), f], { encoding: 'utf8' });
    const bad = r.stdout.split('\n').filter(l => l.startsWith('✗'));
    ok(r.status === 0, `velvet-check.js on the served page: ${r.status === 0 ? 'every check passes' : bad.join(' | ')}`); }

  H.step('lists');
  for (const lang of ['en', 'fr', 'es', 'tr']) {
    const d = await ev(async l => { await setLanguage(l); enterPanel('choir'); await new Promise(r => setTimeout(r, 300)); renderCwLanding();
      const row = [...document.querySelectorAll('#cwSongList [data-cw-song]')].find(b => b.dataset.cwSong === 'velvet');
      return { songs: [...document.querySelectorAll('#cwSongList [data-cw-song]')].map(b => b.dataset.cwSong), row: row ? row.innerText.replace(/\s+/g, ' ').trim() : null,
        name: t('choir_song_velvet_name'), tag: t('choir_song_velvet_tag'), key: t('song_key_e♭_major') }; }, lang);
    console.log(`== ${lang} list: ${d.songs.join(', ')} | ${d.row}`);
    ok(d.songs.join() === 'hymn,ballad,velvet' && d.row && d.row.includes(d.name) && d.row.includes(d.tag) && !/choir_song_|song_key_/.test(d.name + d.tag + d.key), `${lang}: Velvet Hour listed third with its name and tag ("${d.name}", "${d.tag}", key "${d.key}")`);
  }
  await ev(() => setLanguage('en'));
  const wu = await ev(() => { wuMode = 'song'; wuRender(); return [...document.querySelectorAll('#warmupList [data-wu-item]')].map(b => `${b.dataset.wuItem} ${b.querySelector('b').textContent} ${b.querySelector('small').textContent}`); }); // textContent: the list may be hidden (no innerText layout)
  console.log('== warm-up songs:', JSON.stringify(wu));
  ok(wu.some(x => x.startsWith('song:velvet Velvet Hour E♭ Major · Intermediate · 42 s')), 'the warm-up lists Velvet Hour (E♭ Major · Intermediate · 42 s)');

  H.step('songlab');
  const sl = await ev(async () => { enterPanel('partrehearsal'); await new Promise(r => setTimeout(r, 400)); selectSong('velvet'); await new Promise(r => setTimeout(r, 300));
    return { cur: currentSongId, title: document.getElementById('choirTrackTitle').textContent, meta: document.getElementById('cwScoreMeta').textContent,
      difficulty: document.getElementById('songDifficultyBox').innerText.replace(/\s+/g, ' '), dna: document.getElementById('songDnaDimensions').innerText.replace(/\s+/g, ' '),
      moments: document.getElementById('songDnaMoments').innerText.replace(/\s+/g, ' '), labels: SONG.chordLabels.join(' | '),
      buttons: [...document.querySelectorAll('#songSelectRow [data-song-id]')].map(b => b.dataset.songId + ':' + b.getAttribute('aria-pressed')).join(' ') }; });
  console.log('== Song Lab', JSON.stringify(sl, null, 1));
  ok(sl.cur === 'velvet' && sl.title.includes('Velvet Hour') && sl.title.includes('E♭ Major') && sl.meta.includes('E♭ Major · Intermediate'), 'Song Lab header: Velvet Hour, E♭ Major, Intermediate');
  ok(/G5/.test(sl.difficulty) && /D#2/.test(sl.difficulty) && sl.moments.length > 0, 'difficulty box (highest G5, lowest D#2 in the app\'s sharps) and Song DNA moments');
  ok(sl.buttons === 'hymn:false ballad:false velvet:true', 'the Song Lab buttons follow the song');

  const waitSongT = async sec => { for (;;) { const t = await ev(() => audioCtx.currentTime - choirStartCtxTime); if (t >= sec) return t; await sleep(Math.max(10, (sec - t) * 1000 - 30)); } };
  const songLen = await ev(() => songTotalDurMs() / 1000);
  // a stand-in singer on part's notes from the run's start (sine into its own analyser, which the app reads); off: silent
  const standIn = (part, on) => ev(({ part, on }) => {
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain(), an = audioCtx.createAnalyser();
    an.fftSize = 2048; g.gain.value = 0; osc.connect(g).connect(an); osc.start();
    const cd = songChordDurMs() / 1000;
    SONG.parts[part].notes.forEach((m, i) => { const t0 = choirStartCtxTime + i * cd;
      osc.frequency.setValueAtTime(noteToFreq(m), t0); g.gain.setValueAtTime(on ? 0.3 : 0, t0); g.gain.setValueAtTime(0, t0 + cd * CHOIR_NOTE_FRACTION); });
    window.__standIn = osc; analyser = an;
  }, { part, on });

  for (const [n, on] of [[1, true], [2, false]]) {
    H.step(`hm run ${n}`, 150);
    await ev(() => { setRehearsalPart('Alto'); harmonyMemory.stage = 0; renderPartRehearsal(); });
    await ev(async () => { document.querySelector('#hmemStages [data-hm-stage="0"]').click(); document.getElementById('hmemStartBtn').click(); while (!(harmonyMemory.active && choirIsPlaying)) await new Promise(r => setTimeout(r, 20)); });
    await standIn('Alto', on);
    await waitSongT(songLen + 0.4); await sleep(600);
    const r = await ev(() => { const l = harmonyMemory.lastRun; return { active: harmonyMemory.active, song: l && l.song, part: l && l.part, score: l && l.score, passed: l && l.passed, held: l && l.held, results: l && l.results.map(x => typeof x === 'object' ? (x.ok ?? x.pass ?? JSON.stringify(x)) : x) }; });
    console.log(`== Harmony Memory stage 1, Alto, ${on ? 'the stand-in in tune' : 'silent'}:`, JSON.stringify(r));
    ok(r.song === 'velvet' && r.part === 'Alto' && (on ? r.passed && r.score >= 75 : !r.passed), on ? `in tune passes (${r.score} %)` : `silent doesn't pass (${r.score} %)`);
  }
  const rd = await ev(() => { renderReadiness(); renderChoirDna && renderChoirDna(); const inp = rdInputs('velvet', 'Alto');
    return { hm: inp.hm, status: rdStatus(inp), stored: (hmLoadAll().velvet || {}).Alto, dna: (document.getElementById('cpDnaSongRow') || {}).innerText || '' }; });
  console.log('== readiness velvet/Alto', JSON.stringify(rd));
  ok(rd.hm[0] >= 75 && rd.status === 'developing' && Array.isArray(rd.stored), 'readiness counts the pass (stage 1 best stored under velvet, status developing)');

  H.step('boss', 150);
  await ev(() => { setRehearsalPart('Tenor'); chSel.boss = 0; renderChoirBosses(); });
  await ev(async () => { document.getElementById('cbStartBtn').click(); while (!(challenge.active && choirIsPlaying)) await new Promise(r => setTimeout(r, 20)); });
  const bossKey = await ev(() => CH_BOSSES[chSel.boss].key);
  await standIn('Tenor', true);
  await ev(async () => { while (challenge.active) await new Promise(r => setTimeout(r, 50)); });
  const br = await ev(() => { const l = challenge.lastRun.boss; return { song: l.song, part: l.part, score: l.score, passed: l.passed }; });
  console.log(`== Boss 1 (${bossKey}) on Tenor, in tune:`, JSON.stringify(br));
  ok(br.song === 'velvet' && br.passed, `Boss 1 (${bossKey}) beaten in tune (${br.score} %)`);

  H.step('ladder');
  const ld = await ev(() => [1, -2].map(s => { const v = makeSongVariant(SONGS.velvet, { shift: s }); return `${s}: ${v.key} | ${v.chordLabels.join(' | ')} | Lead ${v.parts.Lead.notes[0]}`; }));
  ld.forEach(l => console.log('== ladder', l));
  ok(ld[0].startsWith('1: E Major | I — Emaj9 | vi — C#m9') && ld[0].includes('ii–V — F#m7–B7sus') && ld[0].endsWith('Lead 68'), 'a rung a semitone up: E Major, its labels and notes moved');
  ok(ld[1].startsWith('-2: D♭ Major | I — D♭maj9 | vi — B♭m9') && ld[1].includes('ii–V — E♭m7–A♭7sus'), 'two semitones down: D♭ Major, spelt with flats');

  H.step('songs tab', 60);
  const st = await ev(async () => { enterPanel('staykey'); await new Promise(r => setTimeout(r, 300));
    const roll = buildKaraokeRoll(); const o = { roll };
    await startStayInKey(); await new Promise(r => setTimeout(r, 1200)); o.stayKey = document.getElementById('stayKeyChordLabel').textContent; o.stayActive = stayKeyActive; stopAllActiveSessions();
    o.songName = songNameText(); o.songLine = songLabelText(); return o; });
  console.log('== Songs tab', JSON.stringify(st));
  ok(st.stayActive && st.stayKey === 'I — E♭maj9', `Stay in Key runs on the song (first chord "${st.stayKey}")`);
  ok(st.roll && st.roll.minMidi === 55 && st.roll.maxMidi === 78, `Karaoke's roll covers the Lead (${st.roll && st.roll.minMidi}–${st.roll && st.roll.maxMidi}: B♭3–E♭5 ± 3)`);
  ok(st.songLine === 'Song: Velvet Hour (E♭ Major)', `the games' song line: ${st.songLine}`);

  H.step('peaks', 60);
  const pk = await ev(async () => { await initAudioOnly(); ensureBackingGain(); const sp = audioCtx.createScriptProcessor(4096, 1, 1); let peak = 0;
    sp.onaudioprocess = e => { const b = e.inputBuffer.getChannelData(0); for (let i = 0; i < b.length; i++) peak = Math.max(peak, Math.abs(b[i])); e.outputBuffer.getChannelData(0).fill(0); };
    backingGainNode.connect(sp); sp.connect(audioCtx.destination); await playBackingPad(true);
    const t0 = audioCtx.currentTime; while (audioCtx.currentTime - t0 < 8) await new Promise(r => setTimeout(r, 100));
    stopBackingPad(); backingGainNode.disconnect(sp); sp.disconnect(); return { peak: +peak.toFixed(4), ceiling: CHOIR_PEAK_CEILING }; });
  console.log('== backing pad, 5 parts, first 8 s:', JSON.stringify(pk));
  ok(pk.peak > 0.05 && pk.peak <= pk.ceiling + 1e-3, `the 5-part backing pad peaks at ${pk.peak} (ceiling ${pk.ceiling})`);

  console.log('page errors:', JSON.stringify(errors));
  ok(!errors.length, 'no page errors');
  console.log(fail ? `\nVELVET: ${fail} FAILED` : '\nVELVET: every check passes');
  await H.finish(fail ? 1 : 0);
})();
