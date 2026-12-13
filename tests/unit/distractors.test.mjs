// Unit tests for smart distractor selection, exclusion red lines, isolation, and performance.
// Run: npm run test:unit (node --test, no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  extractWordFeatures,
  getDistractorIndex,
  pickSmartDistractors
} from '../../js/distractors.js';
import { DEFAULT_WORDBANKS } from '../../js/wordbanks.js';
import { ctx, buildWeakWordbank, getSelectedWb, WEAK_WB_ID } from '../../js/state.js';

const ALL_DIRS = ['en2zh', 'zh2en', 'listen', 'listen2en'];
const ENG_WBS = DEFAULT_WORDBANKS.filter(wb => wb.kind !== 'math' && wb.kind !== 'clock');
const ENG_IDS = ENG_WBS.map(wb => wb.id);

// Matches leading standard/pictographic emojis and keycap sequences (e.g. 1️⃣, 5️⃣, 🍎, ☀️).
const LEADING_EMOJI_RE = /^(?:(?:[0-9#*]\uFE0F?\u20E3|[\p{Extended_Pictographic}\u2600-\u27BF])[\uFE0F\u200D\u20E3]*\s*)+/u;

const BUILTIN_HOMOPHONE_GROUPS = [
  ['be', 'bee'],
  ['buy', 'by'],
  ['eye', 'i'],
  ['for', 'four'],
  ['hear', 'here'],
  ['hi', 'high'],
  ['know', 'no'],
  ['meat', 'meet'],
  ['pair', 'pear'],
  ['right', 'write'],
  ['sail', 'sale'],
  ['sea', 'see'],
  ['son', 'sun'],
  ['to', 'too', 'two'],
  ['weak', 'week'],
  ['wear', 'where'],
  ['weather', 'whether'],
  ['ant', 'aunt'],
  ['close', 'clothes'],
  ['miss', 'ms.'],
  ['poor', 'pour'],
  ['read', 'red']
];

const HOMOPHONE_GROUP_MAP = new Map();
BUILTIN_HOMOPHONE_GROUPS.forEach((group, idx) => {
  for (const w of group) HOMOPHONE_GROUP_MAP.set(w, idx + 1);
});

function normEn(en) {
  return String(en || '').trim().toLowerCase();
}

function hasLeadingEmoji(zh) {
  return LEADING_EMOJI_RE.test(String(zh || '').trim());
}

function splitSenses(s) {
  return s.split(/[；;／/、]/).map(x => x.trim()).filter(Boolean);
}

function parseZhForTest(zh) {
  const clean = String(zh || '').trim().replace(LEADING_EMOJI_RE, '').trim();
  const hasParen = /[（(][^）)]+[）)]/.test(clean);
  const bare = clean.replace(/[（(][^）)]*[）)]/g, '').replace(/[…\.]+/g, '').trim();
  return {
    clean,
    bare,
    hasParen,
    raw: splitSenses(clean),
    bareSenses: splitSenses(bare)
  };
}

function arraysOverlap(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (b.includes(a[i])) return true;
  }
  return false;
}

function hasZhSenseConflict(zhA, zhB) {
  const a = parseZhForTest(zhA);
  const b = parseZhForTest(zhB);
  if (arraysOverlap(a.raw, b.raw)) return true;
  if (arraysOverlap(a.bareSenses, b.bareSenses) && !(a.hasParen && b.hasParen)) return true;
  return false;
}

function assertValidChoices(res, targetWord, expectedLen = 4, label = '') {
  assert.ok(res && Array.isArray(res.choices), `${label}: choices must be an array`);
  assert.equal(res.choices.length, expectedLen, `${label}: expected ${expectedLen} choices, got ${res.choices.length}`);
  assert.ok(
    Number.isInteger(res.correctIdx) && res.correctIdx >= 0 && res.correctIdx < expectedLen,
    `${label}: invalid correctIdx=${res.correctIdx}`
  );
  assert.equal(
    normEn(res.choices[res.correctIdx].en),
    normEn(targetWord.en),
    `${label}: choices[correctIdx] (${res.choices[res.correctIdx].en}) != target (${targetWord.en})`
  );
  const uniqueEns = new Set(res.choices.map(c => normEn(c.en)));
  assert.equal(
    uniqueEns.size,
    expectedLen,
    `${label}: duplicate English choices [${res.choices.map(c => c.en).join(', ')}]`
  );
  assert.equal(typeof res.isPicture, 'boolean', `${label}: isPicture must be boolean`);
}

function assertNoPairwiseZhConflict(choices, label = '') {
  for (let i = 0; i < choices.length; i++) {
    for (let j = i + 1; j < choices.length; j++) {
      assert.equal(
        hasZhSenseConflict(choices[i].zh, choices[j].zh),
        false,
        `${label}: zh sense conflict between "${choices[i].en}" (${choices[i].zh}) and "${choices[j].en}" (${choices[j].zh})`
      );
    }
  }
}

function assertNoPairwiseHomophone(choices, label = '') {
  for (let i = 0; i < choices.length; i++) {
    const g1 = HOMOPHONE_GROUP_MAP.get(normEn(choices[i].en));
    if (!g1) continue;
    for (let j = i + 1; j < choices.length; j++) {
      const g2 = HOMOPHONE_GROUP_MAP.get(normEn(choices[j].en));
      assert.notEqual(
        g1,
        g2,
        `${label}: homophone collision between "${choices[i].en}" and "${choices[j].en}"`
      );
    }
  }
}

function bigramDice(a, b) {
  const s1 = String(a || '').toLowerCase().replace(/[^a-z]/g, '');
  const s2 = String(b || '').toLowerCase().replace(/[^a-z]/g, '');
  if (s1.length < 2 || s2.length < 2) return s1 === s2 ? 1 : 0;
  const g1 = new Set();
  for (let i = 0; i < s1.length - 1; i++) g1.add(s1.slice(i, i + 2));
  const g2 = new Set();
  for (let i = 0; i < s2.length - 1; i++) g2.add(s2.slice(i, i + 2));
  let inter = 0;
  for (const g of g1) if (g2.has(g)) inter++;
  return (2 * inter) / (g1.size + g2.size);
}

function testPhoneticKey(en) {
  let s = String(en || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!s) return '';
  s = s
    .replace(/^kn/, 'n')
    .replace(/^wr/, 'r')
    .replace(/^wh/, 'w')
    .replace(/^ps/, 's')
    .replace(/^gh/, 'g')
    .replace(/igh/g, 'i')
    .replace(/ough/g, 'o')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'kw')
    .replace(/tch|sh|ch/g, 'X')
    .replace(/th/g, 'T')
    .replace(/dg/g, 'j')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/g(?=[eiy])/g, 'j')
    .replace(/x/g, 'ks')
    .replace(/ng/g, 'N');
  if (s.length > 3 && !s.endsWith('le')) s = s.replace(/e$/, '');
  s = s
    .replace(/ee|ea|ie|ei/g, 'i')
    .replace(/oo|ou|ow|u/g, 'u')
    .replace(/ai|ay|a/g, 'a')
    .replace(/oa|o/g, 'o')
    .replace(/e/g, 'i')
    .replace(/(.)\1+/g, '$1');
  return s;
}

function testConsKey(en) {
  const s = String(en || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!s) return '';
  return (s[0] + s.slice(1).replace(/[aeiou]/g, '')).replace(/(.)\1+/g, '$1');
}

function testPhonSim(enA, enB) {
  const pA = testPhoneticKey(enA);
  const pB = testPhoneticKey(enB);
  if (pA && pA === pB) return 1;
  const cA = testConsKey(enA);
  const cB = testConsKey(enB);
  const d = pA.length < 2 || pB.length < 2 ? (pA === pB ? 1 : 0) : bigramDice(pA, pB);
  return 0.6 * d + 0.4 * (cA && cA === cB ? 1 : 0);
}

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandomDistractors(words, targetWord, rng) {
  const targetEn = normEn(targetWord.en);
  const out = [];
  const seen = new Set([targetEn]);
  while (out.length < 3 && seen.size < words.length) {
    const w = words[Math.floor(rng() * words.length)];
    const k = normEn(w.en);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(w);
    }
  }
  return out;
}

function findByEn(wb, en) {
  const target = normEn(en);
  const found = wb.words.find(w => normEn(w.en) === target);
  assert.ok(found, `word "${en}" not found in wordbank`);
  return found;
}

// ---------------------------------------------------------------------------
// 1. Structural invariants: all 17 built-in English banks × all words × 4 dirs
// ---------------------------------------------------------------------------
test('1. structural invariants: all 17 built-in English wordbanks × all words × 4 dirs', () => {
  assert.equal(ENG_WBS.length, 17, `expected 17 built-in English wordbanks, got ${ENG_WBS.length}`);
  let totalChecked = 0;
  for (const wbDef of ENG_WBS) {
    const wb = getSelectedWb([wbDef.id]);
    assert.equal(wb.words.length, wbDef.words.length, `${wbDef.id} word count mismatch`);
    for (const word of wb.words) {
      for (const dir of ALL_DIRS) {
        const res = pickSmartDistractors(wb, word, dir);
        assertValidChoices(res, word, 4, `${wbDef.id}/${word.en}/${dir}`);
        totalChecked++;
      }
    }
  }
  assert.ok(totalChecked >= 7000, `expected >= 7000 invariant checks, got ${totalChecked}`);
});

// ---------------------------------------------------------------------------
// 2. Zero Chinese synonym conflict gate + double-paren contrast safety
// ---------------------------------------------------------------------------
test('2. zero Chinese synonym conflict gate: wb-moe-1200, merged 17 banks, high-risk pairs, double-paren contrast', () => {
  const moeWb = getSelectedWb(['wb-moe-1200']);
  const mergedWb = getSelectedWb(ENG_IDS);
  assert.equal(mergedWb.words.length, 1643);

  // Broad sampling: 600 on wb-moe-1200 + 600 on merged 17 banks = 1,200 questions across all 4 dirs
  for (let i = 0; i < 600; i++) {
    const w = moeWb.words[(i * 2) % moeWb.words.length];
    const dir = ALL_DIRS[i % 4];
    const res = pickSmartDistractors(moeWb, w, dir);
    assertValidChoices(res, w, 4, `moe/${w.en}/${dir}`);
    assertNoPairwiseZhConflict(res.choices, `moe/${w.en}/${dir}`);
  }
  for (let i = 0; i < 600; i++) {
    const w = mergedWb.words[(i * 3) % mergedWb.words.length];
    const dir = ALL_DIRS[i % 4];
    const res = pickSmartDistractors(mergedWb, w, dir);
    assertValidChoices(res, w, 4, `merged/${w.en}/${dir}`);
    assertNoPairwiseZhConflict(res.choices, `merged/${w.en}/${dir}`);
  }

  // Targeted stress on 8 high-risk synonym/emoji/paren pairs: 60 draws each (30 per direction)
  const highRiskPairs = [
    ['sunny', 'fine'],
    ['difficult', 'hard'],
    ['angry', 'mad'],
    ['good', 'nice'],
    ['apples', 'apple'],
    ['shoes', 'shoe'],
    ['some', 'a few'],
    ['bear', 'bears']
  ];
  for (const [enA, enB] of highRiskPairs) {
    const wA = findByEn(mergedWb, enA);
    const wB = findByEn(mergedWb, enB);
    for (let i = 0; i < 60; i++) {
      const target = i < 30 ? wA : wB;
      const forbidden = normEn(i < 30 ? enB : enA);
      const dir = ALL_DIRS[i % 4];
      const res = pickSmartDistractors(mergedWb, target, dir);
      assertValidChoices(res, target, 4, `highRisk/${target.en}/${dir}`);
      assertNoPairwiseZhConflict(res.choices, `highRisk/${target.en}/${dir}`);
      assert.equal(
        res.choices.some(c => normEn(c.en) === forbidden),
        false,
        `high-risk synonym "${forbidden}" leaked into "${target.en}" (${dir})`
      );
    }
  }

  // Explicitly test Emoji-prefix bypass: apples (蘋果) vs apple (🍎 蘋果) in wb-star-4 + wb-k-pic
  const s4PicWb = getSelectedWb(['wb-star-4', 'wb-k-pic']);
  const applesW = findByEn(s4PicWb, 'apples');
  const applePicW = findByEn(s4PicWb, 'apple');
  assert.ok(hasLeadingEmoji(applePicW.zh), 'expected apple in wb-star-4 + wb-k-pic to carry leading Emoji');
  for (let i = 0; i < 60; i++) {
    const target = i < 30 ? applesW : applePicW;
    const forbidden = i < 30 ? 'apple' : 'apples';
    const dir = ALL_DIRS[i % 4];
    const res = pickSmartDistractors(s4PicWb, target, dir);
    assertValidChoices(res, target, 4, `emojiSyn/${target.en}/${dir}`);
    assertNoPairwiseZhConflict(res.choices, `emojiSyn/${target.en}/${dir}`);
    assert.equal(
      res.choices.some(c => normEn(c.en) === forbidden),
      false,
      `emoji-prefix synonym "${forbidden}" leaked into "${target.en}" (${dir})`
    );
  }

  // Double-parenthesis deliberate contrast pairs: valid structure, no error, and allowed as valid contrast
  const star6Wb = getSelectedWb(['wb-star-6']);
  const doubleParenChecks = [
    { wb: moeWb, a: 'choice', b: 'choose' },
    { wb: star6Wb, a: 'a cup of', b: 'a glass of' }
  ];
  for (const { wb, a, b } of doubleParenChecks) {
    const wA = findByEn(wb, a);
    const wB = findByEn(wb, b);
    for (const dir of ALL_DIRS) {
      assertValidChoices(pickSmartDistractors(wb, wA, dir), wA, 4, `doubleParen/${a}/${dir}`);
      assertValidChoices(pickSmartDistractors(wb, wB, dir), wB, 4, `doubleParen/${b}/${dir}`);
    }
    // Controlled 6-word bank verifies Tier 1 permits double-paren contrast (4 unrelated words prevent fallback)
    const controlledWb = {
      id: `test-dp-${a}`,
      words: [
        { en: wA.en, zh: wA.zh, star: false },
        { en: wB.en, zh: wB.zh, star: false },
        { en: 'elephant', zh: '大象', star: false },
        { en: 'mountain', zh: '高山', star: false },
        { en: 'Tuesday', zh: '星期二', star: false },
        { en: 'umbrella', zh: '雨傘', star: false }
      ]
    };
    let pairedHits = 0;
    for (let i = 0; i < 40; i++) {
      const res = pickSmartDistractors(controlledWb, controlledWb.words[0], 'en2zh');
      assertValidChoices(res, controlledWb.words[0], 4, `dpCtrl/${a}`);
      if (res.choices.some(c => normEn(c.en) === normEn(b))) pairedHits++;
    }
    assert.ok(pairedHits > 0, `expected double-paren contrast "${b}" to remain eligible for "${a}"`);
  }
});

// ---------------------------------------------------------------------------
// 3. Zero homophone collision in both listen modes + visual & whitelist checks
// ---------------------------------------------------------------------------
test('3. zero homophone collision in listen & listen2en + visual write/right + whitelist non-overblocking', () => {
  const mergedWb = getSelectedWb(ENG_IDS);

  // All 22 built-in homophone groups × 40 draws in BOTH listen and listen2en
  for (const group of BUILTIN_HOMOPHONE_GROUPS) {
    const members = group.map(en => findByEn(mergedWb, en));
    for (const dir of ['listen', 'listen2en']) {
      for (let i = 0; i < 40; i++) {
        const target = members[i % members.length];
        const res = pickSmartDistractors(mergedWb, target, dir);
        assertValidChoices(res, target, 4, `homo/${target.en}/${dir}`);
        assertNoPairwiseHomophone(res.choices, `homo/${target.en}/${dir}`);
      }
    }
  }

  // Visual zh2en allows write -> right (not over-blocked), while listen/listen2en strictly block it
  const moeWb = getSelectedWb(['wb-moe-1200']);
  const writeRightWb = {
    id: 'test-write-right',
    words: [
      findByEn(moeWb, 'write'),
      findByEn(moeWb, 'right'),
      findByEn(moeWb, 'apple'),
      findByEn(moeWb, 'river'),
      findByEn(moeWb, 'music'),
      findByEn(moeWb, 'table'),
      findByEn(moeWb, 'tiger'),
      findByEn(moeWb, 'cloud'),
      findByEn(moeWb, 'pizza'),
      findByEn(moeWb, 'lemon')
    ]
  };
  let visualHits = 0;
  let listenHits = 0;
  for (let i = 0; i < 40; i++) {
    const vis = pickSmartDistractors(writeRightWb, writeRightWb.words[0], 'zh2en');
    assertValidChoices(vis, writeRightWb.words[0], 4, 'writeRight/zh2en');
    if (vis.choices.some(c => normEn(c.en) === 'right')) visualHits++;

    for (const lDir of ['listen', 'listen2en']) {
      const aud = pickSmartDistractors(writeRightWb, writeRightWb.words[0], lDir);
      assertValidChoices(aud, writeRightWb.words[0], 4, `writeRight/${lDir}`);
      if (aud.choices.some(c => normEn(c.en) === 'right')) listenHits++;
    }
  }
  assert.ok(visualHits > 0, 'visual zh2en should still allow "write" to draw "right"');
  assert.equal(listenHits, 0, 'listen & listen2en must never draw "right" for "write"');

  // Whitelist distinct-meaning pairs must NOT be over-blocked in visual OR listen modes
  const whitelistCases = [
    { a: findByEn(mergedWb, 'cold'), b: findByEn(mergedWb, 'a cold') },
    { a: findByEn(mergedWb, 'new'), b: findByEn(mergedWb, 'the news') },
    { a: findByEn(mergedWb, 'few'), b: findByEn(mergedWb, 'a few') }
  ];
  const fillers = [
    { en: 'elephant', zh: '大象', star: false },
    { en: 'calendar', zh: '日曆', star: false },
    { en: 'umbrella', zh: '雨傘', star: false },
    { en: 'hospital', zh: '醫院', star: false }
  ];
  for (const { a, b } of whitelistCases) {
    // 6-word pool with 4 unrelated fillers: Tier 1 succeeds without b if b were wrongly excluded
    const wlWb = {
      id: `test-wl-${a.en}`,
      words: [{ en: a.en, zh: a.zh, star: false }, { en: b.en, zh: b.zh, star: false }, ...fillers]
    };
    for (const dir of ['zh2en', 'listen2en']) {
      let hits = 0;
      for (let i = 0; i < 40; i++) {
        const res = pickSmartDistractors(wlWb, wlWb.words[0], dir);
        assertValidChoices(res, wlWb.words[0], 4, `whitelist/${a.en}/${dir}`);
        if (res.choices.some(c => normEn(c.en) === normEn(b.en))) hits++;
      }
      assert.ok(
        hits > 0,
        `whitelist pair "${a.en}" / "${b.en}" was over-blocked in ${dir} (0/40 hits)`
      );
    }
  }
});

// ---------------------------------------------------------------------------
// 4. Picture questions, young-learner onset protection, and mixed-bank isolation
// ---------------------------------------------------------------------------
test('4. picture questions, wb-k-pic onset cap <= 1, and mixed-bank Emoji/overlap isolation', () => {
  const kPicWb = getSelectedWb(['wb-k-pic']);
  const star3PicWb = getSelectedWb(['wb-star-3', 'wb-k-pic']);
  const moePicWb = getSelectedWb(['wb-moe-1200', 'wb-k-pic']);

  // 4a. wb-k-pic solo: en2zh / listen are 100% picture questions with all icon choices
  for (const word of kPicWb.words) {
    for (const dir of ['en2zh', 'listen']) {
      const res = pickSmartDistractors(kPicWb, word, dir);
      assertValidChoices(res, word, 4, `k-pic/${word.en}/${dir}`);
      assert.equal(res.isPicture, true, `k-pic/${word.en}/${dir} must keep isPicture=true`);
      assert.ok(res.choices.every(c => !!c.icon), `k-pic/${word.en}/${dir} must keep all icon choices`);
    }
  }

  // 4b. Mixed wb-star-3 + wb-k-pic & wb-moe-1200 + wb-k-pic: picture stays 100% icon, text leaks 0% Emoji
  for (const [name, mixedWb] of [['star3+pic', star3PicWb], ['moe+pic', moePicWb]]) {
    const picWords = mixedWb.words.filter(w => !!w.icon);
    const textWords = mixedWb.words.filter(w => !w.icon);
    assert.ok(picWords.length >= 40 && textWords.length >= 40, `${name} unexpected split`);

    for (const word of picWords) {
      for (const dir of ['en2zh', 'listen']) {
        const res = pickSmartDistractors(mixedWb, word, dir);
        assertValidChoices(res, word, 4, `${name}/pic/${word.en}/${dir}`);
        assert.equal(res.isPicture, true, `${name}/pic/${word.en}/${dir} lost isPicture`);
        assert.ok(res.choices.every(c => !!c.icon), `${name}/pic/${word.en}/${dir} leaked non-icon choice`);
      }
    }

    const sampleStep = Math.max(1, Math.floor(textWords.length / 80));
    for (let i = 0; i < textWords.length; i += sampleStep) {
      const word = textWords[i];
      for (const dir of ALL_DIRS) {
        const res = pickSmartDistractors(mixedWb, word, dir);
        assertValidChoices(res, word, 4, `${name}/text/${word.en}/${dir}`);
        const leaked = res.choices.filter(c => hasLeadingEmoji(c.zh));
        assert.equal(
          leaked.length,
          0,
          `${name}/text/${word.en}/${dir} leaked leading-Emoji choice(s): ${leaked.map(c => c.zh).join(', ')}`
        );
      }
    }
  }

  // 4c. wb-k-pic low-age protection in zh2en / listen2en: 400 draws, same-first-letter distractors <= 1
  let allThreeSameFirst = 0;
  for (let i = 0; i < 400; i++) {
    const word = kPicWb.words[i % kPicWb.words.length];
    const dir = i < 200 ? 'zh2en' : 'listen2en';
    const res = pickSmartDistractors(kPicWb, word, dir);
    assertValidChoices(res, word, 4, `k-pic-onset/${word.en}/${dir}`);
    const targetFirst = normEn(word.en)[0];
    const distractors = res.choices.filter((_, idx) => idx !== res.correctIdx);
    const sameFirstCount = distractors.filter(d => normEn(d.en)[0] === targetFirst).length;
    if (sameFirstCount === 3) allThreeSameFirst++;
    assert.ok(
      sameFirstCount <= 1,
      `k-pic ${dir} for "${word.en}" had ${sameFirstCount} same-first-letter distractors: [${distractors.map(d => d.en).join(', ')}]`
    );
  }
  assert.equal(allThreeSameFirst, 0, 'all-3-same-first-letter rate in wb-k-pic must be 0%');

  // 4d. #12 regression guard: wb-moe-1200 + wb-k-pic overlap words (have .icon, NO leading Emoji) must NOT be excluded
  const overlapCat = findByEn(moePicWb, 'cat');
  const overlapDog = findByEn(moePicWb, 'dog');
  const purePicShoe = findByEn(moePicWb, 'shoe');
  assert.ok(overlapCat.icon && !hasLeadingEmoji(overlapCat.zh), 'cat should be a non-Emoji overlap word');
  assert.ok(purePicShoe.icon && hasLeadingEmoji(purePicShoe.zh), 'shoe should be a leading-Emoji k-pic word');

  const overlapCtrlWb = {
    id: 'test-moe-pic-overlap',
    words: [
      { en: 'tiger', zh: '老虎', star: false, _wbId: 'wb-moe-1200', _wbKind: '', _wbIdx: 0, _wbAlpha: true, _noProx: false },
      { en: 'wolf', zh: '狼', star: false, _wbId: 'wb-moe-1200', _wbKind: '', _wbIdx: 1, _wbAlpha: true, _noProx: false },
      { en: 'fox', zh: '狐狸', star: false, _wbId: 'wb-moe-1200', _wbKind: '', _wbIdx: 2, _wbAlpha: true, _noProx: false },
      { en: 'deer', zh: '鹿', star: false, _wbId: 'wb-moe-1200', _wbKind: '', _wbIdx: 3, _wbAlpha: true, _noProx: false },
      { ...overlapCat },
      { ...overlapDog },
      { ...purePicShoe }
    ]
  };
  let overlapPicked = 0;
  let emojiLeaked = 0;
  for (let i = 0; i < 60; i++) {
    const dir = i < 30 ? 'en2zh' : 'zh2en';
    const res = pickSmartDistractors(overlapCtrlWb, overlapCtrlWb.words[0], dir);
    assertValidChoices(res, overlapCtrlWb.words[0], 4, `overlapCtrl/${dir}`);
    if (res.choices.some(c => normEn(c.en) === 'cat' || normEn(c.en) === 'dog')) overlapPicked++;
    if (res.choices.some(c => normEn(c.en) === 'shoe')) emojiLeaked++;
  }
  assert.equal(emojiLeaked, 0, 'leading-Emoji word "shoe" must be excluded for non-icon text target');
  assert.ok(
    overlapPicked > 0,
    'non-Emoji overlap words (cat/dog with .icon from wb-k-pic) must NOT be mistakenly excluded'
  );
});

// ---------------------------------------------------------------------------
// 5. Quality improvement quantitative thresholds + #12 zhBucket & phonetic fixes
// ---------------------------------------------------------------------------
test('5. quality thresholds vs random baseline + #12 zhBucket & dg->j phonetic fixes', () => {
  const moeWb = getSelectedWb(['wb-moe-1200']);
  const rng = createRng(20261207);

  // 5a. wb-moe-1200 en2zh: non-other zhBucket match >= 60%, mean Chinese length diff < 0.5
  const nonOtherWords = moeWb.words.filter(w => extractWordFeatures(w).zhBucket !== 'other');
  const otherWords = moeWb.words.filter(w => extractWordFeatures(w).zhBucket === 'other');
  assert.ok(nonOtherWords.length >= 200, `expected >= 200 non-other bucket words, got ${nonOtherWords.length}`);

  let bucketMatched = 0;
  let bucketTotal = 0;
  let zhLenDiffSum = 0;
  let zhLenCount = 0;

  const en2zhSample = [
    ...nonOtherWords,
    ...otherWords.filter((_, idx) => idx % 6 === 0).slice(0, 150)
  ];
  for (const w of en2zhSample) {
    const tFeat = extractWordFeatures(w);
    const tZhLen = parseZhForTest(w.zh).bare.length;
    const res = pickSmartDistractors(moeWb, w, 'en2zh');
    const distractors = res.choices.filter((_, idx) => idx !== res.correctIdx);
    for (const d of distractors) {
      if (tFeat.zhBucket !== 'other') {
        bucketTotal++;
        if (extractWordFeatures(d).zhBucket === tFeat.zhBucket) bucketMatched++;
      }
      zhLenDiffSum += Math.abs(parseZhForTest(d.zh).bare.length - tZhLen);
      zhLenCount++;
    }
  }
  const bucketMatchRate = bucketMatched / bucketTotal;
  const meanZhLenDiff = zhLenDiffSum / zhLenCount;
  assert.ok(
    bucketMatchRate >= 0.60,
    `wb-moe-1200 en2zh non-other zhBucket match rate ${(bucketMatchRate * 100).toFixed(1)}% < 60%`
  );
  assert.ok(
    meanZhLenDiff < 0.5,
    `wb-moe-1200 en2zh mean zh length diff ${meanZhLenDiff.toFixed(3)} >= 0.5`
  );

  // 5b. wb-star-3~6 en2zh: thematic proximity rate (|Δidx| <= 5) >= 40%
  let proxHits = 0;
  let proxTotal = 0;
  let randProxHits = 0;
  for (const id of ['wb-star-3', 'wb-star-4', 'wb-star-5', 'wb-star-6']) {
    const wb = getSelectedWb([id]);
    for (let round = 0; round < 2; round++) {
      for (const w of wb.words) {
        const res = pickSmartDistractors(wb, w, 'en2zh');
        const distractors = res.choices.filter((_, idx) => idx !== res.correctIdx);
        for (const d of distractors) {
          proxTotal++;
          if (Math.abs(d._wbIdx - w._wbIdx) <= 5) proxHits++;
        }
        const randDists = pickRandomDistractors(wb.words, w, rng);
        for (const d of randDists) {
          if (Math.abs(d._wbIdx - w._wbIdx) <= 5) randProxHits++;
        }
      }
    }
  }
  const proxRate = proxHits / proxTotal;
  const randProxRate = randProxHits / proxTotal;
  assert.ok(
    proxRate >= 0.40 && proxRate > randProxRate * 1.8,
    `wb-star-3~6 en2zh proximity rate ${(proxRate * 100).toFixed(1)}% (random ${(randProxRate * 100).toFixed(1)}%) below threshold`
  );

  // 5c. wb-moe-1200 zh2en: mean en length diff < 1.6 & bigram Dice >> random
  let enLenDiffSum = 0;
  let smartDiceSum = 0;
  let randDiceSum = 0;
  let zh2enCount = 0;
  const sample300 = [];
  for (let i = 0; i < 300; i++) {
    sample300.push(moeWb.words[(i * 4) % moeWb.words.length]);
  }
  for (const w of sample300) {
    const res = pickSmartDistractors(moeWb, w, 'zh2en');
    const distractors = res.choices.filter((_, idx) => idx !== res.correctIdx);
    const randDists = pickRandomDistractors(moeWb.words, w, rng);
    for (let k = 0; k < 3; k++) {
      enLenDiffSum += Math.abs(distractors[k].en.trim().length - w.en.trim().length);
      smartDiceSum += bigramDice(w.en, distractors[k].en);
      randDiceSum += bigramDice(w.en, randDists[k].en);
      zh2enCount++;
    }
  }
  const meanEnLenDiff = enLenDiffSum / zh2enCount;
  const smartDice = smartDiceSum / zh2enCount;
  const randDice = randDiceSum / zh2enCount;
  assert.ok(meanEnLenDiff < 1.6, `wb-moe-1200 zh2en mean en length diff ${meanEnLenDiff.toFixed(3)} >= 1.6`);
  assert.ok(
    smartDice >= Math.max(0.12, randDice * 3),
    `wb-moe-1200 zh2en bigram Dice ${smartDice.toFixed(3)} not significantly above random ${randDice.toFixed(3)}`
  );

  // 5d. wb-moe-1200 listen2en: phonetic similarity significantly above random
  let smartPhonSum = 0;
  let randPhonSum = 0;
  let listen2enCount = 0;
  for (const w of sample300) {
    const res = pickSmartDistractors(moeWb, w, 'listen2en');
    const distractors = res.choices.filter((_, idx) => idx !== res.correctIdx);
    const randDists = pickRandomDistractors(moeWb.words, w, rng);
    for (let k = 0; k < 3; k++) {
      smartPhonSum += testPhonSim(w.en, distractors[k].en);
      randPhonSum += testPhonSim(w.en, randDists[k].en);
      listen2enCount++;
    }
  }
  const smartPhon = smartPhonSum / listen2enCount;
  const randPhon = randPhonSum / listen2enCount;
  assert.ok(
    smartPhon >= Math.max(0.10, randPhon * 3),
    `wb-moe-1200 listen2en phonSim ${smartPhon.toFixed(3)} not significantly above random ${randPhon.toFixed(3)}`
  );

  // 5e. #12 zhBucket & phonetic key fixes
  for (const en of ['except', 'for', 'understand']) {
    const f = extractWordFeatures(findByEn(moeWb, en));
    assert.notEqual(f.zhBucket, 'past', `"${en}" must not be classified into past zhBucket`);
  }
  assert.equal(extractWordFeatures(findByEn(moeWb, 'could')).zhBucket, 'past');
  const star6Wb = getSelectedWb(['wb-star-6']);
  assert.equal(extractWordFeatures(findByEn(star6Wb, 'ate snacks')).zhBucket, 'past');

  for (const en of ['together', 'once', 'half']) {
    const f = extractWordFeatures(findByEn(moeWb, en));
    assert.notEqual(f.zhBucket, 'quant', `"${en}" must not be classified into quant zhBucket`);
  }
  assert.equal(extractWordFeatures(findByEn(star6Wb, 'a bag of')).zhBucket, 'quant');
  assert.equal(extractWordFeatures(findByEn(star6Wb, 'a cup of')).zhBucket, 'quant');

  const bridgeFeat = extractWordFeatures(findByEn(moeWb, 'bridge'));
  const fridgeFeat = extractWordFeatures({ en: 'fridge', zh: '冰箱' });
  assert.ok(
    typeof bridgeFeat.phonKey === 'string' && bridgeFeat.phonKey.includes('j') && !bridgeFeat.phonKey.includes('dj'),
    `bridge phonKey should apply dg->j before g->j, got "${bridgeFeat.phonKey}"`
  );
  assert.ok(
    typeof fridgeFeat.phonKey === 'string' && fridgeFeat.phonKey.includes('j') && !fridgeFeat.phonKey.includes('dj'),
    `fridge phonKey should apply dg->j before g->j, got "${fridgeFeat.phonKey}"`
  );
});

// ---------------------------------------------------------------------------
// 6. Anti-stagnation diversity: 20 draws per word -> >= 3 combos, max freq < 20
// ---------------------------------------------------------------------------
test('6. anti-stagnation diversity across wb-moe-1200, wb-star-3, wb-k-pic, and isReview', () => {
  const moeWb = getSelectedWb(['wb-moe-1200']);
  const star3Wb = getSelectedWb(['wb-star-3']);
  const kPicWb = getSelectedWb(['wb-k-pic']);

  const checkDiversity = (wb, words, dirs, opts = {}, label = '') => {
    for (let wi = 0; wi < words.length; wi++) {
      const word = words[wi];
      const dir = dirs[wi % dirs.length];
      const combos = new Set();
      const freq = new Map();
      for (let r = 0; r < 20; r++) {
        const res = pickSmartDistractors(wb, word, dir, opts);
        assertValidChoices(res, word, 4, `${label}/${word.en}/${dir}`);
        const distEns = res.choices
          .filter((_, idx) => idx !== res.correctIdx)
          .map(c => normEn(c.en))
          .sort();
        combos.add(distEns.join('|'));
        for (const d of distEns) freq.set(d, (freq.get(d) || 0) + 1);
      }
      assert.ok(
        combos.size >= 3,
        `${label}/${word.en}/${dir}: expected >= 3 distinct distractor combos in 20 draws, got ${combos.size}`
      );
      for (const [d, count] of freq.entries()) {
        assert.ok(
          count < 20,
          `${label}/${word.en}/${dir}: distractor "${d}" appeared 20/20 times (locked in)`
        );
      }
    }
  };

  const sampleEven = (arr, n) => {
    const out = [];
    const step = Math.max(1, Math.floor(arr.length / n));
    for (let i = 0; i < arr.length && out.length < n; i += step) out.push(arr[i]);
    return out;
  };

  checkDiversity(moeWb, sampleEven(moeWb.words, 8), ALL_DIRS, {}, 'moe');
  checkDiversity(moeWb, sampleEven(moeWb.words, 4), ALL_DIRS, { isReview: true }, 'moe-review');
  checkDiversity(star3Wb, sampleEven(star3Wb.words, 8), ALL_DIRS, {}, 'star3');
  checkDiversity(kPicWb, sampleEven(kPicWb.words, 12), ['en2zh', 'zh2en', 'listen2en'], {}, 'k-pic');
});

// ---------------------------------------------------------------------------
// 7. Extreme edge cases & isolation
// ---------------------------------------------------------------------------
test('7. extreme edge cases: 4-word adversarial, 5-word WEAK_WB_ID, shallow clone, splitWb, case merge, special chars', () => {
  // 7a. 4-word all-synonym & all-homophone adversarial custom wordbanks + < 4 word bank
  const syn4Wb = {
    id: 'wb-adv-syn-4',
    words: [
      { en: 'big', zh: '大的', star: false },
      { en: 'large', zh: '大的；寬大的', star: false },
      { en: 'huge', zh: '巨大的；大的', star: false },
      { en: 'great', zh: '大的；很棒的', star: false }
    ]
  };
  for (const word of syn4Wb.words) {
    for (const dir of ALL_DIRS) {
      assertValidChoices(pickSmartDistractors(syn4Wb, word, dir), word, 4, `syn4/${word.en}/${dir}`);
    }
  }

  const homo4Wb = {
    id: 'wb-adv-homo-4',
    words: [
      { en: 'to', zh: '到', star: false },
      { en: 'too', zh: '也', star: false },
      { en: 'two', zh: '二', star: false },
      { en: 'for', zh: '為了', star: false }
    ]
  };
  for (const word of homo4Wb.words) {
    for (const dir of ['listen', 'listen2en']) {
      assertValidChoices(pickSmartDistractors(homo4Wb, word, dir), word, 4, `homo4/${word.en}/${dir}`);
    }
  }

  const tiny2Wb = {
    id: 'wb-tiny-2',
    words: [
      { en: 'cat', zh: '貓', star: false },
      { en: 'dog', zh: '狗', star: false }
    ]
  };
  assertValidChoices(pickSmartDistractors(tiny2Wb, tiny2Wb.words[0], 'en2zh'), tiny2Wb.words[0], 2, 'tiny2');

  // 7b. buildWeakWordbank case-insensitive merge (Earth + earth must NOT count as 2 words)
  const weak3Unique = buildWeakWordbank({
    Earth: { zh: '地球', count: 2 },
    earth: { zh: '地球；泥土', count: 3 },
    cat: { zh: '貓', count: 1 },
    dog: { zh: '狗', count: 1 }
  });
  assert.equal(weak3Unique, null, 'Earth + earth + 2 words is only 3 unique words and must return null');

  const weak4Unique = buildWeakWordbank({
    Earth: { zh: '地球', count: 2 },
    earth: { zh: '地球；泥土', count: 3 },
    sun: { zh: '太陽', count: 4 },
    cat: { zh: '貓', count: 1 },
    dog: { zh: '狗', count: 1 }
  });
  assert.ok(weak4Unique, '4 unique case-insensitive weak words should build a weak wordbank');
  assert.equal(weak4Unique.words.length, 4);
  assert.equal(normEn(weak4Unique.words[0].en), 'earth', 'merged count (2+3=5) should rank first ahead of sun (4)');

  // 7c. 5-word WEAK_WB_ID via getSelectedWb (restore ctx.state in finally)
  const prevState = ctx.state;
  try {
    ctx.state = {
      ...prevState,
      weakWords: {
        apple: { zh: '蘋果', count: 5 },
        banana: { zh: '香蕉', count: 4 },
        cherry: { zh: '櫻桃', count: 3 },
        grape: { zh: '葡萄', count: 2 },
        mango: { zh: '芒果', count: 1 }
      }
    };
    const weakWb = getSelectedWb([WEAK_WB_ID]);
    assert.equal(weakWb.words.length, 5);
    assert.ok(weakWb.words.every(w => w._noProx === true), 'WEAK_WB_ID words must set _noProx=true');
    for (const word of weakWb.words) {
      for (const dir of ALL_DIRS) {
        assertValidChoices(pickSmartDistractors(weakWb, word, dir), word, 4, `weak5/${word.en}/${dir}`);
      }
    }
  } finally {
    ctx.state = prevState;
  }

  // 7d. Shallow-cloned word (simulating solo.isDrill / retrySoloCurrentStage, no _wbId/_wbIdx)
  const moeWb = getSelectedWb(['wb-moe-1200']);
  const origWord = findByEn(moeWb, 'bridge');
  const shallowClone = { en: origWord.en, zh: origWord.zh, star: origWord.star };
  const casedClone = { en: '  BRIDGE  ', zh: origWord.zh, star: false };
  const absentWord = { en: 'constellation', zh: '星座', star: false };
  for (const w of [shallowClone, casedClone, absentWord]) {
    for (const dir of ALL_DIRS) {
      const res = pickSmartDistractors(moeWb, w, dir, { isDrill: true });
      assertValidChoices(res, w, 4, `clone/${w.en}/${dir}`);
    }
  }

  // 7e. splitWb dual-side isolation: wb1 & wb2 maintain separate caches and zero cross-pool pollution
  const wb1 = getSelectedWb(['wb-star-6']);
  const wb2 = getSelectedWb(['wb-k-pic']);
  const idx1 = getDistractorIndex(wb1);
  const idx2 = getDistractorIndex(wb2);
  assert.notEqual(idx1, idx2, 'wb1 and wb2 must not share the same distractor index instance');
  assert.equal(getDistractorIndex(wb1), idx1, 'repeated getDistractorIndex on unchanged wb1 should hit cache');

  const set1 = new Set(wb1.words.map(w => normEn(w.en)));
  const set2 = new Set(wb2.words.map(w => normEn(w.en)));
  for (let i = 0; i < 40; i++) {
    const dir = ALL_DIRS[i % 4];
    const w1 = wb1.words[i % wb1.words.length];
    const r1 = pickSmartDistractors(wb1, w1, dir);
    assertValidChoices(r1, w1, 4, `split/wb1/${w1.en}/${dir}`);
    assert.ok(r1.choices.every(c => set1.has(normEn(c.en))), 'wb1 leaked a word from outside wb1');

    const w2 = wb2.words[i % wb2.words.length];
    const r2 = pickSmartDistractors(wb2, w2, dir);
    assertValidChoices(r2, w2, 4, `split/wb2/${w2.en}/${dir}`);
    assert.ok(r2.choices.every(c => set2.has(normEn(c.en))), 'wb2 leaked a word from outside wb2');
  }

  // Cache invalidates when wb.words.length changes
  const mutWb = { id: 'wb-mut', words: wb1.words.slice(0, 10).map(w => ({ ...w })) };
  const idxBefore = getDistractorIndex(mutWb);
  mutWb.words.push({ en: 'nebula', zh: '星雲', star: false });
  const idxAfter = getDistractorIndex(mutWb);
  assert.notEqual(idxBefore, idxAfter, 'getDistractorIndex must rebuild when wb.words.length changes');

  // 7f. Special-character entries (a/an, may / might, R.O.C.), short hi/his (shortLen >= 3), whitespace/long sentences
  for (const special of ['a/an', 'may / might', 'R.O.C.']) {
    const w = findByEn(moeWb, special);
    for (const dir of ALL_DIRS) {
      assertValidChoices(pickSmartDistractors(moeWb, w, dir), w, 4, `special/${special}/${dir}`);
    }
  }

  // hi/his & it/its must NOT be falsely excluded by singular/plural rule (shortLen >= 3)
  for (const [a, b] of [
    [{ en: 'hi', zh: '嗨', star: false }, { en: 'his', zh: '他的', star: false }],
    [{ en: 'it', zh: '它', star: false }, { en: 'its', zh: '它的', star: false }]
  ]) {
    const shortWb = {
      id: `test-short-${a.en}`,
      words: [
        a,
        b,
        { en: 'elephant', zh: '大象', star: false },
        { en: 'calendar', zh: '日曆', star: false },
        { en: 'umbrella', zh: '雨傘', star: false },
        { en: 'hospital', zh: '醫院', star: false }
      ]
    };
    let hits = 0;
    for (let i = 0; i < 40; i++) {
      const res = pickSmartDistractors(shortWb, a, 'zh2en');
      assertValidChoices(res, a, 4, `short/${a.en}`);
      if (res.choices.some(c => normEn(c.en) === b.en)) hits++;
    }
    assert.ok(hits > 0, `"${a.en}" / "${b.en}" was falsely excluded by singular/plural rule`);
  }

  const weirdWb = {
    id: 'wb-weird',
    words: [
      { en: '  How are you doing today?  ', zh: '你今天好嗎？', star: false },
      { en: "don't give up!", zh: '別放棄！', star: false },
      { en: 'ice-cream', zh: '冰淇淋', star: false },
      { en: '   ' + 'supercalifragilistic '.repeat(4).trim(), zh: '超級長句測項', star: false },
      { en: '123-456', zh: '數字代碼', star: false }
    ]
  };
  for (const word of weirdWb.words) {
    for (const dir of ALL_DIRS) {
      assertValidChoices(pickSmartDistractors(weirdWb, word, dir), word, 4, `weird/${dir}`);
    }
  }
});

// ---------------------------------------------------------------------------
// 8. Performance budget: 1,643-word index build < 15ms; 1,000 questions avg < 0.6ms
// ---------------------------------------------------------------------------
test('8. performance budget: 1,643-word index build < 15ms and 1,000 questions avg < 0.6ms', () => {
  const freshMerged = getSelectedWb(ENG_IDS);
  assert.equal(freshMerged.words.length, 1643);

  const tBuild0 = performance.now();
  const idx = getDistractorIndex(freshMerged);
  const buildMs = performance.now() - tBuild0;
  assert.ok(idx, 'getDistractorIndex must return index');

  const latencies = new Array(1000);
  const tRun0 = performance.now();
  for (let i = 0; i < 1000; i++) {
    const dir = ALL_DIRS[i % 4];
    const word = freshMerged.words[(i * 7) % freshMerged.words.length];
    const t0 = performance.now();
    const res = pickSmartDistractors(freshMerged, word, dir);
    latencies[i] = performance.now() - t0;
    if (res.choices.length !== 4) {
      assert.fail(`perf loop produced ${res.choices.length} choices for ${word.en}`);
    }
  }
  const totalMs = performance.now() - tRun0;
  const avgMs = totalMs / 1000;
  latencies.sort((a, b) => a - b);
  const p99Ms = latencies[Math.floor(latencies.length * 0.99)];

  console.log(
    `[distractors perf] 1643-word index build: ${buildMs.toFixed(2)}ms | ` +
    `1000 questions avg: ${avgMs.toFixed(3)}ms, P99: ${p99Ms.toFixed(3)}ms (total ${totalMs.toFixed(1)}ms)`
  );

  assert.ok(buildMs < 15, `index build ${buildMs.toFixed(2)}ms exceeded 15ms budget`);
  assert.ok(avgMs < 0.6, `average question time ${avgMs.toFixed(3)}ms exceeded 0.6ms budget`);
});

// ---------------------------------------------------------------------------
// 9. Phonetic confusability in BOTH listen & listen2en: minimal pairs, phrase frames, G2P
// ---------------------------------------------------------------------------
test('9. phonetic confusability in listen & listen2en: both modes prioritize English sound-alikes over surface decoys', () => {
  const moeWb = getSelectedWb(['wb-moe-1200']);
  const naijiWb = getSelectedWb(['wb-naiji']);
  const aff3Wb = getSelectedWb(['wb-aff3-u1-3']);
  const rng = createRng(20261213);

  // 9a. Quantitative phonetic gain in BOTH listen (聽音選中) and listen2en (聽音選英) across large & medium banks
  for (const [label, wb, minRatio] of [
    ['moe-1200', moeWb, 3.5],
    ['naiji-60', naijiWb, 1.8],
    ['aff3-u1-3', aff3Wb, 1.8]
  ]) {
    const sampleCnt = Math.min(200, wb.words.length * 2);
    for (const dir of ['listen', 'listen2en']) {
      let smartSum = 0;
      let randSum = 0;
      let total = 0;
      for (let i = 0; i < sampleCnt; i++) {
        const w = wb.words[(i * 3) % wb.words.length];
        const res = pickSmartDistractors(wb, w, dir);
        assertValidChoices(res, w, 4, `${label}/${w.en}/${dir}`);
        const dists = res.choices.filter((_, idx) => idx !== res.correctIdx);
        const rands = pickRandomDistractors(wb.words, w, rng);
        for (let k = 0; k < 3; k++) {
          smartSum += testPhonSim(w.en, dists[k].en);
          randSum += testPhonSim(w.en, rands[k].en);
          total++;
        }
      }
      const smartAvg = smartSum / total;
      const randAvg = randSum / total;
      assert.ok(
        smartAvg >= randAvg * minRatio,
        `${label} ${dir}: phonetic similarity ${smartAvg.toFixed(3)} < ${minRatio}x random ${randAvg.toFixed(3)}`
      );
    }
  }

  // 9b. Controlled decoy test: "listen" (聽音選中) must pick sound-alike English words over unrelated same-format XX的 decoys
  const lovelyTarget = { en: 'lovely', zh: '可愛的', star: false };
  const soundAlikes = new Set(['lonely', 'lucky', 'ugly', 'love', 'lively']);
  const adjDecoyWb = {
    id: 'test-listen-phon-vs-zhbucket',
    words: [
      lovelyTarget,
      { en: 'lonely', zh: '寂寞的', star: false },
      { en: 'lucky', zh: '幸運的', star: false },
      { en: 'ugly', zh: '醜的', star: false },
      { en: 'love', zh: '喜愛', star: false },
      { en: 'lively', zh: '活潑的', star: false },
      { en: 'shy', zh: '害羞的', star: false },
      { en: 'healthy', zh: '健康的', star: false },
      { en: 'angry', zh: '生氣的', star: false },
      { en: 'heavy', zh: '重的', star: false },
      { en: 'quiet', zh: '安靜的', star: false },
      { en: 'famous', zh: '著名的', star: false },
      { en: 'thirsty', zh: '口渴的', star: false },
      { en: 'tired', zh: '疲倦的', star: false },
      { en: 'afraid', zh: '害怕的', star: false },
      { en: 'polite', zh: '有禮貌的', star: false },
      { en: 'honest', zh: '誠實的', star: false },
      { en: 'careful', zh: '仔細的', star: false }
    ]
  };
  for (const dir of ['listen', 'listen2en']) {
    let phonHits = 0;
    let totalPicks = 0;
    for (let i = 0; i < 30; i++) {
      const res = pickSmartDistractors(adjDecoyWb, lovelyTarget, dir);
      assertValidChoices(res, lovelyTarget, 4, `lovelyDecoy/${dir}`);
      for (let idx = 0; idx < res.choices.length; idx++) {
        if (idx === res.correctIdx) continue;
        totalPicks++;
        if (soundAlikes.has(normEn(res.choices[idx].en))) phonHits++;
      }
    }
    assert.ok(
      phonHits / totalPicks >= 0.72,
      `lovely ${dir} picked only ${phonHits}/${totalPicks} sound-alikes against XX的 decoys`
    );
  }

  // 9c. "fruit" (/frUt/) must draw /uː/ & fr- neighbors (foot/root/food/front/from) and never false "ui" spelling "guitar"
  const fruitW = findByEn(moeWb, 'fruit');
  for (const dir of ['listen', 'listen2en']) {
    let guitarLeaks = 0;
    let closeHits = 0;
    const closeSet = new Set(['foot', 'root', 'food', 'cute', 'front', 'from', 'frog', 'free', 'fresh', 'flute']);
    for (let i = 0; i < 30; i++) {
      const res = pickSmartDistractors(moeWb, fruitW, dir);
      for (let idx = 0; idx < res.choices.length; idx++) {
        if (idx === res.correctIdx) continue;
        const en = normEn(res.choices[idx].en);
        if (en === 'guitar') guitarLeaks++;
        if (closeSet.has(en)) closeHits++;
      }
    }
    assert.equal(guitarLeaks, 0, `fruit ${dir} leaked unrelated "guitar" via raw "ui" letters`);
    assert.ok(closeHits >= 50, `fruit ${dir} expected >= 50/90 close phonetic neighbors, got ${closeHits}`);
  }

  // 9d. Multi-word phrase frame confusability: "play the piano" prefers "play ..." phrases in both listen & listen2en
  const pianoW = findByEn(aff3Wb, 'play the piano');
  for (const dir of ['listen', 'listen2en']) {
    let playFrameHits = 0;
    for (let i = 0; i < 30; i++) {
      const res = pickSmartDistractors(aff3Wb, pianoW, dir);
      for (let idx = 0; idx < res.choices.length; idx++) {
        if (idx !== res.correctIdx && normEn(res.choices[idx].en).startsWith('play ')) playFrameHits++;
      }
    }
    assert.ok(playFrameHits >= 50, `play the piano (${dir}) expected >= 50/90 "play ..." phrase distractors, got ${playFrameHits}`);
  }

  // 9e. G2P phonetic key invariants: vowel-team + silent-e, hard gu-, silent -mb, irregulars, and acronyms
  assert.equal(extractWordFeatures({ en: 'sauce', zh: '醬' }).phonKey, 'sos');
  assert.equal(extractWordFeatures({ en: 'thought', zh: '想法' }).phonKey, 'Tot');
  assert.equal(extractWordFeatures({ en: 'enough', zh: '足夠的' }).phonKey, 'enuf');
  assert.equal(extractWordFeatures({ en: 'climb', zh: '爬' }).phonKey, 'klIm');
  assert.ok(extractWordFeatures({ en: 'guitar', zh: '吉他' }).phonKey.startsWith('g'), 'guitar must keep hard g');
  assert.ok(extractWordFeatures({ en: 'guide', zh: '領隊' }).phonKey.startsWith('g'), 'guide must keep hard g');
  assert.equal(
    extractWordFeatures({ en: 'height', zh: '高度' }).rimeFullH,
    extractWordFeatures({ en: 'night', zh: '夜晚' }).rimeFullH,
    'height and night must share /It/ rime'
  );
  assert.equal(extractWordFeatures({ en: 'MRT', zh: '捷運' }).sylCount, 3, 'MRT acronym should expand to 3 spoken syllables');
});

