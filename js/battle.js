/* ================= BATTLE ENGINE MODULE ================= */
import { ZAKK_MECHA_HERO, HERO_WIN_QUOTES, HERO_WIN_QUOTES_CYBER, getHero, renderBattleHeroSvg, renderSuperCutinSvg } from './heroes.js';
import { generateMathQuestion, generateClockQuestion, renderClockSvg } from './wordbanks.js';
import { STAGE_THEMES, STYLE_COPY, getStageTheme, getStageSceneSvg } from './stages.js';
import {
  ctx,
  AI_TIERS,
  saveState,
  getHeroStats,
  getSelectedWb,
  allocateMatchId
} from './state.js';
import { unlockAudio, SFX, BGM, speakWord, speakZh } from './audio.js';
import {
  vfxEffects,
  vfxParticles,
  vfxFloats,
  clearVfx,
  resizeVfxCanvas,
  getFighterAnchor,
  spawnHurtVfx,
  spawnAttackVfx,
  spawnHealVfx,
  spawnFloatText,
  startVfxLoop,
  stopVfxLoop
} from './vfx.js';
import { $, escapeHtml, shuffle, showToast, showView } from './ui.js';

export const ATK_ANIM_CLASSES = [
  'attacking', 'super-attacking',
  'anim-dash', 'anim-blink', 'anim-slam', 'anim-slide', 'anim-aerial', 'anim-hover'
];
const SHAKE_CLASSES = ['shake', 'shake-heavy', 'shake-1', 'shake-2', 'shake-3', 'shake-4', 'shake-5', 'shake-6'];

const atkActiveUntil = { 1: 0, 2: 0 };
const atkIsDashing = { 1: false, 2: false };

/* ================= UNIFIED MATCH-ID & PAUSABLE TIMER MANAGER ================= */
function cancelTimerEntry(battle, entry) {
  if (!entry) return;
  if (entry.id !== null) {
    clearTimeout(entry.id);
    entry.id = null;
  }
  entry.cancelled = true;
  if (battle && battle.timers) {
    battle.timers.delete(entry);
  }
}

export function scheduleBattleTimer(fn, ms, opts = {}) {
  const battle = ctx.battle;
  if (!battle) return null;

  const {
    key = null,
    group = null,
    pauseable = true,
    allowAfterEnd = false
  } = opts;

  if (!allowAfterEnd && battle.ended) return null;

  // Replace any prior timer with the same key in this match
  if (key && battle.timers) {
    for (const existing of battle.timers) {
      if (existing.key === key) {
        cancelTimerEntry(battle, existing);
      }
    }
  }

  const matchId = battle.matchId;
  const delay = Math.max(0, Number(ms) || 0);
  const entry = {
    id: null,
    matchId,
    fn,
    key,
    group,
    pauseable,
    allowAfterEnd,
    remaining: delay,
    startedAt: performance.now(),
    cancelled: false
  };

  if (!battle.timers) battle.timers = new Set();
  battle.timers.add(entry);

  const arm = (waitMs) => {
    entry.startedAt = performance.now();
    entry.remaining = Math.max(0, waitMs);
    entry.id = setTimeout(() => {
      entry.id = null;
      if (battle.timers) battle.timers.delete(entry);
      if (entry.cancelled) return;
      if (!ctx.battle || ctx.battle.matchId !== matchId) return;
      if (!allowAfterEnd && ctx.battle.ended) return;
      fn();
    }, entry.remaining);
  };

  entry._arm = arm;

  if (battle.paused && pauseable) {
    // Stay frozen until togglePause(false) resumes
    entry.id = null;
  } else {
    arm(delay);
  }

  return entry;
}

export function clearCountdownTimers() {
  const battle = ctx.battle;
  if (!battle || !battle.timers) return;
  for (const entry of [...battle.timers]) {
    if (entry.group === 'countdown') {
      cancelTimerEntry(battle, entry);
    }
  }
}

function clearGameplayTimers() {
  const battle = ctx.battle;
  if (!battle || !battle.timers) return;
  for (const entry of [...battle.timers]) {
    if (!entry.allowAfterEnd) {
      cancelTimerEntry(battle, entry);
    }
  }
}

export function clearAllBattleTimers(targetBattle = ctx.battle) {
  if (!targetBattle) return;
  if (targetBattle.timers) {
    for (const entry of [...targetBattle.timers]) {
      cancelTimerEntry(targetBattle, entry);
    }
    targetBattle.timers.clear();
  }
  if (targetBattle.aiTimer) {
    clearTimeout(targetBattle.aiTimer);
    targetBattle.aiTimer = null;
  }
  if (targetBattle.rafId) {
    cancelAnimationFrame(targetBattle.rafId);
    targetBattle.rafId = null;
  }
}

export function resetAttackAnims() {
  const battle = ctx.battle;
  [1, 2].forEach(side => {
    if (battle && battle.timers) {
      for (const entry of [...battle.timers]) {
        if (entry.key === `atk-${side}`) cancelTimerEntry(battle, entry);
      }
    }
    atkActiveUntil[side] = 0;
    atkIsDashing[side] = false;
    const el = $('fighter-p' + side);
    if (el) {
      el.classList.remove(...ATK_ANIM_CLASSES);
      el.style.setProperty('--dash-x', '0px');
      el.style.setProperty('--dash-y', '0px');
    }
  });
}

export function cleanupBattleResources() {
  const prev = ctx.battle;
  BGM.stop();
  stopVfxLoop();
  if (prev) {
    prev.ended = true;
    prev.active = false;
    prev.paused = false;
    clearAllBattleTimers(prev);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }
  resetAttackAnims();

  const stage = $('arena-stage');
  if (stage) {
    stage.classList.remove('hit-stop', 'super-active', ...SHAKE_CLASSES);
  }
  [1, 2].forEach(side => {
    const fEl = $('fighter-p' + side);
    if (fEl) fEl.classList.remove('hurt', 'healing', 'invuln', 'ko', 'winner-dance', 'super-ready', 'awakened');
    const callout = $('combo-callout-p' + side);
    if (callout) callout.classList.remove('show');
  });
  const banner = $('cutin-banner');
  if (banner) banner.classList.remove('show');
  $('quiz-deck')?.classList.remove('super-frozen');
  $('quiz-freeze-pill')?.classList.add('hidden');
  const ov = $('countdown-overlay');
  if (ov) {
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }
  $('modal-pause')?.classList.add('hidden');
  $('modal-result')?.classList.add('hidden');
  $('ko-banner')?.classList.add('hidden');
}

/* ================= PLAYER & BATTLE LIFECYCLE ================= */
export function createPlayerState(side, name, hero, stats, maxHp, timeLimit, dmgMult, gender = 'm') {
  return {
    side,
    name,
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
    timeLeft: timeLimit,
    timeLimit,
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

export function startBattle(overrideAi = false) {
  unlockAudio();
  cleanupBattleResources();

  const { state } = ctx;
  const wb1 = getSelectedWb(state.selectedWbIds);
  const wb2 = state.policy.splitWb ? getSelectedWb(state.selectedWbIdsP2) : wb1;
  const isValidWb = (w) => w && w.count > 0 && (w.mathModes.length > 0 || (w.clockModes && w.clockModes.length > 0) || w.words.length >= 4);
  if (!wb1 || wb1.count === 0) {
    showToast(state.policy.splitWb ? '⚠️ 請先幫 1P（左側）勾選至少 1 個題庫再開戰！' : '⚠️ 請先勾選至少 1 個題庫再開戰！');
    showView('setup');
    return;
  }
  if (!isValidWb(wb1)) {
    showToast('⚠️ 所選題庫至少需要 4 個不同單字才能開戰！');
    return;
  }
  if (state.policy.splitWb && (!wb2 || wb2.count === 0)) {
    showToast('⚠️ 請先幫 2P（右側）勾選至少 1 個題庫再開戰！');
    showView('setup');
    return;
  }
  if (state.policy.splitWb && !isValidWb(wb2)) {
    showToast('⚠️ 2P（右側）所選題庫至少需要 4 個不同單字才能開戰！');
    return;
  }
  const wb = wb1;
  if (overrideAi) {
    state.policy.playMode = 'ai';
    saveState();
  }
  const p = state.policy;
  const artStyle = p.artStyle === 'style2' ? 'style2' : 'style1';
  const baseH1 = getHero(state.p1Hero, artStyle);
  const baseH2 = getHero(state.p2Hero, artStyle);
  const g1 = state.p1Gender || baseH1.defaultGender || 'm';
  const g2 = state.p2Gender || baseH2.defaultGender || 'f';
  const hpScale = (p.maxHp || 2000) / 2000;
  const aiTier = AI_TIERS[p.aiLevel] || AI_TIERS.normal;
  const stageTheme = p.playMode === 'ai' ? `ai-${p.aiLevel || 'normal'}` : 'pvp';
  const themeCfg = getStageTheme(stageTheme, artStyle);
  const rawName1 = (state.p1Name || '').trim();
  const rawName2 = (state.p2Name || '').trim();
  const s1 = getHeroStats(baseH1.id, rawName1);
  const s2 = getHeroStats(baseH2.id, p.playMode === 'ai' ? '' : rawName2);
  const mechaHero = getHero('zakk_mecha', artStyle);
  const h1 = s1.zakkBuff ? mechaHero : baseH1;
  const h2 = (p.playMode !== 'ai' && s2.zakkBuff) ? mechaHero : baseH2;
  const name1 = rawName1 || h1.short;
  const name2 = p.playMode === 'ai' ? `${aiTier.label}級 AI` : (rawName2 || h2.short);

  const matchId = allocateMatchId();
  ctx.battle = {
    matchId,
    wb,
    wbs: { 1: wb1, 2: wb2 },
    stageTheme,
    artStyle,
    active: false,
    paused: false,
    pausedAt: 0,
    superFreeze: false,
    superFreezeAt: 0,
    ended: false,
    turnSide: 1, // used in single-touch 'turn' mode
    lastTick: performance.now(),
    rafId: null,
    aiTimer: null,
    timers: new Set(),
    players: {
      1: createPlayerState(1, name1, h1, s1, Math.round(s1.hp * hpScale), p.timeLimit ? p.timeLimit + p.p1BonusTime : 0, p.p1DmgMult, g1),
      2: createPlayerState(2, name2, h2, s2, Math.round(s2.hp * hpScale), p.timeLimit ? p.timeLimit + p.p2BonusTime : 0, p.p2DmgMult, g2)
    }
  };

  showView('battle');
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  window.focus?.();
  $('modal-pause').classList.add('hidden');
  $('modal-result').classList.add('hidden');
  $('ko-banner').classList.add('hidden');
  $('combo-callout-p1').classList.remove('show');
  $('combo-callout-p2').classList.remove('show');

  // Apply stage background theme & panoramic vector scene
  const stageEl = $('arena-stage');
  stageEl.className = `arena-stage ${themeCfg.stageClass}`;
  $('arena-scene').innerHTML = getStageSceneSvg(stageTheme, artStyle);

  // Render gendered fighters WITH 3-stage battle-damage artwork layers (full / mid / low)
  resetAttackAnims();
  $('fighter-svg-p1').innerHTML = renderBattleHeroSvg(h1, g1);
  $('fighter-svg-p2').innerHTML = renderBattleHeroSvg(h2, g2);
  $('fighter-p1').className = 'fighter-wrap p1 hp-full' + (s1.zakkBuff ? ' zakk-giant zakk-aura' : '');
  $('fighter-p2').className = 'fighter-wrap p2 hp-full' + (stageTheme === 'ai-hard' ? ' boss-aura' : '') + (s2.zakkBuff ? ' zakk-giant zakk-aura' : '');

  const renderStagePlate = (elId, hero) => {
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
  };
  renderStagePlate('stage-plate-p1', h1);
  renderStagePlate('stage-plate-p2', h2);

  $('hud-p1-name').textContent = rawName1
    ? `${s1.zakkBuff ? '👑 ' : ''}${rawName1} · ${h1.short}`
    : h1.short;
  $('hud-p2-name').textContent = stageTheme === 'ai-hard'
    ? `👹 魔王 AI · ${h2.short}`
    : (p.playMode === 'ai'
        ? `${name2} · ${h2.short}`
        : (rawName2 ? `${s2.zakkBuff ? '👑 ' : ''}${rawName2} · ${h2.short}` : h2.short));
  $('qlabel-p1').textContent = `1P · ${s1.zakkBuff ? '👑 ' : ''}${rawName1 || h1.short}`;
  $('qlabel-p2').textContent = p.playMode === 'ai'
    ? `${stageTheme === 'ai-hard' ? '👹 魔王 AI' : `${aiTier.label}級 AI`} · ${h2.short}`
    : `2P · ${s2.zakkBuff ? '👑 ' : ''}${rawName2 || h2.short}`;

  const ult1 = Math.round(s1.ult * p.p1DmgMult);
  const ult2 = Math.round(s2.ult * p.p2DmgMult);
  $('btn-super-atk-p1').textContent = `⚡ ${h1.superName} ${ult1}傷 [Q]`;
  $('btn-super-heal-p1').textContent = `💚 法術補血 +${s1.mag} [W/E]`;
  $('btn-super-atk-p2').textContent = `⚡ ${h2.superName} ${ult2}傷 [P]`;
  $('btn-super-heal-p2').textContent = `💚 法術補血 +${s2.mag}（按 [ 鍵）`;

  const qLabels = { en2zh: '英→中', zh2en: '中→英', listen: '聽音→中', mix: '混合' };
  $('hud-mode-badge').textContent = `${themeCfg.badge} · ${qLabels[p.qType]}`;
  $('battle-footer-hint').textContent =
    p.playMode === 'turn'
      ? '回合輪流戰：輪到亮起的一方作答！集滿能量可二選一發動「⚡必殺技」或「💚法術補血」！'
      : (p.playMode === 'ai'
          ? '單人對戰 AI：A/S/D/F 或 1/2/3/4 答題 ｜ 滿能量按 Q/空白鍵 放必殺技，按 W/E 補血！'
          : '雙人對戰 ｜ 1P：A/S/D/F，滿能量 Q 必殺 / W·E 補血 ｜ 2P：J/K/L/;，滿能量 P 必殺 / [ 鍵補血');

  updateAllHud();
  nextQuestion(1);
  nextQuestion(2);
  updateTurnVisual();
  clearVfx();
  resizeVfxCanvas();
  startVfxLoop();
  runCountdown();
}

export function togglePause(forcePaused) {
  const battle = ctx.battle;
  if (!battle || battle.ended) {
    if (forcePaused === false) $('modal-pause')?.classList.add('hidden');
    return;
  }

  const nextPaused = typeof forcePaused === 'boolean' ? forcePaused : !battle.paused;
  if (nextPaused === battle.paused) return;

  const now = performance.now();

  if (nextPaused) {
    battle.paused = true;
    battle.pausedAt = now;
    BGM.stop();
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
      <div class="countdown-sub">${copy.readySub}</div>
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
        <div class="countdown-sub">${copy.goSub}</div>
      </div>
    `;
    SFX.go();
    spawnCenterVfx(true);
    const stage = $('arena-stage');
    if (stage) {
      stage.classList.remove(...SHAKE_CLASSES);
      void stage.offsetWidth;
      stage.classList.add('shake-3');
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
    const q1 = b.players[1]?.currentQ;
    if (q1 && !q1.isMath && !q1.isClock && (q1.dir === 'listen' || (q1.isPicture && q1.dir !== 'zh2en' && ctx.state.policy.autoTts))) {
      speakWord(q1.word.en);
    } else if (q1 && q1.isClock && q1.clockDir === 'time2clock' && (ctx.state.policy.autoTts || ctx.state.policy.qType === 'listen') && q1.speechZh) {
      speakZh(q1.speechZh);
    } else if (q1 && q1.isMath && ctx.state.policy.qType === 'listen' && q1.speechZh) {
      speakZh(q1.speechZh);
    }
    battleTick();
    scheduleAiMove();
  }, 1060, { group: 'countdown' });

  // 階段 4：GO!! 爆散淡出後收起覆蓋層
  scheduleBattleTimer(() => {
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }, 1680, { group: 'countdown' });
}

/* ================= SHUFFLE BAG & QUESTIONS ================= */
export function refillWordBag(pl, wb) {
  const wStar = Math.max(1, Number(ctx.state.policy.starWeight) || 1);
  const list = wb.words.map(w => ({
    w,
    // 每輪洗牌包每個單字只出現 1 次，不重複轟炸；王牌加權只讓王牌字略早登場
    score: Math.random() * (w.star && wStar > 1 ? 0.72 : 1.0)
  }));
  list.sort((a, b) => a.score - b.score);
  pl.wordBag = list.map(x => x.w);
}

export function drawWordFromBag(pl, wb, preferStar = false) {
  if (!pl.wordBag || pl.wordBag.length === 0) {
    refillWordBag(pl, wb);
  }
  const recentLimit = Math.min(8, Math.max(1, wb.words.length - 1));
  const recent = pl.recentEns || [];
  let pickedIdx = -1;

  if (preferStar) {
    pickedIdx = pl.wordBag.findIndex(w => w.star && !recent.includes(w.en));
    if (pickedIdx === -1) {
      // 目前洗牌包已無未出王牌字時，從整本秘典挑一個近期未出現的王牌字
      const starPool = wb.words.filter(w => w.star && !recent.includes(w.en));
      if (starPool.length) {
        const starWord = starPool[Math.floor(Math.random() * starPool.length)];
        pl.recentEns = [...recent, starWord.en].slice(-recentLimit);
        return starWord;
      }
    }
  }

  if (pickedIdx === -1) {
    pickedIdx = pl.wordBag.findIndex(w => !recent.includes(w.en));
  }
  if (pickedIdx === -1) {
    // 僅在字庫極小且剩餘字都在近期清單時觸發，先補滿洗牌包再挑非前一題的字
    refillWordBag(pl, wb);
    const lastEn = recent[recent.length - 1] || '';
    pickedIdx = pl.wordBag.findIndex(w => !recent.includes(w.en));
    if (pickedIdx === -1) pickedIdx = pl.wordBag.findIndex(w => w.en !== lastEn);
    if (pickedIdx === -1) pickedIdx = 0;
  }

  const word = pl.wordBag.splice(pickedIdx, 1)[0];
  pl.recentEns = [...recent, word.en].slice(-recentLimit);
  return word;
}

function rebuildMathReviewQuestion(w) {
  const ans = Number(w.ans ?? w.zh);
  const minOpt = Number.isFinite(w.minOpt) ? w.minOpt : 0;
  const maxOpt = Number.isFinite(w.maxOpt) ? w.maxOpt : Math.max(10, ans + 3);
  const pool = new Set([ans]);
  const deltas = [-2, -1, 1, 2, 3, -3];
  shuffle(deltas);
  for (const d of deltas) {
    if (pool.size >= 4) break;
    const c = ans + d;
    if (c >= minOpt && c <= maxOpt) pool.add(c);
  }
  let fb = minOpt;
  while (pool.size < 4) {
    if (!pool.has(fb)) pool.add(fb);
    fb++;
  }
  const nums = shuffle(Array.from(pool));
  return {
    isMath: true,
    prompt: w.prompt || `${w.en} = ?`,
    promptStyle: w.promptStyle || 'math',
    speechZh: w.speechZh || '',
    choices: nums.map(n => ({ en: String(n), zh: String(n) })),
    correctIdx: nums.indexOf(ans),
    word: w
  };
}

function resolveClockDir(pl) {
  const qt = ctx.state.policy.qType;
  if (qt === 'zh2en' || qt === 'listen') return 'time2clock';
  // Default ('en2zh') & 'mix': alternate cleanly starting with 數位時間顯示題目 (time2clock) -> 看時鐘選時間 (clock2time)
  const turn = pl ? (pl._clockTurn = (pl._clockTurn || 0) + 1) : 1;
  return turn % 2 === 1 ? 'time2clock' : 'clock2time';
}

export function nextQuestion(side) {
  const battle = ctx.battle;
  if (!battle || battle.ended) return;
  const pl = battle.players[side];
  const wb = (battle.wbs && battle.wbs[side]) || battle.wb;
  pl.qCount++;
  let isReview = false;
  let isGolden = false;

  // #6 錯題復仇：至少間隔 2 題後以高回饋「錯題復仇」回歸
  const readyReviewIdx = ctx.state.policy.wrongReview
    ? pl.reviewQueue.findIndex(item => pl.qCount >= item.readyAtQ)
    : -1;

  if (readyReviewIdx !== -1) {
    const item = pl.reviewQueue.splice(readyReviewIdx, 1)[0];
    isReview = true;
    if (item.word && item.word.isMath) {
      const mq = rebuildMathReviewQuestion(item.word);
      pl.currentQ = { ...mq, dir: 'math', isReview: true, isGolden: false };
      pl.timeLeft = pl.timeLimit;
      pl.qStartTime = performance.now();
      pl.activePointerId = null;
      renderQuestion(side);
      return;
    }
    if (item.word && item.word.isClock) {
      const cq = generateClockQuestion(item.word.clockDir || resolveClockDir(pl), item.word);
      pl.currentQ = { ...cq, dir: cq.clockDir, isReview: true, isGolden: false };
      pl.timeLeft = pl.timeLimit;
      pl.qStartTime = performance.now();
      pl.activePointerId = null;
      renderQuestion(side);
      return;
    }
    const word = item.word;
    buildAndRenderWordQuestion(pl, wb, side, word, true, false);
    return;
  }

  if (pl.qCount >= pl.nextGoldenAt) {
    isGolden = true;
    pl.nextGoldenAt = pl.qCount + 5 + Math.floor(Math.random() * 3);
  }

  // Proportionally mix dynamic math, dynamic clock, and vocabulary decks
  const mathW = wb.mathModes ? wb.mathModes.length : 0;
  const clockW = wb.clockModes ? wb.clockModes.length : 0;
  const canWord = wb.words && wb.words.length >= 4;
  const wordW = canWord ? Math.max(1, wb.regularCount || 1) : 0;
  const totalW = mathW + clockW + wordW;
  let roll = Math.random() * Math.max(1, totalW);

  if (mathW > 0 && roll < mathW) {
    const mode = wb.mathModes[Math.floor(Math.random() * wb.mathModes.length)];
    const mq = generateMathQuestion(mode);
    pl.currentQ = { ...mq, dir: 'math', isReview: false, isGolden };
    pl.timeLeft = pl.timeLimit;
    pl.qStartTime = performance.now();
    pl.activePointerId = null;
    renderQuestion(side);
    return;
  }
  roll -= mathW;

  if (clockW > 0 && (roll < clockW || !canWord)) {
    const cq = generateClockQuestion(resolveClockDir(pl));
    pl.currentQ = { ...cq, dir: cq.clockDir, isReview: false, isGolden };
    pl.timeLeft = pl.timeLimit;
    pl.qStartTime = performance.now();
    pl.activePointerId = null;
    renderQuestion(side);
    return;
  }

  const word = drawWordFromBag(pl, wb, isGolden);
  buildAndRenderWordQuestion(pl, wb, side, word, false, isGolden);
}

function buildAndRenderWordQuestion(pl, wb, side, word, isReview, isGolden) {
  let dir = ctx.state.policy.qType;
  if (dir === 'mix') {
    const dirs = ['en2zh', 'zh2en', 'listen'];
    dir = dirs[Math.floor(Math.random() * dirs.length)];
  }

  // If this word has a picture icon, prefer picture distractors so all 4 buttons show big clean icons!
  let distractorPool = wb.words.filter(w => w.en !== word.en);
  if (word.icon) {
    const iconPool = distractorPool.filter(w => !!w.icon);
    if (iconPool.length >= 3) distractorPool = iconPool;
  }
  shuffle(distractorPool);
  const choices = [word, ...distractorPool.slice(0, 3)];
  shuffle(choices);
  const isPicture = !!word.icon && choices.every(c => !!c.icon);

  pl.currentQ = {
    word,
    dir,
    isPicture,
    isMath: false,
    isClock: false,
    isReview,
    isGolden,
    choices,
    correctIdx: choices.findIndex(c => c.en === word.en)
  };
  pl.timeLeft = pl.timeLimit;
  pl.qStartTime = performance.now();
  pl.activePointerId = null;
  renderQuestion(side);
}

export function renderQuestion(side) {
  const battle = ctx.battle;
  if (!battle) return;
  const pl = battle.players[side];
  const q = pl.currentQ;
  const pEl = $('prompt-p' + side);
  const spEl = $('speak-p' + side);
  const sideBox = $('quiz-side-p' + side);
  const memEl = $('memory-card-p' + side);
  if (memEl) memEl.classList.add('hidden');

  sideBox.classList.toggle('golden-mode', !!q.isGolden);
  sideBox.classList.toggle('revenge-mode', !!q.isReview);
  $('review-p' + side).classList.toggle('hidden', !q.isReview);
  $('golden-p' + side).classList.toggle('hidden', !q.isGolden);

  pEl.className = 'prompt-word';
  if (q.isClock) {
    if (q.clockDir === 'clock2time') {
      pEl.innerHTML = renderClockSvg(q.word.hour, q.word.minute);
      pEl.classList.add('prompt-clock');
      spEl.classList.remove('hidden');
    } else {
      pEl.innerHTML = `<span class="clock-digital-badge">${escapeHtml(q.word.timeStr)}</span>`;
      pEl.classList.add('prompt-clock-time');
      spEl.classList.remove('hidden');
      if (battle.active && !battle.paused && (ctx.state.policy.autoTts || ctx.state.policy.qType === 'listen') && q.speechZh && (side === 1 || ctx.state.policy.playMode !== 'ai')) {
        speakZh(q.speechZh);
      }
    }
  } else if (q.isMath) {
    pEl.textContent = q.prompt;
    pEl.classList.add(q.promptStyle === 'count' ? 'prompt-count' : 'prompt-math');
    spEl.classList.toggle('hidden', !q.speechZh);
    if (battle.active && !battle.paused && ctx.state.policy.qType === 'listen' && q.speechZh && (side === 1 || ctx.state.policy.playMode !== 'ai')) {
      speakZh(q.speechZh);
    }
  } else if (q.isPicture && q.dir === 'zh2en') {
    pEl.textContent = q.word.icon;
    pEl.classList.add('prompt-emoji');
    spEl.classList.add('hidden');
  } else if (q.isPicture) {
    pEl.textContent = q.dir === 'listen' ? '🎧 聽發音選圖片' : q.word.en;
    spEl.classList.remove('hidden');
    if (battle.active && !battle.paused && (q.dir === 'listen' || ctx.state.policy.autoTts) && (side === 1 || ctx.state.policy.playMode !== 'ai')) {
      speakWord(q.word.en);
    }
  } else if (q.dir === 'en2zh') {
    pEl.textContent = q.word.en;
    spEl.classList.remove('hidden');
  } else if (q.dir === 'zh2en') {
    pEl.textContent = q.word.zh;
    spEl.classList.add('hidden');
  } else {
    pEl.textContent = '🎧 聽發音選答案';
    spEl.classList.remove('hidden');
    if (battle.active && !battle.paused && (side === 1 || ctx.state.policy.playMode !== 'ai')) {
      speakWord(q.word.en);
    }
  }

  const keys = side === 1 ? ['A', 'S', 'D', 'F'] : ['J', 'K', 'L', ';'];
  const grid = $('options-p' + side);
  grid.innerHTML = '';

  const showEmojiOpt = !q.isMath && !q.isClock && q.isPicture && q.dir !== 'zh2en';

  q.choices.forEach((choice, idx) => {
    const btn = document.createElement('button');
    let extraCls = '';
    if (q.isClock) extraCls = q.clockDir === 'time2clock' ? ' opt-clock' : ' opt-clock-text';
    else if (q.isMath) extraCls = ' opt-math';
    else if (showEmojiOpt) extraCls = ' opt-emoji';
    btn.className = 'opt-btn' + extraCls;
    btn.dataset.idx = String(idx);

    if (q.isClock && q.clockDir === 'time2clock') {
      btn.innerHTML = `<span class="opt-key">${keys[idx]}</span>${renderClockSvg(choice.hour, choice.minute)}`;
      btn.setAttribute('aria-label', choice.zh);
    } else if (q.isClock) {
      btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-clock-time">${escapeHtml(choice.timeStr)}</span>`;
      btn.setAttribute('aria-label', choice.zh);
    } else if (q.isMath) {
      btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-math-num">${escapeHtml(choice.zh)}</span>`;
    } else if (showEmojiOpt) {
      btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-emoji-icon">${escapeHtml(choice.icon)}</span>`;
      btn.setAttribute('aria-label', choice.en);
    } else {
      const label = q.dir === 'zh2en' ? choice.en : choice.zh;
      btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span>${escapeHtml(label)}</span>`;
    }

    // TRUE MULTI-TOUCH POINTERDOWN (zero 300ms delay, tracks independent fingers per side)
    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      unlockAudio();
      if (ctx.state.policy.playMode === 'ai' && side === 2) return;
      pl.activePointerId = e.pointerId;
      handleAnswer(side, idx, btn);
    });
    const clearPointer = (e) => {
      if (pl.activePointerId === e.pointerId) {
        pl.activePointerId = null;
      }
    };
    btn.addEventListener('pointerup', clearPointer);
    btn.addEventListener('pointercancel', clearPointer);
    grid.appendChild(btn);
  });
}

/* ================= COMBO, ANSWER & COMBAT RESOLUTION ================= */
export function getComboMeta(combo) {
  const c = Math.max(1, Number(combo) || 1);
  const isCyber = ctx.state?.policy?.artStyle === 'style2';
  if (isCyber) {
    if (c >= 10) return { tier: 6, stars: '✦★★★★★✦', title: '零號超載・ガガァン!!', shortTitle: '零號超載', shakeCls: 'shake-6', marks: '!!!' };
    if (c >= 6)  return { tier: 5, stars: '★★★★★', title: '賽博破界！！！！', shortTitle: '賽博破界', shakeCls: 'shake-5', marks: '!!!' };
    if (c >= 4)  return { tier: 4, stars: '★★★★', title: '墨影狂襲！！！', shortTitle: '墨影狂襲', shakeCls: 'shake-4', marks: '!!' };
    if (c === 3) return { tier: 3, stars: '★★★', title: '電光突刺！！', shortTitle: '電光突刺', shakeCls: 'shake-3', marks: '!!' };
    if (c === 2) return { tier: 2, stars: '★★', title: '霓虹二連！', shortTitle: '霓虹二連', shakeCls: 'shake-2', marks: '!' };
    return { tier: 1, stars: '★', title: '街頭初擊！', shortTitle: '街頭初擊', shakeCls: 'shake-1', marks: '!' };
  }
  if (c >= 10) {
    return { tier: 6, stars: '✦★★★★★✦', title: '言靈覺醒！！！！！', shortTitle: '言靈覺醒', shakeCls: 'shake-6', marks: '!!!' };
  }
  if (c >= 6) {
    return { tier: 5, stars: '★★★★★', title: '破界神斬！！！！', shortTitle: '破界神斬', shakeCls: 'shake-5', marks: '!!!' };
  }
  if (c >= 4) {
    return { tier: 4, stars: '★★★★', title: '狂嵐連斬！！！', shortTitle: '狂嵐連斬', shakeCls: 'shake-4', marks: '!!' };
  }
  if (c === 3) {
    return { tier: 3, stars: '★★★', title: '神速連斬！！', shortTitle: '神速連斬', shakeCls: 'shake-3', marks: '!!' };
  }
  if (c === 2) {
    return { tier: 2, stars: '★★', title: '疾風連斬！', shortTitle: '疾風連斬', shakeCls: 'shake-2', marks: '!' };
  }
  return { tier: 1, stars: '★', title: '連斬！', shortTitle: '初擊連斬', shakeCls: 'shake-1', marks: '!' };
}

function showComboCallout(side, combo) {
  const el = $('combo-callout-p' + side);
  if (!el) return;
  const meta = getComboMeta(combo);
  el.innerHTML = `
    <div class="combo-callout-stars">${meta.stars}</div>
    <div class="combo-callout-title">${meta.title}</div>
    <div class="combo-callout-count">${combo} COMBO${meta.marks}</div>
  `;
  el.className = `combo-callout p${side} tier-${meta.tier}`;
  void el.offsetWidth;
  el.classList.add('show');
  scheduleBattleTimer(() => {
    el.classList.remove('show');
  }, combo >= 6 ? 1350 : 1050, { key: `combo-${side}` });
}

export function getSuperReq(pl) {
  const baseReq = Math.max(2, Number(ctx.state.policy.superReq) || 3);
  return (pl && pl.awakened) ? Math.max(2, baseReq - 1) : baseReq;
}

function triggerHitStop(flashColor = '#ffffff', x = null, y = null) {
  const stage = $('arena-stage');
  if (stage) {
    stage.classList.add('hit-stop');
    scheduleBattleTimer(() => stage.classList.remove('hit-stop'), 55, { key: 'hit-stop' });
  }
  vfxEffects.push({
    type: 'screenFlash',
    x, y,
    color: flashColor,
    maxAlpha: 0.38,
    life: 1.0,
    decay: 0.16
  });
}

export function handleAnswer(side, choiceIdx, btnEl = null) {
  const battle = ctx.battle;
  if (!battle || !battle.active || battle.paused || battle.superFreeze || battle.ended) return;
  if (ctx.state.policy.playMode === 'turn' && battle.turnSide !== side) return;

  const now = performance.now();
  const pl = battle.players[side];
  const opp = battle.players[side === 1 ? 2 : 1];
  if (!pl || !pl.currentQ) return;
  if (choiceIdx < 0 || choiceIdx >= pl.currentQ.choices.length) return;
  if (now < pl.lockUntil) return; // Anti-double-tap protection (340ms)
  pl.lockUntil = now + 340;

  const q = pl.currentQ;
  const isCorrect = choiceIdx === q.correctIdx;
  const isAiSide = ctx.state.policy.playMode === 'ai' && side === 2;

  if (!btnEl) {
    const grid = $('options-p' + side);
    const btns = grid ? grid.querySelectorAll('.opt-btn') : [];
    btnEl = btns[choiceIdx];
  }

  if (isCorrect) {
    if (btnEl) btnEl.classList.add('correct');
    pl.correct++;
    pl.combo++;
    pl.maxCombo = Math.max(pl.maxCombo, pl.combo);

    const elapsedMs = Math.max(0, now - (pl.qStartTime || now));
    if (!isAiSide && elapsedMs > 0) {
      pl.fastestMs = Math.min(pl.fastestMs, elapsedMs);
    }

    // #1 閃電暴擊（雙邊同規則：1.8 秒內 1.25x）＋ 幸運暴擊（15% 機率 1.5x）＋ 黃金加倍題（1.8x 傷＋+2 能量）
    const speedCrit = elapsedMs <= 1800;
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
      critTag = q.isGolden ? '🌟⚡ 黃金閃電暴擊' : (luckyCrit ? '⚡💥 閃電神暴擊' : '⚡ 閃電暴擊');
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

    // #1 黃金題 / #6 錯題復仇 均直接給予 +2 能量！
    const energyGain = (q.isGolden || q.isReview) ? 2 : 1;
    pl.energy = Math.min(getSuperReq(pl), pl.energy + energyGain);
    if (isAiSide && pl.energy >= getSuperReq(pl)) {
      maybeScheduleAiSuper(false);
    }

    // #6 宿敵復仇雪恥成功：+2 能量 ＋ +80 回血（10% 暴擊 +120）＋ 討伐成功移出本局未破清單！
    if (q.isReview) {
      pl.revengeHits++;
      const revHealCrit = Math.random() < 0.10;
      const revHealAmt = revHealCrit ? 120 : 80;
      const beforeHp = pl.hp;
      pl.hp = Math.min(pl.maxHp, pl.hp + revHealAmt);
      const healed = pl.hp - beforeHp;
      if (revHealCrit) pl.healCrits = (pl.healCrits || 0) + 1;
      const prevWrong = pl.wrongList.find(w => w.en === q.word.en);
      if (prevWrong) prevWrong.fixed = true;
      else pl.wrongList.push({ en: q.word.en, zh: q.word.zh, fixed: true });
      if (revHealCrit) SFX.healCrit();
      else SFX.revenge();
      spawnFloatText(
        side,
        healed > 0
          ? (revHealCrit ? `✨⚔️ 錯題復仇暴擊！+2能量 +${healed}血!!` : `⚔️ 錯題復仇！+2能量 +${healed}血`)
          : '⚔️ 錯題復仇！+2能量！',
        revHealCrit ? '#fde047' : '#4ade80',
        -28
      );
    }

    if (q.isGolden) {
      SFX.goldenHit();
      spawnFloatText(side, '🌟 黃金加倍題！+2 能量！', '#fde047', -28);
    } else if (speedCrit || luckyCrit) {
      SFX.crit();
    }

    const baseDmg = pl.combo >= 3 ? 220 : (pl.combo === 2 ? 150 : 100);
    const dmg = Math.round(baseDmg * (pl.stats.atk / 100) * pl.dmgMult * bonusMult);

    SFX.correct(pl.combo);
    if (ctx.state.policy.autoTts && !q.isMath && !q.isClock && q.dir !== 'listen' && (side === 1 || ctx.state.policy.playMode !== 'ai')) {
      speakWord(q.word.en);
    } else if (ctx.state.policy.autoTts && q.isClock && q.clockDir === 'clock2time' && q.word?.zhFull && (side === 1 || ctx.state.policy.playMode !== 'ai')) {
      speakZh(q.word.zhFull);
    }

    const isCritHit = !!(speedCrit || luckyCrit || q.isGolden);
    showComboCallout(side, pl.combo);
    const impactDelay = triggerAttackAnimation(side, dmg, false, pl.combo, isCritHit);
    const curCombo = pl.combo;
    const runImpact = () => {
      if (!ctx.battle || ctx.battle.ended) return;
      // #1 暴擊／黃金題 55ms 頓幀 Hit-Stop 與白閃（與飛衝命中點精準對拍）
      if (isCritHit) {
        const oppPt = getFighterAnchor(opp.side);
        triggerHitStop(q.isGolden ? '#fde047' : '#ffffff', oppPt.x, oppPt.y - 8);
      }
      applyDamage(opp, dmg, false, curCombo, critTag);
      updateAllHud();
    };
    if (impactDelay > 0) {
      scheduleBattleTimer(runImpact, impactDelay);
    } else {
      runImpact();
    }
  } else {
    if (btnEl) btnEl.classList.add('wrong');
    const grid = $('options-p' + side);
    const correctBtn = grid ? grid.querySelectorAll('.opt-btn')[q.correctIdx] : null;
    if (correctBtn) correctBtn.classList.add('correct');

    onWrongOrTimeout(pl, opp, q.word);
  }

  updateAllHud();

  if (!battle.ended) {
    if (ctx.state.policy.playMode === 'turn') {
      battle.turnSide = side === 1 ? 2 : 1;
      updateTurnVisual();
    }
    // #6 答錯停留 1000ms 正解記憶卡（AI 側維持快速節奏 420ms）
    const delayMs = isCorrect ? 220 : (isAiSide ? 420 : 1000);
    scheduleBattleTimer(() => {
      nextQuestion(side);
    }, delayMs, { key: `nextq-${side}` });
  }
}

function onWrongOrTimeout(pl, opp, word) {
  const { state } = ctx;
  pl.wrong++;
  pl.combo = 0;
  const battle = ctx.battle;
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
  } else {
    pl.wrongList.push({ en: word.en, zh: word.zh, fixed: false, isMath: !!word.isMath, isClock: !!word.isClock });
  }
  // #6 錯題復仇隊列：強制間隔 ≥2 題再以「錯題復仇（+2能量/+80血）」回歸！
  if (state.policy.wrongReview && !pl.reviewQueue.some(item => item.word.en === word.en)) {
    pl.reviewQueue.push({ word, readyAtQ: pl.qCount + 2 });
  }
  // Track class weak words (English vocabulary only so math/clock items don't clutter English CSV)
  if (!word.isMath && !word.isClock) {
    if (!state.weakWords[word.en]) state.weakWords[word.en] = { zh: word.zh, count: 0 };
    state.weakWords[word.en].count++;
    saveState();
  }

  // #6 1000ms 正解記憶卡（人機模式下只顯示於玩家 1P 側）
  const isAiSide = state.policy.playMode === 'ai' && pl.side === 2;
  if (!isAiSide) {
    pl.lockUntil = performance.now() + 980;
    const memEl = $('memory-card-p' + pl.side);
    if (memEl) {
      const noun = word.isClock ? '時間' : (word.isMath ? '答案' : '單字');
      const memTag = state.policy.wrongReview
        ? `📖 記住${noun}！2 題後再考（+2 能量 +80 血）`
        : '📖 正確答案';
      memEl.innerHTML = word.isClock
        ? `<div class="memory-card-tag">${memTag}</div>
           <div class="memory-card-pair memory-clock-pair">${renderClockSvg(word.hour, word.minute)}<span>＝</span><strong>${escapeHtml(word.timeStr)}</strong></div>`
        : `<div class="memory-card-tag">${memTag}</div>
           <div class="memory-card-pair"><strong>${escapeHtml(word.en)}</strong> ＝ <span>${escapeHtml(word.zh)}</span></div>`;
      memEl.classList.remove('hidden');
    }
  } else {
    pl.lockUntil = performance.now() + 340;
  }

  SFX.wrong();

  if (state.policy.wrongRule === 'heal_opp') {
    opp.hp = Math.min(opp.maxHp, opp.hp + 100);
    spawnFloatText(opp.side, '+100 回血', '#4ade80');
  } else if (state.policy.wrongRule === 'hurt_self') {
    applyDamage(pl, 80, false, 1);
  } else {
    spawnFloatText(pl.side, '連擊中斷', '#fbbf24');
  }
}

function beginSuperFreeze(battle, durationMs, labelText) {
  if (!battle || battle.ended) return;
  battle.superFreeze = true;
  battle.superFreezeAt = performance.now();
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
  if (pill) {
    pill.textContent = labelText || '⚡ 必殺演出中 · 計時暫停';
    pill.classList.remove('hidden');
  }
  scheduleBattleTimer(() => {
    endSuperFreeze();
  }, durationMs, { key: 'super-freeze' });
}

function endSuperFreeze() {
  const battle = ctx.battle;
  if (!battle) return;
  const wasFrozen = battle.superFreeze;
  const frozenMs = (wasFrozen && battle.superFreezeAt)
    ? Math.max(0, performance.now() - battle.superFreezeAt)
    : 0;
  battle.superFreeze = false;
  battle.superFreezeAt = 0;
  $('quiz-deck')?.classList.remove('super-frozen');
  $('quiz-freeze-pill')?.classList.add('hidden');
  $('cutin-banner')?.classList.remove('show');
  if (!battle.ended && frozenMs > 0) {
    battle.lastTick = performance.now();
    [1, 2].forEach(s => {
      const p = battle.players[s];
      if (!p) return;
      if (p.qStartTime) p.qStartTime += frozenMs;
      if (p.lockUntil && p.lockUntil > 0) p.lockUntil += frozenMs;
      if (p.invulnUntil && p.invulnUntil > 0) p.invulnUntil += frozenMs;
    });
  }
  if (!battle.ended && !battle.paused && battle.active && ctx.state.policy.playMode === 'ai') {
    scheduleAiMove();
    const ai = battle.players[2];
    if (ai && ai.energy >= getSuperReq(ai)) {
      maybeScheduleAiSuper(false);
    }
  }
}

export function triggerSuperMove(side, mode = 'attack') {
  const battle = ctx.battle;
  if (!battle || !battle.active || battle.paused || battle.superFreeze || battle.ended) return;
  const pl = battle.players[side];
  const opp = battle.players[side === 1 ? 2 : 1];
  const req = getSuperReq(pl);
  if (pl.energy < req) return;

  pl.energy = 0;
  const copy = STYLE_COPY[battle.artStyle === 'style2' ? 'style2' : 'style1'] || STYLE_COPY.style1;
  const banner = $('cutin-banner');
  const portraitEl = $('cutin-portrait');
  const enEl = $('cutin-en');
  const sfxEl = $('cutin-sfx');
  if (portraitEl) {
    portraitEl.innerHTML = renderSuperCutinSvg(pl.hero, pl.gender || 'm', mode);
  }

  if (mode === 'heal') {
    const isHealCrit = Math.random() < 0.10;
    const healAmt = isHealCrit ? Math.round(pl.stats.mag * 1.5) : pl.stats.mag;
    const before = pl.hp;
    pl.hp = Math.min(pl.maxHp, pl.hp + healAmt);
    const actualHeal = pl.hp - before;
    if (isHealCrit) pl.healCrits = (pl.healCrits || 0) + 1;

    const freezeMs = isHealCrit ? 1420 : 1280;
    beginSuperFreeze(battle, freezeMs, copy.freezeHeal(isHealCrit));

    if (isHealCrit) {
      SFX.healCrit();
    } else {
      SFX.healSuper();
    }

    // Phase 1 (0~720ms): Full top-half-screen anime Cut-In close-up!
    if (banner) {
      banner.className = `cutin-banner heal${side === 2 ? ' from-p2' : ''}`;
      if (enEl) enEl.textContent = isHealCrit ? 'MIRACLE SANCTUARY' : 'HOLY HEAL';
      $('cutin-title').textContent = isHealCrit ? '✨💚 奇蹟聖光暴擊！！' : '💚 聖光補血！';
      $('cutin-sub').textContent = isHealCrit
        ? `回血暴擊 1.5 倍！狂補 +${actualHeal > 0 ? actualHeal : healAmt} HP！！`
        : `法術治癒 · 回復 +${actualHeal > 0 ? actualHeal : healAmt} HP`;
      if (sfxEl) {
        sfxEl.textContent = copy.cutinSfxHeal || '';
        sfxEl.classList.toggle('hidden', !copy.cutinSfxHeal);
      }
      requestAnimationFrame(() => {
        if (ctx.battle && ctx.battle.matchId === battle.matchId) banner.classList.add('show');
      });
      scheduleBattleTimer(() => banner.classList.remove('show'), 720, { key: 'cutin' });
    }

    // Phase 2 (740ms~): Cut-In clears -> unobstructed Sanctuary Heal VFX & rising +HP showcase!
    scheduleBattleTimer(() => {
      if (isHealCrit) {
        const pt = getFighterAnchor(side);
        triggerHitStop('#fde047', pt.x, pt.y - 8);
      }
      const fEl = $('fighter-p' + side);
      if (fEl) {
        fEl.classList.remove('healing');
        void fEl.offsetWidth;
        fEl.classList.add('healing');
        scheduleBattleTimer(() => fEl.classList.remove('healing'), 850, { key: `heal-${side}` });
      }
      spawnHealVfx(side, isHealCrit);
      spawnFloatText(
        side,
        isHealCrit
          ? (actualHeal > 0 ? `✨💚 暴擊回血 +${actualHeal} HP!!` : '✨💚 奇蹟滿血聖光!!')
          : (actualHeal > 0 ? `💚 +${actualHeal} HP!` : '💚 滿血聖光!'),
        isHealCrit ? '#fde047' : '#4ade80'
      );
      updateAllHud();
    }, 740, { key: `heal-vfx-${side}` });

    updateAllHud();
    return;
  }

  const dmg = Math.round(pl.stats.ult * pl.dmgMult);
  const freezeMs = 1420;
  beginSuperFreeze(battle, freezeMs, copy.freezeAtk(pl.hero.superName));
  SFX.superCast(pl.hero.id);

  // Phase 1 (0~720ms): Full top-half-screen anime Cut-In close-up!
  if (banner) {
    banner.className = `cutin-banner p${side}`;
    if (enEl) enEl.textContent = pl.hero.superEn || 'ULTIMATE STRIKE';
    $('cutin-title').textContent = `⚡ ${pl.hero.superName}！`;
    $('cutin-sub').textContent = `${pl.hero.superSub || '無視防禦破盾'} · ${dmg} 傷害`;
    if (sfxEl) {
      sfxEl.textContent = copy.cutinSfxAtk || '';
      sfxEl.classList.toggle('hidden', !copy.cutinSfxAtk);
    }
    requestAnimationFrame(() => {
      if (ctx.battle && ctx.battle.matchId === battle.matchId) banner.classList.add('show');
    });
    scheduleBattleTimer(() => banner.classList.remove('show'), 720, { key: 'cutin' });
  }

  // Phase 2 (760ms~1420ms): Cut-In clears -> unobstructed full-stage Ultimate beam/slash & impact!
  const superCombo = Math.max(1, pl.combo);
  scheduleBattleTimer(() => {
    triggerAttackAnimation(side, dmg, true, superCombo);
  }, 760, { key: `super-anim-${side}` });
  scheduleBattleTimer(() => {
    applyDamage(opp, dmg, true, superCombo);
    updateAllHud();
  }, 1040, { key: `super-hit-${side}` });
  updateAllHud();
}

export function applyDamage(target, dmg, isSuper, combo = 1, critTag = '') {
  const battle = ctx.battle;
  if (!battle || battle.ended) return;
  const now = performance.now();
  // #2 真・爆盾 1.2 秒無敵反攻視窗保護
  if (target.invulnUntil && now < target.invulnUntil) {
    SFX.shield();
    spawnFloatText(target.side, '✨ 無敵反攻中！', '#fde047');
    return;
  }

  const c = Math.max(1, combo || 1);
  const defPct = (!isSuper && target.stats && target.stats.def > 0) ? target.stats.def : 0;
  const actual = defPct >= 100
    ? 1
    : (defPct > 0 ? Math.max(10, Math.round(dmg * (1 - defPct / 100))) : dmg);

  let justClutched = false;
  if (target.hp - actual <= 0 && target.shield && !isSuper) {
    // #2 真・1 HP 爆盾反殺：鎖血 1 HP ＋ 瞬間補滿必殺能量 ＋ 1.2 秒無敵反攻 ＋ 進入不屈覺醒！
    target.shield = false;
    target.hp = 1;
    target.shieldClutched = true;
    target.hadLowHp = true;
    target.awakened = true;
    target.energy = getSuperReq(target);
    target.invulnUntil = now + 1200;
    justClutched = true;

    SFX.shieldClutch();
    const tPt = getFighterAnchor(target.side);
    triggerHitStop('#fde047', tPt.x, tPt.y - 10);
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
      scheduleBattleTimer(() => fInv.classList.remove('invuln'), 1220, { key: `invuln-${target.side}` });
    }

    spawnFloatText(target.side, '🛡️ 護盾保命 1 HP！滿能量反擊！', '#fde047', -16);
    if (ctx.state.policy.playMode === 'ai' && target.side === 2) {
      maybeScheduleAiSuper(true);
    }
  } else {
    if (isSuper && target.shield) {
      target.shield = false;
      spawnFloatText(target.side, '💥 破盾！', '#fb923c', -32);
    }
    target.hp = Math.max(0, target.hp - actual);
    SFX.hit(isSuper ? 10 : c);
    const dmgText = isSuper
      ? `⚡ -${actual}!!!`
      : (critTag
        ? `${critTag} -${actual}!!`
        : (defPct >= 100 ? `👑 -${actual}（神盾減傷）`
          : (c >= 10 ? `🌟 -${actual}!!!`
            : (c >= 6 ? `🔥 -${actual}!!`
              : (c >= 3 ? `⚔️ -${actual}!`
                : (defPct >= 10 ? `-${actual} 減傷` : `-${actual}`))))));
    const dmgColor = (isSuper || critTag || c >= 10 || defPct >= 100) ? '#fde047' : (c >= 6 ? '#fb923c' : '#f87171');
    spawnFloatText(target.side, dmgText, dmgColor);
  }

  // #2 血量跌破 30% 自動進入「殘血覺醒」（傷害+25%、2題滿能量、身上燃火！）
  if (target.hp > 0 && (target.hp / target.maxHp) <= 0.30 && !target.awakened) {
    target.awakened = true;
    target.hadLowHp = true;
    if (!justClutched) {
      SFX.awakening();
      const aPt = getFighterAnchor(target.side);
      vfxEffects.push({
        type: 'shockring',
        x: aPt.x, y: aPt.y - 4,
        maxR: 98, lineW: 8,
        color: '#f97316', life: 1.0, decay: 0.045
      });
      spawnFloatText(target.side, '🔥 殘血覺醒！傷害+25%・2題滿能量！', '#fb923c', -36);
      if (ctx.state.policy.playMode === 'ai' && target.side === 2 && target.energy >= getSuperReq(target)) {
        maybeScheduleAiSuper(false);
      }
    }
  }

  // Recoil, Combo-Scaled Manga Hurt VFX & Progressive Stage Shake
  spawnHurtVfx(target.side, isSuper || !!critTag, c);

  const fEl = $('fighter-p' + target.side);
  if (fEl) {
    fEl.classList.remove('hurt');
    void fEl.offsetWidth;
    fEl.classList.add('hurt');
    scheduleBattleTimer(() => fEl.classList.remove('hurt'), 450, { key: `hurt-${target.side}` });
  }

  const stage = $('arena-stage');
  if (stage) {
    const shakeCls = (isSuper || justClutched) ? 'shake-heavy' : getComboMeta(critTag ? Math.max(c, 5) : c).shakeCls;
    stage.classList.remove(...SHAKE_CLASSES);
    void stage.offsetWidth;
    stage.classList.add(shakeCls);
  }

  if (target.hp <= 0) {
    finishBattle(target.side === 1 ? 2 : 1);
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

export function triggerAttackAnimation(attackerSide, dmg, isSuper, combo = 1, isCrit = false) {
  const battle = ctx.battle;
  if (!battle) return 0;
  const c = Math.max(1, combo || 1);
  const oppSide = attackerSide === 1 ? 2 : 1;
  const dir = attackerSide === 1 ? 1 : -1;
  const el = $('fighter-p' + attackerSide);
  const oppEl = $('fighter-p' + oppSide);
  const stage = $('arena-stage');
  const hero = battle.players[attackerSide].hero;

  // 動態計算安全最大衝刺距離（煞在對手臉前 0.75 個身位，絕不遮住受擊表情）
  const stageW = (stage && stage.clientWidth) ? stage.clientWidth : 900;
  const selfW = (el && el.offsetWidth) ? el.offsetWidth : 150;
  const oppW = (oppEl && oppEl.offsetWidth) ? oppEl.offsetWidth : 150;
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

  // 清除該側舊動作 class，徹底杜絕高速連打抽搐
  if (el) {
    el.classList.remove(...ATK_ANIM_CLASSES);
    el.style.setProperty('--dash-x', `${Math.round(dist * dir)}px`);
    el.style.setProperty('--dash-y', `${Math.round(spec.y)}px`);
    el.style.setProperty('--dash-dir', String(dir));
    el.style.setProperty('--dash-scale', String(spec.scale));
    el.style.setProperty('--dash-dur', `${spec.dur}ms`);
    void el.offsetWidth;

    const baseCls = isSuper ? 'super-attacking' : 'attacking';
    el.classList.add(baseCls, spec.anim);
  }

  atkIsDashing[attackerSide] = spec.dash && dist > stageW * 0.18;
  atkActiveUntil[attackerSide] = now + spec.dur;
  scheduleBattleTimer(() => {
    if (el) el.classList.remove(...ATK_ANIM_CLASSES);
    atkIsDashing[attackerSide] = false;
    atkActiveUntil[attackerSide] = 0;
  }, spec.dur + 20, { key: `atk-${attackerSide}` });

  // 飛衝殘影 Canvas dashTrail（零 DOM 複製，60fps 流暢）
  if (dist >= 36) {
    const start = getFighterAnchor(attackerSide);
    const canvas = $('vfx-canvas');
    const ratio = canvas && stageW ? (canvas.width / stageW) : 1;
    const trailDx = dist * ratio * dir;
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

  // 空中交鋒中央炸裂特效！
  if (isClash) {
    const canvas = $('vfx-canvas');
    if (canvas && canvas.width) {
      const cx = canvas.width * 0.5;
      const cy = canvas.height * 0.58;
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

  if (stage && (isSuper || c >= 6)) {
    stage.classList.add('super-active');
    scheduleBattleTimer(() => stage.classList.remove('super-active'), isSuper ? 680 : (c >= 10 ? 520 : 340), { key: 'super-active' });
  }

  spawnAttackVfx(attackerSide, hero.color, hero.accent, isSuper, hero.vfx, c);
  return spec.impactMs || 0;
}

/* ================= HUD & GAME LOOP ================= */
export function updateAllHud() {
  const battle = ctx.battle;
  if (!battle) return;
  const { state } = ctx;
  [1, 2].forEach(side => {
    const pl = battle.players[side];
    const pct = Math.max(0, (pl.hp / pl.maxHp) * 100);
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

    const fillEl = $('hp-fill-p' + side);
    if (fillEl) {
      fillEl.style.width = pct + '%';
      fillEl.classList.toggle('awakened', pl.awakened && !battle.ended);
    }
    const trailEl = $('hp-trail-p' + side);
    if (trailEl) trailEl.style.width = pct + '%';
    const hpTextEl = $('hp-text-p' + side);
    if (hpTextEl) hpTextEl.textContent = `${pl.hp} / ${pl.maxHp}`;

    const comboEl = $('hud-p' + side + '-combo');
    if (comboEl) {
      if (pl.combo >= 1) {
        const meta = getComboMeta(pl.combo);
        comboEl.textContent = `${meta.stars} ${meta.shortTitle} ×${pl.combo}`;
        comboEl.className = `combo-badge tier-${meta.tier}`;
      } else {
        comboEl.textContent = '';
        comboEl.className = 'combo-badge';
      }
    }

    const sh = $('shield-p' + side);
    if (sh) {
      sh.classList.toggle('hidden', !state.policy.shieldEnabled);
      sh.classList.toggle('broken', !pl.shield);
    }

    const req = getSuperReq(pl);
    const eEl = $('energy-p' + side);
    if (eEl) {
      eEl.innerHTML = '';
      for (let i = 0; i < req; i++) {
        const gem = document.createElement('span');
        gem.className = 'energy-gem' + (i < pl.energy ? ` filled-p${side}` : '') + (pl.awakened ? ' awakened' : '');
        eEl.appendChild(gem);
      }
    }

    const hasFullEnergy = pl.energy >= req;
    const ready = hasFullEnergy && !(state.policy.playMode === 'ai' && side === 2);
    $('super-dock-p' + side)?.classList.toggle('hidden', !ready);
    const fighterEl = $('fighter-p' + side);
    if (fighterEl) {
      fighterEl.classList.toggle('super-ready', hasFullEnergy && !battle.ended);
      fighterEl.classList.toggle('awakened', pl.awakened && !battle.ended);
      fighterEl.classList.toggle('hp-full', nextStage === 1);
      fighterEl.classList.toggle('hp-mid', nextStage === 2);
      fighterEl.classList.toggle('hp-low', nextStage === 3);
    }
  });
}

function updateTurnVisual() {
  const battle = ctx.battle;
  if (!battle) return;
  const isTurn = ctx.state.policy.playMode === 'turn';
  $('quiz-side-p1')?.classList.toggle('turn-wait', isTurn && battle.turnSide !== 1);
  $('quiz-side-p2')?.classList.toggle('turn-wait', isTurn && battle.turnSide !== 2);
}

export function battleTick() {
  const battle = ctx.battle;
  if (!battle || battle.ended) return;
  const now = performance.now();
  // Clamp dt to max 0.1s so tab resume or OS hiccup can never drain full timer in 1 frame
  const dt = Math.min(0.1, Math.max(0, (now - battle.lastTick) / 1000));
  battle.lastTick = now;

  if (battle.active && !battle.paused && !battle.superFreeze) {
    [1, 2].forEach(side => {
      if (battle.ended) return;
      if (ctx.state.policy.playMode === 'turn' && battle.turnSide !== side) return;
      const pl = battle.players[side];
      if (pl.timeLimit > 0) {
        if (now < pl.lockUntil) return;
        pl.timeLeft -= dt;
        const ratio = Math.max(0, pl.timeLeft / pl.timeLimit);
        const bar = $('timer-bar-p' + side);
        if (bar) {
          bar.style.width = (ratio * 100) + '%';
          bar.className = 'timer-bar' + (ratio < 0.28 ? ' danger' : (ratio < 0.55 ? ' warn' : ''));
        }
        const tText = $('timer-text-p' + side);
        if (tText) tText.textContent = Math.max(0, pl.timeLeft).toFixed(1) + 's';

        if (pl.timeLeft <= 0 && pl.currentQ) {
          const opp = battle.players[side === 1 ? 2 : 1];
          const isAiSide = ctx.state.policy.playMode === 'ai' && side === 2;
          pl.timeLeft = pl.timeLimit;
          onWrongOrTimeout(pl, opp, pl.currentQ.word);
          updateAllHud();
          if (!battle.ended) {
            if (ctx.state.policy.playMode === 'turn') {
              battle.turnSide = side === 1 ? 2 : 1;
              updateTurnVisual();
            }
            scheduleBattleTimer(() => {
              nextQuestion(side);
            }, isAiSide ? 300 : 1000, { key: `nextq-${side}` });
          }
        }
      } else {
        const bar = $('timer-bar-p' + side);
        if (bar) bar.style.width = '100%';
        const tText = $('timer-text-p' + side);
        if (tText) tText.textContent = '不限時';
      }
    });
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

function maybeScheduleAiSuper(isClutch = false) {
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
    triggerSuperMove(2, mode);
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

  const minMs = tier.min * speedMult * flowDelayMult;
  const maxMs = tier.max * speedMult * flowDelayMult;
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
export function finishBattle(winnerSide) {
  const battle = ctx.battle;
  if (!battle || battle.ended) return; // Idempotency guard against simultaneous Double-KO!
  battle.ended = true;
  battle.active = false;
  battle.paused = false;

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

  const { state } = ctx;
  const artStyle = battle.artStyle === 'style2' ? 'style2' : 'style1';
  const copy = STYLE_COPY[artStyle] || STYLE_COPY.style1;
  const loserSide = winnerSide === 1 ? 2 : 1;
  const winP = battle.players[winnerSide];
  const loseP = battle.players[loserSide];
  const quoteBank = artStyle === 'style2' ? HERO_WIN_QUOTES_CYBER : HERO_WIN_QUOTES;
  const quotes = quoteBank[winP.hero.id] || quoteBank.blaze;
  const winQuote = quotes[Math.floor(Math.random() * quotes.length)];

  $('fighter-p' + loserSide)?.classList.add('ko');
  $('fighter-p' + winnerSide)?.classList.add('winner-dance');

  // Hide floating super docks, pause modal & active combo callouts on K.O.
  $('modal-pause')?.classList.add('hidden');
  $('quiz-deck')?.classList.remove('super-frozen');
  $('quiz-freeze-pill')?.classList.add('hidden');
  battle.superFreeze = false;
  $('super-dock-p1')?.classList.add('hidden');
  $('super-dock-p2')?.classList.add('hidden');
  $('combo-callout-p1')?.classList.remove('show');
  $('combo-callout-p2')?.classList.remove('show');

  // Record persistent AI win/loss tally per difficulty tier
  let aiRecText = '';
  if (state.policy.playMode === 'ai') {
    const lvl = state.policy.aiLevel || 'normal';
    if (!state.aiRecord) state.aiRecord = { easy: { w: 0, l: 0 }, normal: { w: 0, l: 0 }, hard: { w: 0, l: 0 } };
    if (!state.aiRecord[lvl]) state.aiRecord[lvl] = { w: 0, l: 0 };
    if (winnerSide === 1) state.aiRecord[lvl].w++;
    else state.aiRecord[lvl].l++;
    saveState();
    const tierLbl = (AI_TIERS[lvl] || AI_TIERS.normal).label;
    aiRecText = `（對${tierLbl} AI：${state.aiRecord[lvl].w} 勝 ${state.aiRecord[lvl].l} 負）`;
  }

  // Show dramatic K.O. banner + Hero Victory Declaration Quote on stage
  const fmtDisp = (pl) => pl.name === pl.hero.short ? pl.hero.short : `${pl.name}（${pl.hero.short}）`;
  const koSub = $('ko-banner-sub');
  const koQuote = $('ko-banner-quote');
  if (koSub) koSub.textContent = copy.koSub(fmtDisp(winP), loseP.name);
  if (koQuote) koQuote.textContent = `${winP.hero.short}：${winQuote}`;
  $('ko-banner')?.classList.remove('hidden');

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

  SFX.win();

  // Compute personal record breakthroughs BEFORE updating career stats
  const newRecords = { 1: [], 2: [] };
  if (state.policy.rosterEnabled) {
    [1, 2].forEach(side => {
      if (state.policy.playMode === 'ai' && side === 2) return;
      const pl = battle.players[side];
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
          newRecords[side].push(`⚡ 最快答題 ${(pl.fastestMs / 1000).toFixed(2)}s`);
          st.bestMs = Math.round(pl.fastestMs);
        }
        if (side === winnerSide && st.wins === 0) {
          newRecords[side].push('🏆 生涯首勝達成！');
        }
        st.games++;
        if (side === winnerSide) st.wins++;
        st.correct += pl.correct;
        st.wrong += pl.wrong;
        st.maxCombo = Math.max(st.maxCombo || 0, pl.maxCombo);
      }
    });
    saveState();
  }

  function computeMatchMedals(pl, isWinner) {
    let mainMedal;
    if (isWinner) {
      if (pl.shieldClutched || pl.hadLowHp) mainMedal = { icon: '👑', label: '殘血逆轉戰神', cls: 'gold', tip: '血量曾低於 30% 或觸發保命護盾後成功逆轉獲勝！' };
      else if (pl.wrong === 0 && pl.correct >= 4) mainMedal = { icon: '🌟', label: '全對零失誤大師', cls: 'gold', tip: '本局答對 4 題以上且完全零失誤獲勝！' };
      else if (pl.speedCrits >= 3) mainMedal = { icon: '⚡', label: '閃電手速王', cls: 'cyan', tip: '本局達成 3 次以上「1.8 秒內閃電暴擊」答對！' };
      else if (pl.maxCombo >= 5) mainMedal = { icon: '🔥', label: '連斬霸主', cls: 'orange', tip: '本局連續答對達 5 題以上且拿下勝利！' };
      else if (pl.revengeHits >= 2) mainMedal = { icon: '⚔️', label: '錯題復仇王者', cls: 'purple', tip: '本局成功訂正答對 2 次以上錯題復仇並贏得勝利！' };
      else mainMedal = { icon: '🏆', label: '單字制霸勇者', cls: 'gold', tip: '憑穩定作答實力贏得本局勝利！' };
    } else {
      // 敗者保底高光稱號（保護自尊，肯定本局亮點！）
      if (pl.shieldClutched || pl.awakened) mainMedal = { icon: '🛡️', label: '鋼鐵不屈鬥士', cls: 'orange', tip: '殘血覺醒或護盾保命撐到最後一刻，展現永不放棄的精神！' };
      else if (pl.revengeHits >= 1) mainMedal = { icon: '⚔️', label: '錯題復仇者', cls: 'purple', tip: '本局成功把先前答錯的單字重新答對！' };
      else if (pl.speedCrits >= 2) mainMedal = { icon: '⚡', label: '疾風閃電快手', cls: 'cyan', tip: '本局達成 2 次以上 1.8 秒極速閃電作答！' };
      else if (pl.goldenHits >= 1) mainMedal = { icon: '🌟', label: '黃金加倍獵手', cls: 'gold', tip: '本局成功拿下高傷害黃金加倍題！' };
      else if (pl.maxCombo >= 3) mainMedal = { icon: '🔥', label: '連擊挑戰者', cls: 'orange', tip: '本局達成連續答對 3 題以上的精彩連擊！' };
      else mainMedal = { icon: '💪', label: '熱血單字戰士', cls: 'cyan', tip: '勇敢完成整場英文單字對決，每次練習都在變強！' };
    }
    const subMedals = [];
    if (pl.speedCrits > 0) subMedals.push({ text: `⚡ 閃電暴擊 ×${pl.speedCrits}`, tip: '1.8 秒內快速答對的次數，每次傷害提升 1.25 倍。' });
    if (pl.goldenHits > 0) subMedals.push({ text: `🌟 黃金加倍題 ×${pl.goldenHits}`, tip: '答對黃金加倍題的次數，傷害 1.8 倍並直接 +2 能量。' });
    if (pl.revengeHits > 0) subMedals.push({ text: `⚔️ 錯題復仇 ×${pl.revengeHits}`, tip: '答錯單字稍後再考成功答對的次數，每次 +2 能量並補血 +80。' });
    if (pl.healCrits > 0) subMedals.push({ text: `✨ 暴擊回血 ×${pl.healCrits}`, tip: '補血時觸發 10% 奇蹟暴擊（補血量 1.5 倍）的次數。' });
    if (pl.shieldClutched) subMedals.push({ text: '🛡️ 1HP護盾保命', tip: '保命護盾擋下致命傷害，保留 1 HP 並瞬間集滿能量反攻！' });
    return { mainMedal, subMedals: subMedals.slice(0, 3) };
  }

  const headline = $('res-headline');
  if (headline) headline.textContent = copy.resHeadline(fmtDisp(winP), aiRecText);

  const glossaryEl = $('res-glossary');
  if (glossaryEl) glossaryEl.classList.add('hidden');
  const tipBarEl = $('res-tip-bar');
  if (tipBarEl) {
    tipBarEl.textContent = '🔍 點擊或把滑鼠移到下方任一稱號／欄位可看說明，或按右上角「🔍 欄位說明」查看完整圖鑑。';
    tipBarEl.classList.remove('active');
  }

  const grid = $('res-grid');
  if (grid) {
    grid.innerHTML = [1, 2].map(side => {
      const pl = battle.players[side];
      const isWin = side === winnerSide;
      const { mainMedal, subMedals } = computeMatchMedals(pl, isWin);
      const bestMeta = pl.maxCombo >= 1 ? getComboMeta(pl.maxCombo) : null;
      const comboBadge = bestMeta
        ? `<span class="res-combo-badge tier-${bestMeta.tier}">${bestMeta.stars} ${bestMeta.shortTitle} ×${pl.maxCombo}</span>`
        : '<span>無連擊 (×0)</span>';
      const quoteHtml = isWin
        ? `<div class="res-quote">💬 ${escapeHtml(winQuote)}</div>`
        : '';
      const recordHtml = newRecords[side].length
        ? `<div class="res-record-ribbon res-tip-target" data-tip="🎉 個人紀錄：與自己過去的歷史成績相比，本局創下全新個人新高！" title="與過去歷史成績相比創下個人新高">🎉 突破個人紀錄：${newRecords[side].join(' · ')}</div>`
        : '';
      const subMedalHtml = subMedals.length
        ? `<div class="res-sub-medals">${subMedals.map(m => `<button type="button" class="res-sub-medal res-tip-target" data-tip="${escapeHtml(m.text)}：${escapeHtml(m.tip)}" title="${escapeHtml(m.tip)}">${escapeHtml(m.text)}</button>`).join('')}</div>`
        : '';
      const fastStr = Number.isFinite(pl.fastestMs) && pl.fastestMs < 60000
        ? `${(pl.fastestMs / 1000).toFixed(2)}秒`
        : '-';
      const sortedWrong = [...pl.wrongList].sort((a, b) => Number(!!a.fixed) - Number(!!b.fixed));
      const wrongHtml = sortedWrong.length
        ? sortedWrong.slice(0, 8).map(w => {
            const fixedCls = w.fixed ? ' fixed' : '';
            const prefix = w.fixed ? '✓ 已學會 🔊 ' : '● 🔊 ';
            if (w.isClock) {
              const tipAttr = w.fixed
                ? `原本看錯時間，後來在錯題復仇答對學會了！點擊唸出時間`
                : `本局看錯時間，點擊唸出正確時間`;
              return `<button type="button" class="wrong-chip speakable${fixedCls}" data-speech-zh="${escapeHtml(w.zh)}" title="${tipAttr}">${prefix}${escapeHtml(w.en)}（${escapeHtml(w.zh)}）</button>`;
            }
            if (w.isMath) {
              const zhSpoken = `${w.en.replace(/\+/g, '加').replace(/-/g, '減')} 等於 ${w.zh}`;
              const tipAttr = w.fixed
                ? `原本算錯，後來在錯題復仇答對學會了！點擊唸出算式`
                : `本局算錯題目，點擊唸出正確答案`;
              return `<button type="button" class="wrong-chip speakable${fixedCls}" data-speech-zh="${escapeHtml(zhSpoken)}" title="${tipAttr}">${prefix}${escapeHtml(w.en)} = ${escapeHtml(w.zh)}</button>`;
            }
            const tipAttr = w.fixed
              ? `原本答錯，後來在錯題復仇答對學會了！點擊重聽：${escapeHtml(w.en)}`
              : `本局答錯單字，點擊聽英語發音再記一次：${escapeHtml(w.en)}`;
            return `<button type="button" class="wrong-chip speakable${fixedCls}" data-word="${escapeHtml(w.en)}" title="${tipAttr}">${prefix}${escapeHtml(w.en)} · ${escapeHtml(w.zh)}</button>`;
          }).join('')
        : '<span style="color:var(--ok); font-size:13px; font-weight:700;">🌟 本局全對・零失誤！</span>';
      const titleLabel = pl.name === pl.hero.short ? pl.hero.short : `${escapeHtml(pl.name)} · ${pl.hero.short}`;
      return `
        <div class="result-box ${isWin ? 'winner' : ''}">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <span style="font-size:16px; font-weight:900;">${isWin ? '👑 ' : '💫 '}${titleLabel}</span>
            <button type="button" class="res-medal ${mainMedal.cls} res-tip-target" data-tip="${mainMedal.icon} ${escapeHtml(mainMedal.label)}：${escapeHtml(mainMedal.tip)}" title="${escapeHtml(mainMedal.tip)}">${mainMedal.icon} ${mainMedal.label} <span class="tip-dot">ⓘ</span></button>
          </div>
          ${recordHtml}
          ${quoteHtml}
          ${subMedalHtml}
          <div class="stat-line res-tip-target" data-tip="❤️ 剩餘血量：對戰結束時剩餘的 HP 與最大血量上限。" title="對戰結束時剩餘的 HP 與最大血量上限"><span class="stat-lbl">剩餘血量 <span class="tip-dot">ⓘ</span></span><strong>${pl.hp} / ${pl.maxHp}</strong></div>
          <div class="stat-line res-tip-target" data-tip="⚡ 答對題數 / 最快答題：本局答對的單字總數，以及單題最快答對秒數（1.8 秒內會觸發閃電暴擊）。" title="本局答對總題數與最快單題作答秒數"><span class="stat-lbl">答對題數 / 最快答題 <span class="tip-dot">ⓘ</span></span><strong>${pl.correct} 題 · ⚡ ${fastStr}</strong></div>
          <div class="stat-line res-tip-target" data-tip="🔥 最高連擊稱號：本局連續答對不斷線的最高次數（依連擊數分為 6 階稱號，連擊越高傷害與特效越強）。" title="本局連續答對不斷線的最高次數"><span class="stat-lbl">最高連擊稱號 <span class="tip-dot">ⓘ</span></span>${comboBadge}</div>
          <div style="margin-top:8px; font-size:12.5px; font-weight:800; color:var(--text-muted);">📝 本局答錯單字（點擊可聽英語發音）：</div>
          <div class="wrong-chip-list">${wrongHtml}</div>
        </div>
      `;
    }).join('');
  }

  // Give everyone 1.75 seconds to enjoy the K.O. knockout & victory dance,
  // then slide the result panel into the LOWER half while keeping the top stage visible!
  scheduleBattleTimer(() => {
    $('modal-result')?.classList.remove('hidden');
  }, 1750, { key: 'result', pauseable: false, allowAfterEnd: true });
}
