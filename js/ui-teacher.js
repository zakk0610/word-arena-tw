/* ================= TEACHER & SETTINGS VIEW UI ================= */
import { getHeroes } from './heroes.js';
import {
  WORDBANK_TAGS,
  formatWordbankBadge,
  formatWordbankMeta,
  formatEditorHeading,
  formatEditorListLabel,
  formatEditorCount,
  parseWordLines
} from './wordbanks.js';
import { ctx, saveState, getHeroStats, filterWordbanks } from './state.js';
import { SFX, speakWord } from './audio.js';
import { $, escapeHtml, showToast, showView } from './ui-core.js';
import { renderUiIcon, iconizeHtml, setUiText } from './ui-icons.js';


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
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">必殺技：${h.superName}</div>
        </div>
      </div>
      <div class="hero-edit-inputs">
        <label><span>${renderUiIcon('heart')} 血量</span>
          <input type="number" min="500" max="5000" step="50" data-hero="${h.id}" data-stat="hp" value="${st.hp}" />
        </label>
        <label><span>${renderUiIcon('swords')} 攻擊%</span>
          <input type="number" min="50" max="200" step="5" data-hero="${h.id}" data-stat="atk" value="${st.atk}" />
        </label>
        <label><span>${renderUiIcon('shield')} 防禦%</span>
          <input type="number" min="0" max="50" step="1" data-hero="${h.id}" data-stat="def" value="${st.def}" />
        </label>
        <label><span>${renderUiIcon('heal')} 補血</span>
          <input type="number" min="100" max="1000" step="10" data-hero="${h.id}" data-stat="mag" value="${st.mag}" />
        </label>
        <label><span>${renderUiIcon('bolt')} 必殺</span>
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
  const hasCustom = allWbs.some(wb => !wb.builtin);
  const tagList = hasCustom ? [...WORDBANK_TAGS, '自訂'] : WORDBANK_TAGS;
  if (!tagList.includes(ctx.teacherGradeFilter)) ctx.teacherGradeFilter = '全部';
  const tagsEl = $('teacher-wb-tags');
  if (tagsEl) {
    tagsEl.innerHTML = '';
    tagList.forEach(tag => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill' + (ctx.teacherGradeFilter === tag ? ' active' : '');
      btn.dataset.tag = tag;
      btn.textContent = tag;
      btn.onclick = () => {
        ctx.teacherGradeFilter = tag;
        SFX.uiPop();
        renderTeacherWordbanks();
      };
      tagsEl.appendChild(btn);
    });
  }

  const visibleWbs = filterWordbanks(ctx.teacherGradeFilter);
  if (!visibleWbs.length) {
    el.innerHTML = '<div style="padding:18px; text-align:center; color:var(--text-muted); font-size:13.5px;">此分類目前沒有題庫。</div>';
    return;
  }
  visibleWbs.forEach(wb => {
    const btn = document.createElement('button');
    btn.className = 'wb-item' + (wb.id === ctx.editingWbId ? ' selected' : '');
    const badge = formatWordbankBadge(wb, visibleWbs, ctx.teacherGradeFilter);
    const metaText = formatWordbankMeta(wb, { showBadge: !!badge, activeFilter: ctx.teacherGradeFilter });
    btn.innerHTML = `
      <div>
        <span class="wb-name">${iconizeHtml(wb.name)}</span>
        <span class="wb-meta">${iconizeHtml(metaText, { size: 'sm' })}</span>
      </div>
      ${badge ? `<span class="badge">${escapeHtml(badge)}</span>` : ''}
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
  $('editor-heading').textContent = formatEditorHeading(wb);
  const rawLabel = $('ed-wb-raw-label');
  if (rawLabel) rawLabel.textContent = formatEditorListLabel(wb);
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
  const wb = ctx.state.wordbanks.find(w => w.id === ctx.editingWbId);
  const isDynamic = wb?.kind === 'math' || wb?.kind === 'clock';
  const parsed = parseWordLines($('ed-wb-raw').value);
  setUiText($('ed-parse-count'), formatEditorCount(wb, parsed));
  const list = $('ed-preview-list');
  list.innerHTML = '';
  parsed.slice(0, 40).forEach(w => {
    const row = document.createElement('div');
    row.className = 'preview-item';
    row.innerHTML = `
      <span>${w.star ? `${renderUiIcon('star', { size: 'sm' })} ` : ''}<strong>${escapeHtml(w.en)}</strong> · ${escapeHtml(w.zh)}</span>
      ${isDynamic ? '' : `<button class="icon-btn" style="padding:4px 8px; font-size:12px;" title="試聽發音" aria-label="試聽發音">${renderUiIcon('sound')}</button>`}
    `;
    const btn = row.querySelector('button');
    if (btn) btn.addEventListener('click', () => speakWord(w.en));
    list.appendChild(row);
  });
  if (parsed.length > 40) {
    const more = document.createElement('div');
    more.style.cssText = 'padding:8px 10px; font-size:12px; color:var(--text-muted); text-align:center;';
    more.textContent = '僅預覽前 40 字';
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
  bindSwitch('pol-turn-speedup', p.turnSpeedup, v => p.turnSpeedup = v);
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
    // Reflect the sanitized digits in the field so what the teacher sees is what gets saved
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (e.target.value !== digits) e.target.value = digits;
    p.pinCode = digits || '1234';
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
  // Coerce numeric fields: stats can come from an imported backup file and are rendered via innerHTML
  const num = (v) => Number(v) || 0;
  const entries = Object.entries(state.weakWords)
    .filter(([, info]) => info && typeof info === 'object')
    .sort((a, b) => num(b[1].count) - num(a[1].count))
    .slice(0, 14);
  if (!entries.length) {
    weakEl.innerHTML = '<span style="color:var(--text-muted); font-size:13px;">尚無錯字紀錄，完成對戰後會自動統計常錯單字。</span>';
  } else {
    weakEl.innerHTML = entries.map(([en, info]) =>
      `<span class="wrong-chip">${escapeHtml(en)} (${escapeHtml(info.zh)}) ×${num(info.count)}</span>`
    ).join('');
  }

  // Student stats table
  const tbody = $('roster-stats-body');
  const statsEntries = Object.entries(state.studentStats)
    .filter(([, s]) => s && typeof s === 'object')
    .sort((a, b) => num(b[1].wins) - num(a[1].wins));
  if (!statsEntries.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="color:var(--text-muted); text-align:center;">尚無對戰紀錄，快開始第一局吧！</td></tr>';
  } else {
    tbody.innerHTML = statsEntries.map(([name, s]) => {
      const total = num(s.correct) + num(s.wrong);
      const acc = total ? Math.round((num(s.correct) / total) * 100) + '%' : '-';
      return `<tr>
        <td><strong>${escapeHtml(name)}</strong></td>
        <td>${num(s.games)}</td>
        <td>${num(s.wins)}</td>
        <td>${acc}</td>
        <td>${num(s.maxCombo)}</td>
      </tr>`;
    }).join('');
  }
}
