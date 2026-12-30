import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYER_MAX_LEVEL,
  getPlayerLevelReqXp,
  calcPlayerLevelState,
  calcHeroMasteryState,
  getPlayerLevelPerks,
  resolveWordbankXpWeight,
  resolveWordbankShortLabel,
  calcEndlessRunXp,
  getStudentProgression,
  awardPlayerXp,
  getDailyWbXpSpent,
  createDefaultEndlessHall,
  sanitizeEndlessHall,
  calcEndlessScore,
  isEndlessStandardRun,
  getEndlessHallSnapshot,
  evaluateEndlessHallQualification,
  recordEndlessHallEntry,
  getNextHallTarget,
  getChampionShadowConfig,
  saveEndlessCheckpoint,
  getEndlessCheckpoint,
  clearEndlessCheckpoint,
  sanitizeEndlessCheckpoints
} from '../../js/endless-meta.js';
import { ctx, loadState, saveState, STORAGE_KEY } from '../../js/state.js';
import { applyChampionShadowToFloor, commitEndlessHallFromResult } from '../../js/battle.js';
import { renderHomeShowcase } from '../../js/ui-home.js';
import { renderP1LevelStrip, renderEndlessSetupPanel } from '../../js/ui-setup.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); }
  };
}

function createFakeEl(id = '') {
  return {
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    className: '',
    dataset: {},
    style: { setProperty() {} },
    classList: {
      _set: new Set(),
      add(...cls) { cls.forEach(c => this._set.add(c)); },
      remove(...cls) { cls.forEach(c => this._set.delete(c)); },
      toggle(c, force) {
        if (force === undefined) {
          if (this._set.has(c)) this._set.delete(c); else this._set.add(c);
        } else if (force) this._set.add(c);
        else this._set.delete(c);
      },
      contains(c) { return this._set.has(c); }
    },
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener: () => {}
  };
}

test('Dual-track leveling: first-run level up, bounded perks, and hero mastery tiers', () => {
  assert.equal(getPlayerLevelReqXp(1), 40);
  assert.equal(getPlayerLevelReqXp(2), 75);

  const lv1 = calcPlayerLevelState(0);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.curXp, 0);
  assert.equal(lv1.nextReq, 40);

  const lv2 = calcPlayerLevelState(45);
  assert.equal(lv2.level, 2);
  assert.equal(lv2.curXp, 5);
  assert.equal(lv2.nextReq, 75);

  const lvMax = calcPlayerLevelState(999999);
  assert.equal(lvMax.level, PLAYER_MAX_LEVEL);
  assert.equal(lvMax.isMax, true);
  assert.equal(lvMax.pct, 100);

  assert.equal(calcHeroMasteryState(0).tier, 1);
  assert.equal(calcHeroMasteryState(35).tier, 2);
  assert.equal(calcHeroMasteryState(95).tier, 3);
  assert.equal(calcHeroMasteryState(190).tier, 4);
  assert.equal(calcHeroMasteryState(340).tier, 5);

  const p1 = getPlayerLevelPerks(1, 1);
  assert.equal(p1.extraHints, 0);
  assert.equal(p1.blessingChoices, 2);
  assert.equal(p1.extraHealPct, 0);
  assert.equal(p1.baseAuraTier, 0);
  assert.equal(p1.baseUltEvoTier, 0);

  const p5 = getPlayerLevelPerks(5, 2);
  assert.equal(p5.extraHints, 1);
  assert.equal(p5.blessingChoices, 3);
  assert.equal(p5.extraHealPct, 0);
  assert.equal(p5.baseAuraTier, 1);

  const p15 = getPlayerLevelPerks(15, 5);
  assert.equal(p15.extraHints, 1);
  assert.equal(p15.blessingChoices, 3);
  assert.equal(p15.extraHealPct, 0.05);
  assert.equal(p15.baseAuraTier, 3);
  assert.equal(p15.baseUltEvoTier, 2);
});

test('XP calculation rewards defeats, high-tier banks, wrong review, and applies daily soft cap', () => {
  const zero = calcEndlessRunXp({ correct: 0, runClearedCount: 0 });
  assert.equal(zero.earnedXp, 0);

  const defeatWithCorrect = calcEndlessRunXp({ correct: 4, runClearedCount: 0, revengeHits: 1 });
  assert.ok(defeatWithCorrect.earnedXp >= 24, 'losing run with correct answers still earns XP');

  const base = calcEndlessRunXp({ correct: 10, runClearedCount: 3, bossClears: 0, wbTierWeight: 1.0 });
  const hard = calcEndlessRunXp({ correct: 10, runClearedCount: 3, bossClears: 0, wbTierWeight: 1.2 });
  assert.ok(hard.earnedXp > base.earnedXp, 'higher difficulty bank yields bonus XP');

  const capped = calcEndlessRunXp({ correct: 10, runClearedCount: 3, wbTierWeight: 1.0, dailyWbXpBefore: 300 });
  assert.equal(capped.softCapped, true);
  assert.ok(capped.earnedXp < base.earnedXp, 'over-cap bank scales down to prevent mindless grinding');

  assert.equal(resolveWordbankXpWeight([{ grade: '小六' }]), 1.2);
  assert.equal(resolveWordbankXpWeight([{ isWeakVirtual: true }]), 1.2);
  assert.equal(resolveWordbankXpWeight([{ grade: '小三' }]), 1.0);
  assert.equal(resolveWordbankShortLabel([{ grade: '小四' }]), '小四');
  assert.equal(resolveWordbankShortLabel([{ kind: 'math', mathMode: 'zhuyin' }]), '注音');
  assert.equal(resolveWordbankShortLabel([{ grade: '小三' }, { grade: '小四' }]), '多題庫');
});

test('awardPlayerXp tracks independent per-kid level, hero mastery, and personal bestFloor', () => {
  const state = { studentStats: {} };
  const dateKey = '2026-12-30';
  const xp1 = calcEndlessRunXp({ correct: 10, runClearedCount: 2, bossClears: 0 });
  const res1 = awardPlayerXp(state, {
    playerName: '弟弟',
    heroId: 'volt',
    xpResult: xp1,
    wbKey: 'wb-star-3',
    clearedFloors: 2,
    isStandard: true,
    dateKey
  });
  assert.equal(res1.leveledUp, true);
  assert.equal(res1.newLevel, 2);
  assert.equal(res1.personalBestFloorBroken, true);
  assert.equal(res1.newBestFloor, 2);
  assert.equal(getDailyWbXpSpent(state.studentStats, '弟弟', 'wb-star-3', dateKey), xp1.earnedXp);

  // Separate kid starts fresh without interference
  const progSis = getStudentProgression(state.studentStats, '姊姊', 'frost');
  assert.equal(progSis.levelState.level, 1);
  assert.equal(progSis.bestFloor, 0);

  // Zakk easter egg name is skipped for normal XP
  assert.equal(awardPlayerXp(state, { playerName: 'zakk', heroId: 'blaze', xpResult: xp1, dateKey }), null);
});

test('Hall of Fame 2.0: fair ranking, dedup per player, daily reset, jump-start separation, and zakk isolation', () => {
  const state = { endlessHall: createDefaultEndlessHall() };
  const day1 = '2026-12-30';
  const day2 = '2026-12-31';

  const score1 = calcEndlessScore({ runClearedCount: 10, bossClears: 2, maxCombo: 12, correct: 45, speedCrits: 6 });
  const r1 = recordEndlessHallEntry(state, {
    name: '小明',
    heroId: 'blaze',
    gender: 'm',
    reachedFloor: 10,
    runClearedCount: 10,
    startFloor: 1,
    score: score1,
    maxCombo: 12,
    correct: 45,
    wbTag: '小四',
    level: 6
  }, day1);
  assert.equal(r1.saved, true);
  assert.equal(r1.isNewChampion, true);
  assert.equal(r1.floorRank, 1);
  assert.equal(r1.dailyRank, 1);
  assert.equal(r1.isNewHeroChamp, true);

  // Same player posting a lower run must NOT qualify as a new board rank or duplicate their name
  const worseQual = evaluateEndlessHallQualification(state.endlessHall, {
    name: '小明',
    heroId: 'blaze',
    gender: 'm',
    reachedFloor: 4,
    runClearedCount: 4,
    startFloor: 1,
    score: 4500,
    maxCombo: 6,
    correct: 15,
    wbTag: '小四',
    level: 7
  }, day1);
  assert.equal(worseQual.qualifies, false, 'worse run by existing champion must not trigger false rank popup');
  assert.equal(worseQual.floorRank, 0);
  assert.equal(worseQual.dailyRank, 0);
  assert.equal(worseQual.comboRank, 0);

  recordEndlessHallEntry(state, {
    name: '小明',
    heroId: 'blaze',
    gender: 'm',
    reachedFloor: 4,
    runClearedCount: 4,
    startFloor: 1,
    score: 4500,
    maxCombo: 6,
    correct: 15,
    wbTag: '小四',
    level: 7
  }, day1);
  const snap1 = getEndlessHallSnapshot(state.endlessHall, day1);
  assert.equal(snap1.topFloors.length, 1);
  assert.equal(snap1.topFloors[0].reachedFloor, 10);

  // Jump-start from Floor 21 clearing only 1 floor does NOT qualify for floor board
  const jumpFail = evaluateEndlessHallQualification(state.endlessHall, {
    name: '偷吃步',
    heroId: 'nova',
    reachedFloor: 21,
    runClearedCount: 1,
    startFloor: 21,
    score: 1200,
    maxCombo: 3,
    correct: 5
  }, day1);
  assert.equal(jumpFail.qualifies, false);

  // Jump-start clearing 5 floors ranks by runClearedCount (5) BELOW standard Floor 10
  const jumpOk = recordEndlessHallEntry(state, {
    name: '空降王',
    heroId: 'nova',
    reachedFloor: 25,
    runClearedCount: 5,
    startFloor: 21,
    score: 6000,
    maxCombo: 6,
    correct: 20
  }, day1);
  assert.equal(jumpOk.saved, true);
  assert.equal(jumpOk.jumpStart, true);
  const snapJump = getEndlessHallSnapshot(state.endlessHall, day1);
  assert.equal(snapJump.topFloors[0].name, '小明', 'standard F1 run beats jump-start');
  assert.equal(snapJump.topFloors[1].name, '空降王');
  assert.equal(snapJump.champion.name, '小明');

  // Zakk easter egg goes strictly to zakkHall, never polluting topFloors
  const zakkRes = recordEndlessHallEntry(state, {
    name: 'zakk',
    heroId: 'zakk_mecha',
    reachedFloor: 30,
    runClearedCount: 30,
    startFloor: 1,
    score: 40000,
    maxCombo: 25,
    isZakk: true
  }, day1);
  assert.equal(zakkRes.isZakk, true);
  assert.equal(getEndlessHallSnapshot(state.endlessHall, day1).topFloors.some(e => e.name === 'zakk'), false);
  assert.equal(getEndlessHallSnapshot(state.endlessHall, day1).zakkHall.length, 1);

  // Next day automatically clears dailyEntries while preserving permanent topFloors
  const snapDay2 = getEndlessHallSnapshot(state.endlessHall, day2);
  assert.equal(snapDay2.dailyEntries.length, 0);
  assert.equal(snapDay2.topFloors.length, 2);

  // Rival target and Champion Shadow (F10 champion shifts shadow to F11 to avoid F10 Mecha Dragon collision)
  const target = getNextHallTarget(state.endlessHall, 8, '小美', day2);
  assert.equal(target.name, '小明');
  assert.equal(target.diff, 2);

  assert.equal(getChampionShadowConfig(state.endlessHall, 10, '小美', day2), null, 'F10 is reserved for Mecha Dragon');
  const shadow = getChampionShadowConfig(state.endlessHall, 11, '小美', day2);
  assert.ok(shadow);
  assert.equal(shadow.name, '小明');
  assert.equal(shadow.heroId, 'blaze');
  assert.equal(shadow.shadowFloor, 11);
  assert.equal(shadow.isSelfShadow, false);
  assert.equal(getChampionShadowConfig(state.endlessHall, 9, '小美', day2), null);

  const decorated = applyChampionShadowToFloor({ floor: 11, heroId: 'frost', gender: 'f', isHiddenDragon: false }, state.endlessHall, '小美');
  assert.equal(decorated.heroId, 'blaze');
  assert.equal(decorated.mutationId, 'golden');
  assert.equal(decorated.championShadow.name, '小明');

  // Hidden dragon boss is never overwritten by Champion Shadow
  const dragon = applyChampionShadowToFloor({ floor: 10, heroId: 'zakk_mecha', isHiddenDragon: true }, state.endlessHall, '小美');
  assert.equal(dragon.heroId, 'zakk_mecha');
  assert.equal(dragon.championShadow, undefined);

  assert.equal(isEndlessStandardRun({ startFloor: 1, maxHp: 2000, p1DmgMult: 1, isZakk: false }), true);
  assert.equal(isEndlessStandardRun({ startFloor: 6, maxHp: 2000, p1DmgMult: 1, isZakk: false }), false);
  assert.equal(isEndlessStandardRun({ startFloor: 1, maxHp: 3000, p1DmgMult: 1, isZakk: false }), false);
});

test('Cross-day checkpoints isolate per player, preserve anti-cheat & pendingBlessingFloor, skip zakk, and expire stale entries', () => {
  const state = { endlessCheckpoints: {} };
  const now = 1_750_000_000_000;
  saveEndlessCheckpoint(state, '小明', {
    heroId: 'volt',
    gender: 'm',
    nextFloor: 6,
    startFloor: 1,
    clearedFloors: 5,
    runClearedCount: 5,
    pendingBlessingFloor: 5,
    overtakenNames: ['舊冠軍'],
    p1DmgMult: 2,
    hp: 1500,
    maxHp: 2000,
    blessings: { atkBonus: 0.15, ultBonus: 0, maxHints: 3, auraTier: 1, ultEvoTier: 0 }
  }, now);
  saveEndlessCheckpoint(state, '小美', {
    heroId: 'sylvia',
    gender: 'f',
    nextFloor: 3,
    startFloor: 1,
    clearedFloors: 2,
    runClearedCount: 2,
    hp: 1800,
    maxHp: 2000
  }, now + 1000);
  assert.equal(saveEndlessCheckpoint(state, 'zakk', {
    heroId: 'zakk_mecha',
    nextFloor: 6,
    runClearedCount: 5,
    hp: 2000,
    maxHp: 2500
  }, now + 2000), null, 'zakk easter egg runs must not save checkpoints');

  const cpMing = getEndlessCheckpoint(state, '小明', now + 5000);
  const cpMei = getEndlessCheckpoint(state, '小美', now + 5000);
  assert.equal(cpMing.nextFloor, 6);
  assert.equal(cpMing.heroId, 'volt');
  assert.equal(cpMing.blessings.atkBonus, 0.15);
  assert.equal(cpMing.pendingBlessingFloor, 5);
  assert.deepEqual(cpMing.overtakenNames, ['舊冠軍']);
  assert.equal(cpMing.p1DmgMult, 2);
  assert.equal(cpMing.wasNonStandard, true, '2x damage multiplier must permanently flag run non-standard');
  assert.equal(cpMei.nextFloor, 3);
  assert.equal(cpMei.wasNonStandard, false);
  assert.equal(getEndlessCheckpoint(state, '', now + 5000), null);

  clearEndlessCheckpoint(state, '小明');
  assert.equal(getEndlessCheckpoint(state, '小明', now + 5000), null);
  assert.equal(getEndlessCheckpoint(state, '小美', now + 5000)?.nextFloor, 3);

  // Stale checkpoint (>30 days) is pruned
  const stalePruned = sanitizeEndlessCheckpoints(state.endlessCheckpoints, now + 40 * 24 * 60 * 60 * 1000);
  assert.deepEqual(stalePruned, {});
});

test('State persistence, UI renderers (Home/Setup), and result commit flow work cleanly', () => {
  const prevStorage = globalThis.localStorage;
  const prevDoc = globalThis.document;
  const prevState = ctx.state;
  const prevBattle = ctx.battle;
  const mem = createMemoryStorage();
  const els = new Map([
    ['home-showcase', createFakeEl('home-showcase')],
    ['p1-level-strip', createFakeEl('p1-level-strip')],
    ['solo-route-preview', createFakeEl('solo-route-preview')],
    ['res-grid', createFakeEl('res-grid')],
    ['toast', createFakeEl('toast')]
  ]);

  globalThis.localStorage = mem;
  globalThis.document = {
    getElementById: (id) => els.get(id) || null
  };

  try {
    const fresh = loadState();
    fresh.p1Name = '小宇';
    fresh.p1Hero = 'blaze';
    fresh.policy.playMode = 'endless';
    recordEndlessHallEntry(fresh, {
      name: '小宇',
      heroId: 'blaze',
      gender: 'm',
      reachedFloor: 8,
      runClearedCount: 8,
      startFloor: 1,
      score: 9200,
      maxCombo: 9,
      correct: 32,
      wbTag: '小四',
      level: 4
    }, '2026-12-30');
    saveEndlessCheckpoint(fresh, '小宇', {
      heroId: 'blaze',
      gender: 'm',
      nextFloor: 6,
      startFloor: 1,
      clearedFloors: 5,
      runClearedCount: 5,
      hp: 1600,
      maxHp: 2000
    });
    ctx.state = fresh;
    saveState();

    const reloaded = loadState();
    assert.ok(mem.getItem(STORAGE_KEY));
    assert.equal(reloaded.endlessHall.topFloors[0].name, '小宇');
    assert.equal(getEndlessCheckpoint(reloaded, '小宇')?.nextFloor, 6);

    // Home showcase renders clickable resume/throne pill
    renderHomeShowcase();
    assert.match(els.get('home-showcase').innerHTML, /btn-home-endless-pill/);
    assert.match(els.get('home-showcase').innerHTML, /續爬第 6 層/);

    // Setup renders P1 level strip + Hall of Fame + Resume Card
    renderP1LevelStrip();
    assert.match(els.get('p1-level-strip').innerHTML, /1 級/);
    renderEndlessSetupPanel();
    assert.match(els.get('solo-route-preview').innerHTML, /爬塔名人堂/);
    assert.match(els.get('solo-route-preview').innerHTML, /繼續第 6 層/);

    // Anonymous run can be committed via commitEndlessHallFromResult
    ctx.battle = {
      players: {
        1: { hero: { id: 'frost', short: '寒冰' }, gender: 'f', correct: 12, revengeHits: 1, stats: { zakkBuff: false } }
      },
      _endlessSummary: {
        dateKey: '2026-12-30',
        rawName: '',
        wbTag: '小四',
        wbWeight: 1,
        wbKey: 'wb-star-4',
        startFloor: 1,
        clearedFloors: 11,
        runClearedCount: 11,
        bossClears: 2,
        isZakk: false,
        isStandard: true,
        score: 12800,
        xpPreview: { earnedXp: 160, heroEarnedXp: 120 },
        xpAward: null,
        xpAwarded: false,
        hallCandidate: {
          name: '',
          heroId: 'frost',
          gender: 'f',
          reachedFloor: 11,
          runClearedCount: 11,
          startFloor: 1,
          score: 12800,
          maxCombo: 10,
          correct: 12,
          wbTag: '小四',
          level: 1,
          isZakk: false,
          maxHp: 2000,
          p1DmgMult: 1
        },
        hallQual: { qualifies: true, floorRank: 1 },
        hallCommitted: false,
        committedResult: null
      }
    };
    const committed = commitEndlessHallFromResult('小美', { silent: true });
    assert.equal(committed.saved, true);
    assert.equal(committed.isNewChampion, true);
    assert.equal(ctx.state.p1Name, '小美');
    assert.ok(ctx.state.studentStats['小美'].xp > 0);
    assert.equal(sanitizeEndlessHall(ctx.state.endlessHall).topFloors[0].name, '小美');

    // Anonymous run attempting to commit "zakk" must NOT write zakk into p1Name or normal XP
    ctx.state.p1Name = '';
    ctx.battle._endlessSummary.hallCommitted = false;
    ctx.battle._endlessSummary.xpAwarded = false;
    ctx.battle._endlessSummary.xpAward = null;
    commitEndlessHallFromResult('zakk', { silent: true });
    assert.equal(ctx.state.p1Name, '');
    assert.equal(ctx.state.studentStats['zakk'], undefined);
  } finally {
    globalThis.localStorage = prevStorage;
    globalThis.document = prevDoc;
    ctx.state = prevState;
    ctx.battle = prevBattle;
  }
});

test('Regression: enterEndlessFloor ensures battleTick loop starts when resuming from pendingBlessingFloor', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const hudSrc = fs.readFileSync(path.resolve('js/battle-hud.js'), 'utf8');
  const enterIdx = hudSrc.indexOf('function enterEndlessFloor(');
  const nextFnIdx = hudSrc.indexOf('export function showEndlessBlessingOverlay(', enterIdx);
  assert.ok(enterIdx > 0 && nextFnIdx > enterIdx);
  const enterBody = hudSrc.slice(enterIdx, nextFnIdx);
  assert.match(enterBody, /if\s*\(!curBattle\.rafId\)\s*battleTick\(\)/, 'enterEndlessFloor must kick off battleTick() when resuming without runCountdown()');
});
