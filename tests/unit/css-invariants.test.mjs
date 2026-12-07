// Unit tests guarding CSS layout/facing invariants so 2P never double-flips to face the same direction as 1P.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

  const notHasClozeCount = (resp.match(/:not\(:has\(\.opt-cloze\)\)/g) || []).length;
  assert.ok(notHasClozeCount >= 3, `responsive.css must preserve 2x2 grid for .opt-cloze across mobile rules (found ${notHasClozeCount})`);
  assert.match(resp, /\.prompt-cloze-en\s*\{[^}]*font-size\s*:\s*clamp\(\s*1[4-8]px/, 'responsive.css must downscale .prompt-cloze-en on mobile narrow columns');
});


