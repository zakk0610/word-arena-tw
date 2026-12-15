// Deterministic unit tests for 2P turn-based mode (輪流作答) state machine,
// super-dock turn gating, off-turn super blocking, impact-deferred turn handoff,
// non-shortening superFreeze, fast-reply memory-card rotation, qStartTime reset & off-turn TTS.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ctx, DEFAULT_POLICY, getHeroStats, allocateMatchId } from '../../js/state.js';
import { getHero } from '../../js/heroes.js';
import { cancelSpeech } from '../../js/audio.js';
import {
  createPlayerState,
  clearAllBattleTimers,
  flushPendingSaveState,
  nextQuestion,
  renderQuestion,
  handleAnswer,
  triggerSuperMove,
  beginSuperFreeze,
  canSideUseSuper,
  applyDamage,
  updateAllHud,
  updateTurnVisual,
  advanceTurnAndSync,
  battleTick,
  togglePause
} from '../../js/battle.js';

function createMockElement(tag = 'div', id = '') {
  const classes = new Set();
  const attrs = new Map();
  return {
    tagName: tag.toUpperCase(),
    id,
    disabled: false,
    parentElement: null,
    dataset: {},
    children: [],
    textContent: '',
    _innerHTML: '',
    clientWidth: 900,
    offsetWidth: 150,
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
        this.children.forEach(c => { c.parentElement = null; });
        this.children = [];
      }
    },
    get lastChild() { return this.children[this.children.length - 1] || null; },
    appendChild(child) {
      child.parentElement = this;
      this.children.push(child);
      return child;
    },
    remove() {
      if (!this.parentElement) return;
      const idx = this.parentElement.children.indexOf(this);
      if (idx >= 0) this.parentElement.children.splice(idx, 1);
      this.parentElement = null;
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    removeAttribute(k) { attrs.delete(k); },
    matches(selector) {
      return selector.split(',').map(s => s.trim()).some(part => {
        if (part.startsWith('#')) return this.id === part.slice(1);
        const tokens = part.split('.').filter(Boolean);
        return tokens.length > 0 && tokens.every(cls => classes.has(cls));
      });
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
}

const TEST_WORDS = [
  { en: 'apple', zh: '蘋果', star: false },
  { en: 'banana', zh: '香蕉', star: false },
  { en: 'cat', zh: '貓', star: false },
  { en: 'dog', zh: '狗', star: false },
  { en: 'egg', zh: '蛋', star: false },
  { en: 'fish', zh: '魚', star: false },
  { en: 'grape', zh: '葡萄', star: false },
  { en: 'hat', zh: '帽子', star: false }
];

const TEST_WB = {
  count: 1,
  name: 'Test Bank',
  words: TEST_WORDS,
  mathModes: [],
  clockModes: [],
  isMathOnly: false,
  isClockOnly: false,
  isDynamicOnly: false,
  hasPicture: false,
  regularCount: 1
};

function withTurnHarness(policyOverrides, fn) {
  const prevState = ctx.state;
  const prevBattle = ctx.battle;
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevPerf = globalThis.performance;
  const prevSetTimeout = globalThis.setTimeout;
  const prevClearTimeout = globalThis.clearTimeout;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;
  const prevStorage = globalThis.localStorage;
  const prevUtterance = globalThis.SpeechSynthesisUtterance;

  // Deterministic fake clock + timer queue
  let fakeNow = 10000;
  let nextTimerId = 1;
  const timers = new Map();
  let nextRafId = 1;
  const rafs = new Map();

  globalThis.performance = { now: () => fakeNow };
  globalThis.setTimeout = (cb, ms = 0) => {
    const id = nextTimerId++;
    timers.set(id, { id, at: fakeNow + Math.max(0, Number(ms) || 0), cb });
    return id;
  };
  globalThis.clearTimeout = (id) => { timers.delete(id); };
  globalThis.requestAnimationFrame = (cb) => {
    const id = nextRafId++;
    rafs.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => { rafs.delete(id); };

  const flushRafs = () => {
    const batch = [...rafs.entries()];
    rafs.clear();
    for (const [, cb] of batch) cb(fakeNow);
  };

  const advance = (ms) => {
    const target = fakeNow + ms;
    while (true) {
      let earliest = null;
      for (const entry of timers.values()) {
        if (entry.at <= target && (!earliest || entry.at < earliest.at || (entry.at === earliest.at && entry.id < earliest.id))) {
          earliest = entry;
        }
      }
      if (!earliest) break;
      timers.delete(earliest.id);
      fakeNow = earliest.at;
      earliest.cb();
    }
    fakeNow = target;
  };

  // Fake speechSynthesis recorder
  const spoken = [];
  const fakeSpeech = {
    speaking: false,
    pending: false,
    speak(u) { spoken.push({ text: u.text, lang: u.lang, at: fakeNow }); },
    cancel() { this.speaking = false; this.pending = false; }
  };
  globalThis.SpeechSynthesisUtterance = class SpeechSynthesisUtterance {
    constructor(text) { this.text = text; this.lang = ''; this.rate = 1; }
  };
  globalThis.window = { speechSynthesis: fakeSpeech };

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };

  // Mock DOM elements required by battle-combat, battle-hud, battle-questions, battle.js
  const byId = new Map();
  const reg = (id, tag = 'div', initialClasses = []) => {
    const el = createMockElement(tag, id);
    if (initialClasses.length) el.classList.add(...initialClasses);
    byId.set(id, el);
    return el;
  };

  reg('arena-stage');
  reg('quiz-deck');
  reg('quiz-freeze-pill', 'div', ['hidden']);
  reg('cutin-banner');
  reg('cutin-portrait');
  reg('cutin-en', 'span');
  reg('cutin-title', 'span');
  reg('cutin-sub', 'span');
  reg('cutin-sfx', 'span', ['hidden']);
  reg('hud-mode-badge');
  reg('toast', 'div', ['hidden']);
  reg('modal-pause', 'div', ['hidden']);
  reg('modal-result', 'div', ['hidden']);
  reg('ko-banner', 'div', ['hidden']);
  reg('ko-banner-sub');
  reg('ko-banner-quote');
  reg('res-headline');
  reg('res-glossary', 'div', ['hidden']);
  reg('res-grid');
  reg('btn-solo-retry-stage', 'button', ['hidden']);
  reg('btn-solo-drill-wrong', 'button', ['hidden']);
  reg('btn-rematch', 'button');
  reg('boss-charge-p1', 'span', ['hidden']);
  reg('btn-solo-hint', 'button', ['hidden']);
  reg('countdown-overlay', 'div', ['hidden']);

  for (const s of [1, 2]) {
    reg(`quiz-side-p${s}`);
    reg(`super-dock-p${s}`, 'div', ['hidden']);
    reg(`btn-super-atk-p${s}`, 'button');
    reg(`btn-super-heal-p${s}`, 'button');
    reg(`prompt-p${s}`, 'span');
    reg(`speak-p${s}`, 'button');
    reg(`options-p${s}`);
    reg(`memory-card-p${s}`, 'div', ['hidden']);
    reg(`review-p${s}`, 'span', ['hidden']);
    reg(`golden-p${s}`, 'span', ['hidden']);
    reg(`timer-bar-p${s}`);
    reg(`timer-text-p${s}`, 'span');
    reg(`hp-fill-p${s}`);
    reg(`hp-trail-p${s}`);
    reg(`hp-text-p${s}`);
    reg(`hud-p${s}-combo`, 'span');
    reg(`shield-p${s}`, 'span');
    reg(`energy-p${s}`, 'span');
    reg(`fighter-p${s}`);
    reg(`combo-callout-p${s}`);
  }

  globalThis.document = {
    getElementById: (id) => byId.get(id) || null,
    createElement: (tag) => createMockElement(tag)
  };

  const policy = {
    ...structuredClone(DEFAULT_POLICY),
    playMode: 'turn',
    qType: 'en2zh',
    timeLimit: 10,
    maxHp: 2000,
    superReq: 3,
    shieldEnabled: true,
    soundOn: false,
    bgmOn: false,
    autoTts: false,
    ...policyOverrides
  };
  ctx.state = {
    ...structuredClone(prevState),
    policy,
    weakWords: {},
    studentStats: {}
  };

  const h1 = getHero('blaze', 'style1');
  const h2 = getHero('frost', 'style1');
  const s1 = getHeroStats('blaze', '');
  const s2 = getHeroStats('frost', '');
  const p1 = createPlayerState(1, h1.short, h1, s1, 2000, policy.timeLimit, 1, 'm', 0, '');
  const p2 = createPlayerState(2, h2.short, h2, s2, 2000, policy.timeLimit, 1, 'f', 0, '');

  const battle = {
    matchId: allocateMatchId(),
    wb: TEST_WB,
    wbs: { 1: TEST_WB, 2: TEST_WB },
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
    turnTransitioning: false,
    turnRound: 1,
    turnSpeedStage: 0,
    _pendingTurnSpeakSide: 0,
    _stageMetrics: null,
    _hudCache: null,
    baseTimeLimit: policy.timeLimit,
    modeBadgeBase: 'VS · 英→中',
    lastTick: fakeNow,
    rafId: null,
    aiTimer: null,
    timers: new Set(),
    players: { 1: p1, 2: p2 }
  };
  ctx.battle = battle;
  nextQuestion(1);
  nextQuestion(2);
  p1.qStartTime = fakeNow;
  p2.qStartTime = fakeNow;
  updateAllHud();
  updateTurnVisual();

  const answerCorrect = (side) => {
    const q = battle.players[side].currentQ;
    handleAnswer(side, q.correctIdx);
  };
  const answerWrong = (side) => {
    const q = battle.players[side].currentQ;
    const wrongIdx = (q.correctIdx + 1) % q.choices.length;
    handleAnswer(side, wrongIdx);
  };

  try {
    return fn({
      battle,
      p1,
      p2,
      byId,
      spoken,
      advance,
      flushRafs,
      getNow: () => fakeNow,
      setNow: (t) => { fakeNow = t; },
      answerCorrect,
      answerWrong
    });
  } finally {
    cancelSpeech();
    clearAllBattleTimers(battle);
    flushPendingSaveState();
    ctx.battle = prevBattle;
    ctx.state = prevState;
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
    if (prevWin === undefined) delete globalThis.window; else globalThis.window = prevWin;
    if (prevPerf === undefined) delete globalThis.performance; else globalThis.performance = prevPerf;
    globalThis.setTimeout = prevSetTimeout;
    globalThis.clearTimeout = prevClearTimeout;
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = prevRaf;
    if (prevCancelRaf === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = prevCancelRaf;
    if (prevStorage === undefined) delete globalThis.localStorage; else globalThis.localStorage = prevStorage;
    if (prevUtterance === undefined) delete globalThis.SpeechSynthesisUtterance; else globalThis.SpeechSynthesisUtterance = prevUtterance;
  }
}

test('turn mode #1: off-turn super dock stays hidden and off-turn triggerSuperMove is rejected', () => {
  withTurnHarness({}, ({ battle, p1, p2, byId, advance, answerCorrect }) => {
    p1.energy = 2; // 1 more correct fills to 3/3
    const p2HpBefore = p2.hp;

    answerCorrect(1);
    // During impactDelay, P1 already answered so dock must stay hidden & super blocked
    assert.equal(battle.turnTransitioning, true);
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), true);
    assert.equal(canSideUseSuper(battle, ctx.state.policy, 1), false);
    assert.equal(triggerSuperMove(1, 'attack'), false);

    // Advance past impactDelay (85ms) -> turn switches to P2
    advance(120);
    assert.equal(battle.turnSide, 2);
    assert.equal(battle.turnTransitioning, false);
    assert.equal(p1.energy, 3);
    assert.ok(p2.hp < p2HpBefore);
    assert.equal(byId.get('quiz-side-p1').classList.contains('turn-wait'), true);
    assert.equal(byId.get('quiz-side-p1').classList.contains('turn-active'), false);
    assert.equal(byId.get('quiz-side-p2').classList.contains('turn-wait'), false);
    assert.equal(byId.get('quiz-side-p2').classList.contains('turn-active'), true);
    // P1's super dock MUST stay hidden during P2's turn (fighter aura still shows super-ready)
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), true);
    assert.equal(byId.get('fighter-p1').classList.contains('super-ready'), true);

    // Off-turn keyboard Q attempt by P1 during P2's turn must be rejected
    const p2HpMid = p2.hp;
    assert.equal(triggerSuperMove(1, 'attack'), false);
    assert.equal(triggerSuperMove(1, 'heal'), false);
    assert.equal(p1.energy, 3);
    assert.equal(battle.superFreeze, false);
    assert.equal(p2.hp, p2HpMid);
  });
});

test('turn mode #2: super dock activates on caster turn and post-super bonus action resumes cleanly', () => {
  withTurnHarness({}, ({ battle, p1, p2, byId, advance, answerCorrect }) => {
    p1.energy = 2;
    answerCorrect(1);
    advance(250);
    assert.equal(battle.turnSide, 2);
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), true);

    // P2 answers -> turn returns to P1 -> P1's super dock immediately unhides!
    answerCorrect(2);
    advance(120);
    assert.equal(battle.turnSide, 1);
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), false);
    assert.equal(byId.get('quiz-side-p1').classList.contains('turn-active'), true);

    // P1 casts attack super on own turn
    const p2HpBeforeSuper = p2.hp;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    assert.equal(p1.energy, 0);
    assert.equal(battle.superFreeze, true);
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), true);
    assert.equal(byId.get('quiz-deck').classList.contains('super-frozen'), true);

    // Advance through cut-in + hit (1160ms) + freeze end (1520ms)
    advance(1600);
    assert.equal(battle.superFreeze, false);
    assert.equal(byId.get('quiz-deck').classList.contains('super-frozen'), false);
    assert.ok(p2.hp < p2HpBeforeSuper, 'super hit must damage P2');
    // Bonus action: P1 retains active turn and can immediately answer to pass turn to P2
    assert.equal(battle.turnSide, 1);
    assert.equal(byId.get('quiz-side-p1').classList.contains('turn-wait'), false);
    assert.equal(byId.get('quiz-side-p1').classList.contains('turn-active'), true);

    const p1CorrectBefore = p1.correct;
    answerCorrect(1);
    advance(120);
    assert.equal(p1.correct, p1CorrectBefore + 1);
    assert.equal(battle.turnSide, 2);
  });
});

test('turn mode #3: both players at full energy — only active turnSide dock is shown and usable', () => {
  withTurnHarness({}, ({ battle, p1, p2, byId, advance, answerCorrect }) => {
    p1.energy = 3;
    p2.energy = 3;
    updateAllHud();
    updateTurnVisual();

    assert.equal(battle.turnSide, 1);
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), false);
    assert.equal(byId.get('super-dock-p2').classList.contains('hidden'), true);
    assert.equal(triggerSuperMove(2, 'attack'), false);

    // P1 casts super, finishes freeze, answers -> turn passes to P2 -> P2 dock immediately shows
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1600);
    answerCorrect(1);
    advance(120);

    assert.equal(battle.turnSide, 2);
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), true);
    assert.equal(byId.get('super-dock-p2').classList.contains('hidden'), false);
    assert.equal(triggerSuperMove(2, 'heal'), true);
    assert.equal(p2.energy, 0);
  });
});

test('turn mode #4: timeout while ultimate is ready hides P1 dock, preserves energy, advances turn without double-ticking P2', () => {
  withTurnHarness({ timeLimit: 10 }, ({ battle, p1, p2, byId, setNow, getNow }) => {
    p1.energy = 3;
    p2.energy = 3;
    updateAllHud();
    updateTurnVisual();
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), false);
    assert.equal(byId.get('super-dock-p2').classList.contains('hidden'), true);

    p1.timeLeft = 0.05;
    const p2TimeBefore = p2.timeLeft;
    battle.lastTick = getNow();
    setNow(getNow() + 80); // dt = 0.08s -> P1 hits <= 0
    battleTick();

    assert.equal(battle.turnSide, 2);
    assert.equal(p1.energy, 3, 'timeout must not consume P1 energy');
    assert.equal(byId.get('super-dock-p1').classList.contains('hidden'), true);
    assert.equal(byId.get('super-dock-p2').classList.contains('hidden'), false);
    assert.equal(p2.timeLeft, p2TimeBefore, 'P2 timer must not drain on the same tick P1 timed out');
  });
});

test('turn mode #5: post-super endSuperFreeze does not lock out the other side after mid-freeze nextQuestion', () => {
  withTurnHarness({}, ({ battle, p1, p2, advance, getNow, answerWrong, answerCorrect }) => {
    p2.energy = 3;
    updateAllHud();

    // P1 answers wrong -> lockUntil = now + 980, nextq-1 at 1000ms, turn switches to P2
    answerWrong(1);
    assert.equal(battle.turnSide, 2);
    assert.ok(p1.lockUntil > getNow());

    // 50ms later, P2 casts Super (1520ms freeze). Mid-freeze at 1000ms, nextQuestion(1) fires!
    advance(50);
    assert.equal(triggerSuperMove(2, 'attack'), true);
    assert.equal(battle.superFreeze, true);

    // Finish entire 1520ms freeze
    advance(1600);
    assert.equal(battle.superFreeze, false);
    assert.equal(p1.lockUntil, 0, 'freshly rotated P1 question must not inherit shifted lockUntil');
    assert.ok(p1.qStartTime <= getNow(), 'qStartTime must never be pushed into the future');

    // P2 answers -> turn returns to P1 -> P1 must be able to answer IMMEDIATELY
    answerCorrect(2);
    advance(120);
    assert.equal(battle.turnSide, 1);
    const prevCorrect = p1.correct;
    answerCorrect(1);
    assert.equal(p1.correct, prevCorrect + 1, 'P1 must not be locked out after opponent super');
  });
});

test('turn mode #6: impactDelay prevents pre-impact heal/super race & shield clutch never cuts short active 1520ms superFreeze', () => {
  withTurnHarness({}, ({ battle, p1, p2, byId, advance, answerCorrect }) => {
    // Part A: P1 answers lethally against low-HP shielded P2 who also has full energy
    p2.hp = 50;
    p2.shield = true;
    p2.energy = 3;
    updateAllHud();

    answerCorrect(1);
    // During impactDelay (65ms for Blaze normal), turn has NOT flipped yet -> P2 cannot pre-heal or steal super
    assert.equal(battle.turnSide, 1);
    assert.equal(battle.turnTransitioning, true);
    assert.equal(byId.get('super-dock-p2').classList.contains('hidden'), true);
    assert.equal(triggerSuperMove(2, 'heal'), false);
    assert.equal(p2.hp, 50);

    // At 80ms, runImpact lands -> P2 clutches at 1 HP (280ms micro-freeze) -> turn switches to P2 cleanly
    advance(90);
    assert.equal(p2.hp, 1);
    assert.equal(p2.shield, false);
    assert.equal(p2.shieldClutched, true);
    assert.equal(battle.turnSide, 2);
    assert.equal(battle.turnTransitioning, false);
    assert.equal(battle.superFreeze, true);

    // Once 280ms clutch freeze lifts, P2 can immediately counter-super on P2's turn
    advance(300);
    assert.equal(battle.superFreeze, false);
    assert.equal(byId.get('super-dock-p2').classList.contains('hidden'), false);
    assert.equal(triggerSuperMove(2, 'attack'), true);

    // Part B: Non-shortening beginSuperFreeze — calling 280ms clutch freeze while 1520ms superFreeze is active
    const origFreezeAt = battle.superFreezeAt;
    advance(40);
    p1.hp = 50;
    p1.shield = true;
    applyDamage(p1, 100, false, 1); // triggers 280ms shield clutch freeze
    assert.equal(battle.superFreezeAt, origFreezeAt, 'original superFreezeAt must be preserved');

    // After 400ms (> 280ms clutch), the 1520ms Super Cut-In must STILL be frozen!
    advance(400);
    assert.equal(battle.superFreeze, true, '280ms clutch freeze must not cut short active 1520ms super freeze');

    // Pause and resume during freeze preserves remaining duration properly
    togglePause(true);
    advance(500);
    assert.equal(battle.superFreeze, true);
    togglePause(false);

    // Advance past remaining ~1080ms -> cleanly unfreezes
    advance(1200);
    assert.equal(battle.superFreeze, false);
  });
});

test('turn mode #7: fast opponent reply immediately clears pending memory card & answered question', () => {
  withTurnHarness({}, ({ battle, p1, p2, byId, advance, answerWrong, answerCorrect }) => {
    // P1 answers wrong -> memory card opens, nextq-1 scheduled for 1000ms, turn switches to P2
    answerWrong(1);
    assert.equal(battle.turnSide, 2);
    assert.equal(p1.currentQ.answered, true);
    assert.equal(byId.get('memory-card-p1').classList.contains('hidden'), false);
    const oldWord = p1.currentQ.word.en;

    // P2 answers fast at 150ms (well before 1000ms) -> impact lands at ~215ms -> turn returns to P1
    advance(150);
    answerCorrect(2);
    advance(100);

    assert.equal(battle.turnSide, 1);
    assert.equal(p1.currentQ.answered, undefined, 'P1 must immediately receive a fresh unanswered question');
    assert.notEqual(p1.currentQ.word.en, oldWord);
    assert.equal(byId.get('memory-card-p1').classList.contains('hidden'), true);
    assert.equal(p1.lockUntil, 0);

    // P1 can answer immediately with zero stuck delay
    const prevCorrect = p1.correct;
    answerCorrect(1);
    assert.equal(p1.correct, prevCorrect + 1);
  });
});

test('turn mode #8: qStartTime resets on turn activation (speedCrit works) & off-turn renderQuestion suppresses TTS', () => {
  withTurnHarness({ qType: 'listen', autoTts: true }, ({ battle, p1, p2, spoken, advance, answerCorrect }) => {
    // Clear any setup speech
    spoken.length = 0;

    // P1 answers right -> turn switches to P2 after impact (~65ms); P1's nextq-1 fires at 220ms during P2's turn
    answerCorrect(1);
    advance(100);
    assert.equal(battle.turnSide, 2);

    // Wait past P1's nextq-1 (220ms) and P2's turn-speak (180ms after handoff) + async audio timer
    advance(300);
    const p1UpcomingWord = p1.currentQ.word.en;
    const p2ActiveWord = p2.currentQ.word.en;
    assert.ok(spoken.some(s => s.text === p2ActiveWord), 'active player P2 listening prompt must be spoken');
    if (p1UpcomingWord !== p2ActiveWord) {
      assert.equal(spoken.some(s => s.text === p1UpcomingWord), false, 'off-turn P1 nextQuestion must NOT speak during P2 turn');
    }

    // P2 thinks for 4 seconds (> 1.8s speedCrit window) before answering
    advance(4000);
    answerCorrect(2);
    advance(100);
    assert.equal(battle.turnSide, 1);

    // P1 answers 500ms after P1's turn became active -> MUST qualify for ⚡ 閃電暴擊 (speedCrit)!
    const speedCritsBefore = p1.speedCrits;
    advance(500);
    answerCorrect(1);
    assert.equal(p1.speedCrits, speedCritsBefore + 1, 'qStartTime reset on turn activation must preserve speedCrit');
    assert.ok(p1.fastestMs <= 600, `fastestMs should reflect turn response (~500ms), got ${p1.fastestMs}`);
  });
});

test('turn mode #9: fast-reply rotation coinciding with shield-clutch superFreeze still defers & speaks listening prompt after unfreeze', () => {
  withTurnHarness({ qType: 'listen', autoTts: true }, ({ battle, p1, spoken, advance, answerWrong, answerCorrect }) => {
    p1.hp = 50;
    p1.shield = true;
    updateAllHud();

    // P1 answers wrong -> memory card opens, p1.currentQ.answered = true, nextq-1 pending at 1000ms, turn switches to P2
    answerWrong(1);
    assert.equal(battle.turnSide, 2);
    assert.equal(p1.currentQ.answered, true);
    const oldWord = p1.currentQ.word.en;

    // Wait 250ms (past P2's 180ms turn-speak, well before P1's 1000ms nextq-1), then clear speech log
    advance(250);
    spoken.length = 0;
    assert.equal(p1.currentQ.answered, true);

    // P2 replies lethally while P1's answered question is still pending -> impact triggers P1's 280ms 1-HP shield clutch
    // AND advanceTurnAndSync rotates P1 immediately (rotatedNow = true) while battle.superFreeze === true
    answerCorrect(2);
    advance(100);

    assert.equal(battle.turnSide, 1);
    assert.equal(p1.hp, 1);
    assert.equal(p1.shieldClutched, true);
    assert.equal(battle.superFreeze, true);
    assert.equal(p1.currentQ.answered, undefined, 'P1 must immediately receive a fresh unanswered question');
    assert.notEqual(p1.currentQ.word.en, oldWord);
    assert.equal(battle._pendingTurnSpeakSide, 1, 'must defer listening prompt even when rotatedNow === true during superFreeze');
    assert.equal(spoken.length, 0, 'listening prompt must not speak while superFreeze is active');

    const rotatedWord = p1.currentQ.word.en;

    // Advance past 280ms shield-clutch freeze -> endSuperFreeze() speaks the deferred listening prompt
    advance(320);
    assert.equal(battle.superFreeze, false);
    assert.equal(battle._pendingTurnSpeakSide, 0);
    assert.deepEqual(
      spoken.map(s => s.text),
      [rotatedWord],
      'newly active P1 must hear the rotated listening prompt right after endSuperFreeze()'
    );
  });
});

test('canSideUseSuper: preserves AI super eligibility with allowAi while blocking human P2 super in AI/solo modes', () => {
  withTurnHarness({ playMode: 'ai' }, ({ battle, p2 }) => {
    p2.energy = 3;
    assert.equal(canSideUseSuper(battle, ctx.state.policy, 2), false);
    assert.equal(canSideUseSuper(battle, ctx.state.policy, 2, { allowAi: true }), true);
    assert.equal(triggerSuperMove(2, 'attack'), false);
    assert.equal(triggerSuperMove(2, 'attack', { fromAi: true }), true);
  });
});

test('speakQuestionPrompt: en2zh auto-speaks non-picture English prompts when autoTts is on; zh2en/cloze stay silent', () => {
  withTurnHarness({ qType: 'en2zh', autoTts: true }, ({ p1, spoken, advance }) => {
    spoken.length = 0;
    nextQuestion(1);
    advance(20);
    assert.equal(p1.currentQ.dir, 'en2zh');
    assert.equal(p1.currentQ.isPicture, false);
    assert.deepEqual(spoken.map(s => s.text), [p1.currentQ.word.en], 'en2zh text wordbank must auto-speak when autoTts is enabled');
  });

  withTurnHarness({ qType: 'en2zh', autoTts: false }, ({ spoken, advance }) => {
    spoken.length = 0;
    nextQuestion(1);
    advance(20);
    assert.equal(spoken.length, 0, 'en2zh must respect autoTts: false');
  });

  withTurnHarness({ qType: 'zh2en', autoTts: true }, ({ spoken, advance }) => {
    spoken.length = 0;
    nextQuestion(1);
    advance(20);
    assert.equal(spoken.length, 0, 'zh2en must not spoil answer via auto-TTS on prompt display');
  });

  withTurnHarness({ qType: 'cloze', autoTts: true }, ({ spoken, advance }) => {
    spoken.length = 0;
    nextQuestion(1);
    advance(20);
    assert.equal(spoken.length, 0, 'cloze must not spoil missing letters via auto-TTS on prompt display');
  });

  withTurnHarness({ qType: 'listen2en', autoTts: false }, ({ p1, spoken, advance }) => {
    spoken.length = 0;
    nextQuestion(1);
    advance(20);
    assert.deepEqual(spoken.map(s => s.text), [p1.currentQ.word.en], 'listen2en must always auto-speak even when autoTts is off');
  });
});

test('nextQuestion: wb.clockModes k5 generates 5-minute clock questions and preserves k5 on review', () => {
  withTurnHarness({}, ({ battle, p1, advance }) => {
    const clockWb = {
      count: 1,
      name: '🕒 進階時鐘',
      words: [],
      mathModes: [],
      clockModes: ['k5'],
      isClockOnly: true,
      isDynamicOnly: true
    };
    battle.wb = clockWb;
    battle.wbs[1] = clockWb;
    nextQuestion(1);
    advance(20);
    assert.equal(p1.currentQ.isClock, true);
    assert.equal(p1.currentQ.clockMode, 'k5');
    assert.equal(p1.currentQ.word.clockMode, 'k5');
    assert.equal(p1.currentQ.word.minute % 5, 0);
    assert.ok(p1.currentQ.choices.every(c => c.minute % 5 === 0));

    // Simulate review queue item for a k5 clock question (e.g. 5:35)
    p1.qCount = 5;
    p1.reviewQueue = [{
      readyAtQ: 5,
      word: { isClock: true, hour: 5, minute: 35, clockDir: 'clock2time', clockMode: 'k5' }
    }];
    nextQuestion(1);
    advance(20);
    assert.equal(p1.currentQ.isReview, true);
    assert.equal(p1.currentQ.clockMode, 'k5');
    assert.equal(p1.currentQ.word.timeStr, '5:35');
    assert.ok(p1.currentQ.choices.every(c => c.minute % 5 === 0));
  });
});
