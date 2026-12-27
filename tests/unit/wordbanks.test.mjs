// Unit tests for pure question/word-bank logic. Run: npm run test:unit (node --test, no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_WORDBANKS,
  getWordbankTag,
  formatWordbankBadge,
  formatWordbankMeta,
  formatEditorHeading,
  formatEditorListLabel,
  formatEditorCount,
  parseWordLines,
  generateMathQuestion,
  generateZhuyinQuestion,
  ZHUYIN_SYMBOLS,
  generateClockQuestion
} from '../../js/wordbanks.js';
import { NAIJI_WORDS } from '../../js/wordbank-naiji.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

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

test('American Family and Friends 3 (2nd Ed) banks: 5 groups, US spelling, distinct zh', () => {
  const ids = ['wb-aff3-u1-3', 'wb-aff3-u4-6', 'wb-aff3-u7-9', 'wb-aff3-u10-12', 'wb-aff3-u13-15'];
  const allEns = new Set();
  for (const id of ids) {
    const wb = DEFAULT_WORDBANKS.find(w => w.id === id);
    assert.ok(wb, `missing ${id}`);
    assert.equal(wb.grade, '美語');
    assert.equal(wb.tag, '進階英文');
    assert.equal(wb.builtin, true);
    assert.ok(wb.words.length >= 40, `${id} too small`);
    const zhs = wb.words.map(w => w.zh);
    assert.equal(new Set(zhs).size, zhs.length, `${id} has duplicate zh definitions`);
    wb.words.forEach(w => allEns.add(w.en.toLowerCase()));
  }
  for (const us of ['fall', 'movie theater', 'pants', 'sports center', 'flashlight', 'trash can', 'sunscreen']) {
    assert.ok(allEns.has(us), `missing US edition term: ${us}`);
  }
  for (const uk of ['autumn', 'cinema', 'trousers', 'torch', 'sun cream', 'bin']) {
    assert.ok(!allEns.has(uk), `British term should not appear: ${uk}`);
  }
});

test('耐吉 built-in bank: 80 words in standalone module, distinct zh, corrected spellings', () => {
  const wb = DEFAULT_WORDBANKS.find(w => w.id === 'wb-naiji');
  assert.ok(wb, 'missing wb-naiji');
  assert.equal(wb.name, '耐吉');
  assert.equal(wb.builtin, true);
  assert.equal(wb.words, NAIJI_WORDS);
  assert.equal(wb.words.length, 80);
  assert.equal(new Set(wb.words.map(w => w.zh)).size, 80);
  assert.equal(new Set(wb.words.map(w => w.en.toLowerCase())).size, 80);
  for (const expected of [
    'sauce', 'January', 'February', 'pilgrim', 'arrive', 'instead of', 'disappeared', 'a pile of', 'laugh',
    'thought', 'expeditions', 'record', 'location', 'height', 'top of', 'explorer', 'porter',
    'equipment', 'oxygen', 'climbers', 'give up', 'summit', 'tent', 'slept',
    'message', 'another', 'other', 'sent', 'send', 'address', 'click',
    'subject', 'invitation', 'bowling', 'forward', 'looking forward', 'afterwards'
  ]) {
    assert.ok(wb.words.some(w => w.en === expected), `missing ${expected}`);
  }
});

test('wordbank tags: 小學, 進階英文 (耐吉 + 美語 + 1200字), 幼稚園 (大班 + 幼兒數學)', () => {
  const byTag = (tag) => DEFAULT_WORDBANKS.filter(wb => getWordbankTag(wb) === tag).map(wb => wb.id);
  assert.deepEqual(byTag('小學'), ['wb-star-3', 'wb-star-4', 'wb-star-5', 'wb-star-6']);
  assert.deepEqual(byTag('進階英文'), [
    'wb-moe-1200', 'wb-naiji',
    'wb-aff4-u1-3', 'wb-aff4-u4-6', 'wb-aff4-u7-9', 'wb-aff4-u10-12', 'wb-aff4-u13-15',
    'wb-aff3-u1-3', 'wb-aff3-u4-6', 'wb-aff3-u7-9', 'wb-aff3-u10-12', 'wb-aff3-u13-15'
  ]);
  assert.deepEqual(byTag('幼稚園'), [
    'wb-k-pic', 'wb-math-add10', 'wb-math-k', 'wb-clock-k', 'wb-clock-5m', 'wb-zhuyin-k', 'wb-math-20', 'wb-math-sub20'
  ]);
  const pic = DEFAULT_WORDBANKS.find(w => w.id === 'wb-k-pic');
  assert.equal(pic.name, '🍎 看圖學英文');
  assert.ok(!pic.name.includes('免認國字'));
});

function extractCjkBigrams(str) {
  const runs = String(str || '').match(/[\u4e00-\u9fff]{2,}/g) || [];
  const bigrams = new Set();
  for (const run of runs) {
    for (let i = 0; i < run.length - 1; i++) bigrams.add(run.slice(i, i + 2));
  }
  return bigrams;
}

test('wordbank card copy: zero title-echo, zero badge-echo, and zero builtin/readonly spam', () => {
  const weakWb = {
    id: 'wb-weak-auto',
    name: '🔥 常見錯字特訓',
    grade: '錯字',
    builtin: true,
    isWeakVirtual: true,
    words: [
      { en: 'cat', zh: '貓', star: false },
      { en: 'dog', zh: '狗', star: false },
      { en: 'sun', zh: '太陽', star: false },
      { en: 'moon', zh: '月亮', star: false }
    ]
  };
  const customDefault = {
    id: 'wb-custom-1',
    name: '我的題庫 1',
    grade: '自訂',
    builtin: false,
    words: [
      { en: 'apple', zh: '蘋果', star: true },
      { en: 'banana', zh: '香蕉', star: false },
      { en: 'grape', zh: '葡萄', star: false },
      { en: 'peach', zh: '桃子', star: false }
    ]
  };
  const customGrade = {
    id: 'wb-custom-2',
    name: '小五期中考',
    grade: '小五',
    builtin: false,
    words: customDefault.words
  };
  const allSamples = [weakWb, customDefault, customGrade, ...DEFAULT_WORDBANKS];

  for (const wb of allSamples) {
    assert.doesNotMatch(
      wb.name,
      /免認國字|整點與半點|複製版|★[3-7]|#\d+|\/\//,
      `${wb.id}: name "${wb.name}" contains banned filler or dev code`
    );

    const badge = formatWordbankBadge(wb, allSamples, '全部');
    const meta = formatWordbankMeta(wb, { showBadge: !!badge, activeFilter: '全部' });

    // Never spam 內建 / 唯讀 on every list row
    assert.doesNotMatch(meta, /內建|唯讀/, `${wb.id}: meta "${meta}" should not repeat 內建/唯讀`);

    // Badge must never echo text already in wb.name
    if (badge) {
      assert.ok(
        !wb.name.includes(badge),
        `${wb.id}: badge "${badge}" duplicates wb.name "${wb.name}"`
      );
    }

    // If badge already displays 自訂, meta must not echo 自訂
    if (badge === '自訂') {
      assert.ok(!meta.includes('自訂'), `${wb.id}: meta "${meta}" duplicates 自訂 badge`);
    }

    // Zero title-echo: no meta segment may repeat a 2+ char CJK phrase or number range from wb.name
    const nameBigrams = extractCjkBigrams(wb.name);
    const nameRanges = wb.name.match(/\d+\s*[–\-]\s*\d+/g) || [];
    for (const seg of meta.split('·').map(s => s.trim()).filter(Boolean)) {
      for (const bg of extractCjkBigrams(seg)) {
        assert.ok(
          !nameBigrams.has(bg),
          `${wb.id}: meta segment "${seg}" echoes "${bg}" from wb.name "${wb.name}"`
        );
      }
      for (const rng of nameRanges) {
        assert.ok(
          !seg.includes(rng),
          `${wb.id}: meta segment "${seg}" echoes range "${rng}" from wb.name "${wb.name}"`
        );
      }
    }
  }

  // Single-grade filter tabs (e.g. 幼稚園 -> all 大班, 自訂 -> all 自訂) must omit redundant uniform badges
  const kBanks = DEFAULT_WORDBANKS.filter(wb => getWordbankTag(wb) === '幼稚園');
  for (const wb of kBanks) {
    assert.equal(formatWordbankBadge(wb, kBanks, '幼稚園'), '', `${wb.id}: uniform 大班 badge should be omitted under 幼稚園`);
  }
  assert.equal(formatWordbankBadge(customDefault, [customDefault], '自訂'), '');
  assert.ok(!formatWordbankMeta(customDefault, { showBadge: false, activeFilter: '自訂' }).includes('自訂'));

  // Custom bank with grade 小五 still marks 自訂 under 全部 (since badge is omitted/different)
  assert.equal(formatWordbankBadge(customGrade, allSamples, '全部'), '');
  assert.ok(formatWordbankMeta(customGrade, { showBadge: false, activeFilter: '全部' }).includes('自訂'));

  // Custom bank manually named with 自訂 must not echo 自訂 in badge or meta
  const customNamedSelf = { ...customDefault, id: 'wb-custom-3', name: '自訂單字' };
  assert.equal(formatWordbankBadge(customNamedSelf, allSamples, '全部'), '');
  assert.ok(!formatWordbankMeta(customNamedSelf, { showBadge: false, activeFilter: '全部' }).includes('自訂'));

  // Multi-grade filter tab (進階英文: 國中 + 美語) keeps 美語 badge where not echoed in name
  const advBanks = DEFAULT_WORDBANKS.filter(wb => getWordbankTag(wb) === '進階英文');
  assert.equal(formatWordbankBadge(DEFAULT_WORDBANKS.find(w => w.id === 'wb-moe-1200'), advBanks, '進階英文'), '');
  assert.equal(formatWordbankBadge(DEFAULT_WORDBANKS.find(w => w.id === 'wb-naiji'), advBanks, '進階英文'), '美語');
});

test('wordbank editor copy: concise headings, subject-accurate math/clock labels, no 0-star noise', () => {
  const vocabBuiltin = DEFAULT_WORDBANKS.find(w => w.id === 'wb-star-3');
  const mathWb = DEFAULT_WORDBANKS.find(w => w.id === 'wb-math-add10');
  const clockWb = DEFAULT_WORDBANKS.find(w => w.id === 'wb-clock-k');
  const customWb = { id: 'wb-c', name: '我的題庫 1', grade: '自訂', builtin: false, words: [] };

  const builtinHeading = formatEditorHeading(vocabBuiltin);
  assert.equal(builtinHeading, '內建題庫（唯讀）');
  assert.doesNotMatch(builtinHeading, /點右側|可修改|複製一份/);
  assert.equal(formatEditorHeading(customWb), '編輯題庫');

  // Math & clock banks must never be described as 單字 or 共 4 字
  for (const dynWb of [mathWb, clockWb]) {
    const label = formatEditorListLabel(dynWb);
    const count = formatEditorCount(dynWb, dynWb.words);
    assert.equal(label, '範例題目');
    assert.ok(!label.includes('單字'), `${dynWb.id}: list label must not say 單字`);
    assert.equal(count, '隨機出題（以下為範例）');
    assert.doesNotMatch(count, /共 \d+ 字|重點單字/);
  }

  // Built-in vocab hides paste hint; custom shows concise hint
  assert.equal(formatEditorListLabel(vocabBuiltin), '單字列表');
  assert.match(formatEditorListLabel(customWb), /Excel/);

  // Vocab count omits 0-star noise and avoids repeating 字 twice
  const noStars = [
    { en: 'a', zh: '一', star: false },
    { en: 'b', zh: '二', star: false },
    { en: 'c', zh: '三', star: false },
    { en: 'd', zh: '四', star: false }
  ];
  assert.equal(formatEditorCount(customWb, noStars), '共 4 字');
  assert.equal(formatEditorCount(customWb, [{ en: 'a', zh: '一', star: true }]), '共 1 字 · ⭐ 1 重點（至少需 4 字）');
  assert.equal(formatEditorCount(vocabBuiltin, vocabBuiltin.words), '共 46 字 · ⭐ 19 重點');
});

test('built-in word entries: no redundant grammatical filler or ⭐ icon collision', () => {
  const ALLOWED_PAREN_NOTES = new Set([
    '熱飲', '冷飲', '可數', '不可數', '名詞', '動詞', '過去式', '貨幣', '液體', '錢、時間'
  ]);

  for (const wb of DEFAULT_WORDBANKS) {
    if (wb.kind === 'math' || wb.kind === 'clock') continue;
    const baseZhCounts = new Map();
    for (const w of wb.words) {
      const bare = w.zh.replace(/（[^）]*）|\([^)]*\)/g, '').trim();
      baseZhCounts.set(bare, (baseZhCounts.get(bare) || 0) + 1);
    }

    for (const w of wb.words) {
      assert.doesNotMatch(
        w.zh,
        /[（(](?:複數|的|母|們)[）)]/,
        `${wb.id} "${w.en}": redundant parenthetical filler in "${w.zh}"`
      );
      assert.ok(!w.zh.includes('土司'), `${wb.id} "${w.en}": use Taiwan spelling 吐司 instead of 土司`);

      for (const m of w.zh.matchAll(/[（(]([^）)]+)[）)]/g)) {
        const note = m[1];
        assert.ok(
          ALLOWED_PAREN_NOTES.has(note),
          `${wb.id} "${w.en}": unexpected parenthetical filler "（${note}）" in "${w.zh}"`
        );
        if (note === '過去式') {
          const bare = w.zh.replace(/（[^）]*）|\([^)]*\)/g, '').trim();
          assert.ok(
            (baseZhCounts.get(bare) || 0) >= 2,
            `${wb.id} "${w.en}": （過去式） is only allowed when base meaning "${bare}" also exists in the same bank`
          );
        }
      }

      if (wb.kind === 'picture' && w.star) {
        assert.notEqual(w.icon, '⭐', `${wb.id} "${w.en}": starred picture entry must not use ⭐ icon (collides with ⭐重點)`);
        assert.ok(!w.zh.startsWith('⭐'), `${wb.id} "${w.en}": starred picture zh must not start with ⭐`);
      }
    }
  }
});

test('Settings & Setup UI files share wordbank formatters and block copy regressions', () => {
  const indexHtml = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
  const teacherJs = fs.readFileSync(path.join(REPO_ROOT, 'js/ui-teacher.js'), 'utf8');
  const setupJs = fs.readFileSync(path.join(REPO_ROOT, 'js/ui-setup.js'), 'utf8');
  const appJs = fs.readFileSync(path.join(REPO_ROOT, 'js/app.js'), 'utf8');

  // HTML guards
  assert.ok(!indexHtml.includes('選擇題庫（可複選）'), 'index.html: remove redundant （可複選）');
  assert.ok(!indexHtml.includes('<span>全部題庫</span>'), 'index.html: avoid 全部題庫 above 全部 filter pill');
  assert.ok(!indexHtml.includes('新增自訂題庫'), 'index.html: use concise ＋ 新增題庫');

  // Both views must route through the shared formatters so Settings & Setup never drift apart again
  for (const [name, src] of [['js/ui-teacher.js', teacherJs], ['js/ui-setup.js', setupJs]]) {
    assert.ok(src.includes('formatWordbankBadge'), `${name} must use shared formatWordbankBadge`);
    assert.ok(src.includes('formatWordbankMeta'), `${name} must use shared formatWordbankMeta`);
  }

  // Block specific regressions in Settings / Setup / App
  assert.doesNotMatch(
    teacherJs,
    /內建（唯讀）|點右側|重點單字|🔊 試聽|完整題庫共/,
    'js/ui-teacher.js contains banned redundant copy'
  );
  assert.doesNotMatch(
    setupJs,
    /看鐘選時間|1–10 純加法|純數字加減|自動彙整常錯|看圖聽音/,
    'js/ui-setup.js contains banned echoing meta copy'
  );
  assert.doesNotMatch(
    appJs,
    /自訂題庫 #|（複製版）|已複製為可編輯題庫/,
    'js/app.js contains banned dev # or verbose copy'
  );
});

const mathModes = [...new Set(DEFAULT_WORDBANKS.filter(w => w.kind === 'math' && w.mathMode !== 'zhuyin').map(w => w.mathMode))];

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
  test(`generateClockQuestion(${dir}, k30): 4 unique choices with a valid answer`, () => {
    for (let i = 0; i < 1000; i++) {
      const q = generateClockQuestion(dir);
      assert.equal(q.clockDir, dir);
      assert.equal(q.clockMode, 'k30');
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices.map(c => c.en)).size, 4);
      assert.ok(q.correctIdx >= 0 && q.correctIdx < 4);
      assert.ok(q.word.minute === 0 || q.word.minute === 30);
    }
  });

  test(`generateClockQuestion(${dir}, k5): 4 unique 5-minute choices and non-half-hour coverage`, () => {
    const seenMinutes = new Set();
    for (let i = 0; i < 1500; i++) {
      const q = generateClockQuestion(dir, null, 'k5');
      assert.equal(q.clockDir, dir);
      assert.equal(q.clockMode, 'k5');
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices.map(c => c.en)).size, 4);
      assert.ok(q.correctIdx >= 0 && q.correctIdx < 4);
      assert.equal(q.word.minute % 5, 0);
      assert.ok(q.choices.every(c => c.minute % 5 === 0));
      seenMinutes.add(q.word.minute);
    }
    assert.equal(seenMinutes.size, 12, 'k5 should cover all 12 five-minute marks (0..55)');
  });
}

test('generateClockQuestion k5 formats 05分/10分/35分 and wb-clock-5m meta', () => {
  const q05 = generateClockQuestion('clock2time', { hour: 2, minute: 5 }, 'k5');
  assert.equal(q05.word.timeStr, '2:05');
  assert.equal(q05.word.zhFull, '2點05分');
  const q35 = generateClockQuestion('time2clock', { hour: 5, minute: 35 }, 'k5');
  assert.equal(q35.word.timeStr, '5:35');
  assert.equal(q35.word.zhFull, '5點35分');
  assert.equal(q35.speechZh, '5點35分');
  const clock5m = DEFAULT_WORDBANKS.find(w => w.id === 'wb-clock-5m');
  assert.ok(clock5m);
  assert.equal(formatWordbankMeta(clock5m), '隨機出題 · 5分刻度');
});

function parseExpr(en) {
  const m = /^(\d+) ([+-]) (\d+)(?: = \?)?$/.exec(en);
  assert.ok(m, `bad expression ${en}`);
  return { a: Number(m[1]), op: m[2], b: Number(m[3]) };
}

test('math banks: 10以內減法 / 20以內加法 / 20以內減法 are split and single-operator', () => {
  const find = (id) => DEFAULT_WORDBANKS.find(w => w.id === id);
  assert.equal(find('wb-math-k').name, '➖ 10 以內減法');
  assert.equal(find('wb-math-k').mathMode, 'sub10');
  assert.equal(find('wb-math-20').name, '➕ 20 以內加法');
  assert.equal(find('wb-math-20').mathMode, 'add20');
  assert.equal(find('wb-math-sub20').name, '➖ 20 以內減法');
  assert.equal(find('wb-math-sub20').mathMode, 'sub20');
  for (const id of ['wb-math-k', 'wb-math-sub20']) {
    for (const w of find(id).words) assert.equal(parseExpr(w.en).op, '-', `${id} sample ${w.en}`);
  }
  assert.ok(find('wb-math-20').words.every(w => parseExpr(w.en).op === '+'));
  for (const bank of DEFAULT_WORDBANKS.filter(w => w.kind === 'math' && w.mathMode !== 'zhuyin')) {
    for (const w of bank.words) {
      const { a, op, b } = parseExpr(w.en);
      assert.equal(String(op === '+' ? a + b : a - b), w.zh, `${bank.id}: ${w.en} sample answer wrong`);
    }
  }
});

for (const [mode, op, max] of [['sub10', '-', 10], ['add20', '+', 20], ['sub20', '-', 20]]) {
  test(`generateMathQuestion(${mode}): only "${op}" questions within ${max}`, () => {
    for (let i = 0; i < 1500; i++) {
      const q = generateMathQuestion(mode);
      const { a, op: o, b } = parseExpr(q.word.en);
      assert.equal(o, op, `${mode} produced ${q.word.en}`);
      assert.ok(a <= max && a >= 1 && b >= 1);
      assert.ok(q.word.ans >= 1 && q.word.ans <= max);
      assert.equal(q.word.ans, op === '+' ? a + b : a - b);
    }
  });
}

test('legacy k10 mathMode falls back to subtraction-only (no mixed 加減)', () => {
  for (let i = 0; i < 500; i++) assert.equal(parseExpr(generateMathQuestion('k10').word.en).op, '-');
});

test('generateZhuyinQuestion: 37 symbols, 4 unique choices, correct answer, speaks exemplar', () => {
  assert.equal(ZHUYIN_SYMBOLS.length, 37);
  assert.equal(new Set(ZHUYIN_SYMBOLS.map(z => z.sym)).size, 37);
  assert.equal(new Set(ZHUYIN_SYMBOLS.map(z => z.say)).size, 37);
  const seen = new Set();
  for (let i = 0; i < 3000; i++) {
    const q = generateMathQuestion('zhuyin');
    assert.equal(q.isZhuyin, true);
    assert.equal(q.isMath, true);
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices.map(c => c.en)).size, 4);
    assert.equal(q.choices[q.correctIdx].en, q.word.en);
    assert.ok(q.speechZh && q.speechZh === q.word.zh);
    assert.ok(q.choices.every(c => ZHUYIN_SYMBOLS.some(z => z.sym === c.en)));
    seen.add(q.word.en);
  }
  assert.equal(seen.size, 37, 'every symbol must be asked eventually');
  assert.equal(generateZhuyinQuestion('ㄆ').word.en, 'ㄆ');
});

test('zhuyin bank: kindergarten tag, dynamic math-kind, selectable as 注音-only', () => {
  const wb = DEFAULT_WORDBANKS.find(w => w.id === 'wb-zhuyin-k');
  assert.ok(wb);
  assert.equal(wb.tag, '幼稚園');
  assert.equal(wb.mathMode, 'zhuyin');
  assert.equal(wb.name, '🔤 注音符號');
});

test('generateZhuyinQuestion: no ambiguous distractors (initial/vowel pools stay separate, ㄝ never offers ㄧ)', () => {
  const isVowel = (sym) => ZHUYIN_SYMBOLS.find(z => z.sym === sym).group === 'vowel';
  for (const { sym } of ZHUYIN_SYMBOLS) {
    for (let i = 0; i < 200; i++) {
      const q = generateZhuyinQuestion(sym);
      assert.equal(q.word.en, sym);
      assert.equal(q.choices[q.correctIdx].en, sym);
      assert.ok(q.choices.every(c => isVowel(c.en) === isVowel(sym)), `${sym}: mixed initial/vowel choices`);
      if (sym === 'ㄝ') assert.ok(!q.choices.some(c => c.en === 'ㄧ'), 'ㄝ exemplar 耶 also sounds ㄧ');
    }
  }
});
