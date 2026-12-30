import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  HEROES,
  CYBER_HERO_META,
  HERO_WIN_QUOTES,
  HERO_WIN_QUOTES_CYBER,
  HERO_LOSE_QUOTES,
  ONI_BOSS_HERO,
  SHONEN_TOWER_BOSS_HEROES,
  SHONEN_MOB_HEROES
} from '../../js/heroes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const readRepo = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const BANNED_CN_UI_TERMS = /(代碼|同屏|視頻|軟件|硬件|默認|反饋|數據庫|服務器|移動端)/;

test('heroes.js: all hero names, super names, and battle quotes use Taiwan phrasing without CN terms', () => {
  const heroStrings = [];
  for (const h of [...HEROES, ONI_BOSS_HERO, ...Object.values(SHONEN_TOWER_BOSS_HEROES), ...Object.values(SHONEN_MOB_HEROES)]) {
    heroStrings.push(h.name, h.short, h.superName, h.superSub);
  }
  for (const meta of Object.values(CYBER_HERO_META)) {
    heroStrings.push(meta.name, meta.short, meta.superName, meta.superSub);
  }
  for (const list of [...Object.values(HERO_WIN_QUOTES), ...Object.values(HERO_WIN_QUOTES_CYBER)]) {
    heroStrings.push(...list);
  }
  heroStrings.push(...Object.values(HERO_LOSE_QUOTES));

  for (const s of heroStrings) {
    if (!s) continue;
    assert.doesNotMatch(s, BANNED_CN_UI_TERMS, `Hero copy must not contain CN phrasing: "${s}"`);
  }

  assert.equal(CYBER_HERO_META.nova.superName, '星隕指令轟炸');
  assert.ok(
    HERO_WIN_QUOTES_CYBER.nova.some((q) => q.includes('星隕指令')),
    'Nova cyber quote should use 星隕指令 instead of 星隕代碼'
  );
});

test('heroes.js: victory quotes keep em-dash usage restrained (<=1 per theme group)', () => {
  const shonenDashes = Object.values(HERO_WIN_QUOTES).flat().filter((q) => q.includes('——')).length;
  const cyberDashes = Object.values(HERO_WIN_QUOTES_CYBER).flat().filter((q) => q.includes('——')).length;
  assert.ok(shonenDashes <= 1, `Expected <=1 em-dash in shonen win quotes, got ${shonenDashes}`);
  assert.ok(cyberDashes <= 1, `Expected <=1 em-dash in cyber win quotes, got ${cyberDashes}`);
});

test('battle-combat.js & battle-hud.js: combat floats and result copy use full-width Chinese punctuation and concrete phrasing', () => {
  const combatSrc = readRepo('js/battle-combat.js');
  assert.doesNotMatch(combatSrc, /(血!|奇蹟滿血!|滿血回復!)/, 'Combat heal floats must use full-width exclamation mark ！');
  assert.match(combatSrc, /再考暴擊 \+\$\{healed\}血！/);
  assert.match(combatSrc, /奇蹟滿血！/);
  assert.match(combatSrc, /滿血回復！/);

  const hudSrc = readRepo('js/battle-hud.js');
  assert.doesNotMatch(hudSrc, /無連擊 \(×0\)/, 'Result combo fallback must use full-width parentheses');
  assert.match(hudSrc, /無連擊（×0）/);
  assert.doesNotMatch(
    hudSrc,
    /(展現永不放棄的精神|每次練習都在變強|與自己過去的歷史成績相比，本局創下全新個人新高)/,
    'Result medal and record tips must stay concrete without generic AI filler'
  );
});

test('index.html & js/ui-core.js: user-facing HP pills and CSV export headers use full-width parentheses', () => {
  const indexHtml = readRepo('index.html');
  assert.doesNotMatch(indexHtml, /(閃電戰|標準戰|耐力戰) \(\d+ 血\)/);
  assert.match(indexHtml, /閃電戰（1000 血）/);
  assert.match(indexHtml, /標準戰（2000 血）/);
  assert.match(indexHtml, /耐力戰（3000 血）/);

  const uiCoreSrc = readRepo('js/ui-core.js');
  assert.doesNotMatch(uiCoreSrc, /常見錯字 \(英文\)/);
  assert.match(uiCoreSrc, /常見錯字（英文）/);
});

test('artbooks & dev diaries: cleaned AI-slop clichés and CN phrasing stay absent', () => {
  const artCyber = readRepo('artbook.html');
  assert.doesNotMatch(artCyber, /(極度搶眼|對稱雙璧|淬鍊出的|最具反差魅力的焦點|最令人過目不忘的亮點)/);

  const artShonen = readRepo('artbook-shonen.html');
  assert.doesNotMatch(artShonen, /(張力爆棚|霸氣爆棚|人氣爆棚|元氣雙璧|四代進化時間軸|4 代原創反鋼彈蛻變實錄|6 組真實美術抓蟲對比)/);
  assert.match(artShonen, /7 組真實美術抓蟲對比/);

  const skillDiary = readRepo('docs/ai-agent-skill-dev-diary.md');
  assert.doesNotMatch(skillDiary, /\*\*落地修正\*\*/);
});
