/* ================= SETUP & HERO SELECT UI ================= */
import { getHero, getHeroes, renderHeroPortraitSvg } from './heroes.js';
import { WORDBANK_TAGS, formatWordbankBadge, formatWordbankMeta } from './wordbanks.js';
import { getStageTheme, getStageSceneSvg } from './stages.js';
import {
  ctx,
  AI_TIERS,
  SOLO_STAGES,
  buildWeakWordbank,
  isZakkName,
  saveState,
  getHeroStats,
  getSelectedWb,
  filterWordbanks,
  sanitizeEndlessStartFloor,
  getStudentProgression,
  getEndlessHallSnapshot,
  getEndlessCheckpoint
} from './state.js';
import { unlockAudio, SFX, BGM } from './audio.js';
import { $, escapeHtml, showToast, syncPillGroup } from './ui-core.js';
import { renderUiIcon, iconizeHtml, setUiText } from './ui-icons.js';

/* ================= SETUP VIEW ================= */
export function renderSetupView() {
  const { state } = ctx;
  const allWbs = state.wordbanks;
  const weakWb = buildWeakWordbank(state.weakWords);
  const isSoloMode = state.policy.playMode === 'solo';
  const isEndlessMode = state.policy.playMode === 'endless';
  const isSoloLike = isSoloMode || isEndlessMode;
  const isAiMode = state.policy.playMode === 'ai';
  const isSinglePlayer = isSoloLike || isAiMode;
  const isSplit = !isSinglePlayer && !!state.policy.splitWb;
  if (!Array.isArray(state.selectedWbIdsP2) || !state.selectedWbIdsP2.length) {
    state.selectedWbIdsP2 = allWbs.some(w => w.id === 'wb-math-k') ? ['wb-math-k'] : [allWbs[0].id];
  }

  const splitBtn = $('btn-split-wb');
  if (splitBtn) {
    splitBtn.classList.toggle('hidden', isSinglePlayer);
    splitBtn.classList.toggle('btn-split-active', isSplit);
    setUiText(splitBtn, isSplit ? '👨‍👩‍👧‍👦 左右分開：開' : '👨‍👩‍👧‍👦 左右分開選題');
    splitBtn.onclick = () => {
      state.policy.splitWb = !state.policy.splitWb;
      ctx.editingSplitSide = 1;
      saveState();
      SFX.uiPop();
      renderSetupView();
      showToast(state.policy.splitWb
        ? '👨‍👩‍👧‍👦 已開啟左右分開選題'
        : '已切回共用題庫');
    };
  }

  const splitTabs = $('split-wb-tabs');
  const wb1 = getSelectedWb(state.selectedWbIds);
  const wb2 = getSelectedWb(state.selectedWbIdsP2);
  const fmtWbShort = (m) => {
    if (!m.count) return '未選';
    if (m.count === 1) return m.name.replace(/（.*?）/g, '');
    return `${m.count} 個題庫`;
  };
  if (splitTabs) {
    splitTabs.classList.toggle('hidden', !isSplit);
    const tab1 = $('btn-split-tab-p1');
    const tab2 = $('btn-split-tab-p2');
    if (tab1) {
      tab1.classList.toggle('active', ctx.editingSplitSide !== 2);
      setUiText(tab1, `🔥 1P：${fmtWbShort(wb1)}`);
      tab1.onclick = () => { ctx.editingSplitSide = 1; SFX.uiPop(); renderSetupView(); };
    }
    if (tab2) {
      tab2.classList.toggle('active', ctx.editingSplitSide === 2);
      setUiText(tab2, `❄️ 2P：${fmtWbShort(wb2)}`);
      tab2.onclick = () => { ctx.editingSplitSide = 2; SFX.uiPop(); renderSetupView(); };
    }
  }

  const activeSide = isSplit ? (ctx.editingSplitSide === 2 ? 2 : 1) : 1;
  const activeIds = activeSide === 2 ? state.selectedWbIdsP2 : state.selectedWbIds;
  const merged = activeSide === 2 ? wb2 : wb1;

  const fmtSummary = (m) => {
    if (!m.count) return '⚠️ 請至少選 1 個題庫';
    if (m.isClockOnly) return `已選 ${m.count} 個時鐘題庫 · 隨機出題`;
    if (m.isZhuyinOnly) return `已選 ${m.count} 個注音題庫 · 隨機出題`;
    if (m.isMathOnly && !m.hasZhuyin) return `已選 ${m.count} 個數學題庫 · 隨機出題`;
    const extras = [];
    if (m.hasMath) extras.push('數學');
    if (m.hasZhuyin) extras.push('注音');
    if (m.clockModes && m.clockModes.length) extras.push('時鐘');
    if (m.isDynamicOnly) return `已選 ${m.count} 個${extras.join('＋')}題庫 · 隨機出題`;
    const extraNote = extras.length ? ` ＋ ${extras.join('／')}` : '';
    return `已選 ${m.count} 個題庫 · 共 ${m.words.length} 字${extraNote}`;
  };
  setUiText($('setup-wb-summary'), fmtSummary(merged));

  const hasCustom = allWbs.some(wb => !wb.builtin);
  const tagList = hasCustom ? [...WORDBANK_TAGS, '自訂'] : WORDBANK_TAGS;
  if (!tagList.includes(ctx.setupGradeFilter)) ctx.setupGradeFilter = '全部';
  const tagsEl = $('setup-wb-tags');
  if (tagsEl) {
    tagsEl.innerHTML = '';
    tagList.forEach(tag => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill' + (ctx.setupGradeFilter === tag ? ' active' : '');
      btn.dataset.tag = tag;
      btn.textContent = tag;
      btn.onclick = () => {
        ctx.setupGradeFilter = tag;
        SFX.uiPop();
        renderSetupView();
      };
      tagsEl.appendChild(btn);
    });
  }

  const visibleWbs = filterWordbanks(ctx.setupGradeFilter);
  const allVisibleSelected = visibleWbs.length > 0 && visibleWbs.every(wb => activeIds.includes(wb.id));
  const selectAllBtn = $('btn-wb-select-all');
  setUiText(selectAllBtn, allVisibleSelected ? '☐ 取消全選' : '☑️ 全選');

  selectAllBtn.onclick = () => {
    if (!visibleWbs.length) return;
    const visibleIds = new Set(visibleWbs.map(w => w.id));
    const nextIds = allVisibleSelected
      ? activeIds.filter(id => !visibleIds.has(id))
      : [...new Set([...activeIds, ...visibleIds])];
    if (activeSide === 2) state.selectedWbIdsP2 = nextIds;
    else state.selectedWbIds = nextIds;
    saveState();
    renderSetupView();
  };

  $('btn-wb-clear').onclick = () => {
    if (activeSide === 2) state.selectedWbIdsP2 = [];
    else state.selectedWbIds = [];
    saveState();
    renderSetupView();
  };

  // Word banks (Direct 1-click multi-select; includes virtual weak-words bank under 全部 when >= 4 weak words exist)
  const displayWbs = (weakWb && ctx.setupGradeFilter === '全部') ? [weakWb, ...visibleWbs] : visibleWbs;
  const listEl = $('setup-wb-list');
  listEl.innerHTML = '';
  if (!displayWbs.length) {
    listEl.innerHTML = '<div style="padding:18px; text-align:center; color:var(--text-muted); font-size:13.5px;">此分類目前沒有題庫。</div>';
  } else {
    displayWbs.forEach(wb => {
      const isSel = activeIds.includes(wb.id);
      const btn = document.createElement('button');
      btn.className = 'wb-item' + (isSel ? ' selected' : '') + (wb.isWeakVirtual ? ' wb-weak-item' : '');
      const badge = formatWordbankBadge(wb, displayWbs, ctx.setupGradeFilter);
      const metaText = formatWordbankMeta(wb, { showBadge: !!badge, activeFilter: ctx.setupGradeFilter });
      btn.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          <span class="wb-check">${isSel ? '✓' : ''}</span>
          <div style="min-width:0;">
            <span class="wb-name">${iconizeHtml(wb.name)}</span>
            <span class="wb-meta">${iconizeHtml(metaText, { size: 'sm' })}</span>
          </div>
        </div>
        ${badge ? `<span class="badge">${escapeHtml(badge)}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        const idx = activeIds.indexOf(wb.id);
        if (idx >= 0) activeIds.splice(idx, 1);
        else activeIds.push(wb.id);
        saveState();
        renderSetupView();
      });
      listEl.appendChild(btn);
    });
  }

  // Pills
  const bgmTrackGroup = $('setup-bgm-track');
  if (bgmTrackGroup) {
    const isCyber = state.policy.artStyle === 'style2';
    const slotMap = isCyber
      ? { C: ['2C', '街頭碎拍'], B: ['2B', '霓虹疾走'], A: ['2A', '暗夜電音'] }
      : { C: ['1C', '元氣冒險'], B: ['1B', '史詩聖殿'], A: ['1A', '熱血格鬥'] };
    bgmTrackGroup.querySelectorAll('[data-bgm-slot]').forEach(btn => {
      const cfg = slotMap[btn.dataset.bgmSlot];
      if (cfg) {
        btn.dataset.val = cfg[0];
        btn.textContent = cfg[1];
      }
    });
  }
  syncPillGroup('setup-bgm-track', state.policy.bgmTrack || 'auto', (val) => {
    unlockAudio({ startPendingBgm: false });
    state.policy.bgmTrack = val || 'auto';
    saveState();
    renderSetupView();
    if (state.policy.bgmOn) BGM.previewTrack(state.policy.bgmTrack);
    SFX.uiPop();
  });
  syncPillGroup('setup-playmode', isSinglePlayer ? 'solo' : 'pvp', (val) => {
    if (val === 'solo') {
      if (!isSinglePlayer) ctx._lastPvpMode = state.policy.playMode;
      const lastSingle = ctx._lastSingleMode;
      state.policy.playMode = (lastSingle === 'ai' || lastSingle === 'endless') ? lastSingle : 'solo';
    } else {
      if (isSinglePlayer) ctx._lastSingleMode = state.policy.playMode;
      state.policy.playMode = ctx._lastPvpMode === 'turn' ? 'turn' : 'dual';
    }
    saveState();
    renderSetupView();
  });
  $('setup-turnmode-wrap')?.classList.toggle('hidden', isSinglePlayer);
  syncPillGroup('setup-turnmode', state.policy.playMode === 'turn' ? 'turn' : 'dual', (val) => {
    state.policy.playMode = val === 'turn' ? 'turn' : 'dual';
    ctx._lastPvpMode = state.policy.playMode;
    saveState();
    renderSetupView();
  });
  $('setup-solomode-wrap')?.classList.toggle('hidden', !isSinglePlayer);
  syncPillGroup('setup-solomode', isAiMode ? 'ai' : (isEndlessMode ? 'endless' : 'solo'), (val) => {
    state.policy.playMode = (val === 'ai' || val === 'endless') ? val : 'solo';
    ctx._lastSingleMode = state.policy.playMode;
    saveState();
    renderSetupView();
  });
  $('setup-ai-level-wrap').classList.toggle('hidden', !isAiMode);
  syncPillGroup('setup-ai-level', state.policy.aiLevel || 'normal', (val) => {
    state.policy.aiLevel = val;
    saveState();
    renderSetupView();
  });
  const startFloor = sanitizeEndlessStartFloor(state.policy.endlessStartFloor);
  $('setup-endless-floor-wrap')?.classList.toggle('hidden', !isEndlessMode);
  syncPillGroup('setup-endless-floor', String(startFloor), (val) => {
    state.policy.endlessStartFloor = sanitizeEndlessStartFloor(val);
    saveState();
    renderSetupView();
  });
  syncPillGroup('setup-qtype', state.policy.qType, (val) => {
    state.policy.qType = val;
    saveState();
  });
  const activeTimeVal = isSoloLike ? (state.policy.soloTimeLimit ?? 0) : state.policy.timeLimit;
  syncPillGroup('setup-time', String(activeTimeVal), (val) => {
    if (isSoloLike) state.policy.soloTimeLimit = Number(val);
    else state.policy.timeLimit = Number(val);
    saveState();
  });
  syncPillGroup('setup-hp', String(state.policy.maxHp), (val) => {
    state.policy.maxHp = Number(val);
    saveState();
    renderHeroStatsCard(1);
    renderHeroStatsCard(2);
    if (isSoloLike) renderSetupView();
  });

  const aiTier = AI_TIERS[state.policy.aiLevel] || AI_TIERS.normal;
  const modeNames = {
    dual: '雙人 · 同時搶答',
    ai: `單人 · ${aiTier.label} AI`,
    turn: '雙人 · 輪流作答',
    solo: '單人 · 三關闖關',
    endless: startFloor > 1 ? `單人 · 無限闖關 · 第 ${startFloor} 層起` : '單人 · 無限闖關'
  };
  $('policy-summary-badge').textContent = (modeNames[state.policy.playMode] || modeNames.dual) + (state.policy.wrongReview ? ' · 錯題再考' : '');

  // Player names & roster quick chips
  const namePh = state.policy.rosterEnabled
    ? '輸入名字或點座號（留空用英雄名）'
    : '輸入名字（留空用英雄名）';
  $('input-p1-name').value = state.p1Name;
  $('input-p1-name').placeholder = namePh;
  $('input-p2-name').value = isAiMode ? `${aiTier.label}級 AI` : state.p2Name;
  $('input-p2-name').placeholder = namePh;
  $('input-p2-name').disabled = isAiMode;
  setUiText($('p2-card-label'), isEndlessMode
    ? '♾️ 無限闖關情報'
    : (isSoloMode
        ? '🗺️ 闖關路線'
        : (isAiMode
            ? (state.policy.aiLevel === 'hard'
                ? '👹 AI 對手（魔王級）'
                : `🤖 AI 對手（${aiTier.label}級）`)
            : '❄️ 2P（右側）')));

  // Update P2 Setup card: Solo 3-stage / Endless preview vs AI/2P picker
  const p2Card = $('p2-player-card');
  const previewEl = $('ai-stage-preview');
  const soloRouteEl = $('solo-route-preview');
  const p2PickerBody = $('p2-picker-body');
  const randP2Btn = $('btn-rand-p2');
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  p2Card.classList.remove('ai-tier-easy', 'ai-tier-normal', 'ai-tier-hard', 'solo-route-card');
  if (randP2Btn) randP2Btn.classList.toggle('hidden', isSoloLike);
  if (p2PickerBody) p2PickerBody.classList.toggle('hidden', isSoloLike);

  if (isEndlessMode) {
    p2Card.classList.add('solo-route-card');
    if (previewEl) { previewEl.classList.add('hidden'); previewEl.innerHTML = ''; }
    renderEndlessSetupPanel();
  } else if (isSoloMode) {
    p2Card.classList.add('solo-route-card');
    if (previewEl) { previewEl.classList.add('hidden'); previewEl.innerHTML = ''; }
    if (soloRouteEl) {
      const hpScale = (state.policy.maxHp || 2000) / 2000;
      const rec = state.soloRecord || { clears: 0, bestStage: 0, wordsReviewed: 0 };
      const recLine = (rec.clears > 0 || rec.wordsReviewed > 0)
        ? `<div class="solo-record-pill">${renderUiIcon('trophy')} 通關 ${rec.clears} 次 · 累計練習 ${rec.wordsReviewed} 題</div>`
        : '';
      soloRouteEl.innerHTML = `
        <p class="solo-route-intro">答對出招、答錯看記憶卡再繼續，三關不重複出題！</p>
        ${recLine}
        <div class="solo-stage-list">
          ${SOLO_STAGES.map(st => {
            const cfg = getStageTheme(st.theme, artStyle);
            const scaledHp = Math.round(st.hp * hpScale);
            const icon = st.boss ? '👹' : (st.stage === 2 ? '🟡' : '🟢');
            const stageName = String(cfg.badge || '').replace(/^[^\u4e00-\u9fffA-Za-z0-9]+\s*/, '');
            const heading = st.boss && stageName.includes('魔王')
              ? `${icon} 第 3 關 · ${stageName}`
              : `${icon} ${st.label} · ${stageName}`;
            const desc = st.boss ? `${scaledHp} 血 · 魔王會蓄力` : `${scaledHp} 血 · 過關補血`;
            return `
              <div class="solo-stage-row${st.boss ? ' is-boss' : ''}">
                <div class="solo-stage-thumb">${getStageSceneSvg(st.theme, artStyle)}</div>
                <div class="solo-stage-info">
                  <strong>${iconizeHtml(heading)}</strong>
                  <span>${desc}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      soloRouteEl.classList.remove('hidden');
    }
  } else {
    if (soloRouteEl) { soloRouteEl.classList.add('hidden'); soloRouteEl.innerHTML = ''; }
    if (isAiMode) {
      const lvl = state.policy.aiLevel || 'normal';
      const themeKey = `ai-${lvl}`;
      const cfg = getStageTheme(themeKey, artStyle);
      p2Card.classList.add(`ai-tier-${lvl}`);
      previewEl.classList.remove('hidden');
      previewEl.innerHTML = `
        <div class="ai-stage-preview-bg">${getStageSceneSvg(themeKey, artStyle)}</div>
        <div class="ai-stage-preview-info">
          <strong>${iconizeHtml(cfg.title)}</strong>
          <span>${cfg.desc}</span>
        </div>
      `;
    } else {
      previewEl.classList.add('hidden');
      previewEl.innerHTML = '';
    }
  }

  syncPillGroup('setup-gender-p1', state.p1Gender || 'm', (val) => {
    state.p1Gender = val;
    saveState();
    renderHeroGrid('hero-grid-p1', 1, { animate: true });
    SFX.heroSelect(isZakkName(state.p1Name) ? 'zakk_mecha' : state.p1Hero);
  });
  syncPillGroup('setup-gender-p2', state.p2Gender || 'f', (val) => {
    state.p2Gender = val;
    saveState();
    renderHeroGrid('hero-grid-p2', 2, { animate: true });
    SFX.heroSelect((!isSinglePlayer && isZakkName(state.p2Name)) ? 'zakk_mecha' : state.p2Hero);
  });

  renderRosterQuick('roster-quick-p1', 1);
  renderRosterQuick('roster-quick-p2', 2);
  renderP1LevelStrip();
  renderHeroGrid('hero-grid-p1', 1);
  if (!isSoloLike) renderHeroGrid('hero-grid-p2', 2);
}

function renderSetupRankBadge(rank) {
  if (rank === 1) return '<span class="hall-rank rank-1">🥇</span>';
  if (rank === 2) return '<span class="hall-rank rank-2">🥈</span>';
  if (rank === 3) return '<span class="hall-rank rank-3">🥉</span>';
  return `<span class="hall-rank rank-n">${rank}</span>`;
}

export function renderP1LevelStrip() {
  const el = $('p1-level-strip');
  if (!el) return;
  const { state } = ctx;
  const name = String(state.p1Name || '').trim();
  if (!name || isZakkName(name)) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  const hero = getHero(state.p1Hero, artStyle);
  const prog = getStudentProgression(state.studentStats, name, hero.id);
  const lv = prog.levelState;
  const ht = prog.heroState;
  const stars = '★'.repeat(ht.tier) + '☆'.repeat(Math.max(0, 5 - ht.tier));
  const bestText = prog.bestFloor > 0 ? ` · 個人最高第 ${prog.bestFloor} 層` : '';
  const perkText = prog.perks.perkSummary.length
    ? prog.perks.perkSummary.join(' · ')
    : prog.perks.nextMilestoneText;
  el.innerHTML = `
    <div class="p1-lv-top">
      <span class="p1-lv-badge">${renderUiIcon('trophy', { size: 'sm' })} <strong>${lv.level} 級</strong>${bestText}</span>
      <span class="p1-lv-hero">${escapeHtml(hero.short)} ${stars}</span>
    </div>
    <div class="p1-lv-bar-track"><div class="p1-lv-bar-fill" style="width:${lv.pct}%;"></div></div>
    <div class="p1-lv-sub">
      <span>${lv.isMax ? '已達滿級' : `經驗 ${lv.curXp} / ${lv.nextReq}`}</span>
      <span>${escapeHtml(perkText)}</span>
    </div>
  `;
  el.classList.remove('hidden');
}

export function renderEndlessSetupPanel() {
  const soloRouteEl = $('solo-route-preview');
  if (!soloRouteEl) return;
  const { state } = ctx;
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  const rec = state.endlessRecord || { bestFloor: 0, totalFloors: 0, bestRunWords: 0 };
  const recLine = (rec.bestFloor > 0 || rec.totalFloors > 0)
    ? `<div class="solo-record-pill">${renderUiIcon('trophy')} 最高第 ${rec.bestFloor} 層 · 累計突破 ${rec.totalFloors} 層</div>`
    : '';

  const cp = getEndlessCheckpoint(state, state.p1Name);
  let resumeHtml = '';
  if (cp) {
    const cpHero = getHero(cp.heroId, artStyle);
    const cpOwner = cp.playerName ? `${escapeHtml(cp.playerName)} · ` : '';
    resumeHtml = `
      <div class="endless-resume-card" id="endless-resume-card">
        <div class="endless-resume-info">
          <span class="endless-resume-avatar">${renderHeroPortraitSvg(cpHero, cp.gender || 'm')}</span>
          <div class="endless-resume-text">
            <strong>${renderUiIcon('infinity', { size: 'sm' })} ${cpOwner}保留進度</strong>
            <span>剩餘 ${cp.hp} / ${cp.maxHp} 血 · 已破 ${cp.runClearedCount} 層</span>
          </div>
        </div>
        <div class="endless-resume-actions">
          <button type="button" class="btn-primary endless-resume-btn" id="btn-resume-endless">▶ 繼續第 ${cp.nextFloor} 層</button>
          <button type="button" class="icon-btn endless-clear-cp-btn" id="btn-clear-endless-cp" title="清除續爬存檔">清除</button>
        </div>
      </div>
    `;
  }

  const hallSnap = getEndlessHallSnapshot(state.endlessHall);
  const activeTab = ['floors', 'daily', 'combos', 'heroes'].includes(ctx.setupHallTab) ? ctx.setupHallTab : 'floors';
  const curName = String(state.p1Name || '').trim();
  const renderEntryRows = (entries, mode) => {
    if (!entries.length) {
      const emptyMsg = mode === 'daily'
        ? '今日王座空缺 · 快來搶今天第 1 名！'
        : (mode === 'combos' ? '連擊 5 次以上就能登上連擊榜！' : '王座空缺 · 突破第 1 層就能留名！');
      return `<div class="hall-empty-note">${renderUiIcon('crown', { size: 'sm' })} ${emptyMsg}</div>`;
    }
    return entries.slice(0, 5).map((e, i) => {
      const h = getHero(e.heroId, artStyle);
      const isMe = !!(curName && e.name === curName);
      const statVal = mode === 'combos'
        ? `${renderUiIcon('fire', { size: 'sm' })} ×${e.maxCombo}`
        : (e.jumpStart ? `破 ${e.runClearedCount} 層` : `第 ${e.reachedFloor} 層`);
      const extraTag = e.jumpStart ? '<span class="hall-mini-tag">空降</span>' : `<span class="hall-wb-tag">${escapeHtml(e.wbTag || '小學')}</span>`;
      return `
        <div class="hall-row${isMe ? ' is-highlight' : ''}">
          ${renderSetupRankBadge(i + 1)}
          <span class="hall-avatar">${renderHeroPortraitSvg(h, e.gender || 'm')}</span>
          <span class="hall-name-wrap">
            <strong class="hall-name">${escapeHtml(e.name)}</strong>
            <span class="hall-lv-tag">${e.level || 1} 級</span>
            ${extraTag}
          </span>
          <span class="hall-stat-val">${statVal}</span>
        </div>
      `;
    }).join('');
  };

  let hallBodyHtml = '';
  if (activeTab === 'floors') {
    hallBodyHtml = renderEntryRows(hallSnap.topFloors, 'floors');
  } else if (activeTab === 'daily') {
    hallBodyHtml = renderEntryRows(hallSnap.dailyEntries, 'daily');
  } else if (activeTab === 'combos') {
    hallBodyHtml = renderEntryRows(hallSnap.topCombos, 'combos');
  } else {
    const heroes = getHeroes(artStyle);
    hallBodyHtml = `
      <div class="hall-hero-grid">
        ${heroes.map(h => {
          const champ = hallSnap.heroChamps[h.id];
          return `
            <div class="hall-hero-cell${champ ? ' has-champ' : ''}">
              <span class="hall-avatar">${renderHeroPortraitSvg(h, champ?.gender || h.defaultGender || 'm')}</span>
              <div class="hall-hero-meta">
                <strong>${escapeHtml(h.short)}</strong>
                <span>${champ ? `${escapeHtml(champ.name)} · 第 ${champ.reachedFloor} 層` : '目前空缺'}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  const hallTabs = [
    { id: 'floors', label: '總榜' },
    { id: 'daily', label: '今日' },
    { id: 'combos', label: '連擊' },
    { id: 'heroes', label: '館主' }
  ];
  const hallPanelHtml = `
    <div class="hall-panel" id="setup-hall-panel">
      <div class="hall-panel-head">
        <strong>${renderUiIcon('trophy', { size: 'sm' })} 爬塔名人堂</strong>
        <div class="hall-tabs">
          ${hallTabs.map(t => `<button type="button" class="hall-tab-btn${t.id === activeTab ? ' active' : ''}" data-hall-tab="${t.id}">${t.label}</button>`).join('')}
        </div>
      </div>
      <div class="hall-panel-body">${hallBodyHtml}</div>
    </div>
  `;

  const isCyber = artStyle === 'style2';
  const mutWord = isCyber ? '黑化異變' : '魔化異變';
  const bossWord = isCyber ? '深淵魔王' : '魔神降臨';
  const endlessTiers = [
    { theme: 'ai-easy', heading: '🟢 暖身起手', desc: '第 1–2 層 · 過關補血', boss: false },
    { theme: 'ai-normal', heading: `⚡ ${mutWord}`, desc: '第 3 層起 · 隨機異變', boss: false },
    { theme: 'ai-hard', heading: `🌌 ${bossWord}`, desc: '每 5 層 · 擊破選強化', boss: true }
  ];
  soloRouteEl.innerHTML = `
    ${resumeHtml}
    ${recLine}
    ${hallPanelHtml}
    <div class="solo-stage-list endless-compact-tiers">
      ${endlessTiers.map(tier => `
        <div class="solo-stage-row${tier.boss ? ' is-boss' : ''}">
          <div class="solo-stage-thumb">${getStageSceneSvg(tier.theme, artStyle)}</div>
          <div class="solo-stage-info">
            <strong>${iconizeHtml(tier.heading)}</strong>
            <span>${tier.desc}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  soloRouteEl.classList.remove('hidden');
}

export function refreshP1ProgressAndEndlessPanel() {
  renderP1LevelStrip();
  if (ctx.state.policy.playMode === 'endless') {
    renderEndlessSetupPanel();
  }
}

let _lastHoverTick = 0;

export function renderRosterQuick(elId, side) {
  const { state } = ctx;
  const el = $(elId);
  if (!el) return;
  const show = state.policy.rosterEnabled && !(side === 2 && state.policy.playMode === 'ai');
  el.classList.toggle('hidden', !show);
  if (!show) return;
  const current = side === 1 ? state.p1Name : state.p2Name;
  el.innerHTML = '';
  state.roster.forEach(name => {
    const b = document.createElement('button');
    const isZakk = isZakkName(name);
    b.className = 'roster-chip' + (isZakk ? ' zakk-chip' : '') + (current === name ? ' active' : '');
    b.innerHTML = isZakk ? `${renderUiIcon('crown', { size: 'sm' })} ${escapeHtml(name)}` : escapeHtml(name);
    b.addEventListener('click', () => {
      const wasZakk = isZakkName(side === 1 ? state.p1Name : state.p2Name);
      if (side === 1) { state.p1Name = name; $('input-p1-name').value = name; }
      else { state.p2Name = name; $('input-p2-name').value = name; }
      saveState();
      renderRosterQuick(elId, side);
      renderHeroStatsCard(side, { animate: isZakk !== wasZakk });
      if (side === 1) refreshP1ProgressAndEndlessPanel();
      if (isZakk) SFX.zakkBuff();
      else SFX.uiPop();
    });
    el.appendChild(b);
  });
}

function updateHeroGridSelectionInPlace(el, side, selectedId, pickTag, justPicked) {
  const selCls = side === 1 ? 'selected-p1' : 'selected-p2';
  const buttons = el.querySelectorAll('.hero-option');
  buttons.forEach(btn => {
    const isSel = btn.dataset.hero === selectedId;
    btn.classList.toggle(selCls, isSel);
    btn.classList.remove('just-picked');
    const ring = btn.querySelector('.hero-portrait-ring');
    let badge = ring ? ring.querySelector('.hero-pick-badge') : null;
    if (isSel) {
      if (!badge && ring) {
        badge = document.createElement('span');
        badge.className = `hero-pick-badge side-p${side}`;
        ring.appendChild(badge);
      }
      if (badge) badge.textContent = pickTag;
      if (justPicked) {
        requestAnimationFrame(() => btn.classList.add('just-picked'));
      }
    } else if (badge) {
      badge.remove();
    }
  });
}

export function renderHeroGrid(elId, side, opts = {}) {
  const { state } = ctx;
  const el = $(elId);
  if (!el) return;
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  const selectedId = side === 1 ? state.p1Hero : state.p2Hero;
  const gender = side === 1 ? (state.p1Gender || 'm') : (state.p2Gender || 'f');
  const pickTag = side === 1 ? '1P' : (state.policy.playMode === 'ai' ? 'AI' : '2P');
  const justPicked = !!opts.justPicked;
  const heroes = getHeroes(artStyle);
  const gridKey = `${artStyle}|${gender}|${pickTag}`;

  // Reuse existing hero portrait cards in place when style/gender/tag haven't changed (avoids WebP teardown & 100ms jank)
  if (
    el.dataset
    && el.dataset.gridKey === gridKey
    && el.children?.length === heroes.length
    && typeof el.querySelectorAll === 'function'
  ) {
    updateHeroGridSelectionInPlace(el, side, selectedId, pickTag, justPicked);
    renderHeroStatsCard(side, { animate: !!opts.animate });
    return;
  }

  el.innerHTML = '';
  if (el.dataset) el.dataset.gridKey = gridKey;
  heroes.forEach(h => {
    const st = getHeroStats(h.id);
    const btn = document.createElement('button');
    const isSel = h.id === selectedId;
    btn.className = 'hero-option'
      + (isSel ? (side === 1 ? ' selected-p1' : ' selected-p2') : '')
      + (isSel && justPicked ? ' just-picked' : '');
    btn.dataset.hero = h.id;
    btn.style.setProperty('--hero-col', h.color);
    btn.style.setProperty('--hero-acc', h.accent || h.color);
    btn.title = `${h.name} · ${st.role}`;
    btn.innerHTML = `
      <div class="hero-portrait-ring">
        <div class="hero-opt-art">${renderHeroPortraitSvg(h, gender)}</div>
        ${isSel ? `<span class="hero-pick-badge side-p${side}">${pickTag}</span>` : ''}
      </div>
      <span class="hero-opt-name">${h.short}</span>
    `;
    btn.addEventListener('pointerenter', (ev) => {
      const curSelected = side === 1 ? ctx.state.p1Hero : ctx.state.p2Hero;
      if (ev.pointerType !== 'mouse' || h.id === curSelected) return;
      const now = performance.now();
      if (now - _lastHoverTick > 55) {
        _lastHoverTick = now;
        SFX.heroHover();
      }
    });
    btn.addEventListener('click', () => {
      if (side === 1) state.p1Hero = h.id;
      else state.p2Hero = h.id;
      saveState();
      const playerName = side === 1 ? state.p1Name : (state.policy.playMode === 'ai' ? '' : state.p2Name);
      SFX.heroSelect(isZakkName(playerName) ? 'zakk_mecha' : h.id);
      renderHeroGrid(elId, side, { animate: true, justPicked: true });
      if (side === 1) renderP1LevelStrip();
    });
    el.appendChild(btn);
  });
  renderHeroStatsCard(side, { animate: !!opts.animate });
}

export function renderHeroStatsCard(side, opts = {}) {
  const { state } = ctx;
  const container = $('hero-stats-p' + side);
  if (!container) return;
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  const hero = getHero(side === 1 ? state.p1Hero : state.p2Hero, artStyle);
  const gender = side === 1 ? (state.p1Gender || 'm') : (state.p2Gender || 'f');
  const playerName = side === 1 ? state.p1Name : (state.policy.playMode === 'ai' ? '' : state.p2Name);
  const st = getHeroStats(hero.id, playerName);
  const hpScale = (state.policy.maxHp || 2000) / 2000;
  const matchHp = Math.round(st.hp * hpScale);
  const isZakk = !!st.zakkBuff;
  const animate = !!opts.animate;

  const bars = [
    { label: `${renderUiIcon('heart')} 血量`, val: `${matchHp}${isZakk ? ' (+500)' : ''}`, pct: Math.min(100, (st.hp / 2600) * 100), color: isZakk ? '#facc15' : '#ef4444' },
    { label: `${renderUiIcon('swords')} 攻擊`, val: `${st.atk}%`, pct: Math.min(100, (st.atk / 140) * 100), color: isZakk ? '#facc15' : '#f97316' },
    { label: `${renderUiIcon('shield')} 防禦`, val: `減傷 ${st.def}%`, pct: Math.min(100, (st.def / 30) * 100), color: isZakk ? '#facc15' : '#38bdf8' },
    { label: `${renderUiIcon('heal')} 補血`, val: `+${st.mag} 血`, pct: Math.min(100, (st.mag / 520) * 100), color: isZakk ? '#facc15' : '#22c55e' },
    { label: `${renderUiIcon('bolt')} 必殺`, val: `${st.ult} 傷`, pct: Math.min(100, (st.ult / 460) * 100), color: isZakk ? '#facc15' : '#eab308' }
  ];

  const displayHero = isZakk ? getHero('zakk_mecha', artStyle) : hero;
  const animKey = displayHero.id;
  const zakkBannerHtml = isZakk ? `
    <div class="zakk-banner">
      <div class="zakk-banner-copy">
        <div>${renderUiIcon('crown')} <strong>隱藏彩蛋解鎖：機神降臨！</strong></div>
        <div>血量 / 攻擊 / 防禦 / 補血 / 必殺 全能力各 <strong>+500</strong>！</div>
      </div>
    </div>
  ` : '';

  let aiNoteHtml = '';
  if (side === 2 && state.policy.playMode === 'ai') {
    const lvl = state.policy.aiLevel || 'normal';
    const tier = AI_TIERS[lvl] || AI_TIERS.normal;
    const alpha = lvl === 'hard' ? 0.35 : 0.50;
    const effSpeed = 1 + alpha * ((st.aiSpeed || 1) - 1);
    const minSec = ((tier.min * effSpeed) / 1000).toFixed(1);
    const maxSec = ((tier.max * effSpeed) / 1000).toFixed(1);
    const rec = (state.aiRecord && state.aiRecord[lvl]) || { w: 0, l: 0 };
    const recStr = (rec.w + rec.l) > 0 ? ` ｜ ${renderUiIcon('trophy', { size: 'sm' })} 戰績 <strong>${rec.w} 勝 ${rec.l} 負</strong>` : '';
    aiNoteHtml = `
      <div style="margin-top:9px; padding:7px 10px; border-radius:8px; background:rgba(14,165,233,0.14); border:1px solid rgba(14,165,233,0.35); font-size:12px; line-height:1.45; color:var(--text-sub);">
        <strong style="color:var(--p2);">${renderUiIcon('robot', { size: 'sm' })} ${tier.label}級 AI</strong>：反應 <strong>${minSec}～${maxSec} 秒</strong> · 命中 ${Math.round(tier.acc * 100)}%${recStr}
      </div>
    `;
  }

  const titleSubHtml = displayHero.titleEn
    ? `<span class="hero-title-en">${displayHero.titleEn}</span>`
    : '';

  container.classList.remove('is-entering');
  container.innerHTML = `
    ${zakkBannerHtml}
    <div class="hero-stats-head">
      <span class="hero-head-namewrap">${titleSubHtml}<span>${displayHero.name} · <span class="hero-role-tag" style="color:${displayHero.color};">${isZakk ? '終極戰神機甲' : st.role}</span></span></span>
      <span class="badge">${displayHero.superName}</span>
    </div>
    <div class="hero-stats-body">
      <button type="button" class="hero-live-stage side-p${side} hero-anim-${animKey}${isZakk ? ' is-zakk' : ''}${animate ? ' is-entering' : ''}" style="--hero-col:${displayHero.color}; --hero-acc:${displayHero.accent};" title="點擊觸發戰備動作與元素特效！">
        <span class="hero-live-bg"></span>
        <span class="hero-live-sparks"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="hero-live-ring"></span>
        <span class="hero-live-art">${displayHero.svg(gender)}</span>
        <span class="hero-stage-flash"></span>
      </button>
      <div class="stat-bars">
        ${bars.map((b, idx) => `
          <div class="stat-bar-row">
            <span>${b.label}</span>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="--bar-i:${idx}; width:${Math.max(8, Math.round(b.pct))}%; background:${b.color};"></div></div>
            <span style="text-align:right; font-variant-numeric:tabular-nums; ${isZakk ? 'color:#fde047; font-weight:900;' : ''}">${b.val}</span>
          </div>
        `).join('')}
      </div>
    </div>
    ${aiNoteHtml}
  `;

  if (animate) {
    requestAnimationFrame(() => {
      container.classList.add('is-entering');
      setTimeout(() => container.classList.remove('is-entering'), 540);
    });
  }

  const liveStage = container.querySelector('.hero-live-stage');
  if (liveStage) {
    if (animate) {
      setTimeout(() => liveStage.classList.remove('is-entering'), 520);
    }
    liveStage.addEventListener('click', () => {
      SFX.heroSelect(displayHero.id);
      liveStage.classList.remove('is-posing');
      requestAnimationFrame(() => {
        liveStage.classList.add('is-posing');
        setTimeout(() => liveStage.classList.remove('is-posing'), 620);
      });
    });
  }
}
