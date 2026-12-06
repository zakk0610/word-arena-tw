// Unit tests for pure question/word-bank logic. Run: npm run test:unit (node --test, no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WORDBANKS,
  getWordbankTag,
  parseWordLines,
  generateMathQuestion,
  generateClockQuestion
} from '../../js/wordbanks.js';

test('parseWordLines: tab / comma / space separators, star marks, blank lines', () => {
  const out = parseWordLines('apple\t蘋果\n\nbanana,香蕉*\ncat 貓\n  dog ， 狗  \nice cream 冰淇淋⭐\n');
  assert.deepEqual(out, [
    { en: 'apple', zh: '蘋果', star: false },
    { en: 'banana', zh: '香蕉', star: true },
    { en: 'cat', zh: '貓', star: false },
    { en: 'dog', zh: '狗', star: false },
    { en: 'ice cream', zh: '冰淇淋', star: true }
  ]);
});

test('parseWordLines: dedupes English case-insensitively and skips unparsable lines', () => {
  const out = parseWordLines('Apple 蘋果\napple 蘋果2\nlonelyword\n');
  assert.equal(out.length, 1);
  assert.equal(out[0].en, 'Apple');
});

test('built-in word banks: unique ids, vocab banks have >=4 unique words', () => {
  const ids = DEFAULT_WORDBANKS.map(w => w.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate word bank id');
  for (const wb of DEFAULT_WORDBANKS) {
    if (wb.kind === 'math' || wb.kind === 'clock') continue;
    assert.ok(wb.words.length >= 4, `${wb.id} has < 4 words`);
    const ens = wb.words.map(w => w.en.toLowerCase());
    assert.equal(new Set(ens).size, ens.length, `${wb.id} has duplicate English words`);
    for (const w of wb.words) assert.ok(w.en && w.zh, `${wb.id} has an empty en/zh entry`);
  }
});

test('American Family and Friends 4 (2nd Ed) banks: 5 review groups, US vocab, distinct zh', () => {
  const affIds = ['wb-aff4-u1-3', 'wb-aff4-u4-6', 'wb-aff4-u7-9', 'wb-aff4-u10-12', 'wb-aff4-u13-15'];
  const allEns = new Set();
  for (const id of affIds) {
    const wb = DEFAULT_WORDBANKS.find(w => w.id === id);
    assert.ok(wb, `missing ${id}`);
    assert.equal(wb.grade, '美語');
    assert.equal(wb.builtin, true);
    const zhs = wb.words.map(w => w.zh);
    assert.equal(new Set(zhs).size, zhs.length, `${id} has duplicate zh definitions`);
    assert.ok(wb.words.some(w => !w.star), `${id} should include core words`);
    assert.ok(wb.words.some(w => w.star), `${id} should include starred context words`);
    wb.words.forEach(w => allEns.add(w.en.toLowerCase()));
  }
  for (const usTerm of ['server', 'sneakers', 'traffic circle', 'gas station', 'cell phone', 'tv show', 'chips']) {
    assert.ok(allEns.has(usTerm), `missing US edition term: ${usTerm}`);
  }
});

test('耐吉 built-in bank: 38 words, distinct zh, corrected spellings', () => {
  const wb = DEFAULT_WORDBANKS.find(w => w.id === 'wb-naiji');
  assert.ok(wb, 'missing wb-naiji');
  assert.equal(wb.name, '耐吉');
  assert.equal(wb.builtin, true);
  assert.equal(wb.words.length, 38);
  assert.equal(new Set(wb.words.map(w => w.zh)).size, 38);
  for (const expected of ['sauce', 'January', 'February', 'pilgrim', 'arrive', 'instead of', 'disappeared', 'a pile of', 'laughed']) {
    assert.ok(wb.words.some(w => w.en === expected), `missing ${expected}`);
  }
});

test('wordbank tags: 小學, 進階英文 (耐吉 + 美語 + 1200字), 幼稚園 (大班 + 幼兒數學)', () => {
  const byTag = (tag) => DEFAULT_WORDBANKS.filter(wb => getWordbankTag(wb) === tag).map(wb => wb.id);
  assert.deepEqual(byTag('小學'), ['wb-star-3', 'wb-star-4', 'wb-star-5', 'wb-star-6']);
  assert.deepEqual(byTag('進階英文'), [
    'wb-moe-1200', 'wb-naiji',
    'wb-aff4-u1-3', 'wb-aff4-u4-6', 'wb-aff4-u7-9', 'wb-aff4-u10-12', 'wb-aff4-u13-15'
  ]);
  assert.deepEqual(byTag('幼稚園'), ['wb-k-pic', 'wb-math-add10', 'wb-math-k', 'wb-clock-k', 'wb-math-20']);
  const pic = DEFAULT_WORDBANKS.find(w => w.id === 'wb-k-pic');
  assert.equal(pic.name, '🍎 看圖學英文');
  assert.ok(!pic.name.includes('免認國字'));
});

const mathModes = [...new Set(DEFAULT_WORDBANKS.filter(w => w.kind === 'math').map(w => w.mathMode))];

for (const mode of mathModes) {
  test(`generateMathQuestion(${mode}): 4 unique choices, correct answer, non-negative`, () => {
    for (let i = 0; i < 2000; i++) {
      const q = generateMathQuestion(mode);
      assert.equal(q.choices.length, 4);
      const vals = q.choices.map(c => c.en);
      assert.equal(new Set(vals).size, 4, `duplicate choices: ${vals}`);
      assert.ok(q.correctIdx >= 0 && q.correctIdx < 4);
      assert.equal(q.choices[q.correctIdx].en, String(q.word.ans));
      assert.ok(vals.every(v => Number(v) >= 0), `negative choice: ${vals}`);
    }
  });
}

for (const dir of ['clock2time', 'time2clock']) {
  test(`generateClockQuestion(${dir}): 4 unique choices with a valid answer`, () => {
    for (let i = 0; i < 1000; i++) {
      const q = generateClockQuestion(dir);
      assert.equal(q.clockDir, dir);
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices.map(c => c.en)).size, 4);
      assert.ok(q.correctIdx >= 0 && q.correctIdx < 4);
    }
  });
}
