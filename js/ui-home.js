/* ================= HOME SHOWCASE RENDERER ================= */
import { $, escapeHtml } from './ui-core.js';
import { ctx, getEndlessHallSnapshot, getEndlessCheckpoint } from './state.js';
import { SFX, speakWord } from './audio.js';
import { renderUiIcon } from './ui-icons.js';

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
          <text x="160" y="142" text-anchor="middle" fill="#00f0ff" font-size="10.5" font-weight="900" letter-spacing="2.2">WORD ARENA</text>
        </g>

        <!-- 漫畫潑墨點與狀聲詞 -->
        <g fill="#ff2a85" opacity="0.88">
          <circle cx="94" cy="166" r="4"/><circle cx="104" cy="176" r="2.2"/><circle cx="228" cy="70" r="3.5"/>
        </g>
        <g fill="#00f0ff" opacity="0.9">
          <circle cx="98" cy="74" r="3.2"/><circle cx="224" cy="168" r="3.8"/>
        </g>
        <text x="256" y="152" text-anchor="middle" fill="#05070c" stroke="#ffffff" stroke-width="4" paint-order="stroke" font-size="17" font-weight="900" font-style="italic" transform="rotate(-8 256 152)">BOOM!!</text>
      </svg>`
    : `<svg viewBox="0 0 320 250" width="100%" height="100%" class="home-emblem-svg" aria-label="晴空熱血言靈武道會徽章">
        <defs>
          <radialGradient id="he_glow" cx="50%" cy="50%" r="54%">
            <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.92"/>
            <stop offset="46%" stop-color="#f59e0b" stop-opacity="0.42"/>
            <stop offset="78%" stop-color="#38bdf8" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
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
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
          <linearGradient id="he_shield" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#dc2626"/>
            <stop offset="58%" stop-color="#b91c1c"/>
            <stop offset="100%" stop-color="#7f1d1d"/>
          </linearGradient>
        </defs>

        <!-- 日輪放射光芒與晴空速度線 -->
        <circle cx="160" cy="122" r="112" fill="url(#he_glow)"/>
        <g opacity="0.45" stroke-linecap="round">
          <line x1="20" y1="48" x2="96" y2="30" stroke="#f59e0b" stroke-width="3"/>
          <line x1="300" y1="48" x2="224" y2="30" stroke="#0284c7" stroke-width="3"/>
          <line x1="18" y1="194" x2="88" y2="212" stroke="#dc2626" stroke-width="2.6"/>
          <line x1="302" y1="194" x2="232" y2="212" stroke="#f59e0b" stroke-width="2.6"/>
        </g>

        <!-- 雙層反向旋轉武道日輪環 -->
        <g class="home-ring-outer">
          <circle cx="160" cy="122" r="90" fill="none" stroke="url(#he_fire)" stroke-width="3" stroke-dasharray="18 10 6 10" opacity="0.95"/>
          <circle cx="160" cy="32" r="5" fill="#fef08a" stroke="#1c1917" stroke-width="1.5"/>
          <circle cx="160" cy="212" r="5" fill="#38bdf8" stroke="#1c1917" stroke-width="1.5"/>
          <circle cx="70" cy="122" r="4.5" fill="#f97316" stroke="#1c1917" stroke-width="1.5"/>
          <circle cx="250" cy="122" r="4.5" fill="#38bdf8" stroke="#1c1917" stroke-width="1.5"/>
        </g>
        <g class="home-ring-inner">
          <circle cx="160" cy="122" r="70" fill="none" stroke="url(#he_cyan)" stroke-width="2.6" stroke-dasharray="12 8" opacity="0.9"/>
          <polygon points="160,44 165,54 155,54" fill="#fef08a" stroke="#1c1917" stroke-width="1.2"/>
          <polygon points="160,200 165,190 155,190" fill="#38bdf8" stroke="#1c1917" stroke-width="1.2"/>
        </g>

        <!-- 背後交叉雙神刃（左：太陽炎刃 / 右：晴空蒼刃） -->
        <g class="home-crest-float">
          <path d="M56 32 L86 42 L238 194 L224 208 L72 56 Z" fill="url(#he_fire)" stroke="#1c1917" stroke-width="3" stroke-linejoin="round"/>
          <line x1="72" y1="46" x2="226" y2="198" stroke="#fef9c3" stroke-width="2.6" opacity="0.92"/>
          <rect x="218" y="182" width="24" height="8" rx="3" fill="url(#he_gold)" stroke="#1c1917" stroke-width="2.2" transform="rotate(-45 230 186)"/>
          <path d="M264 32 L234 42 L82 194 L96 208 L248 56 Z" fill="url(#he_cyan)" stroke="#1c1917" stroke-width="3" stroke-linejoin="round"/>
          <line x1="248" y1="46" x2="94" y2="198" stroke="#ffffff" stroke-width="2.6" opacity="0.92"/>
          <rect x="78" y="182" width="24" height="8" rx="3" fill="url(#he_gold)" stroke="#1c1917" stroke-width="2.2" transform="rotate(45 90 186)"/>
          <polygon points="160,62 214,91 206,153 160,184 114,153 106,91" fill="url(#he_gold)" stroke="#1c1917" stroke-width="3.6" stroke-linejoin="round"/>
          <polygon points="160,71 204,96 197,147 160,173 123,147 116,96" fill="url(#he_shield)" stroke="#fef08a" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="166,80 144,121 159,121 152,162 178,117 162,117" fill="url(#he_gold)" opacity="0.32"/>
          <text x="160" y="124" text-anchor="middle" fill="#fef9c3" stroke="#1c1917" stroke-width="4" paint-order="stroke" font-size="34" font-weight="900" font-family="&quot;Noto Sans TC&quot;, &quot;PingFang TC&quot;, &quot;Microsoft JhengHei&quot;, system-ui, -apple-system, sans-serif" letter-spacing="2">言靈</text>
          <text x="160" y="145" text-anchor="middle" fill="#fde047" stroke="#1c1917" stroke-width="2.5" paint-order="stroke" font-size="11.5" font-weight="900" font-family="&quot;Noto Sans TC&quot;, &quot;PingFang TC&quot;, &quot;Microsoft JhengHei&quot;, system-ui, -apple-system, sans-serif" letter-spacing="2.2">WORD ARENA</text>
          <polygon points="160,44 164,56 176,59 164,62 160,74 156,62 144,59 156,56" fill="#fef08a" stroke="#1c1917" stroke-width="2"/>
          <text x="258" y="156" text-anchor="middle" fill="#dc2626" stroke="#ffffff" stroke-width="5" paint-order="stroke" font-size="22" font-weight="900" font-style="italic" transform="rotate(-10 258 156)">燃!!</text>
        </g>
      </svg>`;

  const hallSnap = getEndlessHallSnapshot(state.endlessHall);
  const cp = getEndlessCheckpoint(state, state.p1Name);
  const champ = hallSnap.todayChampion || hallSnap.champion;
  let throneHtml = '';
  if (cp) {
    const cpLabel = cp.playerName ? `${escapeHtml(cp.playerName)} · ` : '';
    throneHtml = `
      <button type="button" class="home-throne-pill is-resume" id="btn-home-endless-pill" data-action="resume">
        ${renderUiIcon('infinity', { size: 'sm' })} ${cpLabel}續爬第 ${cp.nextFloor} 層 →
      </button>
    `;
  } else if (champ) {
    const prefix = hallSnap.todayChampion ? '今日塔主' : '塔主';
    const floorLbl = champ.jumpStart ? `破 ${champ.runClearedCount} 層` : `第 ${champ.reachedFloor} 層`;
    throneHtml = `
      <button type="button" class="home-throne-pill" id="btn-home-endless-pill" data-action="hall">
        ${renderUiIcon('crown', { size: 'sm' })} ${prefix} ${escapeHtml(champ.name)} · ${floorLbl} →
      </button>
    `;
  }

  el.innerHTML = `
    <div class="home-emblem-stage">
      ${svgMarkup}

      ${floatWords.map(w => `
        <button type="button" class="home-word-chip ${w.pos} tone-${w.tone}" data-word="${w.en}" title="點擊聽發音：${w.en}">
          <span class="hwc-en">${renderUiIcon(w.icon)} ${w.en}</span>
          <span class="hwc-zh">${w.zh}</span>
        </button>
      `).join('')}

      <div class="home-emblem-caption">
        <span>${renderUiIcon('book')} 內建 <strong>${totalWords.toLocaleString()}</strong> 字</span>
        <span>·</span>
        <span>${renderUiIcon('sound')} 點單字聽發音</span>
      </div>
    </div>
    ${throneHtml}
  `;

  el.querySelectorAll('.home-word-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      SFX.uiPop();
      speakWord(btn.dataset.word);
      btn.classList.remove('pop');
      requestAnimationFrame(() => btn.classList.add('pop'));
    });
  });
}

