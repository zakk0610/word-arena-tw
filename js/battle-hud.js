/* ================= BATTLE HUD, GAME LOOP, AI & FINISH ================= */
import {
  HEROES,
  getHero,
  resolveSoloEnemyHeroId,
  pickShonenTowerEnemyId,
  renderBattleHeroSvg,
  renderHeroPortraitSvg,
  preloadHeroSprites,
  HERO_WIN_QUOTES,
  HERO_WIN_QUOTES_CYBER,
  HERO_LOSE_QUOTES,
  hydrateBattleSprites
} from './heroes.js';
import { STYLE_COPY, getStageTheme, getStageSceneSvg } from './stages.js';
import {
  ctx,
  AI_TIERS,
  QTYPE_LABELS,
  WEAK_WB_ID,
  ENDLESS_BLESSINGS,
  ENDLESS_MILESTONE_BLESSINGS,
  getHeroEvolvedSuperName,
  getEffectiveEndlessAuraTier,
  getEndlessMutation,
  generateEndlessFloor,
  applyEndlessFloorStats,
  calcEndlessOverloadReq,
  rollBossMirrorShield,
  getEndlessSuperTier,
  getEndlessSuperTierMeta,
  initBossPhaseState,
  getEffectiveBossArchetype,
  calcBloodPactX,
  calcBloodPactCost,
  MAX_CLONE_SLOTS,
  CLONE_FX_COUNT,
  CLONE_GHOST_IDS,
  CLONE_GHOST_SVG_IDS,
  initCloneState,
  toggleCloneTarget,
  saveState,
  getHeroStats,
  buildWeakWordbank,
  getTurnOverdriveStage,
  getTurnOverdriveDmgMult,
  getEffectiveTimeLimit,
  isAudioQuestion,
  computeEndlessRunTally,
  initEndlessAtbState,
  stepEndlessAtb,
  getLocalDateKey,
  normalizePlayerName,
  isZakkNameMeta,
  getPlayerLevelPerks,
  getStudentProgression,
  resolveWordbankXpWeight,
  resolveWordbankShortLabel,
  calcEndlessRunXp,
  awardPlayerXp,
  getDailyWbXpSpent,
  calcEndlessScore,
  isEndlessStandardRun,
  getEndlessHallSnapshot,
  evaluateEndlessHallQualification,
  recordEndlessHallEntry,
  getNextHallTarget,
  getChampionShadowConfig,
  saveEndlessCheckpoint,
  clearEndlessCheckpoint
} from './state.js';
import { SFX, BGM } from './audio.js';
import { getFighterAnchor, vfxParticles, spawnSuperTierUpVfx, spawnFloatText, startVfxLoop, isVfxRunning, updateCloneSlotAnchors } from './vfx.js';
import { $, escapeHtml, shuffle, showToast } from './ui.js';
import { renderUiIcon, iconizeHtml, setUiText } from './ui-icons.js';
import { scheduleBattleTimer, cancelTimerEntry, resetAttackAnims, clearGameplayTimers, restartAnimClass, flushPendingSaveState } from './battle-timers.js';
import { nextQuestion, syncSoloQuizHeader, speakQuestionPrompt, syncPlayerTimerDom, revealClozeBlank, clearMistVeil } from './battle-questions.js';
import { getComboMeta, getSuperReq, handleAnswer, triggerSuperMove, onWrongOrTimeout, clearTapRushState, triggerEndlessAtbStrike } from './battle-combat.js';

const CLONE_SLOT_CLASSES = [
  'clone-slot-0',
  'clone-slot-1',
  'clone-slot-2',
  'clone-slot-3',
  'clone-slot-4',
  'clone-slot-left',
  'clone-slot-right'
];
const CLONE_COUNT_CLASSES = ['clone-count-2', 'clone-count-3', 'clone-count-4', 'clone-count-5'];
const CLONE_FX_CLASSES = ['clone-fx-0', 'clone-fx-1', 'clone-fx-2', 'clone-fx-3', 'clone-fx-4'];

function normalizeCloneFxId(rawFx, fallbackSlot) {
  const n = Number(rawFx);
  if (Number.isInteger(n) && n >= 0 && n < CLONE_FX_COUNT) return n;
  return Math.max(0, fallbackSlot) % CLONE_FX_COUNT;
}

function ensureSpritesHydrated(el) {
  if (!el || el._spritesHydrated) return;
  hydrateBattleSprites(el);
  el._spritesHydrated = true;
}

function applyCloneSlotDom(el, active, slot, count, targetSlot, fxId = 0) {
  if (!el) return;
  el.classList.remove(...CLONE_SLOT_CLASSES, ...CLONE_FX_CLASSES);
  el.classList.toggle('clone-active', active);
  el.classList.toggle('clone-targeted', active && slot === targetSlot);
  if (active && slot >= 0 && slot < count) {
    const safeFx = normalizeCloneFxId(fxId, slot);
    el.classList.add(`clone-slot-${slot}`, `clone-fx-${safeFx}`);
    if (count === 2) {
      el.classList.add(slot === 0 ? 'clone-slot-left' : 'clone-slot-right');
    }
    if (el.dataset) {
      el.dataset.cloneSlot = String(slot);
      el.dataset.cloneFx = String(safeFx);
    }
  } else if (el.dataset) {
    delete el.dataset.cloneSlot;
    delete el.dataset.cloneFx;
  }
}

export function syncCloneDom(battle = ctx.battle) {
  const clone = (battle?.solo?.isEndless && !battle.solo.isDrill) ? battle.solo.clone : null;
  const p2 = battle?.players?.[2];
  const alive = !!battle && !battle.ended && !battle.solo?.stageAdvancing && (p2?.hp || 0) > 0;
  const showPair = !!(clone && clone.active && !clone.decoyCleared && alive);
  const count = showPair
    ? Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(clone.count) || 2)))
    : 1;
  const realSlot = showPair
    ? Math.max(0, Math.min(count - 1, Math.floor(Number(clone.realSlot) || 0)))
    : -1;
  const targetSlot = showPair
    ? Math.max(0, Math.min(count - 1, Math.floor(Number(clone.targetSlot) || 0)))
    : -1;
  const slotFx = Array.isArray(clone?.slotFx) ? clone.slotFx : [];

  const layerEl = $('fighters-layer');
  if (layerEl) {
    layerEl.classList.remove(...CLONE_COUNT_CLASSES);
    if (showPair) layerEl.classList.add(`clone-count-${count}`);
  }

  const f2El = $('fighter-p2');
  const realFx = showPair ? normalizeCloneFxId(slotFx[realSlot], realSlot) : 0;
  applyCloneSlotDom(f2El, showPair, realSlot, count, targetSlot, realFx);

  const decoySlots = [];
  if (showPair) {
    for (let s = 0; s < count; s++) {
      if (s !== realSlot) decoySlots.push(s);
    }
  }
  for (let i = 0; i < CLONE_GHOST_IDS.length; i++) {
    const ghostEl = $(CLONE_GHOST_IDS[i]);
    if (!ghostEl) continue;
    const showGhost = showPair && i < decoySlots.length;
    const gSlot = showGhost ? decoySlots[i] : -1;
    const gFx = showGhost ? normalizeCloneFxId(slotFx[gSlot], gSlot) : 0;
    ghostEl.classList.toggle('hidden', !showGhost);
    applyCloneSlotDom(ghostEl, showGhost, gSlot, count, targetSlot, gFx);
    if (showGhost && p2) {
      const stg = p2.hpStage || 1;
      if (stg >= 2) ensureSpritesHydrated(ghostEl);
      ghostEl.classList.toggle('awakened', !!(p2.awakened && !battle.ended));
      ghostEl.classList.toggle('hp-full', stg === 1);
      ghostEl.classList.toggle('hp-mid', stg === 2);
      ghostEl.classList.toggle('hp-low', stg === 3);
    } else {
      ghostEl.classList.remove('awakened', 'hp-full', 'hp-mid', 'hp-low');
    }
  }
  if (showPair) {
    if (typeof requestAnimationFrame === 'function') {
      const mid = battle.matchId;
      requestAnimationFrame(() => {
        if (ctx.battle && ctx.battle.matchId === mid && !ctx.battle.ended) {
          updateCloneSlotAnchors();
        }
      });
    } else {
      updateCloneSlotAnchors();
    }
    if (!isVfxRunning()) startVfxLoop();
  }
}

export function switchCloneTarget(explicitSlot = null, step = 1) {
  const battle = ctx.battle;
  if (!battle || !battle.active || battle.paused || battle.ended || battle.superFreeze) return false;
  const solo = battle.solo;
  if (!solo || !solo.isEndless || solo.isDrill || solo.awaitingContinue || solo.stageAdvancing || solo.awaitingBlessing) return false;
  if ((battle.players?.[2]?.hp || 0) <= 0) return false;
  const clone = solo.clone;
  if (!toggleCloneTarget(clone, explicitSlot, step)) return false;
  const tSlot = String(clone.targetSlot);
  for (const id of ['fighter-p2', ...CLONE_GHOST_IDS]) {
    const el = $(id);
    if (el && el.classList.contains('clone-active')) {
      el.classList.toggle('clone-targeted', el.dataset?.cloneSlot === tSlot);
    }
  }
  SFX.uiPop();
  if (!isVfxRunning()) startVfxLoop();
  return true;
}

export function syncPlayerAuraDom(battle = ctx.battle) {
  const f1El = $('fighter-p1');
  if (!f1El) return;
  const tier = (battle && battle.solo?.isEndless && !battle.solo.isDrill)
    ? getEffectiveEndlessAuraTier(battle.solo.blessings)
    : 0;
  f1El.classList.toggle('player-aura-1', tier === 1);
  f1El.classList.toggle('player-aura-2', tier === 2);
  f1El.classList.toggle('player-aura-3', tier >= 3);
}

export function syncSoloSuperButtons(battle = ctx.battle) {
  if (!battle || !battle.solo?.isEndless || battle.solo.isDrill) return;
  const p1 = battle.players?.[1];
  if (!p1) return;
  const atkBtn = $('btn-super-atk-p1');
  const healBtn = $('btn-super-heal-p1');
  const archetype = getEffectiveBossArchetype(battle.solo);
  const ultBonus = battle.solo.blessings?.ultBonus || 0;
  const tierMeta = getEndlessSuperTierMeta(battle.solo.superTier || 0);
  const evoTier = battle.solo.blessings?.ultEvoTier || 0;
  const artStyle = battle.artStyle === 'style2' ? 'style2' : 'style1';
  const baseSuperName = getHeroEvolvedSuperName(p1.hero, artStyle, evoTier);
  const boostedUlt = Math.round(p1.stats.ult * p1.dmgMult * (1 + ultBonus + tierMeta.ultBonus));
  const boostedHeal = Math.round(p1.stats.mag * (1 + tierMeta.healBonus));

  if (atkBtn) {
    const atkTxt = `⚡ ${tierMeta.prefix}${baseSuperName} ${boostedUlt}傷 [Q]`;
    setUiText(atkBtn, atkTxt);
    const isOverloadReady = archetype === 'super_only'
      && (battle.solo.mirrorShieldHp || 0) <= 0
      && (battle.solo.superOverload || 0) >= calcEndlessOverloadReq(ultBonus);
    atkBtn.classList.toggle('overload-ready', isOverloadReady);
  }
  if (healBtn) {
    const healTxt = `💚 補血 +${boostedHeal} [W/E]`;
    setUiText(healBtn, healTxt);
  }
}

export function syncSuperDocks() {
  const battle = ctx.battle;
  if (!battle) return;
  const { policy } = ctx.state;
  const isTurn = policy.playMode === 'turn';
  const isSingleMode = policy.playMode === 'ai' || policy.playMode === 'solo' || policy.playMode === 'endless';
  const transitionBlocked = !!(battle.solo && (battle.solo.stageAdvancing || battle.solo.awaitingBlessing || battle.solo.awaitingContinue));
  syncSoloSuperButtons(battle);
  [1, 2].forEach(side => {
    const pl = battle.players[side];
    if (!pl) return;
    const req = getSuperReq(pl);
    const hasFullEnergy = pl.energy >= req;
    const turnBlocked = isTurn && (battle.turnSide !== side || battle.turnTransitioning || !!pl.currentQ?.answered);
    const ready = !battle.ended
      && !transitionBlocked
      && hasFullEnergy
      && !(isSingleMode && side === 2)
      && !turnBlocked;
    const dockEl = $('super-dock-p' + side);
    if (dockEl) {
      dockEl.classList.toggle('hidden', !ready);
      if (ready && !pl._wasSuperReady) {
        restartAnimClass(dockEl, 'just-ready');
        scheduleBattleTimer(() => dockEl.classList.remove('just-ready'), 560, { key: `super-ready-${side}` });
      }
      pl._wasSuperReady = ready;
    }
  });
}

export function updateAllHud() {
  const battle = ctx.battle;
  if (!battle) return;
  const { state } = ctx;
  if (!battle._hudCache) battle._hudCache = { 1: {}, 2: {} };
  const transitionBlocked = !!(battle.solo && (battle.solo.stageAdvancing || battle.solo.awaitingBlessing || battle.solo.awaitingContinue));
  [1, 2].forEach(side => {
    const pl = battle.players[side];
    const cache = battle._hudCache[side] || (battle._hudCache[side] = {});
    const ratio = Math.max(0, Math.min(1, pl.maxHp > 0 ? pl.hp / pl.maxHp : 0));
    const pct = ratio * 100;
    // 補血回到 38% 以上時解除殘血覺醒火焰（保留 hadLowHp 紀錄以便結算頒發逆轉戰神稱號）
    if (pl.awakened && pct > 38) {
      pl.awakened = false;
    } else if (!pl.awakened && pl.hp > 0 && pct <= 30) {
      pl.awakened = true;
      pl.hadLowHp = true;
    }

    // 3 階段血量戰損圖案切換：1=完好(>60%) / 2=輕傷(31%~60%) / 3=重傷瀕死(<=30%)
    const nextStage = pct <= 30 ? 3 : (pct <= 60 ? 2 : 1);
    const prevStage = pl.hpStage || 1;
    if (pl.hp > 0 && nextStage === 2 && prevStage === 1) {
      const pt = getFighterAnchor(side);
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * Math.PI * 2;
        vfxParticles.push({
          x: pt.x + (Math.random() - 0.5) * 32,
          y: pt.y - 8 + (Math.random() - 0.5) * 24,
          vx: Math.cos(a) * (2.2 + Math.random() * 2.8),
          vy: Math.sin(a) * (2.2 + Math.random() * 2.8) - 1.5,
          r: 3 + Math.random() * 2.5,
          color: k % 2 === 0 ? '#fde047' : '#cbd5e1',
          shape: 'diamond',
          gravity: 0.16,
          life: 0.75
        });
      }
    }
    pl.hpStage = nextStage;

    const scaleStr = `scaleX(${ratio.toFixed(4)})`;
    const fillEl = $('hp-fill-p' + side);
    if (fillEl) {
      if (cache.hpTransform !== scaleStr) {
        fillEl.style.transform = scaleStr;
        cache.hpTransform = scaleStr;
      }
      fillEl.classList.toggle('awakened', pl.awakened && !battle.ended);
    }
    const trailEl = $('hp-trail-p' + side);
    if (trailEl && cache.trailTransform !== scaleStr) {
      trailEl.style.transform = scaleStr;
      cache.trailTransform = scaleStr;
    }
    const hpTextEl = $('hp-text-p' + side);
    const mirrorBar = (side === 2 && battle.solo?.isEndless && !battle.solo.isDrill && pl.hp > 0)
      ? Math.max(0, Math.floor(battle.solo.mirrorBarrierHp || 0))
      : 0;
    const hpTxt = mirrorBar > 0 ? `${pl.hp} / ${pl.maxHp} · 🪞${mirrorBar}` : `${pl.hp} / ${pl.maxHp}`;
    if (hpTextEl && cache.hpTxt !== hpTxt) {
      if (mirrorBar > 0) setUiText(hpTextEl, hpTxt, { size: 'sm' });
      else hpTextEl.textContent = hpTxt;
      cache.hpTxt = hpTxt;
    }

    const comboEl = $('hud-p' + side + '-combo');
    if (comboEl) {
      if (pl.combo >= 1) {
        const meta = getComboMeta(pl.combo);
        const comboTxt = `${meta.stars} ${meta.shortTitle} ×${pl.combo}`;
        const comboCls = `combo-badge tier-${meta.tier}`;
        if (cache.comboTxt !== comboTxt) {
          comboEl.textContent = comboTxt;
          cache.comboTxt = comboTxt;
        }
        if (cache.comboCls !== comboCls) {
          comboEl.className = comboCls;
          cache.comboCls = comboCls;
        }
      } else {
        if (cache.comboTxt !== '') {
          comboEl.textContent = '';
          cache.comboTxt = '';
        }
        if (cache.comboCls !== 'combo-badge') {
          comboEl.className = 'combo-badge';
          cache.comboCls = 'combo-badge';
        }
      }
    }

    const sh = $('shield-p' + side);
    if (sh) {
      const showEndlessBossShield = !!(battle.solo?.isEndless && side === 2 && battle.solo.currentFloorCfg?.hasShield);
      const hideShield = showEndlessBossShield
        ? false
        : (!state.policy.shieldEnabled || (!!battle.solo && side === 2));
      sh.classList.toggle('hidden', hideShield);
      sh.classList.toggle('broken', !pl.shield);
    }

    const req = getSuperReq(pl);
    const eEl = $('energy-p' + side);
    if (eEl) {
      const prevLen = eEl.children.length;
      while (eEl.children.length > req) eEl.lastChild.remove();
      while (eEl.children.length < req) eEl.appendChild(document.createElement('span'));
      for (let i = 0; i < req; i++) {
        const cls = 'energy-gem' + (i < pl.energy ? ` filled-p${side}` : '') + (pl.awakened ? ' awakened' : '');
        if (eEl.children[i].className !== cls) eEl.children[i].className = cls;
      }
      if (prevLen > req && pl.awakened) {
        restartAnimClass(eEl, 'awakened-pulse');
        scheduleBattleTimer(() => eEl.classList.remove('awakened-pulse'), 600, { key: `aw-pulse-${side}` });
      }
    }

    const hasFullEnergy = pl.energy >= req;
    const isSoloSide2 = !!(battle.solo && side === 2);
    const fighterEl = $('fighter-p' + side);
    if (fighterEl) {
      if (nextStage >= 2 || pl.hp <= 0) ensureSpritesHydrated(fighterEl);
      fighterEl.classList.toggle('super-ready', hasFullEnergy && !battle.ended && !transitionBlocked && !isSoloSide2);
      fighterEl.classList.toggle('awakened', pl.awakened && !battle.ended);
      fighterEl.classList.toggle('hp-full', nextStage === 1);
      fighterEl.classList.toggle('hp-mid', nextStage === 2);
      fighterEl.classList.toggle('hp-low', nextStage === 3);
    }
    if (side === 2) {
      for (const ghostId of CLONE_GHOST_IDS) {
        const ghostEl = $(ghostId);
        if (ghostEl && !ghostEl.classList.contains('hidden')) {
          if (nextStage >= 2) ensureSpritesHydrated(ghostEl);
          ghostEl.classList.toggle('awakened', pl.awakened && !battle.ended);
          ghostEl.classList.toggle('hp-full', nextStage === 1);
          ghostEl.classList.toggle('hp-mid', nextStage === 2);
          ghostEl.classList.toggle('hp-low', nextStage === 3);
        }
      }
    }
  });
  syncSuperDocks();
  syncEnemyAtbDom(battle);
  const anyAwakened = !battle.ended && (battle.players[1].awakened || battle.players[2].awakened);
  $('arena-stage')?.classList.toggle('shonen-awakened', anyAwakened);
}

export function syncEnemyAtbDom(battle) {
  if (!battle) return;
  const wrap = battle._atbWrapEl || (battle._atbWrapEl = $('enemy-atb-wrap'));
  const fill = battle._atbFillEl || (battle._atbFillEl = $('enemy-atb-fill'));
  if (!wrap) return;
  const solo = battle.solo;
  const show = !!(solo?.isEndless && !solo.isDrill && solo.atb?.enabled && !battle.ended);
  wrap.classList.toggle('hidden', !show);
  if (!show) {
    wrap.classList.remove('danger');
    battle._lastAtbDanger = false;
    battle._lastAtbScale = null;
    return;
  }
  const ratio = Math.max(0, Math.min(1, Number(solo.atb.progress) || 0));
  if (fill) {
    const q = Math.round(ratio * 200) / 200;
    if (battle._lastAtbScale !== q) {
      battle._lastAtbScale = q;
      fill.style.transform = `scaleX(${q})`;
    }
  }
  const isDanger = ratio >= 0.72;
  if (battle._lastAtbDanger !== isDanger) {
    battle._lastAtbDanger = isDanger;
    wrap.classList.toggle('danger', isDanger);
  }
}

export function updateTurnVisual() {
  const battle = ctx.battle;
  if (!battle) return;
  const isTurn = ctx.state.policy.playMode === 'turn';
  const s1 = $('quiz-side-p1');
  const s2 = $('quiz-side-p2');
  s1?.classList.toggle('turn-wait', isTurn && battle.turnSide !== 1);
  s2?.classList.toggle('turn-wait', isTurn && battle.turnSide !== 2);
  s1?.classList.toggle('turn-active', isTurn && battle.turnSide === 1 && !battle.ended);
  s2?.classList.toggle('turn-active', isTurn && battle.turnSide === 2 && !battle.ended);
  syncSuperDocks();
}

export function advanceTurnAndSync(battle, finishedSide) {
  if (!battle || battle.ended || ctx.state.policy.playMode !== 'turn') return;
  battle.turnTransitioning = false;
  const nextSide = finishedSide === 1 ? 2 : 1;
  battle.turnSide = nextSide;
  if (finishedSide === 2) {
    battle.turnRound = (battle.turnRound || 1) + 1;
  }

  const enabled = ctx.state.policy.turnSpeedup !== false && (battle.baseTimeLimit || 0) > 0;
  const nextStage = getTurnOverdriveStage(battle.turnRound || 1, enabled);
  const stageUp = nextStage > (battle.turnSpeedStage || 0);
  if (stageUp) {
    battle.turnSpeedStage = nextStage;

    const dmgMult = getTurnOverdriveDmgMult(nextStage);
    const p1 = battle.players[1];
    const p2 = battle.players[2];
    if (p1 && $('btn-super-atk-p1')) {
      setUiText($('btn-super-atk-p1'), `⚡ ${p1.hero.superName} ${Math.round(p1.stats.ult * p1.dmgMult * dmgMult)}傷 [Q]`);
    }
    if (p2 && $('btn-super-atk-p2')) {
      setUiText($('btn-super-atk-p2'), `⚡ ${p2.hero.superName} ${Math.round(p2.stats.ult * p2.dmgMult * dmgMult)}傷 [P]`);
    }

    const tag = nextStage >= 2 ? '🔥 極限驟死' : '⚡ 加速對決';
    const badgeEl = $('hud-mode-badge');
    if (badgeEl && battle.modeBadgeBase) {
      setUiText(badgeEl, `${battle.modeBadgeBase} · ${tag}`);
    }

    const effBase = getEffectiveTimeLimit(battle.baseTimeLimit, 0, nextStage, false);
    const dmgPct = nextStage >= 2 ? 30 : 15;
    SFX.awakening();
    showToast(`${tag}！限時 ${effBase}s・傷害 +${dmgPct}%`);
  }

  const nextPl = battle.players[nextSide];
  let rotatedNow = false;
  if (nextPl) {
    if (nextPl.currentQ?.answered) {
      // Opponent replied before nextPl's delayed nextq timer fired: rotate immediately so active side is never stuck behind memory card
      if (battle.timers) {
        for (const entry of [...battle.timers]) {
          if (entry.key === `nextq-${nextSide}`) cancelTimerEntry(battle, entry);
        }
      }
      nextQuestion(nextSide);
      rotatedNow = true;
    } else {
      nextPl.lockUntil = 0;
      nextPl.qStartTime = performance.now();
      if (stageUp) {
        const audio = isAudioQuestion(nextPl.currentQ, ctx.state.policy.qType);
        nextPl.timeLimit = getEffectiveTimeLimit(nextPl.baseTimeLimit, nextPl.bonusTime, nextStage, audio);
        nextPl.timeLeft = nextPl.timeLimit;
        syncPlayerTimerDom(nextPl);
      }
    }
  }

  updateTurnVisual();

  if (battle.active && !battle.paused) {
    if (battle.superFreeze) {
      battle._pendingTurnSpeakSide = nextSide;
    } else if (!rotatedNow) {
      scheduleBattleTimer(() => {
        const cur = ctx.battle;
        if (!cur || cur.ended || cur.paused || cur.turnSide !== nextSide) return;
        if (cur.superFreeze) {
          cur._pendingTurnSpeakSide = nextSide;
          return;
        }
        speakQuestionPrompt(nextSide);
      }, 180, { key: 'turn-speak' });
    }
  }
}

export function battleTick() {
  const battle = ctx.battle;
  if (!battle || battle.ended) return;
  const now = performance.now();
  // Clamp dt to max 0.1s so tab resume or OS hiccup can never drain full timer in 1 frame
  const dt = Math.min(0.1, Math.max(0, (now - battle.lastTick) / 1000));
  battle.lastTick = now;

  if (!battle._timerEls) {
    battle._timerEls = {
      1: { bar: $('timer-bar-p1'), text: $('timer-text-p1') },
      2: { bar: $('timer-bar-p2'), text: $('timer-text-p2') }
    };
  }

  if (battle.active && !battle.paused && battle.tapRush?.active) {
    const barEl = battle._tapRushBarEl || (battle._tapRushBarEl = $('tap-rush-bar-fill'));
    if (barEl && battle.tapRush.durationMs > 0) {
      const ratio = Math.max(0, Math.min(1, (battle.tapRush.endsAt - now) / battle.tapRush.durationMs));
      const q = Math.round(ratio * 200) / 200;
      if (battle._lastTapRushScale !== q) {
        battle._lastTapRushScale = q;
        barEl.style.transform = `scaleX(${q})`;
      }
    }
  }

  if (battle.active && !battle.paused && !battle.superFreeze && !battle.solo?.stageAdvancing && !battle.solo?.awaitingBlessing) {
    for (let side = 1; side <= 2; side++) {
      if (battle.ended) break;
      if (battle.solo && side === 2) continue;
      if (battle.solo && battle.solo.awaitingContinue) continue;
      if (ctx.state.policy.playMode === 'turn' && battle.turnSide !== side) continue;
      const pl = battle.players[side];
      const els = battle._timerEls[side];
      if (pl.timeLimit > 0) {
        if (pl.currentQ?.answered || now < pl.lockUntil) continue;
        pl.timeLeft -= dt;
        const ratio = Math.max(0, Math.min(1, pl.timeLeft / pl.timeLimit));
        if (els.bar) {
          const q = Math.round(ratio * 200) / 200;
          if (pl._lastTimerScale !== q) {
            pl._lastTimerScale = q;
            els.bar.style.transform = `scaleX(${q})`;
          }
          const cls = 'timer-bar' + (ratio < 0.28 ? ' danger' : (ratio < 0.55 ? ' warn' : ''));
          if (pl._lastTimerCls !== cls) {
            pl._lastTimerCls = cls;
            els.bar.className = cls;
          }
        }
        if (els.text) {
          const txt = Math.max(0, pl.timeLeft).toFixed(1) + 's';
          if (pl._lastTimerTxt !== txt) {
            pl._lastTimerTxt = txt;
            els.text.textContent = txt;
          }
        }

        if (pl.timeLeft <= 0 && pl.currentQ && !pl.currentQ.answered) {
          pl.currentQ.answered = true;
          const opp = battle.players[side === 1 ? 2 : 1];
          const isAiSide = ctx.state.policy.playMode === 'ai' && side === 2;
          pl.timeLeft = pl.timeLimit;
          revealClozeBlank(side, pl.currentQ);
          onWrongOrTimeout(pl, opp, pl.currentQ.word, pl.currentQ);
          updateAllHud();
          if (!battle.ended && !(battle.solo && side === 1)) {
            scheduleBattleTimer(() => {
              nextQuestion(side);
            }, isAiSide ? 300 : 1000, { key: `nextq-${side}` });
            if (ctx.state.policy.playMode === 'turn') {
              advanceTurnAndSync(battle, side);
              break;
            }
          }
        }
      } else {
        if (els.bar && pl._lastTimerCls !== 'timer-bar-unlimited') {
          pl._lastTimerCls = 'timer-bar-unlimited';
          els.bar.style.transform = 'scaleX(1)';
          els.bar.className = 'timer-bar';
        }
        if (els.text && pl._lastTimerTxt !== '不限時') {
          pl._lastTimerTxt = '不限時';
          els.text.textContent = '不限時';
        }
      }
    }

    if (
      !battle.ended
      && !battle.tapRush?.active
      && battle.solo?.isEndless
      && !battle.solo.isDrill
      && !battle.solo.awaitingContinue
      && battle.solo.atb?.enabled
    ) {
      const p1 = battle.players?.[1];
      if (p1 && !p1.currentQ?.answered && now >= (p1.lockUntil || 0)) {
        const atbRes = stepEndlessAtb(battle.solo.atb, dt);
        syncEnemyAtbDom(battle);
        if (atbRes.triggered) {
          triggerEndlessAtbStrike();
        }
      }
    }
  }

  if (!battle.ended && ctx.battle && ctx.battle.matchId === battle.matchId) {
    battle.rafId = requestAnimationFrame(battleTick);
  }
}

/* ================= AI OPPONENT ================= */
function chooseAiSuperMode(ai, p1, tier) {
  const ultDmg = Math.round(ai.stats.ult * ai.dmgMult);
  // Hard AI calculates lethal finish: if P1 can be K.O.'d right now, fire Attack Super!
  if (tier.checkLethal && p1.hp <= ultDmg) {
    return 'attack';
  }
  const hpRatio = ai.hp / ai.maxHp;
  const missingHp = ai.maxHp - ai.hp;
  const canBenefitHeal = missingHp >= Math.min(120, ai.stats.mag * 0.35);

  let preferred = (canBenefitHeal && hpRatio <= ai.stats.aiHealHp) ? 'heal' : 'attack';

  // Easy / Normal AI may occasionally deviate from optimal hero preference
  if (tier.randomSkill > 0 && Math.random() < tier.randomSkill) {
    if (preferred === 'heal') {
      preferred = 'attack';
    } else if (hpRatio < 0.88) {
      preferred = 'heal';
    }
  }
  return preferred;
}

export function maybeScheduleAiSuper(isClutch = false) {
  const battle = ctx.battle;
  if (!battle || battle.ended || battle.paused || !battle.active || ctx.state.policy.playMode !== 'ai') return;
  if (battle.superFreeze) return;
  const ai = battle.players[2];
  if (!ai || ai.energy < getSuperReq(ai)) return;

  const lvl = ctx.state.policy.aiLevel || 'normal';
  const tier = AI_TIERS[lvl] || AI_TIERS.normal;
  if (!isClutch && tier.superHesitate > 0 && Math.random() < tier.superHesitate) return;

  const delayMs = isClutch ? 220 : (lvl === 'hard' ? 280 : (lvl === 'normal' ? 400 : 620));
  scheduleBattleTimer(() => {
    const curBattle = ctx.battle;
    if (!curBattle || curBattle.ended || curBattle.paused || !curBattle.active || curBattle.superFreeze) return;
    const curAi = curBattle.players[2];
    const curP1 = curBattle.players[1];
    if (!curAi || curAi.energy < getSuperReq(curAi)) return;

    const curLvl = ctx.state.policy.aiLevel || 'normal';
    const curTier = AI_TIERS[curLvl] || AI_TIERS.normal;
    let mode = chooseAiSuperMode(curAi, curP1, curTier);

    // Hard AI respects P1's 1.2s shield invulnerability window instead of wasting Attack Super
    const now = performance.now();
    if (curTier.checkLethal && mode === 'attack' && curP1.invulnUntil && now < curP1.invulnUntil) {
      const missingHp = curAi.maxHp - curAi.hp;
      if (missingHp >= Math.min(120, curAi.stats.mag * 0.35)) {
        mode = 'heal';
      } else {
        const waitMs = Math.max(80, (curP1.invulnUntil - now) + 60);
        scheduleBattleTimer(() => maybeScheduleAiSuper(true), waitMs, { key: 'ai-super' });
        return;
      }
    }
    triggerSuperMove(2, mode, { fromAi: true });
  }, delayMs, { key: 'ai-super' });
}

export function scheduleAiMove() {
  const battle = ctx.battle;
  if (!battle || battle.ended || battle.paused || battle.superFreeze || ctx.state.policy.playMode !== 'ai') return;
  if (battle.aiTimer) {
    clearTimeout(battle.aiTimer);
    battle.aiTimer = null;
  }

  const matchId = battle.matchId;
  const ai = battle.players[2];
  const p1 = battle.players[1];
  const lvl = ctx.state.policy.aiLevel || 'normal';
  const tier = AI_TIERS[lvl] || AI_TIERS.normal;
  // Compress aiSpeed variance so all 6 heroes stay competitively consistent (Hard: alpha=0.35, Easy/Normal: 0.50)
  const alpha = lvl === 'hard' ? 0.35 : 0.50;
  const rawSpeed = (ai && ai.stats && ai.stats.aiSpeed) ? ai.stats.aiSpeed : 1.0;
  const speedMult = 1 + alpha * (rawSpeed - 1);

  // #6 隱形動態心流 AI：簡單／標準 AI 在玩家大幅落後時微幅放慢節奏維持拉鋸（魔王級不放水）
  let flowDelayMult = 1.0;
  let flowAccDelta = 0;
  if (lvl !== 'hard' && p1 && ai && p1.maxHp > 0 && ai.maxHp > 0) {
    const hpLead = (ai.hp / ai.maxHp) - (p1.hp / p1.maxHp);
    if (hpLead >= 0.40) {
      flowDelayMult = 1.35;
      flowAccDelta = -0.09;
    } else if (hpLead >= 0.25) {
      flowDelayMult = 1.18;
      flowAccDelta = -0.05;
    }
  }

  const clozeDelayMult = ai?.currentQ?.isCloze ? 1.25 : 1.0;
  const minMs = tier.min * speedMult * flowDelayMult * clozeDelayMult;
  const maxMs = tier.max * speedMult * flowDelayMult * clozeDelayMult;
  const delay = minMs + Math.random() * (maxMs - minMs);

  battle.aiTimer = setTimeout(() => {
    if (!ctx.battle || ctx.battle.matchId !== matchId) return;
    const curBattle = ctx.battle;
    curBattle.aiTimer = null;
    if (curBattle.ended || curBattle.paused || curBattle.superFreeze || !curBattle.active) return;
    const curAi = curBattle.players[2];

    if (curAi && curAi.currentQ) {
      const q = curAi.currentQ;
      let pick = q.correctIdx;
      const effAcc = Math.max(0.42, tier.acc + flowAccDelta);
      if (Math.random() > effAcc) {
        const wrongs = [0, 1, 2, 3].filter(i => i !== q.correctIdx);
        pick = wrongs[Math.floor(Math.random() * wrongs.length)];
      }
      handleAnswer(2, pick);
    }
    if (!curBattle.ended && !curBattle.paused && !curBattle.superFreeze) {
      scheduleAiMove();
    }
  }, delay);
}

/* ================= MATCH FINISH (IDEMPOTENT DOUBLE-KO SAFE) ================= */
const formatFighterName = (pl) => (!pl.name || pl.name.includes(pl.hero.short) || (pl.hero?.id === 'zakk_mecha' && pl.name.includes('機甲龍王')))
  ? (pl.name || pl.hero.short)
  : `${pl.name} · ${pl.hero.short}`;

function stopBattleLoops(battle) {
  BGM.stop();
  clearGameplayTimers();
  if (battle.aiTimer) {
    clearTimeout(battle.aiTimer);
    battle.aiTimer = null;
  }
  if (battle.rafId) {
    cancelAnimationFrame(battle.rafId);
    battle.rafId = null;
  }
}

// Hide floating super docks, pause modal, active combo callouts & transient combat classes on K.O.
function hideBattleOverlays(battle) {
  if (battle.cutinRafId) {
    cancelAnimationFrame(battle.cutinRafId);
    battle.cutinRafId = null;
  }
  resetAttackAnims();
  $('arena-stage')?.classList.remove('hit-stop', 'super-active', 'shonen-awakened');
  [1, 2].forEach(side => {
    $('fighter-p' + side)?.classList.remove('hurt', 'healing', 'invuln', 'super-ready', 'awakened');
  });
  $('modal-pause')?.classList.add('hidden');
  $('btn-endless-finish')?.classList.add('hidden');
  $('endless-blessing-overlay')?.classList.add('hidden');
  $('cutin-banner')?.classList.remove('show');
  const cdOv = $('countdown-overlay');
  if (cdOv) {
    cdOv.classList.add('hidden');
    cdOv.innerHTML = '';
  }
  $('quiz-deck')?.classList.remove('super-frozen');
  $('quiz-freeze-pill')?.classList.add('hidden');
  clearMistVeil(battle, false);
  syncCloneDom(battle);
  $('btn-clone-toggle')?.classList.add('hidden');
  $('enemy-atb-wrap')?.classList.add('hidden');
  clearTapRushState(battle);
  battle.superFreeze = false;
  battle.superFreezeAt = 0;
  battle.superFreezeUntil = 0;
  battle.turnTransitioning = false;
  battle._pendingTurnSpeakSide = 0;
  $('super-dock-p1')?.classList.add('hidden');
  $('super-dock-p2')?.classList.add('hidden');
  $('quiz-side-p1')?.classList.remove('turn-wait', 'turn-active');
  $('quiz-side-p2')?.classList.remove('turn-wait', 'turn-active');
  $('combo-callout-p1')?.classList.remove('show');
  $('combo-callout-p2')?.classList.remove('show');
  $('boss-charge-p1')?.classList.add('hidden');
  [1, 2].forEach(side => {
    const mem = $('memory-card-p' + side);
    if (mem) {
      mem.classList.add('hidden');
      mem.classList.remove('solo-interactive');
    }
  });
  if (battle.solo) {
    battle.solo.awaitingContinue = false;
    battle.solo.awaitingBlessing = false;
  }
}

function getSoloSubjectLabel(wb) {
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
  return QTYPE_LABELS[ctx.state.policy.qType] || '英→中';
}

function updateP2StagePlate(h2, artStyle) {
  const plate2 = $('stage-plate-p2');
  if (!plate2) return;
  if (artStyle === 'style2' && h2.titleEn) {
    const parts = String(h2.short || h2.name).split(/\s+/);
    const cnPart = parts[0] || '';
    const enPart = parts.slice(1).join(' ');
    plate2.innerHTML = `
      <span class="stage-plate-sub" style="background:${h2.color || '#06b6d4'};">${escapeHtml(h2.titleEn)}</span>
      <span class="stage-plate-main"><strong>${escapeHtml(cnPart)}</strong>${enPart ? `<span class="stage-plate-en">${escapeHtml(enPart)}</span>` : ''}</span>
    `;
    plate2.classList.remove('hidden');
  } else {
    plate2.innerHTML = '';
    plate2.classList.add('hidden');
  }
}

function buildEndlessCheckpointPayload(battle, nextFloorNum, pendingBlessingFloor = 0) {
  const p1 = battle?.players?.[1];
  const solo = battle?.solo;
  const { state } = ctx;
  if (!p1 || !solo || !solo.isEndless || p1.stats?.zakkBuff || isZakkNameMeta(p1.rawName)) return null;
  return {
    playerName: p1.rawName || '',
    heroId: p1.hero?.id || state.p1Hero || 'blaze',
    gender: p1.gender === 'f' ? 'f' : 'm',
    nextFloor: nextFloorNum,
    startFloor: solo.startFloor || 1,
    clearedFloors: solo.clearedFloors || 0,
    runClearedCount: solo.runClearedCount || 0,
    bossClears: solo.bossClears || 0,
    champDefeated: !!solo.champDefeated,
    pendingBlessingFloor: Math.max(0, Math.floor(Number(pendingBlessingFloor) || 0)),
    overtakenNames: solo.overtakenNames ? Array.from(solo.overtakenNames).slice(0, 16) : [],
    p1DmgMult: state.policy.p1DmgMult || 1,
    wasNonStandard: !!solo.wasNonStandard,
    hp: p1.hp,
    maxHp: p1.maxHp,
    shield: !!p1.shield,
    blessings: { ...(solo.blessings || {}) },
    recentHeroIds: [...(solo.recentHeroIds || [])],
    recentMutations: [...(solo.recentMutations || [])],
    recentSpecialties: [...(solo.recentSpecialties || [])],
    correct: p1.correct || 0,
    wrong: p1.wrong || 0,
    maxCombo: p1.maxCombo || 0,
    speedCrits: p1.speedCrits || 0,
    goldenHits: p1.goldenHits || 0,
    healCrits: p1.healCrits || 0,
    revengeHits: p1.revengeHits || 0,
    fastestMs: Number.isFinite(p1.fastestMs) ? p1.fastestMs : null,
    wrongList: (p1.wrongList || []).slice(0, 20),
    seenWords: solo.seenWords ? Array.from(solo.seenWords).slice(0, 80) : [],
    wbIds: Array.isArray(state.selectedWbIds) ? [...state.selectedWbIds] : [],
    qType: state.policy.qType || 'en2zh',
    soloTimeLimit: state.policy.soloTimeLimit ?? 0,
    maxHpPolicy: state.policy.maxHp || 2000
  };
}

function decorateEndlessChampionShadow(floorCfg, playerName = '') {
  if (!floorCfg || floorCfg.isHiddenDragon || floorCfg.heroId === 'zakk_mecha') return floorCfg;
  const champ = getChampionShadowConfig(ctx.state.endlessHall, floorCfg.floor, playerName);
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

function formatEndlessEnemyBannerInfo(floorCfg, artStyle) {
  if (floorCfg?.championShadow) {
    return {
      enemyName: `👑 冠軍幻影・${floorCfg.championShadow.name}`,
      traitHint: floorCfg.championShadow.isSelfShadow ? '（挑戰自己的王座）' : '（守門王座）'
    };
  }
  const h2 = getHero(resolveSoloEnemyHeroId(floorCfg, artStyle), artStyle);
  const mut = floorCfg.mutation;
  const isDragon = floorCfg.heroId === 'zakk_mecha' || !!floorCfg.isHiddenDragon;
  const enemyShort = isDragon ? (artStyle === 'style2' ? '機神' : '機甲龍王') : h2.short;
  if (!mut) return { enemyName: enemyShort, traitHint: '' };
  const prefix = artStyle === 'style2' ? mut.prefix2 : mut.prefix1;
  let traitHint;
  if (floorCfg.bossArchetype === 'reverse_heal') {
    traitHint = '';
  } else if (isDragon) {
    traitHint = '（隱藏降臨）';
  } else {
    traitHint = `（${mut.traitShort}）`;
  }
  return {
    enemyName: `${isDragon ? '🐉' : mut.icon} ${prefix}・${enemyShort}`,
    traitHint
  };
}

function enterEndlessFloor(curBattle, nextFloorCfg) {
  if (!curBattle || curBattle.ended || !curBattle.solo) return;
  const solo = curBattle.solo;
  const artStyle = curBattle.artStyle === 'style2' ? 'style2' : 'style1';
  const themeCfg = getStageTheme(nextFloorCfg.theme, artStyle);
  const champShadow = nextFloorCfg.championShadow || null;
  const h2 = getHero(champShadow ? nextFloorCfg.heroId : resolveSoloEnemyHeroId(nextFloorCfg, artStyle), artStyle);
  const s2 = applyEndlessFloorStats(getHeroStats(nextFloorCfg.heroId, ''), nextFloorCfg);
  const p1 = curBattle.players[1];
  const p2 = curBattle.players[2];
  const mut = nextFloorCfg.mutation;
  const mutId = nextFloorCfg.mutationId || null;
  const prefix = mut ? (artStyle === 'style2' ? mut.prefix2 : mut.prefix1) : '';
  const isDragon = h2.id === 'zakk_mecha';
  const enemyShort = isDragon ? (artStyle === 'style2' ? '機神' : '機甲龍王') : h2.short;

  const prevSuperTier = solo.superTier || 0;
  const nextSuperTier = getEndlessSuperTier(nextFloorCfg.floor);
  solo.floor = nextFloorCfg.floor;
  solo.stageIdx = nextFloorCfg.floor - 1;
  solo.currentFloorCfg = nextFloorCfg;
  solo.lineup = [nextFloorCfg];
  solo.recentHeroIds = [...(solo.recentHeroIds || []), nextFloorCfg.heroId].slice(-3);
  if (nextFloorCfg.towerEnemyId) {
    if (nextFloorCfg.boss && !nextFloorCfg.isHiddenDragon) {
      solo.recentTowerBossIds = [...(solo.recentTowerBossIds || []), nextFloorCfg.towerEnemyId].slice(-3);
    } else if (!nextFloorCfg.boss) {
      solo.recentTowerEnemyIds = [...(solo.recentTowerEnemyIds || []), nextFloorCfg.towerEnemyId].slice(-12);
    }
  }
  if (mutId && mutId !== 'void') {
    solo.recentMutations = [...(solo.recentMutations || []), mutId].slice(-2);
  }
  solo.phantomShield = !!nextFloorCfg.phantomShield;
  solo.mirrorJustBroke = false;
  solo.bossPhase = initBossPhaseState(nextFloorCfg, ctx.state.policy.superReq);
  solo.mirrorShieldHp = (solo.bossPhase.enabled && solo.bossPhase.activePhase === 'mirror_stance')
    ? 1
    : (rollBossMirrorShield(nextFloorCfg, false) ? 1 : 0);
  solo.mirrorBarrierHp = 0;
  solo.superOverload = 0;
  solo.superTier = nextSuperTier;
  const specId = nextFloorCfg.specialtyId || null;
  solo.specialtyId = specId;
  if (specId) {
    solo.recentSpecialties = [...(solo.recentSpecialties || []), specId].slice(-2);
  }
  if (specId === 'blood_pact') {
    const bpX = calcBloodPactX(nextFloorCfg.hp, s2.def, p1.stats.atk, p1.dmgMult, solo.blessings?.atkBonus || 0);
    solo.bloodPactEntryHp = Math.max(1, p1.hp);
    solo.bloodPactX = bpX;
    solo.bloodPactCost = calcBloodPactCost(solo.bloodPactEntryHp, bpX);
  } else {
    solo.bloodPactEntryHp = 0;
    solo.bloodPactX = 0;
    solo.bloodPactCost = 0;
  }
  solo.armorPlates = specId === 'combo_armor' ? 3 : 0;
  solo.undyingCoreIntact = specId === 'undying_core';
  solo.siphonCharge = specId === 'energy_siphon' ? 1 : 0;
  solo.siphonTick = 0;
  solo.fullEnergyStall = 0;
  solo.mistVeiled = false;
  $('options-p1')?.classList.remove('mist-veiled');
  solo.clone = initCloneState(!!nextFloorCfg.hasClone);
  solo.evadeAttempts = 0;
  solo.evadeStreak = 0;
  solo.voltHits = 0;
  solo.bossHits = 0;
  solo.bossCharged = !!(solo.bossPhase.enabled && solo.bossPhase.activePhase === 'berserk_charge');
  solo.atb = initEndlessAtbState(nextFloorCfg);
  solo.hintsLeft = solo.blessings?.maxHints || 2;

  // Enforce zero super carryover on floor entry
  p1.energy = 0;
  p1._wasSuperReady = false;
  $('super-dock-p1')?.classList.add('hidden');

  curBattle.stageTheme = nextFloorCfg.theme;
  curBattle._stageMetrics = null;
  curBattle._hudCache = null;
  p2.hero = h2;
  p2.gender = champShadow
    ? (champShadow.gender || h2.defaultGender || 'm')
    : ((h2.isBoss || h2.isMob) ? 'm' : (nextFloorCfg.gender || h2.defaultGender || 'f'));
  p2.stats = s2;
  p2.name = champShadow ? `👑 冠軍幻影・${champShadow.name}` : (mut ? `${prefix}・${enemyShort}` : enemyShort);
  p2.maxHp = nextFloorCfg.hp;
  p2.hp = nextFloorCfg.hp;
  p2.hpStage = 1;
  p2.shield = !!nextFloorCfg.hasShield;
  p2.energy = 0;
  p2.combo = 0;
  p2.awakened = false;
  p2.invulnUntil = 0;

  resetAttackAnims();
  const stageEl = $('arena-stage');
  if (stageEl) {
    const deepCls = nextFloorCfg.deepStage ? ` endless-deep-${nextFloorCfg.deepStage}` : '';
    stageEl.className = `arena-stage ${themeCfg.stageClass}${deepCls}`;
  }
  const sceneEl = $('arena-scene');
  if (sceneEl) sceneEl.innerHTML = getStageSceneSvg(nextFloorCfg.theme, artStyle);

  const f1El = $('fighter-p1');
  if (f1El) f1El.classList.remove('winner-dance', 'hurt');
  syncPlayerAuraDom(curBattle);
  const hasClone = !!nextFloorCfg.hasClone;
  const visualMutId = hasClone ? null : mutId;
  const f2El = $('fighter-p2');
  if (f2El) {
    const mutCls = visualMutId ? ` mut-${visualMutId}` : '';
    f2El.className = 'fighter-wrap p2 hp-full' + ((nextFloorCfg.boss || champShadow) ? ' boss-aura' : '') + mutCls + ((isDragon || Boolean(h2.isBoss)) ? ' zakk-giant' : '');
    const svg2 = $('fighter-svg-p2');
    if (svg2) svg2.innerHTML = renderBattleHeroSvg(h2, p2.gender, visualMutId);
    f2El._spritesHydrated = false;
    preloadHeroSprites(h2, p2.gender);
  }
  const ghostMarkup = hasClone ? renderBattleHeroSvg(h2, p2.gender, visualMutId) : '';
  for (const svgId of CLONE_GHOST_SVG_IDS) {
    const ghostSvg = $(svgId);
    if (ghostSvg) ghostSvg.innerHTML = ghostMarkup;
  }
  for (const ghostId of CLONE_GHOST_IDS) {
    const ghostEl = $(ghostId);
    if (ghostEl) {
      ghostEl._spritesHydrated = false;
    }
  }

  updateP2StagePlate(h2, artStyle);

  if ($('hud-p2-name')) {
    if (champShadow) {
      setUiText($('hud-p2-name'), `👑 冠軍幻影・${champShadow.name}`);
    } else {
      setUiText($('hud-p2-name'), mut
        ? `${isDragon ? '🐉' : mut.icon} ${prefix}・${enemyShort}`
        : `🟢 ${enemyShort}`);
    }
  }

  const subjLbl = getSoloSubjectLabel(curBattle.wb);
  const badgeBase = `第 ${nextFloorCfg.floor} 層 · ${subjLbl}`;
  curBattle.modeBadgeBase = badgeBase;
  if ($('hud-mode-badge')) $('hud-mode-badge').textContent = badgeBase;

  const ov = $('countdown-overlay');
  if (ov) {
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }
  solo.awaitingBlessing = false;
  solo.stageAdvancing = false;
  curBattle.active = true;
  curBattle.lastTick = performance.now();
  if (!curBattle.rafId) battleTick();
  syncCloneDom(curBattle);
  if (ctx.state.policy.bgmOn && !curBattle.paused) BGM.start();
  if (isDragon || champShadow) SFX.zakkBuff();
  if (champShadow) {
    spawnFloatText(2, '👑 王座守門！', '#fde047', -28);
  }
  if (nextSuperTier > prevSuperTier) {
    spawnSuperTierUpVfx(1, nextSuperTier);
    spawnFloatText(1, '✨ 絕招覺醒！', '#fde047', -26);
  }
  SFX.go();
  updateAllHud();
  nextQuestion(1);
  syncSoloQuizHeader();
}

export function showEndlessBlessingOverlay(battle, clearedFloor, nextFloorCfg) {
  const solo = battle.solo;
  const ov = $('endless-blessing-overlay');
  const titleEl = $('endless-blessing-title');
  const choicesEl = $('endless-blessing-choices');
  if (!ov || !choicesEl) {
    enterEndlessFloor(battle, nextFloorCfg);
    return;
  }

  solo.awaitingBlessing = true;
  const p1 = battle.players[1];
  const isTenFloorMilestone = clearedFloor > 0 && clearedFloor % 10 === 0;
  const choiceCount = Math.max(2, solo.levelPerks?.blessingChoices || 2);
  let pickedList;
  if (isTenFloorMilestone) {
    pickedList = [...ENDLESS_MILESTONE_BLESSINGS];
    if (titleEl) setUiText(titleEl, `🌟 第 ${clearedFloor} 層魔王突破！選擇覺醒能力`);
  } else {
    const nearFullHp = p1.hp >= Math.round(p1.maxHp * 0.90);
    const pool = ENDLESS_BLESSINGS.filter(b => {
      if (b.id === 'hint_cap' && (solo.blessings?.maxHints || 2) >= 4) return false;
      if (b.id === 'full_heal' && nearFullHp) return false;
      return true;
    });
    pickedList = shuffle([...pool]).slice(0, Math.min(choiceCount, pool.length));
    if (titleEl) setUiText(titleEl, `🏆 第 ${clearedFloor} 層魔王突破！選一項強化`);
  }
  const atkPct = Math.round((solo.blessings?.atkBonus || 0) * 100);
  const ultPct = Math.round((solo.blessings?.ultBonus || 0) * 100);
  const maxHints = solo.blessings?.maxHints || 2;
  const nextTarget = getNextHallTarget(ctx.state.endlessHall, clearedFloor, p1.rawName);
  const statusBits = [];
  if (atkPct > 0) statusBits.push(`⚔️ +${atkPct}%`);
  if (ultPct > 0) statusBits.push(`⚡ +${ultPct}%`);
  statusBits.push(`💡 ×${maxHints}`);
  if (nextTarget && nextTarget.diff <= 4) {
    statusBits.push(`🎯 差 ${nextTarget.diff} 層超越 ${nextTarget.name}`);
  }
  const statusLineHtml = `<div class="blessing-status-strip">${iconizeHtml(statusBits.join(' · '), { size: 'sm' })}</div>`;

  choicesEl.innerHTML = statusLineHtml + `<div class="blessing-cards-row">${pickedList.map(b => `
    <button type="button" class="blessing-choice-btn${isTenFloorMilestone ? ' milestone-awaken' : ''}" data-blessing="${b.id}">
      <span class="blessing-icon">${renderUiIcon(b.icon, { size: 'lg' })}</span>
      <strong class="blessing-name">${escapeHtml(b.title)}</strong>
      <span class="blessing-desc">${escapeHtml(b.desc)}</span>
    </button>
  `).join('')}</div>`;

  let resolved = false;
  choicesEl.querySelectorAll('.blessing-choice-btn').forEach(btn => {
    btn.onclick = () => {
      if (resolved || !ctx.battle || ctx.battle.matchId !== battle.matchId || ctx.battle.ended || ctx.battle.paused) return;
      resolved = true;
      const bid = btn.dataset.blessing;
      solo.awaitingBlessing = false;
      ov.classList.add('hidden');
      choicesEl.innerHTML = '';

      if (bid === 'full_heal') {
        p1.hp = p1.maxHp;
        showToast('❤️ 血量全滿！');
      } else if (bid === 'atk_up') {
        solo.blessings.atkBonus = +((solo.blessings.atkBonus || 0) + 0.15).toFixed(2);
        syncPlayerAuraDom(battle);
        const totalAtkPct = Math.round(solo.blessings.atkBonus * 100);
        showToast(totalAtkPct > 15
          ? `⚔️ 整場一般攻擊累計 +${totalAtkPct}%！`
          : '⚔️ 整場一般攻擊 +15%！');
      } else if (bid === 'hint_cap') {
        solo.blessings.maxHints = Math.min(4, (solo.blessings.maxHints || 2) + 1);
        solo.hintsLeft = solo.blessings.maxHints;
        showToast(`💡 每層提示 ×${solo.blessings.maxHints}！`);
      } else if (bid === 'ult_up') {
        solo.blessings.ultBonus = +((solo.blessings.ultBonus || 0) + 0.25).toFixed(2);
        syncPlayerAuraDom(battle);
        const totalUltPct = Math.round(solo.blessings.ultBonus * 100);
        showToast(totalUltPct > 25
          ? `⚡ 整場必殺技累計 +${totalUltPct}%！`
          : '⚡ 整場必殺技 +25%！');
      } else if (bid === 'aura_atk') {
        solo.blessings.atkBonus = +((solo.blessings.atkBonus || 0) + 0.20).toFixed(2);
        solo.blessings.auraTier = Math.min(3, (solo.blessings.auraTier || 0) + 1);
        syncPlayerAuraDom(battle);
        spawnSuperTierUpVfx(1, solo.blessings.auraTier);
        spawnFloatText(1, '🔥 鬥氣覺醒！', '#fde047', -28);
        SFX.zakkBuff();
        const totalAtkPct = Math.round(solo.blessings.atkBonus * 100);
        showToast(`🔥 鬥氣覺醒 ${solo.blessings.auraTier} 階 · 一般攻擊累計 +${totalAtkPct}%！`);
      } else if (bid === 'aura_ult') {
        solo.blessings.ultBonus = +((solo.blessings.ultBonus || 0) + 0.35).toFixed(2);
        solo.blessings.auraTier = Math.min(3, (solo.blessings.auraTier || 0) + 1);
        solo.blessings.ultEvoTier = Math.min(3, (solo.blessings.ultEvoTier || 0) + 1);
        syncPlayerAuraDom(battle);
        spawnSuperTierUpVfx(1, Math.max(solo.blessings.auraTier, solo.blessings.ultEvoTier));
        spawnFloatText(1, '⚡ 絕招進化！', '#38bdf8', -28);
        SFX.zakkBuff();
        const totalUltPct = Math.round(solo.blessings.ultBonus * 100);
        showToast(`⚡ 絕招進化 ${solo.blessings.ultEvoTier} 階 · 必殺技累計 +${totalUltPct}%！`);
      }
      // Refresh cross-day checkpoint with the newly picked blessing & updated HP
      saveEndlessCheckpoint(ctx.state, p1.rawName, buildEndlessCheckpointPayload(battle, nextFloorCfg.floor));
      saveState();

      SFX.goldenHit();
      updateAllHud();

      const artStyle = battle.artStyle === 'style2' ? 'style2' : 'style1';
      const { enemyName, traitHint } = formatEndlessEnemyBannerInfo(nextFloorCfg, artStyle);
      const cdOv = $('countdown-overlay');
      if (cdOv) {
        cdOv.innerHTML = `
          <div class="countdown-stage phase-go">
            <div class="countdown-ribbon"></div>
            <div class="countdown-ring"></div>
            <div class="countdown-word" data-text="第 ${nextFloorCfg.floor} 層">第 ${nextFloorCfg.floor} 層</div>
            <div class="countdown-sub">${iconizeHtml(`迎接對手 · ${enemyName}${traitHint}`)}</div>
          </div>
        `;
        cdOv.classList.remove('hidden');
      }
      scheduleBattleTimer(() => {
        const curBattle = ctx.battle;
        if (!curBattle || curBattle.matchId !== battle.matchId || curBattle.ended) return;
        enterEndlessFloor(curBattle, nextFloorCfg);
      }, 950, { key: 'solo-stage-next' });
    };
  });

  ov.classList.remove('hidden');
  updateAllHud();
  syncSoloQuizHeader();
}

export function advanceSoloStage() {
  const battle = ctx.battle;
  if (!battle || !battle.solo || battle.ended || battle.solo.stageAdvancing) return;
  const solo = battle.solo;
  const isEndless = !!solo.isEndless;
  const nextIdx = solo.stageIdx + 1;
  if (!isEndless && nextIdx >= solo.totalStages) {
    finishBattle(1);
    return;
  }

  solo.stageAdvancing = true;
  solo.awaitingContinue = false;
  battle.active = false;

  // Cancel any pending question, super-freeze, cutin, or delayed super-hit timers cleanly
  if (battle.timers) {
    for (const entry of [...battle.timers]) {
      if (
        entry.key === 'nextq-1' ||
        entry.key === 'super-freeze' ||
        entry.key === 'cutin' ||
        entry.key === 'super-anim-1' ||
        entry.key === 'super-hit-1' ||
        entry.key === 'heal-vfx-1' ||
        entry.key === 'boss-charge-float' ||
        entry.key === 'mist-veil' ||
        entry.key === 'atb-strike'
      ) {
        cancelTimerEntry(battle, entry);
      }
    }
  }
  if (solo.atb) solo.atb.progress = 0;
  syncEnemyAtbDom(battle);
  clearMistVeil(battle, false);
  syncCloneDom(battle);
  $('btn-clone-toggle')?.classList.add('hidden');
  if (battle.cutinRafId) {
    cancelAnimationFrame(battle.cutinRafId);
    battle.cutinRafId = null;
  }
  clearTapRushState(battle);
  battle.superFreeze = false;
  battle.superFreezeAt = 0;
  battle.superFreezeUntil = 0;
  if (battle.players?.[1]) battle.players[1]._invulnDuringSuperCast = false;
  if (battle.players?.[2]) battle.players[2]._invulnDuringSuperCast = false;
  $('quiz-deck')?.classList.remove('super-frozen');
  $('quiz-freeze-pill')?.classList.add('hidden');
  $('cutin-banner')?.classList.remove('show');
  $('boss-charge-p1')?.classList.add('hidden');
  const mem1 = $('memory-card-p1');
  if (mem1) {
    mem1.classList.add('hidden');
    mem1.classList.remove('solo-interactive');
  }

  // CRITICAL BUG FIX: reset P1 super energy so leftover super never carries over to next stage/floor
  const p1 = battle.players[1];
  p1.energy = 0;
  p1._wasSuperReady = false;
  $('super-dock-p1')?.classList.add('hidden');

  if (isEndless) {
    const clearedFloor = solo.floor || 1;
    solo.clearedFloors = clearedFloor;
    solo.runClearedCount = (solo.runClearedCount || 0) + 1;
    const curCfg = solo.currentFloorCfg;
    const isBossClear = clearedFloor % 5 === 0;
    if (isBossClear) solo.bossClears = (solo.bossClears || 0) + 1;
    const isGolden = curCfg?.mutationId === 'golden';
    const beatChampShadow = !!curCfg?.championShadow;
    if (beatChampShadow) solo.champDefeated = true;

    let healPct = isBossClear ? 0.30 : (clearedFloor <= 5 ? 0.25 : (clearedFloor <= 10 ? 0.20 : 0.15));
    if (isGolden) healPct += 0.25;
    if (beatChampShadow) healPct += 0.15;
    healPct += (solo.levelPerks?.extraHealPct || 0);

    // Check if player just overtook a rival on the Hall of Fame
    const selfClean = normalizePlayerName(p1.rawName);
    const hallSnap = getEndlessHallSnapshot(ctx.state.endlessHall);
    if (!solo.overtakenNames) solo.overtakenNames = new Set();
    const newlyOvertaken = hallSnap.topFloors.filter(e =>
      !e.jumpStart
      && e.reachedFloor > 0
      && e.reachedFloor < clearedFloor
      && e.reachedFloor >= (solo.startFloor || 1)
      && (!selfClean || e.name !== selfClean)
      && !solo.overtakenNames.has(e.name)
    );
    let overtakenBanner = '';
    if (newlyOvertaken.length) {
      newlyOvertaken.forEach(e => solo.overtakenNames.add(e.name));
      const topPassed = newlyOvertaken[0];
      healPct += 0.10;
      overtakenBanner = `👑 超越 ${topPassed.name}！ · `;
      spawnFloatText(1, `👑 超越 ${topPassed.name}！`, '#fde047', -32);
      SFX.goldenHit();
    }
    if (beatChampShadow) {
      spawnFloatText(1, '👑 王座奪取！', '#fde047', -48);
      SFX.zakkBuff();
    }

    const healAmt = Math.round(p1.maxHp * healPct);
    const beforeHp = p1.hp;
    p1.hp = Math.min(p1.maxHp, p1.hp + healAmt);
    const actualHeal = p1.hp - beforeHp;
    p1.shield = ctx.state.policy.shieldEnabled;
    solo.hintsLeft = solo.blessings?.maxHints || 2;
    solo.bossHits = 0;
    solo.voltHits = 0;
    solo.bossCharged = false;

    const hpScale = (ctx.state.policy.maxHp || 2000) / 2000;
    const rawNextFloorCfg = generateEndlessFloor(clearedFloor + 1, {
      p1HeroId: p1.hero.id,
      hpScale,
      recentHeroIds: solo.recentHeroIds || [],
      recentMutations: solo.recentMutations || [],
      recentSpecialties: solo.recentSpecialties || [],
      heroIds: HEROES.map(h => h.id)
    });
    const nextFloorCfg = decorateEndlessChampionShadow(rawNextFloorCfg, p1.rawName);
    if (!nextFloorCfg.championShadow) {
      nextFloorCfg.towerEnemyId = pickShonenTowerEnemyId(nextFloorCfg, {
        recentEnemyIds: solo.recentTowerEnemyIds || [],
        recentBossIds: solo.recentTowerBossIds || []
      });
    }
    const artStyle = battle.artStyle === 'style2' ? 'style2' : 'style1';
    const { enemyName, traitHint } = formatEndlessEnemyBannerInfo(nextFloorCfg, artStyle);

    // Save cross-day checkpoint automatically after every cleared floor (retain pending Boss blessing if closed before pick)!
    const cpPayload = buildEndlessCheckpointPayload(battle, nextFloorCfg.floor, isBossClear ? clearedFloor : 0);
    if (cpPayload) {
      saveEndlessCheckpoint(ctx.state, p1.rawName, cpPayload);
      saveState();
    }

    $('fighter-p2')?.classList.add('ko');
    $('fighter-p1')?.classList.add('winner-dance');
    spawnVictoryConfetti(1, p1);
    SFX.win();
    updateAllHud();

    const goldPrefix = curCfg?.mutation
      ? (artStyle === 'style2' ? curCfg.mutation.prefix2 : curCfg.mutation.prefix1)
      : (artStyle === 'style2' ? '極金' : '黃金');
    const healNote = actualHeal > 0
      ? (isGolden ? `👑 ${goldPrefix}補血 +${actualHeal} · ` : `💚 補血 +${actualHeal} · `)
      : '💚 滿血 · ';
    const nextTarget = getNextHallTarget(ctx.state.endlessHall, clearedFloor, p1.rawName);
    const targetHint = (nextTarget && nextTarget.diff <= 3)
      ? ` · 🎯 差 ${nextTarget.diff} 層超越 ${nextTarget.name}`
      : '';
    const ov = $('countdown-overlay');
    if (ov) {
      const headline = beatChampShadow
        ? '👑 冠軍幻影擊破！'
        : (isBossClear ? `第 ${clearedFloor} 層魔王突破！` : `第 ${clearedFloor} 層突破！`);
      const subline = isBossClear
        ? `${overtakenBanner}${healNote}準備選擇強化！${targetHint}`
        : `${overtakenBanner}${healNote}前往第 ${nextFloorCfg.floor} 層 · ${enemyName}${traitHint}${targetHint}`;
      ov.innerHTML = `
        <div class="countdown-stage phase-go">
          <div class="countdown-ribbon"></div>
          <div class="countdown-ring"></div>
          <div class="countdown-word" data-text="${escapeHtml(headline)}">${escapeHtml(headline)}</div>
          <div class="countdown-sub">${iconizeHtml(subline)}</div>
        </div>
      `;
      ov.classList.remove('hidden');
    }

    if (isBossClear) {
      scheduleBattleTimer(() => {
        const curBattle = ctx.battle;
        if (!curBattle || curBattle.matchId !== battle.matchId || curBattle.ended) return;
        if (ov) {
          ov.classList.add('hidden');
          ov.innerHTML = '';
        }
        showEndlessBlessingOverlay(curBattle, clearedFloor, nextFloorCfg);
      }, 1150, { key: 'endless-blessing-open' });
    } else {
      scheduleBattleTimer(() => {
        const curBattle = ctx.battle;
        if (!curBattle || curBattle.matchId !== battle.matchId || curBattle.ended) return;
        enterEndlessFloor(curBattle, nextFloorCfg);
      }, 1450, { key: 'solo-stage-next' });
    }
    return;
  }

  const curCfg = solo.lineup[solo.stageIdx];
  const nextCfg = solo.lineup[nextIdx];

  // Heal P1 by 35% + restore shield + refresh 2 hints for the next stage
  const healAmt = Math.round(p1.maxHp * 0.35);
  const beforeHp = p1.hp;
  p1.hp = Math.min(p1.maxHp, p1.hp + healAmt);
  const actualHeal = p1.hp - beforeHp;
  p1.shield = ctx.state.policy.shieldEnabled;
  solo.hintsLeft = 2;
  solo.bossHits = 0;
  solo.bossCharged = false;

  $('fighter-p2')?.classList.add('ko');
  $('fighter-p1')?.classList.add('winner-dance');
  spawnVictoryConfetti(1, p1);
  SFX.win();
  updateAllHud();

  const ov = $('countdown-overlay');
  if (ov) {
    const healNote = actualHeal > 0 ? `💚 補血 +${actualHeal} · ` : '💚 滿血 · ';
    const isNextDragon = nextCfg.heroId === 'zakk_mecha' || !!nextCfg.isHiddenDragon;
    const dragonLabel = battle.artStyle === 'style2' ? '機神' : '機甲龍王';
    const nextDest = isNextDragon ? `${nextCfg.label} · 🐉 ${dragonLabel}降臨！` : nextCfg.label;
    ov.innerHTML = `
      <div class="countdown-stage phase-go">
        <div class="countdown-ribbon"></div>
        <div class="countdown-ring"></div>
        <div class="countdown-word" data-text="${curCfg.label}突破！">${curCfg.label}突破！</div>
        <div class="countdown-sub">${iconizeHtml(`${healNote}前往${nextDest}`)}</div>
      </div>
    `;
    ov.classList.remove('hidden');
  }

  scheduleBattleTimer(() => {
    const curBattle = ctx.battle;
    if (!curBattle || curBattle.matchId !== battle.matchId || curBattle.ended) return;
    solo.stageIdx = nextIdx;
    const artStyle = curBattle.artStyle === 'style2' ? 'style2' : 'style1';
    const themeCfg = getStageTheme(nextCfg.theme, artStyle);
    const h2 = getHero(resolveSoloEnemyHeroId(nextCfg, artStyle), artStyle);
    const s2 = getHeroStats(nextCfg.heroId, '');
    const p2 = curBattle.players[2];
    const isDragon = h2.id === 'zakk_mecha';
    const dragonLabel = artStyle === 'style2' ? '機神' : '機甲龍王';

    // Enforce zero super carryover on new stage entry
    p1.energy = 0;
    p1._wasSuperReady = false;
    $('super-dock-p1')?.classList.add('hidden');

    curBattle.stageTheme = nextCfg.theme;
    curBattle._stageMetrics = null;
    curBattle._hudCache = null;
    p2.hero = h2;
    p2.gender = (h2.id === 'oni_boss' || h2.isMob) ? 'm' : (nextCfg.gender || h2.defaultGender || 'f');
    p2.stats = s2;
    p2.name = nextCfg.boss ? (isDragon ? dragonLabel : (h2.id === 'oni_boss' ? '獄炎修羅' : '魔王')) : h2.short;
    p2.maxHp = nextCfg.hp;
    p2.hp = nextCfg.hp;
    p2.hpStage = 1;
    p2.shield = false;
    p2.energy = 0;
    p2.combo = 0;
    p2.awakened = false;
    p2.invulnUntil = 0;

    resetAttackAnims();
    const stageEl = $('arena-stage');
    if (stageEl) stageEl.className = `arena-stage ${themeCfg.stageClass}`;
    const sceneEl = $('arena-scene');
    if (sceneEl) sceneEl.innerHTML = getStageSceneSvg(nextCfg.theme, artStyle);

    const f1El = $('fighter-p1');
    if (f1El) f1El.classList.remove('winner-dance', 'hurt');
    const f2El = $('fighter-p2');
    if (f2El) {
      f2El.className = 'fighter-wrap p2 hp-full' + (nextCfg.boss ? ' boss-aura' : '') + ((isDragon || h2.id === 'oni_boss') ? ' zakk-giant' : '');
      const svg2 = $('fighter-svg-p2');
      if (svg2) svg2.innerHTML = renderBattleHeroSvg(h2, p2.gender);
      f2El._spritesHydrated = false;
      ensureSpritesHydrated(f2El);
      preloadHeroSprites(h2, p2.gender);
    }

    updateP2StagePlate(h2, artStyle);

    if ($('hud-p2-name')) {
      setUiText($('hud-p2-name'), nextCfg.boss
        ? (isDragon ? `🐉 魔王 · ${dragonLabel}` : `👹 魔王 · ${h2.short}`)
        : `${nextCfg.stage === 2 ? '🟡' : '🟢'} ${h2.short}`);
    }

    const subjLbl = getSoloSubjectLabel(curBattle.wb);
    const badgeBase = `第 ${nextIdx + 1}/${solo.totalStages} 關 · ${subjLbl}`;
    curBattle.modeBadgeBase = badgeBase;
    if ($('hud-mode-badge')) $('hud-mode-badge').textContent = badgeBase;

    if (ov) {
      ov.classList.add('hidden');
      ov.innerHTML = '';
    }
    solo.stageAdvancing = false;
    curBattle.active = true;
    curBattle.lastTick = performance.now();
    if (ctx.state.policy.bgmOn && !curBattle.paused) BGM.start();
    if (isDragon) SFX.zakkBuff();
    SFX.go();
    updateAllHud();
    nextQuestion(1);
    syncSoloQuizHeader();
  }, 1450, { key: 'solo-stage-next' });
}

// Record persistent AI win/loss tally per difficulty tier; returns the headline suffix
function recordAiTally(winnerSide) {
  const { state } = ctx;
  if (state.policy.playMode !== 'ai') return '';
  const lvl = state.policy.aiLevel || 'normal';
  if (!state.aiRecord) state.aiRecord = { easy: { w: 0, l: 0 }, normal: { w: 0, l: 0 }, hard: { w: 0, l: 0 } };
  if (!state.aiRecord[lvl]) state.aiRecord[lvl] = { w: 0, l: 0 };
  if (winnerSide === 1) state.aiRecord[lvl].w++;
  else state.aiRecord[lvl].l++;
  saveState();
  const tierLbl = (AI_TIERS[lvl] || AI_TIERS.normal).label;
  return `（對${tierLbl} AI：${state.aiRecord[lvl].w} 勝 ${state.aiRecord[lvl].l} 負）`;
}

function recordSoloTally(battle, winnerSide) {
  if (!battle.solo) return { endlessNewBest: false, clearedFloors: 0, runClearedCount: 0, startFloor: 1 };
  const { state } = ctx;
  const reviewed = battle.solo.seenWords ? battle.solo.seenWords.size : 0;
  if (battle.solo.isEndless) {
    if (!state.endlessRecord) state.endlessRecord = { bestFloor: 0, totalFloors: 0, bestRunWords: 0 };
    const { startFloor, clearedFloors, runClearedCount } = computeEndlessRunTally(battle.solo);
    const prevBest = state.endlessRecord.bestFloor || 0;
    const endlessNewBest = clearedFloors > 0 && clearedFloors > prevBest;
    state.endlessRecord.bestFloor = Math.max(prevBest, clearedFloors);
    state.endlessRecord.totalFloors = (state.endlessRecord.totalFloors || 0) + runClearedCount;
    state.endlessRecord.bestRunWords = Math.max(state.endlessRecord.bestRunWords || 0, reviewed);
    clearEndlessCheckpoint(state, battle.players?.[1]?.rawName || '');
    ctx._homeShowcaseDirty = true;
    saveState();
    return { endlessNewBest, clearedFloors, runClearedCount, startFloor };
  }
  if (battle.solo.isDrill && state.policy.playMode === 'endless') {
    return { endlessNewBest: false, clearedFloors: 0, runClearedCount: 0, startFloor: 1 };
  }
  if (!state.soloRecord) state.soloRecord = { clears: 0, bestStage: 0, wordsReviewed: 0 };
  state.soloRecord.wordsReviewed = (state.soloRecord.wordsReviewed || 0) + reviewed;
  if (!battle.solo.isDrill) {
    const clearedStages = winnerSide === 1 ? battle.solo.totalStages : battle.solo.stageIdx;
    state.soloRecord.bestStage = Math.max(state.soloRecord.bestStage || 0, clearedStages);
    if (winnerSide === 1) state.soloRecord.clears = (state.soloRecord.clears || 0) + 1;
  }
  saveState();
  return { endlessNewBest: false, clearedFloors: 0, runClearedCount: 0, startFloor: 1 };
}

// Show dramatic K.O. banner + Hero Victory Declaration Quote on stage
function showKoBanner(copy, winP, loseP, winQuote) {
  const koSub = $('ko-banner-sub');
  const koQuote = $('ko-banner-quote');
  const winSpeaker = (winP.hero?.id === 'zakk_mecha' && winP.name?.includes('機甲龍王')) ? '機甲龍王' : winP.hero.short;
  if (koSub) setUiText(koSub, copy.koSub(formatFighterName(winP), loseP.name));
  if (koQuote) koQuote.textContent = `${winSpeaker}：${winQuote}`;
  $('ko-banner')?.classList.remove('hidden');
}

function spawnVictoryConfetti(winnerSide, winP) {
  const winAnchor = getFighterAnchor(winnerSide);
  for (let i = 0; i < 42; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 5.0;
    vfxParticles.push({
      x: winAnchor.x + (Math.random() - 0.5) * 40,
      y: winAnchor.y - 20 + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.2,
      r: 4 + Math.random() * 4.5,
      color: i % 2 === 0 ? '#fde047' : winP.hero.color,
      shape: i % 3 === 0 ? 'star5' : 'circle',
      life: 1.4
    });
  }
}

// Update roster career stats; personal record breakthroughs are computed BEFORE the stats are updated
function recordStudentStats(battle, winnerSide, opts = {}) {
  const { state } = ctx;
  const newRecords = { 1: [], 2: [] };
  if (!state.policy.rosterEnabled) return newRecords;
  const isSingleSide2 = state.policy.playMode === 'ai' || state.policy.playMode === 'solo' || state.policy.playMode === 'endless';
  const clearedFloors = opts.clearedFloors || 0;
  [1, 2].forEach(side => {
    if (isSingleSide2 && side === 2) return;
    const pl = battle.players[side];
    const countedWin = opts.earlyCashOut ? (side === 1 && clearedFloors > 0) : (side === winnerSide);
    if (pl.name && pl.name !== pl.hero.short && pl.name !== 'P1' && pl.name !== 'P2') {
      const prev = state.studentStats[pl.name];
      if (!prev) {
        state.studentStats[pl.name] = { games: 0, wins: 0, correct: 0, wrong: 0, maxCombo: 0, bestMs: 0 };
      }
      const st = state.studentStats[pl.name];
      if (pl.maxCombo >= 3 && pl.maxCombo > (st.maxCombo || 0)) {
        newRecords[side].push(`🔥 連擊新紀錄 ×${pl.maxCombo}`);
      }
      if (Number.isFinite(pl.fastestMs) && pl.fastestMs > 0 && (!st.bestMs || pl.fastestMs < st.bestMs)) {
        newRecords[side].push(`⚡ 最快答題 ${(pl.fastestMs / 1000).toFixed(2)} 秒`);
        st.bestMs = Math.round(pl.fastestMs);
      }
      if (countedWin && st.wins === 0) {
        newRecords[side].push('🏆 生涯首勝達成！');
      }
      st.games++;
      if (countedWin) st.wins++;
      st.correct += pl.correct;
      st.wrong += pl.wrong;
      st.maxCombo = Math.max(st.maxCombo || 0, pl.maxCombo);
    }
  });
  saveState();
  return newRecords;
}

export function computeMatchMedals(pl, isWinner) {
  let mainMedal;
  if (isWinner) {
    if (pl.shieldClutched || pl.hadLowHp) mainMedal = { icon: '👑', label: '殘血逆轉戰神', cls: 'gold', tip: '血量曾低於 30% 或觸發保命護盾後成功逆轉獲勝！' };
    else if (pl.wrong === 0 && pl.correct >= 4) mainMedal = { icon: '🌟', label: '全對零失誤大師', cls: 'gold', tip: '本局答對 4 題以上且完全零失誤獲勝！' };
    else if (pl.speedCrits >= 3) mainMedal = { icon: '⚡', label: '閃電手速王', cls: 'cyan', tip: '本局達成 3 次以上快速閃電暴擊答對！' };
    else if (pl.maxCombo >= 5) mainMedal = { icon: '🔥', label: '連斬霸主', cls: 'orange', tip: '本局連續答對達 5 題以上且拿下勝利！' };
    else if (pl.revengeHits >= 2) mainMedal = { icon: '⚔️', label: '錯題再考王者', cls: 'purple', tip: '本局成功訂正答對 2 次以上錯題並贏得勝利！' };
    else mainMedal = { icon: '🏆', label: '答題制霸勇者', cls: 'gold', tip: '憑穩定作答實力贏得本局勝利！' };
  } else {
    // 敗者保底高光稱號（保護自尊，肯定本局亮點！）
    if (pl.shieldClutched || pl.awakened) mainMedal = { icon: '🛡️', label: '鋼鐵不屈鬥士', cls: 'orange', tip: '殘血覺醒或靠護盾撐到最後一刻，硬是沒倒下！' };
    else if (pl.revengeHits >= 1) mainMedal = { icon: '⚔️', label: '錯題再考達人', cls: 'purple', tip: '本局成功把先前答錯的題目重新答對！' };
    else if (pl.speedCrits >= 2) mainMedal = { icon: '⚡', label: '疾風閃電快手', cls: 'cyan', tip: '本局達成 2 次以上極速閃電作答！' };
    else if (pl.goldenHits >= 1) mainMedal = { icon: '🌟', label: '黃金加倍獵手', cls: 'gold', tip: '本局成功拿下高傷害黃金加倍題！' };
    else if (pl.maxCombo >= 3) mainMedal = { icon: '🔥', label: '連擊挑戰者', cls: 'orange', tip: '本局達成連續答對 3 題以上的精彩連擊！' };
    else mainMedal = { icon: '💪', label: '熱血挑戰戰士', cls: 'cyan', tip: '打完整場對決不放棄，記住本局錯題下次就能反超！' };
  }
  const subMedals = [];
  if (pl.speedCrits > 0) subMedals.push({ text: `⚡ 閃電暴擊 ×${pl.speedCrits}`, tip: '快速答對的次數，每次傷害提升 1.25 倍。' });
  if (pl.goldenHits > 0) subMedals.push({ text: `🌟 黃金加倍題 ×${pl.goldenHits}`, tip: '答對黃金加倍題的次數，傷害 1.8 倍並直接 +2 能量。' });
  if (pl.revengeHits > 0) subMedals.push({ text: `⚔️ 錯題再考 ×${pl.revengeHits}`, tip: '答錯題目稍後再考成功答對的次數，每次 +2 能量並補血 +80。' });
  if (pl.healCrits > 0) subMedals.push({ text: `✨ 暴擊回血 ×${pl.healCrits}`, tip: '補血時觸發 10% 奇蹟暴擊（補血量 1.5 倍）的次數。' });
  if (pl.shieldClutched) subMedals.push({ text: '🛡️ 護盾保命', tip: '保命護盾擋下致命傷害，保留 1 滴血並瞬間集滿能量反攻！' });
  return { mainMedal, subMedals: subMedals.slice(0, 3) };
}

function computeNearMissHighlight(pl, opp) {
  if (!pl || !opp) return '';
  const oppHpPct = opp.maxHp > 0 ? (opp.hp / opp.maxHp) : 1;
  const fixedCount = (pl.wrongList || []).filter(w => w.fixed).length;
  if (oppHpPct <= 0.25 && opp.hp > 0) {
    return `🔥 只差一點翻盤！對手僅剩 ${opp.hp} 血${fixedCount > 0 ? ` · 本局學會 ${fixedCount} 題` : ''}`;
  }
  if (Number.isFinite(pl.fastestMs) && Number.isFinite(opp.fastestMs) && pl.fastestMs < opp.fastestMs && pl.fastestMs < 60000) {
    return `⚡ 手速勝出！最快 ${(pl.fastestMs / 1000).toFixed(2)} 秒超越對手`;
  }
  if (pl.maxCombo >= 3 && pl.maxCombo >= opp.maxCombo) {
    return `⚔️ 連擊不落人後！最高 ×${pl.maxCombo} 連擊`;
  }
  if (fixedCount > 0) {
    return `📖 本局逆襲學會 ${fixedCount} 個錯題，實力升級！`;
  }
  if (pl.correct >= Math.max(1, opp.correct - 1)) {
    return `🎯 實力伯仲！答對 ${pl.correct} 題，下一局就逆轉！`;
  }
  return '';
}

function renderWrongChips(pl, maxCount = 8) {
  const sortedWrong = [...pl.wrongList].sort((a, b) => Number(!!a.fixed) - Number(!!b.fixed));
  if (!sortedWrong.length) {
    if (!pl.correct && !pl.wrong) {
      return '<span style="color:var(--text-muted); font-size:13px; font-weight:700;">本局尚未作答</span>';
    }
    return `<span style="color:var(--ok); font-size:13px; font-weight:700;">${renderUiIcon('sparkStar', { size: 'sm' })} 本局全對・零失誤！</span>`;
  }
  return sortedWrong.slice(0, maxCount).map(w => {
    const fixedCls = w.fixed ? ' fixed' : '';
    const spIco = renderUiIcon('sound', { size: 'sm' });
    const prefix = w.fixed ? `✓ 已學會 ${spIco} ` : `● ${spIco} `;
    if (w.isClock) {
      const tipAttr = w.fixed
        ? `原本看錯時間，後來在錯題再考答對學會了！點擊唸出時間`
        : `本局看錯時間，點擊唸出正確時間`;
      return `<button type="button" class="wrong-chip speakable${fixedCls}" data-speech-zh="${escapeHtml(w.zh)}" title="${tipAttr}">${prefix}${escapeHtml(w.en)}（${escapeHtml(w.zh)}）</button>`;
    }
    if (w.isZhuyin) {
      const tipAttr = w.fixed ? `原本聽錯，後來在錯題再考答對學會了！點擊重聽` : `本局聽錯注音，點擊重聽`;
      return `<button type="button" class="wrong-chip speakable${fixedCls}" data-speech-zh="${escapeHtml(w.zh)}" title="${tipAttr}">${prefix}${escapeHtml(w.en)}（${escapeHtml(w.zh)}）</button>`;
    }
    if (w.isMath) {
      const zhSpoken = `${w.en.replace(/\+/g, '加').replace(/-/g, '減')} 等於 ${w.zh}`;
      const tipAttr = w.fixed
        ? `原本算錯，後來在錯題再考答對學會了！點擊唸出算式`
        : `本局算錯題目，點擊唸出正確答案`;
      return `<button type="button" class="wrong-chip speakable${fixedCls}" data-speech-zh="${escapeHtml(zhSpoken)}" title="${tipAttr}">${prefix}${escapeHtml(w.en)} = ${escapeHtml(w.zh)}</button>`;
    }
    const tipAttr = w.fixed
      ? `原本答錯，後來在錯題再考答對學會了！點擊重聽：${escapeHtml(w.en)}`
      : `本局答錯題目，點擊聽發音再記一次：${escapeHtml(w.en)}`;
    return `<button type="button" class="wrong-chip speakable${fixedCls}" data-word="${escapeHtml(w.en)}" title="${tipAttr}">${prefix}${escapeHtml(w.en)} · ${escapeHtml(w.zh)}</button>`;
  }).join('');
}

function renderResultBox(pl, opp, isWin, records) {
  const { mainMedal, subMedals } = computeMatchMedals(pl, isWin);
  const bestMeta = pl.maxCombo >= 1 ? getComboMeta(pl.maxCombo) : null;
  const comboBadge = bestMeta
    ? `<span class="res-combo-badge tier-${bestMeta.tier}">${bestMeta.stars} ${bestMeta.shortTitle} ×${pl.maxCombo}</span>`
    : '<span>無連擊（×0）</span>';
  const loseQuote = HERO_LOSE_QUOTES[pl.hero.id] || HERO_LOSE_QUOTES.blaze;
  const nearMissText = !isWin ? computeNearMissHighlight(pl, opp) : '';
  const nearMissHtml = nearMissText
    ? `<div class="res-nearmiss-banner">${iconizeHtml(nearMissText)}</div>`
    : '';
  // Winner quote already appears prominently in #ko-banner-quote above the dock; show encouraging quote only for runner-up
  const quoteHtml = isWin
    ? ''
    : `<div class="res-quote lose-quote">${renderUiIcon('fire', { size: 'sm' })} ${escapeHtml(loseQuote)}</div>`;
  const recordHtml = records.length
    ? `<div class="res-record-ribbon res-tip-target" data-tip="🎉 個人紀錄：本局表現超越自己之前的最佳成績！" title="超越自己之前的最佳成績">${renderUiIcon('party', { size: 'sm' })} 突破個人紀錄：${iconizeHtml(records.join(' · '), { size: 'sm' })}</div>`
    : '';
  const subMedalHtml = subMedals.length
    ? `<div class="res-sub-medals">${subMedals.map(m => `<button type="button" class="res-sub-medal res-tip-target" data-tip="${escapeHtml(m.text)}：${escapeHtml(m.tip)}" title="${escapeHtml(m.tip)}">${iconizeHtml(m.text, { size: 'sm' })}</button>`).join('')}</div>`
    : '';
  const fastStr = Number.isFinite(pl.fastestMs) && pl.fastestMs < 60000
    ? `${(pl.fastestMs / 1000).toFixed(2)} 秒`
    : '-';
  const wrongHtml = renderWrongChips(pl, 8);
  const titleLabel = pl.name === pl.hero.short ? pl.hero.short : `${escapeHtml(pl.name)} · ${pl.hero.short}`;
  return `
        <div class="result-box ${isWin ? 'winner' : ''}">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <span style="font-size:16px; font-weight:900;">${renderUiIcon(isWin ? 'crown' : 'dizzy')} ${titleLabel}</span>
            <button type="button" class="res-medal ${mainMedal.cls} res-tip-target" data-tip="${mainMedal.icon} ${escapeHtml(mainMedal.label)}：${escapeHtml(mainMedal.tip)}" title="${escapeHtml(mainMedal.tip)}">${renderUiIcon(mainMedal.icon)} ${mainMedal.label} <span class="tip-dot">ⓘ</span></button>
          </div>
          ${nearMissHtml}
          ${recordHtml}
          ${quoteHtml}
          ${subMedalHtml}
          <div class="stat-line res-tip-target" data-tip="❤️ 剩餘血量：對戰結束時剩餘的血量與最大血量上限。" title="對戰結束時剩餘的血量與最大血量上限"><span class="stat-lbl">剩餘血量 <span class="tip-dot">ⓘ</span></span><strong>${pl.hp} / ${pl.maxHp}</strong></div>
          <div class="stat-line res-tip-target" data-tip="⚡ 答對題數 / 最快答題：本局答對的題目總數，以及單題最快答對秒數。" title="本局答對總題數與最快單題作答秒數"><span class="stat-lbl">答對題數 / 最快答題 <span class="tip-dot">ⓘ</span></span><strong>${pl.correct} 題 · ${renderUiIcon('bolt', { size: 'sm' })} ${fastStr}</strong></div>
          <div class="stat-line res-tip-target" data-tip="🔥 最高連擊稱號：本局連續答對不斷線的最高次數（依連擊數分為 6 階稱號，連擊越高傷害與特效越強）。" title="本局連續答對不斷線的最高次數"><span class="stat-lbl">最高連擊稱號 <span class="tip-dot">ⓘ</span></span>${comboBadge}</div>
          <div style="margin-top:8px; font-size:12.5px; font-weight:800; color:var(--text-muted);">${renderUiIcon('notes', { size: 'sm' })} 本局錯題（點擊可聽發音）：</div>
          <div class="wrong-chip-list">${wrongHtml}</div>
        </div>
      `;
}

function getSelectedWordbankObjects(state) {
  const ids = Array.isArray(state?.selectedWbIds) ? state.selectedWbIds : [];
  const list = (state?.wordbanks || []).filter(w => ids.includes(w.id));
  if (ids.includes(WEAK_WB_ID)) {
    const weakWb = buildWeakWordbank(state.weakWords);
    if (weakWb) list.unshift(weakWb);
  }
  return list;
}

function buildEndlessRunSummary(battle, finishOpts) {
  const { state } = ctx;
  const pl = battle.players[1];
  const solo = battle.solo;
  const dateKey = getLocalDateKey();
  const rawName = normalizePlayerName(pl.rawName);
  const selectedWbs = getSelectedWordbankObjects(state);
  const wbTag = resolveWordbankShortLabel(selectedWbs);
  const wbWeight = resolveWordbankXpWeight(selectedWbs);
  const wbKey = [...(state.selectedWbIds || [])].sort().join(',') || 'default';
  const startFloor = finishOpts.startFloor || solo.startFloor || 1;
  const clearedFloors = finishOpts.clearedFloors || 0;
  const runClearedCount = finishOpts.runClearedCount ?? clearedFloors;
  const bossClears = solo.bossClears || 0;
  const isZakk = !!pl.stats?.zakkBuff;
  const isStandard = !solo.wasNonStandard && isEndlessStandardRun({
    startFloor,
    maxHp: state.policy.maxHp,
    p1DmgMult: state.policy.p1DmgMult,
    isZakk
  });
  const score = calcEndlessScore({
    runClearedCount,
    bossClears,
    maxCombo: pl.maxCombo || 0,
    correct: pl.correct || 0,
    speedCrits: pl.speedCrits || 0,
    champDefeated: !!solo.champDefeated
  });

  const dailySpent = rawName ? getDailyWbXpSpent(state.studentStats, rawName, wbKey, dateKey) : 0;
  const xpPreview = calcEndlessRunXp({
    correct: pl.correct || 0,
    runClearedCount,
    bossClears,
    revengeHits: pl.revengeHits || 0,
    wbTierWeight: wbWeight,
    dailyWbXpBefore: dailySpent
  });

  let xpAward = null;
  if (rawName && !isZakk) {
    xpAward = awardPlayerXp(state, {
      playerName: rawName,
      heroId: pl.hero?.id || 'blaze',
      xpResult: xpPreview,
      wbKey,
      clearedFloors,
      isStandard,
      dateKey
    });
    saveState();
  }

  const playerLevel = xpAward?.newLevel
    || (rawName ? getStudentProgression(state.studentStats, rawName, pl.hero?.id).levelState.level : 1);

  const hallCandidate = {
    name: rawName,
    heroId: pl.hero?.id || 'blaze',
    gender: pl.gender === 'f' ? 'f' : 'm',
    reachedFloor: clearedFloors,
    runClearedCount,
    startFloor,
    score,
    maxCombo: pl.maxCombo || 0,
    correct: pl.correct || 0,
    wbTag,
    level: playerLevel,
    isZakk,
    wasNonStandard: !!solo.wasNonStandard,
    maxHp: state.policy.maxHp,
    p1DmgMult: state.policy.p1DmgMult
  };
  const hallQual = evaluateEndlessHallQualification(state.endlessHall, hallCandidate, dateKey);

  return {
    dateKey,
    rawName,
    wbTag,
    wbWeight,
    wbKey,
    startFloor,
    clearedFloors,
    runClearedCount,
    bossClears,
    champDefeated: !!solo.champDefeated,
    isZakk,
    isStandard,
    score,
    xpPreview,
    xpAward,
    xpAwarded: !!xpAward,
    hallCandidate,
    hallQual,
    hallCommitted: false,
    committedResult: null,
    showMiniHall: false
  };
}

function renderHallRankBadge(rank) {
  if (rank === 1) return '<span class="hall-rank rank-1">🥇</span>';
  if (rank === 2) return '<span class="hall-rank rank-2">🥈</span>';
  if (rank === 3) return '<span class="hall-rank rank-3">🥉</span>';
  return `<span class="hall-rank rank-n">${rank}</span>`;
}

function renderEndlessHallMiniRows(entries, artStyle, highlightName = '') {
  if (!entries.length) {
    return `<div class="hall-empty-note">${renderUiIcon('crown', { size: 'sm' })} 王座空缺 · 等你留名！</div>`;
  }
  return entries.slice(0, 5).map((e, i) => {
    const hero = getHero(e.heroId, artStyle);
    const isMe = !!(highlightName && e.name === highlightName);
    const jumpBadge = e.jumpStart ? `<span class="hall-mini-tag">空降</span>` : '';
    const floorLbl = e.jumpStart ? `破 ${e.runClearedCount} 層` : `第 ${e.reachedFloor} 層`;
    return `
      <div class="hall-row${isMe ? ' is-highlight' : ''}">
        ${renderHallRankBadge(i + 1)}
        <span class="hall-avatar">${renderHeroPortraitSvg(hero, e.gender || 'm')}</span>
        <span class="hall-name-wrap">
          <strong class="hall-name">${escapeHtml(e.name)}</strong>
          <span class="hall-lv-tag">${e.level || 1} 級</span>
          ${jumpBadge}
        </span>
        <span class="hall-stat-val">${floorLbl}</span>
      </div>
    `;
  }).join('');
}

function renderEndlessXpSection(summary, heroName) {
  if (!summary) return '';
  if (summary.xpAward) {
    const a = summary.xpAward;
    const lvSt = a.levelState;
    const hSt = a.heroState;
    const stars = '★'.repeat(hSt.tier) + '☆'.repeat(Math.max(0, 5 - hSt.tier));
    const prevPerks = a.leveledUp ? getPlayerLevelPerks(a.prevLevel, a.prevHeroTier) : null;
    const newlyUnlocked = prevPerks
      ? a.perks.perkSummary.filter(p => !prevPerks.perkSummary.includes(p))
      : [];
    const unlockSuffix = newlyUnlocked.length ? `（解鎖：${escapeHtml(newlyUnlocked.join(' · '))}）` : '';
    const levelUpBanner = a.leveledUp
      ? `<div class="res-levelup-banner">${renderUiIcon('sparkStar', { size: 'sm' })} 升級！${a.prevLevel} 級 → ${a.newLevel} 級！${unlockSuffix}</div>`
      : '';
    const heroUpTag = a.heroTierUp
      ? ` <span class="res-hero-up-tag">${renderUiIcon('fire', { size: 'sm' })} 熟練進階！</span>`
      : '';
    const xpDetail = lvSt.isMax ? '已達滿級' : `${lvSt.curXp} / ${lvSt.nextReq}`;
    return `
      <div class="res-xp-card${a.leveledUp ? ' is-levelup' : ''}">
        ${levelUpBanner}
        <div class="res-xp-top">
          <span class="res-xp-lv">${renderUiIcon('trophy', { size: 'sm' })} <strong>${a.newLevel} 級</strong> · ${escapeHtml(a.name)}</span>
          <span class="res-xp-gain">+${a.earnedXp} 經驗</span>
        </div>
        <div class="res-xp-bar-track"><div class="res-xp-bar-fill" style="width:${lvSt.pct}%;"></div></div>
        <div class="res-xp-sub">
          <span>經驗 ${xpDetail} · ${escapeHtml(a.perks.nextMilestoneText)}</span>
          <span class="res-hero-mastery">${escapeHtml(heroName)} ${stars}${heroUpTag}</span>
        </div>
      </div>
    `;
  }
  if (!summary.isZakk && summary.xpPreview?.earnedXp > 0) {
    return `
      <div class="res-xp-card is-pending">
        <div class="res-xp-top">
          <span class="res-xp-lv">${renderUiIcon('sparkStar', { size: 'sm' })} 本局可領 <strong>+${summary.xpPreview.earnedXp} 經驗</strong></span>
          <span class="res-xp-hint">上方選名字就能升級！</span>
        </div>
      </div>
    `;
  }
  return '';
}

function renderEndlessArcadePlaque(summary, battle, artStyle) {
  if (!summary) return '';
  const { state } = ctx;
  const pl = battle.players[1];
  const q = summary.hallQual;
  const needNameForXp = !summary.xpAwarded && !summary.isZakk && (summary.xpPreview?.earnedXp || 0) > 0;
  if (!q.qualifies && !needNameForXp) return '';

  const hero = pl.hero;
  const avatarHtml = `<span class="plaque-avatar">${renderHeroPortraitSvg(hero, pl.gender || 'm')}</span>`;

  if (summary.hallCommitted && summary.committedResult) {
    const cr = summary.committedResult;
    const rankNum = cr.floorRank || cr.dailyRank || cr.comboRank || 1;
    const tierCls = rankNum === 1 ? 'tier-gold' : (rankNum === 2 ? 'tier-silver' : 'tier-bronze');
    const titleStr = cr.isNewChampion
      ? `👑 新塔主留名成功！${escapeHtml(cr.entry.name)} · 第 ${cr.entry.reachedFloor} 層`
      : (cr.floorRank > 0
          ? `🏆 已刻上名人堂第 ${cr.floorRank} 名 · ${escapeHtml(cr.entry.name)}`
          : (cr.comboRank > 0
              ? `🔥 已刻上連擊榜第 ${cr.comboRank} 名 · ${escapeHtml(cr.entry.name)}`
              : `✨ 已登錄成績與經驗 · ${escapeHtml(cr.entry.name)}`));
    const overtakeStr = cr.beatenChampionName
      ? `<div class="plaque-overtake">${renderUiIcon('bolt', { size: 'sm' })} 超越了 ${escapeHtml(cr.beatenChampionName)}，登上王座！</div>`
      : '';
    return `
      <div class="arcade-plaque is-stamped ${tierCls}">
        ${avatarHtml}
        <div class="plaque-stamped-body">
          <div class="plaque-stamped-title">${iconizeHtml(titleStr, { size: 'sm' })}</div>
          ${overtakeStr}
        </div>
      </div>
    `;
  }

  const rankNum = q.floorRank || q.dailyRank || q.comboRank || 0;
  const tierCls = rankNum === 1 ? 'tier-gold' : (rankNum === 2 ? 'tier-silver' : (rankNum === 3 ? 'tier-bronze' : 'tier-base'));
  let headline = '🏅 留名領取經驗！';
  if (q.isZakk && q.qualifies) headline = `👑 機甲彩蛋榜第 ${q.floorRank} 名！`;
  else if (q.isNewChampion) headline = `👑 新塔主誕生！第 ${summary.clearedFloors} 層`;
  else if (q.floorRank > 0) headline = `🏆 進榜第 ${q.floorRank} 名！第 ${summary.clearedFloors} 層`;
  else if (q.dailyRank > 0) headline = `🌟 今日塔榜第 ${q.dailyRank} 名！`;
  else if (q.comboRank > 0) headline = `🔥 連擊榜第 ${q.comboRank} 名（×${pl.maxCombo}）！`;
  else if (q.isNewHeroChamp) headline = `🦸 新${hero.short}館主！`;

  const snap = getEndlessHallSnapshot(state.endlessHall, summary.dateKey);
  const chipNames = [];
  const seen = new Set();
  const pushChip = (n) => {
    const clean = normalizePlayerName(n);
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    chipNames.push(clean);
  };
  if (summary.rawName) pushChip(summary.rawName);
  snap.recentNames.forEach(pushChip);
  if (state.policy.rosterEnabled && Array.isArray(state.roster)) {
    state.roster.slice(0, 8).forEach(pushChip);
  }
  const chipsHtml = chipNames.length
    ? `<div class="plaque-quick-chips">${chipNames.slice(0, 6).map(n => `<button type="button" class="plaque-name-chip${n === summary.rawName ? ' active' : ''}" data-pick-name="${escapeHtml(n)}">${escapeHtml(n)}</button>`).join('')}</div>`
    : '';

  return `
    <div class="arcade-plaque ${tierCls}" id="endless-arcade-plaque">
      <div class="plaque-top">
        ${avatarHtml}
        <div class="plaque-info">
          <div class="plaque-title">${iconizeHtml(headline, { size: 'sm' })}</div>
          <div class="plaque-sub">積分 ${summary.score.toLocaleString()} · 題庫：${escapeHtml(summary.wbTag)}${q.jumpStart ? ' · 空降開局' : ''}</div>
        </div>
      </div>
      <div class="plaque-form">
        <div class="plaque-input-wrap">
          <input type="text" class="plaque-input" id="endless-hall-name-input" maxlength="10" enterkeyhint="done" value="${escapeHtml(summary.rawName)}" placeholder="輸入名字或點下方快選" aria-label="留名玩家姓名" />
          <button type="button" class="plaque-clear-btn" id="btn-endless-hall-clear" title="清空名字">✕</button>
        </div>
        <button type="button" class="btn-primary plaque-save-btn" id="btn-endless-hall-save">${renderUiIcon('sparkStar', { size: 'sm' })} ${q.qualifies ? '刻上名號！' : '領取經驗！'}</button>
      </div>
      ${chipsHtml}
    </div>
  `;
}

function renderEndlessTargetAndMiniHall(summary, artStyle) {
  if (!summary) return '';
  const snap = getEndlessHallSnapshot(ctx.state.endlessHall, summary.dateKey);
  const activeName = summary.committedResult?.entry?.name || summary.rawName || '';
  const target = getNextHallTarget(ctx.state.endlessHall, summary.clearedFloors, activeName, summary.dateKey);
  let targetLine;
  if (target) {
    targetLine = target.isSelf
      ? `🎯 還差 ${target.diff} 層追平自己的第 ${target.reachedFloor} 層紀錄！`
      : `🔥 還差 ${target.diff} 層超越 ${target.name}（第 ${target.reachedFloor} 層）！`;
  } else if (snap.champion && activeName && snap.champion.name === activeName) {
    targetLine = `👑 目前穩坐全場第 1 名（第 ${snap.champion.reachedFloor} 層）！`;
  } else if (summary.clearedFloors > 0) {
    targetLine = `🏆 已突破第 ${summary.clearedFloors} 層！`;
  } else {
    targetLine = snap.champion
      ? `👑 現任塔主：${snap.champion.name}（第 ${snap.champion.reachedFloor} 層）`
      : '👑 王座空缺，過第 1 層就能留名！';
  }
  const expanded = !!summary.showMiniHall;
  return `
    <div class="res-hall-bar">
      <span class="res-hall-target">${iconizeHtml(targetLine, { size: 'sm' })}</span>
      <button type="button" class="icon-btn res-hall-toggle-btn" id="btn-res-hall-toggle">${renderUiIcon('trophy', { size: 'sm' })} ${expanded ? '收合排行' : '看前 5 名'}</button>
    </div>
    <div class="res-mini-hall${expanded ? '' : ' hidden'}" id="res-mini-hall">
      ${renderEndlessHallMiniRows(snap.topFloors, artStyle, activeName)}
    </div>
  `;
}

export function commitEndlessHallFromResult(chosenName, { silent = false } = {}) {
  const battle = ctx.battle;
  const summary = battle?._endlessSummary;
  if (!battle || !summary || summary.hallCommitted) return null;
  const { state } = ctx;
  const pl = battle.players[1];
  const cleanName = normalizePlayerName(chosenName);
  if (!cleanName) {
    if (!silent) showToast('✏️ 請輸入或點選下方名字！');
    return null;
  }

  // Remember chosen player for next round (except zakk easter egg)
  const isZakk = summary.isZakk || pl.stats?.zakkBuff || isZakkNameMeta(cleanName);
  if (!isZakk) {
    state.p1Name = cleanName;
  }

  // Award XP if player started anonymously and claimed via plaque
  if (!summary.xpAwarded && !isZakk) {
    const dailySpent = getDailyWbXpSpent(state.studentStats, cleanName, summary.wbKey, summary.dateKey);
    const xpRes = calcEndlessRunXp({
      correct: pl.correct || 0,
      runClearedCount: summary.runClearedCount,
      bossClears: summary.bossClears,
      revengeHits: pl.revengeHits || 0,
      wbTierWeight: summary.wbWeight,
      dailyWbXpBefore: dailySpent
    });
    summary.xpAward = awardPlayerXp(state, {
      playerName: cleanName,
      heroId: pl.hero?.id || 'blaze',
      xpResult: xpRes,
      wbKey: summary.wbKey,
      clearedFloors: summary.clearedFloors,
      isStandard: summary.isStandard,
      dateKey: summary.dateKey
    });
    summary.xpAwarded = !!summary.xpAward;
  }

  const latestLevel = summary.xpAward?.newLevel
    || getStudentProgression(state.studentStats, cleanName, pl.hero?.id).levelState.level;
  const entryResult = recordEndlessHallEntry(state, {
    ...summary.hallCandidate,
    name: cleanName,
    isZakk,
    level: latestLevel
  }, summary.dateKey);

  summary.rawName = cleanName;
  summary.hallCommitted = true;
  summary.committedResult = entryResult;
  ctx._homeShowcaseDirty = true;
  saveState();

  if (!silent) {
    SFX.goldenHit();
    spawnVictoryConfetti(1, pl);
    const grid = $('res-grid');
    if (grid && battle._lastResultRenderArgs) {
      const { winnerSide, records, opts } = battle._lastResultRenderArgs;
      grid.innerHTML = renderSoloResultBox(battle, winnerSide, records, opts);
    }
    const toastMsg = entryResult?.isNewChampion
      ? `👑 ${cleanName} 登上塔主王座！`
      : (entryResult?.floorRank > 0
          ? `🏆 已幫 ${cleanName} 留名第 ${entryResult.floorRank} 名！`
          : `✨ 已登錄 ${cleanName} 的紀錄與經驗！`);
    showToast(toastMsg);
  }
  return entryResult;
}

export function autoCommitPendingEndlessHall() {
  const battle = ctx.battle;
  const summary = battle?._endlessSummary;
  if (!battle || !summary || summary.hallCommitted) return null;
  if (!summary.hallQual?.qualifies) return null;
  const inputVal = $('endless-hall-name-input')?.value || '';
  const fallbackName = normalizePlayerName(inputVal) || summary.rawName || '';
  if (!fallbackName) return null;
  const res = commitEndlessHallFromResult(fallbackName, { silent: true });
  if (res?.saved) {
    showToast(`🏆 已自動幫 ${fallbackName} 留名！`);
  }
  return res;
}

export function toggleResultMiniHall() {
  const battle = ctx.battle;
  const summary = battle?._endlessSummary;
  if (!summary) return;
  summary.showMiniHall = !summary.showMiniHall;
  const el = $('res-mini-hall');
  const btn = $('btn-res-hall-toggle');
  if (el) el.classList.toggle('hidden', !summary.showMiniHall);
  if (btn) setUiText(btn, summary.showMiniHall ? '🏆 收合排行' : '🏆 看前 5 名');
}

function renderSoloResultBox(battle, winnerSide, records, opts = {}) {
  const pl = battle.players[1];
  const opp = battle.players[2];
  const solo = battle.solo;
  const artStyle = battle.artStyle === 'style2' ? 'style2' : 'style1';
  const earlyCashOut = !!opts.earlyCashOut;
  const clearedFloors = opts.clearedFloors || 0;
  const runClearedCount = opts.runClearedCount ?? clearedFloors;
  const startFloor = opts.startFloor || solo.startFloor || 1;
  const endlessNewBest = !!opts.endlessNewBest;
  const summary = solo.isEndless ? battle._endlessSummary : null;
  const isWin = solo.isEndless ? (earlyCashOut && runClearedCount > 0) : (winnerSide === 1);
  const { mainMedal, subMedals } = computeMatchMedals(pl, isWin);
  const bestMeta = pl.maxCombo >= 1 ? getComboMeta(pl.maxCombo) : null;
  const comboBadge = bestMeta
    ? `<span class="res-combo-badge tier-${bestMeta.tier}">${bestMeta.stars} ${bestMeta.shortTitle} ×${pl.maxCombo}</span>`
    : '<span>無連擊（×0）</span>';
  const loseQuote = HERO_LOSE_QUOTES[pl.hero.id] || HERO_LOSE_QUOTES.blaze;
  const quoteHtml = (isWin || earlyCashOut) ? '' : `<div class="res-quote lose-quote">${renderUiIcon('fire', { size: 'sm' })} ${escapeHtml(loseQuote)}</div>`;
  const endlessBestHtml = endlessNewBest
    ? `<div class="res-record-ribbon">${renderUiIcon('party', { size: 'sm' })} 刷新最高紀錄：第 ${clearedFloors} 層！</div>`
    : '';
  const mergedRecords = [...records];
  if (summary?.xpAward?.personalBestFloorBroken && !endlessNewBest) {
    mergedRecords.unshift(`🏆 個人爬塔新高：第 ${summary.xpAward.newBestFloor} 層`);
  }
  const recordHtml = mergedRecords.length
    ? `<div class="res-record-ribbon">${renderUiIcon('party', { size: 'sm' })} 突破個人紀錄：${iconizeHtml(mergedRecords.join(' · '), { size: 'sm' })}</div>`
    : '';
  const subMedalHtml = subMedals.length
    ? `<div class="res-sub-medals">${subMedals.map(m => `<button type="button" class="res-sub-medal">${iconizeHtml(m.text, { size: 'sm' })}</button>`).join('')}</div>`
    : '';
  const progressLabel = solo.isDrill
    ? `${renderUiIcon('swords', { size: 'sm' })} 特訓進度`
    : (solo.isEndless ? `${renderUiIcon('infinity', { size: 'sm' })} 闖關進度` : `${renderUiIcon('map', { size: 'sm' })} 闖關進度`);
  let stageText;
  if (solo.isDrill) {
    stageText = isWin ? `${solo.drillTotal} / ${solo.drillTotal} 題全清` : `剩餘 ${solo.drillRemaining.length} / ${solo.drillTotal} 題`;
  } else if (solo.isEndless) {
    if (startFloor > 1) {
      if (earlyCashOut) {
        stageText = `第 ${startFloor} 層起 · 突破 ${runClearedCount} 層（抵達第 ${solo.floor} 層）`;
      } else if (runClearedCount > 0) {
        stageText = `第 ${startFloor} 層起 · 突破 ${runClearedCount} 層（止步第 ${solo.floor} 層 · 剩 ${opp.hp} 血）`;
      } else {
        stageText = `第 ${startFloor} 層起 · 止步第 ${solo.floor} 層（剩 ${opp.hp} 血）`;
      }
    } else {
      stageText = earlyCashOut
        ? `突破 ${clearedFloors} 層（抵達第 ${solo.floor} 層）`
        : `突破 ${clearedFloors} 層（止步第 ${solo.floor} 層 · 剩 ${opp.hp} 血）`;
    }
  } else {
    stageText = isWin ? `${solo.totalStages} / ${solo.totalStages} 關` : `第 ${solo.stageIdx + 1} / ${solo.totalStages} 關（剩 ${opp.hp} 血）`;
  }
  const seenCount = solo.seenWords ? solo.seenWords.size : pl.correct;
  const hasDynamic = !!(battle.wb?.isDynamicOnly || battle.wb?.mathModes?.length || battle.wb?.clockModes?.length);
  const practiceLabel = hasDynamic ? '本局練習題數' : '本局複習單字';
  const practiceVal = hasDynamic ? `${seenCount} 題（答對 ${pl.correct} 題）` : `${seenCount} 字（答對 ${pl.correct} 題）`;
  const wrongHtml = renderWrongChips(pl, 16);
  const displayPlayerName = summary?.rawName || pl.name;
  const titleLabel = displayPlayerName === pl.hero.short ? pl.hero.short : `${escapeHtml(displayPlayerName)} · ${pl.hero.short}`;
  const plaqueHtml = solo.isEndless ? renderEndlessArcadePlaque(summary, battle, artStyle) : '';
  const xpHtml = solo.isEndless ? renderEndlessXpSection(summary, pl.hero.short) : '';
  const targetHallHtml = solo.isEndless ? renderEndlessTargetAndMiniHall(summary, artStyle) : '';
  const scoreStatHtml = solo.isEndless && summary
    ? `<div class="stat-line"><span class="stat-lbl">${renderUiIcon('trophy', { size: 'sm' })} 本局積分</span><strong>${summary.score.toLocaleString()} 分${summary.champDefeated ? '（含奪冠加成）' : ''}</strong></div>`
    : '';
  return `
        <div class="result-box solo-result-box ${isWin ? 'winner' : ''}">
          ${plaqueHtml}
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <span style="font-size:17px; font-weight:900;">${renderUiIcon(isWin || clearedFloors > 0 ? 'crown' : 'dizzy')} ${titleLabel}</span>
            <span class="res-medal ${mainMedal.cls}">${renderUiIcon(mainMedal.icon)} ${mainMedal.label}</span>
          </div>
          ${xpHtml}
          ${endlessBestHtml}
          ${recordHtml}
          ${targetHallHtml}
          ${quoteHtml}
          ${subMedalHtml}
          <div class="solo-res-stats">
            <div class="stat-line"><span class="stat-lbl">${progressLabel}</span><strong>${stageText}</strong></div>
            ${scoreStatHtml}
            <div class="stat-line"><span class="stat-lbl">${renderUiIcon('book', { size: 'sm' })} ${practiceLabel}</span><strong>${practiceVal}</strong></div>
            <div class="stat-line"><span class="stat-lbl">${renderUiIcon('fire', { size: 'sm' })} 最高連擊稱號</span>${comboBadge}</div>
          </div>
          <div style="margin-top:8px; font-size:12.5px; font-weight:800; color:var(--text-muted);">${renderUiIcon('notes', { size: 'sm' })} 本局錯題（點擊可聽發音）：</div>
          <div class="wrong-chip-list">${wrongHtml}</div>
        </div>
      `;
}

function renderResultPanel(battle, winnerSide, copy, aiRecText, newRecords, opts = {}) {
  const headline = $('res-headline');
  const glossaryEl = $('res-glossary');
  if (glossaryEl) glossaryEl.classList.add('hidden');

  const retryBtn = $('btn-solo-retry-stage');
  const drillBtn = $('btn-solo-drill-wrong');
  const rematchBtn = $('btn-rematch');
  const grid = $('res-grid');

  if (battle.solo) {
    const p1 = battle.players[1];
    const unfixed = battle.solo.isDrill
      ? (battle.solo.drillRemaining || [])
      : (p1.wrongList || []).filter(w => !w.fixed);
    const isEndless = !!battle.solo.isEndless;
    const earlyCashOut = !!opts.earlyCashOut;
    const showRetry = !isEndless && winnerSide === 2 && !battle.solo.isDrill && battle.solo.stageIdx > 0;
    const summary = isEndless ? battle._endlessSummary : null;
    if (headline) {
      if (battle.solo.isDrill) {
        setUiText(headline, winnerSide === 1 ? '🌟 錯題特訓全清！' : '💪 錯題特訓差一點，再試一次！');
      } else if (isEndless) {
        if (earlyCashOut) {
          setUiText(headline, `🏁 無限闖關結算！抵達第 ${battle.solo.floor} 層`);
        } else if (summary?.hallQual?.isNewChampion && (opts.clearedFloors || 0) > 0) {
          setUiText(headline, `👑 新塔主誕生！突破第 ${opts.clearedFloors} 層`);
        } else if ((opts.clearedFloors || 0) > 0) {
          setUiText(headline, `🏆 第 ${opts.clearedFloors} 層達成！`);
        } else {
          setUiText(headline, `💪 第 ${battle.solo.floor} 層暖身完成！`);
        }
      } else if (winnerSide === 1) {
        setUiText(headline, '🏆 3 關全破！');
      } else {
        setUiText(headline, `💪 第 ${battle.solo.stageIdx + 1} 關差一點，再試一次！`);
      }
    }
    if (retryBtn) {
      retryBtn.classList.toggle('hidden', !showRetry);
    }
    if (drillBtn) {
      const showDrill = unfixed.length > 0;
      drillBtn.classList.toggle('hidden', !showDrill);
      if (showDrill) setUiText(drillBtn, `⚔️ 重練錯題（${unfixed.length} 題）`);
    }
    if (rematchBtn) {
      const isEndlessOrigin = isEndless || ctx.state.policy.playMode === 'endless';
      setUiText(rematchBtn, isEndlessOrigin
        ? '♾️ 再闖一次'
        : (showRetry ? '🗺️ 從頭闖關' : '🗺️ 再闖一次'));
    }
    battle._lastResultRenderArgs = { winnerSide, records: newRecords[1], opts };
    if (grid) {
      grid.classList.add('solo-result-grid');
      grid.innerHTML = renderSoloResultBox(battle, winnerSide, newRecords[1], opts);
    }
    return;
  }

  if (retryBtn) retryBtn.classList.add('hidden');
  if (drillBtn) drillBtn.classList.add('hidden');
  if (rematchBtn) setUiText(rematchBtn, '🔥 再戰一局！');
  if (headline) setUiText(headline, copy.resHeadline(formatFighterName(battle.players[winnerSide]), aiRecText));

  if (grid) {
    grid.classList.remove('solo-result-grid');
    grid.innerHTML = [1, 2]
      .map(side => renderResultBox(
        battle.players[side],
        battle.players[side === 1 ? 2 : 1],
        side === winnerSide,
        newRecords[side]
      ))
      .join('');
  }
}

export function finishBattle(winnerSide, opts = {}) {
  const battle = ctx.battle;
  if (!battle || battle.ended) return; // Idempotency guard against simultaneous Double-KO!
  battle.ended = true;
  battle.active = false;
  battle.paused = false;
  stopBattleLoops(battle);
  flushPendingSaveState();

  const earlyCashOut = !!(opts && opts.earlyCashOut && battle.solo?.isEndless);
  const artStyle = battle.artStyle === 'style2' ? 'style2' : 'style1';
  const copy = STYLE_COPY[artStyle] || STYLE_COPY.style1;
  const loserSide = winnerSide === 1 ? 2 : 1;
  const winP = battle.players[winnerSide];
  const loseP = battle.players[loserSide];
  const quoteBank = artStyle === 'style2' ? HERO_WIN_QUOTES_CYBER : HERO_WIN_QUOTES;
  const quotes = quoteBank[winP.hero.id] || quoteBank.blaze;
  const winQuote = quotes[Math.floor(Math.random() * quotes.length)];

  hideBattleOverlays(battle);

  const aiRecText = recordAiTally(winnerSide);
  const soloTally = recordSoloTally(battle, winnerSide);
  const finishOpts = {
    earlyCashOut,
    endlessNewBest: !!soloTally?.endlessNewBest,
    clearedFloors: soloTally?.clearedFloors || 0,
    runClearedCount: soloTally?.runClearedCount || 0,
    startFloor: soloTally?.startFloor || 1
  };

  if (battle.solo?.isEndless) {
    battle._endlessSummary = buildEndlessRunSummary(battle, finishOpts);
  }

  if (earlyCashOut) {
    if (finishOpts.clearedFloors > 0) {
      $('fighter-p1')?.classList.add('winner-dance');
      spawnVictoryConfetti(1, winP);
      SFX.win();
    } else {
      SFX.uiPop();
    }
  } else {
    $('fighter-p' + loserSide)?.classList.add('ko');
    $('fighter-p' + winnerSide)?.classList.add('winner-dance');
    showKoBanner(copy, winP, loseP, winQuote);
    spawnVictoryConfetti(winnerSide, winP);
    SFX.ko();
    const isHumanLoss = (ctx.state.policy.playMode === 'ai' || !!battle.solo) && winnerSide === 2;
    scheduleBattleTimer(() => {
      if (isHumanLoss) SFX.lose();
      else SFX.win();
    }, 340, { key: 'result-sfx', pauseable: false, allowAfterEnd: true });
  }

  const newRecords = recordStudentStats(battle, winnerSide, finishOpts);
  renderResultPanel(battle, winnerSide, copy, aiRecText, newRecords, finishOpts);

  if (earlyCashOut) {
    $('modal-result')?.classList.remove('hidden');
    return;
  }

  // Give everyone 1.75 seconds to enjoy the K.O. knockout & victory dance,
  // then slide the result panel into the LOWER half while keeping the top stage visible!
  scheduleBattleTimer(() => {
    $('modal-result')?.classList.remove('hidden');
  }, 1750, { key: 'result', pauseable: false, allowAfterEnd: true });
}
