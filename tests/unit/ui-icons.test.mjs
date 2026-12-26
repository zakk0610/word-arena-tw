import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  UI_ICONS,
  EMOJI_TO_ICON,
  renderUiIcon,
  iconizeHtml,
  setUiText
} from '../../js/ui-icons.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const readRepo = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('UI_ICONS catalog: every icon is valid 24x24 aria-hidden vector SVG without filters or scripts', () => {
  const keys = Object.keys(UI_ICONS);
  assert.ok(keys.length >= 60, `Expected at least 60 custom UI icons, got ${keys.length}`);
  const validTones = new Set([
    'fire', 'gold', 'volt', 'frost', 'cyan', 'heal', 'emerald', 'crimson', 'purple', 'steel', 'boss'
  ]);
  for (const key of keys) {
    const spec = UI_ICONS[key];
    assert.ok(validTones.has(spec.tone), `UI_ICONS.${key} has invalid tone "${spec.tone}"`);
    assert.match(spec.svg, /^<svg\b[^>]*viewBox="0 0 24 24"[^>]*aria-hidden="true"[^>]*>[\s\S]+<\/svg>$/, `UI_ICONS.${key} must be a valid 24x24 aria-hidden SVG`);
    assert.doesNotMatch(spec.svg, /\bfilter\s*=|drop-shadow|<script\b|\bon[a-z]+\s*=/i, `UI_ICONS.${key} must not contain filters or executable handlers`);
    assert.doesNotMatch(spec.svg, /<g\b/i, `UI_ICONS.${key} keeps flat vector primitives without <g> transform groups`);
    assert.doesNotMatch(spec.svg, /class="ico-hi"[^>]*\bstroke=/i, `UI_ICONS.${key}: stroke-only highlight paths must use class="ico-hi-stroke" (fill: none), not class="ico-hi"`);
  }
});

test('EMOJI_TO_ICON: every mapped emoji points to an existing UI_ICONS definition', () => {
  const entries = Object.entries(EMOJI_TO_ICON);
  assert.ok(entries.length >= 65, `Expected comprehensive UI emoji mapping, got ${entries.length}`);
  for (const [emoji, name] of entries) {
    assert.ok(UI_ICONS[name], `EMOJI_TO_ICON["${emoji}"] -> "${name}" is missing from UI_ICONS`);
  }
  // Picture-wordbank vocabulary emojis must never be hijacked by UI_ICONS
  for (const picEmoji of ['🐱', '🐶', '🍎', '🍌', '🚗', '🐘', '🍓']) {
    assert.equal(EMOJI_TO_ICON[picEmoji], undefined, `Picture wordbank emoji ${picEmoji} must not be mapped in EMOJI_TO_ICON`);
  }
});

test('renderUiIcon & iconizeHtml: safely escape HTML, convert UI emojis to SVGs, and preserve picture-wordbank emojis', () => {
  const swordHtml = renderUiIcon('swords', { size: 'sm' });
  assert.match(swordHtml, /class="ui-ico ui-ico-swords ico-tone-fire ui-ico-sm"/);
  assert.match(swordHtml, /data-ico="swords"/);
  assert.match(swordHtml, /<svg\b/);

  // XSS escaping + emoji replacement
  const mixed = iconizeHtml('⚔️ <script>alert(1)</script> & 🐱 貓咪');
  assert.match(mixed, /data-ico="swords"/);
  assert.doesNotMatch(mixed, /<script>/);
  assert.match(mixed, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; 🐱 貓咪/);

  // Multi-codepoint family/split emoji resolves as a single splitUsers icon
  const splitHtml = iconizeHtml('👨‍👩‍👧‍👦 左右分開選題');
  assert.match(splitHtml, /data-ico="splitUsers"/);
  assert.equal((splitHtml.match(/class="ui-ico/g) || []).length, 1);
});

test('setUiText: updates cleanly even if external code overwrites textContent between identical iconized calls', () => {
  const el = {
    _innerHTML: '',
    textContent: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) {
      this._innerHTML = String(v ?? '');
      this.textContent = this._innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
    }
  };

  setUiText(el, '🎧 聽發音選中文');
  assert.match(el.innerHTML, /data-ico="headphones"/);
  assert.equal(el.textContent.trim(), '聽發音選中文');

  // External plain-text write (e.g. next question renders an English word)
  el.textContent = 'apple';
  assert.equal(el.textContent, 'apple');

  // Calling setUiText again with the previous listen prompt MUST NOT be skipped by stale cache
  setUiText(el, '🎧 聽發音選中文');
  assert.match(el.innerHTML, /data-ico="headphones"/);
  assert.equal(el.textContent.trim(), '聽發音選中文');
});

test('Dual-style CSS & single-file bundler invariants for .ui-ico', () => {
  const baseCss = readRepo('css/base.css');
  const shonenCss = readRepo('css/theme-shonen.css');
  const cyberCss = readRepo('css/theme-cyber.css');
  const bundler = readRepo('scripts/bundle-singlefile.mjs');

  assert.match(baseCss, /\.ui-ico\s*\{[^}]*pointer-events:\s*none/, 'base.css must set pointer-events: none on .ui-ico for reliable touch targets');
  assert.match(shonenCss, /body\.style-shonen\s+\.ui-ico\s*\{/, 'theme-shonen.css must define Shonen .ui-ico ink/palette tokens');
  assert.match(cyberCss, /body\.style-cyber\s+\.ui-ico\s*\{/, 'theme-cyber.css must define Cyber .ui-ico geometric/neon tokens');
  assert.match(cyberCss, /body\.style-cyber\.daylight\s+\.ui-ico\s*\{/, 'theme-cyber.css must calibrate Cyber daylight .ui-ico contrast');

  for (const [name, css] of [['base.css', baseCss], ['theme-shonen.css', shonenCss], ['theme-cyber.css', cyberCss]]) {
    const blocks = css.match(/[^{}]*\.ui-ico[^{]*\{[^}]*\}/g) || [];
    for (const blk of blocks) {
      assert.doesNotMatch(blk, /\b(?:backdrop-)?filter\s*:/i, `${name}: .ui-ico rule must never use filter or backdrop-filter`);
      assert.doesNotMatch(blk, /\banimation\s*:/i, `${name}: .ui-ico rule must not run continuous animations`);
    }
  }

  assert.match(bundler, /'\.\/ui-icons\.js'/, 'bundle-singlefile.mjs must include ./ui-icons.js in MODULE_ORDER');
});
