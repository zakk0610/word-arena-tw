/**
 * Word Arena TW — Dual-Style Custom Vector UI Icon System
 * Hand-crafted 24x24 duo-tone SVG game icons that react seamlessly to:
 *   - 熱血王道 (Shonen): bold manga ink outline + sunlit saturated cel fills + crisp gloss
 *   - 賽博漫畫 (Cyber):  chamfered geometric strokes + high-luminance neon duo-tone fills
 *   - 暗夜 / 白晝 (Dark / Daylight): contrast-calibrated via CSS custom properties
 *
 * Performance invariants:
 *   - Zero CSS filter / drop-shadow / backdrop-filter
 *   - Zero SVG <g> CSS transform animations
 *   - Zero extra HTTP requests (100% single-file offline bundle compatible)
 */

const BASE_ATTRS = 'viewBox="0 0 24 24" width="100%" height="100%" fill="none" focusable="false" aria-hidden="true"';

function svg(body) {
  return `<svg ${BASE_ATTRS}>${body}</svg>`;
}

export const UI_ICONS = {
  /* ---- Topbar, Theme & Audio Controls ---- */
  sun: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M12 1.8l1.6 3.1 3.3-1.4-.6 3.5 3.4 1-2.5 2.5 2.5 2.5-3.4 1 .6 3.5-3.3-1.4L12 22.2l-1.6-3.1-3.3 1.4.6-3.5-3.4-1 2.5-2.5-2.5-2.5 3.4-1-.6-3.5 3.3 1.4z"/>' +
      '<circle class="ico-fill ico-ink" cx="12" cy="12" r="5.2"/>' +
      '<path class="ico-hi" d="M9.6 9.6a3 3 0 0 1 3.9-1.1 2.4 2.4 0 0 0-3.2 2.8 1 1 0 0 1-.7-1.7z"/>'
    )
  },
  moon: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M19.8 14.7A7.8 7.8 0 0 1 9.5 4.2a8.2 8.2 0 1 0 10.3 10.5z"/>' +
      '<path class="ico-sub" d="M8.8 18.2a6.4 6.4 0 0 0 8.2-1.8 6.8 6.8 0 0 1-9.6-9.5 6.4 6.4 0 0 0 1.4 11.3z"/>' +
      '<path class="ico-hi" d="M16.8 4.4l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>'
    )
  },
  bolt: {
    tone: 'volt',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M13.8 2L4.6 13.2h6.2L9.4 22l10-11.6h-6.1z"/>' +
      '<path class="ico-sub" d="M13.2 10.4h4.2l-6.6 8.3.9-5.5h-4.6z"/>' +
      '<path class="ico-hi" d="M12.2 5.1L7.3 11.4h2.5l2.4-6.3z"/>'
    )
  },
  music: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M9.5 16.5V5.2l10-2.2v11.2"/>' +
      '<path class="ico-fill ico-ink" d="M9.5 8.5l10-2.2V3l-10 2.2z"/>' +
      '<ellipse class="ico-fill ico-ink" cx="6.8" cy="17.2" rx="3.1" ry="2.4" transform="rotate(-14 6.8 17.2)"/>' +
      '<ellipse class="ico-fill ico-ink" cx="16.8" cy="15" rx="3.1" ry="2.4" transform="rotate(-14 16.8 15)"/>' +
      '<circle class="ico-hi" cx="5.9" cy="16.4" r=".9"/>' +
      '<circle class="ico-hi" cx="15.9" cy="14.2" r=".9"/>'
    )
  },
  musicOff: {
    tone: 'steel',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M9.5 16.5V5.5l9.5-2.1v10.8"/>' +
      '<ellipse class="ico-fill ico-ink" cx="6.8" cy="17.2" rx="2.9" ry="2.2" transform="rotate(-14 6.8 17.2)"/>' +
      '<ellipse class="ico-fill ico-ink" cx="16.4" cy="15" rx="2.9" ry="2.2" transform="rotate(-14 16.4 15)"/>' +
      '<path class="ico-slash" d="M3.5 3.5l17 17"/>'
    )
  },
  sound: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M3.5 9.2h4l5.2-4.4v14.4l-5.2-4.4h-4a1.2 1.2 0 0 1-1.2-1.2v-3.2a1.2 1.2 0 0 1 1.2-1.2z"/>' +
      '<path class="ico-sub" d="M7.5 13.8l4.2 3.5V12H7.5z"/>' +
      '<path class="ico-hi" d="M4.2 10.3h3.2l3.8-3.1v1.7l-3.4 2.4H4.2z"/>' +
      '<path class="ico-wave" d="M16 8.6a4.8 4.8 0 0 1 0 6.8"/>' +
      '<path class="ico-wave" d="M18.8 5.8a8.6 8.6 0 0 1 0 12.4"/>'
    )
  },
  soundOff: {
    tone: 'steel',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M3.5 9.2h4l5.2-4.4v14.4l-5.2-4.4h-4a1.2 1.2 0 0 1-1.2-1.2v-3.2a1.2 1.2 0 0 1 1.2-1.2z"/>' +
      '<path class="ico-slash" d="M15.8 9.2l5.2 5.6M21 9.2l-5.2 5.6"/>'
    )
  },
  palette: {
    tone: 'purple',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 3a9 9 0 1 0 0 18h1.8a2.3 2.3 0 0 0 1.7-3.9 2.2 2.2 0 0 1 1.6-3.7h1.4A3.5 3.5 0 0 0 21 10a7 7 0 0 0-9-7z"/>' +
      '<circle cx="7.8" cy="10.2" r="1.45" fill="#fb7185"/>' +
      '<circle cx="11.2" cy="7.4" r="1.45" fill="#fbbf24"/>' +
      '<circle cx="15.3" cy="8.2" r="1.45" fill="#38bdf8"/>' +
      '<circle cx="7.9" cy="14.4" r="1.45" fill="#34d399"/>' +
      '<path class="ico-hi" d="M5.6 9.1a5.5 5.5 0 0 1 3-3.4c-.6 1.3-1.4 2.4-3 3.4z"/>'
    )
  },
  fullscreen: {
    tone: 'steel',
    svg: svg(
      '<path class="ico-stroke-accent" d="M4 9.5V5a1 1 0 0 1 1-1h4.5M14.5 4H19a1 1 0 0 1 1 1v4.5M20 14.5V19a1 1 0 0 1-1 1h-4.5M9.5 20H5a1 1 0 0 1-1-1v-4.5"/>' +
      '<rect class="ico-fill ico-ink" x="8.5" y="8.5" width="7" height="7" rx="1.4"/>' +
      '<path class="ico-hi" d="M9.8 9.8h2.6v1.4H9.8z"/>'
    )
  },
  gear: {
    tone: 'steel',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M10.1 2.4h3.8l.7 2.4a7.3 7.3 0 0 1 1.8.8l2.2-1.2 2.7 2.7-1.2 2.2c.3.6.6 1.2.8 1.8l2.4.7v3.8l-2.4.7a7.3 7.3 0 0 1-.8 1.8l1.2 2.2-2.7 2.7-2.2-1.2c-.6.3-1.2.6-1.8.8l-.7 2.4h-3.8l-.7-2.4a7.3 7.3 0 0 1-1.8-.8l-2.2 1.2-2.7-2.7 1.2-2.2a7.3 7.3 0 0 1-.8-1.8l-2.4-.7v-3.8l2.4-.7c.2-.6.5-1.2.8-1.8L2.7 7.1l2.7-2.7 2.2 1.2c.6-.3 1.2-.6 1.8-.8z"/>' +
      '<circle class="ico-sub ico-ink" cx="12" cy="12" r="3.4"/>' +
      '<path class="ico-hi" d="M10.4 10.6a2 2 0 0 1 2.6-.7 1.6 1.6 0 0 0-2 1.8z"/>'
    )
  },
  pause: {
    tone: 'cyan',
    svg: svg(
      '<rect class="ico-fill ico-ink" x="5" y="4" width="5.2" height="16" rx="1.8"/>' +
      '<rect class="ico-sub ico-ink" x="13.8" y="4" width="5.2" height="16" rx="1.8"/>' +
      '<path class="ico-hi" d="M6.4 5.8h1.5v5.5H6.4zM15.2 5.8h1.5v5.5h-1.5z"/>'
    )
  },
  refresh: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-stroke-accent" d="M19.2 10.2A7.5 7.5 0 0 0 6.4 6.6L4.5 8.5"/>' +
      '<path class="ico-fill ico-ink" d="M4.2 4.4v4.8h4.8z"/>' +
      '<path class="ico-stroke-accent" d="M4.8 13.8a7.5 7.5 0 0 0 12.8 3.6l1.9-1.9"/>' +
      '<path class="ico-sub ico-ink" d="M19.8 19.6v-4.8H15z"/>'
    )
  },
  home: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M4.5 11.4V20a1.2 1.2 0 0 0 1.2 1.2h12.6a1.2 1.2 0 0 0 1.2-1.2v-8.6L12 5.2z"/>' +
      '<path class="ico-sub ico-ink" d="M2.2 12L12 3.2 21.8 12l-1.8 1.9L12 6.8 4 13.9z"/>' +
      '<rect class="ico-hi" x="10" y="13.8" width="4" height="6.4" rx="1.2"/>'
    )
  },
  search: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M15.2 15.2l5.6 5.6-2 2-5.6-5.6z"/>' +
      '<circle class="ico-fill ico-ink" cx="10.4" cy="10.4" r="6.4"/>' +
      '<circle class="ico-sub" cx="10.4" cy="10.4" r="3.9"/>' +
      '<path class="ico-hi" d="M7.6 8.8a3.2 3.2 0 0 1 3.7-1.6 2.6 2.6 0 0 0-2.9 2.6z"/>'
    )
  },

  /* ---- Combat, Modes & Core Gameplay ---- */
  swords: {
    tone: 'fire',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M19.8 3.2l-3.4.5-9.2 9.2-2.2-1.4-1.4 1.4 2.2 2.2-2.4 2.4 2.1 2.1 2.4-2.4 2.2 2.2 1.4-1.4-1.4-2.2 9.2-9.2z"/>' +
      '<path class="ico-fill ico-ink" d="M4.2 3.2l3.4.5 9.2 9.2 2.2-1.4 1.4 1.4-2.2 2.2 2.4 2.4-2.1 2.1-2.4-2.4-2.2 2.2-1.4-1.4 1.4-2.2-9.2-9.2z"/>' +
      '<path class="ico-hi" d="M6.4 5.2l5.6 5.6-.9.9-5.4-5.4zM17.6 5.2l-4 4 .9.9 3.8-3.8z"/>'
    )
  },
  fire: {
    tone: 'fire',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12.6 2.2c.6 3.1-1.4 4.8-2.6 6.2-.5-1.2-.5-2.5-.2-3.6C6.4 6.9 4.5 10.1 4.5 13.7a7.5 7.5 0 0 0 15 0c0-4.9-3.6-8.4-6.9-11.5z"/>' +
      '<path class="ico-sub" d="M12.1 10.6c.4 1.7-.9 2.8-1.6 3.7a3.4 3.4 0 0 0 5.4 2.6c1.1-1.1 1.2-3.2-.2-5.1-.8-1.1-2.2-1.8-3.6-1.2z"/>' +
      '<path class="ico-hi" d="M11.6 14.3a2.2 2.2 0 0 0 1.4 3.4c-1.5.5-3-.6-2.8-2.2.1-.6.6-1.1 1.4-1.2z"/>'
    )
  },
  frost: {
    tone: 'frost',
    svg: svg(
      '<path class="ico-stroke-accent" d="M12 2.4v19.2M3.6 7.2l16.8 9.6M20.4 7.2L3.6 16.8"/>' +
      '<path class="ico-stroke-thin" d="M9.6 4.4L12 6.8l2.4-2.4M9.6 19.6L12 17.2l2.4 2.4M4.4 10.3l3.1-.8-.8-3.1M19.6 13.7l-3.1.8.8 3.1M19.6 10.3l-3.1-.8.8-3.1M4.4 13.7l3.1.8-.8 3.1"/>' +
      '<polygon class="ico-fill ico-ink" points="12,8.2 15.3,10.1 15.3,13.9 12,15.8 8.7,13.9 8.7,10.1"/>' +
      '<polygon class="ico-hi" points="12,9.7 13.6,11.3 12,12.8 10.4,11.3"/>'
    )
  },
  shield: {
    tone: 'frost',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 2.4l8 3.2v5.8c0 5.1-3.3 8.8-8 10.4-4.7-1.6-8-5.3-8-10.4V5.6z"/>' +
      '<path class="ico-sub" d="M12 3.8v16.5c3.8-1.4 6.6-4.4 6.6-8.9V6.5z"/>' +
      '<path class="ico-hi" d="M6.4 7.1l4.4-1.7v4.4L6.4 11.4z"/>'
    )
  },
  heal: {
    tone: 'heal',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 20.6C7 17.4 3.2 13.9 3.2 9.2A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.8 2.8c0 4.7-3.8 8.2-8.8 11.4z"/>' +
      '<path class="ico-sub" d="M12 19.2c4-2.7 7.2-5.7 7.2-9.6A3.4 3.4 0 0 0 12 8.2z"/>' +
      '<path class="ico-hi" d="M11 8.8h2v2.4h2.4v2H13v2.4h-2v-2.4H8.6v-2H11z"/>'
    )
  },
  heart: {
    tone: 'crimson',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 20.6C7 17.4 3.2 13.9 3.2 9.2A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.8 2.8c0 4.7-3.8 8.2-8.8 11.4z"/>' +
      '<path class="ico-sub" d="M12 19.2c4-2.7 7.2-5.7 7.2-9.6A3.4 3.4 0 0 0 12 8.2z"/>' +
      '<path class="ico-hi" d="M6.1 9.5a2.6 2.6 0 0 1 2.7-2.6c-.8.8-1.3 1.7-1.3 3.1a.7.7 0 0 1-1.4-.5z"/>'
    )
  },
  burst: {
    tone: 'fire',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 1.8l2.5 5.4 5.8-1.9-2.8 5.2 4.7 3.8-5.9 1 .9 6-5.2-3.4-5.2 3.4.9-6-5.9-1 4.7-3.8-2.8-5.2 5.8 1.9z"/>' +
      '<path class="ico-sub" d="M12 6.5l1.6 3.3 3.6-.8-2 3.2 2.6 2.4-3.6.4.4 3.4-2.6-2-2.6 2 .4-3.4-3.6-.4 2.6-2.4-2-3.2 3.6.8z"/>' +
      '<circle class="ico-hi" cx="12" cy="12.2" r="2"/>'
    )
  },
  sparkles: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M10.2 2.4l2.1 5.8 5.8 2.1-5.8 2.1-2.1 5.8-2.1-5.8-5.8-2.1 5.8-2.1z"/>' +
      '<path class="ico-sub ico-ink" d="M18.2 13.4l1.1 2.7 2.7 1.1-2.7 1.1-1.1 2.7-1.1-2.7-2.7-1.1 2.7-1.1z"/>' +
      '<path class="ico-hi" d="M10.2 6.5l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1z"/>'
    )
  },
  sparkStar: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-stroke-thin" d="M4 4l2 2M20 4l-2 2M4 20l2-2M20 20l-2-2"/>' +
      '<path class="ico-fill ico-ink" d="M12 2.6l2.8 5.9 6.5.8-4.8 4.4 1.2 6.5L12 17l-5.7 3.2 1.2-6.5-4.8-4.4 6.5-.8z"/>' +
      '<path class="ico-sub" d="M12 4.2v11.6l4.6 2.6-.9-5.3 3.9-3.6-5.2-.7z"/>' +
      '<path class="ico-hi" d="M12 5.4l-1.5 3.6-3.4.5 2.7 1.7z"/>'
    )
  },
  star: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z"/>' +
      '<path class="ico-sub" d="M12 4.4v12l4.7 2.5-.9-5.3 3.8-3.7-5.2-.7z"/>' +
      '<path class="ico-hi" d="M11.6 5.9l-1.3 3.2-3 .5 2.4 1.6z"/>'
    )
  },
  trophy: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M6.2 5.2H3.4v2.6a4.1 4.1 0 0 0 3.7 4M17.8 5.2h2.8v2.6a4.1 4.1 0 0 1-3.7 4"/>' +
      '<path class="ico-fill ico-ink" d="M6.2 3.8h11.6v5.4a5.8 5.8 0 0 1-11.6 0z"/>' +
      '<path class="ico-sub ico-ink" d="M10.4 14.8h3.2v3.1h-3.2z"/>' +
      '<path class="ico-fill ico-ink" d="M7.4 17.8h9.2l1 2.8H6.4z"/>' +
      '<path class="ico-hi" d="M8.1 5.5h2.2v4.6c-.8-.3-1.6-1.2-2.2-2.2z"/>'
    )
  },
  crown: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M3.2 17.6L2.4 7.8l5 3.6L12 4.6l4.6 6.8 5-3.6-.8 9.8z"/>' +
      '<rect class="ico-sub ico-ink" x="3.4" y="17.2" width="17.2" height="3.2" rx="1"/>' +
      '<circle cx="12" cy="13.4" r="1.6" class="ico-gem"/>' +
      '<path class="ico-hi" d="M11.4 7.2l-1.9 3.6h1.6z"/>'
    )
  },
  medal: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M7.2 2.4h3.5l1.3 5.2H8.5zM16.8 2.4h-3.5L12 7.6h3.5z"/>' +
      '<circle class="ico-fill ico-ink" cx="12" cy="14.2" r="6.6"/>' +
      '<path class="ico-hi" d="M12 10l1.2 2.6 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z"/>'
    )
  },
  target: {
    tone: 'crimson',
    svg: svg(
      '<circle class="ico-fill ico-ink" cx="12" cy="12" r="8.6"/>' +
      '<circle class="ico-hi" cx="12" cy="12" r="5.5"/>' +
      '<circle class="ico-fill" cx="12" cy="12" r="3"/>' +
      '<path class="ico-stroke-thin" d="M12 1.8v3.2M12 19v3.2M1.8 12h3.2M19 12h3.2"/>'
    )
  },
  map: {
    tone: 'emerald',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M3 5.6l5.8-2.2 6.4 2.4L21 3.6v14.8l-5.8 2.2-6.4-2.4L3 20.4z"/>' +
      '<path class="ico-sub ico-ink" d="M8.8 3.4l6.4 2.4v14.8l-6.4-2.4z"/>' +
      '<path class="ico-hi-stroke" d="M6.2 14.6c1.5-2.4 3.8-2.2 5.4-4.2 1.1-1.4 2.8-1.7 4.4-1.2" stroke="var(--ico-hi)" stroke-width="1.6" stroke-dasharray="2.4 2" stroke-linecap="round"/>' +
      '<circle cx="17.2" cy="9.2" r="1.5" class="ico-gem"/>'
    )
  },
  infinity: {
    tone: 'purple',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M6.8 7.5a4.5 4.5 0 1 0 0 9c2.5 0 4-1.7 5.2-3.4 1.2 1.7 2.7 3.4 5.2 3.4a4.5 4.5 0 1 0 0-9c-2.5 0-4 1.7-5.2 3.4C10.8 9.2 9.3 7.5 6.8 7.5zm0 2.7c1.1 0 2 .9 2.9 1.8-.9.9-1.8 1.8-2.9 1.8a1.8 1.8 0 1 1 0-3.6zm10.4 0a1.8 1.8 0 1 1 0 3.6c-1.1 0-2-.9-2.9-1.8.9-.9 1.8-1.8 2.9-1.8z"/>' +
      '<path class="ico-hi" d="M5.1 9.6a2.3 2.3 0 0 1 2.2-.8c-.8.4-1.3.9-1.6 1.6zM16.7 8.8a2.3 2.3 0 0 1 2.2.8l-.6.8c-.3-.7-.8-1.2-1.6-1.6z"/>'
    )
  },
  flag: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-stroke-accent" d="M5.4 3.2v18"/>' +
      '<path class="ico-fill ico-ink" d="M5.4 4.2c3.8-1.6 7.4 1.6 12.6-.2v9.4c-5.2 1.8-8.8-1.4-12.6.2z"/>' +
      '<path class="ico-sub" d="M5.4 4.2h4v4.4h-4zM13.4 4.6h4.6v4.4h-4.6zM9.4 8.6h4v4.6h-4z"/>' +
      '<circle class="ico-hi" cx="5.4" cy="3.2" r="1.2"/>'
    )
  },
  bulb: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 3a6.5 6.5 0 0 0-4 11.6c.7.6 1.2 1.4 1.3 2.3h5.4c.1-.9.6-1.7 1.3-2.3A6.5 6.5 0 0 0 12 3z"/>' +
      '<rect class="ico-sub ico-ink" x="9.1" y="16.9" width="5.8" height="2.4" rx="1"/>' +
      '<path class="ico-sub ico-ink" d="M10.1 19.3h3.8l-.6 1.8h-2.6z"/>' +
      '<path class="ico-hi" d="M8.8 8.3a3.6 3.6 0 0 1 3.7-2.7 2.8 2.8 0 0 0-2.6 3.4z"/>'
    )
  },
  flex: {
    tone: 'fire',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M6.2 19.4h11.6l1.8-6.4-2.2-5.6-3.2-.6-1.4 2.2-1.8-2.8-3.8.6-2.4 5.4z"/>' +
      '<path class="ico-sub" d="M12 19.4h5.8l1.6-6-2-4.8-5.4 2.6z"/>' +
      '<path class="ico-hi" d="M8.1 9.2l2.2-.4-.8 3.2-2.2-.6z"/>'
    )
  },
  mirror: {
    tone: 'cyan',
    svg: svg(
      '<polygon class="ico-fill ico-ink" points="12,2.2 20,7 20,17 12,21.8 4,17 4,7"/>' +
      '<polygon class="ico-sub" points="12,4.4 18.1,8 18.1,16 12,19.6"/>' +
      '<path class="ico-hi" d="M6.5 8.2l5.8-3.4-5.8 8.4zM10.4 17.4l6.2-8.8-.1 5.2z"/>'
    )
  },

  /* ---- Enemies, Bosses, Mutations & Stage Ranks ---- */
  boss: {
    tone: 'boss',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M6.2 8.2L3.5 2.8l5.6 2.8M17.8 8.2l2.7-5.4-5.6 2.8"/>' +
      '<path class="ico-fill ico-ink" d="M5.2 9.4C5.2 6.6 8.2 5 12 5s6.8 1.6 6.8 4.4v5.1c0 3.9-3 6.5-6.8 6.5s-6.8-2.6-6.8-6.5z"/>' +
      '<path class="ico-hi" d="M7.6 11.2l3.2 1.2-3 1.2zM16.4 11.2l-3.2 1.2 3 1.2z"/>' +
      '<path class="ico-ink" d="M8.5 16.5h7M9.6 16.5l.8-1.5.8 1.5M12.8 16.5l.8-1.5.8 1.5"/>'
    )
  },
  dragon: {
    tone: 'boss',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M7.4 6.2L3.6 2.4l1.2 6.2M16.6 6.2l3.8-3.8-1.2 6.2"/>' +
      '<path class="ico-fill ico-ink" d="M5 9.2l7-4.4 7 4.4-1.8 7.4L12 21.2l-5.2-4.6z"/>' +
      '<path class="ico-sub" d="M12 4.8l7 4.4-1.8 7.4L12 21.2z"/>' +
      '<path class="ico-hi" d="M7.6 11.4l3.4 1.3-2.9 1.1zM16.4 11.4L13 12.7l2.9 1.1z"/>' +
      '<path class="ico-ink" d="M9.6 16.4L12 18.2l2.4-1.8"/>'
    )
  },
  robot: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-stroke-accent" d="M12 2.4v3"/>' +
      '<circle class="ico-gem" cx="12" cy="2.6" r="1.4"/>' +
      '<rect class="ico-fill ico-ink" x="4" y="6" width="16" height="13.2" rx="3.2"/>' +
      '<rect class="ico-sub ico-ink" x="6.6" y="9.4" width="10.8" height="4.4" rx="1.6"/>' +
      '<circle class="ico-hi" cx="9.6" cy="11.6" r="1.2"/>' +
      '<circle class="ico-hi" cx="14.4" cy="11.6" r="1.2"/>' +
      '<path class="ico-ink" d="M8.8 16.4h6.4"/>'
    )
  },
  demon: {
    tone: 'purple',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M6.4 7.8L4.4 3.4l4.4 2.4M17.6 7.8l2-4.4-4.4 2.4"/>' +
      '<circle class="ico-fill ico-ink" cx="12" cy="13" r="7.2"/>' +
      '<path class="ico-hi" d="M8.2 11.2l3 1.3-2.6.9zM15.8 11.2l-3 1.3 2.6.9z"/>' +
      '<path class="ico-ink" d="M8.8 15.8c1.9 1.4 4.5 1.4 6.4 0"/>'
    )
  },
  phantom: {
    tone: 'purple',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M5.2 19.8V10.4a6.8 6.8 0 0 1 13.6 0v9.4l-2.6-2-2.1 2-2.1-2-2.1 2-2.1-2z"/>' +
      '<path class="ico-sub" d="M12 3.8a6.6 6.6 0 0 1 6.6 6.6v9l-2.4-1.8-2.1 1.9-2.1-1.9z"/>' +
      '<circle class="ico-hi" cx="9.5" cy="10.8" r="1.4"/>' +
      '<circle class="ico-hi" cx="14.5" cy="10.8" r="1.4"/>'
    )
  },
  void: {
    tone: 'purple',
    svg: svg(
      '<circle class="ico-fill ico-ink" cx="12" cy="12" r="8.6"/>' +
      '<path class="ico-sub" d="M12 4.8a7.2 7.2 0 1 1-5.4 12 5.4 5.4 0 1 0 7.6-7.6A7.2 7.2 0 0 1 12 4.8z"/>' +
      '<path class="ico-hi" d="M12 7.4l1.1 3.5 3.5 1.1-3.5 1.1-1.1 3.5-1.1-3.5-3.5-1.1 3.5-1.1z"/>'
    )
  },
  stageEasy: {
    tone: 'emerald',
    svg: svg(
      '<polygon class="ico-fill ico-ink" points="12,3 20,9.2 16.8,19.8 7.2,19.8 4,9.2"/>' +
      '<polygon class="ico-sub" points="12,3 20,9.2 16.8,19.8 12,19.8"/>' +
      '<polygon class="ico-hi" points="12,5.6 7.5,9.5 12,11.6"/>'
    )
  },
  stageMid: {
    tone: 'gold',
    svg: svg(
      '<polygon class="ico-fill ico-ink" points="12,2.6 20.6,12 12,21.4 3.4,12"/>' +
      '<polygon class="ico-sub" points="12,2.6 20.6,12 12,21.4"/>' +
      '<polygon class="ico-hi" points="12,5.6 7.2,11.4 12,11.4"/>'
    )
  },
  stageHard: {
    tone: 'crimson',
    svg: svg(
      '<polygon class="ico-fill ico-ink" points="12,2.2 19.6,6.8 20.8,15.6 12,21.6 3.2,15.6 4.4,6.8"/>' +
      '<polygon class="ico-sub" points="12,2.2 19.6,6.8 20.8,15.6 12,21.6"/>' +
      '<path class="ico-hi" d="M12 6.8l2.5 5.2-2.5 5.2L9.5 12z"/>'
    )
  },

  /* ---- Learning, Wordbanks, Setup & Teacher ---- */
  books: {
    tone: 'cyan',
    svg: svg(
      '<rect class="ico-sub ico-ink" x="3.2" y="4.2" width="5.2" height="15.8" rx="1.2"/>' +
      '<rect class="ico-fill ico-ink" x="8.8" y="3.2" width="5.4" height="16.8" rx="1.2"/>' +
      '<path class="ico-fill ico-ink" d="M14.8 4.8l4.9-.8 1.9 15.2-4.9.8z"/>' +
      '<path class="ico-hi" d="M4.6 7.2h2.4v1.6H4.6zM10.2 6.4h2.6v1.6h-2.6zM16.2 7.5l2.5-.4.2 1.6-2.5.4z"/>'
    )
  },
  book: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M5.2 3.2h12.2a1.8 1.8 0 0 1 1.8 1.8v14.8a1 1 0 0 1-1 1H6.6a2.4 2.4 0 0 1-2.4-2.4V4.8a1.6 1.6 0 0 1 1-1.6z"/>' +
      '<path class="ico-sub ico-ink" d="M5.2 16.6h14v4.2H6.6a2.2 2.2 0 0 1-2.2-2.1c0-1.2.4-2.1.8-2.1z"/>' +
      '<path class="ico-hi" d="M8.2 6.8h7.4v1.8H8.2zM8.2 10.2h5v1.6h-5z"/>'
    )
  },
  openBook: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 6.4c-2.2-1.8-5.4-2.4-8.6-1.8v13.2c3.2-.6 6.4 0 8.6 1.8z"/>' +
      '<path class="ico-sub ico-ink" d="M12 6.4c2.2-1.8 5.4-2.4 8.6-1.8v13.2c-3.2-.6-6.4 0-8.6 1.8z"/>' +
      '<path class="ico-hi" d="M5.5 8.5h4.2v1.3H5.5zM5.5 11.4h4.2v1.3H5.5zM14.3 8.5h4.2v1.3h-4.2zM14.3 11.4h4.2v1.3h-4.2z"/>'
    )
  },
  headphones: {
    tone: 'cyan',
    svg: svg(
      '<path class="ico-stroke-accent" d="M4.2 14v-2a7.8 7.8 0 0 1 15.6 0v2"/>' +
      '<rect class="ico-fill ico-ink" x="2.8" y="12.6" width="4.4" height="7.4" rx="2"/>' +
      '<rect class="ico-sub ico-ink" x="16.8" y="12.6" width="4.4" height="7.4" rx="2"/>' +
      '<path class="ico-hi" d="M4.3 14.3h1.3v3.8H4.3zM18.3 14.3h1.3v3.8h-1.3z"/>'
    )
  },
  sliders: {
    tone: 'purple',
    svg: svg(
      '<path class="ico-stroke-accent" d="M4 6.4h16M4 12h16M4 17.6h16"/>' +
      '<circle class="ico-fill ico-ink" cx="8.4" cy="6.4" r="2.5"/>' +
      '<circle class="ico-sub ico-ink" cx="15.8" cy="12" r="2.5"/>' +
      '<circle class="ico-fill ico-ink" cx="10.2" cy="17.6" r="2.5"/>' +
      '<circle class="ico-hi" cx="7.8" cy="5.8" r=".7"/>' +
      '<circle class="ico-hi" cx="15.2" cy="11.4" r=".7"/>'
    )
  },
  hero: {
    tone: 'fire',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M3.2 8.2L7.4 6l4.6 3 4.6-3 4.2 2.2-2.6 8.4L12 20.6l-6.2-4z"/>' +
      '<path class="ico-fill ico-ink" d="M12 3.2l2.2 4.6 5 .6-3.7 3.4.9 5-4.4-2.4-4.4 2.4.9-5-3.7-3.4 5-.6z"/>' +
      '<circle class="ico-hi" cx="12" cy="10.2" r="1.5"/>'
    )
  },
  dice: {
    tone: 'purple',
    svg: svg(
      '<rect class="ico-fill ico-ink" x="3.4" y="3.4" width="17.2" height="17.2" rx="3.4"/>' +
      '<path class="ico-sub" d="M13 4.4h6.4v15.2H13z"/>' +
      '<circle class="ico-hi" cx="8.2" cy="8.2" r="1.45"/>' +
      '<circle class="ico-hi" cx="15.8" cy="8.2" r="1.45"/>' +
      '<circle class="ico-hi" cx="12" cy="12" r="1.45"/>' +
      '<circle class="ico-hi" cx="8.2" cy="15.8" r="1.45"/>' +
      '<circle class="ico-hi" cx="15.8" cy="15.8" r="1.45"/>'
    )
  },
  lock: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-stroke-accent" d="M7.6 10.6V7.4a4.4 4.4 0 0 1 8.8 0v3.2"/>' +
      '<rect class="ico-fill ico-ink" x="4.8" y="10.4" width="14.4" height="10.6" rx="2.4"/>' +
      '<path class="ico-sub" d="M12 11.4h6.2v8.6H12z"/>' +
      '<circle class="ico-hi" cx="12" cy="14.8" r="1.5"/>' +
      '<path class="ico-hi" d="M11.3 15.6h1.4v2.6h-1.4z"/>'
    )
  },
  save: {
    tone: 'emerald',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M4 3.4h13l3.6 3.6v13.6H4z"/>' +
      '<rect class="ico-hi" x="7.4" y="4.2" width="8" height="5.2" rx=".8"/>' +
      '<rect class="ico-sub ico-ink" x="7" y="12.8" width="10" height="7" rx="1"/>' +
      '<rect class="ico-sub" x="12.4" y="5" width="1.8" height="3.4"/>'
    )
  },
  exportBox: {
    tone: 'gold',
    svg: svg(
      '<polygon class="ico-fill ico-ink" points="12,2.8 20.4,7 20.4,16.8 12,21 3.6,16.8 3.6,7"/>' +
      '<polygon class="ico-sub" points="12,11.6 20.4,7 20.4,16.8 12,21"/>' +
      '<path class="ico-ink" d="M3.6 7L12 11.6 20.4 7M12 11.6V21"/>' +
      '<path class="ico-hi" d="M8.4 5.4l7.2 3.6-2 1L6.4 6.4z"/>'
    )
  },
  importFolder: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M3 6.2a1.6 1.6 0 0 1 1.6-1.6H9l2 2.4h8.4A1.6 1.6 0 0 1 21 8.6v9.8H3z"/>' +
      '<path class="ico-fill ico-ink" d="M2.6 10.2h18.8l-1.8 9.2H4.4z"/>' +
      '<path class="ico-hi" d="M6.2 12.2h6.5v1.6H6.2z"/>'
    )
  },
  chart: {
    tone: 'emerald',
    svg: svg(
      '<rect class="ico-sub ico-ink" x="3.6" y="12.6" width="4.4" height="7.6" rx="1"/>' +
      '<rect class="ico-fill ico-ink" x="9.8" y="8.4" width="4.4" height="11.8" rx="1"/>' +
      '<rect class="ico-fill ico-ink" x="16" y="4" width="4.4" height="16.2" rx="1"/>' +
      '<path class="ico-hi" d="M17.2 5.6h1.6v4h-1.6zM11 9.8h1.6v3.4H11z"/>'
    )
  },
  trash: {
    tone: 'crimson',
    svg: svg(
      '<path class="ico-sub ico-ink" d="M8.8 5.2V3.6a1 1 0 0 1 1-1h4.4a1 1 0 0 1 1 1v1.6"/>' +
      '<rect class="ico-sub ico-ink" x="4" y="5.2" width="16" height="2.8" rx="1"/>' +
      '<path class="ico-fill ico-ink" d="M6 8h12l-1 12.6a1.4 1.4 0 0 1-1.4 1.2H8.4A1.4 1.4 0 0 1 7 20.6z"/>' +
      '<path class="ico-hi-stroke" d="M9.6 11v7.2M12 11v7.2M14.4 11v7.2" stroke="var(--ico-hi)" stroke-width="1.4" stroke-linecap="round"/>'
    )
  },
  notes: {
    tone: 'gold',
    svg: svg(
      '<rect class="ico-fill ico-ink" x="4" y="3.4" width="13.4" height="17.2" rx="2"/>' +
      '<path class="ico-hi" d="M6.8 7.8h6.4v1.5H6.8zM6.8 11.4h5.2v1.5H6.8zM6.8 15h4v1.5h-4z"/>' +
      '<path class="ico-sub ico-ink" d="M19.8 6.4l1.8 1.8-6.8 6.8-2.6.8.8-2.6z"/>'
    )
  },
  clipboard: {
    tone: 'cyan',
    svg: svg(
      '<rect class="ico-fill ico-ink" x="4.6" y="4.8" width="14.8" height="16.4" rx="2.2"/>' +
      '<rect class="ico-sub ico-ink" x="8.6" y="2.6" width="6.8" height="3.8" rx="1.2"/>' +
      '<path class="ico-hi" d="M7.6 10h8.8v1.6H7.6zM7.6 13.6h8.8v1.6H7.6zM7.6 17.2h5.6v1.6H7.6z"/>'
    )
  },
  touch: {
    tone: 'cyan',
    svg: svg(
      '<circle class="ico-stroke-thin" cx="10.4" cy="8.2" r="5.2"/>' +
      '<path class="ico-fill ico-ink" d="M9.2 7.2a1.5 1.5 0 0 1 3 0v4.4l4.8 1.6a2.2 2.2 0 0 1 1.4 2.6l-.8 4.4H8.6l-3.4-5.2a1.6 1.6 0 0 1 2.4-2.1l1.6 1.3z"/>' +
      '<circle class="ico-hi" cx="10.7" cy="7.2" r=".9"/>'
    )
  },
  scale: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-stroke-accent" d="M12 3.6v16.6M5.2 7.4h13.6M8.2 20.2h7.6"/>' +
      '<path class="ico-fill ico-ink" d="M5.2 7.4L2.8 13.4h4.8zM18.8 7.4l-2.4 6h4.8z"/>' +
      '<path class="ico-sub ico-ink" d="M2.4 13.4a2.8 2.8 0 0 0 5.6 0zM16 13.4a2.8 2.8 0 0 0 5.6 0z"/>' +
      '<circle class="ico-hi" cx="12" cy="4.2" r="1.4"/>'
    )
  },
  checkBox: {
    tone: 'emerald',
    svg: svg(
      '<rect class="ico-fill ico-ink" x="3.4" y="3.4" width="17.2" height="17.2" rx="3.8"/>' +
      '<path d="M7.6 12.2l3 3.2 6-6.6" stroke="var(--ico-hi)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
    )
  },
  emptyBox: {
    tone: 'steel',
    svg: svg(
      '<rect class="ico-sub ico-ink" x="3.8" y="3.8" width="16.4" height="16.4" rx="3.6"/>' +
      '<rect x="6.8" y="6.8" width="10.4" height="10.4" rx="1.6" fill="var(--ico-hi)" opacity="0.22"/>'
    )
  },
  male: {
    tone: 'frost',
    svg: svg(
      '<circle class="ico-fill ico-ink" cx="9.6" cy="14.4" r="5.4"/>' +
      '<circle class="ico-sub" cx="9.6" cy="14.4" r="2.5"/>' +
      '<path class="ico-stroke-accent" d="M13.6 10.4l6.2-6.2M14.6 4.2h5.2v5.2"/>'
    )
  },
  female: {
    tone: 'crimson',
    svg: svg(
      '<circle class="ico-fill ico-ink" cx="12" cy="9.2" r="5.4"/>' +
      '<circle class="ico-sub" cx="12" cy="9.2" r="2.5"/>' +
      '<path class="ico-stroke-accent" d="M12 14.8v6.4M8.8 18.2h6.4"/>'
    )
  },
  splitUsers: {
    tone: 'cyan',
    svg: svg(
      '<circle class="ico-fill ico-ink" cx="7.4" cy="8.2" r="3"/>' +
      '<path class="ico-fill ico-ink" d="M3 18.6c0-2.6 2-4.6 4.4-4.6s4.4 2 4.4 4.6z"/>' +
      '<circle class="ico-sub ico-ink" cx="16.6" cy="8.2" r="3"/>' +
      '<path class="ico-sub ico-ink" d="M12.2 18.6c0-2.6 2-4.6 4.4-4.6s4.4 2 4.4 4.6z"/>' +
      '<path class="ico-hi-stroke" d="M12 4.2v15.6" stroke="var(--ico-hi)" stroke-width="1.5" stroke-dasharray="2.4 2"/>'
    )
  },
  party: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M4.2 19.8l4.4-11.2 6.8 6.8z"/>' +
      '<path class="ico-sub" d="M7.2 12.2l4.6 4.6-4.2 1.6z"/>' +
      '<path class="ico-stroke-accent" d="M13.4 5.4l1.6-2.4M17.2 7.4l3.2-1.2M16.4 11.4l3.6.8"/>' +
      '<circle class="ico-gem" cx="14.2" cy="9.2" r="1.4"/>' +
      '<circle class="ico-hi" cx="18.6" cy="4.4" r="1.2"/>'
    )
  },
  dizzy: {
    tone: 'purple',
    svg: svg(
      '<path class="ico-stroke-accent" d="M4.2 16.4c2.8 3.2 11.6 2.8 15.2-4.4"/>' +
      '<path class="ico-fill ico-ink" d="M13.8 3.2l1.8 3.8 4.2.6-3.1 2.8.8 4.2-3.7-2-3.7 2 .8-4.2-3.1-2.8 4.2-.6z"/>' +
      '<circle class="ico-hi" cx="13.8" cy="8.4" r="1.2"/>'
    )
  },
  cyberCity: {
    tone: 'purple',
    svg: svg(
      '<rect class="ico-sub ico-ink" x="3" y="10.4" width="5.2" height="10.2"/>' +
      '<rect class="ico-fill ico-ink" x="8.8" y="4.2" width="6.4" height="16.4"/>' +
      '<rect class="ico-sub ico-ink" x="15.8" y="8" width="5.2" height="12.6"/>' +
      '<path class="ico-hi" d="M10.6 7h2.8v1.6h-2.8zM10.6 10.6h2.8v1.6h-2.8zM10.6 14.2h2.8v1.6h-2.8zM17.4 11h2v1.6h-2zM4.6 13.4h2v1.6h-2z"/>'
    )
  },
  rain: {
    tone: 'frost',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M6.8 14.4h11a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-10-1.4A4 4 0 0 0 6.8 14.4z"/>' +
      '<path class="ico-stroke-accent" d="M7.8 16.8l-1.4 3.4M12.4 16.8L11 20.2M17 16.8l-1.4 3.4"/>' +
      '<path class="ico-hi" d="M8.8 8.4a3 3 0 0 1 4-1.8 2.4 2.4 0 0 0-2.8 2.2z"/>'
    )
  },
  leaf: {
    tone: 'emerald',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M19.8 4.2C11.4 4.2 5.2 8.2 4.8 17.6c6.8 1.6 14.4-2.8 15-13.4z"/>' +
      '<path class="ico-sub" d="M5.6 17.4c5.8 1 12-2.6 13.4-11.8l-7.2 7.2z"/>' +
      '<path class="ico-hi-stroke" d="M4.2 19.6l9.6-9.6" stroke="var(--ico-hi)" stroke-width="1.6" stroke-linecap="round"/>'
    )
  },
  warn: {
    tone: 'gold',
    svg: svg(
      '<path class="ico-fill ico-ink" d="M12 3L21.4 19.6H2.6z"/>' +
      '<path class="ico-sub" d="M12 5.2l7.8 13.6H12z"/>' +
      '<path d="M12 9.4v4.8" stroke="var(--ico-ink)" stroke-width="2.3" stroke-linecap="round"/>' +
      '<circle cx="12" cy="17" r="1.25" fill="var(--ico-ink)"/>'
    )
  },
  checkOk: {
    tone: 'emerald',
    svg: svg(
      '<circle class="ico-fill ico-ink" cx="12" cy="12" r="8.6"/>' +
      '<path d="M7.8 12.2l2.8 3 5.8-6.2" stroke="var(--ico-hi)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
    )
  },
  ban: {
    tone: 'crimson',
    svg: svg(
      '<circle class="ico-fill ico-ink" cx="12" cy="12" r="8.6"/>' +
      '<circle class="ico-hi" cx="12" cy="12" r="5.4"/>' +
      '<path class="ico-slash" d="M7.2 7.2l9.6 9.6"/>'
    )
  },
  copyDoc: {
    tone: 'cyan',
    svg: svg(
      '<rect class="ico-sub ico-ink" x="4" y="6.6" width="11.6" height="14.2" rx="1.8"/>' +
      '<rect class="ico-fill ico-ink" x="8.4" y="3.2" width="11.6" height="14.2" rx="1.8"/>' +
      '<path class="ico-hi" d="M11 7.2h6.4v1.6H11zM11 10.6h5v1.6h-5z"/>'
    )
  }
};

export const EMOJI_TO_ICON = {
  '☀️': 'sun',
  '☀': 'sun',
  '🌙': 'moon',
  '⚡': 'bolt',
  '🎵': 'music',
  '🔕': 'musicOff',
  '🔊': 'sound',
  '🔇': 'soundOff',
  '🎨': 'palette',
  '⛶': 'fullscreen',
  '⚙️': 'gear',
  '⚙': 'gear',
  '⏸️': 'pause',
  '⏸': 'pause',
  '🔄': 'refresh',
  '🏠': 'home',
  '🔍': 'search',
  '⚔️': 'swords',
  '⚔': 'swords',
  '🔥': 'fire',
  '❄️': 'frost',
  '❄': 'frost',
  '🛡️': 'shield',
  '🛡': 'shield',
  '💚': 'heal',
  '❤️': 'heart',
  '❤': 'heart',
  '💥': 'burst',
  '✨': 'sparkles',
  '🌟': 'sparkStar',
  '⭐': 'star',
  '🏆': 'trophy',
  '👑': 'crown',
  '🏅': 'medal',
  '🎯': 'target',
  '🗺️': 'map',
  '🗺': 'map',
  '♾️': 'infinity',
  '♾': 'infinity',
  '🏁': 'flag',
  '💡': 'bulb',
  '💪': 'flex',
  '🪞': 'mirror',
  '👹': 'boss',
  '🐉': 'dragon',
  '🤖': 'robot',
  '😈': 'demon',
  '👻': 'phantom',
  '🌌': 'void',
  '🟢': 'stageEasy',
  '🟡': 'stageMid',
  '🔴': 'stageHard',
  '📚': 'books',
  '📘': 'book',
  '📖': 'openBook',
  '🎧': 'headphones',
  '🎛️': 'sliders',
  '🎛': 'sliders',
  '🦸': 'hero',
  '🎲': 'dice',
  '🔒': 'lock',
  '💾': 'save',
  '📦': 'exportBox',
  '📂': 'importFolder',
  '📊': 'chart',
  '🗑️': 'trash',
  '🗑': 'trash',
  '📝': 'notes',
  '📋': 'clipboard',
  '🖐️': 'touch',
  '🖐': 'touch',
  '⚖️': 'scale',
  '⚖': 'scale',
  '☑️': 'checkBox',
  '☑': 'checkBox',
  '☐': 'emptyBox',
  '♂': 'male',
  '♀': 'female',
  '👨‍👩‍👧‍👦': 'splitUsers',
  '🎉': 'party',
  '💫': 'dizzy',
  '🌆': 'cyberCity',
  '🌧️': 'rain',
  '🌧': 'rain',
  '🌿': 'leaf',
  '⚠️': 'warn',
  '⚠': 'warn',
  '✅': 'checkOk',
  '🚫': 'ban',
  '📄': 'copyDoc'
};

// Sort longest emoji keys first so multi-codepoint sequences (👨‍👩‍👧‍👦, ⚔️, ☀️) match before base codepoints
const EMOJI_KEYS_SORTED = Object.keys(EMOJI_TO_ICON).sort((a, b) => b.length - a.length);
const EMOJI_REGEX = new RegExp(
  EMOJI_KEYS_SORTED.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
  'g'
);

function escapeHtmlBasic(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

/**
 * Render a named dual-style custom SVG UI icon.
 * @param {string} name - key in UI_ICONS (or an emoji in EMOJI_TO_ICON)
 * @param {{ size?: 'sm'|'md'|'lg'|'xl', className?: string }} [opts]
 */
export function renderUiIcon(name, opts = {}) {
  const key = UI_ICONS[name] ? name : EMOJI_TO_ICON[name];
  const spec = key ? UI_ICONS[key] : null;
  if (!spec) return escapeHtmlBasic(name);
  const sizeCls = opts.size ? ` ui-ico-${opts.size}` : '';
  const extraCls = opts.className ? ` ${opts.className}` : '';
  return `<span class="ui-ico ui-ico-${key} ico-tone-${spec.tone}${sizeCls}${extraCls}" data-ico="${key}" aria-hidden="true">${spec.svg}</span>`;
}

/**
 * Convert a plain text UI label containing UI emoji tokens into escaped HTML
 * where recognized UI emojis become crisp dual-style custom SVG icons.
 */
export function iconizeHtml(text, opts = {}) {
  const raw = String(text ?? '');
  if (!raw) return '';
  let out = '';
  let lastIdx = 0;
  EMOJI_REGEX.lastIndex = 0;
  let m;
  while ((m = EMOJI_REGEX.exec(raw)) !== null) {
    if (m.index > lastIdx) {
      out += escapeHtmlBasic(raw.slice(lastIdx, m.index));
    }
    out += renderUiIcon(EMOJI_TO_ICON[m[0]], opts);
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < raw.length) {
    out += escapeHtmlBasic(raw.slice(lastIdx));
  }
  return out;
}

/**
 * Set a DOM element's visual label with custom dual-style SVG icons.
 * Memoizes raw input string to prevent redundant DOM writes.
 */
export function setUiText(el, text, opts = {}) {
  if (!el) return;
  const raw = String(text ?? '');
  const key = opts.size ? `${opts.size}|${raw}` : raw;
  if (el._uiIconKey === key && el._uiIconHtml === el.innerHTML && el._uiIconTxt === el.textContent) return;
  el._uiIconKey = key;
  EMOJI_REGEX.lastIndex = 0;
  if (EMOJI_REGEX.test(raw)) {
    el.innerHTML = iconizeHtml(raw, opts);
  } else {
    el.textContent = raw;
  }
  el._uiIconHtml = el.innerHTML;
  el._uiIconTxt = el.textContent;
}

const SKIP_HYDRATE_TAGS = new Set([
  'SCRIPT', 'STYLE', 'SVG', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'NOSCRIPT', 'TITLE'
]);

/**
 * One-time startup hydration of static index.html UI emojis into custom SVG icons.
 * Preserves picture-wordbank icons (.opt-emoji, .prompt-cloze-icon, .memory-card-icon)
 * and user-editable roster/wordbank inputs.
 */
export function hydrateUiIcons(root = typeof document !== 'undefined' ? document.body : null) {
  if (!root || typeof document === 'undefined' || !document.createTreeWalker) return 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const targets = [];
  let node;
  while ((node = walker.nextNode())) {
    const val = node.nodeValue;
    if (!val) continue;
    EMOJI_REGEX.lastIndex = 0;
    if (!EMOJI_REGEX.test(val)) continue;
    const parent = node.parentElement;
    if (!parent || SKIP_HYDRATE_TAGS.has(parent.tagName)) continue;
    if (parent.closest('.ui-ico, .opt-emoji, .prompt-cloze-icon, .memory-card-icon, #student-chips-p1, #student-chips-p2')) {
      continue;
    }
    targets.push(node);
  }
  let replaced = 0;
  for (const textNode of targets) {
    const html = iconizeHtml(textNode.nodeValue);
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    textNode.replaceWith(tpl.content);
    replaced++;
  }
  return replaced;
}
