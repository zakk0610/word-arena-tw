// Unit tests for iPad simultaneous 2P multi-touch input, answer lock/superFreeze timing,
// in-place option button reuse, non-blocking coalesced TTS, and VFX particle/effect caps.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattleDeckInputHandler } from '../../js/app.js';
import { speakWord, speakZh, cancelSpeech } from '../../js/audio.js';
import {
  MAX_VFX_PARTICLES,
  MAX_VFX_EFFECTS,
  vfxEffects,
  vfxParticles,
  clearVfx,
  spawnAttackVfx,
  spawnHurtVfx
} from '../../js/vfx.js';
import { ctx } from '../../js/state.js';
import {
  createPlayerState,
  clearAllBattleTimers,
  nextQuestion,
  renderQuestion,
  handleAnswer,
  triggerSuperMove
} from '../../js/battle.js';
import { getHero } from '../../js/heroes.js';

function createMockElement(tag = 'div', id = '') {
  const classes = new Set();
  const attrs = new Map();
  const listeners = new Map();
  const el = {
    tagName: tag.toUpperCase(),
    id,
    disabled: false,
    isConnected: true,
    parentElement: null,
    dataset: {},
    children: [],
    textContent: '',
    _innerHTML: '',
    style: {
      setProperty(k, v) { this[k] = v; }
    },
    classList: {
      add(...names) { names.filter(Boolean).forEach(n => classes.add(n)); },
      remove(...names) { names.forEach(n => classes.delete(n)); },
      toggle(name, force) {
        if (force === undefined) {
          if (classes.has(name)) { classes.delete(name); return false; }
          classes.add(name); return true;
        }
        if (force) classes.add(name);
        else classes.delete(name);
        return !!force;
      },
      contains(name) { return classes.has(name); }
    },
    get className() { return [...classes].join(' '); },
    set className(val) {
      classes.clear();
      String(val || '').split(/\s+/).filter(Boolean).forEach(c => classes.add(c));
    },
    get innerHTML() { return this._innerHTML; },
    set innerHTML(val) {
      this._innerHTML = String(val ?? '');
      if (this._innerHTML === '') {
        this.children.forEach(c => { c.parentElement = null; c.isConnected = false; });
        this.children = [];
      }
    },
    get lastChild() { return this.children[this.children.length - 1] || null; },
    appendChild(child) {
      child.parentElement = this;
      child.isConnected = true;
      this.children.push(child);
      return child;
    },
    remove() {
      if (!this.parentElement) return;
      const idx = this.parentElement.children.indexOf(this);
      if (idx >= 0) this.parentElement.children.splice(idx, 1);
      this.parentElement = null;
      this.isConnected = false;
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    removeAttribute(k) { attrs.delete(k); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    matches(selector) {
      return selector.split(',').map(s => s.trim()).some(part => {
        if (part.startsWith('#')) return this.id === part.slice(1);
        const tokens = part.split('.').filter(Boolean);
        return tokens.length > 0 && tokens.every(cls => classes.has(cls));
      });
    },
    closest(selector) {
      let cur = this;
      while (cur) {
        if (cur.matches(selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    querySelectorAll(selector) {
      const out = [];
      const walk = (node) => {
        for (const child of node.children) {
          if (child.matches(selector)) out.push(child);
          walk(child);
        }
      };
      walk(this);
      return out;
    },
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    }
  };
  return el;
}

function withMockEnv(fn) {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;
  const prevSetTimeout = globalThis.setTimeout;
  const prevClearTimeout = globalThis.clearTimeout;
  const prevPerfNow = performance.now.bind(performance);
  const prevUtterance = globalThis.SpeechSynthesisUtterance;
  const prevBattle = ctx.battle;
  const prevPolicy = structuredClone(ctx.state.policy);

  const byId = new Map();
  const getEl = (id) => {
    if (!byId.has(id)) byId.set(id, createMockElement('div', id));
    return byId.get(id);
  };

  let nowMs = 10000;
  let nextTimerId = 1;
  const timers = new Map();
  const rafs = new Map();

  const mockSetTimeout = (cb, ms = 0) => {
    const id = nextTimerId++;
    timers.set(id, { id, cb, at: nowMs + Math.max(0, Number(ms) || 0) });
    return id;
  };
  const mockClearTimeout = (id) => { timers.delete(id); };
  const advance = (deltaMs) => {
    const target = nowMs + deltaMs;
    while (true) {
      let earliest = null;
      for (const entry of timers.values()) {
        if (entry.at <= target && (!earliest || entry.at < earliest.at || (entry.at === earliest.at && entry.id < earliest.id))) {
          earliest = entry;
        }
      }
      if (!earliest) break;
      timers.delete(earliest.id);
      nowMs = earliest.at;
      earliest.cb();
    }
    nowMs = target;
  };

  const speechLog = { speakCalls: [], cancelCalls: 0 };
  const mockSpeechSynthesis = {
    speaking: false,
    pending: false,
    speak(u) {
      speechLog.speakCalls.push({ text: u.text, lang: u.lang, rate: u.rate, at: nowMs });
      this.speaking = true;
    },
    cancel() {
      speechLog.cancelCalls++;
      this.speaking = false;
      this.pending = false;
    }
  };

  globalThis.SpeechSynthesisUtterance = class MockUtterance {
    constructor(text) {
      this.text = text;
      this.lang = '';
      this.rate = 1;
    }
  };
  globalThis.document = {
    getElementById: getEl,
    createElement: (tag) => createMockElement(tag)
  };
  globalThis.window = {
    speechSynthesis: mockSpeechSynthesis
  };
  globalThis.requestAnimationFrame = (cb) => {
    const id = nextTimerId++;
    rafs.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => { rafs.delete(id); };
  globalThis.setTimeout = mockSetTimeout;
  globalThis.clearTimeout = mockClearTimeout;
  performance.now = () => nowMs;

  try {
    return fn({
      getEl,
      advance,
      getNow: () => nowMs,
      setNow: (v) => { nowMs = v; },
      speechLog,
      mockSpeechSynthesis
    });
  } finally {
    cancelSpeech();
    if (ctx.battle) clearAllBattleTimers(ctx.battle);
    ctx.battle = prevBattle;
    ctx.state.policy = prevPolicy;
    clearVfx();
    performance.now = prevPerfNow;
    globalThis.setTimeout = prevSetTimeout;
    globalThis.clearTimeout = prevClearTimeout;
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = prevRaf;
    if (prevCancelRaf === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = prevCancelRaf;
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
    if (prevWin === undefined) delete globalThis.window; else globalThis.window = prevWin;
    if (prevUtterance === undefined) delete globalThis.SpeechSynthesisUtterance; else globalThis.SpeechSynthesisUtterance = prevUtterance;
  }
}

function makeDualBattleFixture() {
  ctx.state.policy = {
    ...ctx.state.policy,
    playMode: 'dual',
    qType: 'en2zh',
    timeLimit: 10,
    maxHp: 2000,
    autoTts: false,
    soundOn: false,
    bgmOn: false,
    wrongReview: false,
    shieldEnabled: true,
    superReq: 3
  };
  const wb = {
    count: 1,
    name: 'Test Bank',
    words: [
      { en: 'apple', zh: '蘋果', star: false },
      { en: 'banana', zh: '香蕉', star: false },
      { en: 'cat', zh: '貓', star: false },
      { en: 'dog', zh: '狗', star: false },
      { en: 'egg', zh: '蛋', star: false },
      { en: 'fish', zh: '魚', star: false }
    ],
    mathModes: [],
    clockModes: [],
    isMathOnly: false,
    isClockOnly: false,
    isDynamicOnly: false,
    hasPicture: false,
    regularCount: 1
  };
  const h1 = getHero('blaze', 'style1');
  const h2 = getHero('frost', 'style1');
  const stats = { hp: 2000, atk: 100, def: 0, mag: 350, ult: 300, aiSpeed: 1, aiHealHp: 0.5, zakkBuff: false };
  const p1 = createPlayerState(1, 'P1', h1, stats, 2000, 10, 1, 'm', 0, 'P1');
  const p2 = createPlayerState(2, 'P2', h2, stats, 2000, 10, 1, 'f', 0, 'P2');
  ctx.battle = {
    matchId: 901,
    wb,
    wbs: { 1: wb, 2: wb },
    solo: null,
    stageTheme: 'pvp',
    artStyle: 'style1',
    active: true,
    paused: false,
    pausedAt: 0,
    superFreeze: false,
    superFreezeAt: 0,
    superFreezeUntil: 0,
    ended: false,
    turnSide: 1,
    turnRound: 1,
    turnSpeedStage: 0,
    turnTransitioning: false,
    baseTimeLimit: 10,
    modeBadgeBase: 'VS',
    lastTick: performance.now(),
    rafId: null,
    aiTimer: null,
    timers: new Set(),
    players: { 1: p1, 2: p2 }
  };
  nextQuestion(1);
  nextQuestion(2);
  return ctx.battle;
}

/* ================= 1. MULTI-TOUCH DELEGATED INPUT HANDLER ================= */
test('createBattleDeckInputHandler: processes simultaneous 2-finger changedTouches & overlapping touches independently', () => {
  const answers = [];
  const supers = [];
  const speaks = [];
  let unlocks = 0;

  const side1 = createMockElement('div', 'quiz-side-p1');
  const side2 = createMockElement('div', 'quiz-side-p2');
  const btnP1 = createMockElement('button');
  btnP1.className = 'opt-btn';
  btnP1.dataset = { side: '1', idx: '0' };
  side1.appendChild(btnP1);

  const btnP2 = createMockElement('button');
  btnP2.className = 'opt-btn';
  btnP2.dataset = { side: '2', idx: '2' };
  side2.appendChild(btnP2);

  const superAtkP1 = createMockElement('button', 'btn-super-atk-p1');
  superAtkP1.className = 'super-trigger p1';
  side1.appendChild(superAtkP1);

  const superHealP2 = createMockElement('button', 'btn-super-heal-p2');
  superHealP2.className = 'super-trigger heal';
  side2.appendChild(superHealP2);

  const speakP2 = createMockElement('button', 'speak-p2');
  speakP2.className = 'speak-btn';
  side2.appendChild(speakP2);

  let playMode = 'dual';
  let touchEnv = true;
  const handler = createBattleDeckInputHandler({
    handleAnswer: (s, i, b) => answers.push([s, i, b]),
    triggerSuperMove: (s, m) => supers.push([s, m]),
    speakQuestionPrompt: (s, o) => speaks.push([s, o]),
    unlockAudio: () => { unlocks++; },
    getPlayMode: () => playMode,
    isTouchEnvironment: () => touchEnv,
    elementFromPoint: (x, y) => (x > 500 ? btnP2 : btnP1)
  });

  // 1a) Single touchstart with 2 simultaneous changedTouches (same hardware scan frame)
  let prevented = false;
  handler.onTouchStart({
    changedTouches: [
      { identifier: 1, target: btnP1, clientX: 120, clientY: 600 },
      { identifier: 2, target: btnP2, clientX: 820, clientY: 600 }
    ],
    touches: [
      { identifier: 1, target: btnP1, clientX: 120, clientY: 600 },
      { identifier: 2, target: btnP2, clientX: 820, clientY: 600 }
    ],
    preventDefault() { prevented = true; }
  });
  assert.equal(prevented, true, 'touchstart must call preventDefault() to suppress iPad pinch/zoom');
  assert.equal(unlocks, 1);
  assert.deepEqual(answers, [[1, 0, btnP1], [2, 2, btnP2]]);

  // 1b) Overlapping touch: Finger 1 still resting, Finger 2 lands -> only changedTouches (P2) fires
  answers.length = 0;
  handler.onTouchStart({
    touches: [
      { identifier: 1, target: btnP1, clientX: 120, clientY: 600 },
      { identifier: 3, target: btnP2, clientX: 820, clientY: 600 }
    ],
    changedTouches: [
      { identifier: 3, target: btnP2, clientX: 820, clientY: 600 }
    ],
    preventDefault() {}
  });
  assert.deepEqual(answers, [[2, 2, btnP2]]);

  // 1c) Detached/missing touch.target falls back to elementFromPoint
  answers.length = 0;
  handler.onTouchStart({
    changedTouches: [{ identifier: 4, target: null, clientX: 820, clientY: 600 }],
    preventDefault() {}
  });
  assert.deepEqual(answers, [[2, 2, btnP2]]);

  // 1d) Super triggers (ID/class fallback without data-side/data-mode) & speak button
  handler.onTouchStart({
    changedTouches: [
      { identifier: 5, target: superAtkP1, clientX: 100, clientY: 400 },
      { identifier: 6, target: superHealP2, clientX: 900, clientY: 400 },
      { identifier: 7, target: speakP2, clientX: 900, clientY: 500 }
    ],
    preventDefault() {}
  });
  assert.deepEqual(supers, [[1, 'attack'], [2, 'heal']]);
  assert.deepEqual(speaks, [[2, { manual: true }]]);

  // 1e) pointerdown deduplication: ignore pointerType 'touch' on touch devices; allow 'mouse' & 'pen'
  answers.length = 0;
  handler.onPointerDown({ pointerType: 'touch', button: 0, target: btnP1, preventDefault() {} });
  assert.equal(answers.length, 0, 'pointerdown with pointerType=touch must skip when touchstart owns finger touches');

  handler.onPointerDown({ pointerType: 'mouse', button: 2, target: btnP1, preventDefault() {} });
  assert.equal(answers.length, 0, 'right-click mouse button must be ignored');

  handler.onPointerDown({ pointerType: 'mouse', button: 0, target: btnP1, preventDefault() {} });
  handler.onPointerDown({ pointerType: 'pen', button: 0, target: btnP2, preventDefault() {} });
  assert.deepEqual(answers, [[1, 0, btnP1], [2, 2, btnP2]]);

  // Apple Pencil stylus touchstart calls preventDefault() but skips dispatch (handled by pointerdown pen)
  answers.length = 0;
  let stylusPrevented = false;
  handler.onTouchStart({
    changedTouches: [{ identifier: 8, touchType: 'stylus', target: btnP1, clientX: 120, clientY: 600 }],
    preventDefault() { stylusPrevented = true; }
  });
  assert.equal(stylusPrevented, true);
  assert.equal(answers.length, 0);

  // 1f) Disabled / eliminated buttons & AI/solo side 2 blocked; solo passthrough not prevented
  answers.length = 0;
  btnP1.disabled = true;
  handler.onPointerDown({ pointerType: 'mouse', button: 0, target: btnP1, preventDefault() {} });
  btnP1.disabled = false;
  playMode = 'solo';
  handler.onPointerDown({ pointerType: 'mouse', button: 0, target: btnP2, preventDefault() {} });
  assert.equal(answers.length, 0);

  const soloHint = createMockElement('button', 'btn-solo-hint');
  let soloPrevented = false;
  handler.onTouchStart({
    touches: [{ identifier: 9, target: soloHint }],
    changedTouches: [{ identifier: 9, target: soloHint }],
    preventDefault() { soloPrevented = true; }
  });
  assert.equal(soloPrevented, false, 'solo hint tap must pass through without preventDefault');

  const cloneToggle = createMockElement('button', 'btn-clone-toggle');
  let cloneTouchPrevented = false;
  let clonePtrPrevented = false;
  handler.onTouchStart({
    touches: [{ identifier: 10, target: cloneToggle }],
    changedTouches: [{ identifier: 10, target: cloneToggle }],
    preventDefault() { cloneTouchPrevented = true; }
  });
  handler.onPointerDown({
    pointerType: 'mouse',
    button: 0,
    target: cloneToggle,
    preventDefault() { clonePtrPrevented = true; }
  });
  assert.equal(cloneTouchPrevented, false, '#btn-clone-toggle touchstart must pass through without preventDefault');
  assert.equal(clonePtrPrevented, false, '#btn-clone-toggle pointerdown must pass through without preventDefault');

  // 1g) touchmove & gesturestart call preventDefault
  let movePrevented = false;
  let gesturePrevented = false;
  handler.onTouchMove({ target: btnP1, preventDefault() { movePrevented = true; } });
  handler.onGesture({ preventDefault() { gesturePrevented = true; } });
  assert.equal(movePrevented, true);
  assert.equal(gesturePrevented, true);
});

test('createBattleDeckInputHandler: Pointer-Events-only touchscreens (maxTouchPoints > 0, no ontouchstart) still dispatch pointerdown(touch)', () => {
  const prevWin = globalThis.window;
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const setNavigator = (val) => Object.defineProperty(globalThis, 'navigator', { value: val, configurable: true, writable: true });

  const btnP1 = createMockElement('button');
  btnP1.className = 'opt-btn';
  btnP1.dataset = { side: '1', idx: '1' };

  try {
    setNavigator({ maxTouchPoints: 10 });
    globalThis.window = {}; // No 'ontouchstart' property -> Touch Events unavailable (e.g. Windows Firefox touch)

    const answers = [];
    const handler = createBattleDeckInputHandler({
      handleAnswer: (s, i, b) => answers.push([s, i, b]),
      getPlayMode: () => 'dual'
    });
    handler.onPointerDown({ pointerType: 'touch', button: 0, target: btnP1, preventDefault() {} });
    assert.deepEqual(answers, [[1, 1, btnP1]], 'pointerdown(touch) must dispatch when Touch Events are absent despite maxTouchPoints > 0');

    // When 'ontouchstart' IS present on window (e.g. iPadOS Safari), pointerdown(touch) is deduplicated for touchstart
    globalThis.window = { ontouchstart: null };
    answers.length = 0;
    handler.onPointerDown({ pointerType: 'touch', button: 0, target: btnP1, preventDefault() {} });
    assert.equal(answers.length, 0, 'pointerdown(touch) must skip when window supports ontouchstart');
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
    if (prevNavDesc) Object.defineProperty(globalThis, 'navigator', prevNavDesc);
    else delete globalThis.navigator;
  }
});

/* ================= 2. NO 120ms POST-nextQuestion DEAD ZONE ================= */
test('handleAnswer + nextQuestion: zero dead zone after new question renders, same-question double-tap still blocked', () => {
  withMockEnv(({ advance, getNow }) => {
    const battle = makeDualBattleFixture();
    const p1 = battle.players[1];
    const firstQ = p1.currentQ;

    handleAnswer(1, firstQ.correctIdx);
    assert.equal(p1.correct, 1);
    assert.equal(firstQ.answered, true);
    assert.ok(p1.lockUntil <= getNow() + 220, 'correct-answer lockUntil must not outlive the 220ms nextQuestion delay');

    // Second tap on the SAME question before nextQuestion arrives must be rejected
    advance(100);
    handleAnswer(1, firstQ.correctIdx);
    assert.equal(p1.correct, 1);

    // At 220ms total, nextQuestion(1) renders fresh Q and clears lockUntil
    advance(120);
    assert.notEqual(p1.currentQ, firstQ);
    assert.equal(p1.lockUntil, 0);

    // Immediate answer at +20ms (240ms total — previously inside 220..340ms dead zone!) must succeed
    advance(20);
    handleAnswer(1, p1.currentQ.correctIdx);
    assert.equal(p1.correct, 2, 'fast tap 20ms after nextQuestion renders must be accepted');
  });
});

/* ================= 3. superFreeze DOES NOT LOCK OUT ROTATED QUESTION ================= */
test('endSuperFreeze: does not extend stale lockUntil or push qStartTime into future after mid-freeze nextQuestion', () => {
  withMockEnv(({ advance, getNow }) => {
    const battle = makeDualBattleFixture();
    const p1 = battle.players[1];
    const p2 = battle.players[2];
    p2.energy = 3; // Ready to cast Super

    // t=10000: P1 answers WRONG -> lockUntil = 10980, nextq-1 scheduled for 11000
    const wrongIdx = (p1.currentQ.correctIdx + 1) % 4;
    handleAnswer(1, wrongIdx);
    assert.equal(p1.wrong, 1);
    assert.ok(p1.lockUntil > getNow());

    // t=10050: P2 casts Super Attack -> superFreeze lasts 1520ms (until t=11570)
    advance(50);
    triggerSuperMove(2, 'attack');
    assert.equal(battle.superFreeze, true);

    // t=11000: nextq-1 fires mid-freeze -> P1 gets a fresh unanswered question & lockUntil resets to 0
    advance(950);
    assert.equal(p1.currentQ.answered, undefined);
    assert.equal(p1.lockUntil, 0);

    // t=11570: superFreeze ends -> p1.lockUntil must stay 0 and qStartTime must not be in the future
    advance(570);
    assert.equal(battle.superFreeze, false);
    assert.equal(p1.lockUntil, 0, 'endSuperFreeze must not lock out a freshly rotated question');
    assert.ok(p1.qStartTime <= getNow(), `qStartTime (${p1.qStartTime}) must not be pushed into future (> ${getNow()})`);

    // P1 taps immediately right after freeze lifts -> must register on first tap!
    advance(10);
    handleAnswer(1, p1.currentQ.correctIdx);
    assert.equal(p1.correct, 1);
  });
});

/* ================= 4. IN-PLACE OPTION BUTTON REUSE ================= */
test('renderQuestion: reuses the exact same 4 <button> elements in place across questions', () => {
  withMockEnv(({ getEl }) => {
    const battle = makeDualBattleFixture();
    const grid = getEl('options-p1');
    const firstBtns = [...grid.children];
    assert.equal(firstBtns.length, 4);

    // Simulate state left over from a previous question / hint
    firstBtns[0].classList.add('correct');
    firstBtns[1].classList.add('wrong');
    firstBtns[2].classList.add('opt-eliminated');
    firstBtns[2].disabled = true;

    nextQuestion(1);
    const secondBtns = [...grid.children];
    assert.equal(secondBtns.length, 4);
    for (let i = 0; i < 4; i++) {
      assert.strictEqual(secondBtns[i], firstBtns[i], `button ${i} must be reused in place without DOM teardown`);
      assert.equal(secondBtns[i].disabled, false);
      assert.equal(secondBtns[i].classList.contains('correct'), false);
      assert.equal(secondBtns[i].classList.contains('wrong'), false);
      assert.equal(secondBtns[i].classList.contains('opt-eliminated'), false);
      assert.equal(secondBtns[i].dataset.side, '1');
      assert.equal(secondBtns[i].dataset.idx, String(i));
    }

    // Re-rendering directly also preserves references
    renderQuestion(1);
    for (let i = 0; i < 4; i++) {
      assert.strictEqual(grid.children[i], firstBtns[i]);
    }
    assert.ok(battle.players[1].currentQ);
  });
});

/* ================= 5. NON-BLOCKING COALESCED TTS & cancelSpeech ================= */
test('audio TTS: coalesces rapid dual speakWord calls off touch handler, skips idle cancel, separates active cancel/speak', () => {
  withMockEnv(({ advance, speechLog, mockSpeechSynthesis }) => {
    // Rapid dual taps within 90ms window: 0 synchronous calls during touch handler
    speakWord('apple', { coalesceMs: 90 });
    assert.equal(speechLog.speakCalls.length, 0, 'speakWord must never block synchronously inside touch handler');
    assert.equal(speechLog.cancelCalls, 0);

    advance(30);
    speakWord('banana', { coalesceMs: 90 });
    assert.equal(speechLog.speakCalls.length, 0);

    // Wait 90ms -> only latest word ('banana') speaks, and idle cancel() was NOT called
    advance(90);
    assert.equal(speechLog.cancelCalls, 0, 'must not call speechSynthesis.cancel() when idle');
    assert.equal(speechLog.speakCalls.length, 1);
    assert.equal(speechLog.speakCalls[0].text, 'banana');
    assert.equal(speechLog.speakCalls[0].lang, 'en-US');

    // Now speechSynthesis.speaking is true -> next speakZh cancels first, then speaks after ~25ms gap
    assert.equal(mockSpeechSynthesis.speaking, true);
    speakZh('三點半', { coalesceMs: 0 });
    advance(0);
    assert.equal(speechLog.cancelCalls, 1, 'should cancel when speaking === true');
    assert.equal(speechLog.speakCalls.length, 1, 'must delay speak() after cancel() to avoid Safari sync race');

    advance(25);
    assert.equal(speechLog.speakCalls.length, 2);
    assert.equal(speechLog.speakCalls[1].text, '三點半');
    assert.equal(speechLog.speakCalls[1].lang, 'zh-TW');

    // cancelSpeech() aborts a queued coalesced utterance cleanly
    speakWord('never-spoken', { coalesceMs: 90 });
    cancelSpeech();
    advance(200);
    assert.equal(speechLog.speakCalls.length, 2);
  });
});

/* ================= 6. VFX PARTICLE & EFFECT CAPS ================= */
test('vfx caps: rapid high-combo simultaneous bursts respect MAX_VFX_PARTICLES, MAX_VFX_EFFECTS, and singleton screenFlash/speedLines', () => {
  withMockEnv(() => {
    clearVfx();
    for (let i = 0; i < 10; i++) {
      spawnAttackVfx(1, '#f97316', '#fde047', false, 'fire', 10);
      spawnHurtVfx(2, false, 10);
      spawnAttackVfx(2, '#0ea5e9', '#bae6fd', false, 'ice', 10);
      spawnHurtVfx(1, false, 10);
    }
    assert.ok(
      vfxParticles.length <= MAX_VFX_PARTICLES,
      `vfxParticles (${vfxParticles.length}) exceeded cap ${MAX_VFX_PARTICLES}`
    );
    assert.ok(
      vfxEffects.length <= MAX_VFX_EFFECTS,
      `vfxEffects (${vfxEffects.length}) exceeded cap ${MAX_VFX_EFFECTS}`
    );
    const flashCount = vfxEffects.filter(e => e.type === 'screenFlash').length;
    const speedCount = vfxEffects.filter(e => e.type === 'speedLines').length;
    assert.ok(flashCount <= 1, `expected at most 1 active screenFlash, got ${flashCount}`);
    assert.ok(speedCount <= 1, `expected at most 1 active speedLines, got ${speedCount}`);
  });
});
