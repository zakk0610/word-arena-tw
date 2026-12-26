/* ================= BATTLE COMBO, ANSWER & COMBAT RESOLUTION ================= */
import { renderSuperCutinSvg } from './heroes.js';
import { renderClockSvg } from './wordbanks.js';
import { STYLE_COPY } from './stages.js';
import {
  ctx,
  ENDLESS_TAP_RUSH_DURATION_MS,
  calcEndlessOverloadReq,
  calcReverseHealPurifyDmg,
  calcSuperNullRecoilDmg,
  calcTapRushOpeningDmg,
  calcTapRushTapDmg,
  getEndlessSuperTierMeta,
  getHeroEvolvedSuperName,
  getEffectiveBossArchetype,
  stepBossMechanicRotation,
  rollBossMirrorShield,
  rollPrdEvade,
  rollEnemySuperReflect,
  calcBloodPactRecoil,
  calcHealMirrorShieldGain,
  absorbMirrorBarrierDmg,
  MAX_CLONE_SLOTS,
  CLONE_GHOST_IDS,
  multiplyCloneOnDecoyHit,
  reshuffleCloneSlots,
  getTurnOverdriveDmgMult,
  isListenQType,
  calcEndlessAtbDamage,
  applyEndlessAtbPushback
} from './state.js';
import { unlockAudio, SFX, speakWord, speakZh } from './audio.js';
import {
  vfxEffects,
  vfxFloats,
  getFighterAnchor,
  getCloneSlotAnchor,
  spawnHurtVfx,
  spawnAttackVfx,
  spawnHealVfx,
  spawnPurifyVfx,
  spawnMirrorReflectVfx,
  spawnMirrorShatterVfx,
  spawnMirrorBarrierGainVfx,
  spawnMirrorBarrierChipVfx,
  spawnDarkAbsorbVfx,
  spawnPhaseShiftVfx,
  spawnClonePopVfx,
  spawnFloatText
} from './vfx.js';
import { $, escapeHtml } from './ui.js';
import { renderUiIcon, iconizeHtml, setUiText } from './ui-icons.js';
import {
  ATK_ANIM_CLASSES,
  SHAKE_CLASSES,
  atkActiveUntil,
  atkIsDashing,
  scheduleBattleTimer,
  cancelTimerEntry,
  restartAnimClass,
  scheduleSaveState
} from './battle-timers.js';
import { nextQuestion, syncSoloQuizHeader, speakQuestionPrompt, revealClozeBlank, clearMistVeil } from './battle-questions.js';
import { updateAllHud, advanceTurnAndSync, scheduleAiMove, maybeScheduleAiSuper, advanceSoloStage, finishBattle, syncCloneDom } from './battle-hud.js';

export function invalidateStageMetrics() {
  if (ctx.battle) ctx.battle._stageMetrics = null;
}

/* ================= COMBO, ANSWER & COMBAT RESOLUTION ================= */
export function getComboMeta(combo) {
  const c = Math.max(1, Number(combo) || 1);
  const isCyber = ctx.state?.policy?.artStyle === 'style2';
  if (isCyber) {
    if (c >= 10) return { tier: 6, stars: '✦★★★★★✦', title: '極限超載！！！', shortTitle: '極限超載', shakeCls: 'shake-6', marks: '!!!' };
    if (c >= 6)  return { tier: 5, stars: '★★★★★', title: '賽博破界！！！', shortTitle: '賽博破界', shakeCls: 'shake-5', marks: '!!!' };
    if (c >= 4)  return { tier: 4, stars: '★★★★', title: '墨影狂襲！！！', shortTitle: '墨影狂襲', shakeCls: 'shake-4', marks: '!!' };
    if (c === 3) return { tier: 3, stars: '★★★', title: '電光突刺！！', shortTitle: '電光突刺', shakeCls: 'shake-3', marks: '!!' };
    if (c === 2) return { tier: 2, stars: '★★', title: '霓虹二連！', shortTitle: '霓虹二連', shakeCls: 'shake-2', marks: '!' };
    return { tier: 1, stars: '★', title: '街頭初擊！', shortTitle: '街頭初擊', shakeCls: 'shake-1', marks: '!' };
  }
  if (c >= 10) {
    return { tier: 6, stars: '✦★★★★★✦', title: '言靈覺醒！！！', shortTitle: '言靈覺醒', shakeCls: 'shake-6', marks: '!!!' };
  }
  if (c >= 6) {
    return { tier: 5, stars: '★★★★★', title: '破界絕技！！！', shortTitle: '破界絕技', shakeCls: 'shake-5', marks: '!!!' };
  }
  if (c >= 4) {
    return { tier: 4, stars: '★★★★', title: '氣勢如虹！！', shortTitle: '氣勢如虹', shakeCls: 'shake-4', marks: '!!' };
  }
  if (c === 3) {
    return { tier: 3, stars: '★★★', title: '烈焰猛攻！！', shortTitle: '烈焰猛攻', shakeCls: 'shake-3', marks: '!!' };
  }
  if (c === 2) {
    return { tier: 2, stars: '★★', title: '疾風連擊！', shortTitle: '疾風連擊', shakeCls: 'shake-2', marks: '!' };
  }
  return { tier: 1, stars: '★', title: '初擊！', shortTitle: '初擊', shakeCls: 'shake-1', marks: '!' };
}

function showComboCallout(side, combo) {
  if (combo < 2) return;
  const el = $('combo-callout-p' + side);
  if (!el) return;
  const meta = getComboMeta(combo);
  el.innerHTML = `
    <div class="combo-callout-stars">${meta.stars}</div>
    <div class="combo-callout-title">${meta.title}</div>
    <div class="combo-callout-count">${combo} COMBO${meta.marks}</div>
  `;
  el.className = `combo-callout p${side} tier-${meta.tier}`;
  restartAnimClass(el, 'show');
  scheduleBattleTimer(() => {
    el.classList.remove('show');
  }, combo >= 6 ? 1350 : 1050, { key: `combo-${side}` });
}

export function getSuperReq(pl) {
  const baseReq = Math.max(2, Number(ctx.state.policy.superReq) || 3);
  return (pl && pl.awakened) ? Math.max(2, baseReq - 1) : baseReq;
}

export function canSideUseSuper(battle, policy, side, opts = {}) {
  if (!battle || !battle.active || battle.paused || battle.superFreeze || battle.ended) return false;
  if (battle.solo && (battle.solo.awaitingContinue || battle.solo.stageAdvancing || battle.solo.awaitingBlessing)) return false;
  const playMode = policy?.playMode;
  if ((playMode === 'solo' || playMode === 'endless') && side === 2) return false;
  if (playMode === 'ai' && side === 2 && !opts.allowAi) return false;
  const pl = battle.players?.[side];
  if (!pl || pl.energy < getSuperReq(pl)) return false;
  if (playMode === 'turn') {
    if (battle.turnSide !== side || battle.turnTransitioning || !!pl.currentQ?.answered) return false;
  }
  return true;
}

function triggerHitStop(flashColor = '#ffffff', x = null, y = null, durationMs = 45, impactBurst = false) {
  vfxEffects.push({
    type: 'screenFlash',
    x, y,
    color: flashColor,
    maxAlpha: impactBurst ? 0.54 : 0.36,
    life: 1.0,
    decay: impactBurst ? 0.14 : 0.18
  });
  if (impactBurst && x != null && y != null) {
    vfxEffects.push({
      type: 'starburst',
      x, y,
      maxR: 138, spikes: 14,
      color: '#ffffff', edge: flashColor,
      rot: Math.random() * Math.PI,
      life: 1.0, decay: 0.09
    });
  }
}

// #1 閃電暴擊（對戰 1.8 秒／單人闖關 2.5 秒內 1.25x，拼字填空補償 +0.6 秒）＋ 幸運暴擊（15% 機率 1.5x）＋ 黃金加倍題（1.8x 傷＋+2 能量）
function rollCritBonus(pl, q, elapsedMs) {
  const speedWindow = (ctx.battle?.solo ? 2500 : 1800) + (q?.isCloze ? 600 : 0);
  const speedCrit = elapsedMs <= speedWindow;
  const luckyCrit = Math.random() < 0.15;
  let bonusMult = 1.0;
  let critTag = '';

  if (q.isGolden) {
    pl.goldenHits++;
    bonusMult *= 1.8;
    critTag = '🌟 黃金暴擊';
  }
  if (speedCrit) {
    pl.speedCrits++;
    bonusMult *= 1.25;
    critTag = q.isGolden ? '🌟 黃金暴擊' : (luckyCrit ? '⚡ 神速暴擊' : '⚡ 閃電暴擊');
  }
  if (luckyCrit) {
    pl.luckyCrits++;
    bonusMult *= 1.5;
    if (!critTag) critTag = '💥 幸運暴擊';
  }
  // #2 殘血覺醒：攻擊 +25%！
  if (pl.awakened) {
    bonusMult *= 1.25;
  }
  // 總乘區上限封頂 2.5x，杜絕極端連乘單題秒殺（雙人與 AI 雙邊適用）
  bonusMult = Math.min(2.5, bonusMult);
  return { speedCrit, luckyCrit, bonusMult, critTag };
}

// #6 錯題再考成功：+2 能量 ＋ +80 回血（10% 暴擊 +120）＋ 標記已學會！
function applyRevengeReward(pl, q, side) {
  pl.revengeHits++;
  const revHealCrit = Math.random() < 0.10;
  const revHealAmt = revHealCrit ? 120 : 80;
  const beforeHp = pl.hp;
  pl.hp = Math.min(pl.maxHp, pl.hp + revHealAmt);
  const healed = pl.hp - beforeHp;
  if (revHealCrit) pl.healCrits = (pl.healCrits || 0) + 1;
  const prevWrong = pl.wrongList.find(w => w.en === q.word.en);
  if (prevWrong) prevWrong.fixed = true;
  else pl.wrongList.push({ en: q.word.en, zh: q.word.zh, fixed: true, isMath: !!q.word.isMath, isZhuyin: !!q.word.isZhuyin, isClock: !!q.word.isClock, rawWord: q.word });
  if (revHealCrit) SFX.healCrit(side);
  else SFX.revenge(side);
  spawnFloatText(
    side,
    healed > 0
      ? (revHealCrit ? `✨ 再考暴擊 +${healed}血！` : `⚔️ +2能 +${healed}血`)
      : '⚔️ 再考 +2能！',
    revHealCrit ? '#fde047' : '#4ade80',
    -28
  );
}

function speakCorrectAnswer(q, side) {
  const { policy } = ctx.state;
  const humanSide = side === 1 || (policy.playMode !== 'ai' && policy.playMode !== 'solo' && policy.playMode !== 'endless');
  const speechOpts = policy.playMode === 'dual' ? { coalesceMs: 90 } : {};
  if (policy.autoTts && !q.isMath && !q.isClock && !isListenQType(q.dir) && humanSide) {
    speakWord(q.word.en, speechOpts);
  } else if (policy.autoTts && q.isClock && q.clockDir === 'clock2time' && q.word?.zhFull && humanSide) {
    speakZh(q.word.zhFull, speechOpts);
  }
}

function getMutPrefix(battle, mut, fallback1, fallback2) {
  const isCyber = battle?.artStyle === 'style2';
  if (mut) return isCyber ? mut.prefix2 : mut.prefix1;
  return isCyber ? fallback2 : fallback1;
}

export function continueFromSoloMemoryCard() {
  const battle = ctx.battle;
  if (!battle || !battle.solo || !battle.solo.awaitingContinue || battle.ended || battle.paused) return false;
  const memEl = $('memory-card-p1');
  if (!memEl || memEl.classList.contains('hidden')) return false;
  battle.solo.awaitingContinue = false;
  memEl.classList.add('hidden');
  memEl.classList.remove('solo-interactive');
  const p1 = battle.players[1];
  if (p1) p1.lockUntil = 0;
  SFX.uiPop();
  updateAllHud();
  nextQuestion(1);
  return true;
}

function resolveCorrectAnswer(side, pl, opp, q, now, isAiSide, btnEl, onImpactDone = null) {
  if (btnEl) btnEl.classList.add('correct');
  pl.correct++;
  pl.combo++;
  pl.maxCombo = Math.max(pl.maxCombo, pl.combo);

  const battle = ctx.battle;
  const solo = (battle && battle.solo && side === 1) ? battle.solo : null;
  if (solo && q.word?.en) {
    solo.seenWords.add(q.word.en);
  }

  const elapsedMs = Math.max(0, now - (pl.qStartTime || now));
  if (!isAiSide && elapsedMs > 0) {
    pl.fastestMs = Math.min(pl.fastestMs, elapsedMs);
  }
  let { speedCrit, luckyCrit, bonusMult, critTag } = rollCritBonus(pl, q, elapsedMs);

  const stageCfg = solo ? (solo.isEndless ? solo.currentFloorCfg : solo.lineup[solo.stageIdx]) : null;
  const mutId = (solo && solo.isEndless) ? (stageCfg?.mutationId || null) : null;

  // 魔王（每 2 擊；狂暴蓄力相位每 1 擊）與無限雷煞（每 3 擊）破招機制：蓄力回合答對直接斷招、+2 能量並提升傷害
  let bossBroken = false;
  const activeBossArchPre = (solo && solo.isEndless && !solo.isDrill) ? getEffectiveBossArchetype(solo) : null;
  if (solo && !solo.isDrill) {
    const canCharge = !!(stageCfg?.boss || mutId === 'volt');
    if (canCharge) {
      const hitsNeeded = activeBossArchPre === 'berserk_charge' ? 1 : (stageCfg?.boss ? 2 : 3);
      if (solo.bossCharged) {
        solo.bossCharged = false;
        solo.bossHits = 0;
        solo.voltHits = 0;
        bossBroken = true;
        bonusMult = Math.min(2.5, bonusMult * 1.6);
        critTag = '💥 破招暴擊';
      } else {
        if (stageCfg?.boss) {
          solo.bossHits = (solo.bossHits || 0) + 1;
        } else {
          solo.voltHits = (solo.voltHits || 0) + 1;
        }
        const curHits = stageCfg?.boss ? solo.bossHits : solo.voltHits;
        if (curHits >= hitsNeeded) {
          solo.bossHits = 0;
          solo.voltHits = 0;
          solo.bossCharged = true;
          const voltPrefix = getMutPrefix(battle, stageCfg?.mutation, '雷煞', '超載');
          const chargeText = stageCfg?.boss ? '🔥 魔王蓄力！' : `⚡ ${voltPrefix}蓄力！`;
          const chargeColor = stageCfg?.boss ? '#fb923c' : '#38bdf8';
          scheduleBattleTimer(() => {
            if (ctx.battle && !ctx.battle.ended && ctx.battle.solo?.bossCharged) {
              spawnFloatText(2, chargeText, chargeColor, -52);
            }
          }, 420, { key: 'boss-charge-float' });
        }
      }
    }
  }

  // #1 黃金題 / #6 錯題再考 / 魔王破招 均直接給予 +2 能量！
  const energyGain = (q.isGolden || q.isReview || bossBroken) ? 2 : 1;
  const superReq = getSuperReq(pl);
  const wasFullEnergy = pl.energy >= superReq;
  pl.energy = Math.min(superReq, pl.energy + energyGain);
  if (isAiSide && pl.energy >= superReq) {
    maybeScheduleAiSuper(false);
  }

  if (q.isReview) applyRevengeReward(pl, q, side);

  if (bossBroken) {
    SFX.goldenHit(side);
    spawnFloatText(side, '💥 破招 +2能！', '#fde047', -28);
  } else if (q.isGolden) {
    SFX.goldenHit(side);
    spawnFloatText(side, '🌟 黃金 +2能！', '#fde047', -28);
  } else if (speedCrit || luckyCrit) {
    SFX.crit(side);
  }

  const baseDmg = pl.combo >= 3 ? 220 : (pl.combo === 2 ? 150 : 100);
  const overdriveMult = getTurnOverdriveDmgMult(battle ? (battle.turnSpeedStage || 0) : 0);
  const atkBonusMult = (solo && solo.isEndless) ? (1 + (solo.blessings?.atkBonus || 0)) : 1;
  let dmg = Math.round(baseDmg * (pl.stats.atk / 100) * pl.dmgMult * bonusMult * overdriveMult * atkBonusMult);

  // 無限「霜獄／極寒」冰甲減傷：一般攻擊 -10%（必殺技無視）
  if (mutId === 'frost') {
    dmg = Math.max(10, Math.round(dmg * 0.9));
  }

  const specialtyId = (solo && solo.isEndless && !solo.isDrill) ? (solo.specialtyId || null) : null;
  let shatteredArmor = false;
  if (specialtyId === 'combo_armor') {
    if ((solo.armorPlates || 0) > 0) {
      dmg = Math.max(10, Math.round(dmg * 0.3));
      solo.armorPlates = Math.max(0, solo.armorPlates - 1);
      shatteredArmor = true;
    } else {
      dmg = Math.round(dmg * 1.6);
      if (!critTag) critTag = '💥 破甲重擊';
    }
  } else if (specialtyId === 'wind_resonance') {
    if (speedCrit) {
      dmg = Math.round(dmg * 2.0);
      critTag = '⚡ 疾風共鳴';
    } else if (!q.isGolden && !bossBroken) {
      dmg = Math.max(10, Math.round(dmg * 0.6));
    }
  }

  let siphonTriggered = false;
  let siphonPassiveCharge = false;
  let siphonBlast = false;
  if (specialtyId === 'energy_siphon') {
    if (wasFullEnergy) {
      solo.fullEnergyStall = (solo.fullEnergyStall || 0) + 1;
      if (solo.fullEnergyStall >= 2 && pl.energy > 0) {
        pl.energy = Math.max(0, pl.energy - 1);
        solo.fullEnergyStall = 0;
        solo.siphonTick = 0;
        solo.siphonCharge = (solo.siphonCharge || 0) + 1;
        siphonTriggered = true;
      }
    } else {
      solo.fullEnergyStall = 0;
      solo.siphonTick = (solo.siphonTick || 0) + 1;
      if (solo.siphonTick >= 2) {
        solo.siphonTick = 0;
        solo.siphonCharge = (solo.siphonCharge || 0) + 1;
        siphonPassiveCharge = true;
      }
    }
    if ((solo.siphonCharge || 0) >= 3) {
      solo.siphonCharge = 0;
      siphonBlast = true;
      if (!siphonTriggered && pl.energy > 0) {
        pl.energy = Math.max(0, pl.energy - 1);
      }
    }
  }

  // 單人錯題特訓收尾關：每答對 1 題即從剩餘清單移除，最後 1 題清零即過關
  if (solo && solo.isDrill) {
    const idx = solo.drillRemaining.findIndex(w => w.en === q.word.en);
    if (idx >= 0) solo.drillRemaining.splice(idx, 1);
    const rem = solo.drillRemaining.length;
    const badgeEl = $('hud-mode-badge');
    if (badgeEl) setUiText(badgeEl, rem > 0 ? `⚔️ 錯題特訓 · 剩 ${rem} 題` : '⚔️ 錯題特訓 · 全清！');
    if (rem === 0) {
      dmg = opp.hp + 500;
    } else {
      const targetHp = Math.max(1, Math.round((rem / Math.max(1, solo.drillTotal)) * opp.maxHp));
      dmg = Math.max(10, opp.hp - targetHp);
    }
  }

  SFX.correct(pl.combo, side);
  speakCorrectAnswer(q, side);

  const clone = (solo && solo.isEndless && !solo.isDrill && solo.clone?.active) ? solo.clone : null;
  const cloneActivePair = !!(clone && !clone.decoyCleared);
  const cloneHitSlot = cloneActivePair ? clone.targetSlot : -1;
  const cloneHitDecoy = cloneActivePair && cloneHitSlot !== clone.realSlot;
  const cloneHitReal = cloneActivePair && !cloneHitDecoy;
  if (cloneHitReal) {
    dmg = Math.round(dmg * 1.25);
    if (!q.isGolden && !bossBroken) critTag = '🎯 識破暴擊';
  }

  const isCritHit = !!(speedCrit || luckyCrit || q.isGolden || bossBroken || cloneHitReal);
  const bossArchetype = (solo && solo.isEndless && !solo.isDrill) ? getEffectiveBossArchetype(solo) : null;
  let brokeMirror = false;
  if (bossArchetype === 'super_only') {
    const overloadReq = calcEndlessOverloadReq(solo.blessings?.ultBonus || 0);
    const prevOverload = solo.superOverload || 0;
    solo.superOverload = Math.min(overloadReq, prevOverload + 1);
    if ((solo.mirrorShieldHp || 0) > 0) {
      solo.mirrorShieldHp = 0;
      solo.mirrorJustBroke = true;
      brokeMirror = true;
    }
    updateAllHud();
    syncSoloQuizHeader();
  } else if (bossArchetype === 'mirror_stance' && (solo.mirrorShieldHp || 0) > 0) {
    solo.mirrorShieldHp = 0;
    solo.mirrorJustBroke = true;
    brokeMirror = true;
    updateAllHud();
    syncSoloQuizHeader();
  }
  const canEvadeNormal = (bossArchetype === 'evade_stance' || specialtyId === 'evade_reflect') && !speedCrit && !q.isGolden && !bossBroken;
  const enemyEvaded = canEvadeNormal ? rollPrdEvade(solo) : false;

  const maybeRotateBossPhase = () => {
    if (!solo?.bossPhase?.enabled || !ctx.battle || ctx.battle.ended || solo.stageAdvancing || opp.hp <= 0) return;
    const res = stepBossMechanicRotation(solo);
    if (res.switched) {
      spawnPhaseShiftVfx(opp.side, res.nextPhase);
      SFX.shield();
      updateAllHud();
      syncSoloQuizHeader();
    }
  };

  showComboCallout(side, pl.combo);
  const impactDelay = triggerAttackAnimation(side, dmg, false, pl.combo, isCritHit);
  const curCombo = pl.combo;
  const runImpact = () => {
    if (!ctx.battle || ctx.battle.ended) return;
    if (cloneHitDecoy) {
      if (!clone.decoyCleared) {
        spawnClonePopVfx(cloneHitSlot);
        const splitRes = multiplyCloneOnDecoyHit(clone);
        SFX.shield();
        spawnFloatText(opp.side, splitRes.multiplied ? '💨 分身 +1！' : '💨 幻影換位！', '#38bdf8', -20);
        syncCloneDom(ctx.battle);
      }
      updateAllHud();
      syncSoloQuizHeader();
      if (onImpactDone) onImpactDone();
      return;
    }
    if (bossArchetype === 'reverse_heal') {
      spawnDarkAbsorbVfx(opp.side);
      SFX.shield();
      spawnFloatText(opp.side, '🌑 無效', '#c084fc', -16);
      maybeRotateBossPhase();
      updateAllHud();
      syncSoloQuizHeader();
      if (onImpactDone) onImpactDone();
      return;
    }
    if (bossArchetype === 'super_only') {
      if (brokeMirror) {
        spawnMirrorShatterVfx(opp.side);
        SFX.goldenHit();
        spawnFloatText(opp.side, '🪞 破盾！', '#38bdf8', -18);
      } else {
        if (opp.hp > 0 && opp.hp < opp.maxHp) {
          opp.hp = opp.maxHp;
          spawnHealVfx(opp.side, false);
          SFX.healSuper();
          spawnFloatText(opp.side, '💚 回滿！', '#4ade80', -18);
        } else {
          spawnDarkAbsorbVfx(opp.side);
          SFX.shield();
          spawnFloatText(opp.side, '💚 吸收', '#4ade80', -16);
        }
        const rolledMirror = rollBossMirrorShield(stageCfg, solo.mirrorJustBroke);
        solo.mirrorJustBroke = false;
        if (rolledMirror) {
          solo.mirrorShieldHp = 1;
        }
      }
      updateAllHud();
      syncSoloQuizHeader();
      if (onImpactDone) onImpactDone();
      return;
    }
    if (enemyEvaded) {
      const f2El = $('fighter-p' + opp.side);
      if (f2El) {
        restartAnimClass(f2El, 'evading');
        scheduleBattleTimer(() => f2El.classList.remove('evading'), 300, { key: `evade-${opp.side}` });
      }
      SFX.shield();
      spawnFloatText(opp.side, '💨 閃避！', '#38bdf8', -18);
      maybeRotateBossPhase();
      updateAllHud();
      syncSoloQuizHeader();
      if (onImpactDone) onImpactDone();
      return;
    }
    if (bossArchetype === 'mirror_stance' && brokeMirror) {
      spawnMirrorShatterVfx(opp.side);
      SFX.goldenHit();
      spawnFloatText(opp.side, '🪞 破盾！', '#38bdf8', -26);
    }
    if (shatteredArmor) {
      SFX.goldenHit();
      spawnFloatText(opp.side, solo.armorPlates === 0 ? '💥 破甲！' : '🛡️ 碎甲', '#facc15', -28);
    }
    // #1 暴擊／黃金題白閃與星芒（與飛衝命中點精準對拍）
    if (isCritHit) {
      const oppPt = getFighterAnchor(opp.side);
      triggerHitStop((q.isGolden || bossBroken) ? '#fde047' : '#ffffff', oppPt.x, oppPt.y - 8);
    }
    applyDamage(opp, dmg, false, curCombo, critTag);
    if (clone && !ctx.battle.ended) {
      if (opp.hp <= 0 || solo.stageAdvancing) {
        syncCloneDom(ctx.battle);
      } else if (cloneHitReal && !clone.decoyCleared) {
        const activeCount = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(clone.count) || 2)));
        for (let s = 0; s < activeCount; s++) {
          if (s !== clone.realSlot) spawnClonePopVfx(s);
        }
        clone.decoyCleared = true;
        clone.revealedHits = 2;
        clone.count = 1;
        clone.targetSlot = clone.realSlot;
        syncCloneDom(ctx.battle);
        syncSoloQuizHeader();
      } else if (clone.decoyCleared) {
        clone.revealedHits = Math.max(0, (clone.revealedHits || 0) - 1);
        if (clone.revealedHits <= 0) {
          reshuffleCloneSlots(clone);
          spawnClonePopVfx(1 - clone.realSlot);
          SFX.shield();
          syncCloneDom(ctx.battle);
          syncSoloQuizHeader();
        }
      }
    }
    // Blood-Pact (1/X entryHp recoil on normal attacks; exempt on killing blow; 1-HP glass-cannon floor)
    if (specialtyId === 'blood_pact' && opp.hp > 0 && !ctx.battle.ended && !solo.stageAdvancing) {
      const burnRecoil = calcBloodPactRecoil(pl.hp, solo.bloodPactCost || 0);
      if (burnRecoil > 0) {
        pl.hp -= burnRecoil;
        spawnFloatText(pl.side, `🩸 -${burnRecoil}`, '#fb7185', -18);
      }
    }
    if ((siphonTriggered || siphonPassiveCharge || siphonBlast) && opp.hp > 0 && !ctx.battle.ended && !solo.stageAdvancing) {
      if (siphonTriggered) {
        spawnFloatText(pl.side, '🔋 吸能！', '#c084fc', -36);
      } else if (siphonPassiveCharge && !siphonBlast) {
        spawnFloatText(opp.side, `🔋 噬能 ${solo.siphonCharge}/3`, '#c084fc', -36);
      }
      if (siphonBlast) {
        const blastDmg = Math.max(100, Math.round((stageCfg?.baseCounterDmg || 220) * 1.15));
        applyDamage(pl, blastDmg, false, 1, '⚡ 噬能衝擊');
      }
    }
    if (bossArchetype === 'mirror_stance' && !brokeMirror && opp.hp > 0 && !ctx.battle.ended) {
      const rolledMirror = rollBossMirrorShield({ bossArchetype: 'mirror_stance', mirrorChance: 0.40 }, solo.mirrorJustBroke);
      solo.mirrorJustBroke = false;
      if (rolledMirror) solo.mirrorShieldHp = 1;
    }
    if (side === 1 && solo?.isEndless && !solo.isDrill && solo.atb?.enabled && opp.hp > 0 && !ctx.battle.ended && !solo.stageAdvancing) {
      const pushKind = (speedCrit || q.isGolden || bossBroken || cloneHitReal) ? 'fast' : 'normal';
      const pb = applyEndlessAtbPushback(solo.atb, pushKind);
      if (pb.suppressed) {
        spawnFloatText(opp.side, '⚡ 壓制！', '#38bdf8', -42);
      }
    }
    maybeRotateBossPhase();
    updateAllHud();
    if (onImpactDone) onImpactDone();
  };
  if (impactDelay > 0) {
    if (ctx.state.policy.playMode === 'turn') battle.turnTransitioning = true;
    scheduleBattleTimer(runImpact, impactDelay, { key: `impact-${side}` });
  } else {
    runImpact();
  }
}

function resolveWrongAnswer(side, pl, opp, q, btnEl) {
  if (btnEl) btnEl.classList.add('wrong');
  const grid = $('options-p' + side);
  const correctBtn = grid ? grid.querySelectorAll('.opt-btn')[q.correctIdx] : null;
  if (correctBtn) correctBtn.classList.add('correct');

  onWrongOrTimeout(pl, opp, q.word, q);
}

function formatMemoryWordEn(word, q) {
  if (q?.isCloze && q.choices?.[q.correctIdx]?.en) {
    const ans = q.choices[q.correctIdx].en;
    return `${escapeHtml(q.clozeBefore || '')}<span class="cloze-blank revealed">${escapeHtml(ans)}</span>${escapeHtml(q.clozeAfter || '')}`;
  }
  return escapeHtml(word.en);
}

export function handleAnswer(side, choiceIdx, btnEl = null) {
  const battle = ctx.battle;
  if (!battle || !battle.active || battle.paused || battle.superFreeze || battle.ended) return;
  if (battle.solo && (battle.solo.awaitingContinue || battle.solo.stageAdvancing || battle.solo.awaitingBlessing)) return;
  if (side === 1 && battle.solo?.specialtyId === 'mist_veil') clearMistVeil(battle, false);
  const isTurnMode = ctx.state.policy.playMode === 'turn';
  if (isTurnMode && (battle.turnSide !== side || battle.turnTransitioning)) return;

  const now = performance.now();
  const pl = battle.players[side];
  const opp = battle.players[side === 1 ? 2 : 1];
  if (!pl || !pl.currentQ || pl.currentQ.answered) return;
  if (choiceIdx < 0 || choiceIdx >= pl.currentQ.choices.length) return;
  if (pl.currentQ.eliminated && pl.currentQ.eliminated.has(choiceIdx)) return;
  if (now < pl.lockUntil) return; // Anti-double-tap protection (expires before nextQuestion arrives)

  const q = pl.currentQ;
  const isCorrect = choiceIdx === q.correctIdx;
  pl.lockUntil = now + (q.isCloze && isCorrect ? 430 : 200);
  // Each question resolves once: correct lock < nextQ; wrong lock (980ms) < nextQ (1000ms)
  q.answered = true;
  const isAiSide = ctx.state.policy.playMode === 'ai' && side === 2;
  const isSoloSide = !!(battle.solo && side === 1);

  if (!btnEl) {
    const grid = $('options-p' + side);
    const btns = grid ? grid.querySelectorAll('.opt-btn') : [];
    btnEl = btns[choiceIdx];
  }

  if (isCorrect) {
    const onImpactDone = isTurnMode
      ? () => {
          const cur = ctx.battle;
          if (!cur || cur.ended) return;
          cur.turnTransitioning = false;
          if (ctx.state.policy.playMode === 'turn' && cur.turnSide === side) {
            advanceTurnAndSync(cur, side);
          }
        }
      : null;
    resolveCorrectAnswer(side, pl, opp, q, now, isAiSide, btnEl, onImpactDone);
  } else {
    resolveWrongAnswer(side, pl, opp, q, btnEl);
  }

  revealClozeBlank(side, q);
  updateAllHud();

  if (!battle.ended) {
    if (isTurnMode && !isCorrect) {
      advanceTurnAndSync(battle, side);
    }
    // 單人闖關答錯時，停在記憶卡由玩家按「下一題 →」主動繼續（不自動 1 秒跳走）
    if (isSoloSide && !isCorrect) {
      syncSoloQuizHeader();
      return;
    }
    // #6 答錯停留 1000ms 正解記憶卡（AI 側維持快速節奏 420ms；拼字填空答對延長至 460ms 讓眼睛看清拼回完整字）
    const delayMs = isCorrect ? (q.isCloze ? 460 : 220) : (isAiSide ? 420 : 1000);
    scheduleBattleTimer(() => {
      if (ctx.battle?.solo?.stageAdvancing || ctx.battle?.solo?.awaitingContinue || ctx.battle?.solo?.awaitingBlessing) return;
      nextQuestion(side);
    }, delayMs, { key: `nextq-${side}` });
  }
}

function renderSoloMemoryCard(memEl, word, wrongReview, q = null) {
  const noun = word.isClock ? '時間' : (word.isZhuyin ? '注音' : (word.isMath ? '答案' : '單字'));
  const memTag = wrongReview
    ? `📖 記住${noun}！2 題後再考`
    : '📖 正確答案';
  const pairHtml = word.isClock
    ? `<div class="memory-card-pair memory-clock-pair">${renderClockSvg(word.hour, word.minute)}<span>＝</span><strong>${escapeHtml(word.timeStr)}</strong></div>`
    : `<div class="memory-card-pair">${word.icon ? `<span class="memory-card-icon">${escapeHtml(word.icon)}</span> ` : ''}<strong>${formatMemoryWordEn(word, q)}</strong> ＝ <span>${escapeHtml(word.zh)}</span></div>`;

  const canSpeak = !word.isMath || !!word.speechZh;
  memEl.innerHTML = `
    <div class="memory-card-tag">${iconizeHtml(memTag)}</div>
    ${pairHtml}
    <div class="memory-card-actions">
      ${canSpeak ? `<button type="button" class="icon-btn memory-speak-btn" id="btn-mem-speak">${renderUiIcon('sound')} 重聽</button>` : ''}
      <button type="button" class="btn-primary memory-next-btn" id="btn-mem-next">下一題 → [Enter]</button>
    </div>
  `;
  memEl.classList.add('solo-interactive');
  memEl.classList.remove('hidden');

  const speakThis = () => {
    unlockAudio();
    if (word.isClock) speakZh(word.zhFull || word.zh);
    else if (word.isMath && word.speechZh) speakZh(word.speechZh);
    else if (word.en) speakWord(word.en);
  };
  const spBtn = memEl.querySelector('#btn-mem-speak');
  if (spBtn) spBtn.onclick = speakThis;
  const nextBtn = memEl.querySelector('#btn-mem-next');
  if (nextBtn) nextBtn.onclick = () => continueFromSoloMemoryCard();

  if (ctx.state.policy.autoTts && canSpeak) {
    speakThis();
  }
}

export function onWrongOrTimeout(pl, opp, word, q = null) {
  const { state } = ctx;
  pl.wrong++;
  pl.combo = 0;
  const battle = ctx.battle;
  const solo = (battle && battle.solo && pl.side === 1) ? battle.solo : null;
  if (solo && word?.en) {
    solo.seenWords.add(word.en);
  }
  if (battle && battle.timers) {
    for (const entry of [...battle.timers]) {
      if (entry.key === `combo-${pl.side}`) cancelTimerEntry(battle, entry);
    }
  }
  const calloutEl = $('combo-callout-p' + pl.side);
  if (calloutEl) calloutEl.classList.remove('show');
  const existingWrong = pl.wrongList.find(w => w.en === word.en);
  if (existingWrong) {
    existingWrong.fixed = false;
    existingWrong.rawWord = word;
  } else {
    pl.wrongList.push({ en: word.en, zh: word.zh, fixed: false, isMath: !!word.isMath, isZhuyin: !!word.isZhuyin, isClock: !!word.isClock, rawWord: word });
  }
  // #6 錯題再考隊列：強制間隔 ≥2 題再以「錯題再考（+2能量/+80血）」回歸！記錄 origDir 讓拼字填空錯題閉環復仇
  const origDir = (q && !q.isMath && !q.isClock && q.dir) ? q.dir : null;
  if (state.policy.wrongReview && !solo?.isDrill && !pl.reviewQueue.some(item => item.word.en === word.en)) {
    pl.reviewQueue.push({ word, readyAtQ: pl.qCount + 2, origDir });
  }
  // Track class weak words (English vocabulary only so math/clock items don't clutter English CSV)
  if (!word.isMath && !word.isClock) {
    if (!state.weakWords[word.en]) state.weakWords[word.en] = { zh: word.zh, count: 0 };
    state.weakWords[word.en].count++;
    scheduleSaveState(400);
  }

  SFX.wrong(pl.side);

  // 單人闖關：敵方趁機發動反擊，並停留互動記憶卡讓孩子看懂再按「下一題 →」
  if (solo) {
    solo.awaitingContinue = true;
    const stageCfg = solo.isEndless ? solo.currentFloorCfg : solo.lineup[solo.stageIdx];
    const mutId = solo.isEndless ? (stageCfg?.mutationId || null) : null;
    const wasBossCharged = !!solo.bossCharged;
    if (wasBossCharged) {
      solo.bossCharged = false;
      solo.bossHits = 0;
      solo.voltHits = 0;
    }
    if (solo.isEndless && !solo.isDrill && solo.atb?.enabled) {
      applyEndlessAtbPushback(solo.atb, 'reset');
      cancelPendingAtbStrike(battle);
    }
    const baseCounter = solo.isDrill
      ? 140
      : (mutId === 'demon' ? (stageCfg?.counterDmg ?? 220) : (stageCfg?.baseCounterDmg ?? stageCfg?.counterDmg ?? 200));
    const chargeMult = getEffectiveBossArchetype(solo) === 'berserk_charge' ? 1.6 : 1.4;
    const counterDmg = wasBossCharged ? Math.round(baseCounter * chargeMult) : baseCounter;
    const counterTag = wasBossCharged
      ? (stageCfg?.boss ? '🔥 魔王重擊' : `⚡ ${getMutPrefix(battle, stageCfg?.mutation, '雷煞', '超載')}重擊`)
      : (mutId === 'demon' ? `😈 ${getMutPrefix(battle, stageCfg?.mutation, '魔化', '黑化')}重擊` : '');
    const impactDelay = triggerAttackAnimation(2, counterDmg, false, 1, wasBossCharged || mutId === 'demon');
    const runCounter = () => {
      if (!ctx.battle || ctx.battle.ended) return;
      applyDamage(pl, counterDmg, false, 1, counterTag);
      // 無限「狂焰／過熱」反擊灼傷（依血量倍率縮放，預設 -40，尊重 1 血爆盾與無敵）
      if (!ctx.battle.ended && mutId === 'inferno') {
        const burnDmg = stageCfg?.infernoBurn ?? 40;
        const nowBurn = performance.now();
        if (!(pl.invulnUntil && nowBurn < pl.invulnUntil)) {
          if (pl.hp <= burnDmg && pl.shield) {
            applyDamage(pl, burnDmg, false, 1, '🔥 灼傷');
          } else {
            pl.hp = Math.max(0, pl.hp - burnDmg);
            spawnFloatText(pl.side, `🔥 灼傷 -${burnDmg}`, '#fb923c', -34);
            if (pl.hp <= 0) {
              const koPt = getFighterAnchor(pl.side);
              triggerHitStop('#ffffff', koPt.x, koPt.y - 12, 160, true);
              finishBattle(2);
            }
          }
        }
      }
      if (!ctx.battle.ended && solo.isEndless && !solo.isDrill && opp.hp > 0) {
        const specId = solo.specialtyId || null;
        if (specId === 'combo_armor' && (solo.armorPlates || 0) < 3) {
          solo.armorPlates = 3;
          spawnFloatText(opp.side, '🛡️ 裝甲復原', '#facc15', -28);
        } else if (specId === 'energy_siphon') {
          const drained = pl.energy > 0;
          if (drained) pl.energy = Math.max(0, pl.energy - 1);
          solo.fullEnergyStall = 0;
          solo.siphonTick = 0;
          solo.siphonCharge = (solo.siphonCharge || 0) + 1;
          if (solo.siphonCharge >= 3) {
            solo.siphonCharge = 0;
            const blastDmg = Math.max(100, Math.round((stageCfg?.baseCounterDmg || 220) * 1.15));
            applyDamage(pl, blastDmg, false, 1, '⚡ 噬能衝擊');
          } else {
            spawnFloatText(drained ? pl.side : opp.side, drained ? '🔋 吸能！' : `🔋 噬能 ${solo.siphonCharge}/3`, '#c084fc', -36);
          }
        }
      }
      if (!ctx.battle.ended && solo.bossPhase?.enabled && opp.hp > 0) {
        const res = stepBossMechanicRotation(solo);
        if (res.switched) {
          spawnPhaseShiftVfx(opp.side, res.nextPhase);
          SFX.shield();
        }
      }
      updateAllHud();
      if (!ctx.battle.ended && ctx.battle.solo?.awaitingContinue) {
        const memEl = $('memory-card-p1');
        if (memEl) renderSoloMemoryCard(memEl, word, state.policy.wrongReview && !solo.isDrill, q);
        syncSoloQuizHeader();
      }
    };
    if (impactDelay > 0) {
      scheduleBattleTimer(runCounter, impactDelay);
    } else {
      runCounter();
    }
    return;
  }

  // #6 1000ms 正解記憶卡（人機模式下只顯示於玩家 1P 側）
  const isAiSide = state.policy.playMode === 'ai' && pl.side === 2;
  if (!isAiSide) {
    pl.lockUntil = performance.now() + 980;
    const memEl = $('memory-card-p' + pl.side);
    if (memEl) {
      const noun = word.isClock ? '時間' : (word.isZhuyin ? '注音' : (word.isMath ? '答案' : '單字'));
      const memTag = state.policy.wrongReview
        ? `📖 記住${noun}！2 題後再考`
        : '📖 正確答案';
      memEl.innerHTML = word.isClock
        ? `<div class="memory-card-tag">${iconizeHtml(memTag)}</div>
           <div class="memory-card-pair memory-clock-pair">${renderClockSvg(word.hour, word.minute)}<span>＝</span><strong>${escapeHtml(word.timeStr)}</strong></div>`
        : `<div class="memory-card-tag">${iconizeHtml(memTag)}</div>
           <div class="memory-card-pair"><strong>${formatMemoryWordEn(word, q)}</strong> ＝ <span>${escapeHtml(word.zh)}</span></div>`;
      memEl.classList.remove('hidden');
    }
  } else {
    pl.lockUntil = performance.now() + 340;
  }

  if (state.policy.wrongRule === 'heal_opp') {
    opp.hp = Math.min(opp.maxHp, opp.hp + 100);
    spawnFloatText(opp.side, '+100 回血', '#4ade80');
  } else if (state.policy.wrongRule === 'hurt_self') {
    // Self-inflicted penalty never triggers the 1-HP shield clutch (no free energy/invuln for wrong answers)
    applyDamage(pl, 80, false, 1, '', true);
  } else {
    spawnFloatText(pl.side, '連擊中斷', '#fbbf24');
  }
}

export function beginSuperFreeze(battle, durationMs, labelText) {
  if (!battle || battle.ended) return;
  const now = performance.now();
  const dur = Math.max(0, Number(durationMs) || 0);
  const targetUntil = now + dur;
  const alreadyFrozen = !!battle.superFreeze;
  const prevUntil = alreadyFrozen ? (battle.superFreezeUntil || 0) : 0;
  const extendsFreeze = !alreadyFrozen || targetUntil > prevUntil;

  battle.superFreeze = true;
  if (!alreadyFrozen || !battle.superFreezeAt) {
    battle.superFreezeAt = now;
  }
  if (battle.aiTimer) {
    clearTimeout(battle.aiTimer);
    battle.aiTimer = null;
  }
  if (battle.timers) {
    for (const entry of [...battle.timers]) {
      if (entry.key === 'ai-super') cancelTimerEntry(battle, entry);
    }
  }
  $('quiz-deck')?.classList.add('super-frozen');
  const pill = $('quiz-freeze-pill');
  if (pill && (!alreadyFrozen || targetUntil >= prevUntil)) {
    setUiText(pill, labelText || '⚡ 必殺演出中 · 計時暫停');
    pill.classList.remove('hidden');
  }
  // Never let a shorter micro-freeze (e.g. 280ms shield clutch) cut short an active 1520ms Super Cut-In
  if (extendsFreeze) {
    battle.superFreezeUntil = targetUntil;
    scheduleBattleTimer(() => {
      endSuperFreeze();
    }, Math.max(0, targetUntil - now), { key: 'super-freeze' });
  }
  syncSoloQuizHeader();
}

function endSuperFreeze() {
  const battle = ctx.battle;
  if (!battle) return;
  if (!battle.superFreeze && !battle.tapRush?.active) return;
  if (battle.timers) {
    for (const entry of [...battle.timers]) {
      if (entry.key === 'super-freeze') cancelTimerEntry(battle, entry);
    }
  }
  if (battle.tapRush?.active) {
    clearTapRushState(battle);
  }
  const now = performance.now();
  const wasFrozen = battle.superFreeze;
  const freezeStart = battle.superFreezeAt || 0;
  const frozenMs = (wasFrozen && freezeStart)
    ? Math.max(0, now - freezeStart)
    : 0;
  battle.superFreeze = false;
  battle.superFreezeAt = 0;
  battle.superFreezeUntil = 0;
  $('quiz-deck')?.classList.remove('super-frozen');
  $('quiz-freeze-pill')?.classList.add('hidden');
  $('cutin-banner')?.classList.remove('show');
  if (!battle.ended && frozenMs > 0) {
    battle.lastTick = now;
    [1, 2].forEach(s => {
      const p = battle.players[s];
      if (!p) return;
      p._invulnDuringSuperCast = false;
      if (p.qStartTime) {
        p.qStartTime = p.qStartTime >= freezeStart ? now : Math.min(now, p.qStartTime + frozenMs);
      }
      if (p.lockUntil && p.lockUntil > 0) {
        if (p.currentQ?.answered && p.lockUntil > freezeStart) {
          p.lockUntil += frozenMs;
        } else if (!p.currentQ?.answered) {
          p.lockUntil = 0;
        }
      }
      if (p.invulnUntil && p.invulnUntil > freezeStart) {
        p.invulnUntil += frozenMs;
        const remInvuln = Math.max(0, p.invulnUntil - now);
        const fInv = $('fighter-p' + s);
        if (fInv) {
          if (remInvuln > 0) {
            fInv.classList.add('invuln');
            scheduleBattleTimer(() => fInv.classList.remove('invuln'), remInvuln, { key: `invuln-${s}` });
          } else {
            fInv.classList.remove('invuln');
          }
        }
      }
    });
  } else {
    [1, 2].forEach(s => {
      if (battle.players?.[s]) battle.players[s]._invulnDuringSuperCast = false;
    });
  }
  syncSoloQuizHeader();
  if (!battle.ended && !battle.paused && battle.active && ctx.state.policy.playMode === 'turn' && battle._pendingTurnSpeakSide === battle.turnSide) {
    const speakSide = battle._pendingTurnSpeakSide;
    battle._pendingTurnSpeakSide = 0;
    speakQuestionPrompt(speakSide);
  }
  if (!battle.ended && !battle.paused && battle.active && ctx.state.policy.playMode === 'ai') {
    scheduleAiMove();
    const ai = battle.players[2];
    if (ai && ai.energy >= getSuperReq(ai)) {
      maybeScheduleAiSuper(false);
    }
  }
}

export function triggerSuperMove(side, mode = 'attack', opts = {}) {
  const battle = ctx.battle;
  if (!canSideUseSuper(battle, ctx.state.policy, side, { allowAi: !!opts.fromAi })) return false;
  const pl = battle.players[side];
  const opp = battle.players[side === 1 ? 2 : 1];
  const solo = (side === 1 && battle.solo && !battle.solo.isDrill) ? battle.solo : null;
  const stageCfg = solo
    ? (solo.isEndless ? solo.currentFloorCfg : solo.lineup?.[solo.stageIdx])
    : null;
  const bossArchetype = (solo && solo.isEndless) ? getEffectiveBossArchetype(solo) : null;
  const tierMeta = (solo && solo.isEndless && side === 1)
    ? getEndlessSuperTierMeta(solo.superTier || 0)
    : getEndlessSuperTierMeta(0);

  pl.energy = 0;
  if (solo) {
    solo.fullEnergyStall = 0;
    solo.siphonTick = 0;
    if (solo.specialtyId === 'energy_siphon' && (solo.siphonCharge || 0) > 0) {
      solo.siphonCharge = Math.max(0, solo.siphonCharge - 1);
    }
    if (solo.isEndless && solo.atb?.enabled) {
      applyEndlessAtbPushback(solo.atb, mode === 'heal' ? 'heal' : 'super');
      cancelPendingAtbStrike(battle);
    }
  }
  const copy = STYLE_COPY[battle.artStyle === 'style2' ? 'style2' : 'style1'] || STYLE_COPY.style1;
  const banner = $('cutin-banner');
  const portraitEl = $('cutin-portrait');
  const enEl = $('cutin-en');
  const sfxEl = $('cutin-sfx');
  const titleEl = $('cutin-title');
  const subEl = $('cutin-sub');
  if (portraitEl) {
    portraitEl.innerHTML = renderSuperCutinSvg(pl.hero, pl.gender || 'm', mode);
  }

  const scheduleCutinShow = () => {
    const showBanner = () => {
      battle.cutinRafId = null;
      if (
        ctx.battle &&
        ctx.battle.matchId === battle.matchId &&
        ctx.battle.superFreeze &&
        !ctx.battle.ended &&
        !ctx.battle.solo?.stageAdvancing &&
        !ctx.battle.solo?.awaitingBlessing
      ) {
        banner.classList.add('show');
      }
    };
    if (battle.cutinRafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(battle.cutinRafId);
      battle.cutinRafId = null;
    }
    if (typeof requestAnimationFrame === 'function') {
      battle.cutinRafId = requestAnimationFrame(showBanner);
    } else {
      showBanner();
    }
  };

  if (mode === 'heal') {
    const isHealCrit = Math.random() < 0.10;
    const tieredMag = Math.round(pl.stats.mag * (1 + tierMeta.healBonus));
    const healAmt = isHealCrit ? Math.round(tieredMag * 1.5) : tieredMag;
    const before = pl.hp;
    pl.hp = Math.min(pl.maxHp, pl.hp + healAmt);
    const actualHeal = pl.hp - before;
    if (isHealCrit) pl.healCrits = (pl.healCrits || 0) + 1;
    const isPurify = bossArchetype === 'reverse_heal';
    const isHealMirror = side === 1 && !!(solo?.isEndless && !solo.isDrill && solo.specialtyId === 'heal_mirror');
    const mirrorBarrierCap = isHealMirror ? Math.max(0, Math.floor(opp.maxHp * 3)) : 0;
    const healMirrorGain = isHealMirror ? calcHealMirrorShieldGain(healAmt, mirrorBarrierCap) : 0;
    // Purify damage stays strictly isolated from superTier so F20/F30 bosses keep their 3-4 cast pacing
    const purifyDmg = isPurify ? calcReverseHealPurifyDmg(opp.maxHp, pl.stats.mag, solo.blessings, isHealCrit) : 0;

    const freezeMs = isHealCrit ? 1420 : 1280;
    beginSuperFreeze(battle, freezeMs, copy.freezeHeal(isHealCrit));

    if (isHealCrit) {
      SFX.healCrit(side);
    } else {
      SFX.healSuper(side);
    }

    // Phase 1 (0~720ms): Full top-half-screen anime Cut-In close-up!
    if (banner) {
      banner.className = `cutin-banner heal${side === 2 ? ' from-p2' : ''}`;
      if (enEl) enEl.textContent = isHealCrit ? 'MIRACLE HEAL' : 'SUPER HEAL';
      if (titleEl) setUiText(titleEl, isHealCrit ? '✨ 奇蹟大補血！' : '💚 全力補血！');
      if (subEl) {
        subEl.textContent = isHealCrit
          ? `1.5 倍暴擊 · 補血 +${actualHeal > 0 ? actualHeal : healAmt} 血`
          : `補血 +${actualHeal > 0 ? actualHeal : healAmt} 血`;
      }
      if (sfxEl) {
        sfxEl.textContent = copy.cutinSfxHeal || '';
        sfxEl.classList.toggle('hidden', !copy.cutinSfxHeal);
      }
      scheduleCutinShow();
      scheduleBattleTimer(() => banner.classList.remove('show'), 720, { key: 'cutin' });
    }

    // Phase 2 (740ms~): Cut-In clears -> Sanctuary Heal VFX (& surprise Purify beam on reverse_heal Boss or 2x Mirror Barrier on heal_mirror floor)!
    scheduleBattleTimer(() => {
      if (isHealCrit) {
        const pt = getFighterAnchor(side);
        triggerHitStop('#fde047', pt.x, pt.y - 8);
      }
      const fEl = $('fighter-p' + side);
      if (fEl) {
        restartAnimClass(fEl, 'healing');
        scheduleBattleTimer(() => fEl.classList.remove('healing'), 850, { key: `heal-${side}` });
      }
      spawnHealVfx(side, isHealCrit);
      spawnFloatText(
        side,
        isHealCrit
          ? (actualHeal > 0 ? `✨ 暴擊 +${actualHeal}血！` : '✨ 奇蹟滿血！')
          : (actualHeal > 0 ? `💚 +${actualHeal}血！` : '💚 滿血回復！'),
        isHealCrit ? '#fde047' : '#4ade80'
      );
      if (isPurify && !battle.ended && !solo?.stageAdvancing && opp.hp > 0) {
        const oppPt = getFighterAnchor(opp.side);
        triggerHitStop(isHealCrit ? '#fde047' : '#34d399', oppPt.x, oppPt.y - 10, 100, true);
        spawnPurifyVfx(side, opp.side, isHealCrit);
        applyDamage(opp, purifyDmg, true, Math.max(1, pl.combo), '✨ 逆轉重創');
      }
      if (isHealMirror && healMirrorGain > 0 && !battle.ended && !solo?.stageAdvancing && opp.hp > 0) {
        const cap = Math.max(0, Math.floor(opp.maxHp * 3));
        const prevBar = Math.max(0, Math.floor(solo.mirrorBarrierHp || 0));
        solo.mirrorBarrierHp = Math.min(cap, prevBar + healMirrorGain);
        const added = solo.mirrorBarrierHp - prevBar;
        spawnMirrorBarrierGainVfx(side, opp.side);
        SFX.shieldUp(opp.side);
        spawnFloatText(opp.side, added > 0 ? `🪞 鏡盾 +${added}` : '🪞 鏡盾上限', '#38bdf8', -24);
      }
      updateAllHud();
      syncSoloQuizHeader();
    }, 740, { key: `heal-vfx-${side}` });

    updateAllHud();
    return true;
  }

  const isCyberCutin = battle.artStyle === 'style2';
  const cutinMs = isCyberCutin ? 920 : 880;
  const phase2Ms = isCyberCutin ? 960 : 920;
  const hitMs = isCyberCutin ? 1240 : 1160;
  const ultBonusMult = (battle.solo?.isEndless && side === 1)
    ? (1 + (battle.solo.blessings?.ultBonus || 0) + tierMeta.ultBonus)
    : 1;
  const baseUltDmg = Math.round(pl.stats.ult * pl.dmgMult * getTurnOverdriveDmgMult(battle.turnSpeedStage || 0) * ultBonusMult);
  let dmg = baseUltDmg;
  const isReverseHealBoss = bossArchetype === 'reverse_heal';
  const isSuperOnlyBoss = bossArchetype === 'super_only';
  const overloadReq = isSuperOnlyBoss ? calcEndlessOverloadReq(solo.blessings?.ultBonus || 0) : 0;
  const curOverload = isSuperOnlyBoss ? (solo.superOverload || 0) : 0;
  const isFullOverload = isSuperOnlyBoss && curOverload >= overloadReq;
  if (solo) solo.fullEnergyStall = 0;
  const hitMirrorShield = (isSuperOnlyBoss || bossArchetype === 'mirror_stance') && (solo.mirrorShieldHp || 0) > 0;
  const hitSpecialtyReflect = !isReverseHealBoss && !hitMirrorShield && solo?.specialtyId === 'evade_reflect' && rollEnemySuperReflect();
  const isTapRush = side === 1 && !!(solo?.isEndless && !solo.isDrill && solo.specialtyId === 'tap_rush') && !isReverseHealBoss && !hitMirrorShield && !hitSpecialtyReflect;
  const evoTier = (battle.solo?.isEndless && side === 1) ? (battle.solo.blessings?.ultEvoTier || 0) : 0;
  const artStyle = battle.artStyle === 'style2' ? 'style2' : 'style1';
  const baseSuperName = getHeroEvolvedSuperName(pl.hero, artStyle, evoTier);
  const displaySuperName = `${tierMeta.prefix}${baseSuperName}`;

  if (isSuperOnlyBoss && !hitMirrorShield) {
    if (isFullOverload) {
      dmg = opp.maxHp + 500;
    } else {
      const partial = Math.max(baseUltDmg, Math.round(opp.maxHp * (Math.max(1, curOverload) / overloadReq) * 0.85));
      dmg = opp.hp > 1 ? Math.min(opp.hp - 1, partial) : partial;
    }
  } else if (isTapRush) {
    dmg = calcTapRushOpeningDmg(dmg);
  }

  const freezeMs = isCyberCutin ? 1580 : 1520;
  beginSuperFreeze(battle, freezeMs, copy.freezeAtk(displaySuperName));
  SFX.superCast(pl.hero.id, hitMs / 1000, side);

  // Phase 1: Full top-half-screen anime Cut-In close-up!
  if (banner) {
    banner.className = `cutin-banner p${side}`;
    if (enEl) enEl.textContent = isFullOverload && !hitMirrorShield ? 'OVERLOAD EXECUTION' : (pl.hero.superEn || 'ULTIMATE STRIKE');
    if (titleEl) setUiText(titleEl, isFullOverload && !hitMirrorShield ? '⚡ 覺醒斬殺！' : `⚡ ${displaySuperName}！`);
    if (subEl) {
      subEl.textContent = isFullOverload && !hitMirrorShield
        ? '破盾貫穿 · 一擊必殺！'
        : `${pl.hero.superSub || '無視防禦破盾'} · ${dmg} 傷害`;
    }
    if (sfxEl) {
      sfxEl.textContent = copy.cutinSfxAtk || '';
      sfxEl.classList.toggle('hidden', !copy.cutinSfxAtk);
    }
    scheduleCutinShow();
    scheduleBattleTimer(() => banner.classList.remove('show'), cutinMs, { key: 'cutin' });
  }

  // Phase 2: Cut-In clears -> unobstructed full-stage Ultimate beam/slash & impact!
  const superCombo = Math.max(1, pl.combo);
  scheduleBattleTimer(() => {
    triggerAttackAnimation(side, dmg, true, superCombo, false, tierMeta.tier, evoTier);
  }, phase2Ms, { key: `super-anim-${side}` });
  scheduleBattleTimer(() => {
    if (isReverseHealBoss) {
      // Attack Super is nullified: consume full energy and reflect half of caster's current HP (non-lethal >= 1 HP)
      applySuperNullRecoil(pl, opp, '🌑 反噬');
      updateAllHud();
      syncSoloQuizHeader();
      return;
    }
    if (hitMirrorShield) {
      solo.mirrorShieldHp = 0;
      solo.mirrorJustBroke = true;
      applySuperNullRecoil(pl, opp, '🪞 反彈');
      updateAllHud();
      syncSoloQuizHeader();
      return;
    }
    // Read live mirrorBarrierHp at impact so an in-flight normal attack shattering the barrier before hitMs never triggers a ghost reflect
    if (side === 1 && solo?.isEndless && !solo.isDrill && (solo.mirrorBarrierHp || 0) > 0) {
      applySuperNullRecoil(pl, opp, '🪞 反彈', { shattered: false });
      updateAllHud();
      syncSoloQuizHeader();
      return;
    }
    if (hitSpecialtyReflect) {
      applyBossMirrorReflect(pl, opp, { mirrorReflectRate: 0.5 }, baseUltDmg);
      updateAllHud();
      syncSoloQuizHeader();
      return;
    }
    if (side === 1 && solo?.isEndless && !solo.isDrill && solo.clone?.active && !solo.clone.decoyCleared) {
      const activeCount = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(solo.clone.count) || 2)));
      for (let s = 0; s < activeCount; s++) {
        if (s !== solo.clone.realSlot) spawnClonePopVfx(s);
      }
      solo.clone.decoyCleared = true;
      solo.clone.revealedHits = 2;
      solo.clone.count = 1;
      solo.clone.targetSlot = solo.clone.realSlot;
      spawnFloatText(opp.side, '💨 影散！', '#38bdf8', -36);
      syncCloneDom(battle);
      syncSoloQuizHeader();
    }
    const oppPt = getFighterAnchor(opp.side);
    triggerHitStop('#fde047', oppPt.x, oppPt.y - 10, 110, true);
    applyDamage(opp, dmg, true, superCombo, isFullOverload ? '⚡ 一擊必殺' : '');
    if (opp.hp <= 0 && solo?.clone?.active) {
      syncCloneDom(battle);
    }
    updateAllHud();
    if (isTapRush && !battle.ended && !solo?.stageAdvancing && opp.hp > 0) {
      startTapRush(battle);
      return;
    }
    if (side === 1 && solo && !battle.ended && !solo.stageAdvancing && opp.hp > 0) {
      // Read live phase after hitMs so mid-delay phase rotations never attach a ghost Mirror Shield to another phase
      const liveArchetype = solo.isEndless ? getEffectiveBossArchetype(solo) : null;
      if (liveArchetype === 'super_only') {
        const rolledMirror = rollBossMirrorShield(stageCfg, solo.mirrorJustBroke);
        solo.mirrorJustBroke = false;
        if (rolledMirror) {
          solo.mirrorShieldHp = 1;
        }
        syncSoloQuizHeader();
      } else if (liveArchetype === 'mirror_stance') {
        const rolledMirror = rollBossMirrorShield({ bossArchetype: 'mirror_stance', mirrorChance: 0.40 }, solo.mirrorJustBroke);
        solo.mirrorJustBroke = false;
        if (rolledMirror) solo.mirrorShieldHp = 1;
        syncSoloQuizHeader();
      } else if (stageCfg?.boss && liveArchetype !== 'reverse_heal') {
        scheduleBattleTimer(() => {
          applyBossSuperRecoil(pl, opp, stageCfg);
        }, 220, { key: 'boss-super-recoil' });
      }
    }
  }, hitMs, { key: `super-hit-${side}` });
  updateAllHud();
  return true;
}

export function clearTapRushState(battle = ctx.battle) {
  if (!battle) return;
  if (battle.timers) {
    for (const entry of [...battle.timers]) {
      if (entry.key === 'tap-rush-end') cancelTimerEntry(battle, entry);
    }
  }
  if (battle.tapRush) {
    battle.tapRush.active = false;
    battle.tapRush.hits = 0;
    battle.tapRush.totalDmg = 0;
    battle.tapRush.endsAt = 0;
  }
  $('tap-rush-overlay')?.classList.add('hidden');
}

export function startTapRush(battle = ctx.battle) {
  if (!battle || battle.ended || battle.solo?.stageAdvancing) return false;
  const opp = battle.players?.[2];
  if (!opp || opp.hp <= 0) return false;
  const now = performance.now();
  const fixedDmg = calcTapRushTapDmg();
  if (!battle.tapRush) {
    battle.tapRush = {
      active: false,
      hits: 0,
      totalDmg: 0,
      fixedDmg,
      endsAt: 0,
      durationMs: ENDLESS_TAP_RUSH_DURATION_MS
    };
  }
  const tr = battle.tapRush;
  tr.active = true;
  tr.hits = 0;
  tr.totalDmg = 0;
  tr.fixedDmg = fixedDmg;
  tr.durationMs = ENDLESS_TAP_RUSH_DURATION_MS;
  tr.endsAt = now + ENDLESS_TAP_RUSH_DURATION_MS;

  beginSuperFreeze(battle, ENDLESS_TAP_RUSH_DURATION_MS, '⏸️ 計時暫停');

  const ov = $('tap-rush-overlay');
  const fixedEl = $('tap-rush-fixed');
  const hitsEl = $('tap-rush-hits');
  const dmgEl = $('tap-rush-dmg');
  const barEl = $('tap-rush-bar-fill');
  if (fixedEl) fixedEl.textContent = `狂點畫面或空白鍵 · 每下 ${fixedDmg} 傷`;
  if (hitsEl) hitsEl.textContent = '0 連擊';
  if (dmgEl) dmgEl.textContent = '0 傷';
  if (barEl) barEl.style.transform = 'scaleX(1)';
  if (ov) ov.classList.remove('hidden');

  scheduleBattleTimer(() => {
    endTapRush(ctx.battle);
  }, ENDLESS_TAP_RUSH_DURATION_MS, { key: 'tap-rush-end' });
  return true;
}

export function handleTapRushHit() {
  const battle = ctx.battle;
  if (!battle || !battle.active || battle.paused || battle.ended || !battle.tapRush?.active) return false;
  if (battle.solo?.stageAdvancing || battle.solo?.awaitingBlessing) return false;
  const opp = battle.players?.[2];
  if (!opp || opp.hp <= 0) return false;

  const tr = battle.tapRush;
  const tapDmg = calcTapRushTapDmg();
  tr.hits += 1;
  tr.totalDmg += tapDmg;

  const hitsEl = $('tap-rush-hits');
  const dmgEl = $('tap-rush-dmg');
  if (hitsEl) hitsEl.textContent = `${tr.hits} 連擊`;
  if (dmgEl) dmgEl.textContent = `${tr.totalDmg} 傷`;

  const pt = getFighterAnchor(2);
  const jx = (Math.random() - 0.5) * 44;
  const jy = (Math.random() - 0.5) * 34;
  vfxEffects.push({
    type: 'shockring',
    x: pt.x + jx,
    y: pt.y - 8 + jy,
    maxR: 46,
    lineW: 4,
    color: tr.hits % 2 === 0 ? '#fde047' : '#38bdf8',
    life: 1.0,
    decay: 0.09
  });

  applyDamage(opp, tapDmg, false, tr.hits, '', false, {
    bypassDef: true,
    lightHit: true,
    floatOffsetY: -6 - (tr.hits % 3) * 14
  });
  if (opp.hp <= 0 && battle.tapRush?.active) {
    endTapRush(battle, { killed: true });
  }
  updateAllHud();
  return true;
}

export function endTapRush(battle = ctx.battle, opts = {}) {
  if (!battle || !battle.tapRush?.active) return false;
  const hits = battle.tapRush.hits || 0;
  const totalDmg = battle.tapRush.totalDmg || 0;
  clearTapRushState(battle);
  if (!opts.killed && !battle.ended && !battle.solo?.stageAdvancing) {
    spawnFloatText(2, hits > 0 ? `⚡ ${hits}連擊 ${totalDmg}傷！` : '⚡ 追擊結束', '#38bdf8', -24);
    endSuperFreeze();
  }
  return true;
}

export function applySuperNullRecoil(caster, boss, label = '🌑 反噬', opts = {}) {
  const battle = ctx.battle;
  if (!battle || battle.ended || battle.solo?.stageAdvancing) return 0;
  if (!caster || caster.hp <= 0 || !boss || boss.hp <= 0) return 0;
  const shattered = opts?.shattered !== false;
  const now = performance.now();
  const effInvuln = (battle.superFreeze && battle.superFreezeAt && caster.invulnUntil > battle.superFreezeAt)
    ? caster.invulnUntil + Math.max(0, now - battle.superFreezeAt)
    : caster.invulnUntil;
  if (effInvuln && now < effInvuln) {
    SFX.block(caster.side);
    if (label.includes('🪞')) {
      if (shattered) spawnMirrorShatterVfx(boss.side);
      else spawnMirrorBarrierChipVfx(boss.side);
    } else {
      spawnDarkAbsorbVfx(boss.side);
    }
    spawnFloatText(caster.side, label.includes('🪞') ? '✨ 無敵擋下反彈！' : '✨ 無敵擋下反噬！', '#fde047');
    return 0;
  }
  // Half of current HP, naturally non-lethal (>= 1 HP), never consumes 1-HP clutch shield
  const actual = calcSuperNullRecoilDmg(caster.hp);
  if (actual > 0) {
    caster.hp -= actual;
  }
  SFX.hit(5, caster.side);
  spawnMirrorReflectVfx(boss.side, caster.side);
  spawnHurtVfx(caster.side, false, 4);
  spawnFloatText(
    caster.side,
    actual > 0 ? `${label} -${actual}` : `${label}！`,
    label.includes('🪞') ? '#38bdf8' : '#c084fc',
    -18
  );
  const fEl = $('fighter-p' + caster.side);
  if (fEl) {
    restartAnimClass(fEl, 'hurt');
    scheduleBattleTimer(() => fEl.classList.remove('hurt'), 340, { key: `hurt-${caster.side}` });
  }
  const stage = $('arena-stage');
  if (stage) {
    restartAnimClass(stage, SHAKE_CLASSES, 'shake-4');
  }
  updateAllHud();
  return actual;
}

export function calcBossSuperRecoil(stageCfg) {
  if (!stageCfg || !stageCfg.boss) return 0;
  const base = Number(stageCfg.baseCounterDmg ?? stageCfg.counterDmg ?? 300) || 300;
  return Math.max(40, Math.round(base * 0.45));
}

export function applyBossSuperRecoil(caster, boss, stageCfg) {
  const battle = ctx.battle;
  if (!battle || battle.ended || battle.solo?.stageAdvancing) return 0;
  if (!caster || caster.hp <= 0 || !boss || boss.hp <= 0 || !stageCfg?.boss) return 0;
  const now = performance.now();
  const effInvuln = (battle.superFreeze && battle.superFreezeAt && caster.invulnUntil > battle.superFreezeAt)
    ? caster.invulnUntil + Math.max(0, now - battle.superFreezeAt)
    : caster.invulnUntil;
  if (effInvuln && now < effInvuln) {
    SFX.block(caster.side);
    spawnFloatText(caster.side, '✨ 無敵擋下反震！', '#fde047');
    return 0;
  }
  const rawRecoil = calcBossSuperRecoil(stageCfg);
  // Non-lethal 1-HP clamp so pressing Super never kills P1 outright or wastes 1-HP shield clutch
  const actual = Math.max(0, Math.min(rawRecoil, caster.hp - 1));
  if (actual > 0) {
    caster.hp -= actual;
  }
  const isCyber = battle.artStyle === 'style2';
  const label = boss.hero?.id === 'zakk_mecha'
    ? (isCyber ? '⚡ 機神反震' : '⚡ 龍王反震')
    : '⚡ 魔王反震';
  SFX.hit(4, caster.side);
  spawnHurtVfx(caster.side, false, 3);
  spawnFloatText(caster.side, actual > 0 ? `${label} -${actual}` : `${label}！`, '#fb923c', -12);
  const fEl = $('fighter-p' + caster.side);
  if (fEl) {
    restartAnimClass(fEl, 'hurt');
    scheduleBattleTimer(() => fEl.classList.remove('hurt'), 320, { key: `hurt-${caster.side}` });
  }
  const stage = $('arena-stage');
  if (stage) {
    restartAnimClass(stage, SHAKE_CLASSES, 'shake-2');
  }
  updateAllHud();
  return actual;
}

export function calcBossMirrorReflectDmg(casterMaxHp, rawAttackDmg, reflectRate = 1.4) {
  const cap = Math.max(80, Math.round((Number(casterMaxHp) || 1800) * 0.18));
  const scaled = Math.round((Number(rawAttackDmg) || 0) * Math.max(0.5, Number(reflectRate) || 0.8));
  return Math.max(40, Math.min(cap, scaled));
}

export function applyBossMirrorReflect(caster, boss, stageCfg, rawAttackDmg) {
  const battle = ctx.battle;
  if (!battle || battle.ended || battle.solo?.stageAdvancing) return 0;
  if (!caster || caster.hp <= 0 || !boss || boss.hp <= 0) return 0;
  const now = performance.now();
  const effInvuln = (battle.superFreeze && battle.superFreezeAt && caster.invulnUntil > battle.superFreezeAt)
    ? caster.invulnUntil + Math.max(0, now - battle.superFreezeAt)
    : caster.invulnUntil;
  if (effInvuln && now < effInvuln) {
    SFX.block(caster.side);
    spawnMirrorShatterVfx(boss.side);
    spawnFloatText(caster.side, '✨ 無敵擋下反彈！', '#fde047');
    return 0;
  }
  const rate = Number(stageCfg?.mirrorReflectRate) || 1.4;
  const rawReflect = calcBossMirrorReflectDmg(caster.maxHp, rawAttackDmg, rate);
  // Non-lethal 1-HP clamp so mirror reflect never one-shots P1 or wastes 1-HP shield clutch
  const actual = Math.max(0, Math.min(rawReflect, caster.hp - 1));
  if (actual > 0) {
    caster.hp -= actual;
  }
  SFX.hit(4, caster.side);
  spawnMirrorReflectVfx(boss.side, caster.side);
  spawnHurtVfx(caster.side, false, 3);
  spawnFloatText(
    caster.side,
    actual > 0 ? `🪞 反彈 -${actual}` : '🪞 反彈！',
    '#38bdf8',
    -16
  );
  const fEl = $('fighter-p' + caster.side);
  if (fEl) {
    restartAnimClass(fEl, 'hurt');
    scheduleBattleTimer(() => fEl.classList.remove('hurt'), 320, { key: `hurt-${caster.side}` });
  }
  const stage = $('arena-stage');
  if (stage) {
    restartAnimClass(stage, SHAKE_CLASSES, 'shake-2');
  }
  updateAllHud();
  return actual;
}

export function applyDamage(target, dmg, isSuper, combo = 1, critTag = '', selfInflicted = false, opts = {}) {
  const battle = ctx.battle;
  if (!battle || battle.ended) return;
  const now = performance.now();
  // #2 真・爆盾 1.2 秒無敵反攻視窗保護（若在必殺演出中途被前一擊殘影觸發爆盾，讓該發進行中的必殺技直接貫穿不浪費能量）
  if (target.invulnUntil && now < target.invulnUntil) {
    if (isSuper && target._invulnDuringSuperCast) {
      target._invulnDuringSuperCast = false;
      target.invulnUntil = 0;
      $('fighter-p' + target.side)?.classList.remove('invuln');
    } else {
      SFX.block(target.side);
      spawnFloatText(target.side, '✨ 無敵反攻中！', '#fde047');
      return;
    }
  }

  const c = Math.max(1, combo || 1);
  const defPct = (!isSuper && !opts?.bypassDef && target.stats && target.stats.def > 0) ? target.stats.def : 0;
  let preDefDmg = dmg;

  // 無限「幽影／幻影」開場薄盾：首下一般攻擊減半並破盾；必殺技直接全額破盾
  if (target.side === 2 && battle.solo?.isEndless && battle.solo.phantomShield) {
    battle.solo.phantomShield = false;
    if (!isSuper) {
      preDefDmg = Math.max(10, Math.round(preDefDmg * 0.5));
    }
    SFX.shieldBreak(target.side);
    const phPrefix = getMutPrefix(battle, battle.solo.currentFloorCfg?.mutation, '幽影', '幻影');
    spawnFloatText(target.side, `👻 ${phPrefix}破盾！`, '#c084fc', -34);
  }

  // 無限「禁療鏡壁」2 倍鏡盾：一般攻擊無視敵防優先削盾，擊碎後溢出傷害依敵防貫穿本體
  if (target.side === 2 && !isSuper && battle.solo?.isEndless && !battle.solo.isDrill && (battle.solo.mirrorBarrierHp || 0) > 0) {
    const res = absorbMirrorBarrierDmg(battle.solo.mirrorBarrierHp, preDefDmg);
    battle.solo.mirrorBarrierHp = res.remaining;
    if (!res.shattered) {
      SFX.block(target.side);
      spawnFloatText(target.side, `🪞 鏡盾 -${res.absorbed}`, '#38bdf8', -16);
      spawnMirrorBarrierChipVfx(target.side);
      updateAllHud();
      return;
    }
    spawnMirrorShatterVfx(target.side);
    SFX.shieldBreak(target.side);
    spawnFloatText(target.side, '🪞 破盾！', '#38bdf8', -34);
    if (res.overflow <= 0) {
      updateAllHud();
      return;
    }
    preDefDmg = res.overflow;
  }

  const actual = defPct >= 100
    ? 1
    : (defPct > 0 ? Math.max(10, Math.round(preDefDmg * (1 - defPct / 100))) : preDefDmg);

  let justClutched = false;
  if (target.hp - actual <= 0 && target.shield && !isSuper && !selfInflicted) {
    // #2 真・1 HP 爆盾反殺：先 280ms 微凍結給認知緩衝，結束後起算 1.2 秒無敵反攻！
    const wasAlreadySuperFrozen = !!battle.superFreeze;
    target.shield = false;
    target.hp = 1;
    target.shieldClutched = true;
    target.hadLowHp = true;
    target.awakened = true;
    target.energy = getSuperReq(target);
    // Base 1200ms post-freeze invuln; endSuperFreeze() shifts invulnUntil by the 280ms clutch freeze and reschedules visual .invuln in lockstep
    target.invulnUntil = now + 1200;
    if (wasAlreadySuperFrozen) {
      target._invulnDuringSuperCast = true;
    }
    justClutched = true;

    beginSuperFreeze(battle, 280, '🛡️ 1血爆盾反擊！');
    SFX.shieldClutch(target.side);
    const tPt = getFighterAnchor(target.side);
    triggerHitStop('#fde047', tPt.x, tPt.y - 10, 110, true);
    for (let r = 0; r < 3; r++) {
      vfxEffects.push({
        type: 'shockring',
        x: tPt.x, y: tPt.y - 6,
        maxR: 85 + r * 38, lineW: 9 - r * 2,
        color: r === 0 ? '#ffffff' : '#fde047',
        delay: r * 0.05, life: 1.0, decay: 0.04
      });
    }
    const fInv = $('fighter-p' + target.side);
    if (fInv) {
      fInv.classList.add('invuln');
      scheduleBattleTimer(() => fInv.classList.remove('invuln'), 1480, { key: `invuln-${target.side}` });
    }

    spawnFloatText(target.side, '🛡️ 1血反擊！', '#fde047', -16);
    if (ctx.state.policy.playMode === 'ai' && target.side === 2) {
      maybeScheduleAiSuper(true);
    }
  } else {
    if (isSuper && target.shield) {
      target.shield = false;
      SFX.shieldBreak(target.side);
      spawnFloatText(target.side, '💥 破盾！', '#fb923c', -32);
    }
    target.hp = Math.max(0, target.hp - actual);
    SFX.hit(isSuper ? 10 : c, target.side);
    const dmgText = isSuper
      ? (critTag ? `${critTag} -${actual}!!!` : `⚡ -${actual}!!!`)
      : (critTag
        ? `${critTag} -${actual}!!`
        : (defPct >= 100 ? `👑 -${actual} 減傷`
          : (c >= 10 ? `🌟 -${actual}!!!`
            : (c >= 6 ? `🔥 -${actual}!!`
              : (c >= 3 ? `⚔️ -${actual}!`
                : (defPct >= 10 ? `-${actual} 減傷` : `-${actual}`))))));
    const dmgColor = (isSuper || critTag || c >= 10 || defPct >= 100) ? '#fde047' : (c >= 6 ? '#fb923c' : '#f87171');
    spawnFloatText(target.side, dmgText, dmgColor, Number.isFinite(opts?.floatOffsetY) ? opts.floatOffsetY : 0);
  }

  // #2 血量跌破 30% 自動進入「殘血覺醒」（傷害+25%、2題滿能量、身上燃火！）
  if (target.hp > 0 && (target.hp / target.maxHp) <= 0.30 && !target.awakened) {
    target.awakened = true;
    target.hadLowHp = true;
    if (!justClutched) {
      SFX.awakening(target.side);
      const aPt = getFighterAnchor(target.side);
      triggerHitStop('#fb923c', aPt.x, aPt.y - 6, 90, false);
      vfxEffects.push({
        type: 'shockring',
        x: aPt.x, y: aPt.y - 4,
        maxR: 98, lineW: 8,
        color: '#f97316', life: 1.0, decay: 0.045
      });
      spawnFloatText(target.side, '🔥 燃血覺醒！', '#fb923c', -36);
      if (ctx.state.policy.playMode === 'ai' && target.side === 2 && target.energy >= getSuperReq(target)) {
        maybeScheduleAiSuper(false);
      }
    }
  }

  // Recoil, Combo-Scaled Manga Hurt VFX & Progressive Stage Shake
  if (!opts?.lightHit) {
    spawnHurtVfx(target.side, isSuper || !!critTag, c);
  }

  const fEl = $('fighter-p' + target.side);
  if (fEl) {
    restartAnimClass(fEl, 'hurt');
    scheduleBattleTimer(() => fEl.classList.remove('hurt'), 320, { key: `hurt-${target.side}` });
  }

  const stage = $('arena-stage');
  if (stage) {
    const nowShake = performance.now();
    const forceShake = !!(isSuper || justClutched);
    if (forceShake || nowShake - (battle._lastShakeAt || 0) >= 150) {
      battle._lastShakeAt = nowShake;
      const shakeCls = forceShake ? 'shake-heavy' : getComboMeta(critTag ? Math.max(c, 5) : c).shakeCls;
      restartAnimClass(stage, SHAKE_CLASSES, shakeCls);
    }
  }

  if (target.hp <= 0) {
    if (battle.solo && target.side === 2 && battle.solo.isDrill && battle.solo.drillRemaining.length > 0) {
      target.hp = 1;
      return;
    }
    if (battle.solo?.isEndless && !battle.solo.isDrill && target.side === 2 && battle.solo.undyingCoreIntact) {
      battle.solo.undyingCoreIntact = false;
      if (!isSuper) {
        target.hp = Math.max(100, Math.round(target.maxHp * 0.55));
        spawnHealVfx(2, true);
        SFX.healCrit();
        spawnFloatText(2, '🔥 核心重生！', '#fb923c', -24);
        updateAllHud();
        return;
      }
      spawnFloatText(2, '💥 核心粉碎！', '#fde047', -28);
    }
    const koPt = getFighterAnchor(target.side);
    triggerHitStop('#ffffff', koPt.x, koPt.y - 12, 160, true);
    if (battle.solo && target.side === 2 && !battle.solo.isDrill && (battle.solo.isEndless || battle.solo.stageIdx + 1 < battle.solo.totalStages)) {
      advanceSoloStage();
    } else {
      finishBattle(target.side === 1 ? 2 : 1);
    }
  }
}

export function getAttackChoreography(heroId, maxDash, isSuper, isHeavy) {
  if (heroId === 'blaze') {
    if (isSuper) return { anim: 'anim-dash', dist: maxDash * 0.28, y: -4, scale: 1.22, dur: 580, dash: false, impactMs: 0 };
    if (isHeavy) return { anim: 'anim-dash', dist: maxDash * 1.00, y: -10, scale: 1.14, dur: 320, dash: true, impactMs: 85 };
    return { anim: 'anim-dash', dist: maxDash * 0.38, y: -4, scale: 1.09, dur: 280, dash: true, impactMs: 65 };
  }
  if (heroId === 'volt') {
    if (isSuper) return { anim: 'anim-blink', dist: maxDash * 1.08, y: -8, scale: 1.16, dur: 580, dash: true, impactMs: 0 };
    if (isHeavy) return { anim: 'anim-blink', dist: maxDash * 1.05, y: -8, scale: 1.14, dur: 320, dash: true, impactMs: 80 };
    return { anim: 'anim-blink', dist: maxDash * 0.48, y: -4, scale: 1.10, dur: 280, dash: true, impactMs: 60 };
  }
  if (heroId === 'titan') {
    if (isSuper) return { anim: 'anim-slam', dist: maxDash * 0.62, y: -52, scale: 1.18, dur: 600, dash: true, impactMs: 0 };
    if (isHeavy) return { anim: 'anim-slam', dist: maxDash * 0.78, y: -44, scale: 1.14, dur: 320, dash: true, impactMs: 90 };
    return { anim: 'anim-dash', dist: maxDash * 0.34, y: -6, scale: 1.09, dur: 280, dash: true, impactMs: 65 };
  }
  if (heroId === 'frost') {
    if (isSuper) return { anim: 'anim-slide', dist: maxDash * 0.46, y: -6, scale: 1.16, dur: 580, dash: true, impactMs: 0 };
    if (isHeavy) return { anim: 'anim-slide', dist: maxDash * 0.66, y: -4, scale: 1.12, dur: 320, dash: true, impactMs: 80 };
    return { anim: 'anim-slide', dist: maxDash * 0.34, y: -2, scale: 1.08, dur: 280, dash: true, impactMs: 60 };
  }
  if (heroId === 'sylvia') {
    if (isSuper) return { anim: 'anim-aerial', dist: -18, y: -32, scale: 1.14, dur: 600, dash: false, impactMs: 0 };
    if (isHeavy) return { anim: 'anim-aerial', dist: -22, y: -26, scale: 1.10, dur: 320, dash: false, impactMs: 35 };
    return { anim: 'anim-aerial', dist: -14, y: -12, scale: 1.06, dur: 280, dash: false, impactMs: 25 };
  }
  if (heroId === 'nova') {
    if (isSuper) return { anim: 'anim-hover', dist: 12, y: -34, scale: 1.18, dur: 600, dash: false, impactMs: 0 };
    if (isHeavy) return { anim: 'anim-hover', dist: 18, y: -26, scale: 1.10, dur: 320, dash: false, impactMs: 35 };
    return { anim: 'anim-hover', dist: 0, y: -14, scale: 1.07, dur: 280, dash: false, impactMs: 25 };
  }
  if (heroId === 'zakk_mecha') {
    if (isSuper) return { anim: 'anim-aerial', dist: -18, y: -20, scale: 1.12, dur: 600, dash: false, impactMs: 0 };
    if (isHeavy) return { anim: 'anim-dash', dist: maxDash * 0.46, y: -16, scale: 1.09, dur: 320, dash: true, impactMs: 80 };
    return { anim: 'anim-dash', dist: maxDash * 0.22, y: -8, scale: 1.05, dur: 280, dash: true, impactMs: 60 };
  }
  return { anim: 'anim-dash', dist: maxDash * 0.4, y: -4, scale: 1.09, dur: 280, dash: true, impactMs: 60 };
}

export function triggerAttackAnimation(attackerSide, dmg, isSuper, combo = 1, isCrit = false, superTier = 0, ultEvoTier = 0) {
  const battle = ctx.battle;
  if (!battle) return 0;
  const c = Math.max(1, combo || 1);
  const oppSide = attackerSide === 1 ? 2 : 1;
  const dir = attackerSide === 1 ? 1 : -1;
  const el = $('fighter-p' + attackerSide);
  const oppEl = $('fighter-p' + oppSide);
  const stage = $('arena-stage');
  const hero = battle.players[attackerSide].hero;

  // 動態計算安全最大衝刺距離（快取舞台／角色寬度，避免每次作答強制同步回流）
  let metrics = battle._stageMetrics;
  if (!metrics) {
    const stageW = (stage && stage.clientWidth) ? stage.clientWidth : 900;
    const f1 = $('fighter-p1');
    const f2 = $('fighter-p2');
    metrics = {
      stageW,
      1: (f1 && f1.offsetWidth) ? f1.offsetWidth : 150,
      2: (f2 && f2.offsetWidth) ? f2.offsetWidth : 150
    };
    battle._stageMetrics = metrics;
  }
  const stageW = metrics.stageW;
  const selfW = metrics[attackerSide] || (el && el.offsetWidth) || 150;
  const oppW = metrics[oppSide] || (oppEl && oppEl.offsetWidth) || 150;
  const maxDash = Math.max(72, stageW * 0.62 - selfW * 0.65 - oppW * 0.55);

  const isHeavy = c >= 3 || !!isCrit;
  const spec = getAttackChoreography(hero.id, maxDash, isSuper, isHeavy);
  let dist = spec.dist;

  // 雙人同時飛衝防重疊：自動觸發「⚔️ 空中交鋒（Clash）」在正中央煞停炸火花！
  const now = performance.now();
  let isClash = false;
  if (spec.dash && dist > stageW * 0.25 && atkIsDashing[oppSide] && now < atkActiveUntil[oppSide]) {
    dist = Math.min(dist, stageW * 0.24);
    isClash = true;
  }

  const activeClone = (
    attackerSide === 2 && !battle.ended && battle.solo?.isEndless && !battle.solo.isDrill
    && battle.solo.clone?.active && !battle.solo.clone.decoyCleared
  ) ? battle.solo.clone : null;
  const atkEls = [];
  if (el) atkEls.push(el);
  if (activeClone) {
    for (const gid of CLONE_GHOST_IDS) {
      const gEl = $(gid);
      if (gEl && !gEl.classList.contains('hidden')) atkEls.push(gEl);
    }
  }

  // 清除該側舊動作 class，徹底杜絕高速連打抽搐（使用 rAF 重啟避免強制同步回流）
  const baseCls = isSuper ? 'super-attacking' : 'attacking';
  for (const aEl of atkEls) {
    aEl.style.setProperty('--dash-x', `${Math.round(dist * dir)}px`);
    aEl.style.setProperty('--dash-y', `${Math.round(spec.y)}px`);
    aEl.style.setProperty('--dash-dir', String(dir));
    aEl.style.setProperty('--dash-scale', String(spec.scale));
    aEl.style.setProperty('--dash-dur', `${spec.dur}ms`);
    restartAnimClass(aEl, ATK_ANIM_CLASSES, [baseCls, spec.anim]);
  }

  atkIsDashing[attackerSide] = spec.dash && dist > stageW * 0.18;
  atkActiveUntil[attackerSide] = now + spec.dur;
  scheduleBattleTimer(() => {
    for (const aEl of atkEls) aEl.classList.remove(...ATK_ANIM_CLASSES);
    atkIsDashing[attackerSide] = false;
    atkActiveUntil[attackerSide] = 0;
  }, spec.dur + 20, { key: `atk-${attackerSide}` });

  // 飛衝殘影 Canvas dashTrail（零 DOM 複製，60fps 流暢；影分身時全體同步出招）
  if (dist >= 36) {
    const canvas = $('vfx-canvas');
    const ratio = canvas && stageW ? (canvas.width / stageW) : 1;
    const trailDx = dist * ratio * dir;
    const trailStarts = activeClone
      ? Array.from(
          { length: Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(activeClone.count) || 2))) },
          (_, s) => getCloneSlotAnchor(s)
        )
      : [getFighterAnchor(attackerSide)];
    for (const start of trailStarts) {
      vfxEffects.push({
        type: 'dashTrail',
        x1: start.x,
        y1: start.y,
        x2: start.x + trailDx * 0.92,
        y2: start.y + spec.y * ratio * 0.45,
        color: hero.color,
        accent: hero.accent,
        count: (isHeavy || isSuper) ? 4 : 3,
        isMecha: hero.id === 'zakk_mecha',
        life: 1.0,
        decay: isSuper ? 0.055 : 0.085
      });
    }
  }

  // 空中交鋒中央炸裂特效！
  if (isClash) {
    SFX.clash();
    const canvas = $('vfx-canvas');
    if (canvas && canvas.width) {
      const cx = canvas.width * 0.5;
      const cy = canvas.height * 0.58;
      triggerHitStop('#fef08a', cx, cy, 60, false);
      vfxEffects.push({
        type: 'starburst',
        x: cx, y: cy,
        maxR: 96, spikes: 12,
        color: '#ffffff', edge: '#facc15',
        rot: Math.random() * Math.PI,
        life: 1.0, decay: 0.075
      });
      vfxEffects.push({
        type: 'shockring',
        x: cx, y: cy,
        maxR: 112, lineW: 7,
        color: '#fef08a',
        life: 1.0, decay: 0.07
      });
      vfxFloats.push({
        x: cx, y: cy - 36,
        text: '⚔️ 空中交鋒！',
        color: '#fef08a',
        life: 1.05
      });
    }
  }

  if (stage && isSuper) {
    stage.classList.add('super-active');
    scheduleBattleTimer(() => stage.classList.remove('super-active'), 680, { key: 'super-active' });
  }

  spawnAttackVfx(attackerSide, hero.color, hero.accent, isSuper, hero.vfx, c, superTier, ultEvoTier);
  return spec.impactMs || 0;
}

function cancelPendingAtbStrike(battle) {
  if (!battle?.timers) return;
  for (const entry of [...battle.timers]) {
    if (entry.key === 'atb-strike') cancelTimerEntry(battle, entry);
  }
}

export function triggerEndlessAtbStrike() {
  const battle = ctx.battle;
  if (!battle || !battle.active || battle.paused || battle.ended || battle.superFreeze || battle.tapRush?.active) {
    return false;
  }
  const solo = battle.solo;
  if (!solo || !solo.isEndless || solo.isDrill || solo.stageAdvancing || solo.awaitingBlessing || solo.awaitingContinue) {
    return false;
  }
  const pl = battle.players?.[1];
  const opp = battle.players?.[2];
  if (!pl || !opp || pl.hp <= 0 || opp.hp <= 0) return false;

  const stageCfg = solo.currentFloorCfg;
  const wasCharged = !!solo.bossCharged;
  if (wasCharged) {
    solo.bossCharged = false;
    solo.bossHits = 0;
    solo.voltHits = 0;
  }
  const dmg = calcEndlessAtbDamage(stageCfg, wasCharged);
  const tag = wasCharged ? '🔥 蓄力突襲' : '⚔️ 敵方突襲';
  const impactDelay = triggerAttackAnimation(2, dmg, false, 1, wasCharged);
  const runAtbHit = () => {
    if (
      !ctx.battle || ctx.battle.matchId !== battle.matchId || ctx.battle.ended
      || ctx.battle.superFreeze || ctx.battle.tapRush?.active
      || ctx.battle.solo?.stageAdvancing || ctx.battle.solo?.awaitingContinue || ctx.battle.solo?.awaitingBlessing
      || (ctx.battle.players?.[2]?.hp ?? 0) <= 0
    ) {
      return;
    }
    applyDamage(pl, dmg, false, 1, tag);
    updateAllHud();
  };
  if (impactDelay > 0) {
    scheduleBattleTimer(runAtbHit, impactDelay, { key: 'atb-strike' });
  } else {
    runAtbHit();
  }
  return true;
}

/* ================= HUD & GAME LOOP ================= */
