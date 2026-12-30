/* ================= APP ENTRY & EVENT WIRING MODULE ================= */
import { HEROES } from './heroes.js';
import { parseWordLines } from './wordbanks.js';
import {
  ctx,
  WEAK_WB_ID,
  CLONE_GHOST_IDS,
  sanitizePolicy,
  isZakkName,
  saveState,
  sanitizeCustomWordbanks,
  clearEndlessCheckpoint,
  sanitizeEndlessHall,
  sanitizeEndlessCheckpoints
} from './state.js';
import { unlockAudio, SFX, BGM, speakWord, speakZh } from './audio.js';
import { resizeVfxCanvas } from './vfx.js';
import { hydrateUiIcons } from './ui-icons.js';
import {
  $,
  showToast,
  downloadFile,
  exportCsvReport,
  applyThemeAndSoundUI,
  setLeaveBattleHandler,
  showView,
  renderHomeShowcase,
  renderSetupView,
  renderEndlessSetupPanel,
  refreshP1ProgressAndEndlessPanel,
  renderRosterQuick,
  renderHeroStatsCard,
  renderHeroBalanceTab,
  openTeacherWithPinCheck,
  renderTeacherView,
  renderTeacherWordbanks,
  renderEditorPreview,
  renderRosterTab
} from './ui.js';
import {
  startBattle,
  resumeEndlessFromCheckpoint,
  retrySoloCurrentStage,
  startSoloWrongDrill,
  useSoloHint,
  switchCloneTarget,
  continueFromSoloMemoryCard,
  finishEndlessEarly,
  commitEndlessHallFromResult,
  autoCommitPendingEndlessHall,
  toggleResultMiniHall,
  handleAnswer,
  handleTapRushHit,
  triggerSuperMove,
  togglePause,
  cleanupBattleResources,
  speakQuestionPrompt,
  invalidateStageMetrics
} from './battle.js';

const DECK_ACTION_SELECTOR = '.opt-btn, .super-trigger, .speak-btn';
const SOLO_PASSTHROUGH_SELECTOR = '.memory-card.solo-interactive, #btn-solo-hint, #btn-clone-toggle';

export function createBattleDeckInputHandler({
  handleAnswer: onAnswer,
  triggerSuperMove: onSuper,
  speakQuestionPrompt: onSpeak,
  unlockAudio: onUnlock = () => {},
  getPlayMode = () => ctx.state?.policy?.playMode,
  isTouchEnvironment = () => (typeof window !== 'undefined' && 'ontouchstart' in window),
  elementFromPoint = (x, y) => (
    typeof document !== 'undefined' && typeof document.elementFromPoint === 'function'
      ? document.elementFromPoint(x, y)
      : null
  )
} = {}) {
  const toElement = (node) => {
    if (!node) return null;
    if (typeof node.closest === 'function') return node;
    return node.parentElement && typeof node.parentElement.closest === 'function'
      ? node.parentElement
      : null;
  };

  const isSoloPassthroughTarget = (el) => !!(
    el && typeof el.closest === 'function' && el.closest(SOLO_PASSTHROUGH_SELECTOR)
  );

  const resolveActionButton = (node, clientX, clientY) => {
    const el = toElement(node);
    const directBtn = (el && el.isConnected !== false) ? el.closest(DECK_ACTION_SELECTOR) : null;
    if (directBtn) return directBtn;
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      const hit = toElement(elementFromPoint(clientX, clientY));
      if (hit) return hit.closest(DECK_ACTION_SELECTOR);
    }
    return null;
  };

  const resolveSide = (btn, fallbackP2Id = '') => {
    const ds = Number(btn.dataset?.side);
    if (ds === 1 || ds === 2) return ds;
    if (fallbackP2Id && btn.id === fallbackP2Id) return 2;
    if (btn.id && btn.id.endsWith('-p2')) return 2;
    if (typeof btn.closest === 'function' && btn.closest('#quiz-side-p2, #options-p2, #super-dock-p2')) return 2;
    return 1;
  };

  const dispatchButton = (btn) => {
    if (!btn || btn.disabled) return false;
    if (btn.classList?.contains?.('opt-eliminated')) return false;

    const mode = getPlayMode();
    const isSingle = mode === 'ai' || mode === 'solo' || mode === 'endless';

    if (btn.classList?.contains?.('opt-btn')) {
      const side = resolveSide(btn);
      if (isSingle && side === 2) return false;
      const idx = Number(btn.dataset?.idx);
      if (!Number.isInteger(idx) || idx < 0) return false;
      onAnswer?.(side, idx, btn);
      return true;
    }

    if (btn.classList?.contains?.('super-trigger')) {
      const side = resolveSide(btn);
      if (isSingle && side === 2) return false;
      const superMode = btn.dataset?.mode || (
        btn.id?.includes('heal') || btn.classList?.contains?.('heal') ? 'heal' : 'attack'
      );
      onSuper?.(side, superMode);
      return true;
    }

    if (btn.classList?.contains?.('speak-btn')) {
      const side = resolveSide(btn, 'speak-p2');
      onSpeak?.(side, { manual: true });
      return true;
    }

    return false;
  };

  const onTouchStart = (e) => {
    const changed = e?.changedTouches ? Array.from(e.changedTouches) : [];
    const touches = e?.touches ? Array.from(e.touches) : changed;

    // Allow native click on solo interactive memory card & hint button
    if (touches.length <= 1) {
      const targetEl = toElement(changed[0]?.target || e?.target);
      if (isSoloPassthroughTarget(targetEl)) return;
    }

    if (typeof e?.preventDefault === 'function') e.preventDefault();
    onUnlock();

    for (const touch of changed) {
      // Apple Pencil fires touchstart (stylus) + pointerdown (pen); keep preventDefault above and handle pen in pointerdown
      if (touch?.touchType === 'stylus') continue;
      const btn = resolveActionButton(touch?.target, touch?.clientX, touch?.clientY);
      if (btn) dispatchButton(btn);
    }
  };

  const onTouchMove = (e) => {
    const targetEl = toElement(e?.target);
    if (isSoloPassthroughTarget(targetEl)) return;
    if (typeof e?.preventDefault === 'function') e.preventDefault();
  };

  const onPointerDown = (e) => {
    if (!e) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // PointerEvent fires BEFORE TouchEvent in WebKit/Blink; let non-passive touchstart own finger touches on touch devices
    if (e.pointerType === 'touch' && isTouchEnvironment()) return;
    const el = toElement(e.target);
    if (isSoloPassthroughTarget(el)) return;
    const btn = resolveActionButton(el, e.clientX, e.clientY);
    if (!btn) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    onUnlock();
    dispatchButton(btn);
  };

  const onGesture = (e) => {
    if (typeof e?.preventDefault === 'function') e.preventDefault();
  };

  return { onTouchStart, onTouchMove, onPointerDown, onGesture };
}

function wireWindowGuards() {
  setLeaveBattleHandler(cleanupBattleResources);

  // Prevent classroom blackboard context menu / drag accidents during battle
  window.addEventListener('contextmenu', (e) => {
    const viewBattle = $('view-battle');
    if (viewBattle && !viewBattle.classList.contains('hidden')) e.preventDefault();
  });
  window.addEventListener('dragstart', (e) => e.preventDefault());
  window.addEventListener('resize', () => {
    invalidateStageMetrics();
    const viewBattle = $('view-battle');
    if (viewBattle && !viewBattle.classList.contains('hidden')) resizeVfxCanvas();
  });

  // Safe auto-pause on tab switch / iPad sleep / screen lock so BGM, AI & timers never run in background
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (ctx.battle && !ctx.battle.ended && !ctx.battle.paused) {
        togglePause(true);
      } else {
        BGM.stop();
      }
    } else if (ctx.state.policy.bgmOn) {
      const inLobbyView = !$('view-home')?.classList.contains('hidden')
        || !$('view-setup')?.classList.contains('hidden');
      if (inLobbyView) {
        BGM.startLobby();
      }
    }
  });
  window.addEventListener('pagehide', () => {
    if (ctx.battle && !ctx.battle.ended && !ctx.battle.paused) {
      togglePause(true);
    } else {
      BGM.stop();
    }
  });
}

function wireKeyboardControls() {
  // Keyboard controls for both players (uses physical e.code so 注音/中文輸入法 works seamlessly!)
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      const pinModal = $('modal-pin');
      if (pinModal && !pinModal.classList.contains('hidden')) {
        pinModal.classList.add('hidden');
        return;
      }
      if (ctx.battle && !ctx.battle.ended) {
        e.preventDefault();
        togglePause();
        return;
      }
    }

    const battle = ctx.battle;
    if (!battle || !battle.active || battle.paused || battle.ended) return;
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (battle.solo?.awaitingBlessing) return;

    const { policy } = ctx.state;
    const code = e.code || '';
    const k = (e.key || '').toLowerCase();
    const isSoloLike = policy.playMode === 'solo' || policy.playMode === 'endless';
    const isSingle = policy.playMode === 'ai' || isSoloLike;

    // 單人闖關停在正解記憶卡時，按 Enter 或空白鍵進入下一題
    if (battle.solo?.awaitingContinue) {
      if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') {
        e.preventDefault();
        continueFromSoloMemoryCard();
      }
      return;
    }

    // 單人無限「連點突破」視窗期間，按空白鍵或 Enter 皆可連打追擊
    if (battle.tapRush?.active) {
      if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
        e.preventDefault();
        handleTapRushHit();
      }
      return;
    }

    const p1Codes = { KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3 };
    const p2Codes = { KeyJ: 0, KeyK: 1, KeyL: 2, Semicolon: 3 };
    const p1Keys  = { a: 0, s: 1, d: 2, f: 3, 'ㄇ': 0, 'ㄋ': 1, 'ㄎ': 2, 'ㄑ': 3 };
    const p2Keys  = { j: 0, k: 1, l: 2, ';': 3, 'ㄨ': 0, 'ㄜ': 1, 'ㄠ': 2, 'ㄤ': 3 };
    const numCodes = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };

    if (code in p1Codes) {
      e.preventDefault(); handleAnswer(1, p1Codes[code]);
    } else if (code === 'KeyQ' || k === 'q' || k === 'ㄆ') {
      e.preventDefault(); triggerSuperMove(1, 'attack');
    } else if (code === 'KeyW' || k === 'w' || k === 'ㄊ' || code === 'KeyE' || k === 'e' || k === 'ㄍ') {
      e.preventDefault(); triggerSuperMove(1, 'heal');
    } else if (isSoloLike && (code === 'KeyH' || k === 'h' || k === 'ㄘ')) {
      e.preventDefault(); useSoloHint();
    } else if (isSoloLike && battle.solo?.clone?.active && !battle.solo.clone.decoyCleared && (code === 'Tab' || code === 'ArrowLeft' || code === 'ArrowRight')) {
      e.preventDefault();
      if (code === 'ArrowLeft') switchCloneTarget(null, -1);
      else if (code === 'ArrowRight') switchCloneTarget(null, 1);
      else switchCloneTarget(null, e.shiftKey ? -1 : 1);
    } else if (isSingle && code in numCodes) {
      e.preventDefault(); handleAnswer(1, numCodes[code]);
    } else if (isSingle && code === 'Space') {
      e.preventDefault(); triggerSuperMove(1, 'attack');
    } else if (!isSingle && code in p2Codes) {
      e.preventDefault(); handleAnswer(2, p2Codes[code]);
    } else if (!isSingle && (code === 'KeyP' || k === 'p' || k === 'ㄣ')) {
      e.preventDefault(); triggerSuperMove(2, 'attack');
    } else if (!isSingle && (code === 'BracketLeft' || k === '[' || k === '「')) {
      e.preventDefault(); triggerSuperMove(2, 'heal');
    } else if (k in p1Keys) {
      e.preventDefault(); handleAnswer(1, p1Keys[k]);
    } else if (!isSingle && k in p2Keys) {
      e.preventDefault(); handleAnswer(2, p2Keys[k]);
    }
  }, true);
}

function wireTopbarAndToggles() {
  // Topbar & Home buttons
  $('btn-go-home').onclick = () => showView('home');
  $('btn-start-setup').onclick = () => showView('setup');
  $('btn-setup-back').onclick = () => showView('home');
  $('btn-quick-ai').onclick = () => startBattle('solo');
  $('btn-open-teacher').onclick = openTeacherWithPinCheck;
  $('btn-teacher-done').onclick = () => showView('setup');
  const homeShowcase = $('home-showcase');
  if (homeShowcase) {
    homeShowcase.addEventListener('click', (e) => {
      const pill = e.target?.closest?.('#btn-home-endless-pill');
      if (!pill) return;
      unlockAudio();
      SFX.uiPop();
      ctx.state.policy.playMode = 'endless';
      saveState();
      if (pill.dataset.action === 'resume') {
        if (!resumeEndlessFromCheckpoint()) showView('setup');
      } else {
        showView('setup');
      }
    });
  }

  // Global tablet/iPad audio unlock on user gestures (also recovers from iOS interrupted state & starts armed lobby BGM)
  const onUserGestureUnlock = (e) => {
    const target = e?.target;
    const suppressAutoLobby = !!(target && typeof target.closest === 'function'
      && target.closest('#btn-bgm-toggle, #btn-battle-bgm, #btn-open-teacher, #btn-quick-ai, #btn-launch-battle, #btn-style-toggle, #setup-bgm-track'));
    unlockAudio({ startPendingBgm: !suppressAutoLobby });
  };
  ['touchstart', 'pointerdown', 'click', 'keydown'].forEach(ev => {
    window.addEventListener(ev, onUserGestureUnlock, { capture: true, passive: true });
  });

  $('btn-bgm-toggle').onclick = $('btn-battle-bgm').onclick = () => {
    unlockAudio({ startPendingBgm: false });
    const { state, battle } = ctx;
    state.policy.bgmOn = !state.policy.bgmOn;
    saveState();
    applyThemeAndSoundUI();
    if (state.policy.bgmOn) {
      const inLobbyView = !$('view-home')?.classList.contains('hidden')
        || !$('view-setup')?.classList.contains('hidden');
      if (battle && battle.active && !battle.paused && !battle.ended) {
        BGM.start('battle');
      } else if (inLobbyView) {
        BGM.startLobby({ deferIfLocked: false });
      } else {
        BGM.previewChime();
      }
      showToast('🎵 背景音樂已開啟');
    } else {
      BGM.stop();
      showToast('🔇 背景音樂已關閉');
    }
  };

  $('btn-sound-toggle').onclick = $('btn-battle-sound').onclick = () => {
    unlockAudio();
    const { state } = ctx;
    state.policy.soundOn = !state.policy.soundOn;
    saveState();
    applyThemeAndSoundUI();
    if (state.policy.soundOn) {
      SFX.uiPop();
      showToast('🔊 戰鬥音效已開啟');
    } else {
      showToast('🔇 戰鬥音效已關閉');
    }
  };

  const applyArtStyleChoice = (next) => {
    unlockAudio({ startPendingBgm: false });
    const target = next === 'style2' ? 'style2' : 'style1';
    if (ctx.state.policy.artStyle === target) return;
    ctx.state.policy.artStyle = target;
    const curTrack = ctx.state.policy.bgmTrack || 'auto';
    if (/^[12][ABC]$/.test(curTrack)) {
      ctx.state.policy.bgmTrack = (target === 'style2' ? '2' : '1') + curTrack[1];
    }
    saveState();
    applyThemeAndSoundUI();
    const onSetup = !$('view-setup')?.classList.contains('hidden');
    const onHome = !$('view-home')?.classList.contains('hidden');
    if (onHome) {
      ctx._homeShowcaseDirty = false;
      renderHomeShowcase();
    } else {
      ctx._homeShowcaseDirty = true;
    }
    if (onSetup) {
      renderSetupView();
    }
    if (!$('view-teacher')?.classList.contains('hidden')) {
      renderTeacherView();
    }
    if (ctx.state.policy.bgmOn && (onHome || onSetup)) {
      BGM.startLobby({ deferIfLocked: false, forceRestart: true });
    }
    SFX.uiPop();
    showToast(target === 'style2'
      ? '⚡ 已切換至【賽博漫畫】！'
      : '☀️ 已切換至【熱血王道】！');
  };

  $('btn-style-toggle').onclick = () => {
    applyArtStyleChoice(ctx.state.policy.artStyle === 'style2' ? 'style1' : 'style2');
  };

  $('btn-theme-toggle').onclick = $('btn-battle-theme').onclick = () => {
    ctx.state.policy.daylight = !ctx.state.policy.daylight;
    saveState();
    applyThemeAndSoundUI();
  };

  $('btn-fullscreen').onclick = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };
}

function wireSetupInputs() {
  // Setup inputs (live Zakk +500 buff preview & roster sync)
  let nameSaveTimer = null;
  const scheduleNameSave = () => {
    if (nameSaveTimer) clearTimeout(nameSaveTimer);
    nameSaveTimer = setTimeout(() => { nameSaveTimer = null; saveState(); }, 250);
  };
  $('input-p1-name').oninput = (e) => {
    const { state } = ctx;
    const wasZakk = isZakkName(state.p1Name);
    state.p1Name = e.target.value;
    scheduleNameSave();
    renderRosterQuick('roster-quick-p1', 1);
    renderHeroStatsCard(1);
    refreshP1ProgressAndEndlessPanel();
    if (!wasZakk && isZakkName(state.p1Name)) SFX.zakkBuff();
  };
  $('input-p2-name').oninput = (e) => {
    const { state } = ctx;
    const wasZakk = isZakkName(state.p2Name);
    state.p2Name = e.target.value;
    scheduleNameSave();
    renderRosterQuick('roster-quick-p2', 2);
    renderHeroStatsCard(2);
    if (!wasZakk && isZakkName(state.p2Name)) SFX.zakkBuff();
  };
  $('btn-rand-p1').onclick = () => {
    ctx.state.p1Hero = HEROES[Math.floor(Math.random() * HEROES.length)].id;
    ctx.state.p1Gender = Math.random() < 0.5 ? 'm' : 'f';
    saveState();
    renderSetupView();
  };
  $('btn-rand-p2').onclick = () => {
    ctx.state.p2Hero = HEROES[Math.floor(Math.random() * HEROES.length)].id;
    ctx.state.p2Gender = Math.random() < 0.5 ? 'm' : 'f';
    saveState();
    renderSetupView();
  };
  $('btn-launch-battle').onclick = () => startBattle(false);

  const soloRouteEl = $('solo-route-preview');
  if (soloRouteEl) {
    soloRouteEl.addEventListener('click', (e) => {
      const tabBtn = e.target?.closest?.('.hall-tab-btn[data-hall-tab]');
      if (tabBtn) {
        ctx.setupHallTab = tabBtn.dataset.hallTab;
        SFX.uiPop();
        renderEndlessSetupPanel();
        return;
      }
      if (e.target?.closest?.('#btn-resume-endless')) {
        unlockAudio();
        resumeEndlessFromCheckpoint();
        return;
      }
      if (e.target?.closest?.('#btn-clear-endless-cp')) {
        clearEndlessCheckpoint(ctx.state, ctx.state.p1Name);
        ctx._homeShowcaseDirty = true;
        saveState();
        SFX.uiPop();
        renderEndlessSetupPanel();
        showToast('🗑️ 已清除續爬進度');
      }
    });
  }
}

function wireBattleControls() {
  // Unified multi-touch (touchstart changedTouches) + mouse/pen (pointerdown) delegation on #quiz-deck
  const deckInput = createBattleDeckInputHandler({
    handleAnswer,
    triggerSuperMove,
    speakQuestionPrompt,
    unlockAudio
  });
  const quizDeck = $('quiz-deck');
  if (quizDeck) {
    quizDeck.addEventListener('touchstart', deckInput.onTouchStart, { passive: false });
    quizDeck.addEventListener('touchmove', deckInput.onTouchMove, { passive: false });
    quizDeck.addEventListener('pointerdown', deckInput.onPointerDown);
  }
  const viewBattle = $('view-battle');
  if (viewBattle) {
    viewBattle.addEventListener('gesturestart', deckInput.onGesture, { passive: false });
    viewBattle.addEventListener('gesturechange', deckInput.onGesture, { passive: false });
  }
  if ($('btn-solo-hint')) {
    $('btn-solo-hint').onclick = () => {
      unlockAudio();
      useSoloHint();
    };
  }
  if ($('btn-clone-toggle')) {
    $('btn-clone-toggle').onclick = () => {
      unlockAudio();
      switchCloneTarget();
    };
  }
  const tapRushOv = $('tap-rush-overlay');
  if (tapRushOv) {
    tapRushOv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlockAudio();
      handleTapRushHit();
    });
  }
  for (const id of ['fighter-p2', ...CLONE_GHOST_IDS]) {
    const fEl = $(id);
    if (fEl) {
      fEl.onclick = () => {
        const clone = ctx.battle?.solo?.clone;
        if (!clone || !clone.active || clone.decoyCleared) return;
        const slot = Number.parseInt(fEl.dataset?.cloneSlot, 10);
        if (!Number.isInteger(slot) || slot < 0) return;
        unlockAudio();
        switchCloneTarget(slot);
      };
    }
  }

  $('btn-battle-pause').onclick = () => togglePause(true);
  $('btn-resume').onclick = () => togglePause(false);
  $('btn-restart').onclick = () => startBattle(false);
  if ($('btn-endless-finish')) {
    $('btn-endless-finish').onclick = () => finishEndlessEarly();
  }
  $('btn-quit-battle').onclick = () => {
    cleanupBattleResources();
    showView('setup');
  };
}

function wireResultModal() {
  // Result modal buttons (auto-commit pending Endless Hall record so kids never lose high scores)
  $('btn-rematch').onclick = () => { autoCommitPendingEndlessHall(); startBattle(false); };
  if ($('btn-solo-retry-stage')) $('btn-solo-retry-stage').onclick = () => retrySoloCurrentStage();
  if ($('btn-solo-drill-wrong')) $('btn-solo-drill-wrong').onclick = () => { autoCommitPendingEndlessHall(); startSoloWrongDrill(); };
  $('btn-res-setup').onclick = () => { autoCommitPendingEndlessHall(); $('modal-result').classList.add('hidden'); showView('setup'); };
  $('btn-res-home').onclick = () => { autoCommitPendingEndlessHall(); $('modal-result').classList.add('hidden'); showView('home'); };

  // Result screen: Magnifying-glass glossary toggle + Wrong word TTS + Arcade Plaque & Mini Hall
  const toggleResGlossary = () => {
    const g = $('res-glossary');
    if (!g) return;
    g.classList.toggle('hidden');
    SFX.uiPop();
  };
  if ($('btn-res-help')) $('btn-res-help').onclick = toggleResGlossary;
  if ($('btn-res-glossary-close')) $('btn-res-glossary-close').onclick = toggleResGlossary;

  const resGrid = $('res-grid');
  if (resGrid) {
    resGrid.addEventListener('click', (e) => {
      if (e.target?.closest?.('#btn-endless-hall-save')) {
        unlockAudio();
        const val = $('endless-hall-name-input')?.value || '';
        commitEndlessHallFromResult(val);
        return;
      }
      if (e.target?.closest?.('#btn-endless-hall-clear')) {
        const inp = $('endless-hall-name-input');
        if (inp) {
          inp.value = '';
          inp.focus();
        }
        resGrid.querySelectorAll('.plaque-name-chip').forEach(c => c.classList.remove('active'));
        SFX.uiPop();
        return;
      }
      const pickChip = e.target?.closest?.('.plaque-name-chip[data-pick-name]');
      if (pickChip) {
        const picked = pickChip.dataset.pickName || '';
        const inp = $('endless-hall-name-input');
        if (inp) inp.value = picked;
        resGrid.querySelectorAll('.plaque-name-chip').forEach(c => {
          c.classList.toggle('active', c.dataset.pickName === picked);
        });
        SFX.uiPop();
        return;
      }
      if (e.target?.closest?.('#btn-res-hall-toggle')) {
        SFX.uiPop();
        toggleResultMiniHall();
        return;
      }
      const chip = e.target?.closest?.('.wrong-chip.speakable');
      if (chip && (chip.dataset.speechZh || chip.dataset.word)) {
        unlockAudio();
        SFX.uiPop();
        if (chip.dataset.speechZh) speakZh(chip.dataset.speechZh);
        else speakWord(chip.dataset.word);
      }
    });
    resGrid.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target?.id === 'endless-hall-name-input') {
        e.preventDefault();
        unlockAudio();
        commitEndlessHallFromResult(e.target.value);
      }
    });
  }
}

function wireTeacherTabs() {
  // Teacher tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      ['words', 'policy', 'heroes', 'roster'].forEach(t => $('tab-' + t).classList.toggle('hidden', t !== btn.dataset.tab));
    };
  });

  $('btn-reset-hero-stats').onclick = () => {
    ctx.state.heroStats = {};
    saveState();
    renderHeroBalanceTab();
    showToast('↺ 已恢復全部英雄預設數值');
  };
}

function wireWordbankEditor() {
  // Word bank editor actions
  $('ed-wb-raw').addEventListener('input', renderEditorPreview);

  $('btn-new-wb').onclick = () => {
    const { state } = ctx;
    const customCount = state.wordbanks.filter(w => !w.builtin).length;
    const wb = {
      id: 'wb-custom-' + Date.now(),
      name: `我的題庫 ${customCount + 1}`,
      grade: '自訂',
      builtin: false,
      words: [
        { en: 'adventure', zh: '冒險', star: true },
        { en: 'courage', zh: '勇氣', star: false },
        { en: 'champion', zh: '冠軍', star: false },
        { en: 'victory', zh: '勝利', star: false }
      ]
    };
    state.wordbanks.unshift(wb);
    if (!state.selectedWbIds.includes(wb.id)) state.selectedWbIds.push(wb.id);
    ctx.editingWbId = wb.id;
    if (ctx.teacherGradeFilter !== '全部' && ctx.teacherGradeFilter !== '自訂') {
      ctx.teacherGradeFilter = '自訂';
    }
    saveState();
    renderTeacherView();
    showToast('📝 已新增題庫，可直接貼上 Excel 單字');
  };

  $('btn-dup-wb').onclick = () => {
    const { state } = ctx;
    const src = state.wordbanks.find(w => w.id === ctx.editingWbId);
    if (!src) return;
    const copy = {
      id: 'wb-custom-' + Date.now(),
      name: `${src.name} 副本`,
      grade: src.grade,
      builtin: false,
      words: structuredClone(src.words)
    };
    state.wordbanks.unshift(copy);
    ctx.editingWbId = copy.id;
    saveState();
    renderTeacherView();
    showToast('📄 已複製題庫');
  };

  $('btn-save-wb').onclick = () => {
    const { state } = ctx;
    const wb = state.wordbanks.find(w => w.id === ctx.editingWbId);
    if (!wb || wb.builtin) return;
    const parsed = parseWordLines($('ed-wb-raw').value);
    if (parsed.length < 4) {
      showToast('⚠️ 至少需 4 個單字才能儲存');
      return;
    }
    wb.name = $('ed-wb-name').value.trim() || '未命名題庫';
    wb.grade = $('ed-wb-grade').value;
    wb.words = parsed;
    if (!state.selectedWbIds.includes(wb.id)) state.selectedWbIds.push(wb.id);
    saveState();
    renderTeacherWordbanks();
    showToast(`💾 已儲存「${wb.name}」（${parsed.length} 字）`);
  };

  $('btn-del-wb').onclick = () => {
    const { state } = ctx;
    const idx = state.wordbanks.findIndex(w => w.id === ctx.editingWbId);
    if (idx < 0 || state.wordbanks[idx].builtin) return;
    if (!confirm(`確定要刪除題庫「${state.wordbanks[idx].name}」嗎？此動作無法復原。`)) return;
    const removedId = state.wordbanks[idx].id;
    state.wordbanks.splice(idx, 1);
    ctx.editingWbId = state.wordbanks[0].id;
    state.selectedWbIds = state.selectedWbIds.filter(id => id !== removedId);
    if (!state.selectedWbIds.length) state.selectedWbIds = [state.wordbanks[0].id];
    saveState();
    renderTeacherView();
    showToast('🗑️ 已刪除題庫');
  };
}

function wireRosterActions() {
  // Roster actions
  $('btn-save-roster').onclick = () => {
    const names = $('ed-roster-raw').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    ctx.state.roster = names;
    saveState();
    renderRosterTab();
    showToast(`🏅 已更新班級名單（共 ${names.length} 位）`);
  };

  $('btn-export-csv').onclick = exportCsvReport;

  $('btn-clear-stats').onclick = () => {
    if (!confirm('確定要清除所有學生的學習統計與錯字紀錄嗎？此動作無法復原（建議先匯出 Excel 報表）。')) return;
    ctx.state.studentStats = {};
    ctx.state.weakWords = {};
    ctx.state.selectedWbIds = ctx.state.selectedWbIds.filter(id => id !== WEAK_WB_ID);
    if (!ctx.state.selectedWbIds.length && ctx.state.wordbanks.length) {
      ctx.state.selectedWbIds = [ctx.state.wordbanks[0].id];
    }
    saveState();
    renderRosterTab();
    showToast('🗑️ 已重置所有學習統計與錯字紀錄');
  };
}

function wireBackupImportExport() {
  // Bundle export / import
  $('btn-export-bundle').onclick = () => {
    const { state } = ctx;
    const bundle = {
      version: 3,
      exportedAt: new Date().toISOString(),
      wordbanks: state.wordbanks.filter(w => !w.builtin),
      policy: state.policy,
      heroStats: state.heroStats,
      roster: state.roster,
      studentStats: state.studentStats,
      weakWords: state.weakWords,
      endlessHall: state.endlessHall,
      endlessCheckpoints: state.endlessCheckpoints
    };
    downloadFile('言靈決鬥場_題庫與設定備份.json', JSON.stringify(bundle, null, 2), 'application/json');
    showToast('📦 已匯出備份檔');
  };

  $('btn-import-bundle').onclick = () => $('file-import-bundle').click();
  $('file-import-bundle').onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const { state } = ctx;
        if (Array.isArray(data.wordbanks)) {
          const builtins = state.wordbanks.filter(w => w.builtin);
          const importedCustom = sanitizeCustomWordbanks(data.wordbanks);
          state.wordbanks = [...importedCustom, ...builtins];
          // Reconcile selectedWbIds & editingWbId so dangling IDs never break battle launch or editor
          state.selectedWbIds = state.selectedWbIds.filter(id => state.wordbanks.some(w => w.id === id));
          if (!state.selectedWbIds.length) state.selectedWbIds = [state.wordbanks[0].id];
          if (!state.wordbanks.some(w => w.id === ctx.editingWbId)) {
            ctx.editingWbId = state.wordbanks[0].id;
          }
        }
        if (data.policy && typeof data.policy === 'object') {
          state.policy = sanitizePolicy(data.policy);
        }
        if (data.heroStats && typeof data.heroStats === 'object') state.heroStats = data.heroStats;
        if (Array.isArray(data.roster)) state.roster = data.roster.map(s => String(s).trim()).filter(Boolean);
        if (data.studentStats && typeof data.studentStats === 'object') state.studentStats = data.studentStats;
        if (data.weakWords && typeof data.weakWords === 'object') state.weakWords = data.weakWords;
        if (data.endlessHall && typeof data.endlessHall === 'object') state.endlessHall = sanitizeEndlessHall(data.endlessHall);
        if (data.endlessCheckpoints && typeof data.endlessCheckpoints === 'object') state.endlessCheckpoints = sanitizeEndlessCheckpoints(data.endlessCheckpoints);
        ctx._homeShowcaseDirty = true;
        saveState();
        applyThemeAndSoundUI();
        renderTeacherView();
        showToast('✨ 已匯入備份檔');
      } catch (err) {
        showToast('⚠️ 匯入失敗：檔案格式不正確');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };
}

function wirePinModal() {
  // PIN verify modal
  $('btn-pin-cancel').onclick = () => $('modal-pin').classList.add('hidden');
  $('btn-pin-ok').onclick = () => {
    if ($('pin-verify-input').value === (ctx.state.policy.pinCode || '1234')) {
      $('modal-pin').classList.add('hidden');
      showView('teacher');
    } else {
      showToast('🚫 密碼錯誤，請重新輸入！');
      $('pin-verify-input').value = '';
    }
  };
  $('pin-verify-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('btn-pin-ok').click();
  });
}

function wireEvents() {
  wireWindowGuards();
  wireKeyboardControls();
  wireTopbarAndToggles();
  wireSetupInputs();
  wireBattleControls();
  wireResultModal();
  wireTeacherTabs();
  wireWordbankEditor();
  wireRosterActions();
  wireBackupImportExport();
  wirePinModal();
}

export function init() {
  hydrateUiIcons(document.body);
  wireEvents();
  applyThemeAndSoundUI();
  renderHomeShowcase();
  showView('home');
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
