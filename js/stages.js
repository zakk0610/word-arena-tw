/* ================= STAGES MODULE (PVP & AI DIFFICULTY SCENERY BACKDROPS) ================= */
/* ================= AI STAGE THEMES & SCENERY BACKDROPS ================= */
let _stageSvgUid = 0;

export const STAGE_THEMES = {
  pvp: {
    stageClass: 'stage-pvp',
    badge: 'VS',
    title: '🌌 星穹言靈競技場',
    desc: '星光石柱與金輝擂台'
  },
  'ai-easy': {
    stageClass: 'stage-ai-easy',
    badge: '🟢 史萊姆草原',
    title: '🌿 翠綠草原・史萊姆修煉場',
    desc: '晴空微風與青草丘陵，適合暖身試招'
  },
  'ai-normal': {
    stageClass: 'stage-ai-normal',
    badge: '🟡 騎士聖殿',
    title: '🏰 聖殿廣場・王國騎士決鬥場',
    desc: '暮光彩繪玫瑰窗與黃金圓柱，騎士列陣對決'
  },
  'ai-hard': {
    stageClass: 'stage-ai-hard',
    badge: '👹 魔王城堡',
    title: '🌋 紅月火山・魔王最終殿堂',
    desc: '紅月雷暴與熔岩裂谷，高難度決戰場地'
  }
};

export const STAGE_THEMES_CYBER = {
  pvp: {
    stageClass: 'stage-pvp stage-cyber',
    badge: 'ALLEY // VS',
    title: '🌆 霓虹暗巷・言靈街頭對決',
    desc: '黑白墨線後巷與青粉霓虹招牌，街頭極速搶答交鋒'
  },
  'ai-easy': {
    stageClass: 'stage-ai-easy stage-cyber',
    badge: '🟢 街區 01',
    title: '⚡ 霓虹後街・街頭新兵試煉',
    desc: '青光霓虹巷口與警示路障，適合暖身暖手'
  },
  'ai-normal': {
    stageClass: 'stage-ai-normal stage-cyber',
    badge: '🟡 街區 07',
    title: '🚧 霓虹天橋・治安執行官防線',
    desc: '高架電纜與橘青霓虹商街，節奏緊湊的街頭硬仗'
  },
  'ai-hard': {
    stageClass: 'stage-ai-hard stage-cyber',
    badge: '👹 核心 00',
    title: '💥 霓虹核心塔・零號魔王主機',
    desc: '桃紅警戒雷暴與黑墨巨塔，最高難度超載決戰'
  }
};

export const STYLE_COPY = {
  style1: {
    id: 'style1',
    label: '風格 1・熱血王道',
    shortBtn: '🎭 風格1：熱血',
    brandBadge: '戰',
    brandTitle: '言靈決鬥場 WORD ARENA',
    brandSub: '雙人英語單字格鬥擂台',
    heroTitleHtml: '雙人同螢幕對決！<br />熱血英語單字擂台',
    heroDesc: '左右同時答英語單字出招！連擊集滿能量就能放必殺技或法術補血，支援雙人同螢幕對戰與單人挑戰 AI。',
    ctaStart: '⚔️ 開始對戰（選題庫／角色）',
    ctaQuickAi: '🤖 單人快速挑戰 AI',
    ctaTeacher: '⚙️ 題庫與設定',
    setupHeading: '⚔️ 對戰設定',
    launchBtn: '🔥 開始對戰！',
    card1Title: '⚡ 連擊集能・必殺與補血',
    card1Desc: '連續答對傷害節節飆升！答錯後會出現記憶卡並於稍後再考一次「錯題再考」，集滿能量可二選一發動破盾必殺技或法術補血。',
    card2Title: '⚙️ 題庫與規則自由設定',
    card2Desc: '可自訂重點單字出題機率、左右實力讓分（額外秒數／傷害倍率）、聽音模式、單點螢幕輪流戰、英雄數值與 4 位數設定頁密碼鎖。',
    card3Title: '🏅 班級名單與學習統計（選配）',
    card3Desc: '免註冊直接開打；開啟班級名單後，上場點一下名字就能累積勝場、最高連擊與常見錯字統計，課後可一鍵匯出 Excel CSV！',
    readySub: '⚔️ 準備好！看題出招 ⚔️',
    goSub: '🔥 全力出招 · FIGHT！ 🔥',
    freezeAtk: (name) => `⚡ ${name} 演出中 · 計時暫停`,
    freezeHeal: (isCrit) => isCrit ? '✨💚 奇蹟聖光暴擊 · 計時暫停' : '💚 法術補血演出中 · 計時暫停',
    cutinSfxAtk: '',
    cutinSfxHeal: '',
    koSub: (winName, loseName) => `🏆 ${winName} 擊敗 ${loseName}！`,
    resHeadline: (winName, aiRec) => `🏆 勝者誕生！${winName} 贏得勝利！${aiRec}`
  },
  style2: {
    id: 'style2',
    label: '風格 2・賽博漫畫',
    shortBtn: '⚡ 風格2：賽博',
    brandBadge: '斬',
    brandTitle: '言靈街區 WORD ARENA // 02',
    brandSub: '霓虹賽博漫畫・黑白墨線激戰',
    heroTitleHtml: '霓虹街頭開戰！<br />賽博漫畫言靈決鬥',
    heroDesc: '踏入黑白墨線與青橘霓虹交錯的未來暗巷！雙人同步搶答、連擊超載釋放破框漫畫必殺特寫，支援同屏對戰與 AI 據點突襲。',
    ctaStart: '⚡ 進入街區開戰（選題庫／角色）',
    ctaQuickAi: '🤖 單人突襲 AI 據點',
    ctaTeacher: '⚙️ 街區資料庫與設定',
    setupHeading: '⚡ 街區作戰整備 // STYLE 02',
    launchBtn: '⚡ 同步連線・開戰!!',
    card1Title: '💥 連擊超載・破框漫畫特寫',
    card1Desc: '連續答對觸發街頭連擊稱號與墨線爆氣！答錯立刻鎖定記憶卡並排入「錯題復仇」，集滿能量切換半版漫畫大特寫轟爆對手。',
    card2Title: '🎛️ 跨齡街區・自由切換規則',
    card2Desc: '可自由切換「風格1 熱血王道」與「風格2 賽博漫畫」、開啟左右分開選題（國小英文 × 幼兒數學／時鐘）、讓分與密碼鎖。',
    card3Title: '📡 戰績終端・班級名單統計',
    card3Desc: '免帳號秒開戰！開啟班級名單點選座號即可追蹤勝場、手速新紀錄與錯題清單，課後一鍵匯出 Excel CSV 報表。',
    readySub: '⚡ 街區連線中 · 鎖定目標 ⚡',
    goSub: '💥 霓虹開戰 · ガガァン!! 💥',
    freezeAtk: (name) => `💥 ${name} // 漫畫超載特寫 · 計時暫停`,
    freezeHeal: (isCrit) => isCrit ? '✨ 系統奇蹟修復 150% // 計時暫停' : '💚 能源緊急修復中 // 計時暫停',
    cutinSfxAtk: 'ガガァン!!',
    cutinSfxHeal: 'ピカァン!!',
    koSub: (winName, loseName) => `⚡ 街區制霸 // ${winName} 擊破 ${loseName}!!`,
    resHeadline: (winName, aiRec) => `⚡ 街區制霸 // ${winName} 壓倒性勝出!!${aiRec}`
  }
};

export function getStageTheme(themeKey, artStyle = 'style1') {
  const dict = artStyle === 'style2' ? STAGE_THEMES_CYBER : STAGE_THEMES;
  return dict[themeKey] || dict.pvp;
}

function getCyberStageSceneSvg(themeKey, u) {
  const isHard = themeKey === 'ai-hard';
  const isNormal = themeKey === 'ai-normal';
  const isEasy = themeKey === 'ai-easy';
  // Clean editorial sash palette inspired by WORD CLASH: bold single crimson/neon band over matte charcoal
  const bandColA = isHard ? '#be123c' : (isNormal ? '#dc2626' : (isEasy ? '#0284c7' : '#d92638'));
  const bandColB = isHard ? '#881337' : (isNormal ? '#991b1b' : (isEasy ? '#0369a1' : '#9f1239'));
  const accentLine = isHard ? '#ff2a85' : (isEasy ? '#38bdf8' : '#00f0ff');
  const stageCode = isHard ? 'SECTOR // OMEGA-04' : (isNormal ? 'SECTOR // KNIGHT-02' : (isEasy ? 'SECTOR // DRILL-01' : 'SECTOR // DUEL-00'));

  return `
    <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="cb_bg_${u}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0a0d14"/>
          <stop offset="55%" stop-color="#111622"/>
          <stop offset="100%" stop-color="#07090f"/>
        </linearGradient>
        <linearGradient id="cb_band_${u}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${bandColB}"/>
          <stop offset="22%" stop-color="${bandColA}"/>
          <stop offset="78%" stop-color="${bandColA}"/>
          <stop offset="100%" stop-color="${bandColB}"/>
        </linearGradient>
        <radialGradient id="cb_spot_${u}" cx="50%" cy="48%" r="48%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
          <stop offset="65%" stop-color="${bandColA}" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <pattern id="cb_grid_${u}" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ffffff" stroke-width="0.7" opacity="0.045"/>
        </pattern>
      </defs>

      <!-- Matte Obsidian Editorial Backdrop -->
      <rect width="1200" height="420" fill="url(#cb_bg_${u})"/>
      <rect width="1200" height="420" fill="url(#cb_grid_${u})"/>

      <!-- Iconic Clean Horizontal Bold Color Band (Maximizes Character Silhouette Pop!) -->
      <rect x="0" y="96" width="1200" height="196" fill="url(#cb_band_${u})" opacity="0.92"/>
      <rect x="0" y="96" width="1200" height="196" fill="url(#cb_spot_${u})"/>
      <line x1="0" y1="96" x2="1200" y2="96" stroke="#ffffff" stroke-width="1.5" opacity="0.28"/>
      <line x1="0" y1="292" x2="1200" y2="292" stroke="#05070c" stroke-width="3" opacity="0.65"/>

      <!-- Giant Subtle Translucent Watermark Typography Behind Fighters -->
      <g text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-style="italic" fill="#05070c" opacity="0.16">
        <text x="600" y="186" font-size="112" letter-spacing="14">WORD</text>
        <text x="600" y="276" font-size="112" letter-spacing="14">ARENA</text>
      </g>

      <!-- Minimal Crisp Editorial Tech Reticles & Margin Rules (Zero Visual Clutter) -->
      <g stroke="#ffffff" stroke-width="1.2" opacity="0.22" fill="none">
        <line x1="28" y1="96" x2="28" y2="292"/>
        <line x1="1172" y1="96" x2="1172" y2="292"/>
        <line x1="600" y1="84" x2="600" y2="108"/>
        <line x1="600" y1="280" x2="600" y2="304"/>
        <path d="M44 114 H62 M44 114 V132"/>
        <path d="M1156 114 H1138 M1156 114 V132"/>
      </g>
      <text x="52" y="316" fill="#94a3b8" opacity="0.45" font-size="10.5" font-weight="800" letter-spacing="3.5" font-family="ui-monospace, monospace">${stageCode}</text>
      <text x="1148" y="316" text-anchor="end" fill="${accentLine}" opacity="0.55" font-size="10.5" font-weight="800" letter-spacing="3.5" font-family="ui-monospace, monospace">NEON LEXICON // 02</text>

      <!-- Clean Matte Obsidian Arena Floor Horizon -->
      <rect x="0" y="330" width="1200" height="90" fill="#07090f" opacity="0.92"/>
      <line x1="0" y1="330" x2="1200" y2="330" stroke="#ffffff" stroke-width="1" opacity="0.14"/>
      <line x1="380" y1="330" x2="820" y2="330" stroke="${accentLine}" stroke-width="2" opacity="0.55"/>
    </svg>`;
}

export function getStageSceneSvg(themeKey, artStyle = 'style1') {
  const u = ++_stageSvgUid;
  if (artStyle === 'style2') {
    return getCyberStageSceneSvg(themeKey, u);
  }
  if (themeKey === 'ai-easy') {
    return `
      <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="se_sky_${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0369a1"/>
            <stop offset="52%" stop-color="#0ea5e9"/>
            <stop offset="100%" stop-color="#34d399"/>
          </linearGradient>
          <radialGradient id="se_sun_${u}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.95"/>
            <stop offset="45%" stop-color="#fde047" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#fde047" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="se_hill1_${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#22c55e"/>
            <stop offset="100%" stop-color="#15803d"/>
          </linearGradient>
          <linearGradient id="se_hill2_${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#16a34a"/>
            <stop offset="100%" stop-color="#065f46"/>
          </linearGradient>
        </defs>
        <rect width="1200" height="420" fill="url(#se_sky_${u})"/>
        <!-- Sunburst -->
        <circle cx="600" cy="118" r="145" fill="url(#se_sun_${u})"/>
        <circle cx="600" cy="118" r="46" fill="#fef9c3" opacity="0.88"/>
        <!-- Soft Manga Clouds -->
        <g fill="#ffffff" opacity="0.28">
          <path d="M90 125 C90 100, 128 92, 148 106 C168 82, 224 88, 232 114 C256 112, 272 132, 254 146 L102 146 C84 146, 80 132, 90 125 Z"/>
          <path d="M890 104 C890 82, 926 76, 944 88 C966 66, 1022 72, 1030 96 C1054 96, 1068 114, 1052 126 L902 126 C884 126, 880 112, 890 104 Z"/>
          <path d="M410 74 C410 58, 438 54, 452 64 C468 48, 504 54, 510 72 C526 72, 534 86, 520 94 L418 94 Z"/>
        </g>
        <!-- Distant Training Fortress Silhouette -->
        <g fill="#0f766e" opacity="0.45">
          <path d="M535 245 L535 162 L552 140 L569 162 L569 245 Z"/>
          <path d="M582 245 L582 144 L600 116 L618 144 L618 245 Z"/>
          <path d="M631 245 L631 162 L648 140 L665 162 L665 245 Z"/>
          <rect x="550" y="182" width="100" height="63"/>
        </g>
        <!-- Rolling Meadow Hills -->
        <path d="M-20 315 Q200 190 480 265 T1020 240 T1220 275 L1220 420 L-20 420 Z" fill="url(#se_hill1_${u})" opacity="0.88"/>
        <path d="M-20 345 Q280 245 610 295 T1220 285 L1220 420 L-20 420 Z" fill="url(#se_hill2_${u})"/>
        <!-- Cute Background Slime Silhouettes & Meadow Banners -->
        <g opacity="0.72">
          <path d="M168 292 C168 272, 186 258, 200 258 C214 258, 232 272, 232 292 C232 302, 168 302, 168 292 Z" fill="#6ee7b7" stroke="#065f46" stroke-width="3"/>
          <circle cx="192" cy="282" r="3.5" fill="#064e3b"/><circle cx="208" cy="282" r="3.5" fill="#064e3b"/>
          <path d="M956 286 C956 268, 972 256, 984 256 C996 256, 1012 268, 1012 286 C1012 295, 956 295, 956 286 Z" fill="#a7f3d0" stroke="#065f46" stroke-width="3"/>
          <circle cx="977" cy="276" r="3" fill="#064e3b"/><circle cx="991" cy="276" r="3" fill="#064e3b"/>
        </g>
        <!-- Training Pennant Flags -->
        <g opacity="0.65">
          <line x1="320" y1="212" x2="320" y2="296" stroke="#fde68a" stroke-width="4"/>
          <polygon points="322,216 368,228 322,244" fill="#34d399" stroke="#064e3b" stroke-width="2"/>
          <line x1="880" y1="212" x2="880" y2="296" stroke="#fde68a" stroke-width="4"/>
          <polygon points="878,216 832,228 878,244" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
        </g>
      </svg>`;
  }

  if (themeKey === 'ai-normal') {
    return `
      <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="sn_sky_${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1b4b"/>
            <stop offset="48%" stop-color="#7c2d12"/>
            <stop offset="100%" stop-color="#d97706"/>
          </linearGradient>
          <radialGradient id="sn_rose_${u}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
            <stop offset="48%" stop-color="#f59e0b" stop-opacity="0.62"/>
            <stop offset="100%" stop-color="#b45309" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="sn_ray_${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="1200" height="420" fill="url(#sn_sky_${u})"/>
        <!-- Golden Sun Rays -->
        <polygon points="510,0 690,0 820,420 380,420" fill="url(#sn_ray_${u})"/>
        <polygon points="220,0 320,0 440,420 140,420" fill="url(#sn_ray_${u})" opacity="0.65"/>
        <polygon points="880,0 980,0 1060,420 760,420" fill="url(#sn_ray_${u})" opacity="0.65"/>
        <!-- Grand Sanctuary Stained-Glass Rose Window -->
        <circle cx="600" cy="148" r="132" fill="url(#sn_rose_${u})"/>
        <g stroke="#fde68a" fill="none" opacity="0.62">
          <circle cx="600" cy="148" r="76" stroke-width="5"/>
          <circle cx="600" cy="148" r="52" stroke-width="2.5" stroke-dasharray="10 6"/>
          <circle cx="600" cy="148" r="22" stroke-width="3"/>
          <line x1="600" y1="72" x2="600" y2="224" stroke-width="2.5"/>
          <line x1="524" y1="148" x2="676" y2="148" stroke-width="2.5"/>
          <line x1="546" y1="94" x2="654" y2="202" stroke-width="2"/>
          <line x1="654" y1="94" x2="546" y2="202" stroke-width="2"/>
        </g>
        <!-- Gothic Colosseum Arches & Pillars -->
        <g fill="#1e293b" opacity="0.84">
          <path d="M0 420 L0 110 L90 110 L90 420 Z"/>
          <path d="M1110 420 L1110 110 L1200 110 L1200 420 Z"/>
          <path d="M180 420 L180 155 Q235 88 290 155 L290 420 L254 420 L254 175 Q235 142 216 175 L216 420 Z"/>
          <path d="M910 420 L910 155 Q965 88 1020 155 L1020 420 L984 420 L984 175 Q965 142 946 175 L946 420 Z"/>
          <rect x="330" y="130" width="38" height="290"/>
          <rect x="832" y="130" width="38" height="290"/>
          <rect x="0" y="292" width="1200" height="128" opacity="0.45"/>
        </g>
        <!-- Royal Knight Pennant Banners -->
        <g opacity="0.88">
          <polygon points="334,142 364,142 364,244 349,264 334,244" fill="#b91c1c" stroke="#fde047" stroke-width="2"/>
          <polygon points="349,168 355,184 349,200 343,184" fill="#fef08a"/>
          <polygon points="836,142 866,142 866,244 851,264 836,244" fill="#1d4ed8" stroke="#fde047" stroke-width="2"/>
          <polygon points="851,168 857,184 851,200 845,184" fill="#fef08a"/>
        </g>
      </svg>`;
  }

  if (themeKey === 'ai-hard') {
    return `
      <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="sh_sky_${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#09020f"/>
            <stop offset="46%" stop-color="#3b0718"/>
            <stop offset="100%" stop-color="#7f1d1d"/>
          </linearGradient>
          <radialGradient id="sh_moon_${u}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fecaca" stop-opacity="0.95"/>
            <stop offset="35%" stop-color="#ef4444" stop-opacity="0.85"/>
            <stop offset="72%" stop-color="#991b1b" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#450a0a" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="sh_lava_${u}" cx="50%" cy="100%" r="65%">
            <stop offset="0%" stop-color="#f97316" stop-opacity="0.58"/>
            <stop offset="55%" stop-color="#dc2626" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="#09020f" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1200" height="420" fill="url(#sh_sky_${u})"/>
        <!-- Apocalyptic Blood Moon -->
        <circle cx="620" cy="138" r="175" fill="url(#sh_moon_${u})"/>
        <circle cx="620" cy="138" r="76" fill="#dc2626" opacity="0.9"/>
        <circle cx="620" cy="138" r="66" fill="#991b1b" opacity="0.45"/>
        <path d="M560 112 Q620 96 680 124" stroke="#fecaca" stroke-width="2" fill="none" opacity="0.45"/>
        <!-- Crackling Demon Storm Lightning in Sky -->
        <g class="boss-sky-lightning" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="230,0 205,72 242,88 192,188 220,198 176,276" stroke="#c084fc" stroke-width="5" opacity="0.72"/>
          <polyline points="230,0 205,72 242,88 192,188 220,198 176,276" stroke="#fef08a" stroke-width="2"/>
          <polyline points="985,0 1018,64 976,84 1030,174 994,192 1044,274" stroke="#f43f5e" stroke-width="5.5" opacity="0.82"/>
          <polyline points="985,0 1018,64 976,84 1030,174 994,192 1044,274" stroke="#ffffff" stroke-width="2.2"/>
        </g>
        <!-- Jagged Obsidian Spires & Demon King Citadel -->
        <path d="M0 420 L0 210 L82 146 L148 242 L222 118 L298 258 L392 178 L462 272 L536 226 L568 150 L592 194 L620 112 L648 194 L672 150 L704 226 L778 264 L858 144 L938 244 L1022 106 L1106 228 L1200 162 L1200 420 Z" fill="#0d0312" opacity="0.92"/>
        <!-- Glowing Citadel Windows & Magma Fissures -->
        <g opacity="0.85">
          <polygon points="620,152 628,176 620,198 612,176" fill="#f97316"/>
          <rect x="574" y="198" width="10" height="22" rx="3" fill="#ef4444"/>
          <rect x="656" y="198" width="10" height="22" rx="3" fill="#ef4444"/>
        </g>
        <!-- Volcanic Lava Horizon Glow -->
        <rect width="1200" height="420" fill="url(#sh_lava_${u})"/>
        <path d="M120 330 L215 304 L310 342 L430 318 M780 326 L892 298 L985 334 L1095 310" stroke="#fb923c" stroke-width="3" fill="none" opacity="0.7"/>
      </svg>`;
  }

  // Default PvP Cosmic Arena
  return `
    <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id="sp_glow_${u}" cx="50%" cy="32%" r="55%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22"/>
          <stop offset="60%" stop-color="#6366f1" stop-opacity="0.1"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1200" height="420" fill="url(#sp_glow_${u})"/>
      <g stroke="#fde68a" fill="none" opacity="0.18">
        <circle cx="600" cy="185" r="150" stroke-width="2" stroke-dasharray="14 10"/>
        <circle cx="600" cy="185" r="106" stroke-width="1.5"/>
      </g>
      <g fill="#f8fafc" opacity="0.45">
        <circle cx="140" cy="68" r="2.2"/><circle cx="290" cy="46" r="1.8"/><circle cx="440" cy="82" r="2"/>
        <circle cx="770" cy="54" r="2.4"/><circle cx="940" cy="76" r="1.8"/><circle cx="1075" cy="48" r="2.2"/>
      </g>
    </svg>`;
}
