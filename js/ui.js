/* ================= UI & DOM RENDERING MODULE ================= */
import { HEROES, ZAKK_MECHA_HERO, getHero, getHeroes, renderHeroPortraitSvg } from './heroes.js';
import { gradeLabel, parseWordLines } from './wordbanks.js';
import { STAGE_THEMES, STYLE_COPY, getStageTheme, getStageSceneSvg } from './stages.js';
import {
  ctx,
  AI_TIERS,
  isZakkName,
  saveState,
  getHeroStats,
  getSelectedWb
} from './state.js';
import { SFX, BGM, speakWord } from './audio.js';

export const $ = (id) => document.getElementById(id);

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let toastTimer = null;

export function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

export function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCsvReport() {
  const { state } = ctx;
  const rows = [['學生姓名', '總場次', '勝場', '答對題數', '答錯題數', '正確率', '最高連擊']];
  Object.entries(state.studentStats).forEach(([name, s]) => {
    const tot = s.correct + s.wrong;
    const acc = tot ? Math.round((s.correct / tot) * 100) + '%' : '0%';
    rows.push([name, s.games, s.wins, s.correct, s.wrong, acc, s.maxCombo]);
  });
  rows.push([]);
  rows.push(['常見錯字 (英文)', '中文解釋', '累計答錯次數']);
  Object.entries(state.weakWords)
    .sort((a, b) => b[1].count - a[1].count)
    .forEach(([en, info]) => rows.push([en, info.zh, info.count]));

  const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  downloadFile('言靈決鬥場_班級學習統計.csv', csv, 'text/csv;charset=utf-8;');
  showToast('📊 已匯出班級學習統計 CSV（Excel 開啟不亂碼）');
}

export function applyThemeAndSoundUI() {
  const { policy } = ctx.state;
  const artStyle = policy.artStyle === 'style2' ? 'style2' : 'style1';
  const copy = STYLE_COPY[artStyle] || STYLE_COPY.style1;

  document.body.classList.toggle('daylight', !!policy.daylight);
  document.body.classList.toggle('style-cyber', artStyle === 'style2');
  $('btn-theme-toggle').textContent = policy.daylight ? '🎨 切暗夜' : '🎨 切白晝';
  $('btn-battle-theme').textContent = policy.daylight ? '🌙' : '☀️';
  $('btn-bgm-toggle').textContent = policy.bgmOn ? '🎵 音樂開' : '🎵 音樂關';
  $('btn-battle-bgm').textContent = policy.bgmOn ? '🎵' : '🔕';
  $('btn-sound-toggle').textContent = policy.soundOn ? '🔊 音效開' : '🔇 音效關';
  $('btn-battle-sound').textContent = policy.soundOn ? '🔊' : '🔇';

  const styleBtn = $('btn-style-toggle');
  if (styleBtn) {
    styleBtn.textContent = copy.shortBtn;
    styleBtn.classList.toggle('btn-style-cyber-on', artStyle === 'style2');
  }

  // Apply style-specific narrative copy across brand, home, and setup
  const setTxt = (id, val) => { const n = $(id); if (n) n.textContent = val; };
  setTxt('brand-badge', copy.brandBadge);
  setTxt('brand-title', copy.brandTitle);
  setTxt('brand-sub', copy.brandSub);
  const heroTitleEl = $('home-hero-title');
  if (heroTitleEl) heroTitleEl.innerHTML = copy.heroTitleHtml;
  setTxt('home-hero-desc', copy.heroDesc);
  setTxt('btn-start-setup', copy.ctaStart);
  setTxt('btn-quick-ai', copy.ctaQuickAi);
  setTxt('btn-home-teacher', copy.ctaTeacher);
  setTxt('home-card1-title', copy.card1Title);
  setTxt('home-card1-desc', copy.card1Desc);
  setTxt('home-card2-title', copy.card2Title);
  setTxt('home-card2-desc', copy.card2Desc);
  setTxt('home-card3-title', copy.card3Title);
  setTxt('home-card3-desc', copy.card3Desc);
  setTxt('setup-heading', copy.setupHeading);
  setTxt('btn-launch-battle', copy.launchBtn);
}

let leaveBattleHandler = null;

export function setLeaveBattleHandler(fn) {
  leaveBattleHandler = typeof fn === 'function' ? fn : null;
}

export function showView(name) {
  ['home', 'setup', 'teacher', 'battle'].forEach(v => {
    const el = $('view-' + v);
    if (el) el.classList.toggle('hidden', v !== name);
  });
  document.body.classList.toggle('battle-lock', name === 'battle');
  if (name !== 'battle') {
    BGM.stop();
    if (leaveBattleHandler) {
      leaveBattleHandler();
    } else {
      $('countdown-overlay')?.classList.add('hidden');
      $('modal-pause')?.classList.add('hidden');
      $('modal-result')?.classList.add('hidden');
    }
  }
  if (name === 'setup') renderSetupView();
  if (name === 'teacher') renderTeacherView();
}

export function syncPillGroup(groupId, activeVal, onChange) {
  const group = $(groupId);
  if (!group) return;
  group.querySelectorAll('.pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.val === activeVal);
    btn.onclick = () => {
      group.querySelectorAll('.pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onChange(btn.dataset.val);
    };
  });
}

/* ================= HOME SHOWCASE (ANIME ARENA EMBLEM + CYBER-MANGA STREET EMBLEM) ================= */
export function renderHomeShowcase() {
  const { state } = ctx;
  const el = $('home-showcase');
  if (!el) return;
  const isCyber = state.policy.artStyle === 'style2';
  const totalWords = (state.wordbanks || []).reduce((sum, wb) => sum + (wb.words ? wb.words.length : 0), 0);
  const floatWords = isCyber
    ? [
        { en: 'NEON', zh: '霓虹', icon: '⚡', pos: 'pos-tl', tone: 'cyan' },
        { en: 'CYBER', zh: '賽博', icon: '🌆', pos: 'pos-tr', tone: 'purple' },
        { en: 'STRIKE', zh: '突擊', icon: '🔥', pos: 'pos-bl', tone: 'fire' },
        { en: 'VICTORY', zh: '制霸', icon: '💥', pos: 'pos-br', tone: 'gold' }
      ]
    : [
        { en: 'BRAVE', zh: '勇敢', icon: '🔥', pos: 'pos-tl', tone: 'fire' },
        { en: 'SPARK', zh: '火花', icon: '⚡', pos: 'pos-tr', tone: 'cyan' },
        { en: 'MAGIC', zh: '魔法', icon: '✨', pos: 'pos-bl', tone: 'purple' },
        { en: 'VICTORY', zh: '勝利', icon: '🏆', pos: 'pos-br', tone: 'gold' }
      ];

  const svgMarkup = isCyber
    ? `<svg viewBox="0 0 320 250" width="100%" height="100%" class="home-emblem-svg" aria-label="言靈街區賽博漫畫徽章">
        <defs>
          <pattern id="hc_dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill="#ffffff" opacity="0.14"/>
          </pattern>
          <pattern id="hc_haz" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-26)">
            <rect width="8" height="16" fill="#05070c"/>
            <rect x="8" width="8" height="16" fill="#ff5a1f"/>
          </pattern>
          <linearGradient id="hc_cyan" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="48%" stop-color="#00f0ff"/>
            <stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
          <linearGradient id="hc_pink" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="50%" stop-color="#ff2a85"/>
            <stop offset="100%" stop-color="#9d174d"/>
          </linearGradient>
        </defs>

        <!-- 黑白漫畫暗巷背景與網點 -->
        <rect x="8" y="8" width="304" height="234" rx="6" fill="#080b12" stroke="#e2e8f0" stroke-width="2.5"/>
        <rect x="8" y="8" width="304" height="234" fill="url(#hc_dots)"/>
        <polygon points="8,8 84,32 84,210 8,242" fill="#111624" stroke="#475569" stroke-width="1.6"/>
        <polygon points="312,8 236,32 236,210 312,242" fill="#111624" stroke="#475569" stroke-width="1.6"/>

        <!-- 架空漫畫電纜線 -->
        <g fill="none" stroke="#e2e8f0" opacity="0.34" stroke-linecap="round">
          <path d="M22 36 Q160 88 298 32" stroke-width="2.2"/>
          <path d="M16 58 Q162 104 306 54" stroke-width="1.4"/>
        </g>

        <!-- 霓虹垂直招牌（青光「言靈」＋桃紅「02」） -->
        <rect x="44" y="34" width="34" height="78" rx="3" fill="#05131b" stroke="#00f0ff" stroke-width="2.6"/>
        <text x="61" y="64" text-anchor="middle" fill="#00f0ff" font-size="16" font-weight="900">言</text>
        <text x="61" y="92" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="900">靈</text>
        <rect x="244" y="36" width="32" height="66" rx="3" fill="#1e0614" stroke="#ff2a85" stroke-width="2.6"/>
        <text x="260" y="64" text-anchor="middle" fill="#ff2a85" font-size="15" font-weight="900">街</text>
        <text x="260" y="88" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="900">區</text>

        <!-- 警示斜紋路障帶 -->
        <rect x="18" y="182" width="76" height="14" fill="url(#hc_haz)" stroke="#05070c" stroke-width="2"/>
        <rect x="226" y="182" width="76" height="14" fill="url(#hc_haz)" stroke="#05070c" stroke-width="2"/>

        <!-- 中央賽博街頭破框徽章 -->
        <g class="home-crest-float">
          <!-- 背後交叉霓虹雙刃 -->
          <polygon points="74,46 92,42 246,188 228,196" fill="url(#hc_cyan)" stroke="#05070c" stroke-width="2.8"/>
          <polygon points="246,46 228,42 74,188 92,196" fill="url(#hc_pink)" stroke="#05070c" stroke-width="2.8"/>
          <!-- 黑白漫畫硬邊菱盾 -->
          <polygon points="160,54 222,118 160,184 98,118" fill="#05070c" stroke="#00f0ff" stroke-width="3.6"/>
          <polygon points="160,64 212,118 160,174 108,118" fill="#f8fafc" stroke="#05070c" stroke-width="2.4"/>
          <polygon points="160,72 204,118 160,166 116,118" fill="#090d16"/>
          <text x="160" y="122" text-anchor="middle" fill="#ffffff" font-size="32" font-weight="900" font-style="italic" letter-spacing="2">言靈</text>
          <text x="160" y="142" text-anchor="middle" fill="#00f0ff" font-size="10.5" font-weight="900" letter-spacing="2.2">SECTOR // 02</text>
        </g>

        <!-- 漫畫潑墨點與狀聲詞 -->
        <g fill="#ff2a85" opacity="0.88">
          <circle cx="94" cy="166" r="4"/><circle cx="104" cy="176" r="2.2"/><circle cx="228" cy="70" r="3.5"/>
        </g>
        <g fill="#00f0ff" opacity="0.9">
          <circle cx="98" cy="74" r="3.2"/><circle cx="224" cy="168" r="3.8"/>
        </g>
        <text x="256" y="152" text-anchor="middle" fill="#05070c" stroke="#ffffff" stroke-width="4" paint-order="stroke" font-size="17" font-weight="900" font-style="italic" transform="rotate(-8 256 152)">ガガァン!!</text>
      </svg>`
    : `<svg viewBox="0 0 320 250" width="100%" height="100%" class="home-emblem-svg" aria-label="言靈決鬥場徽章">
        <defs>
          <radialGradient id="he_glow" cx="50%" cy="50%" r="54%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.52"/>
            <stop offset="45%" stop-color="#f97316" stop-opacity="0.24"/>
            <stop offset="78%" stop-color="#38bdf8" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="he_fire" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="48%" stop-color="#f97316"/>
            <stop offset="100%" stop-color="#dc2626"/>
          </linearGradient>
          <linearGradient id="he_cyan" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="46%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
          <linearGradient id="he_gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef9c3"/>
            <stop offset="50%" stop-color="#facc15"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
          <linearGradient id="he_shield" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e293b"/>
            <stop offset="55%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#020617"/>
          </linearGradient>
        </defs>

        <!-- 核心能量光暈與斜向動漫速度線 -->
        <circle cx="160" cy="122" r="112" fill="url(#he_glow)"/>
        <g opacity="0.28" stroke-linecap="round">
          <line x1="22" y1="54" x2="96" y2="30" stroke="#f97316" stroke-width="2.2"/>
          <line x1="298" y1="52" x2="224" y2="28" stroke="#38bdf8" stroke-width="2.2"/>
          <line x1="18" y1="192" x2="88" y2="214" stroke="#facc15" stroke-width="2"/>
          <line x1="302" y1="194" x2="232" y2="216" stroke="#38bdf8" stroke-width="2"/>
        </g>

        <!-- 雙層反向旋轉魔導能量光環 -->
        <g class="home-ring-outer">
          <circle cx="160" cy="122" r="90" fill="none" stroke="url(#he_fire)" stroke-width="2.4" stroke-dasharray="18 10 6 10" opacity="0.88"/>
          <circle cx="160" cy="32" r="4.5" fill="#fef08a"/>
          <circle cx="160" cy="212" r="4.5" fill="#38bdf8"/>
          <circle cx="70" cy="122" r="4" fill="#f97316"/>
          <circle cx="250" cy="122" r="4" fill="#38bdf8"/>
        </g>
        <g class="home-ring-inner">
          <circle cx="160" cy="122" r="70" fill="none" stroke="url(#he_cyan)" stroke-width="2.2" stroke-dasharray="12 8" opacity="0.85"/>
          <polygon points="160,46 164,54 156,54" fill="#fef08a"/>
          <polygon points="160,198 164,190 156,190" fill="#38bdf8"/>
        </g>

        <!-- 背後交叉雙神刃（左：烈焰光刃 / 右：極電寒刃） -->
        <g class="home-crest-float">
          <path d="M56 32 L86 42 L238 194 L224 208 L72 56 Z" fill="url(#he_fire)" stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round"/>
          <line x1="72" y1="46" x2="226" y2="198" stroke="#fef9c3" stroke-width="2.4" opacity="0.9"/>
          <rect x="218" y="182" width="24" height="8" rx="3" fill="url(#he_gold)" stroke="#0f172a" stroke-width="2" transform="rotate(-45 230 186)"/>
          <path d="M264 32 L234 42 L82 194 L96 208 L248 56 Z" fill="url(#he_cyan)" stroke="#0f172a" stroke-width="2.6" stroke-linejoin="round"/>
          <line x1="248" y1="46" x2="94" y2="198" stroke="#ffffff" stroke-width="2.4" opacity="0.9"/>
          <rect x="78" y="182" width="24" height="8" rx="3" fill="url(#he_gold)" stroke="#0f172a" stroke-width="2" transform="rotate(45 90 186)"/>
          <polygon points="160,64 212,92 204,152 160,182 116,152 108,92" fill="url(#he_gold)" stroke="#0f172a" stroke-width="3.2" stroke-linejoin="round"/>
          <polygon points="160,72 204,96 197,147 160,173 123,147 116,96" fill="url(#he_shield)" stroke="#fef08a" stroke-width="1.6" stroke-linejoin="round"/>
          <polygon points="166,80 144,121 159,121 152,162 178,117 162,117" fill="url(#he_gold)" opacity="0.28"/>
          <text x="160" y="124" text-anchor="middle" fill="#fef08a" font-size="34" font-weight="900" font-family="system-ui, -apple-system, sans-serif" letter-spacing="2">言靈</text>
          <text x="160" y="144" text-anchor="middle" fill="#38bdf8" font-size="11.5" font-weight="900" font-family="system-ui, sans-serif" letter-spacing="2.4">WORD ARENA</text>
          <polygon points="160,46 164,57 175,60 164,63 160,74 156,63 145,60 156,57" fill="#fef08a" stroke="#0f172a" stroke-width="1.6"/>
        </g>
      </svg>`;

  el.innerHTML = `
    <div class="home-emblem-stage">
      ${svgMarkup}

      ${floatWords.map(w => `
        <button type="button" class="home-word-chip ${w.pos} tone-${w.tone}" data-word="${w.en}" title="點擊聽發音：${w.en}">
          <span class="hwc-en">${w.icon} ${w.en}</span>
          <span class="hwc-zh">${w.zh}</span>
        </button>
      `).join('')}

      <div class="home-emblem-caption">
        <span>📘 內建 <strong>${totalWords.toLocaleString()}</strong> 字</span>
        <span>·</span>
        <span>${isCyber ? '⚡ 賽博漫畫模式' : '🔊 點單字聽發音'}</span>
      </div>
    </div>
  `;

  el.querySelectorAll('.home-word-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      SFX.uiPop();
      speakWord(btn.dataset.word);
      btn.classList.remove('pop');
      void btn.offsetWidth;
      btn.classList.add('pop');
    });
  });
}

/* ================= SETUP VIEW ================= */
export function renderSetupView() {
  const { state } = ctx;
  const allWbs = state.wordbanks;
  const isSplit = !!state.policy.splitWb;
  if (!Array.isArray(state.selectedWbIdsP2) || !state.selectedWbIdsP2.length) {
    state.selectedWbIdsP2 = allWbs.some(w => w.id === 'wb-math-k') ? ['wb-math-k'] : [allWbs[0].id];
  }

  const splitBtn = $('btn-split-wb');
  if (splitBtn) {
    splitBtn.classList.toggle('btn-split-active', isSplit);
    splitBtn.textContent = isSplit ? '👨‍👩‍👧‍👦 左右分開：開' : '👨‍👩‍👧‍👦 左右分開選題';
    splitBtn.onclick = () => {
      state.policy.splitWb = !state.policy.splitWb;
      ctx.editingSplitSide = 1;
      saveState();
      SFX.uiPop();
      renderSetupView();
      showToast(state.policy.splitWb
        ? '👨‍👩‍👧‍👦 已開啟左右分開選題！可讓 1P 與 2P 考不同難度或數學／英文混搭'
        : '已切回雙方共用同一組題庫');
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
      tab1.textContent = `🔥 1P：${fmtWbShort(wb1)}`;
      tab1.onclick = () => { ctx.editingSplitSide = 1; SFX.uiPop(); renderSetupView(); };
    }
    if (tab2) {
      tab2.classList.toggle('active', ctx.editingSplitSide === 2);
      tab2.textContent = `❄️ 2P：${fmtWbShort(wb2)}`;
      tab2.onclick = () => { ctx.editingSplitSide = 2; SFX.uiPop(); renderSetupView(); };
    }
  }

  const activeSide = isSplit ? (ctx.editingSplitSide === 2 ? 2 : 1) : 1;
  const activeIds = activeSide === 2 ? state.selectedWbIdsP2 : state.selectedWbIds;
  const merged = activeSide === 2 ? wb2 : wb1;

  const fmtSummary = (m) => {
    if (!m.count) return '⚠️ 尚未選擇題庫（請至少勾選 1 個才可開戰）';
    if (m.isClockOnly) return `已選 ${m.count} 個時鐘題庫 · 看鐘選時間／看時間選鐘`;
    if (m.isMathOnly) return `已選 ${m.count} 個數學題庫 · 動態無限出題`;
    if (m.isDynamicOnly) return `已選 ${m.count} 個幼兒動態題庫（數學＋時鐘）· 無限出題`;
    const extras = [];
    if (m.mathModes.length) extras.push('動態數學');
    if (m.clockModes && m.clockModes.length) extras.push('認識時鐘');
    const extraNote = extras.length ? ` ＋ ${extras.join('／')}` : '';
    return `已選 ${m.count} 個題庫 · 共 ${m.words.length} 字${extraNote}`;
  };
  $('setup-wb-summary').textContent = isSplit
    ? `${activeSide === 1 ? '🔥 1P（左側）' : '❄️ 2P（右側）'}：${fmtSummary(merged)}`
    : fmtSummary(merged);

  const allSelected = allWbs.length > 0 && allWbs.every(wb => activeIds.includes(wb.id));
  const selectAllBtn = $('btn-wb-select-all');
  selectAllBtn.textContent = allSelected ? '☐ 取消全選' : '☑️ 全選題庫';

  selectAllBtn.onclick = () => {
    if (!allWbs.length) return;
    const nextIds = allSelected ? [] : allWbs.map(w => w.id);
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

  // Word banks (Direct 1-click multi-select)
  const listEl = $('setup-wb-list');
  listEl.innerHTML = '';
  if (!allWbs.length) {
    listEl.innerHTML = '<div style="padding:18px; text-align:center; color:var(--text-muted); font-size:13.5px;">目前沒有題庫，點右上角「＋ 題庫管理 / 匯入」即可新增！</div>';
  } else {
    allWbs.forEach(wb => {
      const isSel = activeIds.includes(wb.id);
      const btn = document.createElement('button');
      btn.className = 'wb-item' + (isSel ? ' selected' : '');
      const starCount = wb.words.filter(w => w.star).length;
      const metaText = wb.kind === 'clock'
        ? '動態時鐘題 · 看鐘選時間／看時間選鐘 · 內建題庫'
        : (wb.kind === 'math'
            ? (wb.mathMode === 'add10'
                ? '動態無限出題 · 1–10 純加法 · 內建題庫'
                : '動態無限出題 · 純數字加減 · 內建題庫')
            : (wb.kind === 'picture'
                ? `${wb.words.length} 字 · 聽音／大圖示免認國字 · 內建題庫`
                : `${wb.words.length} 字${starCount ? ` · ⭐ ${starCount} 重點單字` : ''}${wb.builtin ? ' · 內建題庫' : ' · 自訂'}`));
      btn.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          <span class="wb-check">${isSel ? '✓' : ''}</span>
          <div style="min-width:0;">
            <span class="wb-name">${escapeHtml(wb.name)}</span>
            <span class="wb-meta">${metaText}</span>
          </div>
        </div>
        <span class="badge">${escapeHtml(gradeLabel(wb.grade))}</span>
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
  syncPillGroup('setup-artstyle', state.policy.artStyle === 'style2' ? 'style2' : 'style1', (val) => {
    state.policy.artStyle = val === 'style2' ? 'style2' : 'style1';
    saveState();
    applyThemeAndSoundUI();
    renderHomeShowcase();
    renderSetupView();
    SFX.uiPop();
    showToast(state.policy.artStyle === 'style2'
      ? '⚡ 已切換至【風格 2・霓虹賽博漫畫】！'
      : '⚔️ 已切換至【風格 1・熱血王道動漫】！');
  });
  const isAiMode = state.policy.playMode === 'ai';
  syncPillGroup('setup-playmode', isAiMode ? 'ai' : 'pvp', (val) => {
    if (val === 'ai') {
      if (state.policy.playMode !== 'ai') ctx._lastPvpMode = state.policy.playMode;
      state.policy.playMode = 'ai';
    } else {
      state.policy.playMode = ctx._lastPvpMode === 'turn' ? 'turn' : 'dual';
    }
    saveState();
    renderSetupView();
  });
  $('setup-turnmode-wrap')?.classList.toggle('hidden', isAiMode);
  syncPillGroup('setup-turnmode', state.policy.playMode === 'turn' ? 'turn' : 'dual', (val) => {
    state.policy.playMode = val === 'turn' ? 'turn' : 'dual';
    ctx._lastPvpMode = state.policy.playMode;
    saveState();
    renderSetupView();
  });
  $('setup-ai-level-wrap').classList.toggle('hidden', !isAiMode);
  syncPillGroup('setup-ai-level', state.policy.aiLevel || 'normal', (val) => {
    state.policy.aiLevel = val;
    saveState();
    renderSetupView();
  });
  syncPillGroup('setup-qtype', state.policy.qType, (val) => {
    state.policy.qType = val;
    saveState();
  });
  syncPillGroup('setup-time', String(state.policy.timeLimit), (val) => {
    state.policy.timeLimit = Number(val);
    saveState();
  });
  syncPillGroup('setup-hp', String(state.policy.maxHp), (val) => {
    state.policy.maxHp = Number(val);
    saveState();
    renderHeroStatsCard(1);
    renderHeroStatsCard(2);
  });

  const aiTier = AI_TIERS[state.policy.aiLevel] || AI_TIERS.normal;
  const modeNames = { dual: '雙人 · 即時', ai: `單人 · ${aiTier.label} AI`, turn: '雙人 · 回合' };
  $('policy-summary-badge').textContent = modeNames[state.policy.playMode] + (state.policy.wrongReview ? ' · 錯題再考' : '');

  // Player names & roster quick chips
  const namePh = state.policy.rosterEnabled
    ? '輸入名字或點下方座號快選（留空顯示英雄名）'
    : '輸入名字（留空顯示英雄名）';
  $('input-p1-name').value = state.p1Name;
  $('input-p1-name').placeholder = namePh;
  $('input-p2-name').value = state.policy.playMode === 'ai' ? `${aiTier.label}級 AI` : state.p2Name;
  $('input-p2-name').placeholder = namePh;
  $('input-p2-name').disabled = state.policy.playMode === 'ai';
  $('p2-card-label').textContent = state.policy.playMode === 'ai'
    ? (state.policy.aiLevel === 'hard'
        ? '👹 AI 對手（魔王級 · 可指定出戰英雄）'
        : `🤖 AI 對手（${aiTier.label}級 · 可指定出戰英雄）`)
    : '❄️ 2P（右側 · 鍵盤 J K L ; ｜ ⚡P 必殺 · 💚[ 補血）';

  // Update P2 Setup card theme & mini stage backdrop preview
  const p2Card = $('p2-player-card');
  const previewEl = $('ai-stage-preview');
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  p2Card.classList.remove('ai-tier-easy', 'ai-tier-normal', 'ai-tier-hard');
  if (state.policy.playMode === 'ai') {
    const lvl = state.policy.aiLevel || 'normal';
    const themeKey = `ai-${lvl}`;
    const cfg = getStageTheme(themeKey, artStyle);
    p2Card.classList.add(`ai-tier-${lvl}`);
    previewEl.classList.remove('hidden');
    previewEl.innerHTML = `
      <div class="ai-stage-preview-bg">${getStageSceneSvg(themeKey, artStyle)}</div>
      <div class="ai-stage-preview-info">
        <strong>${cfg.title}</strong>
        <span>${cfg.desc}</span>
      </div>
    `;
  } else {
    previewEl.classList.add('hidden');
    previewEl.innerHTML = '';
  }

  syncPillGroup('setup-gender-p1', state.p1Gender || 'm', (val) => {
    state.p1Gender = val;
    saveState();
    renderHeroGrid('hero-grid-p1', 1);
    renderHomeShowcase();
    SFX.uiPop();
  });
  syncPillGroup('setup-gender-p2', state.p2Gender || 'f', (val) => {
    state.p2Gender = val;
    saveState();
    renderHeroGrid('hero-grid-p2', 2);
    renderHomeShowcase();
    SFX.uiPop();
  });

  renderRosterQuick('roster-quick-p1', 1);
  renderRosterQuick('roster-quick-p2', 2);
  renderHeroGrid('hero-grid-p1', 1);
  renderHeroGrid('hero-grid-p2', 2);
}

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
    b.textContent = isZakk ? `👑 ${name}` : name;
    b.addEventListener('click', () => {
      if (side === 1) { state.p1Name = name; $('input-p1-name').value = name; }
      else { state.p2Name = name; $('input-p2-name').value = name; }
      saveState();
      renderRosterQuick(elId, side);
      renderHeroStatsCard(side);
      if (isZakk) SFX.zakkBuff();
      else SFX.uiPop();
    });
    el.appendChild(b);
  });
}

export function renderHeroGrid(elId, side) {
  const { state } = ctx;
  const el = $(elId);
  if (!el) return;
  el.innerHTML = '';
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  const selectedId = side === 1 ? state.p1Hero : state.p2Hero;
  const gender = side === 1 ? (state.p1Gender || 'm') : (state.p2Gender || 'f');
  const pickTag = side === 1 ? '1P' : (state.policy.playMode === 'ai' ? 'AI' : '2P');
  getHeroes(artStyle).forEach(h => {
    const st = getHeroStats(h.id);
    const btn = document.createElement('button');
    const isSel = h.id === selectedId;
    btn.className = 'hero-option' + (isSel ? (side === 1 ? ' selected-p1' : ' selected-p2') : '');
    btn.dataset.hero = h.id;
    btn.style.setProperty('--hero-col', h.color);
    btn.title = `${h.name} · ${st.role}`;
    btn.innerHTML = `
      <div class="hero-portrait-ring">
        <div class="hero-opt-art">${renderHeroPortraitSvg(h, gender)}</div>
        ${isSel ? `<span class="hero-pick-badge side-p${side}">${pickTag}</span>` : ''}
      </div>
      <span class="hero-opt-name">${h.short}</span>
    `;
    btn.addEventListener('click', () => {
      if (side === 1) state.p1Hero = h.id;
      else state.p2Hero = h.id;
      saveState();
      SFX.uiPop();
      renderHeroGrid(elId, side);
      renderHomeShowcase();
    });
    el.appendChild(btn);
  });
  renderHeroStatsCard(side);
}

export function renderHeroStatsCard(side) {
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

  const bars = [
    { label: '❤️ 血量', val: `${matchHp}${isZakk ? ' (+500)' : ''}`, pct: Math.min(100, (st.hp / 2600) * 100), color: isZakk ? '#facc15' : '#ef4444' },
    { label: '⚔️ 攻擊', val: `${st.atk}%`, pct: Math.min(100, (st.atk / 140) * 100), color: isZakk ? '#facc15' : '#f97316' },
    { label: '🛡️ 防禦', val: `減傷${st.def}%`, pct: Math.min(100, (st.def / 30) * 100), color: isZakk ? '#facc15' : '#38bdf8' },
    { label: '💚 補血', val: `+${st.mag} 血`, pct: Math.min(100, (st.mag / 520) * 100), color: isZakk ? '#facc15' : '#22c55e' },
    { label: '⚡ 必殺', val: `${st.ult} 傷`, pct: Math.min(100, (st.ult / 460) * 100), color: isZakk ? '#facc15' : '#eab308' }
  ];

  const displayHero = isZakk ? getHero('zakk_mecha', artStyle) : hero;
  const animKey = displayHero.id;
  const zakkBannerHtml = isZakk ? `
    <div class="zakk-banner">
      <div class="zakk-banner-copy">
        <div>👑 <strong>隱藏彩蛋解鎖：機神降臨！</strong></div>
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
    const recStr = (rec.w + rec.l) > 0 ? ` ｜ 🏆 戰績 <strong>${rec.w} 勝 ${rec.l} 負</strong>` : '';
    const extra = tier.checkLethal ? ' · 對手快沒血時會立刻放必殺分勝負' : (tier.randomSkill >= 0.4 ? ' · 偶爾會隨機出招' : '');
    aiNoteHtml = `
      <div style="margin-top:9px; padding:7px 10px; border-radius:8px; background:rgba(14,165,233,0.14); border:1px solid rgba(14,165,233,0.35); font-size:12px; line-height:1.45; color:var(--text-sub);">
        <strong style="color:var(--p2);">🤖 ${tier.label}級 AI 戰術情報</strong>：反應約 <strong>${minSec}～${maxSec} 秒</strong>（命中 ${Math.round(tier.acc * 100)}%）${recStr}<br />
        技能偏好：${st.aiStyle}${extra}
      </div>
    `;
  }

  const titleSubHtml = displayHero.titleEn
    ? `<span class="hero-title-en">${displayHero.titleEn}</span>`
    : '';

  container.innerHTML = `
    ${zakkBannerHtml}
    <div class="hero-stats-head">
      <span class="hero-head-namewrap">${titleSubHtml}<span>${displayHero.name} · <span style="color:${displayHero.color};">${isZakk ? '終極戰神機甲' : st.role}</span></span></span>
      <span class="badge">${displayHero.superName}</span>
    </div>
    <div class="hero-stats-body">
      <button type="button" class="hero-live-stage side-p${side} hero-anim-${animKey}${isZakk ? ' is-zakk' : ''}" style="--hero-col:${displayHero.color}; --hero-acc:${displayHero.accent};">
        <span class="hero-live-bg"></span>
        <span class="hero-live-sparks"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="hero-live-ring"></span>
        <span class="hero-live-art">${displayHero.svg(gender)}</span>
      </button>
      <div class="stat-bars">
        ${bars.map(b => `
          <div class="stat-bar-row">
            <span>${b.label}</span>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.max(8, Math.round(b.pct))}%; background:${b.color};"></div></div>
            <span style="text-align:right; font-variant-numeric:tabular-nums; ${isZakk ? 'color:#fde047; font-weight:900;' : ''}">${b.val}</span>
          </div>
        `).join('')}
      </div>
    </div>
    ${aiNoteHtml}
  `;

  const liveStage = container.querySelector('.hero-live-stage');
  if (liveStage) {
    liveStage.addEventListener('click', () => {
      if (isZakk) SFX.zakkBuff();
      else SFX.uiPop();
      liveStage.classList.remove('is-posing');
      void liveStage.offsetWidth;
      liveStage.classList.add('is-posing');
      setTimeout(() => liveStage.classList.remove('is-posing'), 620);
    });
  }
}

export function renderHeroBalanceTab() {
  const { state } = ctx;
  const grid = $('hero-edit-grid');
  if (!grid) return;
  const artStyle = state.policy.artStyle === 'style2' ? 'style2' : 'style1';
  grid.innerHTML = '';
  getHeroes(artStyle).forEach(h => {
    const st = getHeroStats(h.id);
    const card = document.createElement('div');
    card.className = 'hero-edit-card';
    card.innerHTML = `
      <div style="display:flex; align-items:center; gap:12px;">
        <div style="width:52px; height:52px; flex-shrink:0;">${h.svg()}</div>
        <div style="flex:1; min-width:0;">
          <div style="font-size:15px; font-weight:900;">${h.name} <span class="badge" style="margin-left:4px;">${st.role}</span></div>
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">專屬必殺技：${h.superName}</div>
        </div>
      </div>
      <div class="hero-edit-inputs">
        <label>❤️ 血量
          <input type="number" min="500" max="5000" step="50" data-hero="${h.id}" data-stat="hp" value="${st.hp}" />
        </label>
        <label>⚔️ 攻擊%
          <input type="number" min="50" max="200" step="5" data-hero="${h.id}" data-stat="atk" value="${st.atk}" />
        </label>
        <label>🛡️ 防禦%
          <input type="number" min="0" max="50" step="1" data-hero="${h.id}" data-stat="def" value="${st.def}" />
        </label>
        <label>💚 法術補血
          <input type="number" min="100" max="1000" step="10" data-hero="${h.id}" data-stat="mag" value="${st.mag}" />
        </label>
        <label>⚡ 必殺傷害
          <input type="number" min="100" max="1000" step="10" data-hero="${h.id}" data-stat="ult" value="${st.ult}" />
        </label>
      </div>
    `;
    card.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('change', () => {
        const hid = inp.dataset.hero;
        const stat = inp.dataset.stat;
        if (!state.heroStats) state.heroStats = {};
        if (!state.heroStats[hid]) state.heroStats[hid] = {};
        const min = Number(inp.min), max = Number(inp.max);
        const val = Math.max(min, Math.min(max, Math.round(Number(inp.value) || min)));
        inp.value = String(val);
        state.heroStats[hid][stat] = val;
        saveState();
        showToast(`✅ 已更新 ${h.short} 的數值`);
      });
    });
    grid.appendChild(card);
  });
}

/* ================= TEACHER CONFIG POLICY VIEW ================= */
export function openTeacherWithPinCheck() {
  const { state } = ctx;
  if (state.policy.pinEnabled && state.policy.pinCode) {
    $('pin-verify-input').value = '';
    $('modal-pin').classList.remove('hidden');
    setTimeout(() => $('pin-verify-input').focus(), 60);
  } else {
    showView('teacher');
  }
}

export function renderTeacherView() {
  renderTeacherWordbanks();
  loadWordbankIntoEditor(ctx.editingWbId);
  renderPolicyControls();
  renderHeroBalanceTab();
  renderRosterTab();
}

export function renderTeacherWordbanks() {
  const el = $('teacher-wb-list');
  el.innerHTML = '';
  const allWbs = ctx.state.wordbanks;
  if (!allWbs.length) {
    el.innerHTML = '<div style="padding:18px; text-align:center; color:var(--text-muted); font-size:13.5px;">目前沒有題庫，請點右上角「＋ 新增自訂題庫」。</div>';
    return;
  }
  allWbs.forEach(wb => {
    const btn = document.createElement('button');
    btn.className = 'wb-item' + (wb.id === ctx.editingWbId ? ' selected' : '');
    btn.innerHTML = `
      <div>
        <span class="wb-name">${escapeHtml(wb.name)}</span>
        <span class="wb-meta">${wb.words.length} 字 · ${wb.builtin ? '內建題庫（不可修改）' : '自訂題庫'}</span>
      </div>
      <span class="badge">${escapeHtml(gradeLabel(wb.grade))}</span>
    `;
    btn.addEventListener('click', () => {
      ctx.editingWbId = wb.id;
      renderTeacherWordbanks();
      loadWordbankIntoEditor(wb.id);
    });
    el.appendChild(btn);
  });
}

export function loadWordbankIntoEditor(id) {
  const { state } = ctx;
  const wb = state.wordbanks.find(w => w.id === id) || state.wordbanks[0];
  if (!wb) return;
  ctx.editingWbId = wb.id;
  $('editor-heading').textContent = wb.builtin ? '檢視內建題庫（想修改請點右側「複製一份來改」）' : '編輯自訂題庫';
  $('ed-wb-name').value = wb.name;
  $('ed-wb-grade').value = wb.grade;
  $('ed-wb-raw').value = wb.words.map(w => `${w.en}\t${w.zh}${w.star ? ' *' : ''}`).join('\n');
  $('ed-wb-name').disabled = !!wb.builtin;
  $('ed-wb-grade').disabled = !!wb.builtin;
  $('ed-wb-raw').disabled = !!wb.builtin;
  $('btn-save-wb').classList.toggle('hidden', !!wb.builtin);
  $('btn-del-wb').classList.toggle('hidden', !!wb.builtin);
  renderEditorPreview();
}

export function renderEditorPreview() {
  const parsed = parseWordLines($('ed-wb-raw').value);
  const starCount = parsed.filter(w => w.star).length;
  $('ed-parse-count').textContent = `共 ${parsed.length} 字（⭐ 重點單字 ${starCount} 字）${parsed.length < 4 ? ' — 至少需 4 字才可開戰' : ''}`;
  const list = $('ed-preview-list');
  list.innerHTML = '';
  parsed.slice(0, 40).forEach(w => {
    const row = document.createElement('div');
    row.className = 'preview-item';
    row.innerHTML = `
      <span>${w.star ? '⭐ ' : ''}<strong>${escapeHtml(w.en)}</strong> · ${escapeHtml(w.zh)}</span>
      <button class="icon-btn" style="padding:4px 8px; font-size:12px;">🔊 試聽</button>
    `;
    row.querySelector('button').addEventListener('click', () => speakWord(w.en));
    list.appendChild(row);
  });
  if (parsed.length > 40) {
    const more = document.createElement('div');
    more.style.cssText = 'padding:8px 10px; font-size:12px; color:var(--text-muted); text-align:center;';
    more.textContent = `…僅預覽前 40 字（完整題庫共 ${parsed.length} 字）`;
    list.appendChild(more);
  }
}

export function bindSwitch(id, val, onToggle) {
  const el = $(id);
  if (!el) return;
  el.classList.toggle('on', !!val);
  el.onclick = () => {
    const next = !el.classList.contains('on');
    el.classList.toggle('on', next);
    onToggle(next);
    saveState();
  };
}

export function renderPolicyControls() {
  const p = ctx.state.policy;
  bindSwitch('pol-review', p.wrongReview, v => p.wrongReview = v);
  bindSwitch('pol-tts', p.autoTts, v => p.autoTts = v);
  bindSwitch('pol-shield', p.shieldEnabled, v => p.shieldEnabled = v);
  bindSwitch('pol-pin-enabled', p.pinEnabled, v => {
    p.pinEnabled = v;
    if (v) showToast(`🔒 已啟用設定頁密碼鎖（密碼：${p.pinCode || '1234'}）`);
  });

  $('pol-star-weight').value = String(p.starWeight);
  $('pol-star-weight').onchange = (e) => { p.starWeight = Number(e.target.value); saveState(); };

  $('pol-wrong-rule').value = p.wrongRule;
  $('pol-wrong-rule').onchange = (e) => { p.wrongRule = e.target.value; saveState(); };

  $('pol-ai-level').value = p.aiLevel;
  $('pol-ai-level').onchange = (e) => { p.aiLevel = e.target.value; saveState(); };

  $('pol-super-req').value = String(p.superReq);
  $('pol-super-req').onchange = (e) => { p.superReq = Number(e.target.value); saveState(); };

  $('pol-p1-bonus-time').value = String(p.p1BonusTime);
  $('pol-p1-bonus-time').onchange = (e) => { p.p1BonusTime = Number(e.target.value); saveState(); };

  $('pol-p1-dmg-mult').value = String(p.p1DmgMult);
  $('pol-p1-dmg-mult').onchange = (e) => { p.p1DmgMult = Number(e.target.value); saveState(); };

  $('pol-p2-bonus-time').value = String(p.p2BonusTime);
  $('pol-p2-bonus-time').onchange = (e) => { p.p2BonusTime = Number(e.target.value); saveState(); };

  $('pol-p2-dmg-mult').value = String(p.p2DmgMult);
  $('pol-p2-dmg-mult').onchange = (e) => { p.p2DmgMult = Number(e.target.value); saveState(); };

  $('pol-pin-code').value = p.pinCode || '1234';
  $('pol-pin-code').oninput = (e) => {
    p.pinCode = e.target.value.replace(/\D/g, '').slice(0, 4) || '1234';
    saveState();
  };
}

export function renderRosterTab() {
  const { state } = ctx;
  bindSwitch('pol-roster-enabled', state.policy.rosterEnabled, v => {
    state.policy.rosterEnabled = v;
    showToast(v ? '🏅 已開啟班級名單快選與統計' : '已關閉班級名單（直接開戰不記名）');
  });
  $('ed-roster-raw').value = state.roster.join('\n');

  // Weak words
  const weakEl = $('class-weak-words');
  const entries = Object.entries(state.weakWords).sort((a, b) => b[1].count - a[1].count).slice(0, 14);
  if (!entries.length) {
    weakEl.innerHTML = '<span style="color:var(--text-muted); font-size:13px;">尚無錯字紀錄，完成對戰後會自動統計常錯單字。</span>';
  } else {
    weakEl.innerHTML = entries.map(([en, info]) =>
      `<span class="wrong-chip">${escapeHtml(en)} (${escapeHtml(info.zh)}) ×${info.count}</span>`
    ).join('');
  }

  // Student stats table
  const tbody = $('roster-stats-body');
  const statsEntries = Object.entries(state.studentStats).sort((a, b) => b[1].wins - a[1].wins);
  if (!statsEntries.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="color:var(--text-muted); text-align:center;">尚無對戰紀錄，快開始第一局吧！</td></tr>';
  } else {
    tbody.innerHTML = statsEntries.map(([name, s]) => {
      const total = s.correct + s.wrong;
      const acc = total ? Math.round((s.correct / total) * 100) + '%' : '-';
      return `<tr>
        <td><strong>${escapeHtml(name)}</strong></td>
        <td>${s.games}</td>
        <td>${s.wins}</td>
        <td>${acc}</td>
        <td>${s.maxCombo}</td>
      </tr>`;
    }).join('');
  }
}
