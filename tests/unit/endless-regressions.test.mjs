// Behavioral regression unit tests locking every bug class discovered & fixed
// during Endless Tower development, clean-subagent playtesting, and Presubmit QA:
// 1. SFX.* call-site existence invariant across all js/*.js modules
// 2. Cross-stage super-move energy reset, dock gating & stale cutinRafId cancellation
// 3. continueFromSoloMemoryCard() guard while #memory-card-p1 is still hidden
// 4. 1-HP shield clutch vs beginSuperFreeze (non-shortening, in-flight pierce, no double-count invuln)
// 5. Boss blessing pool filtering (full_heal / hint_cap) & pause-state click/focus lock
// 6. Chained Endless Wrong Drill (playMode preservation, drillRemaining count, soloRecord isolation)
// 7. 0-answer early cash-out & K.O./cleanup overlay + transient class teardown
// 8. User-facing Hero/Stage Taiwan copy invariant (no Mainland "全息")
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ctx,
  DEFAULT_POLICY,
  SOLO_STAGES,
  BOSS_ROTATION_POOL,
  generateEndlessFloor,
  calcSuperNullRecoilDmg,
  calcReverseHealPurifyDmg,
  calcEndlessOverloadReq,
  getEndlessSuperTier,
  getEndlessSuperTierMeta,
  ENDLESS_MILESTONE_BLESSINGS,
  getHeroEvolvedSuperName,
  getEffectiveEndlessAuraTier,
  getBossRotationInterval,
  initBossPhaseState,
  getEffectiveBossArchetype,
  stepBossMechanicRotation,
  rollPrdEvade,
  rollEnemySuperReflect,
  ENDLESS_SPECIALTIES,
  ENDLESS_TAP_RUSH_DURATION_MS,
  ENDLESS_TAP_RUSH_FIXED_DMG,
  calcTapRushOpeningDmg,
  calcTapRushTapDmg,
  calcBloodPactX,
  calcBloodPactCost,
  calcBloodPactRecoil,
  calcHealMirrorShieldGain,
  absorbMirrorBarrierDmg,
  ENDLESS_CLONE_CHANCE,
  MAX_CLONE_SLOTS,
  CLONE_GHOST_IDS,
  CLONE_GHOST_SVG_IDS,
  rollEndlessCloneFloor,
  initCloneState,
  toggleCloneTarget,
  multiplyCloneOnDecoyHit,
  reshuffleCloneSlots,
  getHeroStats,
  allocateMatchId
} from '../../js/state.js';
import { HEROES, getHero } from '../../js/heroes.js';
import { STAGE_THEMES, getStageTheme } from '../../js/stages.js';
import { SFX, cancelSpeech } from '../../js/audio.js';
import { MAX_VFX_EFFECTS, vfxEffects, vfxFloats, spawnAttackVfx, spawnClonePopVfx, getCloneSlotAnchor, updateCloneSlotAnchors } from '../../js/vfx.js';
import { DEFAULT_WORDBANKS } from '../../js/wordbanks.js';
import {
  startBattle,
  battleTick,
  createPlayerState,
  clearAllBattleTimers,
  resetAttackAnims,
  flushPendingSaveState,
  cleanupBattleResources,
  advanceSoloStage,
  continueFromSoloMemoryCard,
  canSideUseSuper,
  triggerAttackAnimation,
  triggerSuperMove,
  handleTapRushHit,
  endTapRush,
  beginSuperFreeze,
  applyDamage,
  handleAnswer,
  calcBossSuperRecoil,
  applyBossSuperRecoil,
  applySuperNullRecoil,
  calcBossMirrorReflectDmg,
  applyBossMirrorReflect,
  syncSoloQuizHeader,
  speakQuestionPrompt,
  useSoloHint,
  clearMistVeil,
  syncCloneDom,
  switchCloneTarget,
  renderQuestion,
  updateAllHud,
  finishBattle,
  finishEndlessEarly,
  startSoloWrongDrill,
  togglePause
} from '../../js/battle.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const JS_DIR = path.join(ROOT, 'js');

const TEST_WORDS = [
  { en: 'apple', zh: '蘋果', star: false },
  { en: 'banana', zh: '香蕉', star: false },
  { en: 'cat', zh: '貓', star: false },
  { en: 'dog', zh: '狗', star: false },
  { en: 'egg', zh: '蛋', star: false },
  { en: 'fish', zh: '魚', star: false }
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

function createMockElement(tag = 'div', id = '') {
  const classes = new Set();
  const attrs = new Map();
  const el = {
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
    onclick: null,
    blurred: false,
    blur() { this.blurred = true; },
    getBoundingClientRect() { return { width: 900, height: 320 }; },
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
      contains(name) { return classes.has(name); },
      [Symbol.iterator]() { return classes.values(); }
    },
    get className() { return [...classes].join(' '); },
    set className(val) {
      classes.clear();
      String(val || '').split(/\s+/).filter(Boolean).forEach(c => classes.add(c));
    },
    get innerHTML() { return this._innerHTML; },
    set innerHTML(val) {
      this._innerHTML = String(val ?? '');
      this.textContent = this._innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
      this.children.forEach(c => { c.parentElement = null; });
      this.children = [];
      // Parse rendered <button ...> nodes (e.g. .blessing-choice-btn) so real onclick handlers bind & fire
      const btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/g;
      for (const m of this._innerHTML.matchAll(btnRe)) {
        const rawAttrs = m[1];
        const btn = createMockElement('button');
        const clsMatch = rawAttrs.match(/class="([^"]+)"/);
        if (clsMatch) btn.className = clsMatch[1];
        const idMatch = rawAttrs.match(/id="([^"]+)"/);
        if (idMatch) btn.id = idMatch[1];
        for (const dm of rawAttrs.matchAll(/data-([a-z0-9-]+)="([^"]*)"/g)) {
          const camel = dm[1].replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
          btn.dataset[camel] = dm[2];
        }
        btn.textContent = m[2].replace(/<[^>]+>/g, '').trim();
        this.appendChild(btn);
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
  return el;
}

function withBattleHarness(opts, fn) {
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

  let fakeNow = 20000;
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

  globalThis.SpeechSynthesisUtterance = class SpeechSynthesisUtterance {
    constructor(text) { this.text = text; this.lang = ''; this.rate = 1; }
  };
  globalThis.window = {
    speechSynthesis: { speaking: false, pending: false, speak() {}, cancel() {} },
    focus() {}
  };

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };

  const byId = new Map();
  const reg = (id, tag = 'div', initialClasses = []) => {
    const el = createMockElement(tag, id);
    if (initialClasses.length) el.classList.add(...initialClasses);
    byId.set(id, el);
    return el;
  };

  for (const v of ['home', 'setup', 'teacher', 'battle']) {
    reg(`view-${v}`, 'section', v === 'battle' ? [] : ['hidden']);
  }
  reg('arena-stage');
  reg('arena-scene');
  reg('quiz-deck');
  reg('quiz-freeze-pill', 'div', ['hidden']);
  reg('cutin-banner');
  reg('cutin-portrait');
  reg('cutin-en', 'span');
  reg('cutin-title', 'span');
  reg('cutin-sub', 'span');
  reg('cutin-sfx', 'span', ['hidden']);
  reg('hud-mode-badge');
  reg('battle-footer-hint');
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
  reg('btn-endless-finish', 'button', ['hidden']);
  reg('endless-blessing-overlay', 'div', ['hidden']);
  reg('endless-blessing-title');
  reg('endless-blessing-choices');
  reg('tap-rush-overlay', 'div', ['hidden']);
  reg('enemy-atb-wrap', 'div', ['hidden']);
  reg('enemy-atb-fill', 'div');
  reg('tap-rush-fixed');
  reg('tap-rush-hits');
  reg('tap-rush-dmg');
  reg('tap-rush-bar-fill');
  reg('boss-charge-p1', 'span', ['hidden']);
  reg('btn-clone-toggle', 'button', ['hidden']);
  reg('btn-solo-hint', 'button', ['hidden']);
  reg('fighters-layer');
  for (let i = 0; i < CLONE_GHOST_IDS.length; i++) {
    reg(CLONE_GHOST_IDS[i], 'div', ['hidden']);
    reg(CLONE_GHOST_SVG_IDS[i]);
  }
  reg('countdown-overlay', 'div', ['hidden']);

  for (const s of [1, 2]) {
    reg(`quiz-side-p${s}`);
    reg(`super-dock-p${s}`, 'div', ['hidden']);
    reg(`btn-super-atk-p${s}`, 'button');
    reg(`btn-super-heal-p${s}`, 'button');
    reg(`hp-fill-p${s}`);
    reg(`hp-trail-p${s}`);
    reg(`hp-text-p${s}`);
    reg(`hud-p${s}-name`);
    reg(`hud-p${s}-combo`);
    reg(`shield-p${s}`);
    reg(`energy-p${s}`);
    reg(`fighter-p${s}`);
    reg(`fighter-svg-p${s}`);
    reg(`stage-plate-p${s}`, 'div', ['hidden']);
    reg(`combo-callout-p${s}`);
    reg(`timer-bar-p${s}`);
    reg(`timer-text-p${s}`);
    reg(`prompt-p${s}`);
    reg(`qtype-p${s}`);
    reg(`qlabel-p${s}`);
    reg(`speak-p${s}`, 'button');
    reg(`options-p${s}`);
    reg(`memory-card-p${s}`, 'div', ['hidden']);
  }

  const bodyEl = createMockElement('body');
  const doc = {
    body: bodyEl,
    activeElement: null,
    getElementById: (id) => byId.get(id) || null,
    createElement: (tag) => createMockElement(tag),
    querySelectorAll: () => [],
    querySelector: () => null
  };
  globalThis.document = doc;

  const playMode = opts.playMode || 'endless';
  const defaultWbId = DEFAULT_WORDBANKS[0]?.id || 'starter_a';
  ctx.state = {
    policy: {
      ...DEFAULT_POLICY,
      playMode,
      artStyle: opts.artStyle || 'style1',
      autoTts: false,
      bgmOn: false,
      sfxOn: false,
      shieldEnabled: true,
      rosterEnabled: false,
      soloTimeLimit: 0,
      ...(opts.policy || {})
    },
    p1Hero: 'blaze',
    p2Hero: 'frost',
    p1Gender: 'm',
    p2Gender: 'f',
    p1Name: '',
    p2Name: '',
    selectedWbIds: [defaultWbId],
    selectedWbIdsP2: [defaultWbId],
    wordbanks: DEFAULT_WORDBANKS,
    customWordbanks: [],
    roster: [],
    studentStats: {},
    weakWords: {},
    soloRecord: { clears: 0, bestStage: 0, wordsReviewed: 0 },
    endlessRecord: { bestFloor: 0, totalFloors: 0, bestRunWords: 0 }
  };

  const h1 = getHero('blaze', ctx.state.policy.artStyle);
  const h2 = getHero('frost', ctx.state.policy.artStyle);
  const s1 = getHeroStats(h1.id, '');
  const s2 = getHeroStats(h2.id, '');
  const p1 = createPlayerState(1, h1.short, h1, s1, 2000, 0, 1, 'm', 0, '');
  const p2 = createPlayerState(2, h2.short, h2, s2, opts.p2Hp ?? 1000, 0, 1, 'f', 0, '');
  p2.shield = !!opts.p2Shield;

  let solo = null;
  if (playMode === 'endless' && !opts.isDrill) {
    const floorNum = opts.floor || 1;
    const floorCfg = generateEndlessFloor(floorNum, {
      p1HeroId: 'blaze',
      hpScale: 1,
      specialtyId: opts.specialtyId || null,
      specialtyRoll: opts.specialtyId ? 0 : 1,
      forceClone: !!opts.forceClone,
      cloneRoll: opts.forceClone ? 0 : (opts.cloneRoll ?? 1)
    });
    p2.maxHp = opts.p2Hp ?? floorCfg.hp;
    p2.hp = p2.maxHp;
    p2.shield = opts.p2Shield !== undefined ? !!opts.p2Shield : !!floorCfg.hasShield;
    const specId = floorCfg.specialtyId || null;
    const bpX = specId === 'blood_pact' ? calcBloodPactX(p2.maxHp, s2.def, s1.atk, 1, 0) : 0;
    const bpCost = specId === 'blood_pact' ? calcBloodPactCost(p1.hp, bpX) : 0;
    solo = {
      isEndless: true,
      floor: floorNum,
      clearedFloors: Math.max(0, floorNum - 1),
      stageIdx: floorNum - 1,
      totalStages: Infinity,
      isDrill: false,
      drillTotal: 0,
      drillRemaining: [],
      lineup: [floorCfg],
      currentFloorCfg: floorCfg,
      recentHeroIds: [floorCfg.heroId],
      recentMutations: floorCfg.mutationId && floorCfg.mutationId !== 'void' ? [floorCfg.mutationId] : [],
      recentSpecialties: specId ? [specId] : [],
      blessings: { atkBonus: 0, ultBonus: 0, maxHints: opts.maxHints ?? 2 },
      awaitingBlessing: false,
      phantomShield: !!floorCfg.phantomShield,
      mirrorShieldHp: 0,
      mirrorBarrierHp: 0,
      mirrorJustBroke: false,
      superOverload: 0,
      superTier: getEndlessSuperTier(floorNum),
      bossPhase: initBossPhaseState(floorCfg, ctx.state.policy.superReq),
      specialtyId: specId,
      bloodPactX: bpX,
      bloodPactCost: bpCost,
      bloodPactEntryHp: specId === 'blood_pact' ? p1.hp : 0,
      armorPlates: specId === 'combo_armor' ? 3 : 0,
      undyingCoreIntact: specId === 'undying_core',
      siphonCharge: 0,
      fullEnergyStall: 0,
      mistVeiled: false,
      clone: initCloneState(!!floorCfg.hasClone, opts.cloneRng || (() => 0.8)),
      evadeAttempts: 0,
      evadeStreak: 0,
      voltHits: 0,
      hintsLeft: opts.maxHints ?? 2,
      bossHits: 0,
      bossCharged: false,
      awaitingContinue: false,
      stageAdvancing: false,
      seenWords: new Set()
    };
  } else if (opts.isDrill) {
    const drillWords = (opts.drillWords || TEST_WORDS.slice(0, 4)).map(w => ({ ...w }));
    solo = {
      isEndless: false,
      stageIdx: 0,
      totalStages: 1,
      isDrill: true,
      drillTotal: drillWords.length,
      drillRemaining: drillWords,
      lineup: [{ stage: 1, theme: 'ai-normal', hp: 800, counterDmg: 140, label: '錯題特訓', title: '錯題特訓', boss: false, heroId: 'frost', gender: 'f' }],
      awaitingBlessing: false,
      hintsLeft: 2,
      bossHits: 0,
      bossCharged: false,
      awaitingContinue: false,
      stageAdvancing: false,
      seenWords: new Set()
    };
  } else if (playMode === 'solo') {
    const lineup = SOLO_STAGES.map((st, idx) => ({
      ...st,
      heroId: ['frost', 'volt', 'titan'][idx % 3],
      gender: 'f'
    }));
    solo = {
      isEndless: false,
      stageIdx: 0,
      totalStages: lineup.length,
      isDrill: false,
      drillTotal: 0,
      drillRemaining: [],
      lineup,
      awaitingBlessing: false,
      hintsLeft: 2,
      bossHits: 0,
      bossCharged: false,
      awaitingContinue: false,
      stageAdvancing: false,
      seenWords: new Set()
    };
  }

  ctx.battle = {
    matchId: allocateMatchId(),
    wb: TEST_WB,
    wbs: { 1: TEST_WB, 2: TEST_WB },
    solo,
    stageTheme: 'ai-normal',
    artStyle: ctx.state.policy.artStyle,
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
    baseTimeLimit: 0,
    modeBadgeBase: '第 1 層 · 英→中',
    lastTick: fakeNow,
    rafId: null,
    cutinRafId: null,
    aiTimer: null,
    timers: new Set(),
    players: { 1: p1, 2: p2 }
  };

  try {
    return fn({
      battle: ctx.battle,
      p1,
      p2,
      doc,
      el: (id) => byId.get(id),
      advance,
      flushRafs,
      now: () => fakeNow,
      pendingRafCount: () => rafs.size
    });
  } finally {
    if (ctx.battle) clearAllBattleTimers(ctx.battle);
    flushPendingSaveState();
    cancelSpeech();
    ctx.battle = prevBattle;
    ctx.state = prevState;
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.performance = prevPerf;
    globalThis.setTimeout = prevSetTimeout;
    globalThis.clearTimeout = prevClearTimeout;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCancelRaf;
    globalThis.localStorage = prevStorage;
    globalThis.SpeechSynthesisUtterance = prevUtterance;
  }
}

/* ================= 1. SFX.* CALL-SITE INVARIANT ================= */
test('SFX call-site invariant: every SFX.<method>(...) referenced in js/*.js exists on SFX', () => {
  const validMethods = new Set(
    Object.keys(SFX).filter(k => typeof SFX[k] === 'function')
  );
  const jsFiles = fs.readdirSync(JS_DIR).filter(f => f.endsWith('.js'));
  const missing = [];

  for (const file of jsFiles) {
    const src = fs.readFileSync(path.join(JS_DIR, file), 'utf8');
    const clean = src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    for (const m of clean.matchAll(/\bSFX\.([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g)) {
      if (!validMethods.has(m[1])) {
        missing.push(`${file}: SFX.${m[1]}()`);
      }
    }
  }

  assert.deepEqual(
    missing,
    [],
    `Found calls to undefined SFX methods: ${missing.join(', ')}`
  );
});

/* ================= 2. CROSS-STAGE SUPER RESET & DOCK GATING ================= */
for (const mode of ['solo', 'endless']) {
  test(`super carryover (${mode}): advanceSoloStage resets P1 energy, gates dock & cancels stale cutinRafId`, () => {
    withBattleHarness({ playMode: mode, floor: 1 }, ({ battle, p1, el, advance, flushRafs }) => {
      // Build full P1 energy and verify dock becomes ready
      p1.energy = 3;
      updateAllHud();
      assert.equal(el('super-dock-p1').classList.contains('hidden'), false);
      assert.equal(canSideUseSuper(battle, ctx.state.policy, 1), true);

      // P2 must never show super-ready aura in solo/endless
      battle.players[2].energy = 3;
      updateAllHud();
      assert.equal(el('fighter-p2').classList.contains('super-ready'), false);

      // Simulate an in-flight Super rAF queued right as P2 drops to 0 HP
      assert.equal(triggerSuperMove(1, 'attack'), true);
      assert.ok(battle.cutinRafId, 'triggerSuperMove should schedule cutinRafId');

      // Refill energy as if a lingering hit granted energy before stage advance
      p1.energy = 3;
      advanceSoloStage();

      // Immediately during stageAdvancing: energy=0, dock hidden, cutinRafId cancelled, super blocked
      assert.equal(p1.energy, 0);
      assert.equal(p1._wasSuperReady, false);
      assert.equal(battle.cutinRafId, null);
      assert.equal(el('super-dock-p1').classList.contains('hidden'), true);
      assert.equal(canSideUseSuper(battle, ctx.state.policy, 1), false);

      // Flushing any remaining rAFs must NOT re-add .show on #cutin-banner
      flushRafs();
      assert.equal(el('cutin-banner').classList.contains('show'), false);

      // Advance past stage transition timer (1450ms) into Stage 2 / Floor 2
      advance(1600);
      assert.equal(battle.solo.stageAdvancing, false);
      assert.equal(p1.energy, 0, 'P1 energy must stay 0 upon entering next stage/floor');
      assert.equal(el('super-dock-p1').classList.contains('hidden'), true);
      assert.equal(canSideUseSuper(battle, ctx.state.policy, 1), false);
    });
  });
}

test('super dock gating: awaitingContinue hides #super-dock-p1 while preserving P1 energy', () => {
  withBattleHarness({ playMode: 'endless', floor: 1 }, ({ battle, p1, el }) => {
    p1.energy = 3;
    updateAllHud();
    assert.equal(el('super-dock-p1').classList.contains('hidden'), false);

    // Entering memory card review hides dock and blocks Super, without wiping energy
    battle.solo.awaitingContinue = true;
    updateAllHud();
    assert.equal(el('super-dock-p1').classList.contains('hidden'), true);
    assert.equal(el('fighter-p1').classList.contains('super-ready'), false);
    assert.equal(canSideUseSuper(battle, ctx.state.policy, 1), false);
    assert.equal(p1.energy, 3, 'Energy must stay intact during memory card pause');

    // Leaving memory card restores dock immediately
    el('memory-card-p1').classList.remove('hidden');
    assert.equal(continueFromSoloMemoryCard(), true);
    assert.equal(el('super-dock-p1').classList.contains('hidden'), false);
    assert.equal(canSideUseSuper(battle, ctx.state.policy, 1), true);
  });
});

/* ================= 3. MEMORY CARD CONTINUE GUARD ================= */
test('continueFromSoloMemoryCard() refuses to skip while #memory-card-p1 is still hidden (counterattack impactDelay)', () => {
  withBattleHarness({ playMode: 'endless', floor: 1 }, ({ battle, el }) => {
    battle.solo.awaitingContinue = true;
    el('memory-card-p1').classList.add('hidden');

    // Pressing Space/Enter during counterattack impactDelay must be ignored
    assert.equal(continueFromSoloMemoryCard(), false);
    assert.equal(battle.solo.awaitingContinue, true);

    // Once the memory card is rendered and unhidden, continuing works cleanly
    el('memory-card-p1').classList.remove('hidden');
    assert.equal(continueFromSoloMemoryCard(), true);
    assert.equal(battle.solo.awaitingContinue, false);
    assert.equal(el('memory-card-p1').classList.contains('hidden'), true);
  });
});

/* ================= 4. 1-HP SHIELD CLUTCH VS SUPER FREEZE & INVULN ================= */
test('1-HP shield clutch during active 1520ms Super freeze never shortens freeze and lets in-flight Super pierce', () => {
  withBattleHarness({ playMode: 'endless', floor: 10, p2Hp: 120, p2Shield: true }, ({ battle, p2, el, now }) => {
    const startNow = now();
    beginSuperFreeze(battle, 1520, '⚡ 炎龍衝鋒演出中！');
    const origUntil = battle.superFreezeUntil;
    assert.equal(origUntil, startNow + 1520);

    // Earlier normal attack residual hits P2 and triggers 1-HP shield clutch while Super is frozen
    applyDamage(p2, 200, false, 1);
    assert.equal(p2.hp, 1);
    assert.equal(p2.shield, false);
    assert.equal(p2._invulnDuringSuperCast, true);
    assert.equal(battle.superFreezeUntil, origUntil, '280ms clutch must NOT shorten active 1520ms Super freeze');
    assert.equal(el('quiz-freeze-pill').textContent.trim(), '炎龍衝鋒演出中！', 'Shorter clutch must NOT overwrite Super freeze pill');
    assert.match(el('quiz-freeze-pill').innerHTML, /data-ico="bolt"/, 'Super freeze pill must render custom bolt SVG icon');

    // Another normal hit during invuln is still blocked
    applyDamage(p2, 200, false, 1);
    assert.equal(p2.hp, 1, 'Normal attack must stay blocked by invuln');

    // In-flight Super pierces _invulnDuringSuperCast and KOs P2 (advancing F10 -> stageAdvancing)
    applyDamage(p2, 350, true, 1);
    assert.equal(p2.hp, 0, 'In-flight Super must pierce clutch triggered during its cast');
    assert.equal(battle.solo.stageAdvancing, true);
  });
});

test('standalone 1-HP shield clutch aligns invulnUntil & .invuln class to 1480ms total (no 280ms double-count)', () => {
  withBattleHarness({ playMode: 'endless', floor: 10, p2Hp: 120, p2Shield: true }, ({ battle, p2, el, advance, now }) => {
    const startNow = now();
    applyDamage(p2, 200, false, 1);

    assert.equal(p2.hp, 1);
    assert.equal(Boolean(p2._invulnDuringSuperCast), false);
    assert.equal(p2.invulnUntil, startNow + 1200, 'Pre-freeze base invulnUntil must be 1200ms');
    assert.equal(el('fighter-p2').classList.contains('invuln'), true);

    // At 280ms endSuperFreeze shifts invulnUntil by 280ms -> total 1480ms (not 1760ms!)
    advance(280);
    assert.equal(battle.superFreeze, false);
    assert.equal(p2.invulnUntil, startNow + 1480);
    assert.equal(el('fighter-p2').classList.contains('invuln'), true);

    // At 1479ms (1ms before expiry) visual .invuln is still active and normal hit is blocked
    advance(1199);
    assert.equal(el('fighter-p2').classList.contains('invuln'), true);
    applyDamage(p2, 50, false, 1);
    assert.equal(p2.hp, 1);

    // At 1480ms+ both logical invuln and visual .invuln expire together
    advance(2);
    assert.equal(el('fighter-p2').classList.contains('invuln'), false);
    applyDamage(p2, 50, false, 1);
    assert.equal(p2.hp, 0, 'Post-invuln damage must land immediately once .invuln disappears');
  });
});

/* ================= 5. BLESSING POOL FILTERING & PAUSE GUARD ================= */
test('F5 Boss blessing excludes full_heal when P1 is >=90% HP after boss clear heal, and excludes hint_cap at maxHints=4', () => {
  // Run multiple trials to defeat shuffle randomness
  for (let trial = 0; trial < 20; trial++) {
    withBattleHarness({ playMode: 'endless', floor: 5, maxHints: 2 }, ({ p1, el, advance }) => {
      p1.hp = Math.round(p1.maxHp * 0.70); // +30% boss clear heal -> 100% (>= 90%)
      advanceSoloStage();
      advance(1200); // opens blessing overlay at 1150ms

      const btns = el('endless-blessing-choices').querySelectorAll('.blessing-choice-btn');
      assert.equal(btns.length, 2);
      const ids = btns.map(b => b.dataset.blessing);
      assert.equal(ids.includes('full_heal'), false, 'full_heal must never appear at >=90% HP');
    });
  }

  let sawFullHeal = false;
  for (let trial = 0; trial < 30; trial++) {
    withBattleHarness({ playMode: 'endless', floor: 5, maxHints: 4 }, ({ p1, el, advance }) => {
      p1.hp = Math.round(p1.maxHp * 0.30); // +30% boss clear heal -> 60% (< 90%)
      advanceSoloStage();
      advance(1200);

      const btns = el('endless-blessing-choices').querySelectorAll('.blessing-choice-btn');
      assert.equal(btns.length, 2);
      const ids = btns.map(b => b.dataset.blessing);
      assert.equal(ids.includes('hint_cap'), false, 'hint_cap must never appear once maxHints === 4');
      if (ids.includes('full_heal')) sawFullHeal = true;
    });
  }
  assert.equal(sawFullHeal, true, 'full_heal should be offered when P1 HP < 90%');
});

test('blessing modal ignores clicks while paused and togglePause(true) blurs focused element', () => {
  withBattleHarness({ playMode: 'endless', floor: 5 }, ({ battle, p1, doc, el, advance }) => {
    p1.hp = Math.round(p1.maxHp * 0.50);
    advanceSoloStage();
    advance(1200);

    const ov = el('endless-blessing-overlay');
    const btns = el('endless-blessing-choices').querySelectorAll('.blessing-choice-btn');
    assert.equal(ov.classList.contains('hidden'), false);
    assert.equal(battle.solo.awaitingBlessing, true);
    assert.equal(btns.length, 2);

    // Simulate keyboard focus on first blessing button, then pause
    doc.activeElement = btns[0];
    togglePause(true);
    assert.equal(btns[0].blurred, true, 'togglePause(true) must blur focused blessing button');
    assert.equal(battle.paused, true);

    // Firing onclick while paused must be completely ignored
    btns[0].onclick();
    assert.equal(battle.solo.awaitingBlessing, true);
    assert.equal(ov.classList.contains('hidden'), false);

    // Unpause -> click resolves cleanly
    togglePause(false);
    btns[0].onclick();
    assert.equal(battle.solo.awaitingBlessing, false);
    assert.equal(ov.classList.contains('hidden'), true);
  });
});

test('blessing selection emits concise, zero-wordiness toast copy on initial and stacked picks', () => {
  const seen = new Map();
  // Run deterministic-enough trials across initial & stacked states to cover all 4 blessings
  const runPick = ({ preAtk = 0, preUlt = 0, maxHints = 2, hpRatio = 0.30, targetId }) => {
    for (let trial = 0; trial < 40; trial++) {
      let toastMsg = null;
      withBattleHarness({ playMode: 'endless', floor: 5, maxHints }, ({ battle, p1, el, advance }) => {
        p1.hp = Math.round(p1.maxHp * hpRatio);
        battle.solo.blessings.atkBonus = preAtk;
        battle.solo.blessings.ultBonus = preUlt;
        advanceSoloStage();
        advance(1200);
        const btn = el('endless-blessing-choices')
          .querySelectorAll('.blessing-choice-btn')
          .find(b => b.dataset.blessing === targetId);
        if (!btn) return;
        btn.onclick();
        toastMsg = el('toast').textContent;
      });
      if (toastMsg !== null) return toastMsg;
    }
    assert.fail(`failed to observe blessing "${targetId}" within 40 trials`);
  };

  seen.set('full_heal', runPick({ targetId: 'full_heal', hpRatio: 0.30 }));
  seen.set('hint_cap',  runPick({ targetId: 'hint_cap', maxHints: 2 }));
  seen.set('atk_1st',   runPick({ targetId: 'atk_up', preAtk: 0 }));
  seen.set('atk_2nd',   runPick({ targetId: 'atk_up', preAtk: 0.15 }));
  seen.set('ult_1st',   runPick({ targetId: 'ult_up', preUlt: 0 }));
  seen.set('ult_2nd',   runPick({ targetId: 'ult_up', preUlt: 0.25 }));

  assert.equal(seen.get('full_heal').trim(), '血量全滿！');
  assert.equal(seen.get('hint_cap').trim(),  '每層提示 ×3！');
  assert.equal(seen.get('atk_1st').trim(),   '整場一般攻擊 +15%！');
  assert.equal(seen.get('atk_2nd').trim(),   '整場一般攻擊累計 +30%！');
  assert.equal(seen.get('ult_1st').trim(),   '整場必殺技 +25%！');
  assert.equal(seen.get('ult_2nd').trim(),   '整場必殺技累計 +50%！');
  for (const [key, msg] of seen) {
    assert.equal(/本輪|立即回復|上限|傷害|可疊加/.test(msg), false, `${key} toast regressed to wordy copy: ${msg}`);
  }
});

/* ================= 6. CHAINED ENDLESS WRONG DRILL ================= */
test('losing an Endless Wrong Drill preserves playMode="endless", full drillRemaining count, and does not pollute soloRecord', () => {
  const drillWords = TEST_WORDS.slice(0, 4);
  withBattleHarness({ playMode: 'endless', isDrill: true, drillWords }, ({ battle, p1, el }) => {
    // Player lost after attempting only 2 of 4 words
    p1.wrongList = [
      { en: 'apple', zh: '蘋果', fixed: false },
      { en: 'banana', zh: '香蕉', fixed: false }
    ];
    battle.solo.seenWords.add('apple');
    battle.solo.seenWords.add('banana');
    const prevSoloWords = ctx.state.soloRecord.wordsReviewed;

    finishBattle(2);

    // Result panel must show ALL 4 unreached drillRemaining words, endless rematch label, and untouched soloRecord
    assert.equal(el('btn-solo-drill-wrong').classList.contains('hidden'), false);
    assert.equal(el('btn-solo-drill-wrong').textContent.trim(), '重練錯題（4 題）');
    assert.match(el('btn-solo-drill-wrong').innerHTML, /data-ico="swords"/);
    assert.equal(el('btn-rematch').textContent.trim(), '再闖一次');
    assert.match(el('btn-rematch').innerHTML, /data-ico="infinity"/);
    assert.equal(ctx.state.soloRecord.wordsReviewed, prevSoloWords, 'Endless drill must not increment soloRecord.wordsReviewed');

    // Chaining startSoloWrongDrill() must keep playMode === 'endless' and carry all 4 remaining words
    startSoloWrongDrill();
    assert.equal(ctx.state.policy.playMode, 'endless');
    assert.equal(ctx.battle.solo.isDrill, true);
    assert.equal(ctx.battle.solo.drillTotal, 4);
    assert.deepEqual(
      ctx.battle.solo.drillRemaining.map(w => w.en),
      drillWords.map(w => w.en)
    );
  });
});

/* ================= 7. 0-ANSWER EARLY CASH-OUT & CLEANUP ================= */
test('finishEndlessEarly() with 0 answers shows "本局尚未作答", hides countdown, and strips transient battle classes', () => {
  withBattleHarness({ playMode: 'endless', floor: 1 }, ({ battle, el }) => {
    // Pollute overlays & transient classes as if cashing out mid-countdown / mid-hit
    el('countdown-overlay').classList.remove('hidden');
    el('countdown-overlay').innerHTML = '<div>READY</div>';
    el('arena-stage').classList.add('hit-stop', 'super-active', 'shonen-awakened');
    el('fighter-p1').classList.add('hurt');
    el('fighter-p2').classList.add('hurt');
    el('endless-blessing-choices').innerHTML = '<button class="blessing-choice-btn" data-blessing="atk_up">ATK</button>';
    battle.cutinRafId = requestAnimationFrame(() => {});

    finishEndlessEarly();

    assert.equal(battle.ended, true);
    assert.equal(el('countdown-overlay').classList.contains('hidden'), true);
    assert.equal(el('countdown-overlay').innerHTML, '');
    assert.equal(el('arena-stage').classList.contains('hit-stop'), false);
    assert.equal(el('arena-stage').classList.contains('super-active'), false);
    assert.equal(el('arena-stage').classList.contains('shonen-awakened'), false);
    assert.equal(el('fighter-p1').classList.contains('hurt'), false);
    assert.equal(el('fighter-p2').classList.contains('hurt'), false);
    assert.equal(el('res-headline').textContent.trim(), '無限闖關結算！抵達第 1 層');
    assert.match(el('res-headline').innerHTML, /data-ico="flag"/);
    assert.match(el('res-grid').innerHTML, /本局尚未作答/);
    assert.doesNotMatch(el('res-grid').innerHTML, /本局全對/);

    // cleanupBattleResources clears stale blessing buttons and cancels pending cutinRafId
    battle.cutinRafId = requestAnimationFrame(() => {});
    cleanupBattleResources();
    assert.equal(battle.cutinRafId, null);
    assert.equal(el('endless-blessing-choices').innerHTML, '');
  });
});

/* ================= 8. USER-FACING TAIWAN COPY INVARIANT ================= */
test('Taiwan copy invariant: Hero and Stage user-facing strings contain zero Mainland phrasing ("全息")', () => {
  const offenders = [];

  for (const style of ['style1', 'style2']) {
    for (const base of HEROES) {
      const h = getHero(base.id, style);
      for (const field of ['name', 'short', 'superName', 'superSub', 'role', 'desc']) {
        if (typeof h[field] === 'string' && h[field].includes('全息')) {
          offenders.push(`hero:${base.id}:${style}.${field}="${h[field]}"`);
        }
      }
    }
    for (const themeKey of Object.keys(STAGE_THEMES)) {
      const st = getStageTheme(themeKey, style);
      for (const field of ['title', 'desc', 'badge']) {
        if (typeof st[field] === 'string' && st[field].includes('全息')) {
          offenders.push(`stage:${themeKey}:${style}.${field}="${st[field]}"`);
        }
      }
    }
  }

  assert.deepEqual(offenders, [], `Found Mainland phrasing "全息" in: ${offenders.join(', ')}`);
});

/* ================= 9. BOSS SUPER RECOIL & HIDDEN DRAGON BOSS ================= */
test('Boss Super Recoil: non-lethal Super against Endless F5 Boss recoils safely with 1-HP floor; lethal Super KO deals 0 recoil', () => {
  // 1) Non-lethal Super against F5 Boss triggers recoil at hitMs + 220ms
  withBattleHarness({ playMode: 'endless', floor: 5, p2Hp: 2000 }, ({ battle, p1, p2, advance }) => {
    const startHp = p1.hp;
    const expectedRecoil = calcBossSuperRecoil(battle.solo.currentFloorCfg);
    assert.ok(expectedRecoil > 0);
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);

    // Hit lands at 1160ms (Shonen), Boss survives, recoil lands 220ms later (1380ms)
    advance(1200);
    assert.ok(p2.hp > 0, 'F5 Boss must survive non-lethal Super');
    assert.equal(p1.hp, startHp, 'Recoil should not land before the 220ms follow-up window');

    advance(250);
    assert.equal(p1.hp, startHp - expectedRecoil, 'Non-lethal Boss Super must recoil expected damage onto P1');
  });

  // 2) Lethal Super KO against F5 Boss triggers ZERO recoil (execution exemption)
  withBattleHarness({ playMode: 'endless', floor: 5, p2Hp: 200 }, ({ battle, p1, p2, advance }) => {
    const startHp = p1.hp;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1500);
    assert.equal(p2.hp, 0, 'Lethal Super must KO Boss');
    assert.equal(battle.solo.stageAdvancing, true);
    assert.equal(p1.hp, startHp, 'Lethal execution Super must trigger ZERO recoil');
  });

  // 3) Non-boss floor Super triggers ZERO recoil
  withBattleHarness({ playMode: 'endless', floor: 3, p2Hp: 1500 }, ({ p1, p2, advance }) => {
    const startHp = p1.hp;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1500);
    assert.ok(p2.hp > 0);
    assert.equal(p1.hp, startHp, 'Non-boss floor must never trigger Boss Super Recoil');
  });

  // 4) Non-lethal 1-HP floor: recoil never kills P1 and never consumes P1 shield
  withBattleHarness({ playMode: 'endless', floor: 15, p2Hp: 3000 }, ({ battle, p1, p2 }) => {
    p1.hp = 80;
    p1.shield = true;
    const dealt = applyBossSuperRecoil(p1, p2, battle.solo.currentFloorCfg);
    assert.equal(dealt, 79);
    assert.equal(p1.hp, 1, 'Boss Super Recoil must leave P1 with at least 1 HP');
    assert.equal(p1.shield, true, 'Non-lethal recoil must not consume 1-HP shield clutch');

    // Already at 1 HP -> 0 damage dealt, still alive
    const dealtAtOne = applyBossSuperRecoil(p1, p2, battle.solo.currentFloorCfg);
    assert.equal(dealtAtOne, 0);
    assert.equal(p1.hp, 1);
  });

  // 5) Shield-clutch invuln active across superFreeze blocks recoil cleanly via freeze offset
  withBattleHarness({ playMode: 'endless', floor: 5, p2Hp: 2000 }, ({ battle, p1, p2, advance, now }) => {
    p1.hp = 500;
    p1.invulnUntil = now() + 1200;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    // Advance past 1200ms raw invuln (1380ms recoil lands while superFreeze is still active)
    advance(1450);
    assert.equal(p1.hp, 500, 'Active superFreeze must extend invuln window so Boss Super Recoil is blocked');
  });
});

test('Hidden Dragon Boss: Solo Stage 3 dragon gets zakk-giant, dragon HUD label, consistent KO banner, and normal stats', () => {
  withBattleHarness({ playMode: 'solo' }, ({ battle, p2, el, advance }) => {
    // Configure Stage 3 in lineup to be the hidden dragon
    battle.solo.stageIdx = 1;
    battle.solo.lineup[2] = {
      ...SOLO_STAGES[2],
      heroId: 'zakk_mecha',
      gender: 'm',
      isHiddenDragon: true
    };
    advanceSoloStage();
    assert.match(el('countdown-overlay').innerHTML, /機甲龍王降臨/);

    advance(1500);
    assert.equal(p2.hero.id, 'zakk_mecha');
    assert.equal(p2.stats.zakkBuff, false, 'Hidden Dragon Boss must NEVER receive +500 player zakkBuff');
    assert.ok(p2.stats.def < 100, 'Hidden Dragon Boss must remain killable with normal defense');
    assert.equal(el('fighter-p2').classList.contains('zakk-giant'), true, 'Hidden Dragon Boss must receive .zakk-giant sizing');
    assert.equal(el('hud-p2-name').textContent.trim(), '魔王 · 機甲龍王');
    assert.match(el('hud-p2-name').innerHTML, /data-ico="dragon"/);

    // Losing to Shonen hidden dragon must NOT collide into "機甲龍王 · 機神" or speak as "機神："
    finishBattle(2);
    assert.doesNotMatch(el('ko-banner-sub').textContent, /機神/);
    assert.match(el('ko-banner-sub').textContent, /機甲龍王/);
    assert.match(el('ko-banner-quote').textContent, /^機甲龍王：/);
  });
});

test('F10 reverse_heal Mecha Dragon Boss: normal attacks absorb 0, Attack Super is foolproof-immune, Heal Purifies & pierces 1-HP shield', () => {
  withBattleHarness({ playMode: 'endless', floor: 10 }, ({ battle, p1, p2, el, advance }) => {
    const cfg = battle.solo.currentFloorCfg;
    assert.equal(cfg.bossArchetype, 'reverse_heal');
    assert.equal(cfg.heroId, 'zakk_mecha');
    assert.equal(p2.shield, true);

    updateAllHud();
    syncSoloQuizHeader();
    // Spoiler-free discovery invariant: super buttons stay standard & boss pill stays hidden until Boss charges
    assert.doesNotMatch(el('btn-super-atk-p1').textContent, /免疫/);
    assert.doesNotMatch(el('btn-super-heal-p1').textContent, /淨化/);
    assert.equal(el('boss-charge-p1').classList.contains('hidden'), true, 'F10 must not spoil weakness in boss pill');

    // Normal answer deals 0 damage to Boss while charging energy & combo
    const startBossHp = p2.hp;
    p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(p2.hp, startBossHp, 'Normal attack must deal 0 damage to reverse_heal Boss');
    assert.equal(p1.energy, 1, 'Normal attack must still grant energy on reverse_heal Boss');

    // Attack Super is nullified: deals 0 damage, consumes full energy (cannot immediately pick Heal), reflects half current HP (>= 1 HP, no shield burn)
    const startP1Hp = p1.hp;
    p1.shield = true;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    assert.equal(p1.energy, 0, 'Nullified Attack Super must immediately consume full energy so player cannot pick Heal right away');
    assert.equal(triggerSuperMove(1, 'heal'), false, 'Player cannot chain Heal right after a nullified Attack Super');
    advance(1650);
    assert.equal(p2.hp, startBossHp, 'Attack Super must deal 0 damage to reverse_heal Boss');
    assert.equal(p1.hp, startP1Hp - Math.floor(startP1Hp / 2), 'Nullified Attack Super must reflect half of caster current HP');
    assert.equal(p1.shield, true, 'Half-HP super-null recoil must not consume 1-HP clutch shield');

    // Heal Super heals P1 and deals Purify damage (piercing 1-HP shield on lethal hit)
    vfxFloats.length = 0;
    p1.hp = Math.round(p1.maxHp * 0.5);
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'heal'), true);
    advance(1500);
    assert.ok(p1.hp > Math.round(p1.maxHp * 0.5), 'Purify Heal must still heal P1');
    assert.ok(p2.hp < startBossHp, 'Purify Heal must damage reverse_heal Boss');
    assert.ok(startBossHp - p2.hp >= Math.round(p2.maxHp * 0.28), 'Purify damage must respect 28% Boss maxHp floor');
    assert.ok(vfxFloats.some(f => /✨ 逆轉重創 -\d+!!!/.test(f.text)), 'Purify Heal must render ✨ 逆轉重創 float text even when isSuper=true');

    // Lethal Purify pierces Boss 1-HP shield cleanly
    p2.hp = 500;
    p2.shield = true;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'heal'), true);
    advance(1500);
    assert.equal(p2.hp, 0, 'Lethal Purify Heal must pierce F10 Boss 1-HP shield');
    assert.equal(battle.solo.stageAdvancing, true);
  });
});

test('F15/F25 super_only Boss: normal shatters mirror shield, heals damaged Boss to full, early Super chunks, full Overload one-shots, mirror reflect halves current HP non-lethally', () => {
  withBattleHarness({ playMode: 'endless', floor: 15 }, ({ battle, p1, p2, el, advance }) => {
    const cfg = battle.solo.currentFloorCfg;
    assert.equal(cfg.bossArchetype, 'super_only');
    assert.equal(cfg.mirrorChance, 0.40);
    assert.equal(cfg.mirrorReflectRate, 1.4);

    // 1) Active Mirror Shield stays spoiler-free in text (pure visual VFX) + normal attack shatters shield with 0 reflect & 0 Boss heal
    battle.solo.mirrorShieldHp = 1;
    battle.solo.mirrorJustBroke = false;
    battle.solo.superOverload = 0;
    p2.hp = Math.round(p2.maxHp * 0.6);
    const p1StartHp = p1.hp;
    updateAllHud();
    syncSoloQuizHeader();
    assert.doesNotMatch(el('btn-super-atk-p1').textContent, /鏡盾|反彈|超載/);
    assert.equal(el('boss-charge-p1').classList.contains('hidden'), true, 'Mirror Shield must rely on visual VFX without spoiling text rules');

    p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(battle.solo.mirrorShieldHp, 0, 'Normal attack must shatter Mirror Shield');
    assert.equal(battle.solo.mirrorJustBroke, true, 'Breaking Mirror Shield must set justBroke anti-repeat guard');
    assert.equal(p2.hp, Math.round(p2.maxHp * 0.6), 'Breaking Mirror Shield must NOT heal Boss');
    assert.equal(p1.hp, p1StartHp, 'Breaking Mirror Shield with normal attack must deal 0 reflect damage');
    assert.equal(battle.solo.superOverload, 1, 'Breaking Mirror Shield must still build Super Overload');

    // 2) Early Super (3/8 overload, no mirror) visibly chunks Boss HP without KO and without 45% recoil
    battle.solo.superOverload = 3;
    battle.solo.mirrorShieldHp = 0;
    p2.hp = p2.maxHp;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1650);
    assert.ok(p2.hp > 0 && p2.hp < p2.maxHp, 'Early Super must visibly chunk Boss HP without one-shotting');
    assert.equal(p1.hp, p1StartHp, 'super_only Boss must not trigger default 45% Super recoil');

    // 3) Next normal attack (no mirror) snaps damaged Boss straight back to 100% maxHp while keeping Overload progress
    battle.solo.mirrorShieldHp = 0;
    p1.currentQ = { word: TEST_WORDS[1], choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(p2.hp, p2.maxHp, 'Normal attack on unshielded super_only Boss must heal Boss to full maxHp');
    assert.equal(battle.solo.superOverload, 4, 'Normal attack must still increment Super Overload');

    // 4) Firing Super into an active Mirror Shield shatters shield, deals 0 Boss dmg, consumes full energy, and reflects half current HP non-lethally
    battle.solo.mirrorShieldHp = 1;
    p2.hp = p2.maxHp;
    p1.hp = 80;
    p1.shield = true;
    p1.energy = 3;
    assert.equal(calcBossMirrorReflectDmg(1800, 1000, 2.0), Math.round(1800 * 0.18));
    assert.equal(triggerSuperMove(1, 'attack'), true);
    assert.equal(p1.energy, 0, 'Mirror-reflected Super must consume full energy');
    advance(1650);
    assert.equal(p2.hp, p2.maxHp, 'Super hitting Mirror Shield must deal 0 damage to Boss');
    assert.equal(battle.solo.mirrorShieldHp, 0, 'Super hitting Mirror Shield must shatter the shield');
    assert.equal(p1.hp, 40, 'Mirror Shield super-null reflect must halve current HP (80 -> 40)');
    assert.equal(p1.shield, true, 'Non-lethal Mirror Shield reflect must not consume 1-HP shield clutch');

    // 5) Full Overload (8/8, no mirror) adds subtle visual glow without spoiling text and one-shots full-HP Boss piercing 1-HP shield!
    vfxFloats.length = 0;
    battle.solo.superOverload = 8;
    battle.solo.mirrorShieldHp = 0;
    p2.hp = p2.maxHp;
    p2.shield = true;
    p1.hp = p1.maxHp;
    p1.energy = 3;
    updateAllHud();
    syncSoloQuizHeader();
    assert.doesNotMatch(el('btn-super-atk-p1').textContent, /滿載|斬殺/);
    assert.equal(el('btn-super-atk-p1').classList.contains('overload-ready'), true);

    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1500);
    assert.equal(p2.hp, 0, 'Full Overload Super must one-shot full-HP super_only Boss piercing 1-HP shield');
    assert.ok(vfxFloats.some(f => /⚡ 一擊必殺 -\d+!!!/.test(f.text)), 'Full Overload Super must render ⚡ 一擊必殺 float text');
    assert.equal(battle.solo.stageAdvancing, true);

    // Sanity check direct helpers at 1 HP
    p2.hp = 1000;
    battle.solo.stageAdvancing = false;
    p1.hp = 1;
    assert.equal(applyBossMirrorReflect(p1, p2, cfg, 500), 0);
    assert.equal(applySuperNullRecoil(p1, p2, '🌑 反噬'), 0);
  });

  // Public player-facing docs must not spoil high-floor Boss solutions
  for (const rel of ['README.md', 'docs/word_arena_teaching_proposal.md']) {
    const docText = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/補血淨化|聖光淨化|噬能鏡盾|敲盾集滿|按補血發動/.test(docText), false, `${rel} must not spoil hidden high-floor Boss mechanics`);
  }

  // 6) Fast-key [Q] pressed 20ms after Q8 (before impactDelay finishes) must read shattered shield + 8/8 overload and one-shot cleanly
  withBattleHarness({ playMode: 'endless', floor: 15 }, ({ battle, p1, p2, advance }) => {
    battle.solo.superOverload = 7;
    battle.solo.mirrorShieldHp = 1;
    p1.energy = 2;
    const p1StartHp = p1.hp;
    p1.currentQ = { word: TEST_WORDS[2], choices: ['貓', '蘋果', '香蕉', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    // Press [Q] after only 20ms (while 65-90ms impactDelay is still pending)
    advance(20);
    assert.equal(battle.solo.mirrorShieldHp, 0, 'Mirror Shield must shatter synchronously on answer');
    assert.equal(battle.solo.superOverload, 8, 'Overload must reach 8/8 synchronously on answer');
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1650);
    assert.equal(p2.hp, 0, 'Fast [Q] press after Q8 must execute one-shot KO instead of hitting stale mirror shield');
    assert.equal(p1.hp, p1StartHp, 'Fast [Q] press must take 0 mirror reflect damage');
  });
});

test('CL2 #4 & #3: half-HP super-null math, 15-floor superTier isolation from blessings.ultBonus, button titles & upgraded VFX layers', () => {
  // #4 half-HP recoil boundary math
  assert.equal(calcSuperNullRecoilDmg(2000), 1000);
  assert.equal(calcSuperNullRecoilDmg(81), 40);
  assert.equal(calcSuperNullRecoilDmg(2), 1);
  assert.equal(calcSuperNullRecoilDmg(1), 0);
  assert.equal(calcSuperNullRecoilDmg(0), 0);

  // #3 15-floor tier curve
  assert.equal(getEndlessSuperTier(14), 0);
  assert.equal(getEndlessSuperTier(15), 1);
  assert.equal(getEndlessSuperTier(29), 1);
  assert.equal(getEndlessSuperTier(30), 2);
  assert.equal(getEndlessSuperTier(45), 3);
  assert.equal(getEndlessSuperTier(99), 3);

  assert.deepEqual(getEndlessSuperTierMeta(0), { tier: 0, prefix: '', ultBonus: 0, healBonus: 0 });
  assert.deepEqual(getEndlessSuperTierMeta(1), { tier: 1, prefix: '真・', ultBonus: 0.30, healBonus: 0.15 });
  assert.deepEqual(getEndlessSuperTierMeta(2), { tier: 2, prefix: '極・', ultBonus: 0.60, healBonus: 0.30 });
  assert.deepEqual(getEndlessSuperTierMeta(3), { tier: 3, prefix: '神・', ultBonus: 0.90, healBonus: 0.45 });

  // Strict isolation: F30 superTier boosts Attack Super +60% & Heal +30%, WITHOUT leaking into blessings.ultBonus
  withBattleHarness({ playMode: 'endless', floor: 30 }, ({ battle, p1, el }) => {
    assert.equal(battle.solo.superTier, 2);
    assert.equal(battle.solo.blessings.ultBonus, 0, 'superTier must never mutate blessings.ultBonus');
    assert.equal(calcEndlessOverloadReq(battle.solo.blessings.ultBonus), 8, 'Overload threshold must stay isolated from superTier');
    const purifyAtF30 = calcReverseHealPurifyDmg(4750, p1.stats.mag, battle.solo.blessings, false);
    assert.equal(purifyAtF30, Math.max(Math.round(4750 * 0.28), Math.round(p1.stats.mag * 2.4)), 'Purify damage must stay isolated from superTier');

    updateAllHud();
    const expectedUlt = Math.round(p1.stats.ult * p1.dmgMult * 1.6);
    const expectedHeal = Math.round(p1.stats.mag * 1.3);
    assert.match(el('btn-super-atk-p1').textContent, new RegExp(`極・.*${expectedUlt}傷`));
    assert.match(el('btn-super-heal-p1').textContent, new RegExp(`\\+${expectedHeal}`));

    // Upgraded Canvas VFX layers grow distinctly across Tier 0 -> 1 -> 2 -> 3
    vfxEffects.length = 0;
    spawnAttackVfx(1, '#f97316', '#facc15', true, 'fire', 1, 0);
    const t0Count = vfxEffects.length;
    vfxEffects.length = 0;
    spawnAttackVfx(1, '#f97316', '#facc15', true, 'fire', 1, 2);
    const t2Count = vfxEffects.length;
    assert.ok(t2Count > t0Count, `Tier 2 Super VFX (${t2Count}) must emit additional layers beyond Tier 0 (${t0Count})`);
    assert.ok(vfxEffects.some(e => e.type === 'crossSlash'), 'Tier >= 1 Super VFX must emit extra crossSlash');
    assert.ok(vfxEffects.some(e => e.type === 'impactPillar' && e.color === '#38bdf8'), 'Tier >= 2 Super VFX must emit secondary prismatic impactPillar');
  });
});

test('CL2 #2: F20+ dynamic Boss mechanic rotation respects safe whitelist, interval >= superReq+1, no repeats, and evade_stance PRD', () => {
  // Safe whitelist redline: super_only & bloodburn must NEVER enter Boss rotation pool
  assert.equal(BOSS_ROTATION_POOL.includes('super_only'), false);
  assert.equal(BOSS_ROTATION_POOL.includes('bloodburn'), false);
  assert.equal(getBossRotationInterval(3), 4);
  assert.equal(getBossRotationInterval(4), 5);

  // Disabled on F10/F15/F25 (super_only), enabled on F20/F30
  assert.equal(initBossPhaseState(generateEndlessFloor(10), 3).enabled, false);
  assert.equal(initBossPhaseState(generateEndlessFloor(15), 3).enabled, false);
  assert.equal(initBossPhaseState(generateEndlessFloor(25), 3).enabled, false);
  const f20Phase = initBossPhaseState(generateEndlessFloor(20), 3);
  assert.equal(f20Phase.enabled, true);
  assert.equal(f20Phase.activePhase, 'reverse_heal');
  assert.equal(f20Phase.rotateEvery, 4);

  // Step 4 turns -> switches to a different phase; entering mirror_stance raises mirrorShieldHp = 1, leaving clears it
  const mockSolo = {
    isEndless: true,
    isDrill: false,
    currentFloorCfg: generateEndlessFloor(20),
    bossPhase: f20Phase,
    mirrorShieldHp: 0,
    mirrorJustBroke: false,
    evadeAttempts: 0,
    evadeStreak: 0
  };
  for (let i = 0; i < 3; i++) {
    assert.equal(stepBossMechanicRotation(mockSolo, () => 0).switched, false);
  }
  const shift1 = stepBossMechanicRotation(mockSolo, () => 0); // candidates without reverse_heal -> ['mirror_stance', 'evade_stance', 'berserk_charge'] -> index 0 = mirror_stance
  assert.equal(shift1.switched, true);
  assert.equal(shift1.prevPhase, 'reverse_heal');
  assert.equal(shift1.nextPhase, 'mirror_stance');
  assert.equal(getEffectiveBossArchetype(mockSolo), 'mirror_stance');
  assert.equal(mockSolo.mirrorShieldHp, 1, 'Entering mirror_stance must immediately activate Mirror Shield');
  assert.equal(mockSolo.currentFloorCfg.bossArchetype, 'reverse_heal', 'Rotation must never mutate immutable floorCfg');

  // Next 4 turns -> shifts away from mirror_stance & clears mirrorShieldHp
  for (let i = 0; i < 3; i++) stepBossMechanicRotation(mockSolo, () => 0.4);
  const shift2 = stepBossMechanicRotation(mockSolo, () => 0.4);
  assert.equal(shift2.switched, true);
  assert.notEqual(shift2.nextPhase, 'mirror_stance');
  assert.equal(mockSolo.mirrorShieldHp, 0, 'Leaving mirror_stance must clear stale Mirror Shield');

  // F30 (Super Awakening milestone) opens on berserk_charge instead of reverse_heal so newly awakened Super is usable immediately
  const f30Phase = initBossPhaseState(generateEndlessFloor(30), 3);
  assert.equal(f30Phase.enabled, true);
  assert.equal(f30Phase.activePhase, 'berserk_charge');

  // Entering berserk_charge arms solo.bossCharged immediately; berserk_charge shortens Boss charge cadence to 1 hit & 1.6x counter
  withBattleHarness({ playMode: 'endless', floor: 30 }, ({ battle, p1, p2, advance }) => {
    battle.solo.bossPhase.activePhase = 'berserk_charge';
    battle.solo.bossCharged = false;
    battle.solo.bossHits = 0;
    p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(battle.solo.bossCharged, true, 'berserk_charge must arm bossCharged in 1 hit (not 2)');

    // Breaking Boss charge during evade_stance must pierce evade & deal damage
    battle.solo.bossPhase.activePhase = 'evade_stance';
    battle.solo.evadeAttempts = 20; // would be 100% PRD evade otherwise
    battle.solo.evadeStreak = 0;
    const hpBeforeBreak = p2.hp;
    p1.currentQ = { word: TEST_WORDS[1], choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.ok(p2.hp < hpBeforeBreak, 'bossBroken crit must pierce evade_stance and deal damage');

    // Mid-delay phase switch from mirror_stance -> reverse_heal during Attack Super must never attach a ghost Mirror Shield
    battle.solo.bossPhase.activePhase = 'mirror_stance';
    battle.solo.mirrorShieldHp = 0;
    battle.solo.mirrorJustBroke = false;
    p2.hp = p2.maxHp;
    p1.energy = 3;
    const origRandom = Math.random;
    Math.random = () => 0.01;
    try {
      assert.equal(triggerSuperMove(1, 'attack'), true);
      battle.solo.bossPhase.activePhase = 'reverse_heal';
      advance(1650);
      assert.equal(battle.solo.mirrorShieldHp, 0, 'Async super-hit must check live phase and never attach a ghost Mirror Shield to reverse_heal');
    } finally {
      Math.random = origRandom;
    }
  });

  // PRD evade respects max streak 2 (3rd consecutive roll guaranteed hit)
  const evState = { evadeAttempts: 0, evadeStreak: 0 };
  assert.equal(rollPrdEvade(evState, 0.01), true);
  assert.equal(rollPrdEvade(evState, 0.01), true);
  assert.equal(rollPrdEvade(evState, 0.0), false, '3rd consecutive roll must never evade (max streak = 2)');
  assert.equal(rollEnemySuperReflect(0.14), true);
  assert.equal(rollEnemySuperReflect(0.15), false);
});

test('CL3 #6 blood_pact: dynamic X from floor HP/DEF/ATK, fixed entryHp/X cost, non-lethal 1-HP glass-cannon floor, killing blow & Super exempt', () => {
  // Pure math sanity checks
  const xF8 = calcBloodPactX(1950, 13, 120, 1, 0);
  const xF22 = calcBloodPactX(3570, 25, 120, 1, 0.30);
  assert.ok(xF8 >= 10 && xF8 <= 18, `F8 Blaze X should be reasonable (~14), got ${xF8}`);
  assert.ok(xF22 > xF8, `F22 X (${xF22}) should scale above F8 X (${xF8})`);
  assert.equal(calcBloodPactCost(2000, 10), 200);
  assert.equal(calcBloodPactRecoil(2000, 200), 200);
  assert.equal(calcBloodPactRecoil(120, 200), 119, 'Blood-Pact must leave 1 HP (non-lethal glass cannon)');
  assert.equal(calcBloodPactRecoil(1, 200), 0);

  // Never rolls on Boss floors or F1-F5
  assert.equal(generateEndlessFloor(5, { specialtyRoll: 0 }).specialtyId, null);
  assert.equal(generateEndlessFloor(10, { specialtyRoll: 0 }).specialtyId, null);
  assert.equal(generateEndlessFloor(4, { specialtyRoll: 0 }).specialtyId, null);
  assert.equal(ENDLESS_SPECIALTIES.length, 9);

  withBattleHarness({ playMode: 'endless', floor: 8, specialtyId: 'blood_pact' }, ({ battle, p1, p2, advance }) => {
    assert.equal(battle.solo.specialtyId, 'blood_pact');
    const cost = battle.solo.bloodPactCost;
    assert.ok(cost > 0);

    // Normal non-lethal hit deducts fixed cost
    const startHp = p1.hp;
    p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(p1.hp, startHp - cost, 'Normal hit on blood_pact must deduct fixed entryHp/X cost');

    // Low HP hit clamps at 1 HP without consuming 1-HP clutch shield
    p1.hp = Math.max(2, Math.floor(cost / 2));
    p1.shield = true;
    p1.currentQ = { word: TEST_WORDS[1], choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(p1.hp, 1, 'Blood-Pact recoil must stop at 1 HP glass cannon');
    assert.equal(p1.shield, true, 'Blood-Pact must never consume 1-HP clutch shield');

    // Attack Super is completely exempt from blood_pact self-recoil
    p1.hp = 1000;
    p2.hp = 1800;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1650);
    assert.equal(p1.hp, 1000, 'Attack Super must not trigger Blood-Pact recoil');

    // Killing blow on normal attack is exempt from blood_pact recoil (triggers +20% F8 floor-clear heal = 1400, not 1000 - cost + 400)
    p1.hp = 1000;
    p2.hp = 50;
    p1.currentQ = { word: TEST_WORDS[2], choices: ['貓', '蘋果', '香蕉', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(p2.hp, 0);
    const expectedAfterClear = 1000 + Math.round(p1.maxHp * (battle.solo.currentFloorCfg.mutationId === 'golden' ? 0.45 : 0.20));
    assert.equal(p1.hp, expectedAfterClear, 'Killing blow must be exempt from Blood-Pact recoil');
  });
});

test('CL3 #7 & #8: evade_reflect, combo_armor, undying_core, energy_siphon, wind_resonance & mist_veil specialties behave cleanly', () => {
  // 1) evade_reflect: 25% PRD evade preserves combo/+1 energy, 15% Super reflect is moderate (<= 18% maxHp, 1-HP floor)
  withBattleHarness({ playMode: 'endless', floor: 8, specialtyId: 'evade_reflect' }, ({ battle, p1, p2, advance }) => {
    const origRandom = Math.random;
    Math.random = () => 0.01;
    try {
      p1.qStartTime = performance.now() - 5000; // slow answer (no speedCrit)
      const hpBefore = p2.hp;
      p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(400);
      assert.equal(p2.hp, hpBefore, 'evade_reflect must dodge normal attack on low roll');
      assert.equal(p1.combo, 1, 'Evade must preserve player combo');
      assert.equal(p1.energy, 1, 'Evade must still grant +1 energy');

      // 15% moderate Super reflect
      p1.hp = 1800;
      p1.energy = 3;
      assert.equal(triggerSuperMove(1, 'attack'), true);
      advance(1650);
      assert.ok(p1.hp < 1800 && p1.hp >= 1800 - Math.round(p1.maxHp * 0.18), '15% Super reflect must deal moderate non-lethal damage capped at 18% maxHp');
    } finally {
      Math.random = origRandom;
    }
  });

  // 2) combo_armor: 3 golden plates reduce damage by 70%, 0 plates = 1.6x vulnerable, wrong restores all 3
  withBattleHarness({ playMode: 'endless', floor: 7, specialtyId: 'combo_armor' }, ({ battle, p1, p2, advance }) => {
    assert.equal(battle.solo.armorPlates, 3);
    p1.qStartTime = performance.now() - 5000;
    const hp0 = p2.hp;
    p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    const dmgPlated = hp0 - p2.hp;
    assert.equal(battle.solo.armorPlates, 2, 'Correct answer shatters 1 armor plate');

    // Break remaining 2 plates
    battle.solo.armorPlates = 0;
    const hpBroken = p2.hp;
    p1.combo = 0;
    p1.qStartTime = performance.now() - 5000;
    p1.currentQ = { word: TEST_WORDS[1], choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    const dmgVuln = hpBroken - p2.hp;
    assert.ok(dmgVuln > dmgPlated * 3, `Broken-armor hit (${dmgVuln}) must vastly exceed 70%-DR plated hit (${dmgPlated})`);

    // Wrong answer restores all 3 plates
    p1.currentQ = { word: TEST_WORDS[2], choices: ['貓', '蘋果', '香蕉', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 1, null);
    advance(400);
    assert.equal(battle.solo.armorPlates, 3, 'Wrong answer must restore all 3 combo_armor plates');
  });

  // 3) undying_core: normal KO revives once to 55% HP; Super KO shatters core & skips revive
  withBattleHarness({ playMode: 'endless', floor: 9, specialtyId: 'undying_core' }, ({ battle, p1, p2, advance }) => {
    assert.equal(battle.solo.undyingCoreIntact, true);
    p2.hp = 40;
    p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(battle.solo.undyingCoreIntact, false);
    assert.equal(p2.hp, Math.max(100, Math.round(p2.maxHp * 0.55)), 'Normal KO must trigger 1-time 55% phoenix revive');
    assert.equal(battle.solo.stageAdvancing, false);
  });
  withBattleHarness({ playMode: 'endless', floor: 9, specialtyId: 'undying_core' }, ({ battle, p1, p2, advance }) => {
    p2.hp = 100;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1650);
    assert.equal(battle.solo.undyingCoreIntact, false);
    assert.equal(p2.hp, 0, 'Attack Super KO must shatter undying_core and skip revive');
    assert.equal(battle.solo.stageAdvancing, true);
  });

  // 4) energy_siphon: hoarding full energy >=2 answers siphons 1 energy, every 2nd normal answer charges +1, 3 charges trigger 1.15x blast, Super discharges 1 charge
  withBattleHarness({ playMode: 'endless', floor: 11, specialtyId: 'energy_siphon' }, ({ battle, p1, advance }) => {
    p1.energy = 3;
    battle.solo.fullEnergyStall = 1;
    p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(p1.energy, 2, 'Hoarding full energy >=2 answers must siphon 1 energy');
    assert.equal(battle.solo.siphonCharge, 1);

    // Passive charge on every 2nd normal answer (without hoarding)
    p1.energy = 0;
    battle.solo.siphonTick = 0;
    p1.currentQ = { word: TEST_WORDS[1], choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(battle.solo.siphonCharge, 1, '1st normal answer should only tick siphonTick');
    assert.equal(battle.solo.siphonTick, 1);

    p1.currentQ = { word: TEST_WORDS[2], choices: ['貓', '香蕉', '蘋果', '狗'], correctIdx: 0, answered: false };
    handleAnswer(1, 0, null);
    advance(400);
    assert.equal(battle.solo.siphonCharge, 2, '2nd normal answer must charge siphonCharge to 2');

    // Super move discharges 1 siphonCharge as counterplay
    p1.energy = 3;
    triggerSuperMove(1, 'atk');
    advance(1700);
    assert.equal(battle.solo.siphonCharge, 1, 'Casting Super must discharge 1 siphonCharge');

    // Wrong answer charges siphon even at 0 player energy and triggers 1.15x blast at 3/3
    p1.energy = 0;
    battle.solo.siphonCharge = 2;
    const hpBeforeBlast = p1.hp;
    p1.currentQ = { word: TEST_WORDS[3], choices: ['狗', '香蕉', '貓', '蘋果'], correctIdx: 0, answered: false };
    handleAnswer(1, 1, null);
    advance(400);
    assert.equal(battle.solo.siphonCharge, 0, 'Reaching 3/3 siphonCharge must reset after blast');
    assert.ok(p1.hp < hpBeforeBlast, 'Reaching 3/3 siphonCharge must deal siphon blast damage');
  });

  // 5) wind_resonance: fast answer (<=2.5s) deals 2.0x vs slow 0.6x
  withBattleHarness({ playMode: 'endless', floor: 8, specialtyId: 'wind_resonance' }, ({ p1, p2, advance }) => {
    const origRandom = Math.random;
    Math.random = () => 0.99;
    try {
      p1.qStartTime = performance.now() - 5000;
      const hp0 = p2.hp;
      p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(400);
      const slowDmg = hp0 - p2.hp;

      p1.combo = 0;
      p1.qStartTime = performance.now() - 500; // <= 2.5s fast speedCrit
      const hp1 = p2.hp;
      p1.currentQ = { word: TEST_WORDS[1], choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(400);
      const fastDmg = hp1 - p2.hp;
      assert.ok(fastDmg > slowDmg * 3, `Fast wind_resonance hit (${fastDmg}) must vastly beat slow 0.6x hit (${slowDmg})`);
    } finally {
      Math.random = origRandom;
    }
  });

  // 6) mist_veil: options stay clear for 4s, veil at 4s, manual speak or hint dispels immediately
  withBattleHarness({ playMode: 'endless', floor: 13, specialtyId: 'mist_veil' }, ({ battle, p1, el, advance }) => {
    p1.currentQ = { word: TEST_WORDS[0], dir: 'en2zh', choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    renderQuestion(1);
    assert.equal(el('options-p1').classList.contains('mist-veiled'), false, 'Options must stay clear initially');
    advance(3500);
    assert.equal(el('options-p1').classList.contains('mist-veiled'), false, 'Options must stay clear before 4s');
    advance(600);
    assert.equal(el('options-p1').classList.contains('mist-veiled'), true, 'Options should veil after 4s');
    assert.equal(battle.solo.mistVeiled, true);

    // Manual speak dispels mist immediately
    speakQuestionPrompt(1, { manual: true });
    assert.equal(el('options-p1').classList.contains('mist-veiled'), false, 'Manual speak must dispel mist_veil');
    assert.equal(battle.solo.mistVeiled, false);

    // Hint also dispels mist
    battle.solo.mistVeiled = true;
    el('options-p1').classList.add('mist-veiled');
    assert.equal(useSoloHint(), true);
    assert.equal(el('options-p1').classList.contains('mist-veiled'), false, 'Hint must dispel mist_veil');

    // Regression: early manual speak at 1.5s must genuinely cancel the pending 4s mist-veil timer
    p1.currentQ = { word: TEST_WORDS[1], dir: 'en2zh', choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
    renderQuestion(1);
    advance(1500);
    speakQuestionPrompt(1, { manual: true });
    advance(3000);
    assert.equal(el('options-p1').classList.contains('mist-veiled'), false, 'Early manual speak must cancel pending 4s mist-veil timer');
    assert.equal(battle.solo.mistVeiled, false);

    // Regression: zh2en questions have no free speak button and must NOT trigger mist_veil
    p1.currentQ = { word: TEST_WORDS[0], dir: 'zh2en', choices: ['apple', 'banana', 'cat', 'dog'], correctIdx: 0, answered: false };
    renderQuestion(1);
    advance(4500);
    assert.equal(el('options-p1').classList.contains('mist-veiled'), false, 'zh2en questions must not trigger mist_veil');

    // Regression: superFreeze must block mist_veil from firing mid-Super
    p1.currentQ = { word: TEST_WORDS[0], dir: 'en2zh', choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
    renderQuestion(1);
    battle.superFreeze = true;
    advance(4500);
    assert.equal(el('options-p1').classList.contains('mist-veiled'), false, 'superFreeze must block mist_veil');
    battle.superFreeze = false;
    clearMistVeil(battle, false);
  });
});

test('CL4 #5 shadow-clone encounter: 15% F6+ non-boss spawn, decoy hit multiplies 2->3->4->5 (max 5), directional/slot targeting, 1.25x real crit & Super sweep all decoys, 2-hit reveal re-splits back to 2', () => {
  // 1) Pure spawn & multi-clone state helpers
  assert.equal(ENDLESS_CLONE_CHANCE, 0.15);
  assert.equal(MAX_CLONE_SLOTS, 5);
  assert.equal(CLONE_GHOST_IDS.length, 4);
  assert.equal(rollEndlessCloneFloor({ floor: 5, boss: true, specialtyId: null }, 0.01), false);
  assert.equal(rollEndlessCloneFloor({ floor: 4, boss: false, specialtyId: null }, 0.01), false);
  assert.equal(rollEndlessCloneFloor({ floor: 8, boss: false, specialtyId: 'blood_pact' }, 0.01), false);
  assert.equal(rollEndlessCloneFloor({ floor: 8, boss: false, specialtyId: null }, 0.14), true);
  assert.equal(rollEndlessCloneFloor({ floor: 8, boss: false, specialtyId: null }, 0.15), false);

  const f8Clone = generateEndlessFloor(8, { cloneRoll: 0.05 });
  assert.equal(f8Clone.hasClone, true);
  assert.equal(f8Clone.specialtyId, null, 'Shadow-clone floor must be mutually exclusive with specialties');
  assert.notEqual(f8Clone.mutationId, 'phantom', 'Shadow-clone floor must never stack phantom first-hit block');
  assert.equal(generateEndlessFloor(10, { forceClone: true }).hasClone, false, 'Boss floors must never spawn shadow clone');

  const st = initCloneState(true, () => 0.8); // count = 2, realSlot = 1, targetSlot = 0 (decoy)
  assert.deepEqual(st, { active: true, count: 2, realSlot: 1, targetSlot: 0, revealedHits: 0, decoyCleared: false, slotFx: [0, 1] });
  assert.equal(toggleCloneTarget(st), true);
  assert.equal(st.targetSlot, 1);
  assert.equal(toggleCloneTarget(st, 1), false, 'Selecting already-active slot is a no-op');
  assert.equal(toggleCloneTarget(st, 2), false, 'Out-of-range explicit slot (>= count) must be rejected');
  assert.equal(toggleCloneTarget(st, 0), true);
  assert.equal(st.targetSlot, 0);

  // Multiply 2 -> 3 -> 4 -> 5 -> capped at 5
  const m3 = multiplyCloneOnDecoyHit(st, () => 0.9); // realSlot = 2 in 3-slot formation
  assert.deepEqual(m3, { multiplied: true, prevCount: 2, count: 3, realSlot: 2 });
  assert.equal(toggleCloneTarget(st, null, -1), true, 'Step -1 from slot 0 wraps to rightmost slot 2');
  assert.equal(st.targetSlot, 2);
  assert.equal(toggleCloneTarget(st, null, 1), true, 'Step +1 from slot 2 wraps to slot 0');
  assert.equal(st.targetSlot, 0);
  const m4 = multiplyCloneOnDecoyHit(st, () => 0.9); // realSlot = 3 in 4-slot formation
  assert.deepEqual(m4, { multiplied: true, prevCount: 3, count: 4, realSlot: 3 });
  const m5 = multiplyCloneOnDecoyHit(st, () => 0.95); // realSlot = 4 in 5-slot formation
  assert.deepEqual(m5, { multiplied: true, prevCount: 4, count: 5, realSlot: 4 });
  const mCap = multiplyCloneOnDecoyHit(st, () => 0.42); // already at max 5 -> count stays 5, reshuffles realSlot = 2
  assert.deepEqual(mCap, { multiplied: false, prevCount: 5, count: 5, realSlot: 2 });

  assert.equal(toggleCloneTarget(st, 4), true);
  assert.equal(st.targetSlot, 4);
  st.decoyCleared = true;
  assert.equal(toggleCloneTarget(st), false, 'Toggle disabled once decoys are cleared');
  assert.equal(reshuffleCloneSlots(st, () => 0.2), true);
  assert.equal(st.count, 2, 'Re-split after reveal window must reset count back to 2');
  assert.equal(st.realSlot, 0);
  assert.equal(st.targetSlot, 0, 'Re-split back to 2 slots must clamp targetSlot >= 2 back to 0');
  assert.equal(st.decoyCleared, false);

  // 2) Hitting decoy in live battle multiplies 2 -> 3 -> 4 -> 5 (max 5), preserves combo/+1 energy; hitting real body sweeps all 4 decoys for 2 revealed hits, then re-splits back to 2
  withBattleHarness({ playMode: 'endless', floor: 8, forceClone: true, cloneRng: () => 0.8, p2Hp: 2600 }, ({ battle, p1, p2, el, advance }) => {
    syncCloneDom(battle);
    syncSoloQuizHeader();
    assert.equal(battle.solo.clone.active, true);
    assert.equal(battle.solo.clone.count, 2);
    assert.equal(battle.solo.clone.realSlot, 1);
    assert.equal(battle.solo.clone.targetSlot, 0);
    assert.equal(el('fighters-layer').classList.contains('clone-count-2'), true);
    assert.equal(el('fighter-p2-ghost').classList.contains('hidden'), false, 'Ghost #1 must be visible on 2-clone entry');
    assert.equal(el('fighter-p2-ghost-2').classList.contains('hidden'), true, 'Ghost #2 must be hidden on 2-clone entry');
    assert.equal(el('btn-clone-toggle').classList.contains('hidden'), false, 'Toggle button must be visible while decoys are active');

    // Switch blocked when paused or superFreeze
    battle.paused = true;
    assert.equal(switchCloneTarget(), false, 'switchCloneTarget must reject while paused');
    battle.paused = false;
    battle.superFreeze = true;
    assert.equal(switchCloneTarget(), false, 'switchCloneTarget must reject during superFreeze');
    battle.superFreeze = false;

    const origRandom = Math.random;
    Math.random = () => 0.92; // Ensures realSlot always lands on highest slot (count - 1) while targetSlot = 0 stays on a decoy
    try {
      const hpBeforeDecoys = p2.hp;
      // Hit decoy 4 times in a row: 2 -> 3 -> 4 -> 5 -> capped at 5
      const expectedCounts = [3, 4, 5, 5];
      const expectedTexts = ['💨 分身 +1！', '💨 分身 +1！', '💨 分身 +1！', '💨 幻影換位！'];
      for (let step = 0; step < expectedCounts.length; step++) {
        const expCount = expectedCounts[step];
        vfxEffects.length = 0;
        vfxFloats.length = 0;
        battle.solo.clone.targetSlot = 0; // slot 0 is always a decoy when realSlot = expCount - 1
        p1.qStartTime = performance.now() - 5000;
        p1.currentQ = { word: TEST_WORDS[step], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
        handleAnswer(1, 0, null);
        advance(400);

        assert.equal(p2.hp, hpBeforeDecoys, `Decoy hit #${step + 1} must deal 0 HP damage`);
        assert.equal(p1.combo, step + 1, `Decoy hit #${step + 1} must preserve combo`);
        assert.equal(battle.solo.clone.decoyCleared, false, 'Hitting decoy must keep clones active instead of clearing');
        assert.equal(battle.solo.clone.count, expCount, `Decoy hit #${step + 1} must reach ${expCount} total figures`);
        assert.equal(battle.solo.clone.realSlot, expCount - 1);
        assert.equal(el('fighters-layer').classList.contains(`clone-count-${expCount}`), true);
        assert.equal(el('btn-clone-toggle').classList.contains('hidden'), false);
        assert.ok(vfxEffects.some(e => e.type === 'shockring' && e.color === '#e0f2fe'), 'Decoy hit must emit smoke pop VFX');
        assert.ok(vfxFloats.some(f => f.text === expectedTexts[step]), `Decoy hit #${step + 1} must display ${expectedTexts[step]}`);

        // Verify exact visible ghost count (expCount - 1) and unique slot assignments 0..expCount-1
        const occupiedSlots = [Number(el('fighter-p2').dataset.cloneSlot)];
        for (let g = 0; g < CLONE_GHOST_IDS.length; g++) {
          const gEl = el(CLONE_GHOST_IDS[g]);
          const shouldShow = g < expCount - 1;
          assert.equal(gEl.classList.contains('hidden'), !shouldShow, `${CLONE_GHOST_IDS[g]} visibility mismatch at count=${expCount}`);
          if (shouldShow) occupiedSlots.push(Number(gEl.dataset.cloneSlot));
        }
        occupiedSlots.sort((a, b) => a - b);
        assert.deepEqual(
          occupiedSlots,
          Array.from({ length: expCount }, (_, idx) => idx),
          `Active figures must cover every slot 0..${expCount - 1} exactly once`
        );
      }

      // At 5 figures, verify VFX anchors for slots 0..4 are strictly ordered left-to-right and directional stepping works
      updateCloneSlotAnchors();
      const xs = [0, 1, 2, 3, 4].map(s => getCloneSlotAnchor(s).x);
      for (let i = 1; i < xs.length; i++) {
        assert.ok(xs[i] > xs[i - 1], `5-clone slot anchor x[${i}] (${xs[i]}) must be > x[${i - 1}] (${xs[i - 1]})`);
      }
      assert.equal(switchCloneTarget(null, -1), true, 'ArrowLeft (-1) from slot 0 wraps directly to slot 4 in 5-clone formation');
      assert.equal(battle.solo.clone.targetSlot, 4);
      assert.equal(el('fighter-p2').classList.contains('clone-targeted'), true, 'Targeted real body at slot 4 must gain clone-targeted');

      // Now hit the real body at slot 4: 1.25x crit damage + all 4 decoys swept at once!
      vfxEffects.length = 0;
      p1.qStartTime = performance.now() - 5000;
      p1.currentQ = { word: TEST_WORDS[4], choices: ['蛋', '蘋果', '香蕉', '貓'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(400);
      assert.ok(p2.hp < hpBeforeDecoys, 'Hitting real body in 5-clone formation must deal HP damage');
      assert.equal(battle.solo.clone.decoyCleared, true, 'Direct real-body hit must sweep all 4 decoys');
      assert.equal(battle.solo.clone.revealedHits, 2);
      for (const gid of CLONE_GHOST_IDS) {
        assert.equal(el(gid).classList.contains('hidden'), true, `${gid} must hide when real body is struck`);
      }
      assert.equal(el('fighters-layer').classList.contains('clone-count-5'), false);
      assert.equal(el('btn-clone-toggle').classList.contains('hidden'), true);
      const smokeRings = vfxEffects.filter(e => e.type === 'shockring' && e.color === '#e0f2fe');
      assert.equal(smokeRings.length, 4, 'Sweeping 4 decoys must emit 4 smoke shockrings');

      // Revealed hit #1 leaves revealedHits = 1
      const hpAfterCrit = p2.hp;
      p1.currentQ = { word: TEST_WORDS[5], choices: ['魚', '蘋果', '香蕉', '貓'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(400);
      assert.ok(p2.hp < hpAfterCrit, 'First revealed hit must damage real body');
      assert.equal(battle.solo.clone.revealedHits, 1);
      assert.equal(battle.solo.clone.decoyCleared, true);

      // Drop enemy below 60% HP before revealed hit #2 so re-split mirrors hp-mid onto ghost
      p2.hp = Math.round(p2.maxHp * 0.50);
      updateAllHud();
      assert.equal(p2.hpStage, 2);

      // Revealed hit #2 depletes reveal window and re-splits back to initial 2 figures (NOT 5)
      p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(400);
      assert.equal(battle.solo.clone.decoyCleared, false, 'Enemy must re-split after 2 revealed hits');
      assert.equal(battle.solo.clone.count, 2, 'Re-split must reset formation count back to 2');
      assert.equal(el('fighters-layer').classList.contains('clone-count-2'), true);
      assert.equal(el('fighter-p2-ghost').classList.contains('hidden'), false, 'Ghost #1 must reappear on 2-clone re-split');
      assert.equal(el('fighter-p2-ghost-2').classList.contains('hidden'), true, 'Extra ghosts must stay hidden on 2-clone re-split');
      assert.equal(el('fighter-p2-ghost').classList.contains('hp-mid'), true, 'Re-split ghost must mirror hp-mid damage state');
      assert.equal(el('btn-clone-toggle').classList.contains('hidden'), false);
    } finally {
      Math.random = origRandom;
    }

    // Regression: casting Heal Super on clone floor freezes then unfreezes cleanly and re-enables #btn-clone-toggle
    p1.hp = 1000;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'heal'), true);
    assert.equal(el('btn-clone-toggle').disabled, true, '#btn-clone-toggle must disable during superFreeze');
    advance(1650);
    assert.equal(battle.superFreeze, false);
    assert.equal(el('btn-clone-toggle').disabled, false, '#btn-clone-toggle must re-enable cleanly after Heal Super endSuperFreeze');
    assert.equal(switchCloneTarget(), true, 'Player must be able to switch clone target immediately after Heal Super unfreezes');
  });

  // 3) Attack Super sweeps all 4 decoys in a 5-clone formation & deals full damage; updateAllHud syncs all 4 ghosts; spawnClonePopVfx enforces MAX_VFX_EFFECTS; cleanup resets all 4 ghosts
  withBattleHarness({ playMode: 'endless', floor: 8, forceClone: true, cloneRng: () => 0.8, p2Hp: 2200 }, ({ battle, p1, p2, el, advance }) => {
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9); // 3
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9); // 4
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.95); // 5 (realSlot = 4)
    battle.solo.clone.targetSlot = 0; // pointing at leftmost decoy
    syncCloneDom(battle);
    // Regression: updateAllHud() alone (without re-calling syncCloneDom) must sync hp-mid/awakened & hydrate all 4 visible ghosts
    p2.hp = Math.round(p2.maxHp * 0.25);
    p2.awakened = true;
    updateAllHud();
    for (const gid of CLONE_GHOST_IDS) {
      assert.equal(el(gid).classList.contains('hidden'), false, `${gid} must be visible in 5-clone formation`);
      assert.equal(el(gid).classList.contains('hp-low'), true, `updateAllHud must sync hp-low onto ${gid}`);
      assert.equal(el(gid).classList.contains('awakened'), true, `updateAllHud must sync awakened onto ${gid}`);
      assert.equal(el(gid)._spritesHydrated, true, `updateAllHud must hydrate damaged sprites on ${gid}`);
    }

    // Regression: measured 5-clone DOM anchor cache must invalidate immediately when count drops back to 2
    el('arena-stage').getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 300 });
    for (const id of ['fighter-p2', ...CLONE_GHOST_IDS]) {
      const s = Number(el(id).dataset.cloneSlot);
      el(id).getBoundingClientRect = () => ({ left: 450 + s * 90, top: 100, width: 100, height: 150 });
    }
    updateCloneSlotAnchors();
    const x5Slot0 = getCloneSlotAnchor(0).x; // measured at xFrac = 0.50 -> 450 on 900w canvas
    assert.equal(Math.round(x5Slot0), 450);
    reshuffleCloneSlots(battle.solo.clone, () => 0.8); // count resets to 2 before next rAF
    const x2Slot0 = getCloneSlotAnchor(0).x; // must NOT return stale 450; falls back to 2-clone 0.72 * 900 = 648
    assert.equal(Math.round(x2Slot0), 648, 'getCloneSlotAnchor must immediately invalidate stale 5-clone anchors when count resets to 2');

    // Re-expand to 5 clones & pre-fill vfxEffects to MAX_VFX_EFFECTS so 4-decoy Super sweep verifies enforceVfxCaps()
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9);
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9);
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.95);
    battle.solo.clone.targetSlot = 0;
    syncCloneDom(battle);
    vfxEffects.length = 0;
    for (let i = 0; i < MAX_VFX_EFFECTS; i++) {
      vfxEffects.push({ type: 'shockring', x: 100, y: 100, maxR: 20, lineW: 2, color: '#fff', life: 0.9, decay: 0.05 });
    }
    for (let s = 0; s < 4; s++) spawnClonePopVfx(s);
    assert.ok(vfxEffects.length <= MAX_VFX_EFFECTS, `spawnClonePopVfx must cap vfxEffects at MAX_VFX_EFFECTS (${vfxEffects.length} <= ${MAX_VFX_EFFECTS})`);

    const hpBeforeSuper = p2.hp;
    vfxEffects.length = 0;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1650);
    assert.equal(battle.solo.clone.decoyCleared, true, 'Attack Super must sweep all 4 active decoys');
    assert.ok(p2.hp < hpBeforeSuper, 'Attack Super must deal full damage to real body even when reticle was on a decoy');
    for (const gid of CLONE_GHOST_IDS) {
      assert.equal(el(gid).classList.contains('hidden'), true, `${gid} must hide after Attack Super sweep`);
    }

    // Cleanup resets all 4 clone ghost DOM classes, SVGs & _spritesHydrated flags cleanly
    reshuffleCloneSlots(battle.solo.clone, () => 0.8);
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9);
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9);
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9);
    syncCloneDom(battle);
    cleanupBattleResources();
    assert.equal(el('fighters-layer').classList.contains('clone-count-5'), false);
    for (const gid of CLONE_GHOST_IDS) {
      assert.equal(el(gid).classList.contains('hidden'), true);
      assert.equal(el(gid).classList.contains('hp-low'), false);
      assert.equal(el(gid).classList.contains('clone-active'), false);
      assert.equal(el(gid).dataset.cloneSlot, undefined);
      assert.equal(el(gid)._spritesHydrated, false, `cleanupBattleResources must reset _spritesHydrated on ${gid}`);
    }
    assert.equal(el('fighter-p2').classList.contains('clone-active'), false);
    assert.equal(el('fighter-p2')._spritesHydrated, false);
    assert.equal(el('btn-clone-toggle').classList.contains('hidden'), true);
  });

  // 4) Regression: advancing from F6 into a shadow-clone F7 must call syncCloneDom AFTER stageAdvancing = false and keep _dmg sprites unhydrated at full HP
  withBattleHarness({ playMode: 'endless', floor: 6, p2Hp: 50 }, ({ battle, p2, el, advance }) => {
    const origRandom = Math.random;
    Math.random = () => 0.05; // < 0.15 guarantees F7 spawns with hasClone = true
    try {
      p2.hp = 0;
      advanceSoloStage();
      advance(1500);
      assert.equal(battle.solo.floor, 7);
      assert.equal(battle.solo.currentFloorCfg.hasClone, true);
      assert.equal(battle.solo.stageAdvancing, false);
      assert.equal(battle.solo.clone.count, 2);
      assert.equal(el('fighter-p2-ghost').classList.contains('hidden'), false, 'Ghost fighter must be immediately visible on shadow-clone floor entry');
      assert.equal(el('fighter-p2-ghost-2').classList.contains('hidden'), true, 'Extra ghost fighters must start hidden on floor entry');
      for (const gid of CLONE_GHOST_IDS) {
        assert.equal(el(gid)._spritesHydrated, false, `${gid} must defer _dmg/_ko hydration on full-HP floor entry`);
      }
      assert.equal(el('fighter-p2').classList.contains('clone-active'), true, '#fighter-p2 must immediately gain clone-active on floor entry');
      assert.ok(
        el('fighter-p2').classList.contains('clone-slot-left') || el('fighter-p2').classList.contains('clone-slot-right'),
        '#fighter-p2 must immediately be placed into a clone slot on floor entry'
      );
      assert.equal(el('btn-clone-toggle').classList.contains('hidden'), false);
    } finally {
      Math.random = origRandom;
    }
  });

  // 5) Every active clone (including real body) gets a distinct clone-fx-* class, real body alternates solid & translucent across rolls, and cleanup strips clone-fx-*
  withBattleHarness({ playMode: 'endless', floor: 8, forceClone: true, cloneRng: () => 0.1, p2Hp: 2200 }, ({ battle, el }) => {
    const collectActiveFx = () => {
      const fxList = [el('fighter-p2').dataset.cloneFx];
      for (const gid of CLONE_GHOST_IDS) {
        if (!el(gid).classList.contains('hidden')) {
          fxList.push(el(gid).dataset.cloneFx);
        }
      }
      return fxList;
    };

    // Expand to 5 clones and verify all 5 active bodies have 5 distinct clone-fx-* classes
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.3);
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.6);
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9);
    syncCloneDom(battle);
    const fiveFx = collectActiveFx();
    assert.equal(fiveFx.length, 5);
    assert.equal(new Set(fiveFx).size, 5, 'All 5 active bodies (real + 4 ghosts) must have distinct clone-fx-* effects');
    for (const fx of fiveFx) {
      assert.ok(['0', '1', '2', '3', '4'].includes(fx), `Unexpected cloneFx value: ${fx}`);
    }

    // Across different RNG seeds, real body (#fighter-p2) receives both solid (0 or 4) and translucent (1, 2, or 3) FX
    const solidIds = new Set(['0', '4']);
    const translucentIds = new Set(['1', '2', '3']);
    let sawSolidReal = false;
    let sawTranslucentReal = false;
    for (const seed of [0.05, 0.25, 0.45, 0.65, 0.85, 0.95]) {
      let step = 0;
      const seededRng = () => ((seed + (step++) * 0.17) % 1);
      reshuffleCloneSlots(battle.solo.clone, seededRng);
      syncCloneDom(battle);
      const pairFx = collectActiveFx();
      assert.equal(pairFx.length, 2);
      assert.equal(new Set(pairFx).size, 2, 'Real body and decoy must have distinct clone-fx-* in 2-clone formation');
      const realFx = el('fighter-p2').dataset.cloneFx;
      assert.equal(el('fighter-p2').classList.contains(`clone-fx-${realFx}`), true);
      if (solidIds.has(realFx)) sawSolidReal = true;
      if (translucentIds.has(realFx)) sawTranslucentReal = true;
    }
    assert.equal(sawSolidReal, true, 'Real body must sometimes use a solid clone-fx (0 or 4)');
    assert.equal(sawTranslucentReal, true, 'Real body must sometimes use a translucent clone-fx (1, 2, or 3)');

    // Cleanup strips clone-fx-* and dataset.cloneFx from real body and all ghosts
    cleanupBattleResources();
    for (const id of ['fighter-p2', ...CLONE_GHOST_IDS]) {
      assert.equal(el(id).dataset.cloneFx, undefined, `${id} must clear dataset.cloneFx on cleanup`);
      for (let k = 0; k < 5; k++) {
        assert.equal(el(id).classList.contains(`clone-fx-${k}`), false, `${id} must clear clone-fx-${k} on cleanup`);
      }
    }
  });

  // 6) Enemy attack during clone encounter animates all active clones + real body in unison and randomizes attack VFX origin
  withBattleHarness({ playMode: 'endless', floor: 8, forceClone: true, cloneRng: () => 0.8, p2Hp: 2200 }, ({ battle, el, flushRafs }) => {
    multiplyCloneOnDecoyHit(battle.solo.clone, () => 0.9); // 3 clones (realSlot = 2)
    syncCloneDom(battle);

    triggerAttackAnimation(2, 120, false, 1, false);
    flushRafs();
    assert.equal(el('fighter-p2').classList.contains('attacking'), true, 'Real body must animate attacking');
    assert.equal(el('fighter-p2-ghost').classList.contains('attacking'), true, 'Visible ghost #1 must animate attacking in unison');
    assert.equal(el('fighter-p2-ghost-2').classList.contains('attacking'), true, 'Visible ghost #2 must animate attacking in unison');
    assert.equal(el('fighter-p2-ghost-3').classList.contains('attacking'), false, 'Hidden ghost #3 must not animate');

    resetAttackAnims();
    for (const id of ['fighter-p2', ...CLONE_GHOST_IDS]) {
      assert.equal(el(id).classList.contains('attacking'), false, `resetAttackAnims must clear attacking from ${id}`);
    }

    // Verify spawnAttackVfx(2) does not always originate from realSlot (2)
    const origRandom = Math.random;
    try {
      vfxEffects.length = 0;
      Math.random = () => 0.01; // slot 0 (decoy)
      spawnAttackVfx(2, '#38bdf8', '#ffffff', false, 'fire', 1);
      const fromSlot0 = vfxEffects[0]?.x1 ?? vfxEffects[0]?.x;
      vfxEffects.length = 0;
      Math.random = () => 0.99; // slot 2 (real)
      spawnAttackVfx(2, '#38bdf8', '#ffffff', false, 'fire', 1);
      const fromSlot2 = vfxEffects[0]?.x1 ?? vfxEffects[0]?.x;
      assert.notEqual(fromSlot0, fromSlot2, 'Enemy attack VFX origin must vary across clone slots rather than locking onto realSlot');
    } finally {
      Math.random = origRandom;
    }
  });
});

test('Perf regression: normal-hit stage shake throttles within 150ms while Super shake always bypasses throttle', () => {
  withBattleHarness({ playMode: 'endless', floor: 8, p2Hp: 2200 }, ({ battle, p2, el, advance, flushRafs }) => {
    const stage = el('arena-stage');
    applyDamage(p2, 100, false, 1, '');
    flushRafs();
    const firstShakeAt = battle._lastShakeAt;
    assert.ok(firstShakeAt > 0, 'First hit must record _lastShakeAt');
    assert.equal(stage.classList.contains('shake-1'), true);

    // Rapid second normal hit within <150ms is throttled (keeps shake-1 instead of upgrading to shake-6)
    advance(50);
    applyDamage(p2, 100, false, 12, '');
    flushRafs();
    assert.equal(battle._lastShakeAt, firstShakeAt, 'Rapid normal hit within 150ms must not restart stage shake');
    assert.equal(stage.classList.contains('shake-6'), false);

    // Attack Super immediately bypasses throttle and triggers shake-heavy
    applyDamage(p2, 200, true, 12, '');
    flushRafs();
    assert.equal(stage.classList.contains('shake-heavy'), true, 'Super hit must bypass 150ms shake throttle');
  });
});

test('heal_mirror specialty: Heal Super grants enemy 2x Mirror Barrier (capped at 3*maxHp), reflects Attack Super safely, pre-DEF normal chipping + overflow, 20ms fast-[Q] race & floor reset', () => {
  // Pure math checks
  assert.equal(calcHealMirrorShieldGain(350), 700);
  assert.equal(calcHealMirrorShieldGain(350, 500), 500);
  assert.equal(calcHealMirrorShieldGain(0), 0);
  assert.equal(calcHealMirrorShieldGain(-50), 0);

  assert.deepEqual(absorbMirrorBarrierDmg(700, 200), { absorbed: 200, overflow: 0, remaining: 500, shattered: false });
  assert.deepEqual(absorbMirrorBarrierDmg(200, 200), { absorbed: 200, overflow: 0, remaining: 0, shattered: true });
  assert.deepEqual(absorbMirrorBarrierDmg(150, 260), { absorbed: 150, overflow: 110, remaining: 0, shattered: true });
  assert.deepEqual(absorbMirrorBarrierDmg(0, 100), { absorbed: 0, overflow: 100, remaining: 0, shattered: false });

  // Never rolls below minFloor 7 or on Boss floors
  const f6 = generateEndlessFloor(6, { specialtyRoll: 0, cloneRoll: 0.99 });
  assert.notEqual(f6.specialtyId, 'heal_mirror');
  const f10 = generateEndlessFloor(10, { specialtyRoll: 0 });
  assert.equal(f10.specialtyId, null);

  withBattleHarness({ playMode: 'endless', floor: 8, specialtyId: 'heal_mirror', p2Hp: 2000 }, ({ battle, p1, p2, el, advance }) => {
    const origRandom = Math.random;
    Math.random = () => 0.5; // non-crit heal (1.0x mag)
    try {
      assert.equal(battle.solo.specialtyId, 'heal_mirror');
      assert.equal(battle.solo.mirrorBarrierHp, 0);
      battle.solo.phantomShield = false;

      // 1) Passive revenge-heal (isReview: true -> +80 HP) must actually heal P1 AND NOT trigger heal_mirror
      p1.hp = 1200;
      p1.currentQ = { word: TEST_WORDS[0], choices: ['蘋果', '香蕉', '貓', '狗'], correctIdx: 0, answered: false, isReview: true };
      handleAnswer(1, 0, null);
      advance(400);
      assert.ok(p1.hp > 1200, 'isReview correct answer must actually trigger passive revenge heal');
      assert.equal(battle.solo.mirrorBarrierHp, 0, 'Passive revenge heal must not grant enemy Mirror Barrier');

      // 2) Casting Heal Super grants enemy 2x healAmt Mirror Barrier (even when P1 is at full HP!)
      const expectedHeal = p1.stats.mag;
      const expectedGain = expectedHeal * 2;
      p1.hp = p1.maxHp;
      p1.energy = 3;
      assert.equal(triggerSuperMove(1, 'heal'), true);
      advance(800);
      assert.equal(battle.solo.mirrorBarrierHp, expectedGain, `Heal Super must grant enemy exactly 2x healAmt (${expectedGain}) Mirror Barrier`);
      assert.ok(el('hp-text-p2').innerHTML.includes('data-ico="mirror"') && el('hp-text-p2').textContent.includes(String(expectedGain)), 'P2 HP HUD text must show active Mirror Barrier readout');
      advance(700); // finish heal super freeze

      // 3) Attack Super while Mirror Barrier > 0 reflects half of P1 current HP and keeps Mirror Barrier intact
      p1.hp = 1600;
      p1.energy = 3;
      const p2HpBeforeSuper = p2.hp;
      assert.equal(triggerSuperMove(1, 'attack'), true);
      advance(1650);
      assert.equal(p1.hp, 800, 'Attack Super into Mirror Barrier must reflect half of P1 current HP');
      assert.equal(p2.hp, p2HpBeforeSuper, 'Reflected Attack Super must deal 0 HP damage to enemy');
      assert.equal(battle.solo.mirrorBarrierHp, expectedGain, 'Reflected Attack Super must leave Mirror Barrier intact');

      // 3b) 1-HP Attack Super into Mirror Barrier stays non-lethal (1 HP) and preserves 1-HP clutch shield
      p1.hp = 1;
      p1.shield = true;
      p1.energy = 3;
      assert.equal(triggerSuperMove(1, 'attack'), true);
      advance(1650);
      assert.equal(p1.hp, 1, 'Mirror Barrier reflect must remain non-lethal at 1 HP');
      assert.equal(p1.shield, true, 'Mirror Barrier reflect must never consume 1-HP clutch shield');

      // 3c) Invuln-window Attack Super into Mirror Barrier blocks recoil, keeps barrier intact & does NOT emit shatter shockring
      vfxEffects.length = 0;
      p1.hp = 1000;
      p1.invulnUntil = performance.now() + 2500;
      p1.energy = 3;
      assert.equal(triggerSuperMove(1, 'attack'), true);
      advance(1650);
      assert.equal(p1.hp, 1000, 'Invuln window must block Mirror Barrier recoil');
      assert.equal(battle.solo.mirrorBarrierHp, expectedGain, 'Invuln-blocked Super must leave Mirror Barrier intact');
      assert.equal(
        vfxEffects.some(e => e.type === 'shockring' && e.color === '#7dd3fc'),
        false,
        'Invuln-blocked Super against intact Mirror Barrier must not emit shatter shockring'
      );
      p1.invulnUntil = 0;

      // 4) Normal attack chips Mirror Barrier BEFORE enemy DEF (so high DEF never stretches break count)
      p2.stats = { ...p2.stats, def: 50 };
      const p2HpBeforeChip = p2.hp;
      applyDamage(p2, 200, false, 1, '');
      assert.equal(p2.hp, p2HpBeforeChip, 'Normal attack absorbed by Mirror Barrier must leave P2 HP unchanged');
      assert.equal(battle.solo.mirrorBarrierHp, expectedGain - 200, 'Normal attack must chip pre-DEF full 200 off Mirror Barrier even with 50% enemy DEF');

      // 4b) Overflow after shattering Mirror Barrier still respects enemy DEF (50% of 160 overflow = 80 HP)
      battle.solo.mirrorBarrierHp = 100;
      const p2HpBeforeOverflow = p2.hp;
      applyDamage(p2, 260, false, 1, '');
      assert.equal(battle.solo.mirrorBarrierHp, 0);
      assert.equal(p2.hp, p2HpBeforeOverflow - 80, 'Overflow damage after shattering barrier must apply enemy 50% DEF (160 -> 80)');

      // 5) Shattering normal attack via handleAnswer carries overflow damage into P2 HP and clears HUD readout
      battle.solo.mirrorBarrierHp = 50;
      p2.stats = { ...p2.stats, def: 0 };
      const p2HpBeforeBreak = p2.hp;
      p1.currentQ = { word: TEST_WORDS[1], choices: ['香蕉', '蘋果', '貓', '狗'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(400);
      assert.equal(battle.solo.mirrorBarrierHp, 0, 'Shattering hit must reduce Mirror Barrier to 0');
      assert.ok(p2.hp < p2HpBeforeBreak, 'Overflow damage after shattering Mirror Barrier must hit P2 HP');
      assert.equal(el('hp-text-p2').textContent.includes('·'), false, 'Shattered Mirror Barrier must clear HUD readout');

      // 5b) Regression: 20ms fast-[Q] after answering against tiny residual Mirror Barrier must NOT ghost-reflect once in-flight normal hit shatters barrier
      battle.solo.mirrorBarrierHp = 40;
      p1.hp = 1600;
      p1.energy = 2; // answering brings energy to 3 synchronously, while normal hit lands at ~65ms
      p2.hp = 2000;
      p1.currentQ = { word: TEST_WORDS[2], choices: ['貓', '蘋果', '香蕉', '狗'], correctIdx: 0, answered: false };
      handleAnswer(1, 0, null);
      advance(20);
      assert.equal(battle.solo.mirrorBarrierHp, 40, 'In-flight normal hit has not landed yet at t=20ms');
      assert.equal(triggerSuperMove(1, 'attack'), true, 'Fast [Q] at t=20ms should cast Super');
      advance(1700);
      assert.equal(battle.solo.mirrorBarrierHp, 0, 'In-flight normal hit must shatter residual Mirror Barrier');
      assert.equal(p1.hp, 1600, 'Fast [Q] after in-flight shatter must NOT suffer ghost Mirror Barrier reflection');
      assert.ok(p2.hp < 1800, 'Attack Super must deal full damage after in-flight normal hit shattered barrier');

      // 6) Heal Crit (1.5x) grants 2x crit heal & repeat Heal Super stacks additively up to strict 3 * opp.maxHp cap
      Math.random = () => 0.01; // force 10% Heal Crit (1.5x mag)
      const critHeal = Math.round(p1.stats.mag * 1.5);
      p1.hp = 1000;
      p1.energy = 3;
      assert.equal(triggerSuperMove(1, 'heal'), true);
      advance(1500);
      assert.equal(battle.solo.mirrorBarrierHp, critHeal * 2, 'First Heal Crit must grant 2x crit heal amount');

      // Second Heal Crit stacks additively
      p1.energy = 3;
      assert.equal(triggerSuperMove(1, 'heal'), true);
      advance(1500);
      assert.equal(battle.solo.mirrorBarrierHp, Math.min(p2.maxHp * 3, critHeal * 4), 'Repeat Heal Super must stack additively');

      // Strict 3 * opp.maxHp cap holds even when a single 2 * healAmt exceeds 3 * opp.maxHp
      battle.solo.mirrorBarrierHp = 0;
      const origMaxHp = p2.maxHp;
      p2.maxHp = 200; // cap = 600, whereas critHeal * 2 > 600
      p2.hp = 200;
      p1.energy = 3;
      assert.equal(triggerSuperMove(1, 'heal'), true);
      advance(1500);
      assert.equal(battle.solo.mirrorBarrierHp, 600, 'Single oversized Heal Super must strictly obey 3 * opp.maxHp cap');
      p2.maxHp = origMaxHp;

      // 7) Floor transition cleanly resets mirrorBarrierHp to 0
      p2.hp = 0;
      advanceSoloStage();
      advance(1500);
      assert.equal(battle.solo.mirrorBarrierHp, 0, 'Advancing to the next Endless floor must reset mirrorBarrierHp to 0');
    } finally {
      Math.random = origRandom;
    }
  });
});

test('tap_rush: Attack Super opens 3.5s rapid-tap window dealing fixed damage per tap and clears on expiry or KO', () => {
  const floor6 = generateEndlessFloor(6, { specialtyId: 'tap_rush' });
  assert.equal(floor6.specialtyId, 'tap_rush');
  assert.equal(calcTapRushTapDmg(), ENDLESS_TAP_RUSH_FIXED_DMG);
  assert.equal(calcTapRushOpeningDmg(500), 200);

  withBattleHarness({ playMode: 'endless', floor: 6, specialtyId: 'tap_rush' }, ({ battle, p1, p2, advance }) => {
    assert.equal(battle.solo.specialtyId, 'tap_rush');
    p2.stats.def = 40; // Even with 40% DEF, each tap must deal fixed ENDLESS_TAP_RUSH_FIXED_DMG
    p2.maxHp = 2000;
    p2.hp = 2000;
    p1.energy = 3;

    // 1) Attack Super deals 40% opening hit and opens Tap Rush window
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1300);
    assert.equal(battle.tapRush.active, true, 'Tap Rush must become active after Attack Super hits');
    assert.equal(battle.superFreeze, true, 'Question timers must stay frozen during Tap Rush');
    const hpAfterOpening = p2.hp;
    assert.ok(hpAfterOpening < 2000 && hpAfterOpening > 1200);
    assert.equal(document.getElementById('tap-rush-overlay').classList.contains('hidden'), false);

    // 2) Each tap deals exact fixed damage ignoring DEF
    assert.equal(handleTapRushHit(), true);
    assert.equal(p2.hp, hpAfterOpening - ENDLESS_TAP_RUSH_FIXED_DMG);
    assert.equal(battle.tapRush.hits, 1);
    assert.equal(battle.tapRush.totalDmg, ENDLESS_TAP_RUSH_FIXED_DMG);
    assert.equal(document.getElementById('tap-rush-hits').textContent, '1 連擊');
    assert.equal(document.getElementById('tap-rush-dmg').textContent, `${ENDLESS_TAP_RUSH_FIXED_DMG} 傷`);

    assert.equal(handleTapRushHit(), true);
    assert.equal(p2.hp, hpAfterOpening - ENDLESS_TAP_RUSH_FIXED_DMG * 2);
    assert.equal(battle.tapRush.hits, 2);

    // 3) Window ends cleanly after ENDLESS_TAP_RUSH_DURATION_MS
    advance(ENDLESS_TAP_RUSH_DURATION_MS + 50);
    assert.equal(battle.tapRush.active, false);
    assert.equal(battle.superFreeze, false);
    assert.equal(document.getElementById('tap-rush-overlay').classList.contains('hidden'), true);

    // 4) Tapping outside active window is a no-op
    assert.equal(handleTapRushHit(), false);

    // 5) Mid-rush KO ends Tap Rush immediately and advances floor
    p2.hp = 500;
    p1.energy = 3;
    assert.equal(triggerSuperMove(1, 'attack'), true);
    advance(1300);
    assert.equal(battle.tapRush.active, true);
    p2.hp = ENDLESS_TAP_RUSH_FIXED_DMG;
    assert.equal(handleTapRushHit(), true);
    assert.equal(battle.tapRush.active, false, 'Killing monster mid-rush must close Tap Rush immediately');
    assert.equal(document.getElementById('tap-rush-overlay').classList.contains('hidden'), true);
    endTapRush(battle);
  });
});

test('10-floor Awakening milestone grants P1 persistent battle aura, evolved ultimate name & VFX, and cleans up on exit', () => {
  // 1) Evolved super name helper across style1/style2 & evoTier 0..2
  const blazeHero = HEROES.find(h => h.id === 'blaze');
  assert.equal(getHeroEvolvedSuperName(blazeHero, 'style1', 0), '爆炎連擊拳');
  assert.equal(getHeroEvolvedSuperName(blazeHero, 'style1', 1), '蒼炎爆裂拳');
  assert.equal(getHeroEvolvedSuperName(blazeHero, 'style1', 2), '紅蓮・天翔拳');
  assert.equal(getHeroEvolvedSuperName(blazeHero, 'style2', 1), '超頻爆炎拳');

  // 2) Effective aura tier helper: explicit auraTier or stacked offensive blessings
  assert.equal(getEffectiveEndlessAuraTier({ atkBonus: 0, ultBonus: 0, auraTier: 0 }), 0);
  assert.equal(getEffectiveEndlessAuraTier({ atkBonus: 0.30, ultBonus: 0, auraTier: 0 }), 1);
  assert.equal(getEffectiveEndlessAuraTier({ atkBonus: 0, ultBonus: 0.50, auraTier: 0 }), 1);
  assert.equal(getEffectiveEndlessAuraTier({ atkBonus: 0, ultBonus: 0, auraTier: 2 }), 2);

  // 3) F10 Boss clear presents ENDLESS_MILESTONE_BLESSINGS; picking aura_ult evolves P1 aura + super button + VFX
  withBattleHarness({ playMode: 'endless', floor: 10 }, ({ battle, p2, el, advance }) => {
    battle.solo.blessings = { atkBonus: 0, ultBonus: 0, maxHints: 2, auraTier: 0, ultEvoTier: 0 };
    p2.hp = 0;
    advanceSoloStage();
    advance(1200); // opens blessing overlay at 1150ms

    const btns = el('endless-blessing-choices').querySelectorAll('.blessing-choice-btn');
    assert.equal(btns.length, ENDLESS_MILESTONE_BLESSINGS.length);
    assert.deepEqual(
      btns.map(b => b.dataset.blessing),
      ['aura_atk', 'aura_ult'],
      'F10 milestone must present aura_atk and aura_ult awakening choices'
    );

    const ultBtn = btns.find(b => b.dataset.blessing === 'aura_ult');
    ultBtn.onclick();
    assert.equal(battle.solo.blessings.auraTier, 1);
    assert.equal(battle.solo.blessings.ultEvoTier, 1);
    assert.equal(el('fighter-p1').classList.contains('player-aura-1'), true, 'P1 must gain .player-aura-1 immediately');
    assert.match(el('btn-super-atk-p1').textContent, /蒼炎爆裂拳/, 'P1 super button must display evolved ultimate name');

    // Persists across floor transition to F11
    advance(1000);
    assert.equal(el('fighter-p1').classList.contains('player-aura-1'), true, 'P1 aura class must persist into F11');

    // Evolved VFX emits extra finisher layers beyond base superTier 0
    vfxEffects.length = 0;
    spawnAttackVfx(1, '#f97316', '#facc15', true, 'fire', 1, 0, 0);
    const baseCount = vfxEffects.length;
    vfxEffects.length = 0;
    spawnAttackVfx(1, '#f97316', '#facc15', true, 'fire', 1, 0, 1);
    const evoCount = vfxEffects.length;
    assert.ok(evoCount > baseCount, `Evolved Ultimate VFX (${evoCount}) must emit extra layers beyond base (${baseCount})`);

    // Cleanup removes player-aura classes
    cleanupBattleResources();
    assert.equal(el('fighter-p1').classList.contains('player-aura-1'), false, 'cleanupBattleResources must clear player-aura-1');
  });
});

test('Endless jump-start floor: starts at configured floor, activates superTier, and tallies only cleared floors', () => {
  withBattleHarness({}, ({ el, advance }) => {
    ctx.state.endlessRecord = { bestFloor: 0, totalFloors: 0, bestRunWords: 0 };
    ctx.state.policy.endlessStartFloor = 16;

    // 1) Start at F16 and lose immediately without clearing F16
    startBattle('endless');
    const b1 = ctx.battle;
    assert.equal(b1.solo.startFloor, 16);
    assert.equal(b1.solo.floor, 16);
    assert.equal(b1.solo.stageIdx, 15);
    assert.equal(b1.solo.superTier, 1, 'F16 jump-start must activate superTier 1 immediately');
    assert.match(el('hud-mode-badge').textContent, /第 16 層/);
    if (b1.solo.specialtyId === 'blood_pact') {
      assert.ok(b1.solo.bloodPactX >= 6 && b1.solo.bloodPactCost > 0, 'blood_pact on starting floor must initialize cost');
    }

    finishBattle(2);
    assert.equal(ctx.state.endlessRecord.bestFloor, 0, 'Losing on jump-start floor must not grant bestFloor');
    assert.equal(ctx.state.endlessRecord.totalFloors, 0, 'Losing on jump-start floor must not add skipped floors to totalFloors');
    assert.match(el('res-grid').innerHTML, /第 16 層起 · 止步第 16 層/);

    // 2) Start at F16, clear F16 -> enter F17, then cash out early
    startBattle('endless');
    const b2 = ctx.battle;
    b2.active = true;
    advanceSoloStage();
    assert.equal(b2.solo.clearedFloors, 16);
    assert.equal(b2.solo.runClearedCount, 1);
    advance(1500);
    assert.equal(b2.solo.floor, 17);

    finishBattle(1, { earlyCashOut: true });
    assert.equal(ctx.state.endlessRecord.bestFloor, 16, 'Clearing F16 updates bestFloor to 16');
    assert.equal(ctx.state.endlessRecord.totalFloors, 1, 'totalFloors must add only actual cleared count (1), never skipped floors');
    assert.match(el('res-grid').innerHTML, /第 16 層起 · 突破 1 層（抵達第 17 層）/);

    ctx.state.policy.endlessStartFloor = 1;
    cleanupBattleResources();
  });
});

test('Setup UI: index.html and js/ui-setup.js wire all Endless jump-start floor presets', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const setupJs = fs.readFileSync(path.join(ROOT, 'js/ui-setup.js'), 'utf8');
  assert.match(html, /id="setup-endless-floor-wrap"/);
  assert.match(html, /id="setup-endless-floor"/);
  for (const f of [1, 6, 11, 16, 21]) {
    assert.match(html, new RegExp(`data-val="${f}">第 ${f} 層</button>`), `index.html must include 第 ${f} 層 pill`);
  }
  assert.match(setupJs, /setup-endless-floor-wrap/);
  assert.match(setupJs, /syncPillGroup\('setup-endless-floor'/);
  assert.match(setupJs, /sanitizeEndlessStartFloor/);
});

test('Endless Enemy ATB: fills in battleTick, pauses during memory card/superFreeze, strikes P1 at 100%, and resets on cleanup', () => {
  withBattleHarness({}, ({ el, advance }) => {
    ctx.state.policy.endlessStartFloor = 1;
    startBattle('endless');
    const b = ctx.battle;
    const p1 = b.players[1];
    assert.ok(b.solo.atb?.enabled, 'Endless battle must initialize solo.atb');
    assert.equal(el('enemy-atb-wrap').classList.contains('hidden'), false, '#enemy-atb-wrap must be visible in Endless');

    // Activate battle and ensure P1 has an unanswered question
    b.active = true;
    p1.lockUntil = 0;
    p1.currentQ = { answered: false, word: { en: 'apple', zh: '蘋果' }, choices: [] };

    // Paused during memory card (awaitingContinue)
    b.solo.awaitingContinue = true;
    b.lastTick = performance.now() - 100;
    battleTick();
    assert.equal(b.solo.atb.progress, 0, 'ATB must not advance while awaitingContinue (memory card)');
    b.solo.awaitingContinue = false;

    // Paused during superFreeze
    b.superFreeze = true;
    b.lastTick = performance.now() - 100;
    battleTick();
    assert.equal(b.solo.atb.progress, 0, 'ATB must not advance during superFreeze');
    b.superFreeze = false;

    // Advances cleanly when active and triggers strike at 100%
    const hpBefore = p1.hp;
    b.solo.atb.progress = 0.99;
    b.lastTick = performance.now() - 100;
    battleTick();
    advance(600); // flush impactDelay timer
    assert.equal(b.solo.atb.strikes, 1, 'ATB must record 1 strike on reaching 100%');
    assert.ok(p1.hp < hpBefore, `ATB strike must damage P1 (before=${hpBefore}, after=${p1.hp})`);

    // Race-condition regression: pending atb-strike must NOT land if superFreeze or awaitingContinue begins before impact
    const hpBeforeRace = p1.hp;
    b.solo.atb.progress = 0.99;
    b.lastTick = performance.now() - 100;
    battleTick();
    b.superFreeze = true;
    advance(600);
    assert.equal(p1.hp, hpBeforeRace, 'Pending atb-strike must abort if superFreeze begins before impact');
    b.superFreeze = false;

    b.solo.atb.progress = 0.99;
    b.lastTick = performance.now() - 100;
    battleTick();
    b.solo.awaitingContinue = true;
    advance(600);
    assert.equal(p1.hp, hpBeforeRace, 'Pending atb-strike must abort if awaitingContinue (memory card) begins before impact');
    b.solo.awaitingContinue = false;

    // Cleanup hides #enemy-atb-wrap
    cleanupBattleResources();
    assert.equal(el('enemy-atb-wrap').classList.contains('hidden'), true, 'cleanupBattleResources must hide #enemy-atb-wrap');
  });
});
