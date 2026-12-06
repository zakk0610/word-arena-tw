/* ================= BATTLE TIMERS, ANIMATION RESET & CLEANUP ================= */
import { ctx } from './state.js';
import { BGM } from './audio.js';
import { stopVfxLoop } from './vfx.js';
import { $ } from './ui.js';

export const ATK_ANIM_CLASSES = [
  'attacking', 'super-attacking',
  'anim-dash', 'anim-blink', 'anim-slam', 'anim-slide', 'anim-aerial', 'anim-hover'
];
export const SHAKE_CLASSES = ['shake', 'shake-heavy', 'shake-1', 'shake-2', 'shake-3', 'shake-4', 'shake-5', 'shake-6'];

export const atkActiveUntil = { 1: 0, 2: 0 };
export const atkIsDashing = { 1: false, 2: false };

/* ================= UNIFIED MATCH-ID & PAUSABLE TIMER MANAGER ================= */
export function cancelTimerEntry(battle, entry) {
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

export function clearGameplayTimers() {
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
  $('view-battle')?.classList.remove('solo-battle');
  $('quiz-deck')?.classList.remove('super-frozen', 'solo-mode');
  $('quiz-freeze-pill')?.classList.add('hidden');
  $('boss-charge-p1')?.classList.add('hidden');
  $('btn-solo-hint')?.classList.add('hidden');
  const mem1 = $('memory-card-p1');
  if (mem1) {
    mem1.classList.add('hidden');
    mem1.classList.remove('solo-interactive');
  }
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
