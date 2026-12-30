// Unit tests guarding CSS layout/facing invariants so 2P never double-flips to face the same direction as 1P.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getOptionLengthTier } from '../../js/battle-questions.js';
import { DEFAULT_WORDBANKS } from '../../js/wordbanks.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CSS_DIR = path.join(ROOT, 'css');

function readCss(name) {
  return fs.readFileSync(path.join(CSS_DIR, name), 'utf8');
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

test('2P facing: battle-arena.css flips .fighter-wrap.p2 svg and base.css flips setup P2 grids/previews', () => {
  const arena = stripComments(readCss('battle-arena.css'));
  const base = stripComments(readCss('base.css'));

  assert.match(
    arena,
    /\.fighter-wrap\.p2\s+svg\s*\{[^}]*transform\s*:\s*[^;]*scaleX\(\s*-1\s*\)/,
    'battle-arena.css must flip .fighter-wrap.p2 svg with scaleX(-1)'
  );
  assert.match(
    base,
    /#hero-grid-p2\s+\.hero-opt-art\s+svg\s*\{[^}]*transform\s*:\s*[^;]*scaleX\(\s*-1\s*\)/,
    'base.css must flip #hero-grid-p2 .hero-opt-art svg with scaleX(-1)'
  );
  assert.match(
    base,
    /\.hero-live-stage\.side-p2\s+\.hero-live-art\s+svg\s*\{[^}]*transform\s*:\s*[^;]*scaleX\(\s*-1\s*\)/,
    'base.css must flip .hero-live-stage.side-p2 .hero-live-art svg with scaleX(-1)'
  );
});

test('2P facing: no CSS rule or keyframe double-flips .fighter-wrap.p2 .fighter-svg-box with negative scaleX', () => {
  const cssFiles = fs.readdirSync(CSS_DIR).filter(f => f.endsWith('.css'));

  for (const file of cssFiles) {
    const raw = stripComments(readCss(file));

    // Collect keyframe names that contain a negative scaleX (e.g. scaleX(-1))
    const flippedKeyframes = new Set();
    const kfRe = /@keyframes\s+([A-Za-z0-9_-]+)\s*\{([\s\S]*?\n\})/g;
    for (const m of raw.matchAll(kfRe)) {
      if (/scaleX\(\s*-/.test(m[2])) flippedKeyframes.add(m[1]);
    }

    // Check every rule block targeting .fighter-wrap.p2 ... .fighter-svg-box
    const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;
    for (const m of raw.matchAll(ruleRe)) {
      const selector = m[1].trim();
      const body = m[2];
      if (!/\.fighter-wrap\.p2\b/.test(selector) || !/\.fighter-svg-box\b/.test(selector)) continue;

      assert.equal(
        /scaleX\(\s*-/.test(body),
        false,
        `${file}: rule "${selector}" applies negative scaleX to .fighter-svg-box, which cancels .fighter-wrap.p2 svg { transform: scaleX(-1) }`
      );

      for (const kf of flippedKeyframes) {
        const animRe = new RegExp(`animation(?:-name)?\\s*:[^;]*\\b${kf}\\b`);
        assert.equal(
          animRe.test(body),
          false,
          `${file}: rule "${selector}" uses keyframe "${kf}" containing negative scaleX on .fighter-svg-box (double-flip bug)`
        );
      }
    }

    // Also guard Setup P2 hero cards & live stage against negative scaleX double-flip or svg transform override
    for (const m of raw.matchAll(ruleRe)) {
      const selector = m[1].trim();
      const body = m[2];
      const isSetupP2Wrapper =
        (/#hero-grid-p2\b/.test(selector) && /\.hero-opt-art\b/.test(selector) && !/\bsvg\b/.test(selector)) ||
        (/\.hero-live-stage\.side-p2\b/.test(selector) && /\.hero-live-art\b/.test(selector) && !/\bsvg\b/.test(selector));
      if (isSetupP2Wrapper) {
        assert.equal(
          /scaleX\(\s*-/.test(body),
          false,
          `${file}: rule "${selector}" applies negative scaleX to Setup P2 wrapper, double-flipping P2`
        );
        for (const kf of flippedKeyframes) {
          const animRe = new RegExp(`animation(?:-name)?\\s*:[^;]*\\b${kf}\\b`);
          assert.equal(
            animRe.test(body),
            false,
            `${file}: rule "${selector}" uses keyframe "${kf}" containing negative scaleX on Setup P2 wrapper`
          );
        }
      }
      if (/\.(?:hero-opt-art|hero-live-art)\s+(?:svg|\.hero-manga-svg)\b/.test(selector) && !/(?:#hero-grid-p2|\.side-p2)\b/.test(selector)) {
        assert.equal(
          /\btransform\s*:/i.test(body),
          false,
          `${file}: rule "${selector}" overrides transform on Setup hero svg without scoping to P1/P2 (risks canceling P2 scaleX(-1))`
        );
      }
    }
  }
});

test('2P facing: Cut-In banner flips 2P portrait with scaleX(-1) across base, Style 1, and Style 2', () => {
  for (const file of ['battle-animations.css', 'theme-shonen.css', 'theme-cyber.css']) {
    const css = stripComments(readCss(file));
    assert.match(
      css,
      /\.cutin-banner\.p2[^{]*\.cutin-portrait\s+svg\.cutin-action-svg[^{]*\{[^}]*transform\s*:[^;]*scaleX\(\s*-1\s*\)/,
      `${file} must flip 2P Cut-In portrait with scaleX(-1)`
    );
  }
});

test('iPad multi-touch: quiz deck controls enforce touch-action: none, overscroll-behavior: none, and child pointer-events: none', () => {
  const base = stripComments(readCss('base.css'));
  const arena = stripComments(readCss('battle-arena.css'));
  const ui = stripComments(readCss('battle-ui.css'));

  assert.match(base, /body\.battle-lock\s*\{[^}]*overscroll-behavior\s*:\s*none/, 'body.battle-lock must set overscroll-behavior: none');
  assert.match(arena, /#view-battle\s*\{[^}]*touch-action\s*:\s*none/, '#view-battle must set touch-action: none');
  assert.match(arena, /#view-battle\s*\{[^}]*overscroll-behavior\s*:\s*none/, '#view-battle must set overscroll-behavior: none');

  for (const sel of ['.quiz-deck', '.quiz-side', '.prompt-box', '.speak-btn', '.options-grid', '.opt-btn', '.super-dock', '.super-trigger']) {
    const re = new RegExp(`\\${sel}\\s*\\{[^}]*touch-action\\s*:\\s*none`);
    assert.match(ui, re, `battle-ui.css must set touch-action: none on ${sel}`);
  }

  assert.match(
    ui,
    /\.opt-btn\s*>\s*\*[^}]*pointer-events\s*:\s*none/,
    'battle-ui.css must set pointer-events: none on .opt-btn > * so touches always hit the button'
  );
  assert.match(
    ui,
    /\.super-trigger\s*>\s*\*[^}]*pointer-events\s*:\s*none/,
    'battle-ui.css must set pointer-events: none on .super-trigger > *'
  );
  assert.match(
    ui,
    /\.speak-btn\s*>\s*\*[^}]*pointer-events\s*:\s*none/,
    'battle-ui.css must set pointer-events: none on .speak-btn > *'
  );
});

test('iPad performance: no CSS filter on .arena-stage.hit-stop and GPU transform transitions on .hp-fill/.hp-trail', () => {
  const cssFiles = fs.readdirSync(CSS_DIR).filter(f => f.endsWith('.css'));
  for (const file of cssFiles) {
    const css = stripComments(readCss(file));
    assert.equal(
      /\.arena-stage\.hit-stop\s*\{[^}]*filter\s*:/i.test(css),
      false,
      `${file} must not apply CSS filter on .arena-stage.hit-stop (causes full-stage WebKit rasterization stalls)`
    );
  }

  const arena = stripComments(readCss('battle-arena.css'));
  assert.match(arena, /\.hp-trail\s*\{[^}]*transition\s*:\s*transform\b/, '.hp-trail must transition transform, not width');
  assert.match(arena, /\.hp-fill\s*\{[^}]*transition\s*:\s*transform\b/, '.hp-fill must transition transform, not width');
  assert.equal(/\.hp-(?:fill|trail)\s*\{[^}]*transition\s*:[^;]*\bwidth\b/.test(arena), false, 'HP bars must not transition layout width');
  assert.match(arena, /\.hud-side\.p1\s+\.hp-trail[^{]*\{[^}]*transform-origin\s*:\s*left\s+center/, 'P1 HP bar must shrink toward left center');
  assert.match(arena, /\.hud-side\.p2\s+\.hp-trail[^{]*\{[^}]*transform-origin\s*:\s*right\s+center/, 'P2 HP bar must shrink toward right center');
});

test('iPad touch UX: every .opt-btn:hover rule is scoped inside @media (hover: hover) and turn-active highlight exists', () => {
  const cssFiles = fs.readdirSync(CSS_DIR).filter(f => f.endsWith('.css'));
  for (const file of cssFiles) {
    const css = stripComments(readCss(file));
    const withoutHoverMedia = css.replace(
      /@media[^{]*hover\s*:\s*hover[^{]*\{(?:[^{}]*|\{[^{}]*\})*\}/g,
      ''
    );
    assert.equal(
      /\.opt-btn:hover\b/.test(withoutHoverMedia),
      false,
      `${file} has an unguarded .opt-btn:hover rule outside @media (hover: hover) (causes sticky hover on iPad)`
    );
  }

  const ui = stripComments(readCss('battle-ui.css'));
  assert.match(ui, /\.quiz-side\.p1\.turn-active\s*\{/, 'battle-ui.css must style .quiz-side.p1.turn-active');
  assert.match(ui, /\.quiz-side\.p2\.turn-active\s*\{/, 'battle-ui.css must style .quiz-side.p2.turn-active');
});

test('Endless performance invariants: no backdrop-filter on blessing overlay or stage plates, and no CSS animations on SVG .mutation-fx nodes', () => {
  const ui = stripComments(readCss('battle-ui.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const arena = stripComments(readCss('battle-arena.css'));

  const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;
  for (const [file, css] of [['battle-ui.css', ui], ['theme-cyber.css', cyber], ['theme-shonen.css', shonen]]) {
    for (const m of css.matchAll(ruleRe)) {
      const sel = m[1].trim();
      const body = m[2];
      if (/\.endless-blessing-overlay\b/.test(sel) || /\.cyber-stage-plate\b/.test(sel)) {
        assert.equal(
          /backdrop-filter\s*:/i.test(body),
          false,
          `${file}: rule "${sel}" must not use backdrop-filter (causes severe FPS drop on Canvas/SVG arena)`
        );
      }
    }
  }

  for (const m of arena.matchAll(ruleRe)) {
    const sel = m[1].trim();
    const body = m[2];
    if (/\.mutation-fx\b|\.mutation-fx-bg\b/.test(sel)) {
      assert.equal(
        /\banimation(?:-name)?\s*:/i.test(body),
        false,
        `battle-arena.css: rule "${sel}" must not animate SVG .mutation-fx child nodes (triggers 40–60 Layouts/s)`
      );
    }
  }
});

test('Endless HUD, contrast & responsive invariants: F10+ boss shield visibility, Style 1 empty combo & tier-4/5, Style 2 Daylight contrast, and <=440px hero stats stacking', () => {
  const ui = stripComments(readCss('battle-ui.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));

  assert.match(
    ui,
    /#view-battle\.solo-battle\s+\.hud-side\.p2\s+#shield-p2:not\(\.hidden\)\s*\{[^}]*visibility\s*:\s*visible/,
    'battle-ui.css must make #shield-p2:not(.hidden) visible in .solo-battle so F10+ Void Boss shield shows'
  );
  assert.match(
    shonen,
    /body\.style-shonen\s+\.combo-badge:empty\s*\{[^}]*display\s*:\s*none/,
    'theme-shonen.css must hide empty .combo-badge:empty so no stray dash renders'
  );
  assert.match(shonen, /body\.style-shonen\s+\.res-combo-badge\.tier-4\s*\{/, 'theme-shonen.css must define high-contrast .res-combo-badge.tier-4');
  assert.match(shonen, /body\.style-shonen\s+\.res-combo-badge\.tier-5\s*\{/, 'theme-shonen.css must define high-contrast .res-combo-badge.tier-5');
  assert.match(cyber, /body\.style-cyber\.daylight\s+\.res-nearmiss-banner\s*\{/, 'theme-cyber.css must style .res-nearmiss-banner in Daylight');
  assert.match(cyber, /body\.style-cyber\.daylight\s+\.hero-role-tag\s*\{/, 'theme-cyber.css must style .hero-role-tag in Daylight');

  for (const [file, css] of [['theme-shonen.css', shonen], ['theme-cyber.css', cyber]]) {
    assert.match(
      css,
      /@media\s*\(\s*max-width\s*:\s*440px\s*\)\s*\{[^}]*\.hero-stats-body\s*\{[^}]*grid-template-columns\s*:\s*1fr/,
      `${file} must stack .hero-stats-body to 1fr at <=440px`
    );
  }
});

test('Cloze layout-shift & mobile invariants: uniform .cloze-len-1/2 min-width, box-sizing, GPU-only reveal pop, and <=760px 2x2 grid + narrow font sizing', () => {
  const ui = stripComments(readCss('battle-ui.css'));
  const resp = stripComments(readCss('responsive.css'));

  assert.match(ui, /\.cloze-blank\s*\{[^}]*box-sizing\s*:\s*border-box/, 'battle-ui.css must set box-sizing: border-box on .cloze-blank');
  const len1Match = ui.match(/\.cloze-blank\.cloze-len-1\s*\{[^}]*min-width\s*:\s*([\d.]+)em/);
  const len2Match = ui.match(/\.cloze-blank\.cloze-len-2\s*\{[^}]*min-width\s*:\s*([\d.]+)em/);
  assert.ok(len1Match && Number(len1Match[1]) >= 1.35, 'battle-ui.css must reserve >= 1.35em on .cloze-blank.cloze-len-1');
  assert.ok(len2Match && Number(len2Match[1]) >= 2.35, 'battle-ui.css must reserve >= 2.35em on .cloze-blank.cloze-len-2 to prevent 2-letter reveal shift');

  assert.match(ui, /\.prompt-word\.prompt-cloze-long\s+\.prompt-cloze-en\s*\{/, 'battle-ui.css must downscale .prompt-cloze-long phrases');
  assert.match(ui, /\.memory-card-pair\s+\.cloze-blank\s*\{/, 'battle-ui.css must style highlighted .cloze-blank inside .memory-card-pair');
  const kfMatch = ui.match(/@keyframes\s+clozeRevealPop\s*\{([\s\S]*?\n\})/);
  assert.ok(kfMatch && /transform\s*:\s*scale\(/.test(kfMatch[1]), 'battle-ui.css must animate clozeRevealPop via GPU transform');
  assert.equal(/(?:width|height|margin|padding)\s*:/i.test(kfMatch[1]), false, 'clozeRevealPop must stay GPU-only without layout properties');

  assert.match(
    resp,
    /\.options-grid:not\(:has\(\.opt-emoji\)\):not\(:has\(\.opt-clock\)\):not\(:has\(\.opt-cloze\)\)\s*\{[^}]*grid-template-columns\s*:\s*1fr/,
    'responsive.css must preserve 2x2 grid for .opt-cloze on mobile'
  );
  assert.match(resp, /\.prompt-cloze-en\s*\{[^}]*font-size\s*:\s*clamp\(\s*1[4-8]px/, 'responsive.css must downscale .prompt-cloze-en on mobile narrow columns');
  assert.match(ui, /\.quiz-deck\.solo-mode\s+\.prompt-cloze-en\s*\{/, 'battle-ui.css must scale .quiz-deck.solo-mode .prompt-cloze-en');
  assert.match(resp, /\.quiz-deck\.solo-mode\s+\.prompt-cloze-en\s*\{/, 'responsive.css must scale .quiz-deck.solo-mode .prompt-cloze-en on mobile');
});

test('option typography invariants: no ellipsis/nowrap truncation, no :has() font-size clobber, cqi single source of truth, and minimum font floors', () => {
  const ui = stripComments(readCss('battle-ui.css'));
  const responsive = stripComments(readCss('responsive.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));
  const cssFiles = fs.readdirSync(CSS_DIR).filter(f => f.endsWith('.css'));

  const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;

  // 1. No CSS rule targeting .opt-btn or .opt-label may truncate quiz options with nowrap/ellipsis
  for (const file of cssFiles) {
    const css = stripComments(readCss(file));
    for (const m of css.matchAll(ruleRe)) {
      const sel = m[1].trim();
      const body = m[2];
      if (!/\.opt-btn\b|\.opt-label\b|\.opt-cloze-chunk\b/.test(sel)) continue;
      assert.equal(
        /text-overflow\s*:\s*ellipsis/i.test(body),
        false,
        `${file}: rule "${sel}" must not apply text-overflow: ellipsis on quiz options`
      );
      assert.equal(
        /white-space\s*:\s*nowrap/i.test(body),
        false,
        `${file}: rule "${sel}" must not apply white-space: nowrap on quiz options (clips long English phrases)`
      );
    }
  }

  // 2. responsive.css must not use high-specificity :has(...) .opt-btn to override font-size (clobbers solo-mode)
  for (const m of responsive.matchAll(ruleRe)) {
    const sel = m[1].trim();
    const body = m[2];
    if (/:has\([^)]*\)[^{]*\.opt-btn\b/.test(sel)) {
      assert.equal(
        /\bfont-size\s*:/i.test(body),
        false,
        `responsive.css: high-specificity rule "${sel}" must not set font-size (clobbers .quiz-deck.solo-mode .opt-btn)`
      );
    }
  }

  // 3. Single source of truth: battle-ui.css establishes inline-size container + length tiers + cloze cqi; themes never override opt font-size
  assert.match(ui, /\.opt-btn\s*\{[^}]*container-type\s*:\s*inline-size/, 'battle-ui.css .opt-btn must declare container-type: inline-size');
  assert.match(ui, /\.opt-label\s*\{[^}]*cqi/, 'battle-ui.css .opt-label must scale with container query inline units (cqi)');
  assert.match(ui, /\.opt-cloze-chunk\s*\{[^}]*cqi/, 'battle-ui.css .opt-cloze-chunk must scale with container query inline units (cqi)');
  assert.match(ui, /\.quiz-deck\.solo-mode\s+\.opt-btn\.opt-cloze\s*\{/, 'battle-ui.css must define .quiz-deck.solo-mode .opt-btn.opt-cloze');
  assert.match(ui, /\.opt-btn\.opt-len-med\s+\.opt-label\s*\{/, 'battle-ui.css must define .opt-btn.opt-len-med .opt-label');
  assert.match(ui, /\.opt-btn\.opt-len-long\s+\.opt-label\s*\{/, 'battle-ui.css must define .opt-btn.opt-len-long .opt-label');

  for (const m of ui.matchAll(ruleRe)) {
    const sel = m[1].trim();
    const body = m[2];
    if (/\.opt-btn\.opt-cloze\b/.test(sel) && !/\.opt-cloze-chunk\b/.test(sel)) {
      assert.equal(
        /\bfont-size\s*:/i.test(body),
        false,
        `battle-ui.css: rule "${sel}" must size cloze via --opt-cloze-* variables on .opt-cloze-chunk, not direct font-size`
      );
    }
  }

  for (const [file, css] of [['theme-shonen.css', shonen], ['theme-cyber.css', cyber]]) {
    for (const m of css.matchAll(ruleRe)) {
      const sel = m[1].trim();
      const body = m[2];
      if (/\.opt-btn\b|\.opt-label\b|\.opt-cloze-chunk\b/.test(sel)) {
        assert.equal(
          /\bfont-size\s*:/i.test(body),
          false,
          `${file}: theme rule "${sel}" must not override quiz option font-size`
        );
      }
    }
  }

  // 4. Mobile breakpoints must explicitly provide distinct solo-mode sizing, cover math/clock-text 1x4 min-height, and obey minimum pixel floors
  assert.match(
    responsive,
    /@media\s*\(\s*max-width\s*:\s*760px\s*\)\s*\{[\s\S]*?\.opt-btn\.opt-text,\s*\.opt-btn\.opt-math,\s*\.opt-btn\.opt-clock-text\s*\{[^}]*min-height\s*:/,
    'responsive.css @media (max-width: 760px) must include .opt-math and .opt-clock-text in compact 1x4 min-height'
  );
  assert.match(
    responsive,
    /@media\s*\(\s*max-width\s*:\s*520px\s*\)\s*\{[\s\S]*?\.opt-btn\.opt-text,\s*\.opt-btn\.opt-math,\s*\.opt-btn\.opt-clock-text\s*\{[^}]*min-height\s*:/,
    'responsive.css @media (max-width: 520px) must include .opt-math and .opt-clock-text in compact 1x4 min-height'
  );
  assert.match(
    responsive,
    /@media\s*\(\s*max-width\s*:\s*760px\s*\)\s*\{[\s\S]*?\.quiz-deck\.solo-mode\s+\.opt-btn\.opt-text\s*\{/,
    'responsive.css @media (max-width: 760px) must size .quiz-deck.solo-mode .opt-btn.opt-text distinctly'
  );
  assert.match(
    responsive,
    /@media\s*\(\s*max-width\s*:\s*520px\s*\)\s*\{[\s\S]*?\.quiz-deck\.solo-mode\s+\.opt-btn\.opt-text\s*\{/,
    'responsive.css @media (max-width: 520px) must size .quiz-deck.solo-mode .opt-btn.opt-text distinctly'
  );
  assert.match(
    responsive,
    /@media\s*\(\s*max-width\s*:\s*760px\s*\)\s*\{[\s\S]*?\.opt-btn\.opt-cloze\s*\{[\s\S]*?\.quiz-deck\.solo-mode\s+\.opt-btn\.opt-cloze\s*\{/,
    'responsive.css @media (max-width: 760px) must size .opt-btn.opt-cloze and solo-mode distinctly'
  );
  assert.match(
    responsive,
    /@media\s*\(\s*max-width\s*:\s*520px\s*\)\s*\{[\s\S]*?\.opt-btn\.opt-cloze\s*\{[\s\S]*?\.quiz-deck\.solo-mode\s+\.opt-btn\.opt-cloze\s*\{/,
    'responsive.css @media (max-width: 520px) must size .opt-btn.opt-cloze and solo-mode distinctly'
  );

  const checkVarFloors = (css, label, floors) => {
    for (const [varName, minPx] of Object.entries(floors)) {
      const matches = [...css.matchAll(new RegExp(`${varName}\\s*:\\s*([0-9.]+)px`, 'g'))];
      assert.ok(matches.length > 0, `${label} must define ${varName}`);
      for (const m of matches) {
        const val = parseFloat(m[1]);
        assert.ok(val >= minPx, `${label}: ${varName}=${val}px fell below minimum floor ${minPx}px`);
      }
    }
  };

  checkVarFloors(ui, 'battle-ui.css (desktop/tablet)', {
    '--opt-min-short': 24,
    '--opt-min-med': 20,
    '--opt-min-long': 16,
    '--opt-cloze-min': 28
  });
  checkVarFloors(responsive, 'responsive.css (mobile)', {
    '--opt-min-short': 19,
    '--opt-min-med': 16,
    '--opt-min-long': 14,
    '--opt-cloze-min': 20
  });
});

test('getOptionLengthTier(): visual em width boundaries and built-in wordbank coverage (>=70% short, >=90% short+med)', () => {
  for (const s of ['蘋果', 'apple', '消防隊員', 'teacher']) {
    assert.equal(getOptionLengthTier(s), 'short', `Expected "${s}" to classify as short`);
  }
  for (const s of ['畢業典禮歌', 'classroom', 'grandmother']) {
    assert.equal(getOptionLengthTier(s), 'med', `Expected "${s}" to classify as med`);
  }
  for (const s of ['輸入電子郵件地址', '伯母；姑姑；阿姨', 'sing the graduation song']) {
    assert.equal(getOptionLengthTier(s), 'long', `Expected "${s}" to classify as long`);
  }

  let total = 0;
  let shortCount = 0;
  let medCount = 0;
  for (const wb of DEFAULT_WORDBANKS) {
    if (!Array.isArray(wb.words)) continue;
    for (const w of wb.words) {
      for (const field of [w.en, w.zh]) {
        if (!field) continue;
        total++;
        const tier = getOptionLengthTier(field);
        if (tier === 'short') shortCount++;
        else if (tier === 'med') medCount++;
      }
    }
  }
  const shortRatio = shortCount / total;
  const shortMedRatio = (shortCount + medCount) / total;
  assert.ok(total > 1000, 'Expected built-in wordbanks to contain >1000 labels');
  assert.ok(shortRatio >= 0.70, `Expected >=70% short options across built-in wordbanks, got ${(shortRatio * 100).toFixed(1)}%`);
  assert.ok(shortMedRatio >= 0.90, `Expected >=90% short+med options across built-in wordbanks, got ${(shortMedRatio * 100).toFixed(1)}%`);
});

test('Desktop large-screen performance invariants: VFX canvas width cap, idle clearRect skip, and zero full-stage blurred inset box-shadow', async () => {
  const arena = stripComments(readCss('battle-arena.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const anims = stripComments(readCss('battle-animations.css'));
  const vfxSrc = fs.readFileSync(path.join(ROOT, 'js', 'vfx.js'), 'utf8');

  assert.match(vfxSrc, /export const MAX_VFX_CANVAS_W\s*=\s*\d+/, 'js/vfx.js must cap VFX canvas backing width');
  assert.match(vfxSrc, /let\s+canvasDirty\s*=\s*true/, 'js/vfx.js must track canvasDirty to skip idle clearRect calls');

  assert.equal(
    /\.arena-stage\.stage-ai-hard\s*\{[^}]*box-shadow\s*:\s*inset/i.test(arena),
    false,
    'battle-arena.css must not use full-stage blurred inset box-shadow on .stage-ai-hard'
  );
  assert.equal(
    /body\.style-shonen\s+\.arena-stage\.shonen-awakened::after\s*\{[^}]*box-shadow\s*:\s*inset/i.test(shonen),
    false,
    'theme-shonen.css must use radial-gradient instead of full-stage blurred inset box-shadow on .shonen-awakened::after'
  );
  const bossAuraMatch = arena.match(/\.fighter-wrap\.boss-aura\s+\.fighter-aura\s*\{([^}]+)\}/);
  assert.ok(bossAuraMatch, 'battle-arena.css must define .fighter-wrap.boss-aura .fighter-aura');
  assert.equal(
    /box-shadow\s*:\s*[^;\s]+/.test(bossAuraMatch[1].replace(/box-shadow\s*:\s*none\s*;?/gi, '')),
    false,
    'battle-arena.css must not animate blurred box-shadow on .boss-aura .fighter-aura'
  );
  assert.match(
    anims,
    /\.arena-stage\.super-active::after\s*\{[^}]*will-change\s*:\s*transform/,
    'battle-animations.css must promote .arena-stage.super-active::after to its own GPU layer'
  );

  // Behavioral check on resizeVfxCanvas capping 4K stage width proportionally
  const vfxMod = await import('../../js/vfx.js');
  const mockCanvas = { width: 0, height: 0 };
  const mockStage = { getBoundingClientRect: () => ({ width: 3840, height: 972 }) };
  const prevDoc = globalThis.document;
  globalThis.document = { getElementById: (id) => (id === 'vfx-canvas' ? mockCanvas : (id === 'arena-stage' ? mockStage : null)) };
  try {
    vfxMod.resizeVfxCanvas();
    assert.equal(mockCanvas.width, vfxMod.MAX_VFX_CANVAS_W, '4K stage width should cap at MAX_VFX_CANVAS_W');
    assert.equal(mockCanvas.height, Math.round(972 * (vfxMod.MAX_VFX_CANVAS_W / 3840)), '4K stage height should scale proportionally');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Endless Boss archetype CSS & VFX invariants: subtle overload glow, zero spoiler classes, zero-shadowBlur persistent mirror shield, and VFX helpers', async () => {
  const ui = stripComments(readCss('battle-ui.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const vfxSrc = fs.readFileSync(path.join(ROOT, 'js', 'vfx.js'), 'utf8');

  const overloadMatch = ui.match(/\.super-trigger\.overload-ready\s*\{([^}]+)\}/);
  assert.ok(overloadMatch, 'battle-ui.css must style .super-trigger.overload-ready');
  assert.match(overloadMatch[1], /border\s*:\s*3px\s+solid\s+#ffffff/i, '.overload-ready must use high-contrast white border');
  assert.match(overloadMatch[1], /superPulse\s+0\.55s/i, '.overload-ready must accelerate pulse for unmistakable visual cue');
  const shonenOverloadMatch = shonen.match(/body\.style-shonen\s+\.super-trigger\.p1\.overload-ready\s*\{([^}]+)\}/);
  assert.ok(shonenOverloadMatch, 'theme-shonen.css must define body.style-shonen .super-trigger.p1.overload-ready to beat .super-trigger.p1 specificity');
  assert.match(shonenOverloadMatch[1], /background\s*:\s*linear-gradient\([^;]*#fef08a/i, 'Style 1 .overload-ready must override dark-red p1 background with gold gradient');
  assert.match(shonenOverloadMatch[1], /superPulse\s+0\.55s/i, 'Style 1 .overload-ready must restore superPulse 0.55s animation');
  for (const removedCls of ['.super-trigger.boss-immune', '.super-trigger.boss-purify', '.super-trigger.mirror-warn']) {
    assert.equal(ui.includes(removedCls), false, `battle-ui.css should not retain spoiler class ${removedCls}`);
  }
  assert.match(vfxSrc, /hasPersistentMirror[\s\S]{0,1400}hasActiveVfx\s*=\s*hasPersistentMirror\s*\|\|\s*hasBossPhaseAura\s*\|\|\s*hasSpecialtyAura/, 'js/vfx.js must include hasPersistentMirror, hasBossPhaseAura, and hasSpecialtyAura in hasActiveVfx');
  const mirrorBlock = vfxSrc.slice(vfxSrc.indexOf('if (hasSpecialtyAura)'), vfxSrc.indexOf('// 1. Complex Shonen Manga VFX Effects'));
  assert.ok(mirrorBlock.length > 50, 'js/vfx.js must render persistent Specialty, Boss phase aura & Mirror Shield blocks');
  assert.ok(mirrorBlock.includes("activeSpec === 'heal_mirror'"), 'js/vfx.js must render spoiler-free visual cue for heal_mirror');
  assert.equal(/ctx\.shadowBlur\s*=/.test(mirrorBlock), false, 'Persistent Specialty, Boss phase aura & Mirror Shield renderers must stay zero-shadowBlur');
  const mistRule = ui.match(/\.options-grid\.mist-veiled[^{]*\{([^}]+)\}/);
  assert.ok(mistRule, 'battle-ui.css must style .options-grid.mist-veiled');
  assert.equal(/backdrop-filter\s*:/i.test(mistRule[1]), false, '.options-grid.mist-veiled must never use backdrop-filter');

  const vfxMod = await import('../../js/vfx.js');
  for (const fn of ['spawnPurifyVfx', 'spawnMirrorReflectVfx', 'spawnMirrorShatterVfx', 'spawnDarkAbsorbVfx', 'spawnPhaseShiftVfx', 'spawnSuperTierUpVfx']) {
    assert.equal(typeof vfxMod[fn], 'function', `js/vfx.js must export ${fn}`);
  }
  // Regression guard: helixBeam reads color/accent and starburst reads edge (never color1/color2)
  const prevDoc = globalThis.document;
  globalThis.document = { getElementById: () => null };
  try {
    vfxMod.vfxEffects.length = 0;
    vfxMod.spawnPurifyVfx(1, 2, false);
    vfxMod.spawnMirrorReflectVfx(2, 1);
    const helixBeams = vfxMod.vfxEffects.filter(e => e.type === 'helixBeam');
    const starbursts = vfxMod.vfxEffects.filter(e => e.type === 'starburst');
    assert.equal(helixBeams.length, 2, 'spawnPurifyVfx + spawnMirrorReflectVfx should emit 2 helixBeams');
    for (const hb of helixBeams) {
      assert.ok(typeof hb.color === 'string' && hb.color.startsWith('#'), 'helixBeam must define hex color');
      assert.ok(typeof hb.accent === 'string' && hb.accent.startsWith('#'), 'helixBeam must define hex accent');
    }
    assert.ok(starbursts.length >= 1 && typeof starbursts[0].edge === 'string' && starbursts[0].edge.startsWith('#'), 'Purify starburst must define hex edge');
    vfxMod.clearVfx();
  } finally {
    globalThis.document = prevDoc;
  }
});

test('F20 high-combo & transition performance invariants: canvas width <= 960, batched speedLines, zero screenFlash gradient, Super-only .super-active, zero countdown/mut drop-shadow & arena-scene filter', async () => {
  const anim = stripComments(readCss('battle-animations.css'));
  const arena = stripComments(readCss('battle-arena.css'));
  const vfxSrc = fs.readFileSync(path.join(ROOT, 'js', 'vfx.js'), 'utf8');
  const combatSrc = fs.readFileSync(path.join(ROOT, 'js', 'battle-combat.js'), 'utf8');
  const vfxMod = await import('../../js/vfx.js');

  assert.ok(vfxMod.MAX_VFX_CANVAS_W <= 960, `MAX_VFX_CANVAS_W (${vfxMod.MAX_VFX_CANVAS_W}) must stay <= 960 to avoid large-desktop/Retina Skia commit stalls`);
  assert.ok(vfxMod.MAX_VFX_PARTICLES <= 130, `MAX_VFX_PARTICLES (${vfxMod.MAX_VFX_PARTICLES}) must stay <= 130 for smooth high-combo F20 frames`);

  // .super-active CSS conic mask must only toggle on isSuper, never every normal combo >= 6 hit
  assert.match(combatSrc, /if\s*\(\s*stage\s*&&\s*isSuper\s*\)\s*\{\s*stage\.classList\.add\('super-active'\)/, 'battle-combat.js must restrict .super-active to isSuper only');
  assert.equal(/stage\s*&&\s*\(\s*isSuper\s*\|\|\s*c\s*>=/.test(combatSrc), false, 'battle-combat.js must not toggle .super-active on normal high-combo attacks');

  // speedLines must batch strokes by lineWidth instead of calling stroke() inside the 34-line loop
  const speedBlock = vfxSrc.slice(vfxSrc.indexOf("if (e.type === 'speedLines')"), vfxSrc.indexOf("} else if (e.type === 'starburst')"));
  assert.ok(speedBlock.length > 40, 'js/vfx.js must contain speedLines renderer');
  assert.match(speedBlock, /for\s*\(\s*const\s+isThick\s+of\s+\[true,\s*false\]\s*\)/, 'speedLines must batch strokes into 2 lineWidth passes');

  // screenFlash must not allocate createRadialGradient every frame
  const flashBlock = vfxSrc.slice(vfxSrc.indexOf("} else if (e.type === 'screenFlash')"), vfxSrc.indexOf("} else if (e.type === 'crescentSlash')"));
  assert.ok(flashBlock.length > 40, 'js/vfx.js must contain screenFlash renderer');
  assert.equal(/createRadialGradient/.test(flashBlock), false, 'screenFlash must not call createRadialGradient every frame');

  // Normal high-combo attack must not emit full-canvas screenFlash
  const prevDoc = globalThis.document;
  globalThis.document = { getElementById: () => null };
  try {
    vfxMod.clearVfx();
    vfxMod.spawnAttackVfx(1, '#ef4444', '#facc15', false, 'fire', 20);
    assert.equal(vfxMod.vfxEffects.some(e => e.type === 'screenFlash'), false, 'Normal high-combo spawnAttackVfx must not spawn full-canvas screenFlash');
    assert.ok(vfxMod.vfxParticles.length <= 28, `Normal combo=20 attack should cap particles <= 28, got ${vfxMod.vfxParticles.length}`);
    vfxMod.clearVfx();
  } finally {
    globalThis.document = prevDoc;
  }

  // .countdown-word must use text-shadow instead of 54px filter: drop-shadow
  for (const phase of ['phase-ready', 'phase-go']) {
    const m = anim.match(new RegExp(`\\.countdown-stage\\.${phase}\\s+\\.countdown-word\\s*\\{([^}]+)\\}`));
    assert.ok(m, `battle-animations.css must style .countdown-stage.${phase} .countdown-word`);
    assert.equal(/filter\s*:[^;]*drop-shadow/i.test(m[1]), false, `.countdown-stage.${phase} .countdown-word must not use expensive filter: drop-shadow`);
  }

  // .arena-scene must not transition CSS filter or apply full-scene filter on .endless-deep-*
  assert.equal(/\.arena-scene\s*\{[^}]*transition\s*:[^;]*filter/i.test(arena), false, 'battle-arena.css must not animate .arena-scene filter');
  assert.equal(/\.arena-stage\.endless-deep-[12]\s+\.arena-scene\s*\{[^}]*filter\s*:/i.test(arena), false, 'battle-arena.css must not apply full-scene filter on .endless-deep-1/2 .arena-scene');

  // .mut-* SVG images must keep tint filters without trailing Gaussian drop-shadow()
  const mutRe = /\.fighter-wrap\.mut-[a-z]+\s+\.hero-manga-svg\s+image\s*\{([^}]+)\}/g;
  const mutMatches = [...arena.matchAll(mutRe)];
  assert.equal(mutMatches.length, 7, 'battle-arena.css must define all 7 .mut-* image tint rules');
  for (const m of mutMatches) {
    assert.equal(/drop-shadow\(/i.test(m[1]), false, `battle-arena.css .mut-* image rule must omit trailing drop-shadow(): ${m[0]}`);
  }
});

test('CL4 shadow-clone invariants: filter-free #fighter-p2-ghost, wrapper shimmer, theme baseline parity, #btn-clone-toggle DOM, and zero shadowBlur reticle', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const arena = stripComments(readCss('battle-arena.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));
  const vfxSrc = fs.readFileSync(path.join(ROOT, 'js', 'vfx.js'), 'utf8');

  assert.match(html, /id="fighters-layer"/, 'index.html must include #fighters-layer');
  assert.match(html, /id="fighter-p2-ghost"/, 'index.html must include #fighter-p2-ghost');
  assert.match(html, /id="fighter-p2-ghost-2"/, 'index.html must include #fighter-p2-ghost-2');
  assert.match(html, /id="fighter-p2-ghost-3"/, 'index.html must include #fighter-p2-ghost-3');
  assert.match(html, /id="fighter-p2-ghost-4"/, 'index.html must include #fighter-p2-ghost-4');
  assert.match(html, /id="btn-clone-toggle"/, 'index.html must include #btn-clone-toggle');

  const cloneBlock = arena.slice(arena.indexOf('.fighter-wrap.clone-ghost'));
  assert.ok(cloneBlock.length > 40, 'battle-arena.css must define .fighter-wrap.clone-ghost rules');
  for (const n of [2, 3, 4, 5]) {
    assert.match(cloneBlock, new RegExp(`\\.fighters-layer\\.clone-count-${n}\\b`), `battle-arena.css must define .clone-count-${n} formation`);
  }
  for (let s = 0; s < 5; s++) {
    assert.match(cloneBlock, new RegExp(`\\.fighter-wrap\\.clone-slot-${s}\\b`), `battle-arena.css must define .clone-slot-${s}`);
    assert.match(cloneBlock, new RegExp(`\\.fighter-wrap\\.clone-active\\.clone-fx-${s}\\b`), `battle-arena.css must define .clone-active.clone-fx-${s}`);
  }
  assert.match(
    cloneBlock,
    /\.fighter-wrap\.clone-ghost\s*\{[^}]*animation\s*:[^;]*cloneGhostShimmer/,
    'cloneGhostShimmer must be placed directly on .fighter-wrap.clone-ghost (not .fighter-svg-box where theme CSS overrides animation)'
  );
  assert.equal(/\b(?:backdrop-)?filter\s*:/i.test(cloneBlock), false, 'Shadow-clone CSS must use zero CSS filters or backdrop-filters');
  assert.equal(/\bbox-shadow\s*:/i.test(cloneBlock), false, 'Shadow-clone CSS must use zero box-shadow');
  assert.match(arena, /\.fighter-wrap\s*\{[^}]*flex-shrink\s*:\s*0/, 'battle-arena.css .fighter-wrap must set flex-shrink: 0 so in-flow real body matches absolute ghost width');
  assert.match(shonen, /body\.style-shonen\s+\.fighter-wrap\.clone-ghost\s*\{[^}]*bottom\s*:\s*clamp\(/, 'theme-shonen.css must align clone-ghost baseline with .fighters-layer');
  assert.match(cyber, /body\.style-cyber\s+\.fighter-wrap\.clone-ghost\s*\{[^}]*bottom\s*:\s*clamp\(/, 'theme-cyber.css must align clone-ghost baseline with .fighters-layer');
  assert.match(shonen, /@media\s*\(max-width:\s*640px\)[\s\S]*?body\.style-shonen\s+\.fighters-layer\[class\*="clone-count-"\]\s+\.fighter-wrap:not\(\.zakk-giant\)/, 'theme-shonen.css must constrain mobile clone-formation fighter width');
  assert.match(cyber, /@media\s*\(max-width:\s*640px\)[\s\S]*?body\.style-cyber\s+\.fighters-layer\[class\*="clone-count-"\]\s+\.fighter-wrap:not\(\.zakk-giant\)/, 'theme-cyber.css must constrain mobile clone-formation fighter width');
  assert.match(cyber, /body\.style-cyber\s+\.fighter-wrap\.p2\.clone-active\s+\.fighter-aura\s*\{[^}]*filter\s*:\s*none/, 'theme-cyber.css must render a visible zero-filter ground ring for real body during clone encounter');
  assert.equal(/ctx\.shadowBlur\s*=/.test(vfxSrc), false, 'js/vfx.js must keep zero ctx.shadowBlur calls (including shadow-clone reticle)');
});

test('Retina & F30/shadow-clone performance regression invariants: zero battle-sprite drop-shadows, fighters-layer translate3d shake, VFX caps & zero Mirror Shield gradient', async () => {
  const anim = stripComments(readCss('battle-animations.css'));
  const ui = stripComments(readCss('battle-ui.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));
  const vfxSrc = fs.readFileSync(path.join(ROOT, 'js', 'vfx.js'), 'utf8');
  const battleSrc = fs.readFileSync(path.join(ROOT, 'js', 'battle.js'), 'utf8');
  const vfxMod = await import('../../js/vfx.js');

  // 1) Zero permanent/state drop-shadow filters on animated battle-stage sprites
  assert.match(cyber, /body\.style-cyber\s+\.fighter-svg-box\s+\.cyber-hires-svg\s*\{[^}]*filter\s*:\s*none/, 'theme-cyber.css must keep .cyber-hires-svg filter-free on battle stage');
  assert.equal(/body\.style-cyber\s+\.fighter-svg-box\s+\.hero-manga-svg/.test(cyber), false, 'theme-cyber.css must not apply drop-shadow to battle-stage .fighter-svg-box .hero-manga-svg');
  assert.equal(/body\.style-cyber\s+\.fighter-aura\s*\{[^}]*(?:mix-blend-mode|filter\s*:\s*blur)/i.test(cyber), false, 'theme-cyber.css .fighter-aura must not use mix-blend-mode or blur filter');
  assert.equal(/body\.style-cyber\s+\.fighter-wrap\.(?:hurt|super-attacking)\s+\.cyber-hires-svg\s*\{[^}]*drop-shadow/i.test(cyber), false, 'theme-cyber.css hurt/super-attacking must not use drop-shadow');
  assert.equal(/\.fighter-wrap\.(?:awakened|invuln)\s+\.fighter-svg-box\s*\{[^}]*drop-shadow/i.test(ui), false, 'battle-ui.css .awakened/.invuln must not apply Gaussian drop-shadow');
  assert.match(ui, /\.fighter-wrap\.invuln\s+\.hero-manga-svg\s*\{[^}]*animation\s*:[^;]*invulnBlink/, 'battle-ui.css must apply pure-opacity invulnBlink on .hero-manga-svg so it composes with .hurt');
  assert.match(stripComments(readCss('theme-shonen.css')), /:not\(\.invuln\):not\(\.awakened\)\s+\.fighter-svg-box:has\(\.shonen-hires-svg\)/, 'theme-shonen.css idle rule must exclude .invuln and .awakened');
  assert.match(cyber, /:not\(\.invuln\):not\(\.awakened\)\s+\.fighter-svg-box:has\(\.cyber-hires-svg\)/, 'theme-cyber.css idle rule must exclude .invuln and .awakened');
  assert.match(cyber, /body\.style-cyber\s+\.arena-stage\s+\.fighter-wrap\.awakened\s+\.fighter-aura\s*\{[^}]*border\s*:/, 'theme-cyber.css must keep visible zero-filter .awakened ground ring in PvP');
  assert.match(cyber, /body\.style-cyber\s+\.arena-stage\s+\.fighter-wrap\.invuln\s+\.fighter-aura\s*\{[^}]*border\s*:/, 'theme-cyber.css must keep visible zero-filter .invuln ground ring in PvP');
  assert.equal(/@keyframes\s+hpAwakenPulse\s*\{[^}]*filter\s*:/i.test(ui), false, 'battle-ui.css hpAwakenPulse must animate opacity, not filter');
  assert.equal(/\.fighter-wrap\.super-ready\s+\.fighter-svg-box\s*\{[^}]*drop-shadow/i.test(anim), false, 'battle-animations.css .super-ready must not apply drop-shadow');
  assert.equal(/\.fighter-wrap\.p[12]\.super-attacking[^{]*\{[^}]*drop-shadow/i.test(anim), false, 'battle-animations.css .super-attacking must not apply drop-shadow');
  assert.equal(/\.fighter-wrap\.hurt::after\s*\{[^}]*(?:repeating-conic-gradient|mask-image)/i.test(anim), false, 'battle-animations.css .hurt::after must not use repeating-conic-gradient or mask-image');
  assert.equal(/@keyframes\s+hurtKnockbackP[12]\s*\{[^}]*filter\s*:/i.test(anim), false, 'battle-animations.css hurtKnockback must not animate CSS filter per frame');

  // 2) Hit shakes must target .fighters-layer (not full #arena-stage) and omit scale()/rotate()
  assert.equal(/\.arena-stage\.shake(?:-[1-6]|-heavy)?\s*\{/.test(anim), false, 'battle-animations.css must not shake the entire #arena-stage container');
  assert.match(anim, /\.arena-stage\.shake-6\s+\.fighters-layer\s*\{/, 'battle-animations.css must scope shake animations to .fighters-layer');
  for (const kf of ['stageShake1', 'stageShake2', 'stageShake3', 'stageShake4', 'stageShake5', 'stageShake6', 'stageShakeHeavy']) {
    const m = anim.match(new RegExp(`@keyframes\\s+${kf}\\s*\\{([\\s\\S]*?)\\n\\}`));
    assert.ok(m, `battle-animations.css must define @keyframes ${kf}`);
    assert.equal(/\b(?:scale|rotate)\(/i.test(m[1]), false, `@keyframes ${kf} must use pure translate3d without scale() or rotate()`);
  }

  // 3) VFX caps, Tier 3 leaf Super non-eviction, zero Mirror Shield per-frame gradient, zero GO offsetWidth reflow
  assert.ok(vfxMod.MAX_VFX_PARTICLES <= 90, `MAX_VFX_PARTICLES (${vfxMod.MAX_VFX_PARTICLES}) must stay <= 90 for Retina smoothness`);
  assert.ok(vfxMod.MAX_VFX_EFFECTS >= 44, `MAX_VFX_EFFECTS (${vfxMod.MAX_VFX_EFFECTS}) must be >= 44 so Tier 3 Super never evicts active effects`);
  const mirrorBlock = vfxSrc.slice(vfxSrc.indexOf('if (hasPersistentMirror)'), vfxSrc.indexOf('// 1. Complex Shonen Manga VFX Effects'));
  assert.ok(mirrorBlock.length > 40, 'js/vfx.js must contain persistent Mirror Shield renderer');
  assert.equal(/createLinearGradient/.test(mirrorBlock), false, 'Persistent Mirror Shield must not allocate createLinearGradient every frame');
  assert.equal(/void\s+stage\.offsetWidth/.test(battleSrc), false, 'js/battle.js must use restartAnimClass instead of forced void stage.offsetWidth reflow');

  const prevDoc = globalThis.document;
  globalThis.document = { getElementById: () => null };
  try {
    vfxMod.clearVfx();
    vfxMod.spawnAttackVfx(1, '#22c55e', '#facc15', true, 'leaf', 12, 3);
    assert.ok(
      vfxMod.vfxEffects.length < vfxMod.MAX_VFX_EFFECTS,
      `Tier 3 leaf Super emitted ${vfxMod.vfxEffects.length} effects, must stay below MAX_VFX_EFFECTS (${vfxMod.MAX_VFX_EFFECTS})`
    );
    vfxMod.clearVfx();
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Tap Rush overlay keeps touch-action manipulation, pointer-events pass-through card, and GPU scaleX bar', () => {
  const uiCss = fs.readFileSync(path.join(ROOT, 'css/battle-ui.css'), 'utf8');
  const overlayMatch = uiCss.match(/\.tap-rush-overlay\s*\{([\s\S]*?)\n\}/);
  assert.ok(overlayMatch, 'battle-ui.css must define .tap-rush-overlay');
  assert.match(overlayMatch[1], /touch-action:\s*manipulation/);
  assert.match(overlayMatch[1], /user-select:\s*none/);

  const cardMatch = uiCss.match(/\.tap-rush-card\s*\{([\s\S]*?)\n\}/);
  assert.ok(cardMatch, 'battle-ui.css must define .tap-rush-card');
  assert.match(cardMatch[1], /pointer-events:\s*none/);

  const barMatch = uiCss.match(/\.tap-rush-bar-fill\s*\{([\s\S]*?)\n\}/);
  assert.ok(barMatch, 'battle-ui.css must define .tap-rush-bar-fill');
  assert.match(barMatch[1], /transform:\s*scaleX\(1\)/);
  assert.match(barMatch[1], /will-change:\s*transform/);
});

test('P1 player-aura CSS stays zero-filter/zero-box-shadow and combined Tier 3 + Evolved Super stays under MAX_VFX_EFFECTS', async () => {
  const arena = stripComments(readCss('battle-arena.css'));
  const auraRule = arena.match(/\.fighter-wrap\.p1\[class\*="player-aura-"\]\s+\.fighter-aura\s*\{([^}]+)\}/);
  assert.ok(auraRule, 'battle-arena.css must define .fighter-wrap.p1[class*="player-aura-"] .fighter-aura');
  assert.match(auraRule[1], /box-shadow\s*:\s*none/, 'P1 player-aura .fighter-aura must keep box-shadow: none');
  assert.match(auraRule[1], /filter\s*:\s*none/, 'P1 player-aura .fighter-aura must keep filter: none');

  for (const kf of ['playerRingPulse', 'playerAuraFlame']) {
    const m = arena.match(new RegExp(`@keyframes\\s+${kf}\\s*\\{([\\s\\S]*?)\\n\\}`));
    assert.ok(m, `battle-arena.css must define @keyframes ${kf}`);
    assert.equal(/\b(?:box-shadow|filter)\s*:/i.test(m[1]), false, `@keyframes ${kf} must only animate transform/opacity`);
  }

  const vfxMod = await import('../../js/vfx.js');
  const prevDoc = globalThis.document;
  globalThis.document = { getElementById: () => null };
  try {
    vfxMod.clearVfx();
    vfxMod.spawnAttackVfx(1, '#22c55e', '#facc15', true, 'leaf', 12, 3, 2);
    assert.ok(
      vfxMod.vfxEffects.length < vfxMod.MAX_VFX_EFFECTS,
      `Tier 3 + Evo 2 leaf Super emitted ${vfxMod.vfxEffects.length} effects, must stay below MAX_VFX_EFFECTS (${vfxMod.MAX_VFX_EFFECTS})`
    );
    vfxMod.clearVfx();
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Endless Enemy ATB gauge CSS uses zero-reflow transform scaleX and GPU-only opacity pulse', () => {
  const arena = stripComments(readCss('battle-arena.css'));
  const wrapRule = arena.match(/\.enemy-atb-wrap\s*\{([^}]+)\}/);
  assert.ok(wrapRule, 'battle-arena.css must define .enemy-atb-wrap');
  assert.match(wrapRule[1], /width\s*:\s*100%/, '.enemy-atb-wrap must set width: 100% inside align-items: flex-end .hud-side.p2');
  assert.match(wrapRule[1], /contain\s*:\s*layout\s+style/, '.enemy-atb-wrap must isolate layout & style');

  const fillRule = arena.match(/\.enemy-atb-fill\s*\{([^}]+)\}/);
  assert.ok(fillRule, 'battle-arena.css must define .enemy-atb-fill');
  assert.match(fillRule[1], /transform-origin\s*:\s*left/, '.enemy-atb-fill must anchor transform-origin on left');
  assert.match(fillRule[1], /transform\s*:\s*scaleX\(/, '.enemy-atb-fill must use scaleX() instead of width mutations');

  const kf = arena.match(/@keyframes\s+atbDangerPulse\s*\{([\s\S]*?)\n\}/);
  assert.ok(kf, 'battle-arena.css must define @keyframes atbDangerPulse');
  assert.equal(/\b(?:box-shadow|filter|width|height)\s*:/i.test(kf[1]), false, '@keyframes atbDangerPulse must only animate opacity/transform');
});

test('base.css allows selecting/copying general page text while keeping #view-battle and buttons touch-safe', () => {
  const base = stripComments(readCss('base.css'));
  const universalRule = base.match(/(?:^|\n)\*\s*\{([^}]+)\}/);
  assert.ok(universalRule, 'base.css must define universal * rule');
  assert.equal(
    /user-select\s*:\s*none/i.test(universalRule[1]),
    false,
    'Universal * selector must NOT disable user-select (breaks copying page text across Home/Setup/Teacher/Result)'
  );

  const battleLockRule = base.match(/#view-battle\s*,\s*button\s*\{([^}]+)\}/);
  assert.ok(battleLockRule, 'base.css must scope user-select: none to #view-battle and button');
  assert.match(battleLockRule[1], /user-select\s*:\s*none/);
  assert.match(battleLockRule[1], /-webkit-user-select\s*:\s*none/);
  assert.match(battleLockRule[1], /-webkit-touch-callout\s*:\s*none/);
});

test('Hero title typography stays crisp across Shonen and Cyber themes without faux-bold, synthetic CJK italic, or offset ghosting text-shadow', () => {
  const base = stripComments(readCss('base.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));

  const baseHero = base.match(/(?:^|\n)\.hero-title\s*\{([^}]+)\}/);
  assert.ok(baseHero, 'base.css must define .hero-title');
  assert.match(baseHero[1], /font-synthesis\s*:\s*none/, '.hero-title must set font-synthesis: none to prevent blurry faux-bold on CJK system fonts');

  const shonenHero = shonen.match(/body\.style-shonen\s+\.hero-title\s*\{([^}]+)\}/);
  assert.ok(shonenHero, 'theme-shonen.css must define body.style-shonen .hero-title');
  assert.match(shonenHero[1], /text-shadow\s*:\s*none/, 'Shonen .hero-title must not use pale offset text-shadow that blurs dense CJK strokes');

  const cyberHero = cyber.match(/body\.style-cyber\s+\.hero-title\s*\{([^}]+)\}/);
  assert.ok(cyberHero, 'theme-cyber.css must define body.style-cyber .hero-title');
  assert.equal(/font-style\s*:\s*italic/i.test(cyberHero[1]), false, 'Cyber .hero-title must not apply synthetic CJK font-style: italic');
  assert.equal(
    /text-shadow\s*:[^;]*[1-9]\d*px\s+[1-9]\d*px\s+0/i.test(cyberHero[1]),
    false,
    'Cyber .hero-title must not use hard horizontal/vertical offset chromatic ghosting text-shadow'
  );

  const cyberDayHero = cyber.match(/body\.style-cyber\.daylight\s+\.hero-title\s*\{([^}]+)\}/);
  assert.ok(cyberDayHero, 'theme-cyber.css must define body.style-cyber.daylight .hero-title');
  assert.match(cyberDayHero[1], /text-shadow\s*:\s*none/, 'Cyber daylight .hero-title must set text-shadow: none');
});

function hasActiveCssProp(body, propName) {
  const re = new RegExp(`(?:^|[;\\s])${propName}\\s*:\\s*([^;]+)`, 'gi');
  for (const m of body.matchAll(re)) {
    const val = m[1].trim().replace(/\s*!important\s*$/i, '').toLowerCase();
    if (val && val !== 'none') return true;
  }
  return false;
}

test('Perf guardrail: Home stays 0 Layouts/s (no SVG <g> transform animations, no emblem drop-shadow, no backdrop-filter on animated chips)', () => {
  const base = stripComments(readCss('base.css'));

  const emblemRule = base.match(/\.home-emblem-svg\s*\{([^}]+)\}/);
  assert.ok(emblemRule, 'base.css must define .home-emblem-svg');
  assert.equal(hasActiveCssProp(emblemRule[1], 'filter'), false, '.home-emblem-svg must NOT apply CSS filter (causes 60 Layouts/s raster cost)');

  for (const cls of ['home-ring-outer', 'home-ring-inner', 'home-crest-float']) {
    const ruleRe = new RegExp(`\\.${cls}[^{]*\\{([^}]+)\\}`, 'g');
    for (const m of base.matchAll(ruleRe)) {
      assert.equal(
        hasActiveCssProp(m[1], 'animation'),
        false,
        `base.css: .${cls} (inner SVG <g>) must NOT run CSS transform animations (forces 60 Layouts/s in Blink)`
      );
    }
  }

  const chipRule = base.match(/\.home-word-chip\s*\{([^}]+)\}/);
  assert.ok(chipRule, 'base.css must define .home-word-chip');
  assert.equal(hasActiveCssProp(chipRule[1], 'backdrop-filter'), false, 'Animated .home-word-chip must NOT use backdrop-filter');
});

test('Perf guardrail: Setup & Battle avoid per-frame filter rasterization, spinning conic-gradient, and animated particle box-shadows', () => {
  const base = stripComments(readCss('base.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));
  const arena = stripComments(readCss('battle-arena.css'));
  const anims = stripComments(readCss('battle-animations.css'));
  const ui = stripComments(readCss('battle-ui.css'));

  // No animated filter on Boss, AI-hard Setup, or Healing ki-aura infinite loops
  const bossKi = arena.match(/\.fighter-wrap\.boss-aura\s+\.hero-manga-svg\s+\.ki-aura\s*\{([^}]+)\}/);
  assert.ok(bossKi, 'battle-arena.css must define boss-aura ki-aura rule');
  assert.equal(hasActiveCssProp(bossKi[1], 'filter'), false, 'Animated boss ki-aura must NOT apply CSS filter');

  const aiHardKi = arena.match(/\.player-card\.p2\.ai-tier-hard\s+\.hero-option\.selected-p2\s+\.hero-manga-svg\s+\.ki-aura\s*\{([^}]+)\}/);
  assert.ok(aiHardKi, 'battle-arena.css must define ai-tier-hard ki-aura rule');
  assert.equal(hasActiveCssProp(aiHardKi[1], 'filter'), false, 'Infinite-animated AI-hard ki-aura must NOT apply CSS filter');

  const healKi = anims.match(/\.fighter-wrap\.healing\s+\.hero-manga-svg\s+\.ki-aura\s*\{([^}]+)\}/);
  assert.ok(healKi, 'battle-animations.css must define healing ki-aura rule');
  assert.equal(hasActiveCssProp(healKi[1], 'filter'), false, 'Infinite-animated healing ki-aura must NOT apply CSS filter');

  // No spinning conic-gradient on .hero-live-bg and no filter on animated .hero-live-art
  const liveBg = base.match(/\.hero-live-bg\s*\{([^}]+)\}/);
  assert.ok(liveBg, 'base.css must define .hero-live-bg');
  assert.equal(hasActiveCssProp(liveBg[1], 'animation'), false, '.hero-live-bg must NOT spin continuously');

  for (const [name, css] of [['base.css', base], ['theme-cyber.css', cyber]]) {
    const artRe = /([^{}@]*\.hero-live-art(?:\s+\.hero-manga-svg)?[^{}@]*)\{([^}]+)\}/g;
    for (const m of css.matchAll(artRe)) {
      assert.equal(
        hasActiveCssProp(m[2], 'filter'),
        false,
        `${name}: animated "${m[1].trim()}" must NOT use CSS filter (triggers per-frame offscreen raster)`
      );
    }
  }

  // No filter on .hero-option tiles (prevents 24+ offscreen filter layers on Setup)
  const optRe = /([^{}@]*\.hero-option(?:\b|[.:])[^@{}]*)?\{([^}]+)\}/g;
  for (const m of cyber.matchAll(optRe)) {
    const sel = (m[1] || '').trim();
    if (!/\.hero-option\b/.test(sel)) continue;
    assert.equal(
      hasActiveCssProp(m[2], 'filter'),
      false,
      `theme-cyber.css: "${sel}" must use opacity/border instead of CSS filter`
    );
  }

  // No box-shadow on animated .hero-live-sparks particles
  const sparks = base.match(/\.hero-live-sparks\s+i\s*\{([^}]+)\}/);
  assert.ok(sparks, 'base.css must define .hero-live-sparks i');
  assert.equal(hasActiveCssProp(sparks[1], 'box-shadow'), false, 'Animated .hero-live-sparks particles must NOT paint box-shadow');

  // Battle HUD containment invariants: timer text & tracks must isolate layout/style/paint
  const timerTxt = ui.match(/#timer-text-p1\s*,\s*#timer-text-p2\s*\{([^}]+)\}/);
  assert.ok(timerTxt, 'battle-ui.css must define #timer-text-p1, #timer-text-p2');
  assert.match(timerTxt[1], /contain\s*:\s*strict/, '#timer-text-p1/p2 must keep contain: strict');

  const timerTrack = ui.match(/\.timer-track\s*\{([^}]+)\}/);
  assert.ok(timerTrack, 'battle-ui.css must define .timer-track');
  assert.match(timerTrack[1], /contain\s*:\s*layout\s+style\s+paint/, '.timer-track must isolate layout/style/paint');

  const atbTrack = arena.match(/\.enemy-atb-track\s*\{([^}]+)\}/);
  assert.ok(atbTrack, 'battle-arena.css must define .enemy-atb-track');
  assert.match(atbTrack[1], /contain\s*:\s*layout\s+style\s+paint/, '.enemy-atb-track must isolate layout/style/paint');
});

test('Perf guardrail: zero forced offsetWidth reflows in Home/Setup, quantized HUD scaleX, and 30fps idle VFX throttle', () => {
  const uiHome = fs.readFileSync(path.join(ROOT, 'js/ui-home.js'), 'utf8');
  const uiSetup = fs.readFileSync(path.join(ROOT, 'js/ui-setup.js'), 'utf8');
  const battleHud = fs.readFileSync(path.join(ROOT, 'js/battle-hud.js'), 'utf8');
  const vfx = fs.readFileSync(path.join(ROOT, 'js/vfx.js'), 'utf8');

  assert.equal(/\.offsetWidth\b/.test(uiHome), false, 'js/ui-home.js must NOT trigger synchronous forced reflow via offsetWidth');
  assert.equal(/\.offsetWidth\b/.test(uiSetup), false, 'js/ui-setup.js must NOT trigger synchronous forced reflow via offsetWidth');
  assert.match(uiSetup, /updateHeroGridSelectionInPlace/, 'js/ui-setup.js must reuse hero-option cards in place on selection clicks');
  assert.match(battleHud, /_lastTimerScale/, 'js/battle-hud.js must cache quantized timer bar scaleX');
  assert.match(battleHud, /_lastAtbScale/, 'js/battle-hud.js must cache quantized ATB bar scaleX');
  assert.match(vfx, /idleDrawAccumMs/, 'js/vfx.js must throttle ambient-only idle canvas redraws to ~30fps');
});

test('Dual-style custom SVG UI icons (.ui-ico): pointer-events none, Shonen/Cyber/Daylight tokens, zero filters or animations', () => {
  const base = stripComments(readCss('base.css'));
  const shonen = stripComments(readCss('theme-shonen.css'));
  const cyber = stripComments(readCss('theme-cyber.css'));

  const baseRule = base.match(/\.ui-ico\s*\{([^}]+)\}/);
  assert.ok(baseRule, 'base.css must define .ui-ico');
  assert.match(baseRule[1], /pointer-events\s*:\s*none/, '.ui-ico must disable pointer-events so touch/click targets never miss buttons');
  assert.match(shonen, /body\.style-shonen\s+\.ui-ico\s*\{/, 'theme-shonen.css must define Shonen ink & cel icon tokens');
  assert.match(cyber, /body\.style-cyber\s+\.ui-ico\s*\{/, 'theme-cyber.css must define Cyber geometric neon icon tokens');
  assert.match(cyber, /body\.style-cyber\.daylight\s+\.ui-ico\s*\{/, 'theme-cyber.css must calibrate daylight high-contrast tokens');

  for (const [file, css] of [['base.css', base], ['theme-shonen.css', shonen], ['theme-cyber.css', cyber]]) {
    const blocks = css.match(/[^{}]*\.ui-ico[^{]*\{[^}]*\}/g) || [];
    assert.ok(blocks.length > 0, `${file} must contain .ui-ico rules`);
    for (const blk of blocks) {
      assert.equal(/\b(?:backdrop-)?filter\s*:/i.test(blk), false, `${file}: .ui-ico rule must never use filter/backdrop-filter`);
      assert.equal(/\banimation\s*:/i.test(blk), false, `${file}: .ui-ico rule must never run CSS animations`);
    }
  }
});

test('Phase 1 Endless Hall, Arcade Plaque, Resume Card & Level Strip CSS invariants (zero filter/backdrop-filter, ellipsis, touch targets, 390px responsive)', () => {
  const base = stripComments(readCss('base.css'));
  const battleUi = stripComments(readCss('battle-ui.css'));
  const responsive = stripComments(readCss('responsive.css'));

  const phase1Start = battleUi.indexOf('.blessing-status-strip');
  assert.ok(phase1Start > 0, 'battle-ui.css must define Phase 1 Endless Hall/Level/Resume styles');
  const phase1Slice = battleUi.slice(phase1Start);

  assert.match(base, /\.home-showcase\s*\{[^}]*flex-direction\s*:\s*column/s, '.home-showcase must stack vertically so throne pill never overlaps floating chips');
  assert.equal(/\bbackdrop-filter\s*:/i.test(phase1Slice), false, 'Phase 1 CSS must never use backdrop-filter');
  assert.equal(/\bfilter\s*:/i.test(phase1Slice), false, 'Phase 1 CSS must never use CSS filter on cards/badges');
  assert.match(phase1Slice, /\.hall-name\s*\{[^}]*text-overflow\s*:\s*ellipsis/s, '.hall-name must truncate long names with ellipsis');
  assert.match(phase1Slice, /\.home-throne-pill\s*\{[^}]*min-height\s*:\s*44px/s, '.home-throne-pill must keep >=44px touch target');
  assert.match(phase1Slice, /\.hall-tab-btn\s*\{[^}]*min-height\s*:\s*44px/s, '.hall-tab-btn must keep >=44px touch target');
  assert.match(phase1Slice, /\.plaque-clear-btn\s*\{[^}]*width\s*:\s*44px[^}]*height\s*:\s*44px/s, '.plaque-clear-btn must keep 44x44px touch target');
  assert.match(phase1Slice, /\.plaque-name-chip\s*\{[^}]*min-height\s*:\s*44px/s, '.plaque-name-chip must keep >=44px touch target');
  assert.match(phase1Slice, /\.res-hall-toggle-btn\s*\{[^}]*min-height\s*:\s*44px/s, '.res-hall-toggle-btn must keep >=44px touch target');
  assert.match(phase1Slice, /\.plaque-save-btn\s*\{[^}]*min-height\s*:\s*44px/s, '.plaque-save-btn must keep >=44px touch target');
  assert.match(phase1Slice, /\.endless-resume-btn\s*\{[^}]*min-height\s*:\s*44px/s, '.endless-resume-btn must keep >=44px touch target');
  assert.match(phase1Slice, /body\.style-shonen\s+\.home-throne-pill/, 'Phase 1 must style Shonen theme');
  assert.match(phase1Slice, /body\.style-cyber\s+\.home-throne-pill/, 'Phase 1 must style Cyber theme');
  assert.match(responsive, /\.blessing-cards-row\s*\{\s*grid-template-columns\s*:\s*1fr/s, 'responsive.css must stack blessing cards on narrow mobile');
  assert.match(responsive, /\.plaque-save-btn\s*\{[^}]*width\s*:\s*100%/s, 'responsive.css must stretch plaque save button full-width on narrow mobile');
});

test('Site-wide typography unity & Hall of Fame scale parity: --font-sans on html/body/controls/SVG and --fs-* tokens matching Setup panel rules', () => {
  const base = stripComments(readCss('base.css'));
  const battleUi = stripComments(readCss('battle-ui.css'));
  const uiHome = fs.readFileSync(path.join(ROOT, 'js/ui-home.js'), 'utf8');

  // 1. Unified --font-sans & scale tokens in :root
  assert.match(base, /--font-sans\s*:\s*"Noto Sans TC",\s*"PingFang TC",\s*"Microsoft JhengHei"/, 'base.css :root must define Taiwan CJK --font-sans stack');
  assert.match(base, /--fs-panel\s*:\s*15px\s*;/, 'base.css :root must define --fs-panel: 15px');
  assert.match(base, /--fs-body\s*:\s*14\.5px\s*;/, 'base.css :root must define --fs-body: 14.5px');
  assert.match(base, /--fs-control\s*:\s*13\.5px\s*;/, 'base.css :root must define --fs-control: 13.5px');
  assert.match(base, /--fs-meta\s*:\s*12\.5px\s*;/, 'base.css :root must define --fs-meta: 12.5px');
  assert.match(base, /--fs-tag\s*:\s*12px\s*;/, 'base.css :root must define --fs-tag: 12px');

  // 2. Global font-family inheritance across html/body, form controls, buttons, and Home SVG emblem
  assert.match(base, /html,\s*body\s*\{[^}]*font-family\s*:\s*var\(--font-sans\)/s, 'html, body must apply var(--font-sans)');
  assert.match(base, /input,\s*textarea,\s*select\s*\{[^}]*font-family\s*:\s*inherit/s, 'input, textarea, select must inherit --font-sans');
  assert.match(base, /button\s*\{[^}]*font-family\s*:\s*inherit/s, 'button must inherit --font-sans');
  assert.match(uiHome, /font-family="&quot;Noto Sans TC&quot;[^"]*"[^>]*>言靈<\/text>/, 'Home SVG emblem 言靈 must use unified Noto Sans TC font stack');
  assert.match(uiHome, /font-family="&quot;Noto Sans TC&quot;[^"]*"[^>]*>WORD ARENA<\/text>/, 'Home SVG emblem WORD ARENA must use unified Noto Sans TC font stack');

  // 3. Setup rules & Hall of Fame parity (headings == var(--fs-panel), body/stats == var(--fs-body), controls/tabs == var(--fs-control), zero <12px Phase 1 text)
  assert.match(base, /\.panel-title\s*\{[^}]*font-size\s*:\s*var\(--fs-panel\)/s, '.panel-title must use var(--fs-panel)');
  assert.match(base, /\.pill\s*\{[^}]*font-size\s*:\s*var\(--fs-control\)/s, '.pill must use var(--fs-control)');
  assert.match(base, /\.field-label\s*\{[^}]*font-size\s*:\s*var\(--fs-control\)/s, '.field-label must use var(--fs-control)');
  assert.match(battleUi, /\.hall-panel-head\s+strong\s*\{[^}]*font-size\s*:\s*var\(--fs-panel\)/s, 'Hall of Fame heading must match .panel-title via var(--fs-panel)');
  assert.match(battleUi, /\.hall-tab-btn\s*\{[^}]*font-size\s*:\s*var\(--fs-control\)/s, 'Hall of Fame tabs must match Setup pills via var(--fs-control)');
  assert.match(battleUi, /\.hall-name\s*\{[^}]*font-size\s*:\s*var\(--fs-body\)/s, 'Hall of Fame player names must use var(--fs-body)');
  assert.match(battleUi, /\.hall-stat-val\s*\{[^}]*font-size\s*:\s*var\(--fs-body\)/s, 'Hall of Fame floor stats must use var(--fs-body)');
  assert.match(battleUi, /\.home-throne-pill\s*\{[^}]*font-size\s*:\s*var\(--fs-body\)/s, 'Home throne pill must use var(--fs-body)');

  const phase1Slice = battleUi.slice(battleUi.indexOf('.blessing-status-strip'));
  const tinyPhase1Fonts = phase1Slice.match(/font-size\s*:\s*(?:[89]|10|11)(?:\.\d+)?px/g);
  assert.equal(tinyPhase1Fonts, null, `Phase 1 Hall/Level/Plaque CSS must not contain tiny <12px font-size declarations, found: ${tinyPhase1Fonts}`);
});





