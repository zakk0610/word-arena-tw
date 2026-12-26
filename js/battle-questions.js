/* ================= BATTLE SHUFFLE BAG & QUESTION RENDERING ================= */
import { generateMathQuestion, generateZhuyinQuestion, generateClockQuestion, renderClockSvg } from './wordbanks.js';
import { pickSmartDistractors, buildClozeQuestion } from './distractors.js';
import { ctx, getEffectiveTimeLimit, isAudioQuestion, isListenQType } from './state.js';
import { SFX, speakWord, speakZh } from './audio.js';
import { spawnFloatText } from './vfx.js';
import { $, escapeHtml, shuffle } from './ui.js';
import { setUiText } from './ui-icons.js';
import { scheduleBattleTimer, cancelTimerEntry } from './battle-timers.js';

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
  if (w.isZhuyin) return generateZhuyinQuestion(w.en);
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
  if (qt === 'zh2en' || isListenQType(qt)) return 'time2clock';
  // Default ('en2zh') & 'mix': alternate cleanly starting with 數位時間顯示題目 (time2clock) -> 看時鐘選時間 (clock2time)
  const turn = pl ? (pl._clockTurn = (pl._clockTurn || 0) + 1) : 1;
  return turn % 2 === 1 ? 'time2clock' : 'clock2time';
}

export function syncPlayerTimerDom(pl) {
  if (!pl) return;
  const tEl = $('timer-text-p' + pl.side);
  const bEl = $('timer-bar-p' + pl.side);
  const txt = pl.timeLimit > 0 ? Math.max(0, pl.timeLeft).toFixed(1) + 's' : '不限時';
  const ratio = pl.timeLimit > 0 ? Math.max(0, Math.min(1, pl.timeLeft / pl.timeLimit)) : 1;
  const cls = pl.timeLimit > 0
    ? ('timer-bar' + (ratio < 0.28 ? ' danger' : (ratio < 0.55 ? ' warn' : '')))
    : 'timer-bar-unlimited';
  if (tEl && pl._lastTimerTxt !== txt) {
    tEl.textContent = txt;
    pl._lastTimerTxt = txt;
  }
  if (bEl) {
    bEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (pl._lastTimerCls !== cls) {
      bEl.className = pl.timeLimit > 0 ? cls : 'timer-bar';
      pl._lastTimerCls = cls;
    }
  }
}

function resetQuestionTimer(battle, pl) {
  const stage = battle ? (battle.turnSpeedStage || 0) : 0;
  const audio = isAudioQuestion(pl.currentQ, ctx.state.policy.qType);
  pl.timeLimit = getEffectiveTimeLimit(pl.baseTimeLimit, pl.bonusTime, stage, audio);
  pl.timeLeft = pl.timeLimit;
  pl.qStartTime = performance.now();
  pl.lockUntil = 0;
  pl.activePointerId = null;
  syncPlayerTimerDom(pl);
}

export function clearMistVeil(battle = ctx.battle, showCue = false) {
  if (battle?.timers) {
    for (const entry of [...battle.timers]) {
      if (entry.key === 'mist-veil') cancelTimerEntry(battle, entry);
    }
  }
  const grid = $('options-p1');
  const wasVeiled = !!(battle?.solo?.mistVeiled || grid?.classList?.contains('mist-veiled'));
  if (battle?.solo) battle.solo.mistVeiled = false;
  if (grid) grid.classList.remove('mist-veiled');
  if (showCue && wasVeiled && battle && !battle.ended) {
    spawnFloatText(1, '💨 迷霧消散', '#bae6fd', -18);
  }
  return wasVeiled;
}

export function speakQuestionPrompt(side, opts = {}) {
  const battle = ctx.battle;
  const q = battle?.players?.[side]?.currentQ;
  if (!q) return false;
  const { manual = false, coalesceMs = 0 } = opts;
  const speechOpts = coalesceMs > 0 ? { coalesceMs } : {};

  if (manual) {
    if (side === 1 && battle?.solo?.specialtyId === 'mist_veil') {
      clearMistVeil(battle, true);
    }
    if ((q.isMath || q.isClock) && q.speechZh) {
      speakZh(q.speechZh, speechOpts);
      return true;
    }
    if (q.word?.en) {
      speakWord(q.word.en, speechOpts);
      return true;
    }
    return false;
  }

  if (!battle.active || battle.paused || battle.ended || battle.superFreeze) return false;
  const { policy } = ctx.state;
  const isHumanSide = side === 1 || (policy.playMode !== 'ai' && policy.playMode !== 'solo' && policy.playMode !== 'endless');
  if (!isHumanSide) return false;
  if (policy.playMode === 'turn' && battle.turnSide !== side) return false;

  const isListenMode = isListenQType(policy.qType);
  if (q.isClock && q.clockDir === 'time2clock' && (policy.autoTts || isListenMode) && q.speechZh) {
    speakZh(q.speechZh, speechOpts);
    return true;
  }
  if (q.isMath && (isListenMode || q.isZhuyin) && q.speechZh) {
    speakZh(q.speechZh, speechOpts);
    return true;
  }
  if (!q.isMath && !q.isClock && (isListenQType(q.dir) || (q.dir === 'en2zh' && policy.autoTts)) && q.word?.en) {
    speakWord(q.word.en, speechOpts);
    return true;
  }
  return false;
}

export function syncSoloQuizHeader() {
  const battle = ctx.battle;
  const isSolo = !!(battle && battle.solo);
  const hintBtn = $('btn-solo-hint');
  const bossPill = $('boss-charge-p1');

  if (bossPill) {
    const showCharge = !!(isSolo && battle.solo.bossCharged);
    bossPill.classList.toggle('hidden', !showCharge);
    if (showCharge) {
      const stageCfg = battle.solo.isEndless ? battle.solo.currentFloorCfg : battle.solo.lineup[battle.solo.stageIdx];
      const isCyber = battle.artStyle === 'style2';
      if (stageCfg?.boss) {
        setUiText(bossPill, stageCfg.isHiddenDragon
          ? (isCyber ? '⚡ 機神蓄力 · 答對斷招！' : '⚡ 龍王蓄力 · 答對斷招！')
          : '⚡ 魔王蓄力 · 答對斷招！');
      } else {
        const mut = stageCfg?.mutation;
        const prefix = mut ? (isCyber ? mut.prefix2 : mut.prefix1) : (isCyber ? '超載' : '雷煞');
        setUiText(bossPill, `⚡ ${prefix}蓄力 · 答對斷招！`);
      }
    }
  }
  const cloneBtn = $('btn-clone-toggle');
  if (cloneBtn) {
    const showClone = !!(
      isSolo
      && battle.solo.isEndless
      && !battle.solo.isDrill
      && battle.solo.clone?.active
      && !battle.solo.clone.decoyCleared
      && !battle.solo.stageAdvancing
      && (battle.players?.[2]?.hp || 0) > 0
    );
    cloneBtn.classList.toggle('hidden', !showClone);
    if (showClone) {
      const canToggle = battle.active
        && !battle.paused
        && !battle.ended
        && !battle.superFreeze
        && !battle.solo.awaitingContinue
        && !battle.solo.stageAdvancing
        && !battle.solo.awaitingBlessing;
      cloneBtn.disabled = !canToggle;
    }
  }
  if (hintBtn) {
    hintBtn.classList.toggle('hidden', !isSolo);
    if (isSolo) {
      const q = battle.players[1]?.currentQ;
      const canUse = battle.active
        && !battle.paused
        && !battle.ended
        && !battle.superFreeze
        && !battle.solo.awaitingContinue
        && !battle.solo.stageAdvancing
        && !battle.solo.awaitingBlessing
        && battle.solo.hintsLeft > 0
        && q
        && !q.answered
        && !q.hintUsed
        && Array.isArray(q.choices)
        && q.choices.length >= 4;
      setUiText(hintBtn, `💡 提示 ×${battle.solo.hintsLeft}`);
      hintBtn.disabled = !canUse;
    }
  }
  if (isSolo && $('qlabel-p1')) {
    if (battle.solo.isDrill) {
      $('qlabel-p1').textContent = '';
    } else if (battle.solo.seenWords && battle.solo.seenWords.size > 0) {
      setUiText($('qlabel-p1'), `📘 已練 ${battle.solo.seenWords.size} 題`);
    } else {
      $('qlabel-p1').textContent = '';
    }
  }
}

export function useSoloHint() {
  const battle = ctx.battle;
  if (!battle || !battle.solo || !battle.active || battle.paused || battle.ended || battle.superFreeze) return false;
  if (battle.solo.awaitingContinue || battle.solo.stageAdvancing || battle.solo.awaitingBlessing || battle.solo.hintsLeft <= 0) return false;
  const pl = battle.players[1];
  const q = pl?.currentQ;
  if (!q || q.answered || q.hintUsed || !Array.isArray(q.choices) || q.choices.length < 4) return false;

  if (battle.solo.specialtyId === 'mist_veil') {
    clearMistVeil(battle, true);
  }

  const wrongIdxs = [];
  for (let i = 0; i < q.choices.length; i++) {
    if (i !== q.correctIdx) wrongIdxs.push(i);
  }
  shuffle(wrongIdxs);
  const toElim = new Set(wrongIdxs.slice(0, 2));
  const grid = $('options-p1');
  if (grid) {
    grid.querySelectorAll('.opt-btn').forEach((btn, idx) => {
      if (toElim.has(idx)) {
        btn.classList.add('opt-eliminated');
        btn.disabled = true;
      }
    });
  }
  q.hintUsed = true;
  q.eliminated = toElim;
  battle.solo.hintsLeft = Math.max(0, battle.solo.hintsLeft - 1);
  SFX.uiPop();
  syncSoloQuizHeader();
  return true;
}

export function nextQuestion(side) {
  const battle = ctx.battle;
  if (!battle || battle.ended) return;
  const pl = battle.players[side];
  const wb = (battle.wbs && battle.wbs[side]) || battle.wb;
  pl.qCount++;
  let isGolden = false;

  // 單人錯字特訓收尾關：只抽尚未答對的錯字，干擾項從原題庫補足
  if (side === 1 && battle.solo?.isDrill && battle.solo.drillRemaining.length > 0) {
    const rem = battle.solo.drillRemaining;
    let pickIdx = 0;
    if (rem.length > 1 && pl.currentQ?.word?.en && rem[0].en === pl.currentQ.word.en) {
      pickIdx = 1;
    }
    const word = rem[pickIdx];
    if (word.isMath) {
      const mq = rebuildMathReviewQuestion(word);
      pl.currentQ = { ...mq, dir: 'math', isReview: true, isGolden: false };
      resetQuestionTimer(battle, pl);
      renderQuestion(side);
      return;
    }
    if (word.isClock) {
      const cq = generateClockQuestion(word.clockDir || resolveClockDir(pl), word, word.clockMode || (word.minute % 30 !== 0 ? 'k5' : 'k30'));
      pl.currentQ = { ...cq, dir: cq.clockDir, isReview: true, isGolden: false };
      resetQuestionTimer(battle, pl);
      renderQuestion(side);
      return;
    }
    buildAndRenderWordQuestion(pl, wb, side, word, true, false);
    return;
  }

  // #6 錯題再考：至少間隔 2 題後以高回饋「錯題再考」回歸
  const readyReviewIdx = ctx.state.policy.wrongReview
    ? pl.reviewQueue.findIndex(item => pl.qCount >= item.readyAtQ)
    : -1;

  if (readyReviewIdx !== -1) {
    const item = pl.reviewQueue.splice(readyReviewIdx, 1)[0];
    if (item.word && item.word.isMath) {
      const mq = rebuildMathReviewQuestion(item.word);
      pl.currentQ = { ...mq, dir: 'math', isReview: true, isGolden: false };
      resetQuestionTimer(battle, pl);
      renderQuestion(side);
      return;
    }
    if (item.word && item.word.isClock) {
      const cq = generateClockQuestion(item.word.clockDir || resolveClockDir(pl), item.word, item.word.clockMode || (item.word.minute % 30 !== 0 ? 'k5' : 'k30'));
      pl.currentQ = { ...cq, dir: cq.clockDir, isReview: true, isGolden: false };
      resetQuestionTimer(battle, pl);
      renderQuestion(side);
      return;
    }
    const word = item.word;
    buildAndRenderWordQuestion(pl, wb, side, word, true, false, item.origDir || null);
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
    resetQuestionTimer(battle, pl);
    renderQuestion(side);
    return;
  }
  roll -= mathW;

  if (clockW > 0 && (roll < clockW || !canWord)) {
    const mode = wb.clockModes[Math.floor(Math.random() * wb.clockModes.length)];
    const cq = generateClockQuestion(resolveClockDir(pl), null, mode);
    pl.currentQ = { ...cq, dir: cq.clockDir, isReview: false, isGolden };
    resetQuestionTimer(battle, pl);
    renderQuestion(side);
    return;
  }

  const word = drawWordFromBag(pl, wb, isGolden);
  buildAndRenderWordQuestion(pl, wb, side, word, false, isGolden);
}

export function revealClozeBlank(side, q) {
  if (!q?.isCloze) return;
  const blankEl = $('prompt-p' + side)?.querySelector?.('.cloze-blank');
  const ans = q.choices?.[q.correctIdx]?.en;
  if (blankEl && ans) {
    blankEl.textContent = ans;
    blankEl.classList.add('revealed');
  }
}

function buildAndRenderWordQuestion(pl, wb, side, word, isReview, isGolden, forcedDir = null) {
  let dir = forcedDir || ctx.state.policy.qType;
  if (dir === 'mix') {
    const isPicWord = word._wbKind === 'picture';
    const dirs = isPicWord
      ? ['en2zh', 'zh2en', 'listen', 'listen2en']
      : ['en2zh', 'zh2en', 'listen', 'listen2en', 'cloze'];
    dir = dirs[Math.floor(Math.random() * dirs.length)];
  }

  if (dir === 'cloze') {
    const cloze = buildClozeQuestion(word, { avoidStart: word._wbKind === 'picture' });
    if (cloze) {
      pl.currentQ = {
        word,
        dir: 'cloze',
        isPicture: !!word.icon,
        isCloze: true,
        clozeBefore: cloze.clozeBefore,
        clozeAfter: cloze.clozeAfter,
        clozeLen: cloze.clozeLen,
        isMath: false,
        isClock: false,
        isReview,
        isGolden,
        choices: cloze.choices,
        correctIdx: cloze.correctIdx
      };
      resetQuestionTimer(ctx.battle, pl);
      renderQuestion(side);
      return;
    }
    dir = 'zh2en';
  }

  const { choices, correctIdx, isPicture } = pickSmartDistractors(wb, word, dir, {
    isReview,
    isDrill: !!ctx.battle?.solo?.isDrill
  });

  pl.currentQ = {
    word,
    dir,
    isPicture,
    isMath: false,
    isClock: false,
    isReview,
    isGolden,
    choices,
    correctIdx
  };
  resetQuestionTimer(ctx.battle, pl);
  renderQuestion(side);
}

export function renderQuestion(side) {
  const battle = ctx.battle;
  if (!battle) return;
  const pl = battle.players[side];
  const q = pl?.currentQ;
  if (!q) return;
  const pEl = $('prompt-p' + side);
  const spEl = $('speak-p' + side);
  const sideBox = $('quiz-side-p' + side);
  const memEl = $('memory-card-p' + side);
  if (memEl) {
    memEl.classList.add('hidden');
    memEl.classList.remove('solo-interactive');
  }

  sideBox?.classList.toggle('golden-mode', !!q.isGolden);
  const showReviewBadge = !!q.isReview && !(battle.solo?.isDrill);
  sideBox?.classList.toggle('revenge-mode', showReviewBadge);
  $('review-p' + side)?.classList.toggle('hidden', !showReviewBadge);
  $('golden-p' + side)?.classList.toggle('hidden', !q.isGolden);

  if (pEl) {
    pEl.className = 'prompt-word';
    if (q.isClock) {
      if (q.clockDir === 'clock2time') {
        pEl.innerHTML = renderClockSvg(q.word.hour, q.word.minute);
        pEl.classList.add('prompt-clock');
        spEl?.classList.remove('hidden');
      } else {
        pEl.innerHTML = `<span class="clock-digital-badge">${escapeHtml(q.word.timeStr)}</span>`;
        pEl.classList.add('prompt-clock-time');
        spEl?.classList.remove('hidden');
      }
    } else if (q.isMath) {
      pEl.textContent = q.prompt;
      pEl.classList.add(q.promptStyle === 'count' ? 'prompt-count' : 'prompt-math');
      if (q.isZhuyin) pEl.classList.add('prompt-zhuyin');
      spEl?.classList.toggle('hidden', !q.speechZh);
    } else if (q.dir === 'cloze') {
      const usePicHint = !!q.word.icon && q.word._wbKind === 'picture';
      const hintHtml = usePicHint
        ? `<span class="prompt-cloze-icon">${escapeHtml(q.word.icon)}</span>`
        : `<span class="prompt-cloze-zh">${escapeHtml(q.word.zh)}</span>`;
      const len = q.clozeLen || 2;
      const blanks = '_'.repeat(len);
      pEl.innerHTML = `${hintHtml}<span class="prompt-cloze-en">${escapeHtml(q.clozeBefore)}<span class="cloze-blank cloze-len-${len}">${blanks}</span>${escapeHtml(q.clozeAfter)}</span>`;
      pEl.classList.add('prompt-cloze');
      if (String(q.word.en || '').length >= 14) pEl.classList.add('prompt-cloze-long');
      spEl?.classList.remove('hidden');
    } else if (q.dir === 'listen2en') {
      setUiText(pEl, '🎧 聽發音選英文');
      spEl?.classList.remove('hidden');
    } else if (q.isPicture && q.dir === 'zh2en') {
      pEl.textContent = q.word.icon;
      pEl.classList.add('prompt-emoji');
      spEl?.classList.add('hidden');
    } else if (q.isPicture) {
      if (q.dir === 'listen') setUiText(pEl, '🎧 聽發音選圖片');
      else pEl.textContent = q.word.en;
      spEl?.classList.remove('hidden');
    } else if (q.dir === 'en2zh') {
      pEl.textContent = q.word.en;
      spEl?.classList.remove('hidden');
    } else if (q.dir === 'zh2en') {
      pEl.textContent = q.word.zh;
      spEl?.classList.add('hidden');
    } else {
      setUiText(pEl, '🎧 聽發音選中文');
      spEl?.classList.remove('hidden');
    }
  }

  // Turn- & superFreeze-aware auto-TTS (skips off-turn renders in 2P turn mode)
  speakQuestionPrompt(side);

  const keys = side === 1 ? ['A', 'S', 'D', 'F'] : ['J', 'K', 'L', ';'];
  const grid = $('options-p' + side);
  if (grid) {
    const showEmojiOpt = !q.isMath && !q.isClock && q.isPicture && q.dir !== 'zh2en' && q.dir !== 'listen2en' && q.dir !== 'cloze';
    const count = q.choices.length;
    const existing = Array.from(grid.children || []);
    const canReuse = existing.length === count && existing.every(el => el.classList?.contains('opt-btn'));
    let buttons = existing;
    if (!canReuse) {
      grid.innerHTML = '';
      buttons = [];
      for (let i = 0; i < count; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt-btn';
        grid.appendChild(btn);
        buttons.push(btn);
      }
    }

    // Reuse button DOM nodes in place (delegated touchstart/pointerdown on #quiz-deck avoids mid-touch teardown)
    q.choices.forEach((choice, idx) => {
      const btn = buttons[idx];
      let extraCls = '';
      let textLabel = '';
      if (q.isClock) extraCls = q.clockDir === 'time2clock' ? ' opt-clock' : ' opt-clock-text';
      else if (q.isMath) extraCls = ' opt-math';
      else if (showEmojiOpt) extraCls = ' opt-emoji';
      else if (q.dir === 'cloze') {
        textLabel = choice.en;
        extraCls = ' opt-cloze';
      } else {
        textLabel = (q.dir === 'zh2en' || q.dir === 'listen2en') ? choice.en : choice.zh;
        extraCls = ` opt-text opt-len-${getOptionLengthTier(textLabel)}`;
      }
      btn.disabled = false;
      btn.className = 'opt-btn' + extraCls;
      btn.dataset.side = String(side);
      btn.dataset.idx = String(idx);

      if (q.isClock && q.clockDir === 'time2clock') {
        btn.innerHTML = `<span class="opt-key">${keys[idx]}</span>${renderClockSvg(choice.hour, choice.minute)}`;
        btn.setAttribute('aria-label', choice.zh);
      } else if (q.isClock) {
        btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-clock-time">${escapeHtml(choice.timeStr)}</span>`;
        btn.setAttribute('aria-label', choice.zh);
      } else if (q.isMath) {
        btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-math-num">${escapeHtml(choice.zh)}</span>`;
        btn.removeAttribute?.('aria-label');
      } else if (showEmojiOpt) {
        btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-emoji-icon">${escapeHtml(choice.icon)}</span>`;
        btn.setAttribute('aria-label', choice.en);
      } else if (q.dir === 'cloze') {
        btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-cloze-chunk">${escapeHtml(textLabel)}</span>`;
        btn.removeAttribute?.('aria-label');
      } else {
        btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span class="opt-label">${escapeHtml(textLabel)}</span>`;
        btn.removeAttribute?.('aria-label');
      }
    });
  }

  if (side === 1) {
    clearMistVeil(battle, false);
    if (
      battle.solo?.isEndless
      && !battle.solo.isDrill
      && battle.solo.specialtyId === 'mist_veil'
      && q
      && !q.isClock
      && q.dir !== 'zh2en'
      && !(q.isMath && !q.speechZh)
      && !q.answered
    ) {
      scheduleBattleTimer(() => {
        const curB = ctx.battle;
        const curQ = curB?.players?.[1]?.currentQ;
        if (
          !curB
          || curB.ended
          || curB.paused
          || curB.superFreeze
          || curB.solo?.awaitingContinue
          || curB.solo?.stageAdvancing
          || curB.solo?.awaitingBlessing
          || !curQ
          || curQ !== q
          || curQ.answered
        ) return;
        curB.solo.mistVeiled = true;
        $('options-p1')?.classList.add('mist-veiled');
      }, 4000, { key: 'mist-veil' });
    }
    syncSoloQuizHeader();
  }
}

// Classify quiz option text into short / med / long tiers by visual em width (CJK=1.0, ASCII=0.58, space=0.30)
export function getOptionLengthTier(label) {
  const s = String(label || '').trim();
  let em = 0;
  for (const ch of s) {
    if (ch === ' ') em += 0.3;
    else if (ch.charCodeAt(0) > 0x7f) em += 1.0;
    else em += 0.58;
  }
  if (em <= 4.2) return 'short';
  if (em <= 7.0) return 'med';
  return 'long';
}


