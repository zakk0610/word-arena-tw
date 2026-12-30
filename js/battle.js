/* ================= BATTLE ENGINE MODULE (LIFECYCLE & FACADE) ================= */
import { HEROES, getHero, resolveSoloEnemyHeroId, pickShonenTowerEnemyId, renderBattleHeroSvg, preloadHeroSprites, hydrateBattleSprites } from './heroes.js';
import { STYLE_COPY, getStageTheme, getStageSceneSvg } from './stages.js';
import { ctx, AI_TIERS, SOLO_STAGES, QTYPE_LABELS, CLONE_GHOST_IDS, CLONE_GHOST_SVG_IDS, ENDLESS_TAP_RUSH_DURATION_MS, ENDLESS_TAP_RUSH_FIXED_DMG, generateEndlessFloor, applyEndlessFloorStats, rollBossHiddenDragon, rollBossMirrorShield, getEndlessSuperTier, getEndlessMutation, getStudentProgression, getChampionShadowConfig, getEndlessCheckpoint, isEndlessStandardRun, initBossPhaseState, initCloneState, initEndlessAtbState, calcBloodPactX, calcBloodPactCost, sanitizeEndlessStartFloor, saveState, getHeroStats, getSelectedWb, allocateMatchId } from './state.js';
import { unlockAudio, SFX, BGM, cancelSpeech } from './audio.js';
import { clearVfx, resizeVfxCanvas, startVfxLoop, vfxEffects, vfxParticles } from './vfx.js';
import { $, escapeHtml, shuffle, showToast, showView } from './ui.js';
import { iconizeHtml, setUiText } from './ui-icons.js';
import {
  SHAKE_CLASSES,
  atkActiveUntil,
  scheduleBattleTimer,
  clearCountdownTimers,
  resetAttackAnims,
  restartAnimClass,
  cleanupBattleResources
} from './battle-timers.js';
import { nextQuestion, syncSoloQuizHeader, speakQuestionPrompt } from './battle-questions.js';
import { updateAllHud, updateTurnVisual, battleTick, scheduleAiMove, finishBattle, syncCloneDom, syncPlayerAuraDom, showEndlessBlessingOverlay } from './battle-hud.js';

export * from './battle-timers.js';
export * from './battle-questions.js';
export * from './battle-combat.js';
export * from './battle-hud.js';

export function createPlayerState(side, name, hero, stats, maxHp, baseTimeLimit, dmgMult, gender = 'm', bonusTime = 0, rawName = '') {
  const initialTimeLimit = baseTimeLimit > 0 ? baseTimeLimit + bonusTime : 0;
  return {
    side,
    name,
    rawName,
    hero,
    gender,
    stats,
    hp: maxHp,
    maxHp,
    hpStage: 1,
    shield: ctx.state.policy.shieldEnabled,
    energy: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    wrongList: [],
    reviewQueue: [],
    wordBag: [],
    recentEns: [],
    currentQ: null,
    baseTimeLimit: baseTimeLimit || 0,
    bonusTime: bonusTime || 0,
    timeLeft: initialTimeLimit,
    timeLimit: initialTimeLimit,
    dmgMult,
    lockUntil: 0,
    activePointerId: null,
    qStartTime: 0,
    qCount: 0,
    nextGoldenAt: 5 + Math.floor(Math.random() * 3),
    speedCrits: 0,
    luckyCrits: 0,
    goldenHits: 0,
    healCrits: 0,
    fastestMs: Infinity,
    revengeHits: 0,
    shieldClutched: false,
    awakened: false,
    invulnUntil: 0,
    hadLowHp: false
  };
}

const isValidWb = (w) => w && w.count > 0 && (w.mathModes.length > 0 || (w.clockModes && w.clockModes.length > 0) || w.words.length >= 4);

// Returns { wb1, wb2 } or null (after showing the reason) when the selected banks can't start a match
function validateSelectedWordbanks(state) {
  const isSingle = state.policy.playMode === 'ai' || state.policy.playMode === 'solo' || state.policy.playMode === 'endless';
  const useSplit = !isSingle && !!state.policy.splitWb;
  const wb1 = getSelectedWb(state.selectedWbIds);
  const wb2 = useSplit ? getSelectedWb(state.selectedWbIdsP2) : wb1;
  if (!wb1 || wb1.count === 0) {
    showToast(useSplit ? '⚠️ 請先幫 1P（左側）勾選至少 1 個題庫再開戰！' : '⚠️ 請先勾選至少 1 個題庫再開戰！');
    showView('setup');
    return null;
  }
  if (!isValidWb(wb1)) {
    showToast('⚠️ 所選題庫至少需要 4 個不同單字才能開戰！');
    return null;
  }
  if (useSplit && (!wb2 || wb2.count === 0)) {
    showToast('⚠️ 請先幫 2P（右側）勾選至少 1 個題庫再開戰！');
    showView('setup');
    return null;
  }
  if (useSplit && !isValidWb(wb2)) {
    showToast('⚠️ 2P（右側）所選題庫至少需要 4 個不同單字才能開戰！');
    return null;
  }
  return { wb1, wb2 };
}

export function buildSoloLineup(p1HeroId, hpScale, soloOpts) {
  const rivals = HEROES.map(h => h.id).filter(id => id !== p1HeroId);
  shuffle(rivals);
  if (soloOpts?.drillWords?.length) {
    return [{
      stage: 1,
      theme: 'ai-normal',
      hp: Math.max(400, soloOpts.drillWords.length * 200),
      counterDmg: 140,
      label: '錯題特訓',
      title: '錯題特訓',
      boss: false,
      isHiddenDragon: false,
      heroId: rivals[0] || 'frost',
      gender: Math.random() < 0.5 ? 'm' : 'f'
    }];
  }
  if (soloOpts?.retryFrom?.lineup?.length) {
    return soloOpts.retryFrom.lineup.map(st => ({ ...st }));
  }
  return SOLO_STAGES.map((st, idx) => {
    const isHiddenDragon = !!st.boss
      && soloOpts?.allowHiddenDragon !== false
      && rollBossHiddenDragon(typeof soloOpts?.dragonRoll === 'number' ? soloOpts.dragonRoll : Math.random());
    return {
      ...st,
      hp: Math.round(st.hp * hpScale),
      isHiddenDragon,
      heroId: isHiddenDragon ? 'zakk_mecha' : (rivals[idx % rivals.length] || 'frost'),
      gender: isHiddenDragon ? 'm' : (idx % 2 === 0 ? 'f' : 'm')
    };
  });
}

export function applyChampionShadowToFloor(floorCfg, hall, playerName = '') {
  if (!floorCfg || floorCfg.isHiddenDragon || floorCfg.heroId === 'zakk_mecha') return floorCfg;
  const champ = getChampionShadowConfig(hall, floorCfg.floor, playerName);
  if (!champ) return floorCfg;
  return {
    ...floorCfg,
    heroId: champ.heroId,
    gender: champ.gender,
    mutationId: 'golden',
    mutation: getEndlessMutation('golden'),
    championShadow: champ
  };
}

// Resolve heroes, genders, stats (incl. ZAKK mecha easter egg), names and stage theme for this match
function resolveMatchSetup(state, soloOpts = null) {
  const p = state.policy;
  const artStyle = p.artStyle === 'style2' ? 'style2' : 'style1';
  const isDrill = !!(soloOpts?.drillWords?.length);
  const isEndless = p.playMode === 'endless' && !isDrill;
  const isSolo = p.playMode === 'solo' || p.playMode === 'endless';
  const hpScale = (p.maxHp || 2000) / 2000;
  const cp = isEndless ? (soloOpts?.resumeCheckpoint || null) : null;
  const baseH1 = getHero(cp?.heroId || state.p1Hero, artStyle);
  const g1 = cp?.gender || state.p1Gender || baseH1.defaultGender || 'm';
  const aiTier = AI_TIERS[p.aiLevel] || AI_TIERS.normal;
  const rawName1 = (state.p1Name || '').trim();
  const rawName2 = (state.p2Name || '').trim();
  const s1 = getHeroStats(baseH1.id, rawName1);
  const mechaHero = getHero('zakk_mecha', artStyle);
  const h1 = s1.zakkBuff ? mechaHero : baseH1;

  if (isEndless) {
    const startFloor = cp ? Math.max(2, cp.nextFloor) : sanitizeEndlessStartFloor(p.endlessStartFloor);
    const rawFloor1 = generateEndlessFloor(startFloor, {
      p1HeroId: baseH1.id,
      hpScale,
      recentHeroIds: cp?.recentHeroIds || [],
      recentMutations: cp?.recentMutations || [],
      recentSpecialties: cp?.recentSpecialties || [],
      heroIds: HEROES.map(h => h.id)
    });
    const floor1 = applyChampionShadowToFloor(rawFloor1, state.endlessHall, rawName1);
    if (!floor1.championShadow) {
      floor1.towerEnemyId = pickShonenTowerEnemyId(floor1, { recentEnemyIds: [], recentBossIds: [] });
    }
    const h2 = getHero(floor1.championShadow ? floor1.heroId : resolveSoloEnemyHeroId(floor1, artStyle), artStyle);
    const g2 = floor1.championShadow
      ? (floor1.championShadow.gender || h2.defaultGender || 'm')
      : ((h2.isBoss || h2.isMob) ? 'm' : (floor1.gender || h2.defaultGender || 'f'));
    const s2 = applyEndlessFloorStats(getHeroStats(floor1.heroId, ''), floor1);
    const mut = floor1.mutation;
    const prefix = mut ? (artStyle === 'style2' ? mut.prefix2 : mut.prefix1) : '';
    const enemyShort = h2.id === 'zakk_mecha' ? (artStyle === 'style2' ? '機神' : '機甲龍王') : h2.short;
    const enemyName = floor1.championShadow
      ? `👑 冠軍幻影・${floor1.championShadow.name}`
      : (mut ? `${prefix}・${enemyShort}` : enemyShort);
    return {
      p,
      isSolo: true,
      isEndless: true,
      isDrill: false,
      soloLineup: [floor1],
      soloStartIdx: startFloor - 1,
      activeStage: floor1,
      artStyle,
      aiTier,
      stageTheme: floor1.theme,
      themeCfg: getStageTheme(floor1.theme, artStyle),
      h1, h2, g1, g2, s1, s2,
      rawName1,
      rawName2: '',
      name1: rawName1 || h1.short,
      name2: enemyName
    };
  }

  if (isSolo) {
    const soloLineup = buildSoloLineup(baseH1.id, hpScale, soloOpts);
    const startIdx = soloOpts?.retryFrom ? Math.min(soloLineup.length - 1, Math.max(0, soloOpts.retryFrom.stageIdx || 0)) : 0;
    const activeStage = soloLineup[startIdx];
    const h2 = getHero(isDrill ? activeStage.heroId : resolveSoloEnemyHeroId(activeStage, artStyle), artStyle);
    const g2 = (h2.isBoss || h2.isMob) ? 'm' : (activeStage.gender || h2.defaultGender || 'f');
    const s2 = getHeroStats(activeStage.heroId, '');
    const stageTheme = activeStage.theme;
    const bossDragonName = artStyle === 'style2' ? '機神' : '機甲龍王';
    return {
      p,
      isSolo: true,
      isEndless: false,
      isDrill,
      soloLineup,
      soloStartIdx: startIdx,
      activeStage,
      artStyle,
      aiTier,
      stageTheme,
      themeCfg: getStageTheme(stageTheme, artStyle),
      h1, h2, g1, g2, s1, s2,
      rawName1,
      rawName2: '',
      name1: rawName1 || h1.short,
      name2: (!isDrill && activeStage.boss) ? (h2.id === 'zakk_mecha' ? bossDragonName : (h2.id === 'oni_boss' ? '獄炎修羅' : '魔王')) : h2.short
    };
  }

  const baseH2 = getHero(state.p2Hero, artStyle);
  const g2 = state.p2Gender || baseH2.defaultGender || 'f';
  const stageTheme = p.playMode === 'ai' ? `ai-${p.aiLevel || 'normal'}` : 'pvp';
  const s2 = getHeroStats(baseH2.id, p.playMode === 'ai' ? '' : rawName2);
  const h2 = (p.playMode !== 'ai' && s2.zakkBuff) ? mechaHero : baseH2;
  return {
    p,
    isSolo: false,
    isEndless: false,
    isDrill: false,
    artStyle,
    aiTier,
    stageTheme,
    themeCfg: getStageTheme(stageTheme, artStyle),
    h1, h2, g1, g2, s1, s2,
    rawName1,
    rawName2,
    name1: rawName1 || h1.short,
    name2: p.playMode === 'ai' ? `${aiTier.label}級 AI` : (rawName2 || h2.short)
  };
}

function createBattleState(setup, wb1, wb2, soloOpts = null) {
  const { p, isSolo, isEndless, isDrill, h1, h2, g1, g2, s1, s2, rawName1, rawName2 } = setup;
  const hpScale = (p.maxHp || 2000) / 2000;
  const baseTime = isSolo ? (p.soloTimeLimit ?? 0) : (p.timeLimit || 0);
  const p1 = createPlayerState(1, setup.name1, h1, s1, Math.round(s1.hp * hpScale), baseTime, p.p1DmgMult, g1, p.p1BonusTime || 0, rawName1);
  const p2MaxHp = isSolo ? setup.activeStage.hp : Math.round(s2.hp * hpScale);
  const p2 = createPlayerState(2, setup.name2, h2, s2, p2MaxHp, baseTime, p.p2DmgMult, g2, p.p2BonusTime || 0, rawName2);
  if (isSolo) p2.shield = isEndless ? !!setup.activeStage?.hasShield : false;

  let solo = null;
  if (isEndless) {
    const floor1 = setup.activeStage;
    const cp = soloOpts?.resumeCheckpoint || null;
    const prog = getStudentProgression(ctx.state.studentStats, rawName1, h1.id);
    const perks = prog.perks;
    const startFloor = cp ? cp.startFloor : (floor1.floor || 1);
    const currentFloor = floor1.floor || 1;
    const baseMaxHints = Math.min(4, 2 + perks.extraHints);
    const blessings = cp
      ? {
          atkBonus: cp.blessings?.atkBonus || 0,
          ultBonus: cp.blessings?.ultBonus || 0,
          maxHints: Math.min(4, Math.max(baseMaxHints, cp.blessings?.maxHints || 2)),
          auraTier: Math.min(3, Math.max(perks.baseAuraTier, cp.blessings?.auraTier || 0)),
          ultEvoTier: Math.min(3, Math.max(perks.baseUltEvoTier, cp.blessings?.ultEvoTier || 0))
        }
      : {
          atkBonus: 0,
          ultBonus: 0,
          maxHints: baseMaxHints,
          auraTier: perks.baseAuraTier,
          ultEvoTier: perks.baseUltEvoTier
        };
    if (cp) {
      p1.hp = Math.max(1, Math.min(p1.maxHp, cp.hp));
      p1.shield = !!cp.shield;
      p1.correct = cp.correct || 0;
      p1.wrong = cp.wrong || 0;
      p1.maxCombo = cp.maxCombo || 0;
      p1.speedCrits = cp.speedCrits || 0;
      p1.goldenHits = cp.goldenHits || 0;
      p1.healCrits = cp.healCrits || 0;
      p1.revengeHits = cp.revengeHits || 0;
      if (cp.fastestMs && Number.isFinite(cp.fastestMs)) p1.fastestMs = cp.fastestMs;
      if (Array.isArray(cp.wrongList)) p1.wrongList = cp.wrongList.map(w => ({ ...w }));
    }
    const bossPhase = initBossPhaseState(floor1, p.superReq);
    const mirrorShieldHp = (bossPhase.enabled && bossPhase.activePhase === 'mirror_stance')
      ? 1
      : (rollBossMirrorShield(floor1, false) ? 1 : 0);
    const isBloodPact = floor1.specialtyId === 'blood_pact';
    const bloodPactEntryHp = isBloodPact ? Math.max(1, p1.hp) : 0;
    const bloodPactX = isBloodPact ? calcBloodPactX(floor1.hp, s2.def, p1.stats.atk, p1.dmgMult, blessings.atkBonus || 0) : 0;
    const bloodPactCost = isBloodPact ? calcBloodPactCost(bloodPactEntryHp, bloodPactX) : 0;
    solo = {
      isEndless: true,
      startFloor,
      floor: currentFloor,
      clearedFloors: cp ? cp.clearedFloors : 0,
      runClearedCount: cp ? cp.runClearedCount : 0,
      bossClears: cp ? (cp.bossClears || 0) : 0,
      champDefeated: cp ? !!cp.champDefeated : false,
      resumedFromCheckpoint: !!cp,
      wasNonStandard: !!(cp?.wasNonStandard || !isEndlessStandardRun({
        startFloor,
        maxHp: p.maxHp,
        p1DmgMult: p.p1DmgMult,
        isZakk: !!s1.zakkBuff
      })),
      pendingBlessingFloor: cp ? (cp.pendingBlessingFloor || 0) : 0,
      overtakenNames: new Set(Array.isArray(cp?.overtakenNames) ? cp.overtakenNames : []),
      levelPerks: perks,
      stageIdx: currentFloor - 1,
      totalStages: Infinity,
      isDrill: false,
      drillTotal: 0,
      drillRemaining: [],
      lineup: [floor1],
      currentFloorCfg: floor1,
      recentHeroIds: cp?.recentHeroIds?.length ? [...cp.recentHeroIds, floor1.heroId].slice(-3) : [floor1.heroId],
      recentTowerEnemyIds: (!floor1.boss && !floor1.championShadow && floor1.towerEnemyId) ? [floor1.towerEnemyId] : [],
      recentTowerBossIds: (floor1.boss && !floor1.isHiddenDragon && !floor1.championShadow && floor1.towerEnemyId) ? [floor1.towerEnemyId] : [],
      recentMutations: cp?.recentMutations?.length
        ? [...cp.recentMutations, ...(floor1.mutationId && floor1.mutationId !== 'void' ? [floor1.mutationId] : [])].slice(-2)
        : (floor1.mutationId && floor1.mutationId !== 'void' ? [floor1.mutationId] : []),
      recentSpecialties: cp?.recentSpecialties?.length
        ? [...cp.recentSpecialties, ...(floor1.specialtyId ? [floor1.specialtyId] : [])].slice(-2)
        : (floor1.specialtyId ? [floor1.specialtyId] : []),
      blessings,
      awaitingBlessing: false,
      phantomShield: !!floor1.phantomShield,
      mirrorShieldHp,
      mirrorBarrierHp: 0,
      mirrorJustBroke: false,
      superOverload: 0,
      superTier: getEndlessSuperTier(currentFloor),
      bossPhase,
      specialtyId: floor1.specialtyId || null,
      bloodPactX,
      bloodPactCost,
      bloodPactEntryHp,
      armorPlates: floor1.specialtyId === 'combo_armor' ? 3 : 0,
      undyingCoreIntact: floor1.specialtyId === 'undying_core',
      siphonCharge: floor1.specialtyId === 'energy_siphon' ? 1 : 0,
      siphonTick: 0,
      fullEnergyStall: 0,
      mistVeiled: false,
      clone: initCloneState(!!floor1.hasClone),
      evadeAttempts: 0,
      evadeStreak: 0,
      voltHits: 0,
      hintsLeft: blessings.maxHints,
      bossHits: 0,
      bossCharged: !!(bossPhase.enabled && bossPhase.activePhase === 'berserk_charge'),
      atb: initEndlessAtbState(floor1),
      awaitingContinue: false,
      stageAdvancing: false,
      seenWords: cp?.seenWords?.length ? new Set(cp.seenWords) : new Set()
    };
  } else if (isSolo) {
    const drillRemaining = isDrill ? soloOpts.drillWords.map(w => ({ ...w })) : [];
    solo = {
      isEndless: false,
      stageIdx: setup.soloStartIdx,
      totalStages: setup.soloLineup.length,
      isDrill,
      drillTotal: drillRemaining.length,
      drillRemaining,
      lineup: setup.soloLineup,
      awaitingBlessing: false,
      hintsLeft: 2,
      bossHits: 0,
      bossCharged: false,
      awaitingContinue: false,
      stageAdvancing: false,
      seenWords: new Set()
    };
    if (soloOpts?.retryFrom) {
      const rf = soloOpts.retryFrom;
      if (Array.isArray(rf.wordBag)) p1.wordBag = [...rf.wordBag];
      if (Array.isArray(rf.recentEns)) p1.recentEns = [...rf.recentEns];
      if (Array.isArray(rf.reviewQueue)) p1.reviewQueue = rf.reviewQueue.map(it => ({ ...it }));
      if (Array.isArray(rf.wrongList)) p1.wrongList = rf.wrongList.map(w => ({ ...w }));
      if (rf.seenWords) solo.seenWords = new Set(rf.seenWords);
      p1.correct = rf.correct || 0;
      p1.wrong = rf.wrong || 0;
      p1.maxCombo = rf.maxCombo || 0;
    }
  }

  return {
    matchId: allocateMatchId(),
    wb: wb1,
    wbs: { 1: wb1, 2: wb2 },
    solo,
    stageTheme: setup.stageTheme,
    artStyle: setup.artStyle,
    active: false,
    paused: false,
    pausedAt: 0,
    superFreeze: false,
    superFreezeAt: 0,
    superFreezeUntil: 0,
    tapRush: {
      active: false,
      hits: 0,
      totalDmg: 0,
      fixedDmg: ENDLESS_TAP_RUSH_FIXED_DMG,
      endsAt: 0,
      durationMs: ENDLESS_TAP_RUSH_DURATION_MS
    },
    ended: false,
    turnSide: 1, // used in single-touch 'turn' mode
    turnTransitioning: false,
    turnRound: 1,
    turnSpeedStage: 0,
    _pendingTurnSpeakSide: 0,
    _stageMetrics: null,
    _hudCache: null,
    baseTimeLimit: baseTime,
    modeBadgeBase: '',
    lastTick: performance.now(),
    rafId: null,
    aiTimer: null,
    timers: new Set(),
    players: { 1: p1, 2: p2 }
  };
}

function resetBattleOverlays() {
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  window.focus?.();
  $('modal-pause').classList.add('hidden');
  $('btn-endless-finish')?.classList.add('hidden');
  $('endless-blessing-overlay')?.classList.add('hidden');
  $('tap-rush-overlay')?.classList.add('hidden');
  $('enemy-atb-wrap')?.classList.add('hidden');
  $('modal-result').classList.add('hidden');
  $('ko-banner').classList.add('hidden');
  $('combo-callout-p1').classList.remove('show');
  $('combo-callout-p2').classList.remove('show');
}

function renderStagePlate(elId, hero, artStyle) {
  const el = $(elId);
  if (!el) return;
  if (artStyle === 'style2' && hero.titleEn) {
    const parts = String(hero.short || hero.name).split(/\s+/);
    const cnPart = parts[0] || '';
    const enPart = parts.slice(1).join(' ');
    el.innerHTML = `
        <span class="stage-plate-sub" style="background:${hero.color || '#ff5a1f'};">${escapeHtml(hero.titleEn)}</span>
        <span class="stage-plate-main"><strong>${escapeHtml(cnPart)}</strong>${enPart ? `<span class="stage-plate-en">${escapeHtml(enPart)}</span>` : ''}</span>
      `;
    el.classList.remove('hidden');
  } else {
    el.innerHTML = '';
    el.classList.add('hidden');
  }
}

// Apply stage background theme, panoramic vector scene and gendered fighters with battle-damage layers
function renderArena(setup) {
  const { artStyle, stageTheme, themeCfg, h1, h2, g1, g2, s1, s2, isSolo, isEndless, activeStage } = setup;
  const stageEl = $('arena-stage');
  const deepCls = (isEndless && activeStage?.deepStage) ? ` endless-deep-${activeStage.deepStage}` : '';
  stageEl.className = `arena-stage ${themeCfg.stageClass}${deepCls}`;
  $('arena-scene').innerHTML = getStageSceneSvg(stageTheme, artStyle);

  resetAttackAnims();
  const hasClone = !!(isEndless && activeStage?.hasClone);
  const mutId = isEndless ? (activeStage?.mutationId || null) : null;
  const visualMutId = hasClone ? null : mutId;
  $('fighter-svg-p1').innerHTML = renderBattleHeroSvg(h1, g1);
  $('fighter-svg-p2').innerHTML = renderBattleHeroSvg(h2, g2, visualMutId);
  const ghostMarkup = hasClone ? renderBattleHeroSvg(h2, g2, visualMutId) : '';
  for (const svgId of CLONE_GHOST_SVG_IDS) {
    const ghostSvg = $(svgId);
    if (ghostSvg) ghostSvg.innerHTML = ghostMarkup;
  }
  const f1El = $('fighter-p1');
  const f2El = $('fighter-p2');
  if (f1El) f1El._spritesHydrated = false;
  if (f2El) f2El._spritesHydrated = false;
  for (const ghostId of CLONE_GHOST_IDS) {
    const ghostEl = $(ghostId);
    if (ghostEl) ghostEl._spritesHydrated = false;
  }
  f1El.className = 'fighter-wrap p1 hp-full' + (s1.zakkBuff ? ' zakk-giant zakk-aura' : '');
  const isBoss = isSolo ? !!activeStage?.boss : stageTheme === 'ai-hard';
  const mutCls = visualMutId ? ` mut-${visualMutId}` : '';
  const isP2Giant = s2.zakkBuff || h2.id === 'zakk_mecha' || Boolean(h2.isBoss);
  f2El.className = 'fighter-wrap p2 hp-full' + (isBoss ? ' boss-aura' : '') + mutCls + (isP2Giant ? ' zakk-giant' : '') + (s2.zakkBuff ? ' zakk-aura' : '');
  syncCloneDom(ctx.battle);

  // Defer invisible DMG/KO/Cut-In preloading ~950ms into the 3-2-1 countdown so Stage & Standing sprites get exclusive first-second 4G bandwidth
  scheduleBattleTimer(() => {
    hydrateBattleSprites($('arena-stage'));
    preloadHeroSprites(h1, g1);
    preloadHeroSprites(h2, g2);
  }, 950, { key: 'preload-sprites' });

  renderStagePlate('stage-plate-p1', h1, artStyle);
  renderStagePlate('stage-plate-p2', h2, artStyle);
}

function resolveSubjectLabel(wb, qType) {
  if (wb?.isZhuyinOnly) return '注音';
  if (wb?.isMathOnly && !wb?.hasZhuyin) return '數學';
  if (wb?.isClockOnly) return '時鐘';
  if (wb?.isDynamicOnly) {
    const parts = [];
    if (wb.hasMath) parts.push('數學');
    if (wb.hasZhuyin) parts.push('注音');
    if (wb.clockModes?.length) parts.push('時鐘');
    return parts.join('／') || '數學／時鐘';
  }
  return QTYPE_LABELS[qType] || '英→中';
}

function renderBattleLabels(setup) {
  const { p, isSolo, isEndless, isDrill, activeStage, soloStartIdx, soloLineup, aiTier, stageTheme, themeCfg, artStyle, h1, h2, s1, s2, rawName1, rawName2, name2 } = setup;
  const isP2Dragon = h2.id === 'zakk_mecha';
  const dragonLabel = artStyle === 'style2' ? '機神' : '機甲龍王';
  setUiText($('hud-p1-name'), rawName1
    ? `${s1.zakkBuff ? '👑 ' : ''}${rawName1} · ${h1.short}`
    : h1.short);
  if (isEndless) {
    const mut = activeStage?.mutation;
    if (activeStage?.championShadow) {
      setUiText($('hud-p2-name'), `👑 冠軍幻影・${activeStage.championShadow.name}`);
    } else if (mut) {
      const prefix = artStyle === 'style2' ? mut.prefix2 : mut.prefix1;
      setUiText($('hud-p2-name'), isP2Dragon
        ? `🐉 ${prefix}・${dragonLabel}`
        : `${mut.icon} ${prefix}・${h2.short}`);
    } else {
      setUiText($('hud-p2-name'), `🟢 ${h2.short}`);
    }
  } else if (isSolo) {
    setUiText($('hud-p2-name'), isDrill
      ? `⚔️ ${h2.short}`
      : (activeStage?.boss
          ? (isP2Dragon ? `🐉 魔王 · ${dragonLabel}` : `👹 魔王 · ${h2.short}`)
          : `${activeStage?.stage === 2 ? '🟡' : '🟢'} ${h2.short}`));
  } else {
    setUiText($('hud-p2-name'), stageTheme === 'ai-hard'
      ? `👹 魔王 AI · ${h2.short}`
      : (p.playMode === 'ai'
          ? `${name2} · ${h2.short}`
          : (rawName2 ? `${s2.zakkBuff ? '👑 ' : ''}${rawName2} · ${h2.short}` : h2.short)));
  }
  setUiText($('qlabel-p1'), isSolo
    ? ''
    : (rawName1 ? `1P · ${s1.zakkBuff ? '👑 ' : ''}${rawName1}` : '🔥 1P'));
  setUiText($('qlabel-p2'), p.playMode === 'ai'
    ? (stageTheme === 'ai-hard' ? '👹 魔王 AI' : `🤖 ${aiTier.label}級 AI`)
    : (rawName2 ? `2P · ${s2.zakkBuff ? '👑 ' : ''}${rawName2}` : '❄️ 2P'));

  const ult1 = Math.round(s1.ult * p.p1DmgMult);
  const ult2 = Math.round(s2.ult * p.p2DmgMult);
  const superBindings = [
    ['btn-super-atk-p1', 1, 'attack', `⚡ ${h1.superName} ${ult1}傷 [Q]`],
    ['btn-super-heal-p1', 1, 'heal', `💚 補血 +${s1.mag} [W/E]`],
    ['btn-super-atk-p2', 2, 'attack', `⚡ ${h2.superName} ${ult2}傷 [P]`],
    ['btn-super-heal-p2', 2, 'heal', `💚 補血 +${s2.mag} ([)`]
  ];
  superBindings.forEach(([id, side, mode, text]) => {
    const btn = $(id);
    if (!btn) return;
    setUiText(btn, text);
    btn.classList.remove('overload-ready');
    btn.dataset.side = String(side);
    btn.dataset.mode = mode;
  });
  [1, 2].forEach(side => {
    const sp = $('speak-p' + side);
    if (sp) sp.dataset.side = String(side);
  });

  const subjLbl = resolveSubjectLabel(ctx.battle?.wb, p.qType);
  const modeBadgeBase = isEndless
    ? `第 ${activeStage?.floor || 1} 層 · ${subjLbl}`
    : (isSolo
        ? (isDrill
            ? `⚔️ 錯題特訓 · 剩 ${ctx.battle?.solo?.drillRemaining?.length || 0} 題`
            : `第 ${soloStartIdx + 1}/${soloLineup.length} 關 · ${subjLbl}`)
        : `${themeCfg.badge} · ${subjLbl}`);
  if (ctx.battle) ctx.battle.modeBadgeBase = modeBadgeBase;
  setUiText($('hud-mode-badge'), modeBadgeBase);
  setUiText($('battle-footer-hint'), isEndless
    ? '無限闖關：A/S/D/F 或 1-4 答題 ｜ 滿能量 Q/空白 必殺 · W/E 補血 ｜ H 提示'
    : (isSolo
        ? '單人闖關：A/S/D/F 或 1-4 答題 ｜ 滿能量 Q/空白 必殺 · W/E 補血 ｜ H 提示'
        : (p.playMode === 'turn'
            ? '輪流作答：輪到亮起的一方作答！集滿能量可選「⚡必殺技」或「💚補血」'
            : (p.playMode === 'ai'
                ? '單人挑戰 AI：A/S/D/F 或 1/2/3/4 答題 ｜ 滿能量 Q/空白鍵 必殺，W/E 補血'
                : '雙人對戰 ｜ 1P：A/S/D/F，滿能量 Q 必殺 / W/E 補血 ｜ 2P：J/K/L/;，滿能量 P 必殺 / [ 鍵補血'))));

  // Sync initial timer text immediately before READY countdown so unlimited solo never flashes "10.0s"
  [1, 2].forEach(side => {
    const pl = ctx.battle?.players?.[side];
    const tEl = $('timer-text-p' + side);
    const bEl = $('timer-bar-p' + side);
    if (!pl) return;
    const initTxt = pl.timeLimit > 0 ? pl.timeLimit.toFixed(1) + 's' : '不限時';
    if (tEl) {
      tEl.textContent = initTxt;
      pl._lastTimerTxt = initTxt;
    }
    if (bEl) {
      bEl.style.transform = 'scaleX(1)';
      bEl.className = 'timer-bar';
      pl._lastTimerCls = pl.timeLimit > 0 ? 'timer-bar' : 'timer-bar-unlimited';
    }
  });
}

export function startBattle(modeOverride = false, soloOpts = null) {
  unlockAudio();

  const { state } = ctx;
  if (modeOverride === 'solo' || modeOverride === 'endless') {
    state.policy.playMode = modeOverride;
    saveState();
  } else if (modeOverride === true) {
    state.policy.playMode = 'ai';
    saveState();
  }

  const banks = validateSelectedWordbanks(state);
  if (!banks) return;
  // Tear down the previous match only after validation, so a failed Restart/Rematch doesn't leave a dead arena
  cleanupBattleResources();

  const setup = resolveMatchSetup(state, soloOpts);
  ctx.battle = createBattleState(setup, banks.wb1, banks.wb2, soloOpts);

  showView('battle');
  resetBattleOverlays();
  $('view-battle')?.classList.toggle('solo-battle', !!setup.isSolo);
  $('quiz-deck')?.classList.toggle('solo-mode', !!setup.isSolo);
  renderArena(setup);
  syncPlayerAuraDom(ctx.battle);
  renderBattleLabels(setup);

  updateAllHud();
  nextQuestion(1);
  if (!setup.isSolo) nextQuestion(2);
  updateTurnVisual();
  clearVfx();
  resizeVfxCanvas();
  startVfxLoop();
  if (ctx.battle?.solo?.isEndless && ctx.battle.solo.pendingBlessingFloor > 0) {
    const pendingFloor = ctx.battle.solo.pendingBlessingFloor;
    ctx.battle.solo.pendingBlessingFloor = 0;
    showEndlessBlessingOverlay(ctx.battle, pendingFloor, ctx.battle.solo.currentFloorCfg);
  } else {
    runCountdown();
  }
}

export function resumeEndlessFromCheckpoint() {
  const { state } = ctx;
  const cp = getEndlessCheckpoint(state, state.p1Name);
  if (!cp) {
    showToast('⚠️ 目前沒有可續爬的進度');
    return false;
  }
  state.policy.playMode = 'endless';
  state.p1Hero = cp.heroId;
  state.p1Gender = cp.gender;
  if (Array.isArray(cp.wbIds) && cp.wbIds.length) {
    const validIds = cp.wbIds.filter(id => state.wordbanks.some(w => w.id === id));
    if (validIds.length) state.selectedWbIds = validIds;
  }
  state.policy.qType = cp.qType || state.policy.qType;
  state.policy.soloTimeLimit = cp.soloTimeLimit ?? state.policy.soloTimeLimit;
  state.policy.maxHp = cp.maxHpPolicy || state.policy.maxHp;
  state.policy.p1DmgMult = cp.p1DmgMult || 1;
  saveState();
  startBattle('endless', { resumeCheckpoint: cp });
  showToast(`▶️ 接續第 ${cp.nextFloor} 層進度！`);
  return true;
}

export function retrySoloCurrentStage() {
  const prev = ctx.battle;
  if (!prev || !prev.solo || prev.solo.isDrill || prev.solo.isEndless) {
    startBattle(prev?.solo?.isEndless ? 'endless' : 'solo');
    return;
  }
  const p1 = prev.players[1];
  startBattle('solo', {
    retryFrom: {
      stageIdx: prev.solo.stageIdx,
      lineup: prev.solo.lineup,
      wordBag: p1.wordBag,
      recentEns: p1.recentEns,
      reviewQueue: p1.reviewQueue,
      wrongList: p1.wrongList,
      seenWords: prev.solo.seenWords,
      correct: p1.correct,
      wrong: p1.wrong,
      maxCombo: p1.maxCombo
    }
  });
}

export function startSoloWrongDrill() {
  const prev = ctx.battle;
  if (!prev || !prev.players?.[1]) return;
  const targetMode = (prev.solo?.isEndless || ctx.state.policy.playMode === 'endless') ? 'endless' : 'solo';
  const unfixed = prev.solo?.isDrill
    ? (prev.solo.drillRemaining || []).map(w => ({ ...w }))
    : (prev.players[1].wrongList || [])
        .filter(w => !w.fixed)
        .map(w => w.rawWord || { en: w.en, zh: w.zh, isMath: !!w.isMath, isZhuyin: !!w.isZhuyin, isClock: !!w.isClock });
  if (!unfixed.length) {
    startBattle(targetMode);
    return;
  }
  startBattle(targetMode, { drillWords: unfixed });
}

export function finishEndlessEarly() {
  const battle = ctx.battle;
  if (!battle || battle.ended || !battle.solo?.isEndless) return;
  battle.paused = false;
  battle.pausedAt = 0;
  battle.solo.awaitingBlessing = false;
  $('modal-pause')?.classList.add('hidden');
  $('btn-endless-finish')?.classList.add('hidden');
  $('endless-blessing-overlay')?.classList.add('hidden');
  finishBattle(1, { earlyCashOut: true });
}

export function togglePause(forcePaused) {
  const battle = ctx.battle;
  if (!battle || battle.ended) {
    if (forcePaused === false) {
      $('modal-pause')?.classList.add('hidden');
      $('btn-endless-finish')?.classList.add('hidden');
    }
    return;
  }

  const nextPaused = typeof forcePaused === 'boolean' ? forcePaused : !battle.paused;
  if (nextPaused === battle.paused) return;

  const now = performance.now();

  if (nextPaused) {
    battle.paused = true;
    battle.pausedAt = now;
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    BGM.stop();
    cancelSpeech();
    if (battle.aiTimer) {
      clearTimeout(battle.aiTimer);
      battle.aiTimer = null;
    }
    if (battle.timers) {
      for (const entry of battle.timers) {
        if (entry.pauseable && entry.id !== null) {
          clearTimeout(entry.id);
          entry.id = null;
          entry.remaining = Math.max(0, entry.remaining - (now - entry.startedAt));
        }
      }
    }
    $('btn-endless-finish')?.classList.toggle('hidden', !(battle.solo?.isEndless && !battle.ended));
    $('modal-pause')?.classList.remove('hidden');
  } else {
    unlockAudio();
    const pauseDur = Math.max(0, now - (battle.pausedAt || now));
    battle.paused = false;
    battle.pausedAt = 0;
    battle.lastTick = now;

    // Shift wall-clock timers forward by pause duration so pause never penalizes speedCrit or invuln
    [1, 2].forEach(side => {
      const pl = battle.players[side];
      if (!pl) return;
      if (pl.qStartTime > 0) pl.qStartTime += pauseDur;
      if (pl.lockUntil > 0) pl.lockUntil += pauseDur;
      if (pl.invulnUntil > 0) pl.invulnUntil += pauseDur;
      if (atkActiveUntil[side] > 0) atkActiveUntil[side] += pauseDur;
    });
    // endSuperFreeze() shifts clocks by (now - superFreezeAt); exclude the pause so it isn't counted twice
    if (battle.superFreeze && battle.superFreezeAt > 0) battle.superFreezeAt += pauseDur;
    if (battle.superFreeze && battle.superFreezeUntil > 0) battle.superFreezeUntil += pauseDur;
    if (battle.tapRush?.active && battle.tapRush.endsAt > 0) battle.tapRush.endsAt += pauseDur;

    $('btn-endless-finish')?.classList.add('hidden');
    $('modal-pause')?.classList.add('hidden');

    if (battle.timers) {
      for (const entry of [...battle.timers]) {
        if (entry.pauseable && entry.id === null && !entry.cancelled && entry._arm) {
          entry._arm(entry.remaining);
        }
      }
    }

    if (ctx.state.policy.bgmOn && battle.active && !battle.ended) {
      BGM.start();
    }
    if (battle.active && !battle.ended && !battle.superFreeze && ctx.state.policy.playMode === 'ai') {
      scheduleAiMove();
    }
  }
  syncSoloQuizHeader();
}

export function runCountdown() {
  clearCountdownTimers();
  const battle = ctx.battle;
  if (!battle || battle.ended) return;

  const ov = $('countdown-overlay');
  ov.classList.remove('hidden');

  const spawnCenterVfx = (isGo) => {
    const canvas = $('vfx-canvas');
    if (!canvas || !canvas.width) return;
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.52;
    if (!isGo) {
      vfxEffects.push({
        type: 'shockring',
        x: cx, y: cy,
        maxR: 130, lineW: 6,
        color: '#38bdf8',
        life: 1.0, decay: 0.045
      });
    } else {
      vfxEffects.push({
        type: 'screenFlash',
        x: cx, y: cy,
        color: '#facc15', maxAlpha: 0.36,
        life: 1.0, decay: 0.09
      });
      vfxEffects.push({
        type: 'speedLines',
        color: '#fde047',
        life: 0.95, decay: 0.036
      });
      vfxEffects.push({
        type: 'starburst',
        x: cx, y: cy,
        maxR: 128, spikes: 14,
        color: '#ffffff', edge: '#f97316',
        rot: Math.random() * Math.PI,
        life: 1.0, decay: 0.055
      });
      for (let r = 0; r < 2; r++) {
        vfxEffects.push({
          type: 'shockring',
          x: cx, y: cy,
          maxR: 145 + r * 75, lineW: 9 - r * 3,
          color: r === 0 ? '#ffffff' : '#facc15',
          delay: r * 0.06,
          life: 1.0, decay: 0.045
        });
      }
      for (let i = 0; i < 36; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 4.2 + Math.random() * 7.2;
        vfxParticles.push({
          x: cx + (Math.random() - 0.5) * 32,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          r: 4.2 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#facc15' : '#f97316'),
          shape: i % 2 === 0 ? 'star5' : 'streak',
          gravity: 0.08,
          life: 1.15
        });
      }
    }
  };

  const copy = STYLE_COPY[battle.artStyle === 'style2' ? 'style2' : 'style1'] || STYLE_COPY.style1;

  // 階段 1：READY!（蓄力登場）
  ov.innerHTML = `
    <div class="countdown-stage phase-ready">
      <div class="countdown-ribbon"></div>
      <div class="countdown-ring"></div>
      <div class="countdown-word" data-text="READY">READY</div>
      <div class="countdown-sub">${iconizeHtml(copy.readySub)}</div>
    </div>
  `;
  SFX.ready();
  spawnCenterVfx(false);

  // 階段 2：GO!!（熱血爆發開戰！）
  scheduleBattleTimer(() => {
    ov.innerHTML = `
      <div class="countdown-stage phase-go">
        <div class="countdown-ribbon"></div>
        <div class="countdown-ring"></div>
        <div class="countdown-word" data-text="GO!!">GO!!</div>
        <div class="countdown-sub">${iconizeHtml(copy.goSub)}</div>
      </div>
    `;
    SFX.go();
    spawnCenterVfx(true);
    const stage = $('arena-stage');
    if (stage) {
      restartAnimClass(stage, SHAKE_CLASSES, 'shake-3');
    }
  }, 920, { group: 'countdown' });

  // 階段 3：GO!! 炸開瞬間立刻解鎖作答，搶答零延遲！
  scheduleBattleTimer(() => {
    const b = ctx.battle;
    if (!b || b.ended) return;
    b.active = true;
    const now = performance.now();
    b.lastTick = now;
    b.players[1].qStartTime = now;
    b.players[2].qStartTime = now;
    if (ctx.state.policy.bgmOn && !b.paused) BGM.start();
    if (!speakQuestionPrompt(1) && ctx.state.policy.playMode === 'dual') {
      speakQuestionPrompt(2);
    }
    syncSoloQuizHeader();
    battleTick();
    if (ctx.state.policy.playMode === 'ai') scheduleAiMove();
  }, 1060, { group: 'countdown' });

  // 階段 4：GO!! 爆散淡出後收起覆蓋層
  scheduleBattleTimer(() => {
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }, 1680, { group: 'countdown' });
}

