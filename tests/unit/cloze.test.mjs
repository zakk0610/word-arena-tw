// Unit tests for phonics spelling cloze question generator (buildClozeQuestion). Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { DEFAULT_WORDBANKS } from '../../js/wordbanks.js';
import { buildClozeQuestion } from '../../js/distractors.js';

const ENGLISH_BANKS = DEFAULT_WORDBANKS.filter(wb => wb.kind !== 'math' && wb.kind !== 'clock');

test('buildClozeQuestion: sweeps all 12 built-in English wordbanks with >96% coverage and exact reconstruction', () => {
  let total = 0;
  let clozeCount = 0;
  for (const wb of ENGLISH_BANKS) {
    for (const w of wb.words) {
      total++;
      const q = buildClozeQuestion(w);
      if (!q) continue;
      clozeCount++;
      assert.equal(q.choices.length, 4, `${wb.id}/${w.en}: expected 4 choices`);
      assert.ok(q.correctIdx >= 0 && q.correctIdx < 4, `${wb.id}/${w.en}: invalid correctIdx ${q.correctIdx}`);
      assert.ok(q.clozeLen === 1 || q.clozeLen === 2, `${wb.id}/${w.en}: unexpected clozeLen ${q.clozeLen}`);

      const ans = q.choices[q.correctIdx].en;
      assert.equal(ans.length, q.clozeLen, `${wb.id}/${w.en}: answer len mismatch`);
      assert.equal(q.clozeBefore + ans + q.clozeAfter, w.en, `${wb.id}/${w.en}: exact reconstruction failed`);

      const lowerSet = new Set(q.choices.map(c => c.en.toLowerCase()));
      assert.equal(lowerSet.size, 4, `${wb.id}/${w.en}: duplicate choices ${q.choices.map(c => c.en).join(',')}`);
      for (const c of q.choices) {
        assert.equal(c.en.length, q.clozeLen, `${wb.id}/${w.en}: choice "${c.en}" length differs from ${q.clozeLen}`);
        assert.equal(c.zh, c.en, `${wb.id}/${w.en}: choice zh/en should mirror chunk`);
      }
    }
  }
  const coverage = clozeCount / total;
  assert.ok(coverage > 0.96, `expected >96% cloze coverage across built-in banks, got ${(coverage * 100).toFixed(2)}%`);
});

test('buildClozeQuestion: returns null for acronyms, <3-letter words, stopword-only acronym phrases, and slash/dot tokens', () => {
  for (const en of [
    'I', 'a', 'in', 'on', 'by', 'up', 'go', 'do',
    'PE', 'OK', 'MRT', 'USA', 'the UK', 'the USA',
    'a/an', 'may / might', 'a.m.', 'p.m.', 'Mr.', 'Mrs.', 'Ms.', 'R.O.C.', '', '123'
  ]) {
    assert.equal(buildClozeQuestion({ en, zh: '測試' }), null, `expected null fallback for "${en}"`);
  }
});

test('buildClozeQuestion: targets content words in multi-word phrases and never blanks stopwords when content words exist', () => {
  const phrases = [
    { en: 'brush my teeth', stops: ['my'] },
    { en: 'in front of', stops: ['in', 'of'] },
    { en: 'a bag of', stops: ['a', 'of'] },
    { en: 'sing the graduation song', stops: ['the'] },
    { en: 'go to bed', stops: ['go', 'to'] }
  ];
  for (const { en, stops } of phrases) {
    for (let i = 0; i < 20; i++) {
      const q = buildClozeQuestion({ en, zh: '片語' });
      assert.ok(q, `expected valid cloze for phrase "${en}"`);
      const ans = q.choices[q.correctIdx].en;
      assert.equal(q.clozeBefore + ans + q.clozeAfter, en);
      for (const sw of stops) {
        const re = new RegExp(`\\b${sw}\\b`, 'gi');
        let m;
        while ((m = re.exec(en)) !== null) {
          const blankStart = q.clozeBefore.length;
          const blankEnd = blankStart + q.clozeLen;
          const overlapsStop = blankStart < (m.index + sw.length) && blankEnd > m.index;
          assert.equal(overlapsStop, false, `phrase "${en}" blanked stopword "${sw}" (${q.clozeBefore}[${ans}]${q.clozeAfter})`);
        }
      }
    }
  }
});

test('buildClozeQuestion: zero-shadowing phonics accuracy, consonant-checked endings, y-vowel fallback, case & avoidStart', () => {
  // Vowel team: cloudy -> ou vs ow/oa/oo/au
  const cloudy = buildClozeQuestion({ en: 'cloudy', zh: '多雲的' });
  assert.ok(cloudy && cloudy.clozeLen === 2 && cloudy.choices[cloudy.correctIdx].en === 'ou');
  assert.ok(cloudy.choices.every(c => ['ou', 'ow', 'oa', 'oo', 'au'].includes(c.en)));

  // Zero shadowing on au -> must be able to draw aw (August / autumn)
  let sawAw = false;
  for (let i = 0; i < 30; i++) {
    const q = buildClozeQuestion({ en: 'autumn', zh: '秋天' });
    if (q.choices.some(c => c.en.toLowerCase() === 'aw')) sawAw = true;
  }
  assert.ok(sawAw, 'expected autumn (au) to include aw distractor (no shadowing)');

  // Zero shadowing on initial wh -> must use ch/sh/th/ph, NEVER gn/kn/wr
  for (let i = 0; i < 30; i++) {
    const q = buildClozeQuestion({ en: 'white', zh: '白色' });
    assert.ok(q && q.choices[q.correctIdx].en === 'wh');
    assert.ok(q.choices.every(c => !['gn', 'kn', 'wr'].includes(c.en)), `white should not get silent-start fake distractors: ${q.choices.map(c => c.en).join(',')}`);
  }

  // Consonant-only -le/-el/-al/-il: pencil -> il OK, but tail/mile NEVER split ai/Magic-E
  const pencil = buildClozeQuestion({ en: 'pencil', zh: '鉛筆' });
  assert.ok(pencil && pencil.clozeLen === 2 && pencil.choices[pencil.correctIdx].en === 'il');
  for (let i = 0; i < 20; i++) {
    const tail = buildClozeQuestion({ en: 'tail', zh: '尾巴' });
    assert.equal(tail.choices[tail.correctIdx].en, 'ai', `tail should blank ai, not il (${tail.clozeBefore}[${tail.choices[tail.correctIdx].en}]${tail.clozeAfter})`);
    const mile = buildClozeQuestion({ en: 'mile', zh: '英里' });
    assert.equal(mile.clozeLen, 1, `mile should not split Magic-E -le (${mile.clozeBefore}[${mile.choices[mile.correctIdx].en}]${mile.clozeAfter})`);
  }

  // Silent gh in night/light never generates fake nk/ng/sh chunks
  for (let i = 0; i < 20; i++) {
    const night = buildClozeQuestion({ en: 'night', zh: '夜晚' });
    assert.equal(night.clozeLen, 1);
    assert.equal(night.choices[night.correctIdx].en, 'i');
  }

  // Secondary vowel y in sky/fly/cry
  for (const w of ['sky', 'fly', 'cry']) {
    const q = buildClozeQuestion({ en: w, zh: '詞' });
    assert.ok(q && q.clozeLen === 1 && q.choices[q.correctIdx].en === 'y', `${w} should blank secondary vowel y`);
  }

  // Picture bank avoidStart keeps initial letter visible on orange
  for (let i = 0; i < 20; i++) {
    const q = buildClozeQuestion({ en: 'orange', zh: '🍊 橘子', icon: '🍊' }, { avoidStart: true });
    assert.ok(q && q.clozeBefore.length > 0, `avoidStart should keep first letter of orange visible (${q.clozeBefore}__${q.clozeAfter})`);
  }

  // Capitalization preservation when blanking token index 0 (China -> Ch/Sh/Th/Wh)
  let sawCapitalChunk = false;
  for (let i = 0; i < 30; i++) {
    const q = buildClozeQuestion({ en: 'China', zh: '中國' });
    assert.ok(q);
    const ans = q.choices[q.correctIdx].en;
    if (q.clozeBefore.length === 0) {
      sawCapitalChunk = true;
      assert.ok(/^[A-Z][a-z]*$/.test(ans), `expected Title-case answer, got "${ans}"`);
      assert.ok(q.choices.every(c => /^[A-Z][a-z]*$/.test(c.en)), `expected all options Title-case: ${q.choices.map(c => c.en).join(',')}`);
    }
  }
  assert.ok(sawCapitalChunk, 'expected China to blank initial Ch digraph with Title-case options');

  // Diversity: multi-pattern word varies blank positions
  const positions = new Set();
  for (let i = 0; i < 25; i++) {
    const q = buildClozeQuestion({ en: 'teacher', zh: '老師' });
    positions.add(`${q.clozeBefore}_${q.clozeAfter}`);
  }
  assert.ok(positions.size >= 2, `expected teacher to vary blank positions, got ${[...positions].join(', ')}`);
});

test('buildClozeQuestion: performance budget (< 35ms for 1,700+ words)', () => {
  const words = ENGLISH_BANKS.flatMap(wb => wb.words);
  const t0 = performance.now();
  let generated = 0;
  for (const w of words) {
    if (buildClozeQuestion(w)) generated++;
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(generated > 1700);
  assert.ok(elapsedMs < 35, `buildClozeQuestion sweep (${words.length} words) took ${elapsedMs.toFixed(2)}ms (budget < 35ms)`);
});
