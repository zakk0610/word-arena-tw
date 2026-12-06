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
