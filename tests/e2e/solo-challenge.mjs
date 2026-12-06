// Comprehensive deterministic E2E test suite for Solo Challenge Mode (單人闖關練習).
// Run: CHROME_PATH=/usr/bin/google-chrome node tests/e2e/solo-challenge.mjs
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_WORDBANKS } from '../../js/wordbanks.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const STORAGE_KEY = 'word_arena_tw_state_v1';
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

// Build exact en -> zh lookup map from wb-star-3 so later banks (e.g. moe-1200) don't overwrite meanings
const STAR3 = DEFAULT_WORDBANKS.find(w => w.id === 'wb-star-3');
const EN_TO_ZH = new Map();
for (const w of STAR3?.words || []) {
  if (w.en && w.zh) EN_TO_ZH.set(w.en.trim(), w.zh.trim());
}

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html');
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(0);
const BASE = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const failures = [];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function scenario(name, seedState, fn) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  if (seedState) {
    await page.addInitScript(([key, st]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, JSON.stringify({ defaultTimeVersion: 1, rosterVersion: 5, ...st }));
        sessionStorage.setItem('seeded', '1');
      }
    }, [STORAGE_KEY, seedState]);
  }
  const t0 = Date.now();
  try {
    await page.goto(BASE);
    await page.waitForSelector('#view-home:not(.hidden)', { timeout: 5000 });
    await fn(page);
  } catch (e) {
    errors.push('scenario failed: ' + e.message.split('\n')[0]);
  }
  const uniq = [...new Set(errors)];
  console.log(`${uniq.length ? '✗' : '✓'} ${name} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  uniq.forEach(e => console.log('    ' + e));
  if (uniq.length) failures.push(name);
  await page.close();
}

async function waitBattleActive(page) {
  await page.waitForSelector('#view-battle:not(.hidden)', { timeout: 5000 });
  await sleep(1400); // READY -> GO!! unlocks answers at 1060ms
}

// Find correct or wrong option index for current en2zh question on P1
async function pickOption(page, wantCorrect) {
  const prompt = (await page.textContent('#prompt-p1'))?.trim() || '';
  const targetZh = EN_TO_ZH.get(prompt);
  const opts = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#options-p1 .opt-btn')).map((btn, idx) => ({
      idx,
      disabled: btn.disabled || btn.classList.contains('opt-eliminated'),
      text: btn.querySelector('span:last-child')?.textContent?.trim() || ''
    }))
  );
  const match = opts.find(o => !o.disabled && (wantCorrect ? o.text === targetZh : o.text !== targetZh));
  if (!match) throw new Error(`could not find ${wantCorrect ? 'correct' : 'wrong'} option for prompt="${prompt}" (targetZh="${targetZh}")`);
  await page.locator(`#options-p1 .opt-btn[data-idx="${match.idx}"]`).click();
  return prompt;
}

async function waitQuestionReady(page, timeoutMs = 4000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await page.isVisible('#modal-result')) return 'result';
    const ready = await page.evaluate(() => {
      const deck = document.getElementById('quiz-deck');
      const ov = document.getElementById('countdown-overlay');
      const mem = document.getElementById('memory-card-p1');
      const hasAnswered = !!document.querySelector('#options-p1 .opt-btn.correct, #options-p1 .opt-btn.wrong');
      return !deck?.classList.contains('super-frozen')
        && ov?.classList.contains('hidden')
        && mem?.classList.contains('hidden')
        && !hasAnswered
        && document.querySelectorAll('#options-p1 .opt-btn').length === 4;
    });
    if (ready) return 'ready';
    await sleep(100);
  }
  return 'timeout';
}

await scenario('Setup UI: solo sub-mode toggle, independent soloTimeLimit, 3-stage preview & weak-words bank', {
  policy: { playMode: 'dual', timeLimit: 10, soloTimeLimit: 0 },
  weakWords: {
    apple: { zh: '蘋果', count: 5 },
    banana: { zh: '香蕉', count: 4 },
    cat: { zh: '貓', count: 3 },
    dog: { zh: '狗', count: 2 }
  }
}, async (page) => {
  await page.click('#btn-start-setup');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });

  // Switch to 單人 -> should default to 闖關練習 with 不限時 and hide 2P picker
  await page.click('#setup-playmode .pill[data-val="solo"]');
  await sleep(150);
  const setupCheck = await page.evaluate(() => ({
    soloWrapVisible: !document.getElementById('setup-solomode-wrap')?.classList.contains('hidden'),
    soloActive: document.querySelector('#setup-solomode .pill[data-val="solo"]')?.classList.contains('active'),
    timeActive: document.querySelector('#setup-time .pill.active')?.dataset.val,
    routeRows: document.querySelectorAll('#solo-route-preview .solo-stage-row').length,
    p2PickerHidden: document.getElementById('p2-picker-body')?.classList.contains('hidden'),
    splitBtnHidden: document.getElementById('btn-split-wb')?.classList.contains('hidden'),
    hasWeakBank: !!document.querySelector('#setup-wb-list .wb-weak-item')
  }));
  if (!setupCheck.soloWrapVisible || !setupCheck.soloActive || setupCheck.timeActive !== '0'
      || setupCheck.routeRows !== 3 || !setupCheck.p2PickerHidden || !setupCheck.splitBtnHidden || !setupCheck.hasWeakBank) {
    throw new Error(`unexpected solo setup state: ${JSON.stringify(setupCheck)}`);
  }

  // Change soloTimeLimit to 15s and verify PvP timeLimit remains 10s
  await page.click('#setup-time .pill[data-val="15"]');
  await page.click('#setup-playmode .pill[data-val="pvp"]');
  await sleep(100);
  const pvpTime = await page.evaluate(() => document.querySelector('#setup-time .pill.active')?.dataset.val);
  if (pvpTime !== '10') throw new Error(`PvP timeLimit polluted by soloTimeLimit: got ${pvpTime}`);

  // Switch back to solo, select only weak-words bank and launch!
  await page.click('#setup-playmode .pill[data-val="solo"]');
  await sleep(100);
  await page.click('#btn-wb-clear');
  await page.click('#setup-wb-list .wb-weak-item');
  await page.click('#btn-launch-battle');
  await waitBattleActive(page);
  const prompt = (await page.textContent('#prompt-p1'))?.trim();
  if (!['apple', 'banana', 'cat', 'dog'].includes(prompt)) {
    throw new Error(`expected weak-bank prompt, got "${prompt}"`);
  }
});

await scenario('Full 3-stage gauntlet: hint [H], memory card + pause, super KO stage advance, boss break & full clear', {
  policy: { playMode: 'solo', qType: 'en2zh', maxHp: 1000, soloTimeLimit: 0, wrongReview: true, autoTts: false },
  selectedWbIds: ['wb-star-3']
}, async (page) => {
  await page.click('#btn-quick-ai');
  await waitBattleActive(page);

  // Check HUD hides unused P2 status row & shows Stage 1/3
  const hudInit = await page.evaluate(() => ({
    badge: document.getElementById('hud-mode-badge')?.textContent?.trim(),
    p2StatusVis: getComputedStyle(document.querySelector('#view-battle .hud-side.p2 .hud-status-row')).visibility,
    p1Hp: document.getElementById('hp-text-p1')?.textContent
  }));
  if (!hudInit.badge?.includes('第 1/3 關') || hudInit.p2StatusVis !== 'hidden') {
    throw new Error(`unexpected solo HUD init: ${JSON.stringify(hudInit)}`);
  }

  // Press keyboard H for 50/50 hint -> eliminates 2 wrong options
  await page.keyboard.press('h');
  await sleep(120);
  const elim = await page.locator('#options-p1 .opt-btn.opt-eliminated').count();
  if (elim !== 2) throw new Error(`expected 2 eliminated options after pressing H, got ${elim}`);

  // Intentionally answer WRONG -> enemy counterattack + interactive memory card holds & survives pause/resume
  await pickOption(page, false);
  await page.waitForSelector('#btn-mem-next', { timeout: 2500 });
  const hpAfterCounter = await page.textContent('#hp-text-p1');
  if (hpAfterCounter === hudInit.p1Hp) throw new Error('expected enemy counterattack to damage P1 on wrong answer');

  // Pause & resume while memory card is open
  await page.click('#btn-battle-pause');
  await page.waitForSelector('#modal-pause:not(.hidden)', { timeout: 2000 });
  await sleep(300);
  await page.click('#btn-resume');
  await sleep(300);
  if (!(await page.isVisible('#btn-mem-next'))) {
    throw new Error('memory card vanished unexpectedly after pause/resume');
  }
  await page.keyboard.press('Enter');
  await sleep(250);

  // Now answer correctly all the way through Stage 1 -> Stage 2 -> Stage 3 Boss!
  let sawStage2 = false;
  let sawStage3 = false;
  let sawBossCharge = false;
  let firedSuper = false;
  const end = Date.now() + 75000;
  while (Date.now() < end) {
    const state = await waitQuestionReady(page, 4000);
    if (state === 'result') break;
    if (state === 'timeout') continue;

    const badge = (await page.textContent('#hud-mode-badge')) || '';
    if (badge.includes('第 2/3 關')) {
      if (!sawStage2) {
        sawStage2 = true;
        const hintTxt = await page.textContent('#btn-solo-hint');
        if (!hintTxt?.includes('×2')) throw new Error(`expected hints refreshed to ×2 on Stage 2, got ${hintTxt}`);
      }
    }
    if (badge.includes('第 3/3 關')) {
      sawStage3 = true;
      if (await page.isVisible('#boss-charge-p1')) sawBossCharge = true;
    }

    // Fire super attack once when ready to verify Super KO transitions cleanly without getting stuck frozen
    if (!firedSuper && await page.isVisible('#super-dock-p1')) {
      firedSuper = true;
      await page.click('#btn-super-atk-p1');
      await sleep(1700);
      continue;
    }

    await pickOption(page, true);
    await sleep(320);
  }

  await page.waitForSelector('#modal-result:not(.hidden)', { timeout: 5000 });
  const resHeadline = (await page.textContent('#res-headline')) || '';
  const superDockHidden = await page.evaluate(() => document.getElementById('super-dock-p1')?.classList.contains('hidden'));
  const soloRec = await page.evaluate(() => JSON.parse(localStorage.getItem('word_arena_tw_state_v1') || '{}').soloRecord);
  if (!sawStage2 || !sawStage3) throw new Error(`did not progress through all 3 stages: s2=${sawStage2}, s3=${sawStage3}`);
  if (!sawBossCharge) throw new Error('expected Stage 3 Boss Charge pill (#boss-charge-p1) to appear');
  if (!resHeadline.includes('3 關全破')) throw new Error(`expected 3-stage clear headline, got "${resHeadline}"`);
  if (!superDockHidden) throw new Error('super-dock-p1 remained visible above result modal after KO');
  if (!soloRec || soloRec.clears < 1 || soloRec.bestStage !== 3 || soloRec.wordsReviewed < 5) {
    throw new Error(`unexpected soloRecord after clear: ${JSON.stringify(soloRec)}`);
  }
});

await scenario('Stage 2 defeat -> Retry Current Stage & Wrong-Word Drill clear', {
  policy: { playMode: 'solo', qType: 'en2zh', maxHp: 1000, soloTimeLimit: 0, wrongReview: false, shieldEnabled: false, autoTts: false },
  selectedWbIds: ['wb-star-3']
}, async (page) => {
  await page.click('#btn-quick-ai');
  // Immediately check READY timer text does NOT flash "10.0s"
  await page.waitForSelector('#view-battle:not(.hidden)', { timeout: 5000 });
  const readyTimer = (await page.textContent('#timer-text-p1'))?.trim();
  if (readyTimer !== '不限時') throw new Error(`timer flashed "${readyTimer}" during READY instead of 不限時`);
  await sleep(1400);

  // Beat Stage 1 quickly
  for (let i = 0; i < 15; i++) {
    const st = await waitQuestionReady(page, 4000);
    if (st !== 'ready') continue;
    const badge = (await page.textContent('#hud-mode-badge')) || '';
    if (badge.includes('第 2/3 關')) break;
    await pickOption(page, true);
    await sleep(300);
  }
  const badgeAt2 = (await page.textContent('#hud-mode-badge')) || '';
  if (!badgeAt2.includes('第 2/3 關')) throw new Error(`failed to reach Stage 2: badge="${badgeAt2}"`);

  // Deliberately miss on Stage 2 until defeated
  for (let i = 0; i < 12; i++) {
    if (await page.isVisible('#modal-result')) break;
    if (await page.isVisible('#btn-mem-next')) {
      await page.click('#btn-mem-next');
      await sleep(220);
      continue;
    }
    const st = await waitQuestionReady(page, 3000);
    if (st === 'result') break;
    if (st === 'ready') {
      await pickOption(page, false);
      await sleep(300);
    }
  }
  await page.waitForSelector('#modal-result:not(.hidden)', { timeout: 5000 });
  // Regression check: KO banner must not duplicate enemy hero name
  const koSub = (await page.textContent('#ko-banner-sub')) || '';
  if (/(\S{2,})\s*·\s*\1/.test(koSub)) {
    throw new Error(`KO banner duplicated fighter name: "${koSub}"`);
  }
  if (!(await page.isVisible('#btn-solo-retry-stage')) || !(await page.isVisible('#btn-solo-drill-wrong'))) {
    throw new Error('expected both Retry Current Stage and Drill Wrong buttons on Stage 2 defeat');
  }

  // Click Retry Current Stage -> must start directly at Stage 2/3 with full HP & preserved practiced count
  await page.click('#btn-solo-retry-stage');
  await waitBattleActive(page);
  const retryBadge = (await page.textContent('#hud-mode-badge')) || '';
  const retryLabel = (await page.textContent('#qlabel-p1')) || '';
  if (!retryBadge.includes('第 2/3 關') || !retryLabel.includes('已練')) {
    throw new Error(`unexpected retry-stage state: badge="${retryBadge}", label="${retryLabel}"`);
  }

  // Lose once more to test Wrong-Word Drill button
  for (let i = 0; i < 12; i++) {
    if (await page.isVisible('#modal-result')) break;
    if (await page.isVisible('#btn-mem-next')) {
      await page.click('#btn-mem-next');
      await sleep(220);
      continue;
    }
    const st = await waitQuestionReady(page, 3000);
    if (st === 'result') break;
    if (st === 'ready') {
      await pickOption(page, false);
      await sleep(300);
    }
  }
  await page.waitForSelector('#modal-result:not(.hidden)', { timeout: 5000 });
  await page.click('#btn-solo-drill-wrong');
  await waitBattleActive(page);
  const drillBadge = (await page.textContent('#hud-mode-badge')) || '';
  if (!drillBadge.includes('錯題特訓')) {
    throw new Error(`expected drill mode badge, got "${drillBadge}"`);
  }

  // Answer all drill words correctly -> must win with drill clear headline
  for (let i = 0; i < 20; i++) {
    const st = await waitQuestionReady(page, 4000);
    if (st === 'result') break;
    if (st === 'ready') {
      await pickOption(page, true);
      await sleep(300);
    }
  }
  await page.waitForSelector('#modal-result:not(.hidden)', { timeout: 5000 });
  const drillRes = (await page.textContent('#res-headline')) || '';
  const drillSuperHidden = await page.evaluate(() => document.getElementById('super-dock-p1')?.classList.contains('hidden'));
  if (!drillRes.includes('錯題特訓全清')) {
    throw new Error(`expected drill victory headline, got "${drillRes}"`);
  }
  if (!drillSuperHidden) throw new Error('super-dock-p1 stayed visible above drill result modal');
});

await scenario('Style 2 Cyber + Daylight contrast + Dynamic math/clock subject badge in Solo Challenge', {
  policy: { playMode: 'solo', artStyle: 'style2', daylight: true, soloTimeLimit: 0, autoTts: false },
  selectedWbIds: ['wb-math-k', 'wb-clock-k']
}, async (page) => {
  await page.click('#btn-quick-ai');
  await waitBattleActive(page);

  const check = await page.evaluate(() => {
    const opt = document.querySelector('#options-p1 .opt-btn');
    const style = opt ? getComputedStyle(opt) : null;
    return {
      badge: document.getElementById('hud-mode-badge')?.textContent?.trim(),
      optBg: style?.backgroundColor,
      optColor: style?.color
    };
  });
  if (!check.badge?.includes('數學／時鐘') || check.badge?.includes('英→中')) {
    throw new Error(`unexpected dynamic subject badge: "${check.badge}"`);
  }
  if (check.optBg !== 'rgb(255, 255, 255)' || check.optColor !== 'rgb(9, 13, 22)') {
    throw new Error(`Cyber + Daylight option contrast broken: bg=${check.optBg}, color=${check.optColor}`);
  }

  for (let i = 0; i < 6; i++) {
    if (await page.isVisible('#btn-mem-next')) {
      await page.click('#btn-mem-next');
      await sleep(220);
      continue;
    }
    const btns = page.locator('#options-p1 .opt-btn');
    if (await btns.count() === 4) {
      await btns.nth(i % 4).click();
      await sleep(320);
    }
  }
});

await scenario('Regression: cross-stage super energy resets to 0 without carryover into Stage 2', {
  policy: { playMode: 'solo', qType: 'en2zh', maxHp: 2000, superReq: 2, soloTimeLimit: 0, wrongReview: false, autoTts: false },
  selectedWbIds: ['wb-star-3']
}, async (page) => {
  await page.click('#btn-quick-ai');
  await waitBattleActive(page);

  let sawFullSuperOnStage1 = false;
  let checkedDuringTransition = false;
  let reachedStage2 = false;

  const end = Date.now() + 25000;
  while (Date.now() < end) {
    const transitionState = await page.evaluate(() => {
      const ov = document.getElementById('countdown-overlay');
      const ovVisible = !!ov && !ov.classList.contains('hidden');
      const ovText = ov?.textContent || '';
      const dockHidden = !!document.getElementById('super-dock-p1')?.classList.contains('hidden');
      const filledGems = document.querySelectorAll('#energy-p1 .energy-gem.filled-p1').length;
      return { ovVisible, ovText, dockHidden, filledGems };
    });

    if (transitionState.ovVisible && transitionState.ovText.includes('第 1 關突破')) {
      checkedDuringTransition = true;
      if (!transitionState.dockHidden) {
        throw new Error('super-dock-p1 remained visible during Stage 1 -> Stage 2 transition');
      }
      if (transitionState.filledGems !== 0) {
        throw new Error(`expected 0 filled energy gems during transition, got ${transitionState.filledGems}`);
      }
      await sleep(120);
      continue;
    }

    const st = await waitQuestionReady(page, 2500);
    if (st === 'result') throw new Error('match ended unexpectedly before reaching Stage 2');
    if (st === 'timeout') continue;

    const badge = (await page.textContent('#hud-mode-badge')) || '';
    if (badge.includes('第 2/3 關')) {
      reachedStage2 = true;
      break;
    }

    const s1Super = await page.evaluate(() => ({
      dockVisible: !document.getElementById('super-dock-p1')?.classList.contains('hidden'),
      filledGems: document.querySelectorAll('#energy-p1 .energy-gem.filled-p1').length
    }));
    if (s1Super.dockVisible && s1Super.filledGems >= 2) {
      sawFullSuperOnStage1 = true;
    }

    // Defeat Stage 1 without firing super so full energy would carry over if regression occurred
    await pickOption(page, true);
    await sleep(180);
  }

  if (!sawFullSuperOnStage1) {
    throw new Error('expected P1 to reach full super energy (#super-dock-p1 visible) on Stage 1 before KO');
  }
  if (!checkedDuringTransition) {
    throw new Error('did not observe Stage 1 -> Stage 2 transition overlay to verify super dock hiding');
  }
  if (!reachedStage2) {
    throw new Error('failed to reach Stage 2');
  }

  // On Stage 2 entry: energy must be 0, super dock hidden, and pressing Q/Space cannot fire super
  const s2Before = await page.evaluate(() => ({
    dockHidden: !!document.getElementById('super-dock-p1')?.classList.contains('hidden'),
    filledGems: document.querySelectorAll('#energy-p1 .energy-gem.filled-p1').length,
    p2HpText: document.getElementById('hp-text-p2')?.textContent?.trim() || ''
  }));
  if (!s2Before.dockHidden || s2Before.filledGems !== 0) {
    throw new Error(`leftover super carried over into Stage 2: ${JSON.stringify(s2Before)}`);
  }

  await page.keyboard.press('q');
  await page.keyboard.press(' ');
  await sleep(300);

  const s2After = await page.evaluate(() => ({
    dockHidden: !!document.getElementById('super-dock-p1')?.classList.contains('hidden'),
    cutinShown: !!document.getElementById('cutin-banner')?.classList.contains('show'),
    p2HpText: document.getElementById('hp-text-p2')?.textContent?.trim() || ''
  }));
  if (!s2After.dockHidden || s2After.cutinShown || s2After.p2HpText !== s2Before.p2HpText) {
    throw new Error(`super move fired unexpectedly on Stage 2 entry: before=${JSON.stringify(s2Before)}, after=${JSON.stringify(s2After)}`);
  }
});

await browser.close();
server.close();
if (failures.length) {
  console.error(`\n${failures.length} solo challenge scenario(s) failed`);
  process.exit(1);
}
console.log('\nall solo challenge scenarios passed');
