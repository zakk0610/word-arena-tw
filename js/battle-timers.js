/* ================= BATTLE TIMERS, ANIMATION RESET & CLEANUP ================= */
import { ctx, CLONE_GHOST_IDS, CLONE_GHOST_SVG_IDS, saveState } from './state.js';
import { BGM, cancelSpeech } from './audio.js';
import { stopVfxLoop } from './vfx.js';
import { $ } from './ui.js';

export const ATK_ANIM_CLASSES = [
  'attacking', 'super-attacking',
  'anim-dash', 'anim-blink', 'anim-slam', 'anim-slide', 'anim-aerial', 'anim-hover'
];
export const SHAKE_CLASSES = ['shake', 'shake-heavy', 'shake-1', 'shake-2', 'shake-3', 'shake-4', 'shake-5', 'shake-6'];

export const atkActiveUntil = { 1: 0, 2: 0 };
export const atkIsDashing = { 1: false, 2: false };

let _saveStateTimer = null;

export function scheduleSaveState(delayMs = 400) {
  if (_saveStateTimer !== null) clearTimeout(_saveStateTimer);
  _saveStateTimer = setTimeout(() => {
    _saveStateTimer = null;
    saveState();
  }, Math.max(0, Number(delayMs) || 0));
}

export function flushPendingSaveState() {
  if (_saveStateTimer !== null) {
    clearTimeout(_saveStateTimer);
    _saveStateTimer = null;
    saveState();
  }
}

// Restart CSS keyframe animations without forcing synchronous layout reflow (void el.offsetWidth)
export function restartAnimClass(el, removeClasses, addClasses = removeClasses) {
  if (!el || !el.classList) return;
  const toRemove = Array.isArray(removeClasses) ? removeClasses : [removeClasses];
  const toAdd = Array.isArray(addClasses) ? addClasses : [addClasses];
  el.classList.remove(...toRemove);
  const seq = (el._animRestartSeq || 0) + 1;
  el._animRestartSeq = seq;
  const matchId = ctx.battle?.matchId;
  const apply = () => {
    if (!el || !el.classList || el._animRestartSeq !== seq) return;
    if (matchId !== undefined && (!ctx.battle || ctx.battle.matchId !== matchId || ctx.battle.ended)) return;
    el.classList.add(...toAdd);
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(apply);
  } else {
    apply();
  }
}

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
  if (targetBattle.cutinRafId) {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(targetBattle.cutinRafId);
    targetBattle.cutinRafId = null;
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
    if (side === 2) {
      for (const gid of CLONE_GHOST_IDS) {
        const gEl = $(gid);
        if (gEl) {
          gEl.classList.remove(...ATK_ANIM_CLASSES);
          gEl.style.setProperty('--dash-x', '0px');
          gEl.style.setProperty('--dash-y', '0px');
        }
      }
    }
  });
}

export function cleanupBattleResources() {
  const prev = ctx.battle;
  BGM.stop();
  stopVfxLoop();
  flushPendingSaveState();
  if (prev) {
    prev.ended = true;
    prev.active = false;
    prev.paused = false;
    prev.turnTransitioning = false;
    prev._stageMetrics = null;
    prev._hudCache = null;
    if (prev.solo) {
      prev.solo.awaitingBlessing = false;
      prev.solo.stageAdvancing = false;
    }
    clearAllBattleTimers(prev);
  }
  cancelSpeech();
  resetAttackAnims();

  const stage = $('arena-stage');
  if (stage) {
    stage.classList.remove('hit-stop', 'super-active', 'shonen-awakened', 'endless-deep-1', 'endless-deep-2', ...SHAKE_CLASSES);
  }
  const layerEl = $('fighters-layer');
  if (layerEl) {
    layerEl.classList.remove('clone-count-2', 'clone-count-3', 'clone-count-4', 'clone-count-5');
  }
  const cloneSlotCleanup = [
    'clone-active', 'clone-targeted',
    'clone-slot-0', 'clone-slot-1', 'clone-slot-2', 'clone-slot-3', 'clone-slot-4',
    'clone-fx-0', 'clone-fx-1', 'clone-fx-2', 'clone-fx-3', 'clone-fx-4',
    'clone-slot-left', 'clone-slot-right'
  ];
  [1, 2].forEach(side => {
    const fEl = $('fighter-p' + side);
    if (fEl) {
      fEl.classList.remove('hurt', 'healing', 'invuln', 'ko', 'winner-dance', 'super-ready', 'awakened', 'boss-aura', 'evading', 'player-aura-1', 'player-aura-2', 'player-aura-3', ...cloneSlotCleanup);
      fEl._spritesHydrated = false;
      if (fEl.dataset) {
        delete fEl.dataset.cloneSlot;
        delete fEl.dataset.cloneFx;
      }
      for (const cls of [...fEl.classList]) {
        if (cls.startsWith('mut-')) fEl.classList.remove(cls);
      }
    }
    const callout = $('combo-callout-p' + side);
    if (callout) callout.classList.remove('show');
    const qSide = $('quiz-side-p' + side);
    if (qSide) qSide.classList.remove('turn-wait', 'turn-active');
    const mem = $('memory-card-p' + side);
    if (mem) {
      mem.classList.add('hidden');
      mem.classList.remove('solo-interactive');
    }
  });
  for (let i = 0; i < CLONE_GHOST_IDS.length; i++) {
    const ghostEl = $(CLONE_GHOST_IDS[i]);
    if (ghostEl) {
      ghostEl.classList.add('hidden');
      ghostEl.classList.remove(...cloneSlotCleanup, 'hp-full', 'hp-mid', 'hp-low', 'awakened');
      ghostEl._spritesHydrated = false;
      if (ghostEl.dataset) {
        delete ghostEl.dataset.cloneSlot;
        delete ghostEl.dataset.cloneFx;
      }
    }
    const ghostSvg = $(CLONE_GHOST_SVG_IDS[i]);
    if (ghostSvg) ghostSvg.innerHTML = '';
  }
  const banner = $('cutin-banner');
  if (banner) banner.classList.remove('show');
  $('view-battle')?.classList.remove('solo-battle');
  $('quiz-deck')?.classList.remove('super-frozen', 'solo-mode');
  $('quiz-freeze-pill')?.classList.add('hidden');
  $('boss-charge-p1')?.classList.add('hidden');
  $('btn-clone-toggle')?.classList.add('hidden');
  $('enemy-atb-wrap')?.classList.add('hidden');
  $('btn-solo-hint')?.classList.add('hidden');
  $('options-p1')?.classList.remove('mist-veiled');
  $('endless-blessing-overlay')?.classList.add('hidden');
  const blessChoices = $('endless-blessing-choices');
  if (blessChoices) blessChoices.innerHTML = '';
  $('btn-endless-finish')?.classList.add('hidden');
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
