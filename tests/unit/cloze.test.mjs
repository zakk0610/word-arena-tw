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

/* ================= BATTLE-LAYER BEHAVIORAL REGRESSION TESTS ================= */
function createMockEl(tag = 'div', id = '') {
  const classes = new Set();
  const attrs = new Map();
  return {
    tagName: tag.toUpperCase(),
    id,
    disabled: false,
    dataset: {},
    children: [],
    textContent: '',
    _innerHTML: '',
    style: { setProperty(k, v) { this[k] = v; } },
    classList: {
      add(...ns) { ns.filter(Boolean).forEach(n => classes.add(n)); },
      remove(...ns) { ns.forEach(n => classes.delete(n)); },
      toggle(n, f) {
        if (f === undefined) { if (classes.has(n)) { classes.delete(n); return false; } classes.add(n); return true; }
        if (f) classes.add(n); else classes.delete(n);
        return !!f;
      },
      contains(n) { return classes.has(n); }
    },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach(c => classes.add(c)); },
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) { this._innerHTML = String(v ?? ''); if (this._innerHTML === '') this.children = []; },
    appendChild(c) { this.children.push(c); return c; },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    removeAttribute(k) { attrs.delete(k); },
    querySelectorAll() { return []; },
    querySelector() { return null; }
  };
}

async function withMockBattle(policyOverrides, wbIds, fn) {
  const { ctx, DEFAULT_POLICY, getHeroStats, getSelectedWb, allocateMatchId } = await import('../../js/state.js');
  const { getHero } = await import('../../js/heroes.js');
  const { createPlayerState, clearAllBattleTimers, flushPendingSaveState } = await import('../../js/battle.js');

  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, createMockEl('div', id));
    return els.get(id);
  };
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;

  globalThis.document = {
    getElementById: (id) => getEl(id),
    createElement: (tag) => createMockEl(tag),
    querySelector: () => null,
    querySelectorAll: () => [],
    body: createMockEl('body')
  };
  globalThis.window = { innerWidth: 1280, innerHeight: 860 };
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};

  const prevState = ctx.state;
  const prevBattle = ctx.battle;
  const policy = { ...structuredClone(DEFAULT_POLICY), autoTts: false, soundOn: false, bgmOn: false, ...policyOverrides };
  ctx.state = { ...prevState, policy, weakWords: {}, studentStats: {} };
  const wb = getSelectedWb(wbIds);
  const h1 = getHero('blaze');
  const h2 = getHero('frost');
  const p1 = createPlayerState(1, '1P', h1, getHeroStats('blaze'), 2000, policy.timeLimit, 1, 'm', 0, '');
  const p2 = createPlayerState(2, '2P', h2, getHeroStats('frost'), 2000, policy.timeLimit, 1, 'f', 0, '');
  ctx.battle = {
    matchId: allocateMatchId(),
    active: true,
    paused: false,
    ended: false,
    superFreeze: false,
    artStyle: 'style1',
    wb,
    wbs: { 1: wb, 2: wb },
    players: { 1: p1, 2: p2 },
    timers: new Set(),
    lastTick: performance.now(),
    solo: policy.playMode === 'solo'
      ? {
          stageIdx: 0, totalStages: 3, isDrill: false, isEndless: false,
          lineup: [{ stage: 1, hp: 1000, counterDmg: 100, boss: false }],
          hintsLeft: 2, awaitingContinue: false, stageAdvancing: false, awaitingBlessing: false,
          seenWords: new Set()
        }
      : null
  };

  try {
    return await fn({ ctx, wb, p1, p2, getEl });
  } finally {
    clearAllBattleTimers();
    flushPendingSaveState();
    ctx.battle = prevBattle;
    ctx.state = prevState;
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCancelRaf;
  }
}

test('cloze regression: mix mode excludes cloze for wb-k-pic while serving cloze on elementary banks', async () => {
  const { nextQuestion } = await import('../../js/battle.js');

  await withMockBattle({ playMode: 'dual', qType: 'mix' }, ['wb-k-pic'], ({ p1 }) => {
    for (let i = 0; i < 80; i++) {
      nextQuestion(1);
      assert.notEqual(p1.currentQ.dir, 'cloze', 'mix mode must never serve cloze on kindergarten wb-k-pic');
    }
  });

  await withMockBattle({ playMode: 'dual', qType: 'mix' }, ['wb-star-3'], ({ p1 }) => {
    let clozeHits = 0;
    for (let i = 0; i < 120; i++) {
      nextQuestion(1);
      if (p1.currentQ.dir === 'cloze') clozeHits++;
    }
    assert.ok(clozeHits >= 5, `expected mix mode on wb-star-3 to serve cloze questions, got ${clozeHits}/120`);
  });
});

test('cloze regression: mixed wb-star-3 + wb-k-pic keeps Chinese hint for overlapping elementary words (usePicHint)', async () => {
  const { renderQuestion } = await import('../../js/battle.js');

  await withMockBattle({ playMode: 'dual', qType: 'cloze' }, ['wb-star-3', 'wb-k-pic'], ({ wb, p1, getEl }) => {
    // 'book' exists in wb-star-3 (zh: '書本', _wbKind: '') and gets .icon from wb-k-pic
    const overlapBook = wb.words.find(w => w.en.toLowerCase() === 'book');
    assert.ok(overlapBook && overlapBook.icon && overlapBook._wbKind === '', 'expected overlapping book with icon and empty _wbKind');
    const cloze = buildClozeQuestion(overlapBook);
    p1.currentQ = {
      word: overlapBook, dir: 'cloze', isPicture: true, isCloze: true,
      ...cloze, isMath: false, isClock: false, isReview: false, isGolden: false
    };
    renderQuestion(1);
    const html = getEl('prompt-p1').innerHTML;
    assert.ok(html.includes('prompt-cloze-zh') && html.includes('書本'), `expected Chinese hint for mixed elementary word, got: ${html}`);
    assert.equal(html.includes('prompt-cloze-icon'), false, 'must not swallow Chinese hint with icon on elementary bank word');
  });

  await withMockBattle({ playMode: 'dual', qType: 'cloze' }, ['wb-k-pic'], ({ wb, p1, getEl }) => {
    const picApple = wb.words.find(w => w.en.toLowerCase() === 'apple');
    assert.ok(picApple && picApple.icon && picApple._wbKind === 'picture');
    const cloze = buildClozeQuestion(picApple, { avoidStart: true });
    p1.currentQ = {
      word: picApple, dir: 'cloze', isPicture: true, isCloze: true,
      ...cloze, isMath: false, isClock: false, isReview: false, isGolden: false
    };
    renderQuestion(1);
    const html = getEl('prompt-p1').innerHTML;
    assert.ok(html.includes('prompt-cloze-icon'), `expected Emoji icon hint for pure wb-k-pic, got: ${html}`);
  });
});

test('cloze regression: wrong answer highlights cloze letters in 2P & Solo memory cards, preserves origDir in reviewQueue, and timeout reveals blank', async () => {
  const { nextQuestion, handleAnswer, battleTick } = await import('../../js/battle.js');

  await withMockBattle({ playMode: 'dual', qType: 'mix', wrongReview: true, timeLimit: 10 }, ['wb-star-3'], ({ ctx, wb, p1, getEl }) => {
    const cloudy = wb.words.find(w => w.en.toLowerCase() === 'cloudy');
    const cloze = buildClozeQuestion(cloudy);
    p1.qCount = 1;
    p1.currentQ = {
      word: cloudy, dir: 'cloze', isPicture: false, isCloze: true,
      ...cloze, isMath: false, isClock: false, isReview: false, isGolden: false
    };

    // Wrong answer in 2P shows highlighted cloze letters inside memory-card-p1 & queues origDir='cloze'
    const wrongIdx = (cloze.correctIdx + 1) % 4;
    handleAnswer(1, wrongIdx);
    const memHtml = getEl('memory-card-p1').innerHTML;
    const ansChunk = cloze.choices[cloze.correctIdx].en;
    assert.ok(memHtml.includes(`<span class="cloze-blank revealed">${ansChunk}</span>`), `expected highlighted cloze chunk in 2P memory card, got: ${memHtml}`);
    assert.equal(p1.reviewQueue.length, 1);
    assert.equal(p1.reviewQueue[0].origDir, 'cloze', 'reviewQueue must record origDir=cloze for closed-loop redemption');

    // After 2 questions, nextQuestion dequeues review item and restores dir='cloze' even under mix mode
    p1.qCount = p1.reviewQueue[0].readyAtQ - 1;
    nextQuestion(1);
    assert.equal(p1.currentQ.isReview, true);
    assert.equal(p1.currentQ.word.en, 'cloudy');
    assert.equal(p1.currentQ.dir, 'cloze', 'wrong-review must preserve origDir=cloze');

    // Timeout reveals blank on prompt-p1 and highlights cloze letters in memory card
    const mockBlank = createMockEl('span');
    mockBlank.textContent = '__';
    getEl('prompt-p1').querySelector = (sel) => (sel === '.cloze-blank' ? mockBlank : null);
    p1.currentQ.answered = false;
    p1.timeLeft = 0.01;
    ctx.battle.lastTick = performance.now() - 50;
    battleTick();
    assert.equal(mockBlank.classList.contains('revealed'), true, 'timeout must reveal .cloze-blank');
    assert.equal(mockBlank.textContent, p1.currentQ.choices[p1.currentQ.correctIdx].en);
  });

  // Solo wrong answer also highlights missing cloze letters inside the interactive Solo memory card
  await withMockBattle({ playMode: 'solo', qType: 'cloze', wrongReview: true, timeLimit: 10 }, ['wb-star-3'], ({ ctx, wb, p1, getEl }) => {
    const cloudy = wb.words.find(w => w.en.toLowerCase() === 'cloudy');
    const cloze = buildClozeQuestion(cloudy);
    p1.currentQ = {
      word: cloudy, dir: 'cloze', isPicture: false, isCloze: true,
      ...cloze, isMath: false, isClock: false, isReview: false, isGolden: false
    };
    handleAnswer(1, (cloze.correctIdx + 1) % 4);
    for (const t of [...ctx.battle.timers]) {
      if (typeof t.fn === 'function') t.fn();
    }
    const soloMem = getEl('memory-card-p1');
    const ansChunk = cloze.choices[cloze.correctIdx].en;
    assert.equal(soloMem.classList.contains('solo-interactive'), true, 'expected Solo interactive memory card');
    assert.ok(soloMem.innerHTML.includes(`<span class="cloze-blank revealed">${ansChunk}</span>`), `expected highlighted cloze chunk in Solo memory card, got: ${soloMem.innerHTML}`);
  });
});

test('cloze regression: correct answer uses 460ms reveal pacing, +600ms speed-crit window, and 1.25x AI think delay', async () => {
  const { handleAnswer } = await import('../../js/battle.js');
  const { scheduleAiMove } = await import('../../js/battle-hud.js');

  await withMockBattle({ playMode: 'dual', qType: 'cloze', timeLimit: 10 }, ['wb-star-3'], ({ ctx, wb, p1 }) => {
    const cloudy = wb.words.find(w => w.en.toLowerCase() === 'cloudy');
    const cloze = buildClozeQuestion(cloudy);
    p1.currentQ = {
      word: cloudy, dir: 'cloze', isPicture: false, isCloze: true,
      ...cloze, isMath: false, isClock: false, isReview: false, isGolden: false
    };
    // Elapsed 2100ms (> 1800ms normal PvP speedCrit window, <= 2400ms cloze compensated window)
    p1.qStartTime = performance.now() - 2100;
    const beforeNow = performance.now();
    handleAnswer(1, cloze.correctIdx);

    assert.equal(p1.speedCrits, 1, 'cloze answer at 2100ms should trigger speedCrit via +600ms compensation');
    assert.ok(p1.lockUntil - beforeNow >= 410, `cloze correct lockUntil should cover ~430ms reveal pause, got ${(p1.lockUntil - beforeNow).toFixed(0)}ms`);
    const nextQTimer = [...ctx.battle.timers].find(t => t.key === 'nextq-1');
    assert.ok(nextQTimer && nextQTimer.remaining === 460, `expected 460ms nextQuestion delay on cloze correct answer, got ${nextQTimer?.remaining}`);
  });

  await withMockBattle({ playMode: 'ai', aiLevel: 'normal', qType: 'cloze', timeLimit: 10 }, ['wb-star-3'], ({ ctx, p2 }) => {
    const prevSetTimeout = globalThis.setTimeout;
    const prevClearTimeout = globalThis.clearTimeout;
    const prevRandom = Math.random;
    const delays = [];
    globalThis.setTimeout = (_fn, ms) => { delays.push(ms); return delays.length; };
    globalThis.clearTimeout = () => {};
    Math.random = () => 0;
    try {
      p2.currentQ = { isCloze: false };
      scheduleAiMove();
      p2.currentQ = { isCloze: true };
      scheduleAiMove();
    } finally {
      ctx.battle.aiTimer = null;
      globalThis.setTimeout = prevSetTimeout;
      globalThis.clearTimeout = prevClearTimeout;
      Math.random = prevRandom;
    }
    assert.equal(delays.length, 2);
    assert.ok(Math.abs(delays[1] / delays[0] - 1.25) < 1e-6, `expected 1.25x AI cloze think delay, got ${delays[1]} / ${delays[0]}`);
  });
});


