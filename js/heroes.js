/* ================= HEROES MODULE (7 HEROES INCLUDING HIDDEN 1.5x ZAKK-Ω) ================= */
/* ================= ORIGINAL HEROES (SHONEN MANGA VECTOR ART) ================= */
let _heroSvgUid = 0;

export const HEROES = [
  {
    id: 'blaze',
    name: '焰拳・赤陽',
    short: '焰拳赤陽',
    en: 'BLAZE',
    color: '#f97316',
    accent: '#fef08a',
    vfx: 'fire',
    defaultGender: 'm',
    superName: '爆炎連擊拳',
    superEn: 'INFERNO RUSH',
    superSub: '烈焰破防直擊',
    svg: (gender = 'm') => {
      const u = ++_heroSvgUid;
      const isF = gender === 'f';
      return `
      <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg" aria-label="焰拳赤陽">
        <defs>
          <radialGradient id="blz_aura_${u}" cx="50%" cy="62%" r="55%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
            <stop offset="55%" stop-color="#f97316" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#dc2626" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="blz_hair_${u}" x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stop-color="#facc15"/>
            <stop offset="48%" stop-color="#f97316"/>
            <stop offset="100%" stop-color="#b91c1c"/>
          </linearGradient>
          <linearGradient id="blz_gi_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fb923c"/>
            <stop offset="100%" stop-color="#dc2626"/>
          </linearGradient>
          <linearGradient id="blz_fist_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="45%" stop-color="#f97316"/>
            <stop offset="100%" stop-color="#991b1b"/>
          </linearGradient>
        </defs>

        <!-- 爆發氣場 (KI AURA) -->
        <g class="ki-aura">
          <path d="M24 166 C14 134, 24 102, 16 74 L38 88 C30 56, 48 26, 62 12 L72 34 C82 14, 98 6, 112 18 L108 38 C128 24, 148 44, 142 74 L162 66 C158 100, 166 134, 152 166 Z" fill="url(#blz_aura_${u})" stroke="#fef08a" stroke-width="2" stroke-linejoin="round"/>
          <path d="M40 162 L32 112 L48 122 L46 68 L64 84 L86 30 L102 68 L124 44 L120 96 L142 86 L136 162 Z" fill="#fef08a" opacity="0.5"/>
          <path d="M22 108 L10 92 L26 98 M154 98 L170 80 L158 106 M76 14 L84 2 L92 16" stroke="#fef08a" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        </g>

        <!-- 頭帶尾端（男）或烈焰高馬尾＋蝴蝶結（女） -->
        ${isF
          ? `<path d="M62 38 C32 22, 14 48, 12 86 C26 74, 34 86, 28 106 C48 90, 58 68, 66 50 Z" fill="url(#blz_hair_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
             <path d="M60 44 L44 34 L50 52 Z M62 46 L46 58 L58 60 Z" fill="#dc2626" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
             <circle cx="62" cy="45" r="5" fill="#fde047" stroke="#111827" stroke-width="2"/>`
          : `<path d="M62 46 C40 42, 24 54, 12 66 L26 68 C36 60, 48 56, 64 56 Z" fill="#dc2626" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
             <path d="M60 52 C42 54, 26 70, 18 82 L32 80 C40 70, 50 62, 64 60 Z" fill="#b91c1c" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"/>`}

        <!-- 後臂與左焰拳 -->
        <g>
          <path d="M58 84 L38 96 L44 108 L64 98 Z" fill="#fed7aa" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M36 90 C22 92, 18 108, 28 117 C38 124, 52 116, 52 104 C52 94, 46 88, 36 90 Z" fill="url(#blz_fist_${u})" stroke="#111827" stroke-width="2.8"/>
          <path d="M24 94 C18 84, 26 76, 32 84 C34 74, 44 76, 42 88 Z" fill="#fef08a" stroke="#f97316" stroke-width="1.6"/>
        </g>

        <!-- 雙腿與武道格鬥靴 -->
        <g>
          <path d="M62 122 L48 152 L68 156 L80 128 Z" fill="${isF ? '#fed7aa' : '#1e293b'}" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M90 122 L106 154 L126 150 L108 120 Z" fill="${isF ? '#fed7aa' : '#1e293b'}" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          ${isF ? '' : `<path d="M60 128 L54 148 L62 150 L68 130 Z" fill="#334155"/><path d="M98 126 L108 148 L116 146 L104 124 Z" fill="#334155"/>`}
          <path d="M44 148 L70 152 L74 164 L38 164 C36 156, 39 150, 44 148 Z" fill="#dc2626" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M46 152 L68 155" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <path d="M104 149 L130 146 C138 150, 142 158, 138 164 L104 164 Z" fill="#dc2626" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M107 153 L129 151" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
        </g>

        <!-- 格鬥服上身（女：炎紋格鬥百褶戰裙） -->
        <g>
          <path d="M60 76 L108 76 L112 122 L56 122 Z" fill="url(#blz_gi_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          ${isF ? `<path d="M56 116 L112 116 L124 138 L46 138 Z" fill="#1e293b" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
            <path d="M48 131 L122 131 L124 138 L46 138 Z" fill="#facc15" stroke="#111827" stroke-width="2"/>` : ''}
          <path d="M72 76 L88 102 L100 76 Z" fill="#1e293b" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M62 80 L74 82 L68 118 L59 118 Z" fill="#9a3412" opacity="0.45"/>
          <path d="M98 84 L106 84 L109 112 L102 112 Z" fill="#fed7aa" opacity="0.35"/>
          <rect x="55" y="114" width="60" height="11" rx="3" fill="#1e293b" stroke="#111827" stroke-width="2.6"/>
          ${isF ? '' : `<path d="M84 122 L76 142 L86 140 L92 124 Z" fill="#1e293b" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>`}
          <circle cx="88" cy="120" r="5" fill="#facc15" stroke="#111827" stroke-width="2.2"/>
        </g>

        <!-- 頭部（男：烈焰刺蝟頭 / 女：颯爽炎髮＋側鬢＋睫毛） -->
        <g>
          ${isF
            ? `<path d="M56 56 C52 24, 72 14, 94 18 C114 22, 118 42, 112 58 L116 74 L104 68 L62 68 L52 74 Z" fill="url(#blz_hair_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>`
            : `<path d="M56 54 L30 44 L48 36 L26 20 L58 26 L56 6 L78 22 L92 6 L98 24 L124 14 L112 36 L132 38 L112 52 Z" fill="url(#blz_hair_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
               <path d="M64 18 L74 28 L88 15 L91 28 L108 22 L98 34 L62 32 Z" fill="#fef08a" opacity="0.65"/>`}
          <path d="M62 46 L108 46 L108 62 C108 72, 97 80, 88 80 C76 80, 62 72, 62 60 Z" fill="${isF ? '#fef3c7' : '#fed7aa'}" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M62 54 C56 54, 56 66, 63 66 Z" fill="#fdba74" stroke="#111827" stroke-width="2.4"/>
          <path d="M60 44 Q86 38 110 45 L109 52 Q86 45 61 51 Z" fill="#dc2626" stroke="#111827" stroke-width="2.5"/>
          <path d="M74 44 L80 56 L86 46 L94 55 L100 44 Z" fill="#f97316" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>

          <g class="face-normal">
            <path d="M68 55 L82 59 L82 64 L70 63 Z" fill="#ffffff" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
            <path d="M90 59 L105 55 L103 63 L90 64 Z" fill="#ffffff" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
            <circle cx="77" cy="60.5" r="${isF ? 2.6 : 2.2}" fill="${isF ? '#b91c1c' : '#111827'}"/>
            <circle cx="96" cy="60.5" r="${isF ? 2.6 : 2.2}" fill="${isF ? '#b91c1c' : '#111827'}"/>
            <circle cx="78" cy="59.5" r="0.9" fill="#ffffff"/>
            <circle cx="97" cy="59.5" r="0.9" fill="#ffffff"/>
            ${isF ? `<path d="M65 54 L72 57 M107 54 L100 57" stroke="#111827" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="70" cy="67" rx="3.4" ry="1.5" fill="#fb7185" opacity="0.48"/><ellipse cx="102" cy="67" rx="3.4" ry="1.5" fill="#fb7185" opacity="0.48"/>` : ''}
            <path d="M66 53 L83 58 M107 53 L89 58" stroke="#111827" stroke-width="${isF ? 2.4 : 3}" stroke-linecap="round"/>
            <path d="M87 65 L89 67 L86 68" fill="none" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M78 72 Q88 76 99 70" fill="none" stroke="#111827" stroke-width="2.4" stroke-linecap="round"/>
          </g>

          <g class="face-hurt">
            <path d="M70 55 L81 60 L70 64 M104 55 L92 60 L104 64" fill="none" stroke="#111827" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <ellipse cx="71" cy="67" rx="4.5" ry="2.2" fill="#ef4444" opacity="0.65"/>
            <ellipse cx="101" cy="67" rx="4.5" ry="2.2" fill="#ef4444" opacity="0.65"/>
            <path d="M77 70 L99 70 L97 76 L79 76 Z" fill="#ffffff" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
            <line x1="83" y1="70" x2="83" y2="76" stroke="#111827" stroke-width="1.6"/>
            <line x1="90" y1="70" x2="90" y2="76" stroke="#111827" stroke-width="1.6"/>
            <path d="M111 49 C114 49, 115 55, 111 57 C108 55, 109 49, 111 49 Z" fill="#38bdf8" stroke="#111827" stroke-width="1.5"/>
            <path d="M64 68 L70 72 M65 72 L71 68" stroke="#dc2626" stroke-width="1.8" stroke-linecap="round"/>
          </g>

          <g class="face-cast">
            <path d="M67 54 L83 59 L82 64 L69 63 Z" fill="#fef08a" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M90 59 L106 54 L104 63 L90 64 Z" fill="#fef08a" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
            <circle cx="77" cy="60.5" r="2.1" fill="#dc2626"/>
            <circle cx="96" cy="60.5" r="2.1" fill="#dc2626"/>
            <path d="M65 51 L84 58 M108 51 L89 58" stroke="#111827" stroke-width="3.4" stroke-linecap="round"/>
            <path d="M77 68 Q89 65 100 68 L97 78 Q88 80 79 78 Z" fill="#7f1d1d" stroke="#111827" stroke-width="2.3" stroke-linejoin="round"/>
            <path d="M79 69 L98 69 L97 72 L80 72 Z" fill="#ffffff"/>
            <path d="M81 77 L95 77" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
          </g>
        </g>

        <!-- 前臂與巨大爆炎右拳 -->
        <g>
          <path d="M104 86 L124 92 L120 106 L100 100 Z" fill="#fed7aa" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M114 86 L126 89 L121 108 L109 105 Z" fill="#1e293b" stroke="#111827" stroke-width="2.5"/>
          <path d="M126 84 C132 62, 152 64, 150 78 C164 72, 174 88, 162 102 C170 112, 154 126, 138 118 Z" fill="#fef08a" stroke="#f97316" stroke-width="2" stroke-linejoin="round"/>
          <path d="M120 88 C126 78, 146 78, 154 88 C160 98, 154 114, 140 116 C126 118, 116 106, 120 88 Z" fill="url(#blz_fist_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <path d="M134 86 L146 88 M136 96 L151 97 M135 106 L148 106" stroke="#111827" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M128 86 Q138 82 146 86" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>
        </g>
      </svg>`;
    }
  },
  {
    id: 'frost',
    name: '冰槍・蒼雪',
    short: '冰槍蒼雪',
    en: 'FROST',
    color: '#0ea5e9',
    accent: '#bae6fd',
    vfx: 'ice',
    defaultGender: 'm',
    superName: '極冰千槍陣',
    superEn: 'GLACIER STORM',
    superSub: '千槍冰封全場',
    svg: (gender = 'm') => {
      const u = ++_heroSvgUid;
      const isF = gender === 'f';
      return `
      <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg" aria-label="冰槍蒼雪">
        <defs>
          <radialGradient id="frs_aura_${u}" cx="50%" cy="62%" r="55%">
            <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.95"/>
            <stop offset="55%" stop-color="#38bdf8" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="frs_hair_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#bae6fd"/>
            <stop offset="100%" stop-color="#38bdf8"/>
          </linearGradient>
          <linearGradient id="frs_armor_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="55%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#1e3a8a"/>
          </linearGradient>
          <linearGradient id="frs_lance_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="50%" stop-color="#7dd3fc"/>
            <stop offset="100%" stop-color="#0284c7"/>
          </linearGradient>
        </defs>

        <!-- 爆發氣場 (KI AURA) -->
        <g class="ki-aura">
          <path d="M26 166 L16 112 L34 118 L24 62 L52 74 L68 14 L88 38 L108 10 L118 46 L146 32 L138 86 L162 82 L148 166 Z" fill="url(#frs_aura_${u})" stroke="#bae6fd" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="34,54 40,36 46,54 40,66" fill="#e0f2fe" opacity="0.85"/>
          <polygon points="140,42 146,24 152,42 146,54" fill="#e0f2fe" opacity="0.85"/>
          <polygon points="22,126 28,112 34,126 28,136" fill="#7dd3fc" opacity="0.85"/>
        </g>

        <!-- 騎士披風 / 女版飄逸銀藍長髮 -->
        ${isF
          ? `<path d="M56 42 C34 56, 22 92, 20 132 L54 124 L64 90 Z" fill="url(#frs_hair_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
             <path d="M108 44 C122 64, 126 96, 122 126 L102 118 L102 74 Z" fill="url(#frs_hair_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>`
          : `<path d="M62 76 C38 84, 20 110, 12 144 L44 134 L52 146 L74 128 Z" fill="#0369a1" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
             <path d="M62 82 C44 92, 30 112, 24 132 L46 124 L66 116 Z" fill="#38bdf8" opacity="0.45"/>`}

        <!-- 雙腿與冰銀騎士靴 -->
        <g>
          <path d="M64 122 L52 152 L70 156 L82 126 Z" fill="${isF ? '#e0f2fe' : '#0f172a'}" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M90 122 L104 152 L122 148 L106 120 Z" fill="${isF ? '#e0f2fe' : '#0f172a'}" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M48 146 L72 150 L74 164 L40 164 C40 154, 44 149, 48 146 Z" fill="url(#frs_armor_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M102 146 L126 144 C134 148, 138 156, 134 164 L100 164 Z" fill="url(#frs_armor_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M52 151 L68 153 M106 150 L124 149" stroke="#e0f2fe" stroke-width="2.6" stroke-linecap="round"/>
        </g>

        <!-- 冰晶戰甲上身（女：銀藍冰霜騎士裙甲） -->
        <g>
          <path d="M58 76 L110 76 L106 122 L62 122 Z" fill="url(#frs_armor_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          ${isF ? `<path d="M58 114 L110 114 L122 138 L46 138 Z" fill="url(#frs_armor_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
            <path d="M48 131 L120 131 L122 138 L46 138 Z" fill="#e0f2fe" stroke="#111827" stroke-width="2"/>` : ''}
          <path d="M64 74 L84 86 L104 74 L108 66 L84 74 L60 66 Z" fill="#e0f2fe" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M42 74 L68 70 L66 90 L46 88 Z" fill="#e0f2fe" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M100 70 L126 76 L120 92 L98 88 Z" fill="#e0f2fe" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="84,84 96,98 84,112 72,98" fill="#e0f2fe" stroke="#111827" stroke-width="2.4"/>
          <polygon points="84,89 91,98 84,107 77,98" fill="#38bdf8"/>
          <rect x="60" y="114" width="48" height="10" rx="2" fill="#e0f2fe" stroke="#111827" stroke-width="2.4"/>
          <polygon points="84,112 91,119 84,126 77,119" fill="#0284c7" stroke="#111827" stroke-width="2"/>
        </g>

        <!-- 頭部（男：冰銀斜刺髮 / 女：冰晶公主冠＋柔順長鬢） -->
        <g>
          ${isF
            ? `<path d="M56 54 C52 24, 72 16, 94 18 C114 22, 116 42, 110 56 L102 46 L64 46 Z" fill="url(#frs_hair_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <polygon points="84,16 90,28 98,22 95,34 73,34 70,22 78,28" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.2" stroke-linejoin="round"/>`
            : `<path d="M56 54 L36 42 L52 34 L42 18 L66 24 L80 8 L94 24 L118 16 L108 36 L126 42 L106 54 Z" fill="url(#frs_hair_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>`}
          <path d="M62 46 L106 46 L106 60 C106 71, 96 79, 86 79 C75 79, 62 71, 62 59 Z" fill="#fef3c7" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M64 49 L71 49 L71 73 C66 69, 64 62, 64 56 Z" fill="#93c5fd" opacity="0.28"/>
          <path d="M58 46 L74 36 L78 52 L88 38 L94 54 L106 42 L112 52 L106 36 L62 36 Z" fill="url(#frs_hair_${u})" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>

          <g class="face-normal">
            <path d="M68 55 L81 58 L81 63 L69 62 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <path d="M90 58 L104 55 L103 62 L90 63 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <circle cx="77" cy="59.5" r="${isF ? 2.6 : 2.2}" fill="#0369a1"/>
            <circle cx="96" cy="59.5" r="${isF ? 2.6 : 2.2}" fill="#0369a1"/>
            <circle cx="78" cy="58.6" r="0.9" fill="#ffffff"/>
            <circle cx="97" cy="58.6" r="0.9" fill="#ffffff"/>
            ${isF ? `<path d="M65 54 L72 56 M106 54 L99 56" stroke="#111827" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="70" cy="66" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/><ellipse cx="101" cy="66" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/>` : ''}
            <path d="M66 52 L82 57 M106 52 L89 57" stroke="#111827" stroke-width="${isF ? 2.3 : 2.8}" stroke-linecap="round"/>
            <path d="M86 64 L88 66 L85 67" fill="none" stroke="#111827" stroke-width="1.6"/>
            <path d="${isF ? 'M80 71 Q87 74 94 70' : 'M80 72 L94 70'}" fill="none" stroke="#111827" stroke-width="2.3" stroke-linecap="round"/>
          </g>

          <g class="face-hurt">
            <path d="M69 55 L80 60 L69 64 M103 55 L92 60 L103 64" fill="none" stroke="#111827" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <ellipse cx="71" cy="67" rx="4" ry="2" fill="#ef4444" opacity="0.6"/>
            <ellipse cx="100" cy="67" rx="4" ry="2" fill="#ef4444" opacity="0.6"/>
            <path d="M77 69 L98 69 L96 75 L79 75 Z" fill="#ffffff" stroke="#111827" stroke-width="2.2"/>
            <line x1="84" y1="69" x2="84" y2="75" stroke="#111827" stroke-width="1.5"/>
            <line x1="91" y1="69" x2="91" y2="75" stroke="#111827" stroke-width="1.5"/>
            <path d="M110 50 C113 50, 114 56, 110 58 C107 56, 108 50, 110 50 Z" fill="#38bdf8" stroke="#111827" stroke-width="1.5"/>
          </g>

          <g class="face-cast">
            <path d="M67 54 L82 58 L81 63 L69 62 Z" fill="#7dd3fc" stroke="#111827" stroke-width="2.2"/>
            <path d="M90 58 L105 54 L103 62 L90 63 Z" fill="#7dd3fc" stroke="#111827" stroke-width="2.2"/>
            <circle cx="77" cy="59.5" r="2" fill="#ffffff"/>
            <circle cx="96" cy="59.5" r="2" fill="#ffffff"/>
            <path d="M65 50 L83 57 M107 50 L89 57" stroke="#111827" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M78 68 Q88 65 98 68 L95 77 Q88 79 81 77 Z" fill="#7f1d1d" stroke="#111827" stroke-width="2.2"/>
            <path d="M80 69 L96 69 L95 72 L81 72 Z" fill="#ffffff"/>
          </g>
        </g>

        <!-- 巨大極冰結晶戰槍與持槍手 -->
        <g>
          <line x1="28" y1="138" x2="140" y2="62" stroke="#111827" stroke-width="10" stroke-linecap="round"/>
          <line x1="28" y1="138" x2="140" y2="62" stroke="#bae6fd" stroke-width="5" stroke-linecap="round"/>
          <polygon points="16,146 32,131 36,141" fill="#38bdf8" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="118,62 128,74 142,60 130,52" fill="#0284c7" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="172,40 128,54 136,65 144,76" fill="url(#frs_lance_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <line x1="136" y1="65" x2="170" y2="41" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="62" cy="114" r="8" fill="#e0f2fe" stroke="#111827" stroke-width="2.6"/>
          <circle cx="110" cy="83" r="8.5" fill="#e0f2fe" stroke="#111827" stroke-width="2.6"/>
        </g>
      </svg>`;
    }
  },
  {
    id: 'volt',
    name: '雷刃・迅影',
    short: '雷刃迅影',
    en: 'VOLT',
    color: '#eab308',
    accent: '#fef08a',
    vfx: 'lightning',
    defaultGender: 'm',
    superName: '疾雷瞬斬',
    superEn: 'THUNDER BLITZ',
    superSub: '神速瞬斬破防',
    svg: (gender = 'm') => {
      const u = ++_heroSvgUid;
      const isF = gender === 'f';
      return `
      <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg" aria-label="雷刃迅影">
        <defs>
          <radialGradient id="vlt_aura_${u}" cx="50%" cy="60%" r="55%">
            <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.95"/>
            <stop offset="52%" stop-color="#facc15" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#a16207" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="vlt_suit_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="55%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#020617"/>
          </linearGradient>
          <linearGradient id="vlt_blade_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="45%" stop-color="#fef08a"/>
            <stop offset="100%" stop-color="#eab308"/>
          </linearGradient>
          <linearGradient id="vlt_scarf_${u}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#fde047"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>

        <!-- 爆發氣場 (KI AURA + 狂雷電弧) -->
        <g class="ki-aura">
          <path d="M22 164 L32 108 L18 96 L46 66 L36 30 L74 36 L88 6 L104 34 L140 20 L128 66 L160 72 L138 110 L154 164 Z" fill="url(#vlt_aura_${u})" stroke="#fef08a" stroke-width="2" stroke-linejoin="round"/>
          <polyline points="20,66 36,52 28,46 46,24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="154,54 140,42 150,34 134,14" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline points="16,134 32,124 24,116 40,104" fill="none" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round"/>
        </g>

        ${isF ? `<!-- 女雷忍閃電雙馬尾 -->
          <path d="M58 40 C30 22, 16 48, 18 82 L34 72 L24 94 C44 82, 54 62, 62 48 Z" fill="#0f172a" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M54 44 L28 62 L38 66 L26 84" fill="none" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
          <path d="M110 40 C134 24, 146 46, 144 76 L130 68 L138 88 C122 76, 114 60, 108 48 Z" fill="#0f172a" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M114 44 L134 60 L126 64 L136 80" fill="none" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
          <circle cx="58" cy="41" r="4.5" fill="#facc15" stroke="#111827" stroke-width="2"/>
          <circle cx="110" cy="41" r="4.5" fill="#facc15" stroke="#111827" stroke-width="2"/>` : ''}

        <!-- 疾風鋸齒閃電長圍巾 -->
        <path d="M68 74 L32 68 L42 80 L10 86 L28 96 L14 108 L64 90 Z" fill="url(#vlt_scarf_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M60 80 L30 88" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.7"/>

        <!-- 後手反持雷刃 -->
        <g>
          <polygon points="58,96 22,126 38,122 24,140 62,108" fill="url(#vlt_blade_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <circle cx="56" cy="100" r="7" fill="#1e293b" stroke="#111827" stroke-width="2.4"/>
        </g>

        <!-- 敏捷忍者雙腿與繃帶靴 -->
        <g>
          <path d="M66 122 L46 150 L62 158 L82 128 Z" fill="url(#vlt_suit_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M90 120 L108 152 L126 146 L106 118 Z" fill="url(#vlt_suit_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M44 148 L64 154 L66 164 L36 164 C36 156, 39 150, 44 148 Z" fill="#1e293b" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M106 146 L130 144 C138 148, 140 156, 136 164 L104 164 Z" fill="#1e293b" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M46 154 L62 157 M108 152 L128 150" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
        </g>

        <!-- 雷忍裝甲身軀（女：俐落雷忍戰裙） -->
        <g>
          <path d="M62 76 L108 76 L102 122 L66 122 Z" fill="url(#vlt_suit_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          ${isF ? `<path d="M62 114 L106 114 L118 134 L50 134 Z" fill="#0f172a" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
            <path d="M52 128 L116 128 L118 134 L50 134 Z" fill="#facc15" stroke="#111827" stroke-width="2"/>` : ''}
          <polygon points="88,80 76,98 86,98 78,116 98,94 87,94" fill="#facc15" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
          <path d="M60 72 Q85 84 110 72 L108 84 Q85 94 62 84 Z" fill="url(#vlt_scarf_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        </g>

        <!-- 頭部與黑金閃電髮型 -->
        <g>
          ${isF
            ? `<path d="M58 54 C54 24, 72 16, 94 18 C112 22, 114 40, 108 54 Z" fill="#0f172a" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M70 22 L82 36 L94 22 L104 38 L66 38 Z" fill="#facc15" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`
            : `<path d="M56 54 L34 40 L52 34 L38 16 L66 24 L82 6 L96 22 L124 14 L112 36 L130 42 L108 54 Z" fill="#0f172a" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
               <path d="M74 16 L82 32 L92 14 L96 32 L112 22 L102 38 L70 36 Z" fill="#facc15" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`}
          <path d="M64 46 L108 46 L108 60 C108 71, 98 78, 88 78 C77 78, 64 71, 64 59 Z" fill="${isF ? '#fef3c7' : '#fde68a'}" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M64 62 L76 66 L68 74 Z" fill="#1e293b"/>

          <g class="face-normal">
            <path d="M69 54 L83 58 L82 63 L70 62 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <path d="M91 58 L106 54 L104 62 L91 63 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <circle cx="78" cy="59.5" r="${isF ? 2.6 : 2.2}" fill="#ca8a04"/>
            <circle cx="97" cy="59.5" r="${isF ? 2.6 : 2.2}" fill="#ca8a04"/>
            <circle cx="79" cy="58.6" r="0.9" fill="#ffffff"/>
            <circle cx="98" cy="58.6" r="0.9" fill="#ffffff"/>
            ${isF ? `<path d="M66 53 L73 56 M108 53 L101 56" stroke="#111827" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="71" cy="66" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/><ellipse cx="102" cy="66" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/>` : ''}
            <path d="M67 51 L84 57 M108 51 L90 57" stroke="#111827" stroke-width="${isF ? 2.4 : 3}" stroke-linecap="round"/>
            <path d="M80 71 Q90 74 100 68" fill="none" stroke="#111827" stroke-width="2.3" stroke-linecap="round"/>
          </g>

          <g class="face-hurt">
            <path d="M70 54 L81 59 L70 63 M105 54 L93 59 L105 63" fill="none" stroke="#111827" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <ellipse cx="72" cy="66" rx="4" ry="2" fill="#ef4444" opacity="0.65"/>
            <ellipse cx="101" cy="66" rx="4" ry="2" fill="#ef4444" opacity="0.65"/>
            <path d="M78 68 L99 68 L97 74 L80 74 Z" fill="#ffffff" stroke="#111827" stroke-width="2.2"/>
            <line x1="85" y1="68" x2="85" y2="74" stroke="#111827" stroke-width="1.5"/>
            <line x1="92" y1="68" x2="92" y2="74" stroke="#111827" stroke-width="1.5"/>
            <path d="M112 49 C115 49, 116 55, 112 57 C109 55, 110 49, 112 49 Z" fill="#38bdf8" stroke="#111827" stroke-width="1.5"/>
          </g>

          <g class="face-cast">
            <path d="M68 53 L83 58 L82 63 L70 62 Z" fill="#fef08a" stroke="#111827" stroke-width="2.2"/>
            <path d="M91 58 L107 53 L105 62 L91 63 Z" fill="#fef08a" stroke="#111827" stroke-width="2.2"/>
            <circle cx="78" cy="59.5" r="1.9" fill="#ffffff"/>
            <circle cx="97" cy="59.5" r="1.9" fill="#ffffff"/>
            <path d="M66 50 L84 57 M108 50 L90 57" stroke="#111827" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M79 67 Q89 65 99 67 L96 76 Q89 78 82 76 Z" fill="#7f1d1d" stroke="#111827" stroke-width="2.2"/>
            <path d="M81 68 L97 68 L96 71 L82 71 Z" fill="#ffffff"/>
          </g>
        </g>

        <!-- 前手電漿狂雷巨刃 -->
        <g>
          <path d="M104 86 L122 92 L118 104 L100 98 Z" fill="#0f172a" stroke="#111827" stroke-width="2.5"/>
          <polygon points="116,90 166,44 152,74 172,72 122,108" fill="url(#vlt_blade_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <polyline points="124,94 156,58 148,74 162,74" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="117" cy="97" r="8" fill="#1e293b" stroke="#facc15" stroke-width="2.4"/>
        </g>
      </svg>`;
    }
  },
  {
    id: 'sylvia',
    name: '森弓・翡翠',
    short: '森弓翡翠',
    en: 'SYLVIA',
    color: '#22c55e',
    accent: '#bbf7d0',
    vfx: 'leaf',
    defaultGender: 'f',
    superName: '星辰萬箭雨',
    superEn: 'STARLIGHT BARRAGE',
    superSub: '翡翠箭雨連射',
    svg: (gender = 'f') => {
      const u = ++_heroSvgUid;
      const isF = gender !== 'm';
      return `
      <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg" aria-label="森弓翡翠">
        <defs>
          <radialGradient id="syl_aura_${u}" cx="50%" cy="60%" r="55%">
            <stop offset="0%" stop-color="#dcfce7" stop-opacity="0.95"/>
            <stop offset="55%" stop-color="#22c55e" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#15803d" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="syl_hair_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#4ade80"/>
            <stop offset="55%" stop-color="#16a34a"/>
            <stop offset="100%" stop-color="#14532d"/>
          </linearGradient>
          <linearGradient id="syl_cloak_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#22c55e"/>
            <stop offset="100%" stop-color="#15803d"/>
          </linearGradient>
          <linearGradient id="syl_bow_${u}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#bbf7d0"/>
            <stop offset="50%" stop-color="#22c55e"/>
            <stop offset="100%" stop-color="#facc15"/>
          </linearGradient>
        </defs>

        <!-- 爆發氣場 (KI AURA + 翡翠風紋) -->
        <g class="ki-aura">
          <path d="M24 166 C16 128, 28 96, 20 68 L42 82 C38 48, 56 20, 74 10 L84 34 C96 14, 114 14, 124 32 L120 56 C142 46, 156 68, 146 102 L162 104 C156 132, 158 152, 148 166 Z" fill="url(#syl_aura_${u})" stroke="#bbf7d0" stroke-width="2" stroke-linejoin="round"/>
          <path d="M28 112 Q14 96 30 82 Q44 96 28 112 Z" fill="#bbf7d0" opacity="0.85"/>
          <path d="M148 56 Q162 42 152 28 Q138 42 148 56 Z" fill="#fef08a" opacity="0.9"/>
        </g>

        <!-- 馬尾（女）或披風箭筒（男） -->
        <g>
          ${isF
            ? `<path d="M58 46 C34 34, 16 56, 14 88 C26 78, 34 86, 30 102 C46 90, 56 72, 62 56 Z" fill="url(#syl_hair_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <circle cx="58" cy="48" r="5" fill="#facc15" stroke="#111827" stroke-width="2"/>`
            : `<path d="M58 76 C36 88, 24 114, 18 138 L48 130 L64 112 Z" fill="#14532d" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>`}
          <path d="M48 72 L36 60 L44 54 L56 68 Z" fill="#92400e" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M36 60 L30 50 M42 56 L38 46" stroke="#fde047" stroke-width="2.8" stroke-linecap="round"/>
        </g>

        <!-- 雙腿與森之遊俠長靴 -->
        <g>
          <path d="M66 122 L54 152 L70 156 L80 126 Z" fill="${isF ? '#3f6212' : '#1e293b'}" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M88 122 L102 152 L118 148 L104 120 Z" fill="${isF ? '#3f6212' : '#1e293b'}" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M50 144 L72 148 L74 164 L44 164 C44 154, 46 148, 50 144 Z" fill="#854d0e" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M100 144 L122 142 C130 147, 132 156, 128 164 L98 164 Z" fill="#854d0e" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M52 146 L70 149 M102 145 L120 144" stroke="#4ade80" stroke-width="3" stroke-linecap="round"/>
        </g>

        <!-- 遊俠戰衣（女：百褶綠裙 / 男：勁裝獵衣） -->
        <g>
          ${isF
            ? `<path d="M58 76 L104 76 L114 130 L48 130 Z" fill="url(#syl_cloak_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M48 124 L114 124 L116 132 L46 132 Z" fill="#facc15" stroke="#111827" stroke-width="2"/>`
            : `<path d="M56 76 L108 76 L106 124 L58 124 Z" fill="url(#syl_cloak_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>`}
          <path d="M70 76 L94 76 L90 124 L72 124 Z" fill="#f0fdf4" stroke="#111827" stroke-width="2.2"/>
          <path d="M54 74 C40 84, 34 98, 42 106 L64 94 L106 94 L112 80 Z" fill="#16a34a" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <line x1="66" y1="78" x2="98" y2="116" stroke="#92400e" stroke-width="5"/>
          <circle cx="82" cy="84" r="5" fill="#facc15" stroke="#111827" stroke-width="2"/>
          <rect x="60" y="114" width="44" height="9" rx="2" fill="#78350f" stroke="#111827" stroke-width="2.4"/>
        </g>

        <!-- 頭部（女：柔美羽飾馬尾 / 男：率性疾風刺蝟短髮） -->
        <g>
          ${isF
            ? `<path d="M58 54 C54 26, 72 16, 92 20 C110 24, 114 42, 108 58 L98 46 L66 46 Z" fill="url(#syl_hair_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M62 32 L46 18 L58 22 L66 12 L72 30 Z" fill="#facc15" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>`
            : `<path d="M56 54 L38 42 L54 34 L42 18 L66 24 L82 8 L96 22 L120 16 L110 36 L126 42 L106 54 Z" fill="url(#syl_hair_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
               <path d="M60 44 Q84 39 108 44 L106 49 Q84 44 62 49 Z" fill="#facc15" stroke="#111827" stroke-width="2"/>`}
          <path d="M62 46 L104 46 L104 60 C104 71, 95 79, 85 79 C74 79, 62 71, 62 59 Z" fill="#fef3c7" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M60 44 L72 34 L76 52 L84 36 L92 52 L102 38 L108 50 L104 34 L62 34 Z" fill="url(#syl_hair_${u})" stroke="#111827" stroke-width="2.3" stroke-linejoin="round"/>

          <g class="face-normal">
            <path d="M67 54 L80 57 L80 64 L68 63 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <path d="M89 57 L102 54 L101 63 L89 64 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <circle cx="75.5" cy="60" r="${isF ? 2.8 : 2.3}" fill="#15803d"/>
            <circle cx="94.5" cy="60" r="${isF ? 2.8 : 2.3}" fill="#15803d"/>
            <circle cx="76.5" cy="58.8" r="1" fill="#ffffff"/>
            <circle cx="95.5" cy="58.8" r="1" fill="#ffffff"/>
            ${isF ? `<path d="M65 53 L71 55 M104 53 L98 55" stroke="#111827" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="69" cy="66" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/><ellipse cx="100" cy="66" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/>` : ''}
            <path d="M66 51 L81 55 M103 51 L88 55" stroke="#111827" stroke-width="${isF ? 2.4 : 3}" stroke-linecap="round"/>
            <path d="M78 70 Q86 75 94 70" fill="none" stroke="#111827" stroke-width="2.3" stroke-linecap="round"/>
          </g>

          <g class="face-hurt">
            <path d="M68 55 L79 60 L68 64 M101 55 L90 60 L101 64" fill="none" stroke="#111827" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <ellipse cx="70" cy="67" rx="4.2" ry="2" fill="#ef4444" opacity="0.65"/>
            <ellipse cx="99" cy="67" rx="4.2" ry="2" fill="#ef4444" opacity="0.65"/>
            <path d="M77 69 L95 69 L93 75 L79 75 Z" fill="#ffffff" stroke="#111827" stroke-width="2.2"/>
            <line x1="83" y1="69" x2="83" y2="75" stroke="#111827" stroke-width="1.5"/>
            <line x1="89" y1="69" x2="89" y2="75" stroke="#111827" stroke-width="1.5"/>
            <path d="M108 50 C111 50, 112 56, 108 58 C105 56, 106 50, 108 50 Z" fill="#38bdf8" stroke="#111827" stroke-width="1.5"/>
          </g>

          <g class="face-cast">
            <path d="M67 54 L80 57 L80 64 L68 63 Z" fill="#bbf7d0" stroke="#111827" stroke-width="2.2"/>
            <path d="M89 57 L102 54 L101 63 L89 64 Z" fill="#bbf7d0" stroke="#111827" stroke-width="2.2"/>
            <circle cx="75.5" cy="60" r="2.2" fill="#facc15"/>
            <circle cx="94.5" cy="60" r="2.2" fill="#facc15"/>
            <path d="M65 50 L81 55 M104 50 L88 55" stroke="#111827" stroke-width="3" stroke-linecap="round"/>
            <path d="M77 68 Q86 65 95 68 L93 77 Q86 79 79 77 Z" fill="#7f1d1d" stroke="#111827" stroke-width="2.2"/>
            <path d="M79 69 L93 69 L92 72 L80 72 Z" fill="#ffffff"/>
          </g>
        </g>

        <!-- 翡翠星辰能量長弓與拉弦光箭 -->
        <g>
          <polyline points="118,40 88,92 118,144" fill="none" stroke="#dcfce7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M114 36 C152 54, 152 130, 114 148 L122 140 C142 122, 142 62, 122 44 Z" fill="url(#syl_bow_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <polygon points="138,92 148,84 146,92 148,100" fill="#facc15" stroke="#111827" stroke-width="2"/>
          <circle cx="88" cy="92" r="6.5" fill="#fef3c7" stroke="#111827" stroke-width="2.4"/>
          <circle cx="132" cy="92" r="7" fill="#fef3c7" stroke="#111827" stroke-width="2.4"/>
          <line x1="88" y1="92" x2="164" y2="92" stroke="#fef08a" stroke-width="5" stroke-linecap="round"/>
          <line x1="88" y1="92" x2="164" y2="92" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
          <polygon points="174,92 154,82 158,92 154,102" fill="#facc15" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M164 78 L166 86 L174 88 L166 90 L164 98 L162 90 L154 88 L162 86 Z" fill="#ffffff" opacity="0.9"/>
        </g>
      </svg>`;
    }
  },
  {
    id: 'titan',
    name: '鋼盾・鐵壁',
    short: '鋼盾鐵壁',
    en: 'TITAN',
    color: '#64748b',
    accent: '#e2e8f0',
    vfx: 'steel',
    defaultGender: 'm',
    superName: '裂地重擊波',
    superEn: 'EARTHSHAKER',
    superSub: '震盪重錘破盾',
    svg: (gender = 'm') => {
      const u = ++_heroSvgUid;
      const isF = gender === 'f';
      return `
      <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg" aria-label="鋼盾鐵壁">
        <defs>
          <radialGradient id="ttn_aura_${u}" cx="50%" cy="62%" r="55%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.92"/>
            <stop offset="55%" stop-color="#f59e0b" stop-opacity="0.68"/>
            <stop offset="100%" stop-color="#475569" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="ttn_steel_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e2e8f0"/>
            <stop offset="48%" stop-color="#64748b"/>
            <stop offset="100%" stop-color="#1e293b"/>
          </linearGradient>
          <linearGradient id="ttn_gold_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#92400e"/>
          </linearGradient>
          <radialGradient id="ttn_core_${u}" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#0369a1"/>
          </radialGradient>
        </defs>

        <!-- 爆發氣場 (KI AURA + 震地金波) -->
        <g class="ki-aura">
          <path d="M18 166 L14 114 L28 118 L24 60 L50 70 L66 12 L88 32 L108 10 L122 50 L150 40 L144 92 L166 94 L154 166 Z" fill="url(#ttn_aura_${u})" stroke="#fde047" stroke-width="2.2" stroke-linejoin="round"/>
          <polygon points="24,158 34,140 44,158" fill="#cbd5e1" stroke="#111827" stroke-width="2"/>
          <polygon points="136,158 148,138 158,158" fill="#cbd5e1" stroke="#111827" stroke-width="2"/>
        </g>

        ${isF ? `<!-- 女武神高馬尾能量光束髮尾 -->
          <path d="M62 32 C34 24, 16 48, 16 86 C28 74, 34 86, 30 104 C48 92, 58 68, 66 44 Z" fill="#38bdf8" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M58 36 C40 36, 26 56, 24 78" fill="none" stroke="#e0f2fe" stroke-width="2.8" stroke-linecap="round"/>` : ''}

        <!-- 左手重裝鋼鐵塔盾 -->
        <g>
          <path d="M22 72 L54 68 L56 124 L36 138 L18 122 Z" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <path d="M28 78 L48 75 L49 118 L36 128 L25 116 Z" fill="#334155" stroke="#cbd5e1" stroke-width="1.8"/>
          <polygon points="37,88 45,100 37,112 29,100" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2"/>
        </g>

        <!-- 雙腿（男：重甲巨腿 / 女：修長女武神裝甲靴） -->
        <g>
          ${isF
            ? `<path d="M60 124 L52 152 L70 156 L78 126 Z" fill="#1e293b" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M90 124 L98 152 L116 148 L106 122 Z" fill="#1e293b" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M48 146 L74 148 L76 164 L42 164 Z" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M96 146 L124 146 L128 164 L92 164 Z" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M50 151 L72 152 M98 151 L122 151" stroke="#facc15" stroke-width="2.8" stroke-linecap="round"/>`
            : `<rect x="52" y="122" width="24" height="34" rx="5" fill="#334155" stroke="#111827" stroke-width="3"/>
               <rect x="92" y="122" width="24" height="34" rx="5" fill="#334155" stroke="#111827" stroke-width="3"/>
               <polygon points="50,130 78,130 74,142 54,142" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2.4"/>
               <polygon points="90,130 118,130 114,142 94,142" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2.4"/>
               <path d="M44 150 L80 150 L82 164 L40 164 Z" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
               <path d="M90 150 L128 150 L132 164 L88 164 Z" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>`}
        </g>

        <!-- 胸甲與肩甲（女：女武神裝甲戰裙） -->
        <g>
          <path d="${isF ? 'M54 74 L114 74 L108 118 L60 118 Z' : 'M46 72 L122 72 L116 126 L52 126 Z'}" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="3.2" stroke-linejoin="round"/>
          ${isF ? `<path d="M56 114 L112 114 L122 134 L46 134 Z" fill="#334155" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
            <path d="M48 128 L120 128 L122 134 L46 134 Z" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2"/>` : ''}
          <path d="${isF ? 'M38 70 L64 68 L62 88 L42 86 Z' : 'M32 66 C32 54, 58 54, 64 68 L62 94 L34 90 Z'}" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <path d="${isF ? 'M104 68 L130 70 L126 86 L106 88 Z' : 'M104 68 C110 54, 136 54, 136 66 L134 90 L106 94 Z'}" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="${isF ? 50 : 46}" cy="74" r="3" fill="#facc15" stroke="#111827" stroke-width="1.6"/>
          <circle cx="${isF ? 118 : 122}" cy="74" r="3" fill="#facc15" stroke="#111827" stroke-width="1.6"/>
          <circle cx="84" cy="96" r="${isF ? 12 : 14}" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2.8"/>
          <circle cx="84" cy="96" r="${isF ? 7.5 : 8.5}" fill="url(#ttn_core_${u})" stroke="#111827" stroke-width="2"/>
          <rect x="${isF ? 58 : 52}" y="112" width="${isF ? 52 : 64}" height="10" rx="3" fill="#1e293b" stroke="#111827" stroke-width="2.4"/>
          <rect x="74" y="113" width="20" height="8" rx="2" fill="#f59e0b" stroke="#111827" stroke-width="2"/>
        </g>

        <!-- 頭部（男：重鋼戰盔 / 女：女武神飛翼金冠與露臉精悍雙眸） -->
        <g>
          <path d="${isF ? 'M58 36 L34 22 L48 44 Z' : 'M58 32 L36 14 L54 42 Z'}" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="${isF ? 'M110 36 L134 22 L120 44 Z' : 'M110 32 L132 14 L114 42 Z'}" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M56 30 C64 16, 104 16, 112 30 L114 68 L54 68 Z" fill="${isF ? '#38bdf8' : `url(#ttn_steel_${u})`}" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          ${isF ? `<path d="M56 34 Q84 22 112 34 L110 44 Q84 36 58 44 Z" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="2.4"/>` : ''}
          <polygon points="84,18 92,38 84,46 76,38" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="2.2"/>
          <path d="M62 44 L106 44 L104 72 C96 78, 72 78, 64 72 Z" fill="${isF ? '#fef3c7' : '#fed7aa'}" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
          ${isF
            ? `<path d="M60 44 L72 38 L75 51 L84 40 L93 51 L104 38 L108 48 L60 48 Z" fill="#38bdf8" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>`
            : `<rect x="61" y="45" width="46" height="15" rx="4" fill="#0f172a" stroke="#111827" stroke-width="2.4"/>`}

          <g class="face-normal">
            ${isF
              ? `<path d="M67 52 L80 55 L80 61 L68 60 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
                 <path d="M88 55 L101 52 L100 60 L88 61 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
                 <circle cx="75" cy="57.5" r="2.6" fill="#0284c7"/><circle cx="93" cy="57.5" r="2.6" fill="#0284c7"/>
                 <circle cx="76" cy="56.5" r="1" fill="#ffffff"/><circle cx="94" cy="56.5" r="1" fill="#ffffff"/>
                 <path d="M65 51 L71 53 M103 51 L97 53" stroke="#111827" stroke-width="2.6" stroke-linecap="round"/>
                 <path d="M77 68 Q84 72 91 68" fill="none" stroke="#111827" stroke-width="2.4" stroke-linecap="round"/>`
              : `<polygon points="66,49 81,52 79,57 67,56" fill="#38bdf8"/>
                 <polygon points="102,49 87,52 89,57 101,56" fill="#38bdf8"/>
                 <line x1="69" y1="51" x2="77" y2="53" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
                 <line x1="99" y1="51" x2="91" y2="53" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
                 <path d="M75 68 L93 68" stroke="#111827" stroke-width="3" stroke-linecap="round"/>`}
          </g>

          <g class="face-hurt">
            <path d="M68 48 L79 53 L68 57 M100 48 L89 53 L100 57" fill="none" stroke="${isF ? '#111827' : '#f87171'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M74 64 L94 64 L92 71 L76 71 Z" fill="#ffffff" stroke="#111827" stroke-width="2.2"/>
            <line x1="81" y1="64" x2="81" y2="71" stroke="#111827" stroke-width="1.6"/>
            <line x1="87" y1="64" x2="87" y2="71" stroke="#111827" stroke-width="1.6"/>
            <path d="M114 42 L124 36 M115 48 L126 48" stroke="#facc15" stroke-width="2.4" stroke-linecap="round"/>
          </g>

          <g class="face-cast">
            <polygon points="65,48 82,52 80,58 66,57" fill="#fef08a" stroke="#111827" stroke-width="${isF ? 1.8 : 0}"/>
            <polygon points="103,48 86,52 88,58 102,57" fill="#fef08a" stroke="#111827" stroke-width="${isF ? 1.8 : 0}"/>
            <path d="M73 63 Q84 60 95 63 L93 73 Q84 76 75 73 Z" fill="#7f1d1d" stroke="#111827" stroke-width="2.2"/>
            <path d="M76 64 L92 64 L91 67 L77 67 Z" fill="#ffffff"/>
          </g>
        </g>

        <!-- 推進式裂地重力巨錘 -->
        <g>
          <line x1="112" y1="114" x2="144" y2="58" stroke="#111827" stroke-width="11" stroke-linecap="round"/>
          <line x1="112" y1="114" x2="144" y2="58" stroke="#cbd5e1" stroke-width="5.5" stroke-linecap="round"/>
          <g transform="rotate(28 144 58)">
            <rect x="118" y="34" width="50" height="32" rx="6" fill="url(#ttn_gold_${u})" stroke="#111827" stroke-width="3.2"/>
            <rect x="122" y="38" width="12" height="24" rx="2" fill="#475569" stroke="#111827" stroke-width="2"/>
            <rect x="152" y="38" width="12" height="24" rx="2" fill="#475569" stroke="#111827" stroke-width="2"/>
            <line x1="136" y1="42" x2="150" y2="42" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
          </g>
          <circle cx="122" cy="96" r="10" fill="url(#ttn_steel_${u})" stroke="#111827" stroke-width="2.8"/>
        </g>
      </svg>`;
    }
  },
  {
    id: 'nova',
    name: '星法・黎明',
    short: '星法黎明',
    en: 'NOVA',
    color: '#ec4899',
    accent: '#fbcfe8',
    vfx: 'star',
    defaultGender: 'f',
    superName: '曙光星隕砲',
    superEn: 'COSMIC METEOR',
    superSub: '星海光束貫穿',
    svg: (gender = 'f') => {
      const u = ++_heroSvgUid;
      const isF = gender !== 'm';
      return `
      <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg" aria-label="星法黎明">
        <defs>
          <radialGradient id="nva_aura_${u}" cx="50%" cy="60%" r="56%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
            <stop offset="48%" stop-color="#ec4899" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#7e22ce" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="nva_hat_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${isF ? '#f472b6' : '#a855f7'}"/>
            <stop offset="55%" stop-color="${isF ? '#db2777' : '#7e22ce'}"/>
            <stop offset="100%" stop-color="${isF ? '#6b21a8' : '#312e81'}"/>
          </linearGradient>
          <linearGradient id="nva_robe_${u}" x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stop-color="${isF ? '#ec4899' : '#7c3aed'}"/>
            <stop offset="58%" stop-color="${isF ? '#be185d' : '#4c1d95'}"/>
            <stop offset="100%" stop-color="${isF ? '#581c87' : '#1e1b4b'}"/>
          </linearGradient>
          <linearGradient id="nva_star_${u}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="45%" stop-color="#fef08a"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>

        <!-- 爆發氣場 (KI AURA + 宇宙星環) -->
        <g class="ki-aura">
          <path d="M22 166 C14 128, 28 96, 18 68 L40 82 C38 46, 56 22, 74 12 L84 32 C98 10, 118 18, 124 44 L148 36 C142 74, 162 96, 152 134 L160 166 Z" fill="url(#nva_aura_${u})" stroke="#fbcfe8" stroke-width="2" stroke-linejoin="round"/>
          <ellipse cx="88" cy="96" rx="68" ry="20" fill="none" stroke="#fef08a" stroke-width="2.2" stroke-dasharray="10 6" transform="rotate(-18 88 96)" opacity="0.85"/>
          <path d="M28 52 L31 60 L39 63 L31 66 L28 74 L25 66 L17 63 L25 60 Z" fill="#fef08a"/>
          <path d="M148 112 L150 118 L156 120 L150 122 L148 128 L146 122 L140 120 L146 118 Z" fill="#ffffff"/>
        </g>

        <!-- 魔導長袍（女：星輝魔導裙 / 男：星際魔導長大衣＋帥氣戰褲） -->
        <g>
          <path d="M62 82 C36 92, 22 118, 18 148 L52 142 L68 122 Z" fill="#6b21a8" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          ${isF
            ? `<path d="M58 80 L106 80 L122 158 L42 158 Z" fill="url(#nva_robe_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
               <path d="M44 148 L120 148 L122 158 L42 158 Z" fill="#facc15" stroke="#111827" stroke-width="2.4"/>
               <path d="M74 82 L90 82 L94 156 L70 156 Z" fill="#fdf2f8" stroke="#111827" stroke-width="2.2"/>
               <path d="M54 156 L72 156 L70 165 L48 165 Z" fill="#581c87" stroke="#111827" stroke-width="2.4"/>
               <path d="M92 156 L112 156 L118 165 L92 165 Z" fill="#581c87" stroke="#111827" stroke-width="2.4"/>`
            : `<path d="M62 122 L52 154 L70 158 L78 126 Z" fill="#1e1b4b" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M88 122 L98 154 L116 150 L104 122 Z" fill="#1e1b4b" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
               <path d="M48 150 L72 153 L74 165 L42 165 Z" fill="#581c87" stroke="#111827" stroke-width="2.6"/>
               <path d="M94 150 L118 148 L124 165 L92 165 Z" fill="#581c87" stroke="#111827" stroke-width="2.6"/>
               <path d="M56 80 L108 80 L114 140 L94 134 L82 118 L70 134 L50 140 Z" fill="url(#nva_robe_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
               <path d="M72 80 L92 80 L88 120 L76 120 Z" fill="#fdf2f8" stroke="#111827" stroke-width="2.2"/>`}
          <polygon points="82,92 86,102 97,102 88,109 92,120 82,113 72,120 76,109 67,102 78,102" fill="url(#nva_star_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M52 78 Q82 94 112 78 L116 92 Q82 108 48 92 Z" fill="${isF ? '#9d174d' : '#4c1d95'}" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        </g>

        <!-- 頭部＋大魔導巫師帽（女：飄逸金髮雙鬢 / 男：俐落金短髮） -->
        <g>
          ${isF
            ? `<path d="M56 54 L42 94 L64 82 Z M106 54 L120 94 L98 82 Z" fill="#fde047" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>`
            : `<path d="M56 52 L50 66 L64 64 Z M106 52 L112 66 L98 64 Z" fill="#fde047" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>`}
          <path d="M62 50 L104 50 L104 64 C104 75, 94 82, 84 82 C73 82, 62 75, 62 63 Z" fill="#fef3c7" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M60 50 L72 44 L76 58 L84 46 L92 58 L104 46 L106 56 L60 56 Z" fill="#fde047" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>

          <g class="face-normal">
            <path d="M67 59 L79 61 L79 68 L68 67 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <path d="M89 61 L101 59 L100 67 L89 68 Z" fill="#ffffff" stroke="#111827" stroke-width="2"/>
            <circle cx="74.5" cy="64" r="${isF ? 2.8 : 2.3}" fill="${isF ? '#9d174d' : '#6b21a8'}"/>
            <circle cx="94.5" cy="64" r="${isF ? 2.8 : 2.3}" fill="${isF ? '#9d174d' : '#6b21a8'}"/>
            <circle cx="75.5" cy="62.8" r="1.1" fill="#ffffff"/>
            <circle cx="95.5" cy="62.8" r="1.1" fill="#ffffff"/>
            ${isF ? `<path d="M65 58 L71 60 M103 58 L97 60" stroke="#111827" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="69" cy="70" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/><ellipse cx="99" cy="70" rx="3.2" ry="1.4" fill="#fb7185" opacity="0.45"/>` : ''}
            <path d="M66 56 L80 59 M102 56 L88 59" stroke="#111827" stroke-width="${isF ? 2.3 : 3}" stroke-linecap="round"/>
            <path d="M78 74 Q84 78 92 73" fill="none" stroke="#111827" stroke-width="2.2" stroke-linecap="round"/>
          </g>

          <g class="face-hurt">
            <path d="M68 59 L78 64 L68 68 M100 59 L90 64 L100 68" fill="none" stroke="#111827" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <ellipse cx="70" cy="71" rx="4.2" ry="2" fill="#ef4444" opacity="0.65"/>
            <ellipse cx="98" cy="71" rx="4.2" ry="2" fill="#ef4444" opacity="0.65"/>
            <path d="M77 73 L93 73 L91 79 L79 79 Z" fill="#ffffff" stroke="#111827" stroke-width="2.1"/>
            <line x1="83" y1="73" x2="83" y2="79" stroke="#111827" stroke-width="1.5"/>
            <line x1="88" y1="73" x2="88" y2="79" stroke="#111827" stroke-width="1.5"/>
            <path d="M107 55 C110 55, 111 61, 107 63 C104 61, 105 55, 107 55 Z" fill="#38bdf8" stroke="#111827" stroke-width="1.5"/>
          </g>

          <g class="face-cast">
            <path d="M67 58 L79 61 L79 68 L68 67 Z" fill="#fef08a" stroke="#111827" stroke-width="2.2"/>
            <path d="M89 61 L101 58 L100 67 L89 68 Z" fill="#fef08a" stroke="#111827" stroke-width="2.2"/>
            <circle cx="74.5" cy="64" r="2.2" fill="#ec4899"/>
            <circle cx="94.5" cy="64" r="2.2" fill="#ec4899"/>
            <path d="M65 55 L80 59 M103 55 L88 59" stroke="#111827" stroke-width="3" stroke-linecap="round"/>
            <path d="M77 72 Q84 70 92 72 L90 80 Q84 82 79 80 Z" fill="#7f1d1d" stroke="#111827" stroke-width="2.1"/>
            <path d="M79 73 L90 73 L89 76 L80 76 Z" fill="#ffffff"/>
          </g>

          <!-- 歪尖大魔導巫師帽 -->
          <path d="M40 50 C52 40, 114 40, 126 50 C112 58, 54 58, 40 50 Z" fill="${isF ? '#f472b6' : '#8b5cf6'}" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <path d="M52 48 L72 14 L54 10 L96 8 L112 48 Z" fill="url(#nva_hat_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
          <path d="M54 44 Q82 40 110 44 L112 49 Q82 45 52 49 Z" fill="#facc15" stroke="#111827" stroke-width="2.2"/>
          <polygon points="82,36 85,42 91,42 86,46 88,52 82,48 76,52 78,46 73,42 79,42" fill="#fef08a" stroke="#111827" stroke-width="1.8"/>
        </g>

        <!-- 曙光星辰魔導巨杖 -->
        <g>
          <line x1="118" y1="158" x2="142" y2="54" stroke="#111827" stroke-width="9.5" stroke-linecap="round"/>
          <line x1="118" y1="158" x2="142" y2="54" stroke="#fde68a" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M126 42 C118 58, 134 74, 152 68 C138 66, 132 54, 136 42 Z" fill="${isF ? '#f472b6' : '#a855f7'}" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"/>
          <polygon points="146,20 151,38 170,38 155,49 161,67 146,56 131,67 137,49 122,38 141,38" fill="url(#nva_star_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
          <circle cx="146" cy="46" r="5" fill="#ffffff" opacity="0.9"/>
          <circle cx="128" cy="108" r="7.5" fill="#fef3c7" stroke="#111827" stroke-width="2.5"/>
        </g>
      </svg>`;
    }
  }
];

/* ================= 隱藏彩蛋專屬神機：機神・ZAKK-Ω（不列於一般 6 英雄清單） ================= */
export const ZAKK_MECHA_HERO = {
  id: 'zakk_mecha',
  name: '機神',
  short: '機神',
  en: 'MECHA',
  color: '#facc15',
  accent: '#fef08a',
  vfx: 'zakk',
  defaultGender: 'm',
  superName: '終極機神殲滅砲',
  superEn: 'OMEGA ANNIHILATION',
  superSub: '機神全開破盾',
  svg: () => {
    const u = ++_heroSvgUid;
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg" aria-label="機神">
      <defs>
        <radialGradient id="zk_aura_${u}" cx="50%" cy="56%" r="56%">
          <stop offset="0%" stop-color="#fef08a" stop-opacity="0.96"/>
          <stop offset="48%" stop-color="#facc15" stop-opacity="0.68"/>
          <stop offset="80%" stop-color="#38bdf8" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="zk_white_${u}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#e2e8f0"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
        <linearGradient id="zk_dark_${u}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#475569"/>
          <stop offset="52%" stop-color="#1e293b"/>
          <stop offset="100%" stop-color="#090d16"/>
        </linearGradient>
        <linearGradient id="zk_gold_${u}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef9c3"/>
          <stop offset="42%" stop-color="#facc15"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
        <linearGradient id="zk_plasma_${u}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="45%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#0284c7"/>
        </linearGradient>
        <radialGradient id="zk_core_${u}" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="45%" stop-color="#38bdf8"/>
          <stop offset="85%" stop-color="#0369a1"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </radialGradient>
      </defs>

      <!-- 黃金機神氣場與浮游星環 (.ki-aura) -->
      <g class="ki-aura">
        <path d="M12 168 L10 112 L26 116 L18 54 L46 66 L62 8 L86 28 L108 6 L124 46 L154 34 L148 90 L170 96 L156 168 Z" fill="url(#zk_aura_${u})" stroke="#fde047" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="86" cy="96" rx="74" ry="20" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="10 6" opacity="0.72" transform="rotate(-14 86 96)"/>
        <polygon points="22,42 26,34 30,42 26,50" fill="#fef08a" stroke="#111827" stroke-width="1.6"/>
        <polygon points="146,28 150,20 154,28 150,36" fill="#38bdf8" stroke="#111827" stroke-width="1.6"/>
      </g>

      <!-- 背後超巨大黃金電漿光翼（左右 4 翼） -->
      <g>
        <!-- 左側主副光翼 -->
        <path d="M62 78 L8 28 L24 62 L6 70 L50 96 Z" fill="url(#zk_plasma_${u})" stroke="#111827" stroke-width="2.4" stroke-linejoin="round" opacity="0.92"/>
        <path d="M64 82 L14 38 L28 60 L54 88 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M58 98 L16 106 L32 120 L58 110 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- 右側主副光翼 -->
        <path d="M106 78 L162 24 L144 58 L164 68 L116 96 Z" fill="url(#zk_plasma_${u})" stroke="#111827" stroke-width="2.4" stroke-linejoin="round" opacity="0.92"/>
        <path d="M104 82 L156 34 L140 58 L112 88 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M110 98 L152 104 L138 118 L110 110 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
      </g>

      <!-- 雙肩重裝「終極超電磁軌道巨砲」(TWIN SHOULDER OMEGA MEGA-CANNONS) -->
      <g class="mecha-shoulder-cannons">
        <!-- 左肩巨砲（遠側砲身抬升架砲，朝前方瞄準） -->
        <path d="M36 62 L46 38 L94 42 L92 58 L46 58 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M44 40 L90 43 L88 51 L44 49 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2"/>
        <rect x="52" y="45" width="18" height="4.5" rx="1.5" fill="#38bdf8" stroke="#111827" stroke-width="1.2"/>
        <polygon points="88,40 100,42 98,59 86,58" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.2"/>
        <ellipse cx="99" cy="50.5" rx="3.2" ry="7.2" fill="#0f172a" stroke="#fef08a" stroke-width="1.8"/>
        <ellipse cx="99" cy="50.5" rx="1.8" ry="4.6" fill="#38bdf8"/>

        <!-- 右肩重型主砲（近側超粗重裝電磁巨砲，霸氣壓陣） -->
        <path d="M104 68 L110 38 L168 44 L165 66 L112 66 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M112 40 L162 45 L160 55 L112 52 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.2"/>
        <path d="M114 55 L158 57 L156 64 L114 63 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2"/>
        <rect x="120" y="47" width="12" height="5" rx="1.5" fill="#38bdf8" stroke="#111827" stroke-width="1.2"/>
        <rect x="136" y="48.5" width="12" height="5" rx="1.5" fill="#38bdf8" stroke="#111827" stroke-width="1.2"/>
        <polygon points="158,42 172,44 169,68 155,66" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.4"/>
        <ellipse cx="170.5" cy="56" rx="4.2" ry="10.2" fill="#0f172a" stroke="#fef08a" stroke-width="2"/>
        <ellipse cx="170.5" cy="56" rx="2.5" ry="6.8" fill="#38bdf8"/>
        <circle cx="170.5" cy="56" r="2.2" fill="#ffffff"/>
      </g>

      <!-- 腳底反重力電漿推進焰 -->
      <path d="M50 166 L58 178 L66 166 Z" fill="#38bdf8" opacity="0.88"/>
      <path d="M102 166 L110 178 L118 166 Z" fill="#38bdf8" opacity="0.88"/>

      <!-- 重裝機甲雙腿與噴射戰靴 -->
      <g>
        <!-- 左腿 -->
        <path d="M64 118 L50 144 L44 166 L74 166 L78 142 L80 120 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <polygon points="56,134 74,130 72,148 52,148" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.2"/>
        <path d="M42 158 L74 156 L76 168 L40 168 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="48" y="160" width="18" height="4" rx="1.5" fill="#facc15"/>
        <!-- 右腿 -->
        <path d="M90 120 L92 142 L96 166 L126 166 L118 144 L106 118 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <polygon points="96,130 114,134 118,148 98,148" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.2"/>
        <path d="M94 156 L126 158 L128 168 L92 168 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="102" y="160" width="18" height="4" rx="1.5" fill="#facc15"/>
      </g>

      <!-- 腰部裙甲與核心扣 -->
      <g>
        <polygon points="62,114 106,114 114,130 96,126 84,134 72,126 54,130" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="78,113 90,113 93,128 84,135 75,128" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="84,117 88,123 84,129 80,123" fill="#ef4444" stroke="#111827" stroke-width="1.4"/>
      </g>

      <!-- 機神重裝軀幹與 Z-CORE 電漿核心 -->
      <g>
        <path d="M52 74 L116 74 L108 115 L60 115 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
        <!-- 胸前深藍鋼甲 V 型裝甲板 -->
        <path d="M56 77 L84 89 L112 77 L106 108 L84 114 L62 108 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
        <!-- 左右金色散熱排氣口 -->
        <polygon points="60,84 73,88 71,100 61,97" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2"/>
        <polygon points="108,84 95,88 97,100 107,97" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2"/>
        <!-- 中央六角 Z-CORE 電漿爐 -->
        <polygon points="84,82 95,89 95,102 84,109 73,102 73,89" fill="url(#zk_core_${u})" stroke="#fde047" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M78 90 L90 90 L79 101 L90 101" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      </g>

      <!-- 左臂重裝護盾拳 -->
      <g>
        <path d="M40 86 L24 106 L34 128 L52 122 L54 96 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M22 104 L36 100 L44 126 L26 130 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="34" cy="115" r="4.5" fill="#38bdf8" stroke="#111827" stroke-width="1.6"/>
      </g>

      <!-- 左右超霸氣帝王黃金肩甲 -->
      <g>
        <!-- 左肩甲 -->
        <path d="M32 68 L62 64 L58 92 L26 88 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M26 62 L58 58 L60 72 L24 76 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="34" y="77" width="16" height="5" rx="2" fill="#38bdf8" stroke="#111827" stroke-width="1.4"/>
        <!-- 右肩甲 -->
        <path d="M106 64 L138 68 L144 88 L110 92 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M110 58 L144 62 L146 76 L108 72 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="118" y="77" width="16" height="5" rx="2" fill="#38bdf8" stroke="#111827" stroke-width="1.4"/>
      </g>

      <!-- 機神頭部裝甲 + 帝王黃金 V 字天線冠（對齊 3 階段戰損座標 yOff=-3） -->
      <g>
        <!-- 頭盔主體 -->
        <path d="M62 40 L72 28 L96 28 L106 40 L104 64 L84 73 L64 64 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- 頭頂感應器冠 -->
        <path d="M77 22 L91 22 L94 34 L74 34 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="80" y="25" width="8" height="5" rx="1" fill="#38bdf8"/>
        <!-- 雙側耳部通訊天線 -->
        <rect x="57" y="42" width="6" height="16" rx="2" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2"/>
        <rect x="105" y="42" width="6" height="16" rx="2" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2"/>
        <!-- 深邃機甲眼眶暗槽 -->
        <path d="M64 44 L104 44 L102 58 L84 62 L66 58 Z" fill="#090d16" stroke="#111827" stroke-width="2"/>

        <!-- 正常表情：雙銳利青光光學機甲眼 (.face-normal) -->
        <g class="face-normal">
          <polygon points="67,47 81,51 80,56 68,55" fill="#38bdf8"/>
          <polygon points="101,47 87,51 88,56 100,55" fill="#38bdf8"/>
          <polygon points="70,49 78,51 77,53 71,52" fill="#ffffff"/>
          <polygon points="98,49 90,51 91,53 97,52" fill="#ffffff"/>
        </g>

        <!-- 受擊表情：紅白過載閃爍裂紋護目鏡 (.face-hurt) -->
        <g class="face-hurt">
          <path d="M67 47 L81 55 M81 47 L67 55" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M87 47 L101 55 M101 47 L87 55" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M74 63 L94 63" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>
        </g>

        <!-- 攻擊／必殺表情：全功率黃金超頻雙眼＋能量橫貫光束 (.face-cast) -->
        <g class="face-cast">
          <polygon points="65,46 82,50 81,57 67,56" fill="#fef08a"/>
          <polygon points="103,46 86,50 87,57 101,56" fill="#fef08a"/>
          <line x1="60" y1="52" x2="108" y2="52" stroke="#ffffff" stroke-width="2.2" opacity="0.9"/>
          <circle cx="75" cy="52" r="2.2" fill="#ffffff"/>
          <circle cx="93" cy="52" r="2.2" fill="#ffffff"/>
        </g>

        <!-- 裝甲下巴與呼吸口散熱片 -->
        <path d="M72 59 L96 59 L93 69 L84 73 L75 69 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="78" y1="63" x2="90" y2="63" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="80" y1="67" x2="88" y2="67" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/>
        <polygon points="81,69 87,69 84,74" fill="#ef4444" stroke="#111827" stroke-width="1.5"/>

        <!-- 超帥帝王雙層黃金 V 字角冠 -->
        <path d="M84 40 L44 16 L54 34 L84 46 L114 34 L124 16 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M84 36 L60 12 L68 30 L84 40 L100 30 L108 12 Z" fill="#fef08a" stroke="#111827" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="84,31 90,39 84,47 78,39" fill="#ef4444" stroke="#111827" stroke-width="2"/>
        <circle cx="84" cy="38" r="2" fill="#ffffff"/>
      </g>

      <!-- 右臂一體化重裝巨砲：終極聚能加農主砲 (OMEGA SIEGE BUSTER CANNON) -->
      <g>
        <!-- 重甲連結肩肘護環 -->
        <path d="M108 90 L124 90 L124 120 L104 116 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <!-- 超粗重裝巨砲後座機匣 -->
        <path d="M104 86 L154 88 L162 96 L162 118 L154 126 L104 124 Z" fill="url(#zk_dark_${u})" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>
        <!-- 砲身上層白金裝甲護罩 -->
        <path d="M108 88 L154 90 L158 100 L108 99 Z" fill="url(#zk_white_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- 砲身下層黃金散熱穩定鰭 -->
        <path d="M110 115 L154 116 L158 126 L114 128 Z" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- 三道發光青藍電漿聚能導軌 -->
        <rect x="114" y="102" width="10" height="10" rx="2" fill="#38bdf8" stroke="#111827" stroke-width="1.6"/>
        <rect x="128" y="102" width="10" height="10" rx="2" fill="#38bdf8" stroke="#111827" stroke-width="1.6"/>
        <rect x="142" y="102" width="10" height="10" rx="2" fill="#fef08a" stroke="#111827" stroke-width="1.6"/>
        <!-- 巨型雙層黃金擴散砲口 -->
        <polygon points="154,84 170,86 173,107 170,128 154,130" fill="url(#zk_gold_${u})" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <ellipse cx="171" cy="107" rx="5.5" ry="18.5" fill="#090d16" stroke="#fef08a" stroke-width="2.2"/>
        <!-- 砲口超載聚能光核 -->
        <ellipse cx="171" cy="107" rx="3.8" ry="13.5" fill="url(#zk_plasma_${u})"/>
        <ellipse cx="171.5" cy="107" rx="2.2" ry="7.5" fill="#ffffff"/>
        <!-- 砲口前緣能量星芒 -->
        <path d="M172 95 L174 104 L180 107 L174 110 L172 119 L170 110 L164 107 L170 104 Z" fill="#fef08a" opacity="0.92"/>
      </g>
    </svg>`;
  }
};

export const ONI_BOSS_HERO = {
  id: 'oni_boss',
  name: '獄炎修羅',
  short: '獄炎修羅',
  title: '黑曜鬼武神',
  element: '鬼火・破邪金棒',
  color: '#f59e0b',
  sub: '#dc2626',
  glow: 'rgba(245, 158, 11, 0.48)',
  defaultGender: 'm',
  isBoss: true,
  svg: () => ZAKK_MECHA_HERO.svg('m')
};

export const SHONEN_MOB_HEROES = {
  mob_slime_knight: {
    id: 'mob_slime_knight', name: '史萊姆騎士', short: '史萊姆騎士', title: '水藍見習騎士',
    element: '水刃・圓盾', color: '#38bdf8', sub: '#2563eb', glow: 'rgba(56, 189, 248, 0.45)',
    defaultGender: 'm', isMob: true, svg: () => ZAKK_MECHA_HERO.svg('m')
  },
  mob_goblin_rogue: {
    id: 'mob_goblin_rogue', name: '哥布林雙刀兵', short: '哥布林雙刀兵', title: '疾風斥候',
    element: '雙刃・疾風', color: '#84cc16', sub: '#ca8a04', glow: 'rgba(132, 204, 22, 0.45)',
    defaultGender: 'm', isMob: true, svg: () => ZAKK_MECHA_HERO.svg('m')
  },
  mob_phantom_mage: {
    id: 'mob_phantom_mage', name: '幽靈提燈法師', short: '幽靈提燈法師', title: '星夜提燈使',
    element: '紫焰・提燈', color: '#a855f7', sub: '#6366f1', glow: 'rgba(168, 85, 247, 0.45)',
    defaultGender: 'm', isMob: true, svg: () => ZAKK_MECHA_HERO.svg('m')
  },
  mob_clockwork_gunner: {
    id: 'mob_clockwork_gunner', name: '發條砲手', short: '發條砲手', title: '黃銅玩具砲兵',
    element: '火花・發條砲', color: '#f59e0b', sub: '#0ea5e9', glow: 'rgba(245, 158, 11, 0.45)',
    defaultGender: 'm', isMob: true, svg: () => ZAKK_MECHA_HERO.svg('m')
  },
  mob_stone_golem: {
    id: 'mob_stone_golem', name: '石像守衛', short: '石像守衛', title: '古碑符文衛士',
    element: '符文・石錘', color: '#2dd4bf', sub: '#64748b', glow: 'rgba(45, 212, 191, 0.45)',
    defaultGender: 'm', isMob: true, svg: () => ZAKK_MECHA_HERO.svg('m')
  },
  mob_imp_lancer: {
    id: 'mob_imp_lancer', name: '小惡魔槍兵', short: '小惡魔槍兵', title: '緋翼突擊兵',
    element: '三叉戟・緋閃', color: '#f43f5e', sub: '#7c3aed', glow: 'rgba(244, 63, 94, 0.45)',
    defaultGender: 'm', isMob: true, svg: () => ZAKK_MECHA_HERO.svg('m')
  }
};

// 跨作聯動：熱血王道無盡爬塔怪物與魔王池（來自 zakk0610/mecha-type-wars，全 46 隻朝右去背 256×256 WebP）
// Tuple: [id, file, tier('boss'|1|2|3), name, title, element, color, sub, winQuote, loseQuote]
const MTW_TOWER_ROSTER_SPECS = [
  // === 輪替魔王（5 隻 + 既有 oni_boss = 6 大魔王）===
  ['mtw_enemy_boss', 'mtw_enemy_boss.webp', 'boss', '黑曜機龍王', '煉獄翼龍王', '黑炎・龍翼砲', '#f97316', '#7c2d12',
    '「吼喔喔！黑曜雙翼展開，這層高塔由本龍王鎮守！」', '「唔……竟然貫穿了黑曜裝甲！往更高層前進吧！」'],
  ['mtw_enemy_yokai_gattai', 'mtw_enemy_yokai_gattai.webp', 'boss', '百鬼合體大將', '三妖合體武神', '巨鑽・雷鼓炮', '#eab308', '#7e22ce',
    '「百鬼合體、氣勢無雙！接下我的超巨鑽突擊吧！」', '「轟隆……三妖合體居然被你拆解了，真有一套！」'],
  ['mtw_mecha_combine_aegisblade', 'mtw_mecha_combine_aegisblade.webp', 'boss', '聖藍劍盾王', '光劍聖盾合體', '聖劍・蒼穹盾', '#38bdf8', '#1d4ed8',
    '「劍盾合一、鐵壁無雙！想過這關先破我的聖盾！」', '「光劍收鋒……你的言靈之力值得這場勝利！」'],
  ['mtw_mecha_combine_railcannon', 'mtw_mecha_combine_railcannon.webp', 'boss', '赤核霸砲神', '重裝軌道砲王', '赤核・超電磁砲', '#f97316', '#dc2626',
    '「赤核出力全開！這門重裝軌道砲可不是擺設！」', '「砲管過熱……這股答題火力我服了！」'],
  ['mtw_mecha_combine_skywing', 'mtw_mecha_combine_skywing.webp', 'boss', '輝星掠空王', '星翼雙槍霸主', '星翼・光束雙槍', '#c084fc', '#ec4899',
    '「星翼展開、疾空制霸！跟得上我的光速連射嗎？」', '「雙翼折返……下一層的強敵正在等你呢！」'],

  // === 第 1 階（F1+ 解鎖：6 機甲敵兵 + 6 初階百鬼 + 7 基礎機甲 = 19 隻，加既有 6 小怪共 25 隻）===
  ['mtw_enemy_cube', 'mtw_enemy_cube.webp', 1, '暴走鐵犬', '裝甲獵犬', '鋼牙・突擊', '#94a3b8', '#ef4444',
    '「汪嗚！裝甲獵犬出動，咬緊題目別鬆懈！」', '「嗚嗷……鋼甲被打鬆了，這局算你厲害！」'],
  ['mtw_enemy_runner', 'mtw_enemy_runner.webp', 1, '狂風機豹', '疾走黑豹', '青電・高速爪', '#06b6d4', '#334155',
    '「刷！黑豹的速度可不會等你慢慢想喔！」', '「嘶……居然比我的加速還快！」'],
  ['mtw_enemy_tank', 'mtw_enemy_tank.webp', 1, '重甲鐵犀', '突擊裝甲犀', '鋼角・重裝衝撞', '#f97316', '#475569',
    '「轟隆！這副厚重鐵甲可沒那麼容易撞破！」', '「咚……鐵犀防線被突破了，幹得好！」'],
  ['mtw_enemy_ufo', 'mtw_enemy_ufo.webp', 1, '蜂翼偵察機', '空域毒蜂機', '翡翠翼・針刺彈', '#22c55e', '#7c3aed',
    '「嗡嗡！空中鎖定完成，準備接招吧！」', '「嗡……翅膀轉不動了，換你晉級！」'],
  ['mtw_enemy_bat', 'mtw_enemy_bat.webp', 1, '赤翼機蝠', '夜襲鋼蝠', '紅翼・音波衝擊', '#ef4444', '#475569',
    '「吱吱！暗夜鋼蝠俯衝襲擊，小心囉！」', '「吱呀……被你的精準答題打下來了！」'],
  ['mtw_enemy_artillery', 'mtw_enemy_artillery.webp', 1, '巨砲機蠍', '重砲鐵蠍', '尾砲・雙鉗夾擊', '#ca8a04', '#475569',
    '「喀嚓！蠍尾巨砲鎖定目標，開火！」', '「喀滋……尾砲卡彈了，你過關啦！」'],
  ['mtw_enemy_kappa', 'mtw_enemy_kappa.webp', 1, '鐵殼機河童', '鋼甲水妖', '龜甲・水壓拳', '#22c55e', '#0284c7',
    '「呱哈哈！別把頭頂的水皿打翻囉！」', '「呱哇……頭頂沒水啦，算你贏！」'],
  ['mtw_enemy_karakasa', 'mtw_enemy_karakasa.webp', 1, '獨眼機傘妖', '彈跳傘怪', '傘骨・彈跳突襲', '#ef4444', '#d97706',
    '「蹦蹦！單腳跳得再高也別看漏題目喔！」', '「啪答……傘面收起來了，繼續往上爬吧！」'],
  ['mtw_enemy_chochin', 'mtw_enemy_chochin.webp', 1, '提燈鬼火靈', '青焰燈籠妖', '青炎・鬼火噴射', '#f59e0b', '#38bdf8',
    '「呼哈哈！這團青色鬼火照亮你的破綻囉！」', '「噗嘶……燈籠的火熄掉了！」'],
  ['mtw_enemy_kamaitachi', 'mtw_enemy_kamaitachi.webp', 1, '疾風鐮鼬機', '雙鐮風獸', '雙鐮・旋風斬', '#14b8a6', '#84cc16',
    '「咻！雙鐮旋風一閃而過，追得上嗎？」', '「嗚哇！旋風被你的連擊吹散啦！」'],
  ['mtw_enemy_wanyudo', 'mtw_enemy_wanyudo.webp', 1, '炎輪鬼車機', '烈火鐵輪', '炎輪・高速碾壓', '#f97316', '#dc2626',
    '「轟隆隆！烈火車輪滾起來誰都擋不住！」', '「吱嘎……車輪煞住啦，這關讓你過！」'],
  ['mtw_enemy_yukionna', 'mtw_enemy_yukionna.webp', 1, '冰霜機雪女', '寒扇雪靈', '雪扇・冰風暴', '#38bdf8', '#6366f1',
    '「呼呼～在冰扇吹雪裡也能冷靜答題嗎？」', '「呀啊……這股熱血把冰雪都融化了呢！」'],
  ['mtw_mecha_shield', 'mtw_mecha_shield.webp', 1, '三角盾龍', '鐵衛獸機', '三犄・鐵壁防禦', '#0ea5e9', '#eab308',
    '「吼！三角盾龍堅不可摧，放馬過來吧！」', '「唔喔……防線被漂亮的連擊攻破了！」'],
  ['mtw_mecha_beam', 'mtw_mecha_beam.webp', 1, '翡翠迅猛龍', '光束龍機', '雙管・翡翠雷射', '#22c55e', '#15803d',
    '「嘶吼！背上雙管光束砲已充能完畢！」', '「嘎……你的反應比雷射還快！」'],
  ['mtw_mecha_falcon', 'mtw_mecha_falcon.webp', 1, '超音巨鷹', '疾空鷹機', '金翼・音速俯衝', '#eab308', '#38bdf8',
    '「唳！從高空俯衝下來的速度接得住嗎？」', '「唳呀……制空權讓給你了！」'],
  ['mtw_mecha_missile', 'mtw_mecha_missile.webp', 1, '暴龍重砲', '烈焰龍砲機', '飛彈倉・齊射', '#f97316', '#dc2626',
    '「吼嗷！肩上飛彈倉全彈發射！」', '「轟……彈藥清空，這回合算你贏！」'],
  ['mtw_mecha_saber', 'mtw_mecha_saber.webp', 1, '疾風光刃', '緋紅武士機', '光刃・居合一閃', '#ef4444', '#38bdf8',
    '「一刀定勝負！看清我這記光刃居合了嗎？」', '「漂亮的一擊！下次再來切磋劍術！」'],
  ['mtw_mecha_funnel', 'mtw_mecha_funnel.webp', 1, '星翼戰機', '浮游空戰機', '星光・高速機翼', '#a855f7', '#ec4899',
    '「引擎點火！星翼戰機高速掠過！」', '「機翼受損，緊急返航！你真強！」'],
  ['mtw_mecha_ace', 'mtw_mecha_ace.webp', 1, '銀河戰皇', '光翼聖騎機', '金翼・銀河重砲', '#facc15', '#6366f1',
    '「以銀河戰皇之名，正面接下你的挑戰！」', '「精彩絕倫的攻勢，期待你的下一戰！」'],

  // === 第 2 階（F11+ 解鎖：4 高階百鬼 + 7 進化機甲 + 5 人型機甲 = 16 隻）===
  ['mtw_enemy_raijin', 'mtw_enemy_raijin.webp', 2, '雷鼓機童子', '雲雷太鼓神', '雷鼓・落雷轟擊', '#a855f7', '#facc15',
    '「咚咚咚！敲響雷鼓，讓落雷考驗你的速度！」', '「劈啪……雷雲散開了，這層給你過！」'],
  ['mtw_enemy_kitsune', 'mtw_enemy_kitsune.webp', 2, '九尾咒狐機', '粉焰妖狐', '九尾・狐火幻陣', '#ec4899', '#be185d',
    '「嘻嘻～別被九尾狐火的幻術迷住眼囉！」', '「哎呀呀，竟然一眼看破所有狐火！」'],
  ['mtw_enemy_oni', 'mtw_enemy_oni.webp', 2, '赤鬼鐵棒手', '剛力鐵鬼', '狼牙棒・剛力重擊', '#dc2626', '#facc15',
    '「喝啊啊！嚐嚐本赤鬼這根鋼鐵狼牙棒！」', '「唔咕……力氣輸給你了，真夠熱血！」'],
  ['mtw_enemy_gashadokuro', 'mtw_enemy_gashadokuro.webp', 2, '骸骨機武將', '青刃骨武士', '幽刃・武士斬', '#10b981', '#94a3b8',
    '「喀啦喀啦……能擋下這把幽火太刀嗎？」', '「喀啦……骨甲散架了，武運昌隆！」'],
  ['mtw_mecha_shield_evo', 'mtw_mecha_shield_evo.webp', 2, '金裝三角盾龍', '強化鐵衛獸', '金甲・鐵壁突擊', '#0284c7', '#facc15',
    '「金甲裝配完成！更硬的盾牌就在眼前！」', '「居然連強化裝甲都劈開了，了不起！」'],
  ['mtw_mecha_beam_evo', 'mtw_mecha_beam_evo.webp', 2, '翠雷迅猛龍', '雙管光束龍', '翠雷・超頻光束', '#16a34a', '#22d3ee',
    '「雙管光束超頻啟動！準備好迎擊了嗎？」', '「系統冷卻中……你的速度更勝一籌！」'],
  ['mtw_mecha_falcon_evo', 'mtw_mecha_falcon_evo.webp', 2, '閃翼超音鷹', '強化空戰鷹', '閃翼・破空衝刺', '#facc15', '#2563eb',
    '「雙翼加速破音障！看我的閃電俯衝！」', '「好快的反擊，空戰之王換你當了！」'],
  ['mtw_mecha_missile_evo', 'mtw_mecha_missile_evo.webp', 2, '爆炎暴龍砲', '強化重砲龍', '爆炎・連發彈幕', '#ea580c', '#facc15',
    '「爆炎砲門全開！這波彈幕撐得住嗎？」', '「彈幕全被化解了，真是硬派實力！」'],
  ['mtw_mecha_saber_evo', 'mtw_mecha_saber_evo.webp', 2, '雙刃疾風武士', '強化緋紅武士', '雙刀・烈空十字斬', '#dc2626', '#38bdf8',
    '「雙刀出鞘！感受這記十字光刃的疾風！」', '「雙刃甘拜下風，你已達劍豪之境！」'],
  ['mtw_mecha_funnel_evo', 'mtw_mecha_funnel_evo.webp', 2, '超星翼戰機', '強化浮游戰機', '超星・浮游齊射', '#c084fc', '#f472b6',
    '「浮游羽翼全展開！全方位鎖定目標！」', '「浮游組件回收……這波交鋒太痛快了！」'],
  ['mtw_mecha_ace_evo', 'mtw_mecha_ace_evo.webp', 2, '耀光銀河戰皇', '覺醒光翼戰皇', '耀光・終極星砲', '#f59e0b', '#38bdf8',
    '「耀光雙翼全開！見識銀河戰皇的真本事！」', '「光翼收斂……你能一路攻到塔頂！」'],
  ['mtw_mecha_shield_humanoid', 'mtw_mecha_shield_humanoid.webp', 2, '重盾騎士', '人型鐵衛', '光能盾・堅守突刺', '#0ea5e9', '#f59e0b',
    '「人型模式展開！舉起光盾守護這道關卡！」', '「盾陣被突破了，你的實力獲得認可！」'],
  ['mtw_mecha_beam_humanoid', 'mtw_mecha_beam_humanoid.webp', 2, '狙擊遊俠', '人型光束兵', '瞄準鏡・精準光束', '#22c55e', '#10b981',
    '「準星鎖定完畢！零誤差射擊啟動！」', '「被搶先一步命中了，好精準的判斷！」'],
  ['mtw_mecha_falcon_humanoid', 'mtw_mecha_falcon_humanoid.webp', 2, '音速飛將', '人型空戰士', '雙槍・噴射突襲', '#eab308', '#38bdf8',
    '「噴射背包點火！音速飛將凌空參上！」', '「引擎熄火……你的手速比音速還快！」'],
  ['mtw_mecha_missile_humanoid', 'mtw_mecha_missile_humanoid.webp', 2, '防爆砲手', '人型飛彈機', '肩砲・重裝齊射', '#f97316', '#ef4444',
    '「防爆裝甲就位！火力覆蓋全場！」', '「裝甲過載了，這場硬仗是你贏了！」'],
  ['mtw_mecha_funnel_humanoid', 'mtw_mecha_funnel_humanoid.webp', 2, '銀翼空騎', '人型浮游機', '銀翼・浮游光束', '#a855f7', '#38bdf8',
    '「銀翼啟動！浮游武裝聽我號令！」', '「銀翼收合，前方還有更強的試煉喔！」'],

  // === 第 3 階（F21+ 解鎖：1 深層百鬼 + 5 人型進化機甲 = 6 隻）===
  ['mtw_enemy_menreiki', 'mtw_enemy_menreiki.webp', 3, '附身面靈機', '百面傀儡師', '假面・絲線操偶', '#9333ea', '#f43f5e',
    '「咯咯咯……百張假面之中，你看得清真相嗎？」', '「面具碎裂了……真是毫不動搖的雙眼！」'],
  ['mtw_mecha_shield_humanoid_evo', 'mtw_mecha_shield_humanoid_evo.webp', 3, '蒼穹重盾騎士', '強化人型鐵衛', '蒼穹・六角聖盾', '#0284c7', '#f59e0b',
    '「蒼穹聖盾展開！這就是鐵壁騎士的極致！」', '「連蒼穹聖盾都被正面擊穿，佩服！」'],
  ['mtw_mecha_beam_humanoid_evo', 'mtw_mecha_beam_humanoid_evo.webp', 3, '極光狙擊遊俠', '強化光束遊俠', '極光・長管狙擊砲', '#10b981', '#22d3ee',
    '「極光長砲充能完成，百步穿楊一擊決勝！」', '「狙擊線被看穿了，真是頂尖強者！」'],
  ['mtw_mecha_falcon_humanoid_evo', 'mtw_mecha_falcon_humanoid_evo.webp', 3, '雷隼音速飛將', '強化音速飛將', '雷翼・超音雙擊', '#facc15', '#38bdf8',
    '「雷隼金翼展開！見識最速空戰的威力！」', '「雷翼停轉……這份專注力無人能敵！」'],
  ['mtw_mecha_missile_humanoid_evo', 'mtw_mecha_missile_humanoid_evo.webp', 3, '烈焰重裝砲手', '強化飛彈重砲', '烈焰・雙肩巨砲', '#ea580c', '#dc2626',
    '「雙肩重砲全彈待發！感受最熾熱的火力！」', '「全彈打空還是擋不住你，太猛了！」'],
  ['mtw_mecha_funnel_humanoid_evo', 'mtw_mecha_funnel_humanoid_evo.webp', 3, '星輝銀翼空騎', '強化浮游空騎', '星輝・全領域浮游砲', '#c084fc', '#ec4899',
    '「星輝浮游翼全解放！迎接高塔深層的洗禮！」', '「星輝散落……你已經具備征服高塔的實力！」']
];

export const SHONEN_TOWER_BOSS_HEROES = {
  oni_boss: ONI_BOSS_HERO
};

const _mtwWinQuotes = {};
const _mtwLoseQuotes = {};
const _mtwSpriteAssets = {};
const _towerTier1Ids = Object.keys(SHONEN_MOB_HEROES);
const _towerTier2Ids = [];
const _towerTier3Ids = [];

const _mtwLowPortraitIds = new Set([
  'mtw_enemy_artillery',
  'mtw_enemy_runner',
  'mtw_enemy_tank',
  'mtw_enemy_bat',
  'mtw_mecha_funnel',
  'mtw_mecha_funnel_evo'
]);

for (const [id, file, tier, name, title, element, color, sub, winQuote, loseQuote] of MTW_TOWER_ROSTER_SPECS) {
  const isBoss = tier === 'boss';
  const entry = {
    id,
    name,
    short: name,
    title,
    element,
    color,
    sub,
    glow: `${color}73`,
    defaultGender: 'm',
    ...(isBoss ? { isBoss: true } : { isMob: true }),
    svg: () => ZAKK_MECHA_HERO.svg('m')
  };
  if (isBoss) {
    SHONEN_TOWER_BOSS_HEROES[id] = entry;
  } else {
    SHONEN_MOB_HEROES[id] = entry;
    if (tier === 1) _towerTier1Ids.push(id);
    else if (tier === 2) _towerTier2Ids.push(id);
    else _towerTier3Ids.push(id);
  }
  _mtwWinQuotes[id] = [winQuote];
  _mtwLoseQuotes[id] = loseQuote;
  const pvb = _mtwLowPortraitIds.has(id) ? '20 46 140 98' : '20 18 140 98';
  _mtwSpriteAssets[id] = {
    m: `assets/shonen/${file}`,
    f: `assets/shonen/${file}`,
    square: true,
    portraitVbM: pvb,
    portraitVbF: pvb
  };
}

export const SHONEN_TOWER_BOSS_IDS = Object.keys(SHONEN_TOWER_BOSS_HEROES);

export const SHONEN_TOWER_MOB_TIERS = {
  tier1: _towerTier1Ids,
  tier2: _towerTier2Ids,
  tier3: _towerTier3Ids
};

export function getShonenTowerMobPool(floor = 1) {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  if (f >= 21) return [...SHONEN_TOWER_MOB_TIERS.tier1, ...SHONEN_TOWER_MOB_TIERS.tier2, ...SHONEN_TOWER_MOB_TIERS.tier3];
  if (f >= 11) return [...SHONEN_TOWER_MOB_TIERS.tier1, ...SHONEN_TOWER_MOB_TIERS.tier2];
  return [...SHONEN_TOWER_MOB_TIERS.tier1];
}

export function pickShonenTowerEnemyId(floorCfg, opts = {}) {
  if (!floorCfg) return SHONEN_TOWER_MOB_TIERS.tier1[0];
  if (floorCfg.isHiddenDragon || floorCfg.heroId === 'zakk_mecha') return 'zakk_mecha';
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const pickOne = (pool) => {
    const raw = rng();
    const safe = (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw < 1) ? raw : 0;
    return pool[Math.floor(safe * pool.length)] || pool[0];
  };
  if (floorCfg.boss) {
    const recent = Array.isArray(opts.recentBossIds) ? opts.recentBossIds.slice(-3) : [];
    const filtered = SHONEN_TOWER_BOSS_IDS.filter(id => !recent.includes(id));
    return pickOne(filtered.length ? filtered : SHONEN_TOWER_BOSS_IDS);
  }
  const unlocked = getShonenTowerMobPool(floorCfg.floor || 1);
  const recent = Array.isArray(opts.recentEnemyIds) ? opts.recentEnemyIds.slice(-12) : [];
  const filtered = unlocked.filter(id => !recent.includes(id));
  return pickOne(filtered.length ? filtered : unlocked);
}

export const SHONEN_MOB_MAP = {
  blaze: 'mob_imp_lancer',
  frost: 'mob_slime_knight',
  volt: 'mob_goblin_rogue',
  sylvia: 'mob_clockwork_gunner',
  titan: 'mob_stone_golem',
  nova: 'mob_phantom_mage'
};


export const DEFAULT_HERO_STATS = {
  blaze:  { role: '爆裂猛攻型', hp: 1950, atk: 120, def: 5,  mag: 280, ult: 350, aiSpeed: 0.92, aiHealHp: 0.32, aiStyle: '偏快強攻 · 愛用必殺技壓制（血量低於 32% 才補血）' },
  frost:  { role: '全能騎士型', hp: 2050, atk: 105, def: 12, mag: 340, ult: 320, aiSpeed: 1.00, aiHealHp: 0.50, aiStyle: '冷靜均衡 · 半血會先補血、平常穩健進攻' },
  volt:   { role: '刺客必殺型', hp: 1800, atk: 115, def: 0,  mag: 260, ult: 420, aiSpeed: 0.85, aiHealHp: 0.25, aiStyle: '反應極快 · 愛用高傷必殺技（血量低於 25% 才補血）' },
  sylvia: { role: '聖光治癒型', hp: 2000, atk: 95,  def: 8,  mag: 480, ult: 290, aiSpeed: 1.02, aiHealHp: 0.72, aiStyle: '擅長補血 · 血量低於 72% 就會優先補血' },
  titan:  { role: '重裝坦克型', hp: 2450, atk: 90,  def: 22, mag: 360, ult: 280, aiSpeed: 1.12, aiHealHp: 0.62, aiStyle: '高防高血 · 反應稍慢但耐打，血量低於 62% 會補血' },
  nova:   { role: '星辰法爆型', hp: 1850, atk: 95,  def: 4,  mag: 440, ult: 390, aiSpeed: 0.96, aiHealHp: 0.55, aiStyle: '攻守兼備 · 受傷會大口補血，血量安全時放高傷必殺' }
};

export const HERO_WIN_QUOTES = {
  blaze: [
    '「熱血還沒燃盡呢！下一場再來堂堂正正分高下！」',
    '「只要信念還在燃燒，我的烈焰就永遠不會熄滅！」',
    '「見識到爆炎連擊的真正威力了嗎！」'
  ],
  frost: [
    '「勝負已分。在絕對零度面前，任何破綻都逃不掉。」',
    '「冷靜與精準，就是貫穿戰場的最強冰槍。」',
    '「這場對決很精彩，期待下次再與你交手。」'
  ],
  volt: [
    '「眨眼的瞬間，勝負就已經決定了！這就是極速！」',
    '「跟得上我的雷光嗎？下次記得再快一點！」',
    '「閃電連斬之下，沒有追不上的言靈！」'
  ],
  sylvia: [
    '「風與星辰指引了箭矢的方向，這場對決真精彩！」',
    '「精準鎖定、一箭穿心，翡翠之風永不迷航！」',
    '「溫柔的聖光與銳利的星箭，缺一不可喔！」'
  ],
  titan: [
    '「哈哈哈哈！不動如山，這就是絕對防禦的威力！」',
    '「想擊碎我的鋼盾？再多練一百個言靈來挑戰吧！」',
    '「穩紮穩打、一錘定音，這就是鐵壁的勝利！」'
  ],
  nova: [
    '「星辰早已預言了這場勝利！願黎明之光照耀你！」',
    '「言靈化作星海墜落，這就是星法師的全力！」',
    '「看清星軌的瞬間，奇蹟就會降臨！」'
  ],
  zakk_mecha: [
    '「黃金魂出力 1000%！傳說武神機甲制霸言靈擂台！」',
    '「三門黃金巨砲齊發！堂堂正正轟碎所有難題！」',
    '「機神覺醒！沒有任何題目擋得住這道熱血光芒！」'
  ],
  oni_boss: [
    '「哈哈哈哈！這就是鬼武神狼牙棒的真正威力！」',
    '「在修羅面前，沒有半調子的言靈能過關！」',
    '「還不夠熱血啊！多練幾個言靈再來挑戰本魔王！」'
  ],
  mob_slime_knight: ['「咕嚕咕嚕！別小看史萊姆騎士的劍術喔！」'],
  mob_goblin_rogue: ['「嘿嘿！動作太慢的話，雙刀可不等人！」'],
  mob_phantom_mage: ['「呼呼～被提燈的紫火照到囉，再來一局吧！」'],
  mob_clockwork_gunner: ['「喀噠喀噠！發條上滿、火力全開！」'],
  mob_stone_golem: ['「穩如磐石，這道古碑防線可沒這麼好過！」'],
  mob_imp_lancer: ['「嘻嘻！接住我的緋紅三叉戟了嗎？」'],
  ..._mtwWinQuotes
};

export const HERO_LOSE_QUOTES = {
  blaze: '「差一點就追上了！這股熱血還沒完，再來一局！」',
  frost: '「這次是你比較快……下一局我不會再失手。」',
  volt: '「可惡，慢了一步！下回讓你見識真正的光速！」',
  sylvia: '「好厲害的對手！記住這幾個字，下次換我贏！」',
  titan: '「哈哈哈，打得真痛快！再戰一場，看我守到最後！」',
  nova: '「這一局學到不少呢，星光會指引我下一場逆轉！」',
  zakk_mecha: '「黃金核心重新充能中！這場很精彩，下一戰全力以赴！」',
  oni_boss: '「唔喔……竟能接下本大爺的破邪金棒！算你厲害！」',
  mob_slime_knight: '「咕嚕……鎧甲差點散掉了，算你厲害！」',
  mob_goblin_rogue: '「哎呀被追上了！下次我會跑得更快！」',
  mob_phantom_mage: '「噗哇～提燈的火苗被吹熄啦！」',
  mob_clockwork_gunner: '「喀噠……發條轉不動了，繼續向前挑戰吧！」',
  mob_stone_golem: '「轟隆……守衛認證通過，你可以繼續前進！」',
  mob_imp_lancer: '「唔！好強的言靈，這關算你贏！」',
  ..._mtwLoseQuotes
};

export const HERO_WIN_QUOTES_CYBER = {
  blaze: [
    '「霓虹暗巷裡最滾燙的拳頭！這場街頭局，我收下了！」',
    '「聽見了嗎？橘紅火花劃破黑夜的聲音！下一局隨時奉陪！」'
  ],
  frost: [
    '「街區氣溫歸零。在青光冰刃面前，你的破綻全被鎖定了。」',
    '「霓虹再閃耀，也比不上絕對零度的精準出手。」'
  ],
  volt: [
    '「電流比你的眨眼快三拍，這就是街區最速傳說！」',
    '「高壓雷弧貫穿整條暗巷，下次手速再練快點吧！」'
  ],
  sylvia: [
    '「霓虹風軌早已鎖定座標，每一箭都精準命中紅心！」',
    '「在混亂街區裡保持優雅與精準，才是真正的高手喔。」'
  ],
  titan: [
    '「哈哈哈！就算整條街的路障撞過來，也撼動不了我的重甲！」',
    '「硬扛到底、一錘破防！這就是街頭最強防線！」'
  ],
  nova: [
    '「霓虹天際線上的星軌早已寫好結局，壓倒性勝利！」',
    '「星隕指令啟動完成，整座街區都為這道光芒震動！」'
  ],
  zakk_mecha: [
    '「三門重裝軌道砲同步鎖定，整座霓虹街區已被機神接管！」',
    '「核心超載 1000%！轟!! 沒有任何題目擋得住這發巨砲！」'
  ]
};

export const CYBER_HERO_META = {
  blaze: {
    name: '熾 BLAZE',
    short: '熾 BLAZE',
    en: 'BLAZE',
    titleEn: 'THE NEON BRAWLER',
    color: '#ff5a1f',
    accent: '#00f0ff',
    superName: '街頭爆炎超載',
    superEn: 'NEON OVERDRIVE',
    superSub: '液壓爆炎破防'
  },
  frost: {
    name: '霜 FROST',
    short: '霜 FROST',
    en: 'FROST',
    titleEn: 'THE ZERO LANCER',
    color: '#38bdf8',
    accent: '#ffffff',
    superName: '極寒軌道穿刺',
    superEn: 'ZERO RAILGUN',
    superSub: '軌道冰槍凍結'
  },
  volt: {
    name: '霆 VOLT',
    short: '霆 VOLT',
    en: 'VOLT',
    titleEn: 'THE ARC PHANTOM',
    color: '#facc15',
    accent: '#00f0ff',
    superName: '高壓雷弧閃斬',
    superEn: 'VOLT PHANTOM',
    superSub: '電弧雙刀連斬'
  },
  sylvia: {
    name: '翠 SYLVIA',
    short: '翠 SYLVIA',
    en: 'SYLVIA',
    titleEn: 'THE NEON ARCHER',
    color: '#00f5a0',
    accent: '#00f0ff',
    superName: '全像星矢齊射',
    superEn: 'HOLO BARRAGE',
    superSub: '光能箭雨連射'
  },
  titan: {
    name: '鎧 TITAN',
    short: '鎧 TITAN',
    en: 'TITAN',
    titleEn: 'THE IRON BREAKER',
    color: '#f97316',
    accent: '#f8fafc',
    superName: '重裝震爆盾擊',
    superEn: 'AEGIS BREAKER',
    superSub: '推進巨盾震爆'
  },
  nova: {
    name: '星 NOVA',
    short: '星 NOVA',
    en: 'NOVA',
    titleEn: 'THE CODE ORACLE',
    color: '#ff2a85',
    accent: '#00f0ff',
    superName: '星隕指令轟炸',
    superEn: 'CYBER METEOR',
    superSub: '駭客星隕轟炸'
  },
  zakk_mecha: {
    name: '機神',
    short: '機神',
    en: 'OMEGA',
    titleEn: 'THE OMEGA DRAGON',
    color: '#00f0ff',
    accent: '#ff2a85',
    superName: '極光虛空龍吐息',
    superEn: 'OMEGA DRAGON BREATH',
    superSub: '極光龍息破盾'
  }
};

export const CYBER_SPRITE_ASSETS = {
  blaze: {
    m: 'assets/cyber/blaze_m.webp',
    f: 'assets/cyber/blaze_f.webp',
    dmgM: 'assets/cyber/blaze_dmg_m.webp',
    dmgF: 'assets/cyber/blaze_dmg_f.webp',
    koM: 'assets/cyber/blaze_ko_m.webp',
    koF: 'assets/cyber/blaze_ko_f.webp',
    cutinM: 'assets/cyber/blaze_cutin.webp',
    cutinF: 'assets/cyber/blaze_cutin_f.webp',
    portraitVbM: '48 2 84 56',
    portraitVbF: '46 3 86 57'
  },
  frost: {
    m: 'assets/cyber/frost_m.webp',
    f: 'assets/cyber/frost_f.webp',
    dmgM: 'assets/cyber/frost_dmg_m.webp',
    dmgF: 'assets/cyber/frost_dmg_f.webp',
    koM: 'assets/cyber/frost_ko_m.webp',
    koF: 'assets/cyber/frost_ko_f.webp',
    cutinM: 'assets/cyber/frost_cutin.webp',
    cutinF: 'assets/cyber/frost_cutin_f.webp',
    portraitVbM: '54 2 84 56',
    portraitVbF: '54 2 84 56'
  },
  volt: {
    m: 'assets/cyber/volt_m.webp',
    f: 'assets/cyber/volt_f.webp',
    dmgM: 'assets/cyber/volt_dmg_m.webp',
    dmgF: 'assets/cyber/volt_dmg_f.webp',
    koM: 'assets/cyber/volt_ko_m.webp',
    koF: 'assets/cyber/volt_ko_f.webp',
    cutinM: 'assets/cyber/volt_cutin.webp',
    cutinF: 'assets/cyber/volt_cutin_f.webp',
    portraitVbM: '52 2 84 56',
    portraitVbF: '50 2 86 57'
  },
  sylvia: {
    m: 'assets/cyber/sylvia_m.webp',
    f: 'assets/cyber/sylvia_f.webp',
    dmgM: 'assets/cyber/sylvia_dmg_m.webp',
    dmgF: 'assets/cyber/sylvia_dmg_f.webp',
    koM: 'assets/cyber/sylvia_ko_m.webp',
    koF: 'assets/cyber/sylvia_ko_f.webp',
    cutinM: 'assets/cyber/sylvia_cutin.webp',
    cutinF: 'assets/cyber/sylvia_cutin_f.webp',
    portraitVbM: '54 2 84 56',
    portraitVbF: '52 2 84 56'
  },
  titan: {
    m: 'assets/cyber/titan_m.webp',
    f: 'assets/cyber/titan_f.webp',
    dmgM: 'assets/cyber/titan_dmg_m.webp',
    dmgF: 'assets/cyber/titan_dmg_f.webp',
    koM: 'assets/cyber/titan_ko_m.webp',
    koF: 'assets/cyber/titan_ko_f.webp',
    cutinM: 'assets/cyber/titan_cutin.webp',
    cutinF: 'assets/cyber/titan_cutin_f.webp',
    portraitVbM: '32 2 86 57',
    portraitVbF: '32 2 86 57'
  },
  nova: {
    m: 'assets/cyber/nova_m.webp',
    f: 'assets/cyber/nova_f.webp',
    dmgM: 'assets/cyber/nova_dmg_m.webp',
    dmgF: 'assets/cyber/nova_dmg_f.webp',
    koM: 'assets/cyber/nova_ko_m.webp',
    koF: 'assets/cyber/nova_ko_f.webp',
    cutinM: 'assets/cyber/nova_cutin.webp',
    cutinF: 'assets/cyber/nova_cutin_f.webp',
    portraitVbM: '46 3 88 58',
    portraitVbF: '46 3 88 58'
  },
  zakk_mecha: {
    m: 'assets/cyber/mecha_stand.webp',
    f: 'assets/cyber/mecha_stand.webp',
    dmgM: 'assets/cyber/mecha_dmg.webp',
    dmgF: 'assets/cyber/mecha_dmg.webp',
    koM: 'assets/cyber/mecha_ko.webp',
    koF: 'assets/cyber/mecha_ko.webp',
    cutinM: 'assets/cyber/mecha_cutin.webp',
    cutinF: 'assets/cyber/mecha_cutin.webp',
    portraitVbM: '42 2 108 72',
    portraitVbF: '42 2 108 72'
  }
};

export const SHONEN_SPRITE_ASSETS = {
  blaze: {
    m: 'assets/shonen/blaze_m.webp',
    f: 'assets/shonen/blaze_f.webp',
    dmgM: 'assets/shonen/blaze_dmg_m.webp',
    dmgF: 'assets/shonen/blaze_dmg_f.webp',
    koM: 'assets/shonen/blaze_ko_m.webp',
    koF: 'assets/shonen/blaze_ko_f.webp',
    cutinM: 'assets/shonen/blaze_cutin.webp',
    cutinF: 'assets/shonen/blaze_cutin_f.webp',
    portraitVbM: '36 16 108 76',
    portraitVbF: '36 16 108 76'
  },
  frost: {
    m: 'assets/shonen/frost_m.webp',
    f: 'assets/shonen/frost_f.webp',
    dmgM: 'assets/shonen/frost_dmg_m.webp',
    dmgF: 'assets/shonen/frost_dmg_f.webp',
    koM: 'assets/shonen/frost_ko_m.webp',
    koF: 'assets/shonen/frost_ko_f.webp',
    cutinM: 'assets/shonen/frost_cutin.webp',
    cutinF: 'assets/shonen/frost_cutin_f.webp',
    portraitVbM: '36 16 108 76',
    portraitVbF: '34 15 112 78'
  },
  volt: {
    m: 'assets/shonen/volt_m.webp',
    f: 'assets/shonen/volt_f.webp',
    dmgM: 'assets/shonen/volt_dmg_m.webp',
    dmgF: 'assets/shonen/volt_dmg_f.webp',
    koM: 'assets/shonen/volt_ko_m.webp',
    koF: 'assets/shonen/volt_ko_f.webp',
    cutinM: 'assets/shonen/volt_cutin.webp',
    cutinF: 'assets/shonen/volt_cutin_f.webp',
    portraitVbM: '36 16 108 76',
    portraitVbF: '34 16 112 78'
  },
  sylvia: {
    m: 'assets/shonen/sylvia_m.webp',
    f: 'assets/shonen/sylvia_f.webp',
    dmgM: 'assets/shonen/sylvia_dmg_m.webp',
    dmgF: 'assets/shonen/sylvia_dmg_f.webp',
    koM: 'assets/shonen/sylvia_ko_m.webp',
    koF: 'assets/shonen/sylvia_ko_f.webp',
    cutinM: 'assets/shonen/sylvia_cutin.webp',
    cutinF: 'assets/shonen/sylvia_cutin_f.webp',
    portraitVbM: '36 16 108 76',
    portraitVbF: '36 18 108 76'
  },
  titan: {
    m: 'assets/shonen/titan_m.webp',
    f: 'assets/shonen/titan_f.webp',
    dmgM: 'assets/shonen/titan_dmg_m.webp',
    dmgF: 'assets/shonen/titan_dmg_f.webp',
    koM: 'assets/shonen/titan_ko_m.webp',
    koF: 'assets/shonen/titan_ko_f.webp',
    cutinM: 'assets/shonen/titan_cutin.webp',
    cutinF: 'assets/shonen/titan_cutin_f.webp',
    portraitVbM: '36 15 108 76',
    portraitVbF: '36 22 108 76'
  },
  nova: {
    m: 'assets/shonen/nova_m.webp',
    f: 'assets/shonen/nova_f.webp',
    dmgM: 'assets/shonen/nova_dmg_m.webp',
    dmgF: 'assets/shonen/nova_dmg_f.webp',
    koM: 'assets/shonen/nova_ko_m.webp',
    koF: 'assets/shonen/nova_ko_f.webp',
    cutinM: 'assets/shonen/nova_cutin.webp',
    cutinF: 'assets/shonen/nova_cutin_f.webp',
    portraitVbM: '34 10 112 82',
    portraitVbF: '34 4 112 84'
  },
  zakk_mecha: {
    m: 'assets/shonen/omega_m.webp',
    f: 'assets/shonen/omega_m.webp',
    dmgM: 'assets/shonen/omega_dmg_m.webp',
    dmgF: 'assets/shonen/omega_dmg_m.webp',
    koM: 'assets/shonen/omega_ko_m.webp',
    koF: 'assets/shonen/omega_ko_m.webp',
    cutinM: 'assets/shonen/omega_cutin.webp',
    cutinF: 'assets/shonen/omega_cutin.webp',
    portraitVbM: '30 12 120 84',
    portraitVbF: '30 12 120 84'
  },
  oni_boss: {
    m: 'assets/shonen/oni_boss_m.webp',
    f: 'assets/shonen/oni_boss_m.webp',
    dmgM: 'assets/shonen/oni_boss_dmg_m.webp',
    dmgF: 'assets/shonen/oni_boss_dmg_m.webp',
    koM: 'assets/shonen/oni_boss_ko_m.webp',
    koF: 'assets/shonen/oni_boss_ko_m.webp',
    cutinM: 'assets/shonen/oni_boss_cutin.webp',
    cutinF: 'assets/shonen/oni_boss_cutin.webp',
    portraitVbM: '30 12 120 84',
    portraitVbF: '30 12 120 84'
  },
  mob_slime_knight:     { m: 'assets/shonen/mob_slime_knight.webp',     f: 'assets/shonen/mob_slime_knight.webp',     portraitVbM: '30 14 120 84', portraitVbF: '30 14 120 84' },
  mob_goblin_rogue:     { m: 'assets/shonen/mob_goblin_rogue.webp',     f: 'assets/shonen/mob_goblin_rogue.webp',     portraitVbM: '32 18 116 82', portraitVbF: '32 18 116 82' },
  mob_phantom_mage:     { m: 'assets/shonen/mob_phantom_mage.webp',     f: 'assets/shonen/mob_phantom_mage.webp',     portraitVbM: '32 12 116 84', portraitVbF: '32 12 116 84' },
  mob_clockwork_gunner: { m: 'assets/shonen/mob_clockwork_gunner.webp', f: 'assets/shonen/mob_clockwork_gunner.webp', portraitVbM: '30 16 120 84', portraitVbF: '30 16 120 84' },
  mob_stone_golem:      { m: 'assets/shonen/mob_stone_golem.webp',      f: 'assets/shonen/mob_stone_golem.webp',      portraitVbM: '32 18 116 82', portraitVbF: '32 18 116 82' },
  mob_imp_lancer:       { m: 'assets/shonen/mob_imp_lancer.webp',       f: 'assets/shonen/mob_imp_lancer.webp',       portraitVbM: '30 18 120 84', portraitVbF: '30 18 120 84' },
  ..._mtwSpriteAssets
};

export function renderShonenHeroSvg(heroId, gender = 'm', opts = {}) {
  const isF = gender === 'f';
  const hiRes = SHONEN_SPRITE_ASSETS[heroId];
  const base = heroId === 'zakk_mecha'
    ? ZAKK_MECHA_HERO
    : (SHONEN_TOWER_BOSS_HEROES[heroId] || SHONEN_MOB_HEROES[heroId] || HEROES.find(h => h.id === heroId) || HEROES[0]);
  if (!hiRes) return base.svg(gender);
  const src = isF ? hiRes.f : hiRes.m;
  const includeStates = Boolean(opts && opts.includeStates);
  const dmgSrc = includeStates ? (isF ? hiRes.dmgF : hiRes.dmgM) : null;
  const koSrc = includeStates ? (isF ? hiRes.koF : hiRes.koM) : null;
  const cls = `hero-manga-svg shonen-hero-svg shonen-hires-svg${dmgSrc ? ' has-dmg-art' : ''}${koSrc ? ' has-ko-art' : ''}`;
  const mainBox = hiRes.square
    ? 'x="8" y="16" width="164" height="164"'
    : 'x="22.5" y="0" width="135" height="180"';
  return `
  <svg viewBox="0 0 180 180" width="100%" height="100%" class="${cls}" aria-label="${base.short || heroId}">
    <image class="sprite-main" href="${src}" ${mainBox} preserveAspectRatio="xMidYMax meet"/>
    ${dmgSrc ? `<image class="sprite-dmg" data-href="${dmgSrc}" ${mainBox} preserveAspectRatio="xMidYMax meet"/>` : ''}
    ${koSrc ? `<image class="sprite-ko" data-href="${koSrc}" x="2" y="42" width="176" height="138" preserveAspectRatio="xMidYMax meet"/>` : ''}
    <g class="face-normal"></g><g class="face-hurt"></g><g class="face-cast"></g>
  </svg>`;
}

function cyberInkAura(u, mainCol, subCol) {
  return `
    <!-- 黑白漫畫潑墨爆氣與霓虹閃電 (.ki-aura) -->
    <g class="ki-aura">
      <path d="M18 168 L10 116 L28 122 L16 64 L44 76 L62 12 L84 36 L108 8 L122 48 L152 32 L144 88 L170 94 L154 168 Z" fill="url(#cb_aura_${u})" stroke="${mainCol}" stroke-width="2.4" stroke-linejoin="round"/>
      <g fill="#05070c">
        <circle cx="22" cy="54" r="4.2"/><circle cx="30" cy="44" r="2.2"/><circle cx="152" cy="52" r="4.4"/>
        <circle cx="162" cy="66" r="2.4"/><circle cx="18" cy="140" r="3.6"/><circle cx="158" cy="144" r="3.8"/>
      </g>
      <g fill="${subCol}" opacity="0.9">
        <circle cx="28" cy="128" r="3"/><circle cx="146" cy="40" r="3.2"/><circle cx="156" cy="126" r="2.6"/>
      </g>
      <polyline points="14,96 34,82 26,104 42,92" fill="none" stroke="${mainCol}" stroke-width="2.4" stroke-linecap="round"/>
      <polyline points="164,84 146,72 154,94 138,84" fill="none" stroke="${subCol}" stroke-width="2.4" stroke-linecap="round"/>
    </g>`;
}

function cyberMangaFace(eyeCol, isF, opts = {}) {
  const { mask = false, visor = false, monocle = false } = opts;
  return `
    <!-- 漫畫冷白高對比臉部 -->
    <path d="M62 46 L106 46 L106 62 C106 73, 95 80, 85 80 C74 80, 62 73, 62 61 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M63 49 L70 49 L70 74 C65 70, 63 63, 63 56 Z" fill="#cbd5e1" opacity="0.72"/>
    <path d="M62 55 C57 55, 57 65, 63 65 Z" fill="#e2e8f0" stroke="#05070c" stroke-width="2.2"/>
    ${!isF ? `<circle cx="59.5" cy="64.5" r="1.7" fill="#05070c"/>` : `<circle cx="59.5" cy="64.5" r="2.1" fill="${eyeCol}" stroke="#05070c" stroke-width="1"/>`}

    <g class="face-normal">
      <path d="M67 55 L81 59 L81 64 L69 63 Z" fill="#ffffff" stroke="#05070c" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M90 59 L104 55 L102 63 L90 64 Z" fill="#ffffff" stroke="#05070c" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="76.5" cy="60.5" r="${isF ? 2.6 : 2.2}" fill="${eyeCol}"/>
      <circle cx="95.5" cy="60.5" r="${isF ? 2.6 : 2.2}" fill="${eyeCol}"/>
      <circle cx="77.4" cy="59.5" r="0.95" fill="#ffffff"/>
      <circle cx="96.4" cy="59.5" r="0.95" fill="#ffffff"/>
      ${isF ? `<path d="M64 54 L71 57 M106 54 L99 57" stroke="#05070c" stroke-width="2.8" stroke-linecap="round"/>` : ''}
      <path d="M65 52 L82 58 M106 52 L89 58" stroke="#05070c" stroke-width="${isF ? 2.5 : 3.2}" stroke-linecap="round"/>
      <path d="M85 64 L87 67 L84 68" fill="none" stroke="#05070c" stroke-width="1.8" stroke-linecap="round"/>
      ${mask ? '' : `<path d="M77 72 Q86 76 97 70" fill="none" stroke="#05070c" stroke-width="2.4" stroke-linecap="round"/>`}
    </g>

    <g class="face-hurt">
      <path d="M69 55 L80 60 L69 64 M103 55 L92 60 L103 64" fill="none" stroke="#05070c" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M77 70 L97 70 L95 76 L79 76 Z" fill="#ffffff" stroke="#05070c" stroke-width="2.2"/>
      <line x1="84" y1="70" x2="84" y2="76" stroke="#05070c" stroke-width="1.5"/>
      <line x1="90" y1="70" x2="90" y2="76" stroke="#05070c" stroke-width="1.5"/>
      <path d="M110 49 C113 49, 114 55, 110 57 C107 55, 108 49, 110 49 Z" fill="#00f0ff" stroke="#05070c" stroke-width="1.5"/>
    </g>

    <g class="face-cast">
      <path d="M66 54 L82 59 L81 64 L68 63 Z" fill="${eyeCol}" stroke="#05070c" stroke-width="2.2"/>
      <path d="M90 59 L105 54 L103 63 L90 64 Z" fill="${eyeCol}" stroke="#05070c" stroke-width="2.2"/>
      <line x1="63" y1="59" x2="108" y2="59" stroke="#ffffff" stroke-width="1.8" opacity="0.88"/>
      <path d="M64 51 L83 58 M107 51 L89 58" stroke="#05070c" stroke-width="3.5" stroke-linecap="round"/>
      ${mask ? '' : `<path d="M77 68 Q87 65 98 68 L95 77 Q87 79 79 77 Z" fill="#05070c" stroke="#05070c" stroke-width="2"/>
        <path d="M79 69 L96 69 L95 72 L80 72 Z" fill="#ffffff"/>`}
    </g>

    ${visor ? `<!-- 電光青半透明賽博護目鏡 -->
      <path d="M61 52 L107 52 L104 65 L86 63 L64 65 Z" fill="#00f0ff" fill-opacity="0.34" stroke="#00f0ff" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="66" y1="56" x2="82" y2="56" stroke="#ffffff" stroke-width="2" opacity="0.85"/>` : ''}
    ${monocle ? `<!-- 全息瞄準單眼雷達鏡 -->
      <rect x="87" y="52" width="21" height="14" rx="2.5" fill="#00f5a0" fill-opacity="0.32" stroke="#00f5a0" stroke-width="2"/>
      <circle cx="97.5" cy="59" r="3.2" fill="none" stroke="#ffffff" stroke-width="1.4"/>
      <line x1="87" y1="59" x2="108" y2="59" stroke="#00f5a0" stroke-width="1.2"/>` : ''}
    ${mask ? `<!-- 發光賽博機能防塵半面罩 -->
      <path d="M63 64 L85 68 L106 64 L103 77 L85 82 L66 77 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M71 71 L85 74 L99 71" fill="none" stroke="${eyeCol}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M75 76 L85 78 L95 76" fill="none" stroke="#00f0ff" stroke-width="1.8" stroke-linecap="round"/>` : ''}
  `;
}

export function renderCyberHeroSvg(heroId, gender = 'm', opts = {}) {
  const u = ++_heroSvgUid;
  const isF = gender === 'f';

  // 高精細賽博漫畫全比例原畫精靈（對戰內支援滿血站姿 / 半血戰損 / KO 跪地三態自動切換；設定頁與頭像僅載入主圖）
  const hiRes = CYBER_SPRITE_ASSETS[heroId];
  if (hiRes) {
    const meta = CYBER_HERO_META[heroId] || {};
    const src = isF ? hiRes.f : hiRes.m;
    const includeStates = Boolean(opts && opts.includeStates);
    const dmgSrc = includeStates ? (isF ? hiRes.dmgF : hiRes.dmgM) : null;
    const koSrc = includeStates ? (isF ? hiRes.koF : hiRes.koM) : null;
    const cls = `hero-manga-svg cyber-hero-svg cyber-hires-svg${dmgSrc ? ' has-dmg-art' : ''}${koSrc ? ' has-ko-art' : ''}`;
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="${cls}" aria-label="${meta.short || heroId}">
      <image class="sprite-main" href="${src}" x="22.5" y="0" width="135" height="180" preserveAspectRatio="xMidYMax meet"/>
      ${dmgSrc ? `<image class="sprite-dmg" data-href="${dmgSrc}" x="22.5" y="0" width="135" height="180" preserveAspectRatio="xMidYMax meet"/>` : ''}
      ${koSrc ? `<image class="sprite-ko" data-href="${koSrc}" x="2" y="42" width="176" height="138" preserveAspectRatio="xMidYMax meet"/>` : ''}
      <g class="face-normal"></g><g class="face-hurt"></g><g class="face-cast"></g>
    </svg>`;
  }

  // 1) BLAZE → 【霓拳・熾刃】直接致敬參考圖主角：黑潮高領青邊夾克＋街頭橘背帶＋青橘挑染黑髮＋爆炎液壓拳套！
  if (heroId === 'blaze') {
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg cyber-hero-svg" aria-label="霓拳熾刃">
      <defs>
        <radialGradient id="cb_aura_${u}" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.72"/>
          <stop offset="52%" stop-color="#ff5a1f" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="cb_fist_${u}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="48%" stop-color="#ff5a1f"/>
          <stop offset="100%" stop-color="#ff2a85"/>
        </linearGradient>
      </defs>
      ${cyberInkAura(u, '#00f0ff', '#ff5a1f')}

      ${isF ? `<!-- 女版：青橘挑染黑墨高馬尾 -->
        <path d="M62 36 C32 24, 14 48, 12 88 C26 76, 36 86, 30 106 C48 92, 58 68, 66 48 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M56 42 C36 42, 24 60, 20 82" fill="none" stroke="#00f0ff" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M54 50 C40 54, 30 70, 28 88" fill="none" stroke="#ff5a1f" stroke-width="2.8" stroke-linecap="round"/>` : ''}

      <!-- 左臂黑潮夾克＋青邊露指戰術手套 -->
      <g>
        <path d="M56 84 L32 98 L42 114 L64 102 Z" fill="#111622" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="36" y1="100" x2="54" y2="89" stroke="#00f0ff" stroke-width="2.2"/>
        <path d="M22 96 C16 106, 22 120, 34 120 C46 120, 50 106, 44 96 Z" fill="url(#cb_fist_${u})" stroke="#05070c" stroke-width="2.8"/>
        <rect x="34" y="96" width="12" height="6" rx="1.5" fill="#05070c" stroke="#00f0ff" stroke-width="1.5"/>
      </g>

      <!-- 下半身：暗黑工裝戰褲＋橘色垂墜機能綁帶＋潮流厚底靴 -->
      <g>
        <path d="M62 122 L48 152 L68 156 L80 128 Z" fill="${isF ? '#f8fafc' : '#0b0f18'}" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M90 122 L106 154 L126 150 L108 120 Z" fill="${isF ? '#f8fafc' : '#0b0f18'}" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <!-- 街頭橘垂帶 -->
        <path d="M56 122 L48 144 M102 122 L112 142" stroke="#ff5a1f" stroke-width="4" stroke-linecap="round"/>
        <path d="M42 148 L72 152 L74 166 L36 166 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="42" y1="160" x2="70" y2="160" stroke="#00f0ff" stroke-width="3"/>
        <path d="M104 148 L134 146 L140 166 L102 166 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="106" y1="160" x2="136" y2="160" stroke="#ff2a85" stroke-width="3"/>
      </g>

      <!-- 上身：參考圖同款高領青邊黑潮賽博夾克＋內搭連帽T＋街頭橘扣環背帶 -->
      <g>
        <path d="M52 72 L116 72 L114 124 L54 124 Z" fill="#0f1522" stroke="#05070c" stroke-width="3.2" stroke-linejoin="round"/>
        <!-- 高聳發光青邊立領 -->
        <path d="M52 74 L46 54 L66 64 L84 74 L104 64 L122 54 L116 74 Z" fill="#111827" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M50 58 L64 66 L84 76 L104 66 L118 58" fill="none" stroke="#00f0ff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- 內搭連帽衫拉鍊與暗黑胸線 -->
        <path d="M74 78 L94 78 L92 122 L76 122 Z" fill="#05070c"/>
        <line x1="84" y1="78" x2="84" y2="122" stroke="#475569" stroke-width="1.8"/>
        <!-- 雙側街頭橘機能扣環背帶（參考圖靈魂元素！） -->
        <path d="M62 74 L68 122 M106 74 L100 122" stroke="#ff5a1f" stroke-width="5.5" stroke-linecap="round"/>
        <rect x="61" y="94" width="9" height="7" rx="1.5" fill="#f8fafc" stroke="#05070c" stroke-width="1.6"/>
        <rect x="98" y="94" width="9" height="7" rx="1.5" fill="#f8fafc" stroke="#05070c" stroke-width="1.6"/>
        <!-- 潮流條碼臂章與霓虹潑漆 -->
        <rect x="54" y="84" width="10" height="8" fill="#f8fafc" stroke="#05070c" stroke-width="1.5"/>
        <circle cx="96" cy="112" r="2.8" fill="#ff2a85"/>
        ${isF ? `<path d="M54 116 L114 116 L124 138 L44 138 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M46 132 L122 132" stroke="#00f0ff" stroke-width="3"/>` : ''}
      </g>

      <!-- 頭部：冷白漫畫臉＋青橘雙色挑染黑墨刺蝟頭 -->
      <g>
        <path d="M54 54 L28 42 L46 34 L26 18 L56 24 L56 6 L78 20 L92 4 L100 22 L126 12 L112 34 L132 38 L110 54 Z" fill="#0b0f18" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
        <!-- 參考圖同款：黑髮中挑染電光青與街頭橘！ -->
        <path d="M62 24 L74 42 L68 44 L56 26 Z" fill="#ff5a1f"/>
        <path d="M90 16 L84 40 L92 40 L99 20 Z" fill="#00f0ff"/>
        <path d="M104 28 L120 20 L108 38 Z" fill="#ff2a85"/>
        ${cyberMangaFace('#ff5a1f', isF)}
        <path d="M62 42 L74 34 L77 50 L86 38 L94 52 L106 40 L108 48 L60 48 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2" stroke-linejoin="round"/>
        <path d="M74 38 L78 49" stroke="#ff5a1f" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M92 40 L95 50" stroke="#00f0ff" stroke-width="2.5" stroke-linecap="round"/>
      </g>

      <!-- 右臂：超大賽博液壓爆炎拳套 -->
      <g>
        <path d="M104 86 L124 92 L120 108 L100 102 Z" fill="#111622" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M108 88 L122 93" stroke="#00f0ff" stroke-width="2.4"/>
        <path d="M124 84 C132 64, 152 66, 150 78 C164 74, 174 90, 162 104 C170 114, 154 128, 136 120 Z" fill="#00f0ff" opacity="0.45"/>
        <path d="M118 86 L150 82 L162 96 L154 116 L126 118 L116 104 Z" fill="url(#cb_fist_${u})" stroke="#05070c" stroke-width="3.2" stroke-linejoin="round"/>
        <rect x="116" y="90" width="11" height="22" rx="2" fill="#0b0f18" stroke="#00f0ff" stroke-width="2"/>
        <path d="M134 88 L148 90 M136 98 L153 99 M135 108 L148 108" stroke="#05070c" stroke-width="2.8" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  // 2) FROST → 【零度・蒼刃】黑白長版賽博風衣＋發光青色半罩目鏡＋電漿軌道冰槍
  if (heroId === 'frost') {
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg cyber-hero-svg" aria-label="零度蒼刃">
      <defs>
        <radialGradient id="cb_aura_${u}" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
          <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${cyberInkAura(u, '#00f0ff', '#ff2a85')}

      <!-- 飄逸黑白機能風衣後擺 -->
      <path d="M58 76 L24 106 L12 152 L48 140 L72 126 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M22 146 L46 138" stroke="#00f0ff" stroke-width="3"/>

      <!-- 雙腿與黑白戰術長靴 -->
      <g>
        <path d="M64 122 L52 152 L70 156 L82 126 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        <path d="M90 122 L104 152 L122 148 L106 120 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        <path d="M46 146 L72 150 L74 165 L38 165 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.8"/>
        <path d="M102 146 L128 144 L134 165 L98 165 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.8"/>
        <line x1="46" y1="158" x2="70" y2="158" stroke="#00f0ff" stroke-width="3"/>
        <line x1="104" y1="158" x2="130" y2="158" stroke="#00f0ff" stroke-width="3"/>
      </g>

      <!-- 純白機能戰術大衣＋黑墨束帶＋青光 LED 領口 -->
      <g>
        <path d="M56 74 L112 74 L110 124 L58 124 Z" fill="#f8fafc" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
        <path d="M68 74 L84 96 L100 74 L106 124 L62 124 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.4"/>
        <path d="M54 74 L68 58 L84 74 L100 58 L114 74" fill="none" stroke="#00f0ff" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="58" y="114" width="52" height="9" rx="2" fill="#05070c"/>
        <rect x="76" y="114" width="16" height="9" rx="2" fill="#00f0ff" stroke="#05070c" stroke-width="1.8"/>
        ${isF ? `<path d="M54 118 L114 118 L124 140 L44 140 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.6"/><path d="M46 134 L122 134" stroke="#00f0ff" stroke-width="3"/>` : ''}
      </g>

      <!-- 頭部：純白與黑墨挑染冷峻髮型＋電光青賽博護目鏡 -->
      <g>
        ${isF
          ? `<path d="M52 58 C48 24, 70 16, 94 18 C116 22, 120 44, 114 68 L104 94 L94 74 L64 74 L52 94 Z" fill="#e2e8f0" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
             <path d="M58 26 L68 52 M102 28 L108 58" stroke="#00f0ff" stroke-width="3" stroke-linecap="round"/>`
          : `<path d="M56 54 L36 42 L52 34 L42 18 L66 24 L80 8 L94 24 L118 16 L108 36 L126 42 L106 54 Z" fill="#e2e8f0" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
             <path d="M68 22 L76 42 M96 20 L92 40" stroke="#0b0f18" stroke-width="4" stroke-linecap="round"/>
             <path d="M80 14 L84 36" stroke="#00f0ff" stroke-width="3" stroke-linecap="round"/>`}
        ${cyberMangaFace('#00f0ff', isF, { visor: true })}
        <path d="M60 44 L76 34 L80 49 L90 36 L98 50 L108 40 L106 34 L62 34 Z" fill="#0b0f18" stroke="#05070c" stroke-width="1.8" stroke-linejoin="round"/>
      </g>

      <!-- 右手：高能電漿軌道寒冰長槍 (ZERO RAIL-LANCE) -->
      <g>
        <line x1="92" y1="158" x2="152" y2="34" stroke="#05070c" stroke-width="9" stroke-linecap="round"/>
        <line x1="92" y1="158" x2="152" y2="34" stroke="#e2e8f0" stroke-width="3.6" stroke-linecap="round"/>
        <polygon points="134,58 172,12 162,74 140,76" fill="#00f0ff" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <polygon points="144,54 166,22 156,64" fill="#ffffff" opacity="0.9"/>
        <rect x="118" y="88" width="16" height="10" rx="2" fill="#0b0f18" stroke="#00f0ff" stroke-width="2" transform="rotate(-64 126 93)"/>
      </g>
    </svg>`;
  }

  // 3) VOLT → 【電弧・夜行】暗黑機能連帽衫＋發光賽博面罩＋雙持電弧武士刀
  if (heroId === 'volt') {
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg cyber-hero-svg" aria-label="電弧夜行">
      <defs>
        <radialGradient id="cb_aura_${u}" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stop-color="#facc15" stop-opacity="0.72"/>
          <stop offset="52%" stop-color="#00f0ff" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${cyberInkAura(u, '#facc15', '#00f0ff')}

      <!-- 背後左持霓虹電弧武士刀 -->
      <g>
        <path d="M54 96 L8 28 L24 22 L66 88 Z" fill="#00f0ff" stroke="#05070c" stroke-width="2.6" stroke-linejoin="round"/>
        <line x1="16" y1="28" x2="58" y2="90" stroke="#ffffff" stroke-width="2.6"/>
        <rect x="52" y="84" width="14" height="10" rx="2" fill="#05070c" stroke="#facc15" stroke-width="1.8" transform="rotate(-34 59 89)"/>
      </g>

      <!-- 暗黑忍者機能褲＋疾速光條戰靴 -->
      <g>
        <path d="M62 120 L48 152 L66 156 L78 124 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        <path d="M92 120 L106 152 L124 148 L108 118 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        <path d="M44 148 L70 152 L72 165 L38 165 Z" fill="#1e293b" stroke="#05070c" stroke-width="2.8"/>
        <path d="M104 148 L130 146 L136 165 L102 165 Z" fill="#1e293b" stroke="#05070c" stroke-width="2.8"/>
        <line x1="46" y1="158" x2="68" y2="158" stroke="#facc15" stroke-width="3"/>
        <line x1="106" y1="158" x2="132" y2="158" stroke="#facc15" stroke-width="3"/>
      </g>

      <!-- 機能連帽衫上身＋X型發光背帶 -->
      <g>
        <path d="M56 76 L112 76 L108 122 L60 122 Z" fill="#0b0f18" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
        <path d="M58 76 L108 120 M110 76 L60 120" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
        <polygon points="84,88 92,98 84,108 76,98" fill="#00f0ff" stroke="#05070c" stroke-width="2"/>
        <!-- 圍脖式高領防風罩 -->
        <path d="M56 72 Q84 86 112 72 L116 86 Q84 100 52 86 Z" fill="#1e293b" stroke="#05070c" stroke-width="2.6"/>
        ${isF ? `<path d="M58 116 L110 116 L120 136 L48 136 Z" fill="#111827" stroke="#05070c" stroke-width="2.5"/><path d="M50 131 L118 131" stroke="#facc15" stroke-width="2.8"/>` : ''}
      </g>

      <!-- 頭部：電光黃＆青挑染黑刺髮＋發光賽博防塵面罩 -->
      <g>
        ${isF ? `<path d="M54 38 L20 26 L36 52 L16 68 L52 64 Z M112 38 L146 26 L130 52 L150 68 L114 64 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M46 42 L26 36 M120 42 L140 36" stroke="#facc15" stroke-width="2.8" stroke-linecap="round"/>` : ''}
        <path d="M54 52 L32 38 L50 30 L38 14 L66 22 L84 6 L98 22 L124 14 L112 34 L132 42 L108 54 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M68 20 L78 40 M96 18 L92 38" stroke="#facc15" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M108 26 L118 22 L108 38" fill="none" stroke="#00f0ff" stroke-width="2.8"/>
        ${cyberMangaFace('#facc15', isF, { mask: true })}
      </g>

      <!-- 右手前持：超導霓虹黃雷刃武士刀 -->
      <g>
        <path d="M114 114 L168 38 L174 52 L126 122 Z" fill="#facc15" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="122" y1="112" x2="168" y2="48" stroke="#ffffff" stroke-width="2.8"/>
        <polyline points="134,76 150,72 142,88 160,82" fill="none" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="118" cy="116" r="7.5" fill="#0b0f18" stroke="#facc15" stroke-width="2.4"/>
      </g>
    </svg>`;
  }

  // 4) SYLVIA → 【霓弓・霓影】黑白機能派克衣＋薄荷青霓虹滾邊＋瞄準單眼雷達鏡＋全息光能複合弓
  if (heroId === 'sylvia') {
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg cyber-hero-svg" aria-label="霓弓霓影">
      <defs>
        <radialGradient id="cb_aura_${u}" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stop-color="#00f5a0" stop-opacity="0.7"/>
          <stop offset="52%" stop-color="#00f0ff" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${cyberInkAura(u, '#00f5a0', '#00f0ff')}

      ${isF ? `<path d="M60 40 C30 34, 16 62, 18 106 C32 94, 42 104, 38 122 C54 106, 62 78, 66 52 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M54 48 C36 52, 26 76, 26 100" fill="none" stroke="#00f5a0" stroke-width="3.2" stroke-linecap="round"/>` : ''}

      <!-- 下半身戰術短褲／機能長褲與輕裝靴 -->
      <g>
        <path d="M64 122 L52 152 L70 156 L80 126 Z" fill="${isF ? '#f8fafc' : '#111827'}" stroke="#05070c" stroke-width="2.8"/>
        <path d="M90 122 L102 152 L120 148 L106 120 Z" fill="${isF ? '#f8fafc' : '#111827'}" stroke="#05070c" stroke-width="2.8"/>
        <path d="M46 146 L72 150 L74 165 L40 165 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        <path d="M100 146 L126 144 L132 165 L98 165 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        <line x1="46" y1="158" x2="70" y2="158" stroke="#00f5a0" stroke-width="3"/>
        <line x1="102" y1="158" x2="128" y2="158" stroke="#00f5a0" stroke-width="3"/>
      </g>

      <!-- 黑白機能戰術派克短夾克＋薄荷青霓虹光帶 -->
      <g>
        <path d="M56 76 L112 76 L108 122 L60 122 Z" fill="#f8fafc" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
        <path d="M56 76 L72 76 L72 122 L58 122 Z M96 76 L112 76 L110 122 L96 122 Z" fill="#0b0f18"/>
        <path d="M72 78 L72 120 M96 78 L96 120" stroke="#00f5a0" stroke-width="2.8"/>
        <rect x="60" y="112" width="48" height="9" rx="2" fill="#0b0f18" stroke="#00f0ff" stroke-width="1.8"/>
        ${isF ? `<path d="M56 116 L112 116 L122 136 L46 136 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.5"/><path d="M48 131 L120 131" stroke="#00f5a0" stroke-width="2.8"/>` : ''}
      </g>

      <!-- 頭部：黑墨薄荷挑染髮＋狙擊耳麥＋全息瞄準單眼雷達鏡 -->
      <g>
        <path d="M54 54 C52 22, 72 14, 96 18 C116 22, 120 42, 112 58 L104 46 L62 46 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M68 20 L74 44 M94 20 L98 44" stroke="#00f5a0" stroke-width="3" stroke-linecap="round"/>
        <!-- 戰術通訊耳麥 -->
        <rect x="52" y="48" width="9" height="18" rx="3" fill="#0b0f18" stroke="#00f5a0" stroke-width="2.2"/>
        <rect x="107" y="48" width="9" height="18" rx="3" fill="#0b0f18" stroke="#00f5a0" stroke-width="2.2"/>
        <path d="M56 48 C58 22, 110 22, 112 48" fill="none" stroke="#e2e8f0" stroke-width="3.2"/>
        ${cyberMangaFace('#00f5a0', isF, { monocle: true })}
      </g>

      <!-- 右手：全息光能複合狙擊弓 -->
      <g>
        <path d="M126 32 C164 60, 164 128, 126 154" fill="none" stroke="#05070c" stroke-width="9" stroke-linecap="round"/>
        <path d="M126 32 C164 60, 164 128, 126 154" fill="none" stroke="#00f5a0" stroke-width="4" stroke-linecap="round"/>
        <line x1="126" y1="32" x2="112" y2="93" stroke="#00f0ff" stroke-width="2.2"/>
        <line x1="126" y1="154" x2="112" y2="93" stroke="#00f0ff" stroke-width="2.2"/>
        <line x1="112" y1="93" x2="174" y2="93" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
        <polygon points="178,93 162,85 166,93 162,101" fill="#00f5a0" stroke="#05070c" stroke-width="2"/>
      </g>
    </svg>`;
  }

  // 5) TITAN → 【重裝・破陣】黑白斜紋防暴路障盾＋重裝外骨骼夾克＋液壓橘能重錘
  if (heroId === 'titan') {
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg cyber-hero-svg" aria-label="重裝破陣">
      <defs>
        <radialGradient id="cb_aura_${u}" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stop-color="#ff5a1f" stop-opacity="0.7"/>
          <stop offset="52%" stop-color="#f8fafc" stop-opacity="0.4"/>
          <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
        </radialGradient>
        <pattern id="cb_thaz_${u}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <rect width="7" height="14" fill="#05070c"/>
          <rect x="7" width="7" height="14" fill="#f8fafc"/>
        </pattern>
      </defs>
      ${cyberInkAura(u, '#ff5a1f', '#00f0ff')}

      <!-- 左手：參考圖同款黑白斜紋防暴路障巨盾！ -->
      <g>
        <path d="M16 70 L54 66 L56 128 L34 142 L14 124 Z" fill="url(#cb_thaz_${u})" stroke="#05070c" stroke-width="3.2" stroke-linejoin="round"/>
        <rect x="24" y="88" width="22" height="24" rx="2" fill="#0b0f18" stroke="#ff5a1f" stroke-width="2.4"/>
        <polygon points="35,92 42,100 35,108 28,100" fill="#ff5a1f"/>
      </g>

      <!-- 重裝外骨骼雙腿 -->
      <g>
        <rect x="52" y="122" width="24" height="34" rx="4" fill="#0b0f18" stroke="#05070c" stroke-width="3"/>
        <rect x="92" y="122" width="24" height="34" rx="4" fill="#0b0f18" stroke="#05070c" stroke-width="3"/>
        <rect x="54" y="130" width="20" height="8" fill="#ff5a1f" stroke="#05070c" stroke-width="2"/>
        <rect x="94" y="130" width="20" height="8" fill="#ff5a1f" stroke="#05070c" stroke-width="2"/>
        <path d="M42 150 L80 150 L82 165 L38 165 Z" fill="#f8fafc" stroke="#05070c" stroke-width="3"/>
        <path d="M90 150 L128 150 L132 165 L88 165 Z" fill="#f8fafc" stroke="#05070c" stroke-width="3"/>
      </g>

      <!-- 防暴裝甲重裝胸甲＋街頭橘胸掛 -->
      <g>
        <path d="${isF ? 'M54 74 L114 74 L108 118 L60 118 Z' : 'M46 72 L122 72 L116 126 L52 126 Z'}" fill="#1e293b" stroke="#05070c" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M36 66 L64 64 L62 90 L34 86 Z M104 64 L132 66 L134 86 L106 90 Z" fill="#f8fafc" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
        <rect x="64" y="82" width="40" height="26" rx="3" fill="#05070c" stroke="#ff5a1f" stroke-width="2.6"/>
        <rect x="72" y="89" width="24" height="12" rx="2" fill="#00f0ff"/>
        <line x1="58" y1="74" x2="64" y2="120" stroke="#ff5a1f" stroke-width="4.5"/>
        <line x1="110" y1="74" x2="104" y2="120" stroke="#ff5a1f" stroke-width="4.5"/>
      </g>

      <!-- 頭部（男：防暴賽博戰盔＋發光青橘護目條 / 女：賽博女武神通訊頭盔＋青墨高馬尾） -->
      <g>
        ${isF ? `<path d="M60 36 C32 26, 16 52, 16 90 C32 80, 44 84, 58 58 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.6"/>
          <path d="M52 44 C34 48, 24 66, 22 82" fill="none" stroke="#00f0ff" stroke-width="3"/>` : ''}
        <path d="M56 30 C64 16, 104 16, 112 30 L114 68 L54 68 Z" fill="${isF ? '#0b0f18' : '#f8fafc'}" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
        <rect x="76" y="20" width="16" height="10" rx="2" fill="#ff5a1f" stroke="#05070c" stroke-width="2"/>
        ${isF
          ? cyberMangaFace('#00f0ff', true, { visor: true })
          : `<rect x="60" y="42" width="48" height="28" rx="4" fill="#0b0f18" stroke="#05070c" stroke-width="2.6"/>
             <g class="face-normal">
               <rect x="64" y="49" width="40" height="8" rx="2" fill="#00f0ff"/>
               <line x1="68" y1="53" x2="100" y2="53" stroke="#ffffff" stroke-width="2"/>
             </g>
             <g class="face-hurt">
               <path d="M68 48 L79 56 M79 48 L68 56 M89 48 L100 56 M100 48 L89 56" stroke="#ff2a55" stroke-width="3" stroke-linecap="round"/>
             </g>
             <g class="face-cast">
               <rect x="63" y="48" width="42" height="10" rx="2" fill="#ff5a1f"/>
               <line x1="62" y1="53" x2="106" y2="53" stroke="#ffffff" stroke-width="2.6"/>
             </g>`}
      </g>

      <!-- 右手：液壓橘能防暴爆擊重錘 -->
      <g>
        <line x1="112" y1="118" x2="146" y2="56" stroke="#05070c" stroke-width="11" stroke-linecap="round"/>
        <line x1="112" y1="118" x2="146" y2="56" stroke="#f8fafc" stroke-width="5" stroke-linecap="round"/>
        <g transform="rotate(28 146 56)">
          <rect x="118" y="32" width="52" height="34" rx="4" fill="#0b0f18" stroke="#05070c" stroke-width="3.2"/>
          <rect x="122" y="36" width="14" height="26" fill="#ff5a1f" stroke="#05070c" stroke-width="2"/>
          <rect x="152" y="36" width="14" height="26" fill="#ff5a1f" stroke="#05070c" stroke-width="2"/>
          <rect x="138" y="42" width="12" height="14" fill="#00f0ff"/>
        </g>
      </g>
    </svg>`;
  }

  // 6) NOVA → 【駭法・星碼】桃紅＆電青數位潮帽斗篷＋懸浮全息故障光環（告別中世紀巫師帽！）＋全息數據法杖
  if (heroId === 'nova') {
    return `
    <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg cyber-hero-svg" aria-label="駭法星碼">
      <defs>
        <radialGradient id="cb_aura_${u}" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stop-color="#ff2a85" stop-opacity="0.72"/>
          <stop offset="52%" stop-color="#00f0ff" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${cyberInkAura(u, '#ff2a85', '#00f0ff')}

      <!-- 數位全息星碼光環背景 -->
      <ellipse cx="86" cy="96" rx="68" ry="18" fill="none" stroke="#ff2a85" stroke-width="2.4" stroke-dasharray="10 5" transform="rotate(-16 86 96)"/>

      <!-- 街頭暗黑機能寬版潮斗篷＋桃青電路滾邊 -->
      <g>
        <path d="M58 80 L32 146 L52 142 L68 122 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        ${isF
          ? `<path d="M56 78 L110 78 L122 154 L44 154 Z" fill="#0f1522" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
             <path d="M46 144 L120 144 L122 154 L44 154 Z" fill="#ff2a85" stroke="#05070c" stroke-width="2.2"/>
             <path d="M74 80 L92 80 L96 152 L70 152 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2"/>`
          : `<path d="M62 122 L52 154 L70 158 L78 126 Z M88 122 L98 154 L116 150 L104 122 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
             <path d="M54 78 L112 78 L118 138 L94 130 L83 116 L72 130 L48 138 Z" fill="#0f1522" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
             <path d="M72 80 L94 80 L90 120 L76 120 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2"/>`}
        <path d="M50 78 L66 64 L84 78 L102 64 L118 78" fill="none" stroke="#ff2a85" stroke-width="3.2"/>
        <polygon points="83,92 87,101 97,101 89,107 92,116 83,110 74,116 77,107 69,101 79,101" fill="#00f0ff" stroke="#05070c" stroke-width="2"/>
      </g>

      <!-- 頭部：黑髮挑染桃紅＆電青＋懸浮全息故障光環（未來駭客感！） -->
      <g>
        <!-- 懸浮全息數位雙環 -->
        <ellipse cx="84" cy="22" rx="34" ry="8" fill="none" stroke="#00f0ff" stroke-width="3" stroke-dasharray="14 5"/>
        <ellipse cx="84" cy="22" rx="22" ry="5" fill="none" stroke="#ff2a85" stroke-width="2.4"/>
        ${isF
          ? `<path d="M56 54 L40 96 L64 82 Z M106 54 L122 96 L98 82 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.6" stroke-linejoin="round"/>
             <path d="M54 60 L46 88 M108 60 L116 88" stroke="#ff2a85" stroke-width="3" stroke-linecap="round"/>`
          : `<path d="M54 52 L44 68 L62 64 Z M108 52 L118 68 L100 64 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.4"/>`}
        <path d="M56 52 C54 24, 72 18, 94 20 C114 22, 116 40, 110 54 L60 54 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
        <path d="M68 24 L74 44 M94 24 L100 44" stroke="#ff2a85" stroke-width="3" stroke-linecap="round"/>
        <path d="M82 22 L84 42" stroke="#00f0ff" stroke-width="2.8" stroke-linecap="round"/>
        ${cyberMangaFace('#ff2a85', isF)}
      </g>

      <!-- 右手：全息星碼數位法杖 -->
      <g>
        <line x1="118" y1="158" x2="144" y2="54" stroke="#05070c" stroke-width="9" stroke-linecap="round"/>
        <line x1="118" y1="158" x2="144" y2="54" stroke="#f8fafc" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="146" cy="44" r="22" fill="none" stroke="#00f0ff" stroke-width="3.4" stroke-dasharray="10 4"/>
        <polygon points="146,24 151,38 166,38 154,47 159,61 146,52 133,61 138,47 126,38 141,38" fill="#ff2a85" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="146" cy="44" r="4.5" fill="#ffffff"/>
      </g>
    </svg>`;
  }

  // 7) ZAKK_MECHA → 【機神（賽博墨線版）】黑白漫畫重裝機神＋黑白斜紋警示肩甲＋青桃橘反應爐＋三門黑白電漿巨砲！
  return `
  <svg viewBox="0 0 180 180" width="100%" height="100%" class="hero-manga-svg cyber-hero-svg" aria-label="機神 賽博版">
    <defs>
      <radialGradient id="cb_aura_${u}" cx="50%" cy="56%" r="56%">
        <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.78"/>
        <stop offset="50%" stop-color="#ff2a85" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="#05070c" stop-opacity="0"/>
      </radialGradient>
      <pattern id="cb_mhaz_${u}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
        <rect width="6" height="12" fill="#05070c"/>
        <rect x="6" width="6" height="12" fill="#ff5a1f"/>
      </pattern>
    </defs>
    ${cyberInkAura(u, '#00f0ff', '#ff2a85')}

    <!-- 背後黑白墨線＋霓虹青桃光翼 -->
    <g>
      <path d="M62 78 L8 28 L24 62 L6 70 L50 96 Z" fill="#00f0ff" stroke="#05070c" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M64 82 L14 38 L28 60 L54 88 Z" fill="#0b0f18" stroke="#ffffff" stroke-width="2"/>
      <path d="M106 78 L162 24 L144 58 L164 68 L116 96 Z" fill="#ff2a85" stroke="#05070c" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M104 82 L156 34 L140 58 L112 88 Z" fill="#0b0f18" stroke="#ffffff" stroke-width="2"/>
    </g>

    <!-- 雙肩重裝「黑白超電磁軌道雙巨砲」 -->
    <g class="mecha-shoulder-cannons">
      <path d="M36 62 L46 38 L94 42 L92 58 L46 58 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.6"/>
      <path d="M44 40 L90 43 L88 51 L44 49 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2"/>
      <rect x="52" y="45" width="18" height="4.5" rx="1.5" fill="#00f0ff"/>
      <polygon points="88,40 100,42 98,59 86,58" fill="#ff5a1f" stroke="#05070c" stroke-width="2.2"/>
      <ellipse cx="99" cy="50.5" rx="3" ry="7" fill="#05070c" stroke="#00f0ff" stroke-width="1.8"/>

      <path d="M104 68 L110 38 L168 44 L165 66 L112 66 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
      <path d="M112 40 L162 45 L160 55 L112 52 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.2"/>
      <path d="M114 55 L158 57 L156 64 L114 63 Z" fill="#ff2a85" stroke="#05070c" stroke-width="2"/>
      <rect x="120" y="47" width="12" height="5" fill="#00f0ff"/>
      <rect x="136" y="48.5" width="12" height="5" fill="#00f0ff"/>
      <polygon points="158,42 172,44 169,68 155,66" fill="#ff5a1f" stroke="#05070c" stroke-width="2.4"/>
      <ellipse cx="170.5" cy="56" rx="4.2" ry="10.2" fill="#05070c" stroke="#00f0ff" stroke-width="2"/>
      <circle cx="170.5" cy="56" r="2.6" fill="#ffffff"/>
    </g>

    <!-- 反重力霓虹推進焰 -->
    <path d="M50 166 L58 178 L66 166 Z" fill="#00f0ff"/>
    <path d="M102 166 L110 178 L118 166 Z" fill="#ff2a85"/>

    <!-- 黑白墨線重裝雙腿 -->
    <g>
      <path d="M64 118 L50 144 L44 166 L74 166 L78 142 L80 120 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.8"/>
      <polygon points="56,134 74,130 72,148 52,148" fill="#0b0f18" stroke="#00f0ff" stroke-width="2"/>
      <path d="M42 158 L74 156 L76 168 L40 168 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.6"/>
      <rect x="48" y="160" width="18" height="4" fill="#ff5a1f"/>
      <path d="M90 120 L92 142 L96 166 L126 166 L118 144 L106 118 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.8"/>
      <polygon points="96,130 114,134 118,148 98,148" fill="#0b0f18" stroke="#ff2a85" stroke-width="2"/>
      <path d="M94 156 L126 158 L128 168 L92 168 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.6"/>
      <rect x="102" y="160" width="18" height="4" fill="#00f0ff"/>
    </g>

    <!-- 軀幹與霓虹 Z-CORE 反應爐 -->
    <g>
      <path d="M52 74 L116 74 L108 115 L60 115 Z" fill="#f8fafc" stroke="#05070c" stroke-width="3"/>
      <path d="M56 77 L84 89 L112 77 L106 108 L84 114 L62 108 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.4"/>
      <polygon points="84,82 95,89 95,102 84,109 73,102 73,89" fill="#00f0ff" stroke="#ffffff" stroke-width="2.4"/>
      <path d="M78 90 L90 90 L79 101 L90 101" fill="none" stroke="#05070c" stroke-width="2.8" stroke-linecap="round"/>
      <!-- 警示斜紋雙肩甲 -->
      <path d="M28 62 L60 58 L58 90 L26 86 Z" fill="url(#cb_mhaz_${u})" stroke="#05070c" stroke-width="2.8"/>
      <path d="M108 58 L142 62 L144 86 L110 90 Z" fill="url(#cb_mhaz_${u})" stroke="#05070c" stroke-width="2.8"/>
    </g>

    <!-- 左手黑墨護盾拳 -->
    <path d="M40 86 L24 106 L34 128 L52 122 L54 96 Z" fill="#0b0f18" stroke="#05070c" stroke-width="2.8"/>
    <circle cx="34" cy="114" r="5" fill="#00f0ff"/>

    <!-- 頭部：純白墨線機甲頭＋霓虹青/桃雙角冠 -->
    <g>
      <path d="M62 40 L72 28 L96 28 L106 40 L104 64 L84 73 L64 64 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.8"/>
      <path d="M64 44 L104 44 L102 58 L84 62 L66 58 Z" fill="#05070c"/>
      <g class="face-normal">
        <polygon points="67,47 81,51 80,56 68,55" fill="#00f0ff"/>
        <polygon points="101,47 87,51 88,56 100,55" fill="#ff2a85"/>
      </g>
      <g class="face-hurt">
        <path d="M67 47 L81 55 M81 47 L67 55 M87 47 L101 55 M101 47 L87 55" stroke="#ff2a55" stroke-width="3.2" stroke-linecap="round"/>
      </g>
      <g class="face-cast">
        <polygon points="65,46 82,50 81,57 67,56" fill="#00f0ff"/>
        <polygon points="103,46 86,50 87,57 101,56" fill="#00f0ff"/>
        <line x1="60" y1="52" x2="108" y2="52" stroke="#ffffff" stroke-width="2.6"/>
      </g>
      <path d="M84 40 L44 16 L54 34 L84 46 L114 34 L124 16 Z" fill="#0b0f18" stroke="#00f0ff" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="84,31 90,39 84,47 78,39" fill="#ff2a85" stroke="#ffffff" stroke-width="1.6"/>
    </g>

    <!-- 右臂一體化：黑白墨線終極聚能加農主砲 -->
    <g>
      <path d="M104 86 L154 88 L162 96 L162 118 L154 126 L104 124 Z" fill="#0b0f18" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/>
      <path d="M108 88 L154 90 L158 100 L108 99 Z" fill="#f8fafc" stroke="#05070c" stroke-width="2.2"/>
      <path d="M110 115 L154 116 L158 126 L114 128 Z" fill="#ff5a1f" stroke="#05070c" stroke-width="2.2"/>
      <rect x="114" y="102" width="10" height="10" rx="2" fill="#00f0ff"/>
      <rect x="128" y="102" width="10" height="10" rx="2" fill="#ff2a85"/>
      <rect x="142" y="102" width="10" height="10" rx="2" fill="#00f0ff"/>
      <polygon points="154,84 170,86 173,107 170,128 154,130" fill="#f8fafc" stroke="#05070c" stroke-width="2.6"/>
      <ellipse cx="171" cy="107" rx="5.5" ry="18.5" fill="#05070c" stroke="#00f0ff" stroke-width="2.4"/>
      <ellipse cx="171" cy="107" rx="3.5" ry="12" fill="#ff2a85"/>
      <ellipse cx="171.5" cy="107" rx="2" ry="7" fill="#ffffff"/>
    </g>
  </svg>`;
}

export function resolveBossHeroId(stageCfg, artStyle = 'style1') {
  if (!stageCfg) return 'frost';
  if (artStyle === 'style1' && stageCfg.boss && !stageCfg.isHiddenDragon && stageCfg.heroId !== 'zakk_mecha') {
    return 'oni_boss';
  }
  return stageCfg.heroId || 'frost';
}

export function resolveSoloEnemyHeroId(stageCfg, artStyle = 'style1') {
  if (!stageCfg) return 'frost';
  if (artStyle === 'style1') {
    if (stageCfg.isHiddenDragon || stageCfg.heroId === 'zakk_mecha') {
      return 'zakk_mecha';
    }
    const tid = stageCfg.towerEnemyId;
    if (tid && (SHONEN_TOWER_BOSS_HEROES[tid] || SHONEN_MOB_HEROES[tid])) {
      return tid;
    }
    if (stageCfg.boss && !stageCfg.isHiddenDragon && stageCfg.heroId !== 'zakk_mecha') {
      return 'oni_boss';
    }
    if (!stageCfg.boss && !stageCfg.isHiddenDragon && SHONEN_MOB_MAP[stageCfg.heroId]) {
      return SHONEN_MOB_MAP[stageCfg.heroId];
    }
  }
  return stageCfg.heroId || 'frost';
}

export function getHero(id, artStyle = 'style1') {
  const base = id === 'zakk_mecha'
    ? ZAKK_MECHA_HERO
    : (SHONEN_TOWER_BOSS_HEROES[id] || SHONEN_MOB_HEROES[id] || HEROES.find(h => h.id === id) || HEROES[0]);
  if (artStyle === 'style2') {
    const meta = CYBER_HERO_META[base.id] || {};
    return {
      ...base,
      ...meta,
      isCyber: true,
      hasHiResArt: Boolean(CYBER_SPRITE_ASSETS[base.id]),
      svg: (gender = base.defaultGender || 'm', opts) => renderCyberHeroSvg(base.id, gender, opts)
    };
  }
  if (SHONEN_SPRITE_ASSETS[base.id]) {
    return {
      ...base,
      isShonen: true,
      hasHiResArt: true,
      svg: (gender = base.defaultGender || 'm', opts) => renderShonenHeroSvg(base.id, gender, opts)
    };
  }
  return base;
}

export function getHeroes(artStyle = 'style1') {
  return HEROES.map(h => getHero(h.id, artStyle));
}

export function buildHeroDamageLayers(hero, gender) {
  const isMech = hero.id === 'zakk_mecha' || (hero.id === 'titan' && gender !== 'f');
  const yOff = hero.id === 'nova' ? 4 : ((hero.id === 'titan' || hero.id === 'zakk_mecha') ? -3 : 0);
  const coreColor = hero.color || '#f97316';

  if (hero.hasHiResArt) {
    return `
      <g class="dmg-mid"></g>
      <g class="dmg-low"></g>
      <g class="face-low"></g>
      <g class="super-overdrive"></g>
    `;
  }

  // 階段 2（31%～60% HP）：激戰輕傷（OK繃/裝甲裂痕/擦傷斜線/冷汗珠）
  const midLayer = `
    <g class="dmg-mid">
      ${isMech
        ? `<!-- 機甲面罩裂紋與金屬刮痕 -->
           <path d="M68 ${42 + yOff} L74 ${48 + yOff} L70 ${55 + yOff}" fill="none" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
           <path d="M98 ${34 + yOff} L106 ${40 + yOff} L101 ${46 + yOff}" fill="none" stroke="#111827" stroke-width="2.2" stroke-linecap="round"/>
           <path d="M114 ${46 + yOff} L123 ${41 + yOff} M116 ${52 + yOff} L125 ${51 + yOff}" stroke="#facc15" stroke-width="2.2" stroke-linecap="round"/>`
        : `<!-- 臉頰 OK 繃 + 擦傷斜線 + 冷汗珠 -->
           <g transform="rotate(-16 99 ${67 + yOff})">
             <rect x="92" y="${64 + yOff}" width="14" height="5.5" rx="2" fill="#fff7ed" stroke="#111827" stroke-width="1.5"/>
             <rect x="96.5" y="${64.5 + yOff}" width="5" height="4.5" fill="#fed7aa"/>
           </g>
           <path d="M66 ${64 + yOff} L71 ${68 + yOff} M69 ${63 + yOff} L74 ${67 + yOff} M65 ${67 + yOff} L69 ${70 + yOff}" stroke="#7f1d1d" stroke-width="1.5" stroke-linecap="round"/>
           <path d="M110 ${47 + yOff} C113.5 ${47 + yOff}, 114.5 ${53 + yOff}, 110 ${56 + yOff} C106.5 ${53 + yOff}, 107.5 ${47 + yOff}, 110 ${47 + yOff} Z" fill="#38bdf8" stroke="#111827" stroke-width="1.5"/>
           <circle cx="109.2" cy="${50.5 + yOff}" r="1" fill="#ffffff"/>`}
      <!-- 胸甲與肩部激戰裂痕刮傷 -->
      <path d="M66 86 L74 94 L70 101 L79 108" fill="none" stroke="#111827" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M67 87 L74 94 L71 101" fill="none" stroke="#ffffff" stroke-width="1.1" opacity="0.65"/>
      <path d="M96 84 L103 91 M99 82 L106 89" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M64 114 L70 119 M67 112 L73 117" stroke="#111827" stroke-width="1.7" stroke-linecap="round" opacity="0.8"/>
    </g>
  `;

  // 階段 3（1%～30% HP）：重傷瀕死・背水覺醒（發光爆甲裂縫 + 額頭戰損繃帶 + 喘氣白蒸氣 + 咬牙燃魂表情）
  const lowLayer = `
    <g class="dmg-low">
      <!-- 胸甲重創爆裂：透出英雄專屬發光能源核心裂縫 -->
      <path d="M64 82 L82 95 L74 109 L96 102 L106 86" fill="none" stroke="${coreColor}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
      <path d="M64 82 L82 95 L74 109 L96 102 L106 86" fill="none" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M64 82 L82 95 L74 109 L96 102 L106 86" fill="none" stroke="#111827" stroke-width="1.1" stroke-dasharray="6 4"/>
      <!-- 全身漫畫重傷陰影擦線與戰損火花 -->
      <path d="M56 128 L66 135 M58 133 L68 140 M96 126 L108 133 M98 132 L109 138" stroke="#111827" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
      <polyline points="36,92 48,86 44,98 54,94" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="122,74 134,68 128,80 140,76" fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>

      ${isMech
        ? `<!-- 重裝機甲超載破角＋面罩電流噴發 -->
           <path d="M56 ${30 + yOff} L44 ${22 + yOff} L54 ${42 + yOff}" fill="#ef4444" opacity="0.65"/>
           <polyline points="56,${44 + yOff} 68,${52 + yOff} 62,${58 + yOff} 76,${62 + yOff}" fill="none" stroke="#fef08a" stroke-width="2.5" stroke-linecap="round"/>
           <polyline points="108,${42 + yOff} 96,${50 + yOff} 102,${56 + yOff}" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>`
        : `<!-- 熱血戰損額頭白色繃帶＋飄帶尾端 -->
           <path d="M60 ${44 + yOff} Q85 ${39 + yOff} 108 ${45 + yOff} L107 ${51 + yOff} Q85 ${46 + yOff} 61 ${50 + yOff} Z" fill="#f8fafc" stroke="#111827" stroke-width="2.1" stroke-linejoin="round"/>
           <path d="M61 ${46 + yOff} L43 ${55 + yOff} L48 ${60 + yOff} L62 ${50 + yOff} Z" fill="#e2e8f0" stroke="#111827" stroke-width="1.8" stroke-linejoin="round"/>
           <circle cx="96" cy="${47 + yOff}" r="2.2" fill="#ef4444" opacity="0.85"/>`}

      <!-- 雙側動態白色喘氣蒸氣 (💨) -->
      <g class="dmg-steam">
        <path d="M36 52 C30 52, 28 44, 34 42 C34 36, 44 35, 47 41 C52 42, 51 50, 45 52 Z" fill="#ffffff" fill-opacity="0.88" stroke="#94a3b8" stroke-width="1.5"/>
        <path d="M126 56 C121 56, 120 50, 125 48 C126 43, 134 43, 136 48 C141 49, 140 55, 135 56 Z" fill="#ffffff" fill-opacity="0.85" stroke="#94a3b8" stroke-width="1.5"/>
      </g>
    </g>

    <!-- 階段 3 專屬「背水一戰・咬牙燃魂表情」(.face-low，受擊與必殺時自動讓位) -->
    <g class="face-low">
      ${isMech
        ? `<polygon points="65,${48 + yOff} 82,${53 + yOff} 80,${58 + yOff} 66,${57 + yOff}" fill="#ef4444"/>
           <polygon points="103,${48 + yOff} 86,${53 + yOff} 88,${58 + yOff} 102,${57 + yOff}" fill="#ef4444"/>
           <circle cx="74" cy="${54 + yOff}" r="2.2" fill="#fef08a"/>
           <circle cx="94" cy="${54 + yOff}" r="2.2" fill="#fef08a"/>
           <path d="M74 ${64 + yOff} L94 ${64 + yOff} L92 ${71 + yOff} L76 ${71 + yOff} Z" fill="#ffffff" stroke="#111827" stroke-width="2.1"/>
           <line x1="81" y1="${64 + yOff}" x2="81" y2="${71 + yOff}" stroke="#111827" stroke-width="1.5"/>
           <line x1="87" y1="${64 + yOff}" x2="87" y2="${71 + yOff}" stroke="#111827" stroke-width="1.5"/>`
        : `<path d="M67 ${54 + yOff} L82 ${59 + yOff} L81 ${64 + yOff} L69 ${63 + yOff} Z" fill="#fef08a" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
           <path d="M90 ${59 + yOff} L105 ${54 + yOff} L103 ${63 + yOff} L90 ${64 + yOff} Z" fill="#fef08a" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
           <circle cx="76" cy="${60.5 + yOff}" r="2.4" fill="#dc2626"/>
           <circle cx="96" cy="${60.5 + yOff}" r="2.4" fill="#dc2626"/>
           <circle cx="77" cy="${59.5 + yOff}" r="0.9" fill="#ffffff"/>
           <circle cx="97" cy="${59.5 + yOff}" r="0.9" fill="#ffffff"/>
           <path d="M65 ${51 + yOff} L83 ${58 + yOff} M107 ${51 + yOff} L89 ${58 + yOff}" stroke="#111827" stroke-width="3.3" stroke-linecap="round"/>
           <path d="M76 ${68 + yOff} L96 ${68 + yOff} L94 ${75 + yOff} L78 ${75 + yOff} Z" fill="#ffffff" stroke="#111827" stroke-width="2.2" stroke-linejoin="round"/>
           <line x1="82" y1="${68 + yOff}" x2="82" y2="${75 + yOff}" stroke="#111827" stroke-width="1.5"/>
           <line x1="88" y1="${68 + yOff}" x2="88" y2="${75 + yOff}" stroke="#111827" stroke-width="1.5"/>`}
    </g>

    <!-- 必殺解放超頻圖層 (.super-overdrive：僅在放絕招瞬間顯現！) -->
    <g class="super-overdrive">
      <circle cx="88" cy="88" r="76" fill="none" stroke="${coreColor}" stroke-width="3.5" stroke-dasharray="14 8" opacity="0.9"/>
      <path d="M18 148 L6 108 L26 116 L14 60 L44 74 L68 6 L92 32 L116 4 L132 54 L166 42 L154 96 L176 110 L152 152" fill="none" stroke="#fef08a" stroke-width="3" stroke-linejoin="round" opacity="0.92"/>
      ${hero.id === 'zakk_mecha'
        ? `<!-- 機神三砲齊開超載光環 -->
           <circle cx="171" cy="107" r="20" fill="#38bdf8" opacity="0.55"/>
           <circle cx="171" cy="107" r="12" fill="#ffffff" opacity="0.95"/>
           <circle cx="170.5" cy="56" r="13" fill="#fef08a" opacity="0.88"/>
           <circle cx="99" cy="50.5" r="9.5" fill="#38bdf8" opacity="0.88"/>`
        : `<path d="M126 68 L174 84 L132 106 L172 122 L120 128" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`}
    </g>
  `;

  return midLayer + lowLayer;
}

export const HERO_PORTRAIT_VIEWBOX = {
  blaze:      '50 18 72 72',
  frost:      '50 17 72 72',
  volt:       '51 17 72 72',
  sylvia:     '49 18 72 72',
  titan:      '48 15 74 74',
  nova:       '46 14 78 78',
  zakk_mecha: '46 13 78 78'
};

export const CYBER_PORTRAIT_VIEWBOX = {
  blaze:      '26 14 116 76',
  frost:      '26 14 116 76',
  volt:       '26 14 116 76',
  sylvia:     '26 14 116 76',
  titan:      '26 14 116 76',
  nova:       '26 12 116 78',
  zakk_mecha: '24 12 120 78'
};

export function renderHeroPortraitSvg(hero, gender = 'm') {
  const hiRes = hero.isCyber
    ? CYBER_SPRITE_ASSETS[hero.id]
    : (hero.isShonen ? SHONEN_SPRITE_ASSETS[hero.id] : null);
  const vb = hiRes
    ? (gender === 'f' ? hiRes.portraitVbF : hiRes.portraitVbM)
    : (hero.isCyber
        ? (CYBER_PORTRAIT_VIEWBOX[hero.id] || '26 14 116 76')
        : (HERO_PORTRAIT_VIEWBOX[hero.id] || '42 12 88 88'));
  const ratioAttr = hiRes
    ? ' preserveAspectRatio="xMidYMax meet"'
    : (hero.isCyber ? ' preserveAspectRatio="xMidYMid meet"' : '');
  return hero.svg(gender).replace('viewBox="0 0 180 180"', `viewBox="${vb}"${ratioAttr}`);
}

/* ================= 專屬必殺特寫動作插畫（每位英雄獨立大招變身／武器爆發構圖！） ================= */
export function renderSuperCutinSvg(hero, gender = 'm', mode = 'attack') {
  const u = ++_heroSvgUid;
  const hiRes = hero.isCyber
    ? CYBER_SPRITE_ASSETS[hero.id]
    : (hero.isShonen ? SHONEN_SPRITE_ASSETS[hero.id] : null);
  const cutinSrc = hiRes
    ? (gender === 'f' ? (hiRes.cutinF || hiRes.cutinM || hiRes.cutin) : (hiRes.cutinM || hiRes.cutin))
    : null;
  if (cutinSrc && mode !== 'heal') {
    const styleCls = hero.isCyber ? 'cyber-hires-cutin' : 'shonen-hires-cutin';
    return `
    <svg viewBox="0 0 320 180" width="100%" height="100%" class="hero-manga-svg cutin-action-svg ${styleCls}" aria-label="${hero.short} 必殺特寫">
      <image href="${cutinSrc}" x="0" y="0" width="320" height="180" preserveAspectRatio="xMidYMid slice"/>
    </svg>`;
  }

  const vb = hiRes
    ? (gender === 'f' ? hiRes.portraitVbF : hiRes.portraitVbM)
    : (HERO_PORTRAIT_VIEWBOX[hero.id] || '42 12 88 88');
  const innerFace = hero.svg(gender)
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');

  const mainCol = mode === 'heal' ? '#10b981' : (hero.color || '#f97316');
  const accCol = mode === 'heal' ? '#fef08a' : (hero.accent || '#fef08a');

  let actionFg = '';
  let actionBg = '';

  if (mode === 'heal') {
    actionBg = `
      <!-- 聖光天使羽翼與神聖法陣 -->
      <circle cx="110" cy="90" r="76" fill="none" stroke="#fef08a" stroke-width="3" stroke-dasharray="12 6" opacity="0.88"/>
      <circle cx="110" cy="90" r="58" fill="none" stroke="#86efac" stroke-width="2" opacity="0.8"/>
      <path d="M88 92 C52 44, 16 32, 6 48 C18 68, 34 74, 12 86 C34 94, 48 96, 28 112 C56 112, 74 106, 92 98 Z" fill="#ecfdf5" stroke="#10b981" stroke-width="2.6" stroke-linejoin="round" opacity="0.95"/>
      <path d="M132 92 C168 44, 204 32, 214 48 C202 68, 186 74, 208 86 C186 94, 172 96, 192 112 C164 112, 146 106, 128 98 Z" fill="#ecfdf5" stroke="#10b981" stroke-width="2.6" stroke-linejoin="round" opacity="0.95"/>
    `;
    actionFg = `
      <!-- 聖光治癒十字星芒與上升光粒子 -->
      <path d="M174 28 L179 44 L195 49 L179 54 L174 70 L169 54 L153 49 L169 44 Z" fill="#fef08a" stroke="#065f46" stroke-width="1.8"/>
      <path d="M36 122 L40 132 L50 136 L40 140 L36 150 L32 140 L22 136 L32 132 Z" fill="#ffffff"/>
      <path d="M168 118 H182 V104 H192 V118 H206 V128 H192 V142 H182 V128 H168 Z" fill="#4ade80" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round"/>
      <ellipse cx="110" cy="24" rx="46" ry="9" fill="none" stroke="#fef08a" stroke-width="3.6" opacity="0.95"/>
    `;
  } else if (hero.id === 'zakk_mecha') {
    actionBg = `
      <!-- 軌道鎖定雷達網格 + 超出力黃金光翼 -->
      <circle cx="116" cy="90" r="78" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="14 6" opacity="0.82"/>
      <path d="M10 34 L84 82 L16 112 L78 118 L6 164" fill="none" stroke="#facc15" stroke-width="4" opacity="0.72"/>
      <line x1="0" y1="90" x2="220" y2="90" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="6 4" opacity="0.5"/>
    `;
    actionFg = `
      <!-- 前景三門超重型巨砲特寫（雙肩巨砲＋正前方終極大砲砲口蓄爆！） -->
      <g>
        <!-- 左上肩部超電磁巨砲砲口 -->
        <polygon points="10,20 74,26 70,56 8,48" fill="#1e293b" stroke="#111827" stroke-width="3"/>
        <polygon points="56,22 78,24 74,58 52,56" fill="#facc15" stroke="#111827" stroke-width="2.4"/>
        <ellipse cx="75" cy="41" rx="7" ry="15" fill="#090d16" stroke="#fef08a" stroke-width="2.2"/>
        <ellipse cx="75" cy="41" rx="4.5" ry="10.5" fill="#38bdf8"/>
        <circle cx="75" cy="41" r="3.5" fill="#ffffff"/>

        <!-- 右下前景：超巨大「終極機神殲滅砲」巨砲砲口直指螢幕！ -->
        <path d="M114 96 L214 78 L218 164 L118 156 Z" fill="#1e293b" stroke="#111827" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M122 100 L196 88 L196 104 L122 112 Z" fill="#e2e8f0" stroke="#111827" stroke-width="2.2"/>
        <path d="M124 140 L198 144 L198 158 L124 152 Z" fill="#facc15" stroke="#111827" stroke-width="2.2"/>
        <rect x="132" y="118" width="16" height="14" rx="3" fill="#38bdf8" stroke="#111827" stroke-width="1.8"/>
        <rect x="154" y="116" width="16" height="16" rx="3" fill="#fef08a" stroke="#111827" stroke-width="1.8"/>
        <ellipse cx="198" cy="122" rx="18" ry="38" fill="#facc15" stroke="#111827" stroke-width="3"/>
        <ellipse cx="198" cy="122" rx="13" ry="30" fill="#090d16" stroke="#fef08a" stroke-width="2.4"/>
        <ellipse cx="198" cy="122" rx="10" ry="23" fill="url(#cut_mecha_beam_${u})"/>
        <ellipse cx="198" cy="122" rx="5" ry="12" fill="#ffffff"/>
        <!-- 砲口超能鎖定準星 -->
        <circle cx="198" cy="122" r="34" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="8 6"/>
        <path d="M198 78 V90 M198 154 V166 M158 122 H170" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round"/>
      </g>
    `;
  } else if (hero.id === 'blaze') {
    actionBg = `
      <!-- 烈焰狂龍氣爆漩渦 -->
      <path d="M12 174 C4 112, 34 62, 18 14 L56 46 C72 8, 114 4, 134 38 L178 12 C164 62, 206 94, 198 174 Z" fill="url(#cut_fire_${u})" opacity="0.88"/>
    `;
    actionFg = `
      <!-- 前景透視特寫：超巨大「爆炎連擊巨拳」破框猛擊！ -->
      <g>
        <path d="M108 120 C120 74, 168 62, 204 82 C222 104, 214 152, 178 168 C140 176, 102 154, 108 120 Z" fill="#fef08a" stroke="#f97316" stroke-width="3"/>
        <path d="M122 118 C134 86, 174 80, 198 98 C210 118, 200 150, 172 158 C144 162, 116 144, 122 118 Z" fill="url(#cut_fire_${u})" stroke="#111827" stroke-width="3.6"/>
        <path d="M138 104 L178 102 M140 120 L188 120 M142 136 L180 138" stroke="#111827" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M128 96 Q156 84 184 96" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>
        <path d="M102 88 L128 66 L122 86 L152 62 M176 58 L194 34 L188 64 L214 50" fill="none" stroke="#fef08a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    `;
  } else if (hero.id === 'frost') {
    actionBg = `
      <!-- 極寒六芒冰晶法陣 -->
      <circle cx="110" cy="90" r="74" fill="none" stroke="#bae6fd" stroke-width="2.8" stroke-dasharray="10 6"/>
      <polygon points="110,16 172,126 48,126" fill="none" stroke="#e0f2fe" stroke-width="2.2" opacity="0.72"/>
      <polygon points="110,164 172,54 48,54" fill="none" stroke="#38bdf8" stroke-width="2.2" opacity="0.72"/>
    `;
    actionFg = `
      <!-- 前景五支極巨寒冰結晶槍齊刺！ -->
      <g>
        <polygon points="122,126 218,38 184,96 146,136" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.8" stroke-linejoin="round"/>
        <polygon points="134,116 212,44 180,88" fill="#ffffff" opacity="0.85"/>
        <polygon points="128,158 216,104 188,142 146,166" fill="#7dd3fc" stroke="#0369a1" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="16,44 92,16 62,52 24,62" fill="#e0f2fe" stroke="#0284c7" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="184,22 192,34 204,38 192,42 184,54 176,42 164,38 176,34" fill="#ffffff"/>
      </g>
    `;
  } else if (hero.id === 'volt') {
    actionBg = `
      <!-- 狂暴電弧網格與音速閃電殘影 -->
      <polyline points="8,36 52,66 30,86 86,112 44,148" fill="none" stroke="#fef08a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="204,24 166,58 192,76 142,118 182,156" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    `;
    actionFg = `
      <!-- 前景雙雷刃居合十字狂斬！ -->
      <g>
        <path d="M18 162 L208 18 L188 54 L36 172 Z" fill="#fef08a" stroke="#111827" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="28" y1="162" x2="198" y2="32" stroke="#ffffff" stroke-width="3.6"/>
        <path d="M116 74 L214 148 L184 166 L104 94 Z" fill="#38bdf8" stroke="#111827" stroke-width="2.6" stroke-linejoin="round"/>
        <line x1="116" y1="86" x2="200" y2="152" stroke="#ffffff" stroke-width="3"/>
        <polyline points="122,30 148,54 134,68 174,94" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    `;
  } else if (hero.id === 'sylvia') {
    actionBg = `
      <!-- 翡翠星辰風環 -->
      <circle cx="112" cy="90" r="74" fill="none" stroke="#4ade80" stroke-width="3" stroke-dasharray="16 8" opacity="0.85"/>
    `;
    actionFg = `
      <!-- 前景滿弦光能巨弓＋三連星辰箭矢齊發！ -->
      <g>
        <path d="M138 18 C196 48, 196 132, 138 162" fill="none" stroke="#4ade80" stroke-width="8" stroke-linecap="round"/>
        <path d="M138 18 C196 48, 196 132, 138 162" fill="none" stroke="#fef08a" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="138" y1="18" x2="118" y2="90" stroke="#e0f2fe" stroke-width="2.2"/>
        <line x1="138" y1="162" x2="118" y2="90" stroke="#e0f2fe" stroke-width="2.2"/>
        <!-- 三連發星光矢 -->
        <line x1="118" y1="90" x2="212" y2="90" stroke="#fef08a" stroke-width="5" stroke-linecap="round"/>
        <polygon points="218,90 198,80 203,90 198,100" fill="#ffffff" stroke="#15803d" stroke-width="2"/>
        <line x1="124" y1="78" x2="204" y2="62" stroke="#86efac" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="124" y1="102" x2="204" y2="118" stroke="#86efac" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M172 80 L176 88 L184 90 L176 92 L172 100 L168 92 L160 90 L168 88 Z" fill="#ffffff"/>
      </g>
    `;
  } else if (hero.id === 'titan') {
    actionBg = `
      <!-- 裂地熔岩衝擊波 -->
      <polygon points="10,174 36,128 62,174" fill="#94a3b8" stroke="#111827" stroke-width="2.4"/>
      <polygon points="154,174 184,120 214,174" fill="#94a3b8" stroke="#111827" stroke-width="2.4"/>
      <circle cx="158" cy="112" r="56" fill="none" stroke="#f59e0b" stroke-width="4" stroke-dasharray="12 6"/>
    `;
    actionFg = `
      <!-- 前景超巨大推進裂地金錘猛砸！ -->
      <g transform="rotate(-18 164 114)">
        <rect x="122" y="76" width="84" height="58" rx="10" fill="#f59e0b" stroke="#111827" stroke-width="3.6"/>
        <rect x="128" y="82" width="18" height="46" rx="4" fill="#475569" stroke="#111827" stroke-width="2.4"/>
        <rect x="182" y="82" width="18" height="46" rx="4" fill="#475569" stroke="#111827" stroke-width="2.4"/>
        <polygon points="164,88 176,105 164,122 152,105" fill="#fef08a" stroke="#111827" stroke-width="2.2"/>
        <path d="M122 92 L96 86 L110 105 L94 122 L122 118 Z" fill="#38bdf8" stroke="#ffffff" stroke-width="1.8"/>
      </g>
    `;
  } else {
    // nova
    actionBg = `
      <!-- 銀河星隕雙層魔法陣 -->
      <circle cx="116" cy="90" r="76" fill="none" stroke="#f472b6" stroke-width="3" stroke-dasharray="14 6"/>
      <circle cx="116" cy="90" r="58" fill="none" stroke="#fef08a" stroke-width="2.2" stroke-dasharray="6 6"/>
    `;
    actionFg = `
      <!-- 前景三顆曙光星隕流星天降！ -->
      <g>
        <line x1="212" y1="16" x2="144" y2="84" stroke="#fbcfe8" stroke-width="14" stroke-linecap="round" opacity="0.6"/>
        <line x1="212" y1="16" x2="144" y2="84" stroke="#fef08a" stroke-width="6" stroke-linecap="round"/>
        <polygon points="142,68 148,84 166,84 152,94 158,110 142,100 126,110 132,94 118,84 136,84" fill="#fef08a" stroke="#be185d" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="142" cy="90" r="6" fill="#ffffff"/>
        <line x1="216" y1="92" x2="170" y2="138" stroke="#ec4899" stroke-width="10" stroke-linecap="round" opacity="0.72"/>
        <circle cx="168" cy="140" r="10" fill="#fef08a" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M26 30 L30 40 L40 44 L30 48 L26 58 L22 48 L12 44 L22 40 Z" fill="#fef08a"/>
      </g>
    `;
  }

  return `
  <svg viewBox="0 0 220 180" width="100%" height="100%" class="hero-manga-svg cutin-action-svg" aria-label="${hero.short} 必殺特寫">
    <defs>
      <radialGradient id="cut_bg_${u}" cx="44%" cy="50%" r="64%">
        <stop offset="0%" stop-color="${accCol}" stop-opacity="0.72"/>
        <stop offset="52%" stop-color="${mainCol}" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="${mainCol}" stop-opacity="0.88"/>
      </radialGradient>
      <linearGradient id="cut_fire_${u}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="48%" stop-color="#f97316"/>
        <stop offset="100%" stop-color="#b91c1c"/>
      </linearGradient>
      <radialGradient id="cut_mecha_beam_${u}" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="#38bdf8"/>
        <stop offset="100%" stop-color="#0284c7"/>
      </radialGradient>
    </defs>

    <!-- 背景漫畫爆發速度光束 -->
    <rect x="0" y="0" width="220" height="180" fill="url(#cut_bg_${u})"/>
    <g opacity="0.34" stroke="#ffffff" stroke-linecap="round">
      <line x1="0" y1="18" x2="96" y2="62" stroke-width="2.4"/>
      <line x1="0" y1="160" x2="92" y2="118" stroke-width="2.4"/>
      <line x1="220" y1="14" x2="136" y2="58" stroke-width="2.2"/>
      <line x1="220" y1="168" x2="132" y2="124" stroke-width="2.2"/>
    </g>

    ${actionBg}

    <!-- 英雄覺醒咆哮臉部特寫（左側聚焦，騰出右側展現必殺武器／大招爆發！） -->
    <svg x="-12" y="-2" width="184" height="184" viewBox="${vb}">
      ${innerFace}
    </svg>

    ${actionFg}
  </svg>`;
}

function buildMutationOverlayParts(mutationId, isCyber = false) {
  const cyH = isCyber ? 46 : 58;
  const hIn = isCyber ? 74 : 70;
  const hOut = isCyber ? 46 : 44;
  const hY = isCyber ? 22 : 34;
  const hTip = isCyber ? 2 : 8;
  const map = {
    demon: {
      bg:
        `<path d="M${hIn} ${hY}C${hOut + 10} ${hY - 4} ${hOut - 2} ${hY - 12} ${hOut + 4} ${hTip}c6 9 16 12 32 14zM${180 - hIn} ${hY}C${170 - hOut} ${hY - 4} ${182 - hOut} ${hY - 12} ${176 - hOut} ${hTip}c-6 9-16 12-32 14z" fill="#813" stroke="#102" stroke-width="2"/>` +
        `<path d="M${hIn - 2} ${hY - 4}C${hOut + 12} ${hY - 7} ${hOut + 4} ${hY - 11} ${hOut + 6} ${hTip + 3}M${182 - hIn} ${hY - 4}C${168 - hOut} ${hY - 7} ${176 - hOut} ${hY - 11} ${174 - hOut} ${hTip + 3}" fill="none" stroke="#f78" stroke-width="1.4"/>` +
        '<path class="mut-part-flicker" d="M36 164C20 138 22 98 38 72c2 20 12 24 16 10 8-20 22-36 36-44 14 8 28 24 36 44 4 14 14 10 16-10 16 26 18 66 2 92-18 10-90 10-108 0z" fill="#62a" opacity=".42" stroke="#f46" stroke-opacity=".65" stroke-width="1.4"/>',
      fg:
        '<path class="mut-part-flicker" d="M22 144c-10-16-4-34 6-46-2 14 5 22 3 38zM158 142c10-16 4-34-6-46 2 14-5 22-3 38z" fill="#62a" opacity=".82" stroke="#f46" stroke-width="1.3"/>' +
        '<g class="mut-part-float" fill="#c8f"><circle cx="26" cy="64" r="2.2"/><circle cx="154" cy="58" r="2"/></g>'
    },
    inferno: {
      bg:
        '<g class="mut-part-flicker">' +
        '<path d="M34 162C18 132 24 88 40 60c2 16 10 18 14 4 8-24 22-46 36-58 14 12 28 34 36 58 4 14 12 12 14-4 16 28 22 72 6 102-20 10-92 10-112 0z" fill="#f71" opacity=".52" stroke="#f97316" stroke-opacity=".7" stroke-width="1.5"/>' +
        '<path d="M46 158c-8-26 2-56 14-76 4 12 10 10 14-4 6-18 10-32 16-44 6 12 10 26 16 44 4 14 10 16 14 4 12 20 22 50 14 76-18 8-70 8-88 0z" fill="#fe8" opacity=".44"/></g>',
      fg:
        '<path class="mut-part-float" d="M24 54l4 6-4 6-4-6zM156 46l4 6-4 6-4-6zM18 112l3 5-3 5-3-5zM162 104l3 5-3 5-3-5z" fill="#fe8" stroke="#f71"/>'
    },
    frost: {
      bg:
        `<circle cx="90" cy="${cyH + 10}" r="58" fill="none" stroke="#bef" stroke-width="2" stroke-dasharray="10 6" opacity=".85"/>` +
        `<path class="mut-part-float" d="M90 2l8 18-8 10-8-10zM30 42l16 10-6 14-14-12zM150 42l-16 10 6 14 14-12zM22 92l18 4-8 14-14-8zM158 92l-18 4 8 14 14-8z" fill="#bef" opacity=".86" stroke="#08c" stroke-width="1.4"/>`,
      fg:
        '<path class="mut-part-float" d="M26 62l5 10-6 10-5-10zM154 62l5 10-6 10-5-10zM22 120l4 8-4 7-4-7zM158 118l4 8-4 7-4-7z" fill="#e0f2fe" stroke="#08c" stroke-width="1.2"/>' +
        '<path class="mut-part-twinkle" d="M36 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM144 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>'
    },
    volt: {
      bg:
        '<circle cx="90" cy="88" r="68" fill="none" stroke="#2de" stroke-width="1.6" stroke-dasharray="12 10" opacity=".55"/>' +
        '<path class="mut-part-zap" d="M44 20l18-10 12 10 16-14 16 14 12-10 18 10" fill="none" stroke="#fc1" stroke-width="2.4"/>',
      fg:
        '<g class="mut-part-zap" fill="none">' +
        '<path d="M18 44l16 12-10 12 14 16-12 14M158 132l-14-8 6 16" stroke="#2de" stroke-width="3"/>' +
        '<path d="M162 38l-16 16 12 10-16 20 12 12M22 134l14-8-6 16" stroke="#fc1" stroke-width="2.5"/>' +
        '<path d="M18 44l16 12-10 12 14 16-12 14M162 38l-16 16 12 10-16 20 12 12" stroke="#fff"/></g>'
    },
    phantom: {
      bg:
        '<ellipse cx="90" cy="118" rx="76" ry="18" fill="none" stroke="#a5f" stroke-width="2.2" stroke-dasharray="14 8" opacity=".78" transform="rotate(-9 90 118)"/>' +
        '<ellipse cx="90" cy="64" rx="66" ry="14" fill="none" stroke="#3d9" stroke-width="1.8" stroke-dasharray="10 10" opacity=".72" transform="rotate(8 90 64)"/>',
      fg:
        '<path class="mut-part-float" d="M24 54c-6-10 2-20 6-28 2 10 8 18 2 28-3 4-5 4-8 0z" fill="#3d9" stroke="#054"/>' +
        '<path class="mut-part-float" d="M152 76c-6-10 2-20 6-28 2 10 8 18 2 28-3 4-5 4-8 0zM22 124c-4-7 1-14 4-20 1 7 5 13 1 20-2 3-3 3-5 0z" fill="#c8f" stroke="#306"/>'
    },
    golden: {
      bg:
        '<g class="mut-golden-halo" fill="none">' +
        `<circle cx="90" cy="${cyH}" r="54" stroke="#fc1" stroke-width="2.8" stroke-dasharray="12 5"/>` +
        `<circle cx="90" cy="${cyH}" r="44" stroke="#fe8" stroke-width="1.6" opacity=".82"/>` +
        `<path d="M90 ${cyH - 60}v10M44 ${cyH - 42}l8 8M136 ${cyH - 42}l-8 8M26 ${cyH}h10M154 ${cyH}h-10" stroke="#fd4" stroke-width="2"/></g>`,
      fg:
        '<path class="mut-part-twinkle" d="M26 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM154 28l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM22 108l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM158 104l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffc" stroke="#c80"/>'
    },
    void: {
      bg:
        '<g class="mut-void-sigil">' +
        '<circle cx="90" cy="88" r="76" fill="none" stroke="#c8f" stroke-width="2.2" stroke-dasharray="14 6 4 6"/>' +
        '<circle cx="90" cy="88" r="66" fill="none" stroke="#f46" stroke-width="1.5" stroke-dasharray="6 8"/>' +
        '<path d="M90 4l4 10-4 4-4-4zM90 172l4-10-4-4-4 4zM6 88l10-4 4 4-4 4zM174 88l-10-4-4 4 4 4z" fill="#c8f"/>' +
        '<path d="M36 30l4 4-4 4-4-4zM144 30l4 4-4 4-4-4zM36 138l4 4-4 4-4-4zM144 138l4 4-4 4-4-4z" fill="#f78"/></g>' +
        `<path d="M${hIn} ${hY + 2}C${hOut + 4} ${hY - 2} ${hOut - 10} ${hY - 12} ${hOut - 4} ${hTip}c8 9 20 12 38 14zM${180 - hIn} ${hY + 2}C${176 - hOut} ${hY - 2} ${190 - hOut} ${hY - 12} ${184 - hOut} ${hTip}c-8 9-20 12-38 14z" fill="#419" stroke="#101" stroke-width="2.2"/>` +
        `<path d="M${hIn - 2} ${hY - 2}C${hOut + 8} ${hY - 5} ${hOut - 2} ${hY - 10} ${hOut} ${hTip + 3}M${182 - hIn} ${hY - 2}C${172 - hOut} ${hY - 5} ${182 - hOut} ${hY - 10} ${180 - hOut} ${hTip + 3}" fill="none" stroke="#f46" stroke-width="1.6"/>`,
      fg:
        '<path class="mut-part-twinkle" d="M24 44l3 6 6 3-6 3-3 6-3-6-6-3 6-3zM156 44l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#f78" stroke="#fe8"/>' +
        '<path class="mut-part-float" d="M20 124l4-8 4 8-4 6zM160 124l4-8 4 8-4 6z" fill="#c8f" stroke="#419"/>'
    }
  };
  const entry = mutationId && map[mutationId];
  if (!entry) return null;
  return {
    bg: `<g class="mutation-fx-bg mut-${mutationId}">${entry.bg}</g>`,
    fg: `<g class="mutation-fx mut-${mutationId}">${entry.fg}</g>`
  };
}

export function renderBattleHeroSvg(hero, gender, mutationId = null) {
  let out = hero.svg(gender, { includeStates: true });
  if (!/<svg[^>]*\bpreserveAspectRatio=/i.test(out)) {
    out = out.replace('viewBox="0 0 180 180"', 'viewBox="0 0 180 180" preserveAspectRatio="xMidYMax meet"');
  }
  const layers = buildHeroDamageLayers(hero, gender);
  const mutParts = buildMutationOverlayParts(mutationId, Boolean(hero && hero.isCyber));
  if (mutParts) {
    if (out.includes('<image')) {
      out = out.replace('<image', mutParts.bg + '\n    <image');
    } else {
      out = out.replace(/(<svg[^>]*>)/, `$1${mutParts.bg}`);
    }
  }
  return out.replace('</svg>', layers + (mutParts ? mutParts.fg : '') + '</svg>');
}

const _preloadedSpriteUrls = new Set();

export function preloadHeroSprites(hero, gender = 'm') {
  if (typeof Image === 'undefined' || !hero) return;
  const hiRes = hero.isCyber
    ? CYBER_SPRITE_ASSETS[hero.id]
    : (hero.isShonen ? SHONEN_SPRITE_ASSETS[hero.id] : null);
  if (!hiRes) return;
  const isF = gender === 'f';
  const urls = [
    isF ? hiRes.f : hiRes.m,
    isF ? hiRes.dmgF : hiRes.dmgM,
    isF ? hiRes.koF : hiRes.koM,
    isF ? (hiRes.cutinF || hiRes.cutinM) : hiRes.cutinM
  ];
  for (const url of urls) {
    if (!url || _preloadedSpriteUrls.has(url)) continue;
    _preloadedSpriteUrls.add(url);
    const img = new Image();
    img.src = url;
  }
}

export function hydrateBattleSprites(root = typeof document !== 'undefined' ? document : null) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const nodes = root.querySelectorAll('image[data-href]');
  for (const el of nodes) {
    const src = el.getAttribute('data-href');
    if (src) {
      el.setAttribute('href', src);
      el.removeAttribute('data-href');
    }
  }
}
