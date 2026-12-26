// Behavioral unit tests for Setup (#view-setup) 1P/2P facing contracts and portrait viewBox symmetry.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ctx, DEFAULT_POLICY } from '../../js/state.js';
import {
  SHONEN_SPRITE_ASSETS,
  CYBER_SPRITE_ASSETS,
  HEROES,
  CYBER_HERO_META,
  HERO_WIN_QUOTES,
  HERO_WIN_QUOTES_CYBER,
  HERO_LOSE_QUOTES,
  getHeroes,
  renderHeroPortraitSvg
} from '../../js/heroes.js';
import { renderHeroGrid } from '../../js/ui-setup.js';

function createMockElement(tag = 'div', id = '') {
  const classes = new Set();
  return {
    tagName: tag.toUpperCase(),
    id,
    title: '',
    dataset: {},
    children: [],
    textContent: '',
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) {
      this._innerHTML = String(v ?? '');
      if (!this._innerHTML) this.children = [];
    },
    offsetWidth: 160,
    style: {
      setProperty(k, v) { this[k] = v; }
    },
    classList: {
      add(...names) { names.filter(Boolean).forEach(n => classes.add(n)); },
      remove(...names) { names.filter(Boolean).forEach(n => classes.delete(n)); },
      toggle(name, force) {
        if (force === undefined) {
          if (classes.has(name)) { classes.delete(name); return false; }
          classes.add(name); return true;
        }
        if (force) classes.add(name);
        else classes.delete(name);
        return !!force;
      },
      contains(name) { return classes.has(name); }
    },
    get className() { return [...classes].join(' '); },
    set className(val) {
      classes.clear();
      String(val || '').split(/\s+/).filter(Boolean).forEach(n => classes.add(n));
    },
    appendChild(child) { this.children.push(child); return child; },
    addEventListener() {},
    querySelector() { return null; }
  };
}

function withSetupDom(fn) {
  const prevDoc = globalThis.document;
  const prevStorage = globalThis.localStorage;
  const els = new Map([
    ['hero-grid-p1', createMockElement('div', 'hero-grid-p1')],
    ['hero-grid-p2', createMockElement('div', 'hero-grid-p2')],
    ['hero-stats-p1', createMockElement('div', 'hero-stats-p1')],
    ['hero-stats-p2', createMockElement('div', 'hero-stats-p2')]
  ]);
  globalThis.document = {
    getElementById: (id) => els.get(id) || null,
    createElement: (tag) => createMockElement(tag)
  };
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  try {
    return fn(els);
  } finally {
    globalThis.document = prevDoc;
    globalThis.localStorage = prevStorage;
  }
}

test('setup UI: 1P renders side-p1 and 2P renders side-p2 across both styles, genders, and Zakk egg with zero inline transform overrides', () => {
  withSetupDom((els) => {
    for (const artStyle of ['style1', 'style2']) {
      const expectedDir = artStyle === 'style2' ? 'assets/cyber/' : 'assets/shonen/';
      for (const [p1Gender, p2Gender, p1Name, p2Name] of [
        ['m', 'f', '', ''],
        ['f', 'm', '', ''],
        ['m', 'm', 'Zakk', 'Zakk']
      ]) {
        ctx.state = {
          policy: { ...DEFAULT_POLICY, artStyle, playMode: 'dual' },
          p1Hero: 'blaze',
          p2Hero: 'frost',
          p1Gender,
          p2Gender,
          p1Name,
          p2Name,
          heroStats: {},
          wordbanks: [],
          roster: []
        };

        renderHeroGrid('hero-grid-p1', 1);
        renderHeroGrid('hero-grid-p2', 2);

        const p1Btns = els.get('hero-grid-p1').children;
        const p2Btns = els.get('hero-grid-p2').children;
        assert.equal(p1Btns.length, 6, `${artStyle} #hero-grid-p1 must render 6 hero options`);
        assert.equal(p2Btns.length, 6, `${artStyle} #hero-grid-p2 must render 6 hero options`);

        for (const [side, btns, g] of [[1, p1Btns, p1Gender], [2, p2Btns, p2Gender]]) {
          for (const btn of btns) {
            assert.match(btn.innerHTML, /<div class="hero-opt-art">\s*<svg\b/, `P${side} card must nest <svg> directly inside .hero-opt-art`);
            assert.ok(btn.innerHTML.includes(`${expectedDir}${btn.dataset.hero}_${g}.webp`), `P${side} ${btn.dataset.hero} must use canonical ${g} sprite`);
            assert.equal(/style="[^"]*transform\s*:/i.test(btn.innerHTML), false, `P${side} card must not emit inline transform overrides`);
          }
        }

        const p1StatsHtml = els.get('hero-stats-p1').innerHTML;
        const p2StatsHtml = els.get('hero-stats-p2').innerHTML;
        assert.match(p1StatsHtml, /class="hero-live-stage side-p1\b/, `P1 live preview must declare side-p1`);
        assert.match(p2StatsHtml, /class="hero-live-stage side-p2\b/, `P2 live preview must declare side-p2 (flipped by base.css scaleX(-1))`);
        assert.match(p1StatsHtml, /<span class="hero-live-art">\s*<svg\b/, 'P1 live preview must nest <svg> inside .hero-live-art');
        assert.match(p2StatsHtml, /<span class="hero-live-art">\s*<svg\b/, 'P2 live preview must nest <svg> inside .hero-live-art');
        assert.equal(/style="[^"]*transform\s*:/i.test(p1StatsHtml), false, 'P1 live preview must not emit inline transform overrides');
        assert.equal(/style="[^"]*transform\s*:/i.test(p2StatsHtml), false, 'P2 live preview must not emit inline transform overrides');
      }
    }
  });
});

test('setup UI: portrait viewBoxes stay M/F horizontally aligned so 1P/2P mirroring never shifts framing off-center', () => {
  for (const [label, assets] of [['style1', SHONEN_SPRITE_ASSETS], ['style2', CYBER_SPRITE_ASSETS]]) {
    for (const [heroId, cfg] of Object.entries(assets)) {
      const parseVb = (vb) => {
        const parts = String(vb || '').trim().split(/\s+/).map(Number);
        assert.equal(parts.length, 4, `${label} ${heroId} viewBox must have 4 numeric values`);
        assert.ok(parts.every(Number.isFinite), `${label} ${heroId} viewBox contains non-finite value`);
        const [x, y, w, h] = parts;
        assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 180 && y + h <= 180, `${label} ${heroId} viewBox out of 180x180 bounds: "${vb}"`);
        return { centerX: x + w / 2 };
      };
      const m = parseVb(cfg.portraitVbM);
      const f = parseVb(cfg.portraitVbF);
      assert.ok(
        Math.abs(m.centerX - f.centerX) <= 4,
        `${label} ${heroId} M/F portrait viewBox centerX drifted (${m.centerX} vs ${f.centerX})`
      );
    }

    for (const hero of getHeroes(label)) {
      for (const g of ['m', 'f']) {
        const svg = renderHeroPortraitSvg(hero, g);
        assert.equal(/transform\s*=|scaleX\(/i.test(svg), false, `${label} ${hero.id}(${g}) portrait SVG must not bake in horizontal transforms`);
      }
    }
  }
});

test('heroes copy: super names and battle quotes avoid mainland phrasing (代碼/視頻/屏幕/默認) and repetitive em-dashes', () => {
  const BANNED_MAINLAND_RE = /代碼|視頻|屏幕|默認|落地|質量|信息|軟件|硬件|網絡|無縫/;
  const texts = [];
  for (const h of HEROES) {
    texts.push([`HEROES.${h.id}.name`, h.name]);
    texts.push([`HEROES.${h.id}.superName`, h.superName]);
    if (h.superSub) texts.push([`HEROES.${h.id}.superSub`, h.superSub]);
  }
  for (const [id, meta] of Object.entries(CYBER_HERO_META)) {
    texts.push([`CYBER_HERO_META.${id}.name`, meta.name]);
    texts.push([`CYBER_HERO_META.${id}.superName`, meta.superName]);
    if (meta.superSub) texts.push([`CYBER_HERO_META.${id}.superSub`, meta.superSub]);
  }
  for (const [groupName, dict] of [
    ['HERO_WIN_QUOTES', HERO_WIN_QUOTES],
    ['HERO_WIN_QUOTES_CYBER', HERO_WIN_QUOTES_CYBER]
  ]) {
    for (const [id, quotes] of Object.entries(dict)) {
      quotes.forEach((q, idx) => texts.push([`${groupName}.${id}[${idx}]`, q]));
    }
  }
  for (const [id, q] of Object.entries(HERO_LOSE_QUOTES)) {
    texts.push([`HERO_LOSE_QUOTES.${id}`, q]);
  }

  assert.equal(CYBER_HERO_META.nova.superName, '星隕指令轟炸');
  for (const [label, text] of texts) {
    assert.equal(BANNED_MAINLAND_RE.test(text), false, `${label} must not contain mainland phrasing: ${text}`);
    assert.equal(/——/.test(text), false, `${label} must not use repetitive em-dash in short battle quotes/names: ${text}`);
  }
});

