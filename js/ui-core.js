/* ================= UI CORE HELPERS & NAVIGATION ================= */
import { STYLE_COPY } from './stages.js';
import { ctx } from './state.js';
import { BGM } from './audio.js';
import { setUiText } from './ui-icons.js';
import { renderHomeShowcase } from './ui-home.js';
import { renderSetupView } from './ui-setup.js';
import { renderTeacherView } from './ui-teacher.js';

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
  setUiText(el, msg);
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
  const num = (v) => Number(v) || 0;
  const rows = [['學生姓名', '總場次', '勝場', '答對題數', '答錯題數', '正確率', '最高連擊']];
  Object.entries(state.studentStats)
    .filter(([, s]) => s && typeof s === 'object')
    .forEach(([name, s]) => {
      const tot = num(s.correct) + num(s.wrong);
      const acc = tot ? Math.round((num(s.correct) / tot) * 100) + '%' : '0%';
      rows.push([name, num(s.games), num(s.wins), num(s.correct), num(s.wrong), acc, num(s.maxCombo)]);
    });
  rows.push([]);
  rows.push(['常見錯字（英文）', '中文解釋', '累計答錯次數']);
  Object.entries(state.weakWords)
    .filter(([, info]) => info && typeof info === 'object')
    .sort((a, b) => num(b[1].count) - num(a[1].count))
    .forEach(([en, info]) => rows.push([en, info.zh, num(info.count)]));

  // Neutralize spreadsheet formula injection: text cells starting with = + - @ (or tab/CR) are
  // prefixed with ' so Excel/Sheets show them as text (names and custom words are user input)
  const cell = (c) => {
    let v = String(c ?? '');
    if (typeof c === 'string' && /^[=+\-@\t\r]/.test(v)) v = "'" + v;
    return `"${v.replace(/"/g, '""')}"`;
  };
  const csv = '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n');
  downloadFile('言靈決鬥場_班級學習統計.csv', csv, 'text/csv;charset=utf-8;');
  showToast('📊 已匯出 Excel 學習統計表');
}

export function applyThemeAndSoundUI() {
  const { policy } = ctx.state;
  const artStyle = policy.artStyle === 'style2' ? 'style2' : 'style1';
  const copy = STYLE_COPY[artStyle] || STYLE_COPY.style1;

  document.body.classList.toggle('daylight', !!policy.daylight);
  document.body.classList.toggle('style-shonen', artStyle === 'style1');
  document.body.classList.toggle('style-cyber', artStyle === 'style2');
  setUiText($('btn-theme-toggle'), policy.daylight ? '🎨 切暗夜' : '🎨 切白晝');
  setUiText($('btn-battle-theme'), policy.daylight ? '🌙' : '☀️');
  setUiText($('btn-bgm-toggle'), policy.bgmOn ? '🎵 音樂開' : '🔕 音樂關');
  setUiText($('btn-battle-bgm'), policy.bgmOn ? '🎵' : '🔕');
  setUiText($('btn-sound-toggle'), policy.soundOn ? '🔊 音效開' : '🔇 音效關');
  setUiText($('btn-battle-sound'), policy.soundOn ? '🔊' : '🔇');

  const styleBtn = $('btn-style-toggle');
  if (styleBtn) {
    setUiText(styleBtn, copy.shortBtn);
    styleBtn.classList.toggle('btn-style-cyber-on', artStyle === 'style2');
    styleBtn.classList.toggle('btn-style-shonen-on', artStyle === 'style1');
  }

  // Apply style-specific narrative copy across brand, home, and setup
  const setTxt = (id, val) => { const n = $(id); if (n) setUiText(n, val); };
  setTxt('brand-badge', copy.brandBadge);
  setTxt('brand-title', copy.brandTitle);
  setTxt('brand-sub', copy.brandSub);
  const heroTitleEl = $('home-hero-title');
  if (heroTitleEl) heroTitleEl.innerHTML = copy.heroTitleHtml;
  setTxt('home-hero-desc', copy.heroDesc);
  setTxt('btn-start-setup', copy.ctaStart);
  setTxt('btn-quick-ai', copy.ctaQuickAi);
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
  const wasInBattle = !$('view-battle')?.classList.contains('hidden');
  ['home', 'setup', 'teacher', 'battle'].forEach(v => {
    const el = $('view-' + v);
    if (el) el.classList.toggle('hidden', v !== name);
  });
  document.body.classList.toggle('battle-lock', name === 'battle');
  if (name !== 'battle') {
    if (wasInBattle || (ctx.battle && !ctx.battle.ended)) {
      if (leaveBattleHandler) {
        leaveBattleHandler();
      } else {
        BGM.stop();
        $('countdown-overlay')?.classList.add('hidden');
        $('modal-pause')?.classList.add('hidden');
        $('modal-result')?.classList.add('hidden');
      }
    }
    if (name === 'home' || name === 'setup') {
      if (ctx.state.policy.bgmOn) {
        if (name === 'home' && BGM.getMode() === 'preview') {
          BGM.startLobby({ deferIfLocked: false });
        } else {
          BGM.startLobby();
        }
      } else {
        BGM.stop();
      }
    } else {
      BGM.stop();
    }
  }
  if (name === 'home' && ctx._homeShowcaseDirty) {
    ctx._homeShowcaseDirty = false;
    renderHomeShowcase();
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

