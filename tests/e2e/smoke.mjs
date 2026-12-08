// End-to-end smoke test: drives the real app in headless Chrome and fails on any uncaught page error.
// Run: npm run test:e2e   (set CHROME_PATH to use a system Chrome instead of Playwright's Chromium)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const STORAGE_KEY = 'word_arena_tw_state_v1';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };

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

async function scenario(name, policy, fn) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  if (policy) {
    await page.addInitScript(([key, pol]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, JSON.stringify({ defaultTimeVersion: 1, rosterVersion: 5, policy: pol }));
        sessionStorage.setItem('seeded', '1');
      }
    }, [STORAGE_KEY, policy]);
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

async function waitForBattle(page) {
  await page.waitForSelector('#view-battle:not(.hidden)', { timeout: 5000 });
  await sleep(4500); // countdown
}

async function mashUntilResult(page, keys, superKey, maxMs = 120000) {
  const end = Date.now() + maxMs;
  for (let i = 0; Date.now() < end; i++) {
    await page.keyboard.press(keys[i % keys.length]);
    if (superKey && i % 6 === 0) await page.keyboard.press(superKey);
    await sleep(200);
    if (await page.isVisible('#modal-result')) return;
  }
  throw new Error('result modal never appeared');
}

await scenario('teacher view renders all tabs', null, async (page) => {
  await page.click('#btn-open-teacher');
  await page.waitForSelector('#view-teacher:not(.hidden)', { timeout: 5000 });
  for (const tab of await page.$$('#view-teacher [data-tab]')) {
    await tab.click();
    await sleep(150);
  }
});

await scenario('Solo challenge: wide deck, no idle attacks, 50/50 hint, memory card hold, stage clear & result', { maxHp: 1000, soloTimeLimit: 0 }, async (page) => {
  await page.click('#btn-quick-ai');
  await waitForBattle(page);

  // Verify single-column wide deck & unlimited timer
  const initCheck = await page.evaluate(() => ({
    isSoloDeck: document.getElementById('quiz-deck')?.classList.contains('solo-mode'),
    p2Hidden: getComputedStyle(document.getElementById('quiz-side-p2')).display === 'none',
    timerText: document.getElementById('timer-text-p1')?.textContent?.trim(),
    p1Hp: document.getElementById('hp-text-p1')?.textContent
  }));
  if (!initCheck.isSoloDeck || !initCheck.p2Hidden || initCheck.timerText !== '不限時') {
    throw new Error(`unexpected solo init state: ${JSON.stringify(initCheck)}`);
  }

  // Wait 3.5s idle: opponent must NOT auto-attack in player-paced solo challenge
  await sleep(3500);
  const hpAfterIdle = await page.textContent('#hp-text-p1');
  if (hpAfterIdle !== initCheck.p1Hp) {
    throw new Error(`solo opponent attacked while idle: ${initCheck.p1Hp} -> ${hpAfterIdle}`);
  }

  // Use 50/50 hint button -> eliminates exactly 2 wrong options
  await page.click('#btn-solo-hint');
  await sleep(150);
  const elimCount = await page.locator('#options-p1 .opt-btn.opt-eliminated').count();
  const hintLabel = await page.textContent('#btn-solo-hint');
  if (elimCount !== 2 || !hintLabel.includes('×1')) {
    throw new Error(`unexpected hint state: elim=${elimCount}, label=${hintLabel}`);
  }

  // Click a guaranteed wrong option (or keep clicking until memory card appears) to verify interactive memory card
  const buttons = page.locator('#options-p1 .opt-btn:not(.opt-eliminated)');
  let sawMemoryCard = false;
  for (let tries = 0; tries < 6 && !sawMemoryCard; tries++) {
    const count = await buttons.count();
    await buttons.nth(tries % Math.max(1, count)).click();
    await sleep(350);
    if (await page.isVisible('#btn-mem-next')) {
      sawMemoryCard = true;
      break;
    }
  }
  if (sawMemoryCard) {
    // Wait 1.5s to confirm memory card does NOT auto-dismiss after 1s
    await sleep(1500);
    if (!(await page.isVisible('#btn-mem-next'))) {
      throw new Error('solo memory card auto-dismissed instead of waiting for confirmation');
    }
    await page.click('#btn-mem-next');
    await sleep(250);
    if (await page.isVisible('#btn-mem-next')) {
      throw new Error('solo memory card failed to dismiss after clicking Next');
    }
  }

  // Play through until either win or defeat result modal appears
  const end = Date.now() + 90000;
  for (let i = 0; Date.now() < end; i++) {
    if (await page.isVisible('#modal-result')) break;
    if (await page.isVisible('#btn-mem-next')) {
      await page.keyboard.press('Enter');
      await sleep(180);
      continue;
    }
    await page.keyboard.press(['a', 's', 'd', 'f'][i % 4]);
    if (i % 5 === 0) await page.keyboard.press('q');
    await sleep(180);
  }
  if (!(await page.isVisible('#modal-result'))) {
    throw new Error('solo challenge result modal never appeared');
  }
  const hasSoloGrid = await page.evaluate(() => document.getElementById('res-grid')?.classList.contains('solo-result-grid'));
  if (!hasSoloGrid) throw new Error('expected solo-result-grid on solo result modal');
});

await scenario('AI battle: timeout, pause/resume, super, KO, rematch', { playMode: 'ai', timeLimit: 5, maxHp: 1000, aiLevel: 'easy', wrongRule: 'hurt_self' }, async (page) => {
  await page.click('#btn-start-setup');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });
  await page.click('#btn-launch-battle');
  await waitForBattle(page);
  await sleep(6000); // let the 5s question timer expire (timeout path)
  await page.click('#btn-battle-pause');
  await page.waitForSelector('#modal-pause:not(.hidden)', { timeout: 3000 });
  await sleep(500);
  await page.click('#btn-resume');
  await mashUntilResult(page, ['a', 's', 'd', 'f'], 'q');
  await page.click('#btn-rematch');
  await waitForBattle(page);
  await page.keyboard.press('a');
  await sleep(1000);
});

await scenario('two-player battle on one keyboard', { playMode: 'dual', timeLimit: 5 }, async (page) => {
  await page.click('#btn-start-setup');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });
  await page.click('#btn-launch-battle');
  await waitForBattle(page);
  const facingErr = await page.evaluate(() => {
    const netScaleX = (sel) => {
      let el = document.querySelector(sel);
      if (!el) return null;
      let sx = 1;
      while (el && el !== document.body) {
        const tf = getComputedStyle(el).transform;
        if (tf && tf !== 'none') sx *= Math.sign(new DOMMatrix(tf).a) || 1;
        el = el.parentElement;
      }
      return sx;
    };
    const states = [
      ['idle', []], ['attacking', ['attacking']], ['super-attacking', ['super-attacking']],
      ['anim-dash', ['attacking', 'anim-dash']], ['anim-blink', ['attacking', 'anim-blink']],
      ['anim-slam', ['attacking', 'anim-slam']], ['anim-slide', ['attacking', 'anim-slide']],
      ['anim-aerial', ['attacking', 'anim-aerial']], ['anim-hover', ['attacking', 'anim-hover']],
      ['hurt', ['hurt']], ['healing', ['healing']], ['ko', ['ko']]
    ];
    const f1 = document.getElementById('fighter-p1');
    const f2 = document.getElementById('fighter-p2');
    const base1 = f1.className;
    const base2 = f2.className;
    const bad = [];
    for (const [name, cls] of states) {
      f1.className = base1 + (cls.length ? ' ' + cls.join(' ') : '');
      f2.className = base2 + (cls.length ? ' ' + cls.join(' ') : '');
      const p1 = netScaleX('#fighter-svg-p1 svg');
      const p2 = netScaleX('#fighter-svg-p2 svg');
      if (p1 !== 1 || p2 !== -1) bad.push(`${name}(p1=${p1},p2=${p2})`);
    }
    f1.className = base1;
    f2.className = base2;
    return bad.join(', ');
  });
  if (facingErr) {
    throw new Error(`unexpected fighter facing across action states: ${facingErr}`);
  }
  const end = Date.now() + 15000;
  for (let i = 0; Date.now() < end; i++) {
    await page.keyboard.press('asdf'[i % 4]);
    await page.keyboard.press('jkl;'[(i + 1) % 4]);
    await sleep(250);
  }
});

await scenario('two-player turn mode: super-dock turn gating, off-turn key guard, bonus-action super & handoff', { playMode: 'turn', qType: 'en2zh', timeLimit: 10, maxHp: 2000, superReq: 3, autoTts: false }, async (page) => {
  const { DEFAULT_WORDBANKS } = await import('../../js/wordbanks.js');
  const star3 = DEFAULT_WORDBANKS.find(w => w.id === 'wb-star-3');
  const enToZh = Object.fromEntries((star3?.words || []).map(w => [w.en.trim(), w.zh.trim()]));

  const clickCorrect = async (side) => {
    const idx = await page.evaluate(([s, dict]) => {
      const prompt = document.getElementById(`prompt-p${s}`)?.textContent?.trim() || '';
      const target = dict[prompt];
      const btns = [...document.querySelectorAll(`#options-p${s} .opt-btn`)];
      const match = btns.findIndex(b => b.querySelector('span:last-child')?.textContent?.trim() === target);
      return match >= 0 ? match : 0;
    }, [side, enToZh]);
    await page.locator(`#options-p${side} .opt-btn[data-idx="${idx}"]`).click();
  };

  await page.click('#btn-start-setup');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });
  await page.click('#btn-launch-battle');
  await waitForBattle(page);

  // Initial turn belongs to P1
  const initTurn = await page.evaluate(() => ({
    p1Active: document.getElementById('quiz-side-p1')?.classList.contains('turn-active'),
    p1Wait: document.getElementById('quiz-side-p1')?.classList.contains('turn-wait'),
    p2Wait: document.getElementById('quiz-side-p2')?.classList.contains('turn-wait'),
    dock1Hidden: document.getElementById('super-dock-p1')?.classList.contains('hidden')
  }));
  if (!initTurn.p1Active || initTurn.p1Wait || !initTurn.p2Wait || !initTurn.dock1Hidden) {
    throw new Error(`unexpected turn init state: ${JSON.stringify(initTurn)}`);
  }

  // Play 4 alternating turns -> both reach 2/3 energy, then P1 answers 3rd right -> fills 3/3!
  await clickCorrect(1); await sleep(320);
  await clickCorrect(2); await sleep(320);
  await clickCorrect(1); await sleep(320);
  await clickCorrect(2); await sleep(320);
  await clickCorrect(1); await sleep(320);

  // Now it is P2's turn: P1 has full energy (3/3), so P1's super dock MUST remain hidden while off-turn
  const afterP1Full = await page.evaluate(() => ({
    p1Wait: document.getElementById('quiz-side-p1')?.classList.contains('turn-wait'),
    p2Active: document.getElementById('quiz-side-p2')?.classList.contains('turn-active'),
    dock1Hidden: document.getElementById('super-dock-p1')?.classList.contains('hidden'),
    p2Hp: document.getElementById('hp-text-p2')?.textContent
  }));
  if (!afterP1Full.p1Wait || !afterP1Full.p2Active || !afterP1Full.dock1Hidden) {
    throw new Error(`off-turn super dock leaked or turn failed to switch: ${JSON.stringify(afterP1Full)}`);
  }

  // Off-turn keyboard Q by P1 must NOT freeze deck or steal P2's turn
  await page.keyboard.press('q');
  await sleep(180);
  const afterOffTurnQ = await page.evaluate(() => ({
    frozen: document.getElementById('quiz-deck')?.classList.contains('super-frozen'),
    p2Active: document.getElementById('quiz-side-p2')?.classList.contains('turn-active')
  }));
  if (afterOffTurnQ.frozen || !afterOffTurnQ.p2Active) {
    throw new Error(`off-turn keyboard super stole P2 turn: ${JSON.stringify(afterOffTurnQ)}`);
  }

  // P2 answers -> turn returns to P1 -> P1's super dock MUST now appear (while P2's full-energy dock stays hidden!)
  await clickCorrect(2); await sleep(320);
  const p1TurnWithSuper = await page.evaluate(() => ({
    p1Active: document.getElementById('quiz-side-p1')?.classList.contains('turn-active'),
    dock1Hidden: document.getElementById('super-dock-p1')?.classList.contains('hidden'),
    dock2Hidden: document.getElementById('super-dock-p2')?.classList.contains('hidden'),
    p2HpBefore: document.getElementById('hp-text-p2')?.textContent
  }));
  if (!p1TurnWithSuper.p1Active || p1TurnWithSuper.dock1Hidden || !p1TurnWithSuper.dock2Hidden) {
    throw new Error(`super dock failed turn gating on return to P1: ${JSON.stringify(p1TurnWithSuper)}`);
  }

  // P1 taps Attack Super -> freezes, deals damage, unfreezes with P1 still active (bonus action)
  await page.click('#btn-super-atk-p1');
  await sleep(200);
  const duringSuper = await page.evaluate(() => document.getElementById('quiz-deck')?.classList.contains('super-frozen'));
  if (!duringSuper) throw new Error('expected super-frozen during P1 ultimate');

  await sleep(1700);
  const afterSuper = await page.evaluate(() => ({
    frozen: document.getElementById('quiz-deck')?.classList.contains('super-frozen'),
    p1Active: document.getElementById('quiz-side-p1')?.classList.contains('turn-active'),
    dock1Hidden: document.getElementById('super-dock-p1')?.classList.contains('hidden'),
    p2HpAfter: document.getElementById('hp-text-p2')?.textContent
  }));
  if (afterSuper.frozen || !afterSuper.p1Active || !afterSuper.dock1Hidden || afterSuper.p2HpAfter === p1TurnWithSuper.p2HpBefore) {
    throw new Error(`post-super resumption broken: ${JSON.stringify(afterSuper)}`);
  }

  // P1 answers -> turn hands off cleanly to P2, whose super dock now appears & works!
  await clickCorrect(1); await sleep(320);
  const p2TurnAfter = await page.evaluate(() => ({
    p2Active: document.getElementById('quiz-side-p2')?.classList.contains('turn-active'),
    p1Wait: document.getElementById('quiz-side-p1')?.classList.contains('turn-wait'),
    dock2Hidden: document.getElementById('super-dock-p2')?.classList.contains('hidden')
  }));
  if (!p2TurnAfter.p2Active || !p2TurnAfter.p1Wait || p2TurnAfter.dock2Hidden) {
    throw new Error(`turn handoff to P2 with ready super failed: ${JSON.stringify(p2TurnAfter)}`);
  }
  await clickCorrect(2); await sleep(320);
  const backToP1 = await page.evaluate(() => document.getElementById('quiz-side-p1')?.classList.contains('turn-active'));
  if (!backToP1) throw new Error('turn failed to return cleanly to P1 after P2 answered');
});

await scenario('listening quiz modes: listen (聽音選中) and listen2en (聽音選英)', { playMode: 'solo', soloTimeLimit: 0, maxHp: 1000 }, async (page) => {
  await page.click('#btn-start-setup');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });

  // Verify setup pill labels
  const pillLabels = await page.evaluate(() => ({
    listen: document.querySelector('#setup-qtype .pill[data-val="listen"]')?.textContent?.trim(),
    listen2en: document.querySelector('#setup-qtype .pill[data-val="listen2en"]')?.textContent?.trim()
  }));
  if (pillLabels.listen !== '聽音選中' || pillLabels.listen2en !== '聽音選英') {
    throw new Error(`unexpected listening pill labels: ${JSON.stringify(pillLabels)}`);
  }

  // 1) Test 聽音選中 (listen): HUD badge 聽音→中, prompt 🎧 聽發音選中文, Chinese options
  await page.click('#setup-qtype .pill[data-val="listen"]');
  await page.click('#btn-launch-battle');
  await waitForBattle(page);
  const listenState = await page.evaluate(() => ({
    badge: document.getElementById('hud-mode-badge')?.textContent?.trim(),
    prompt: document.getElementById('prompt-p1')?.textContent?.trim(),
    speakVisible: !document.getElementById('speak-p1')?.classList.contains('hidden'),
    opts: [...document.querySelectorAll('#options-p1 .opt-btn span:last-child')].map(el => el.textContent.trim())
  }));
  if (
    !listenState.badge?.includes('聽音→中')
    || listenState.prompt !== '🎧 聽發音選中文'
    || !listenState.speakVisible
    || listenState.opts.length !== 4
    || !listenState.opts.every(t => /[\u4e00-\u9fff]/.test(t))
  ) {
    throw new Error(`unexpected listen (zh) battle state: ${JSON.stringify(listenState)}`);
  }

  // Return to setup via pause modal
  await page.click('#btn-battle-pause');
  await page.waitForSelector('#modal-pause:not(.hidden)', { timeout: 3000 });
  await page.click('#btn-quit-battle');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });

  // 2) Test 聽音選英 (listen2en): HUD badge 聽音→英, prompt 🎧 聽發音選英文, English options
  await page.click('#setup-qtype .pill[data-val="listen2en"]');
  await page.click('#btn-launch-battle');
  await waitForBattle(page);
  const listenEnState = await page.evaluate(() => ({
    badge: document.getElementById('hud-mode-badge')?.textContent?.trim(),
    prompt: document.getElementById('prompt-p1')?.textContent?.trim(),
    speakVisible: !document.getElementById('speak-p1')?.classList.contains('hidden'),
    opts: [...document.querySelectorAll('#options-p1 .opt-btn span:last-child')].map(el => el.textContent.trim())
  }));
  if (
    !listenEnState.badge?.includes('聽音→英')
    || listenEnState.prompt !== '🎧 聽發音選英文'
    || !listenEnState.speakVisible
    || listenEnState.opts.length !== 4
    || !listenEnState.opts.every(t => /^[A-Za-z][A-Za-z\s'-]*$/.test(t))
  ) {
    throw new Error(`unexpected listen2en battle state: ${JSON.stringify(listenEnState)}`);
  }
  await page.keyboard.press('a');
  await sleep(300);

  // 3) Test picture wordbank (wb-k-pic) under listen2en: should still show English word buttons (not emojis)
  await page.click('#btn-battle-pause');
  await page.waitForSelector('#modal-pause:not(.hidden)', { timeout: 3000 });
  await page.click('#btn-quit-battle');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });
  await page.click('#btn-wb-clear');
  await page.locator('#setup-wb-list .wb-item', { hasText: '看圖學英文' }).click();
  await page.click('#btn-launch-battle');
  await waitForBattle(page);
  const picListenEnState = await page.evaluate(() => ({
    prompt: document.getElementById('prompt-p1')?.textContent?.trim(),
    emojiOptCount: document.querySelectorAll('#options-p1 .opt-btn.opt-emoji').length,
    opts: [...document.querySelectorAll('#options-p1 .opt-btn span:last-child')].map(el => el.textContent.trim())
  }));
  if (
    picListenEnState.prompt !== '🎧 聽發音選英文'
    || picListenEnState.emojiOptCount !== 0
    || picListenEnState.opts.length !== 4
    || !picListenEnState.opts.every(t => /^[A-Za-z][A-Za-z\s'-]*$/.test(t))
  ) {
    throw new Error(`unexpected picture listen2en state: ${JSON.stringify(picListenEnState)}`);
  }
});

await scenario('spelling cloze mode (拼字填空): normal bank, blank reveal, and picture bank', { playMode: 'solo', soloTimeLimit: 0, maxHp: 1000 }, async (page) => {
  await page.click('#btn-start-setup');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });

  const clozePillText = await page.textContent('#setup-qtype .pill[data-val="cloze"]');
  if (clozePillText?.trim() !== '拼字填空') {
    throw new Error(`unexpected cloze pill label: ${clozePillText}`);
  }

  // 1) Normal wordbank (wb-star-3) under cloze
  await page.click('#setup-qtype .pill[data-val="cloze"]');
  await page.click('#btn-launch-battle');
  await waitForBattle(page);

  const clozeState = await page.evaluate(() => {
    const opts = [...document.querySelectorAll('#options-p1 .opt-btn.opt-cloze span:last-child')].map(el => el.textContent.trim());
    return {
      badge: document.getElementById('hud-mode-badge')?.textContent?.trim(),
      hasClozePrompt: document.getElementById('prompt-p1')?.classList.contains('prompt-cloze'),
      zhHint: document.querySelector('#prompt-p1 .prompt-cloze-zh')?.textContent?.trim(),
      blankText: document.querySelector('#prompt-p1 .cloze-blank')?.textContent?.trim(),
      speakVisible: !document.getElementById('speak-p1')?.classList.contains('hidden'),
      opts
    };
  });
  if (
    !clozeState.badge?.includes('拼字填空')
    || !clozeState.hasClozePrompt
    || !clozeState.zhHint
    || !/^_{1,2}$/.test(clozeState.blankText || '')
    || !clozeState.speakVisible
    || clozeState.opts.length !== 4
    || !clozeState.opts.every(t => t.length === clozeState.blankText.length && /^[A-Za-z]{1,2}$/.test(t))
  ) {
    throw new Error(`unexpected cloze battle state: ${JSON.stringify(clozeState)}`);
  }

  // Answering fills and reveals .cloze-blank
  await page.keyboard.press('a');
  await sleep(120);
  const revealed = await page.evaluate(() => ({
    hasRevealed: document.querySelector('#prompt-p1 .cloze-blank')?.classList.contains('revealed'),
    text: document.querySelector('#prompt-p1 .cloze-blank')?.textContent?.trim()
  }));
  if (!revealed.hasRevealed || !/^[A-Za-z]{1,2}$/.test(revealed.text || '')) {
    throw new Error(`expected cloze blank to reveal letters on answer: ${JSON.stringify(revealed)}`);
  }

  // 2) Picture wordbank (wb-k-pic) under cloze shows Emoji icon hint + chunk options (no opt-emoji)
  await page.click('#btn-battle-pause');
  await page.waitForSelector('#modal-pause:not(.hidden)', { timeout: 3000 });
  await page.click('#btn-quit-battle');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });
  await page.click('#btn-wb-clear');
  await page.locator('#setup-wb-list .wb-item', { hasText: '看圖學英文' }).click();
  await page.click('#btn-launch-battle');
  await waitForBattle(page);

  const picCloze = await page.evaluate(() => ({
    hasIconHint: !!document.querySelector('#prompt-p1 .prompt-cloze-icon')?.textContent?.trim(),
    hasBlank: !!document.querySelector('#prompt-p1 .cloze-blank'),
    emojiOptCount: document.querySelectorAll('#options-p1 .opt-btn.opt-emoji').length,
    clozeOptCount: document.querySelectorAll('#options-p1 .opt-btn.opt-cloze').length
  }));
  if (!picCloze.hasIconHint || !picCloze.hasBlank || picCloze.emojiOptCount !== 0 || picCloze.clozeOptCount !== 4) {
    throw new Error(`unexpected picture cloze state: ${JSON.stringify(picCloze)}`);
  }
});

await scenario('Setup, Settings & Artbook facing: 1P faces right, 2P faces left across styles/genders, artbooks load canonical sprites', { playMode: 'dual', artStyle: 'style1' }, async (page) => {
  const checkSetupFacing = async (label) => {
    const err = await page.evaluate(() => {
      const netScaleX = (el) => {
        let sign = 1;
        for (let cur = el; cur && cur !== document.body; cur = cur.parentElement) {
          const t = getComputedStyle(cur).transform;
          if (t && t !== 'none') {
            const m = t.match(/matrix\(([^,]+)/);
            if (m && parseFloat(m[1]) < 0) sign *= -1;
          }
        }
        return sign;
      };
      const bad = [];
      for (const svg of document.querySelectorAll('#hero-grid-p1 .hero-opt-art svg, #hero-stats-p1 .hero-live-art svg')) {
        if (netScaleX(svg) !== 1) bad.push(`p1(${svg.getAttribute('aria-label')})=${netScaleX(svg)}`);
      }
      for (const svg of document.querySelectorAll('#hero-grid-p2 .hero-opt-art svg, #hero-stats-p2 .hero-live-art svg')) {
        if (netScaleX(svg) !== -1) bad.push(`p2(${svg.getAttribute('aria-label')})=${netScaleX(svg)}`);
      }
      return bad.join(', ');
    });
    if (err) throw new Error(`setup facing failed [${label}]: ${err}`);
  };

  await page.click('#btn-start-setup');
  await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });
  await checkSetupFacing('style1-initial');

  // Switch gender & click live preview stages to exercise entering + posing animations
  await page.click('#setup-gender-p1 [data-val="f"]');
  await page.click('#setup-gender-p2 [data-val="m"]');
  await page.click('#hero-stats-p1 .hero-live-stage');
  await page.click('#hero-stats-p2 .hero-live-stage');
  await sleep(120);
  await checkSetupFacing('style1-swapped-posing');

  // Switch to Style 2 (Cyber) and verify again
  await page.click('#btn-style-toggle');
  await sleep(150);
  await page.click('#hero-grid-p2 .hero-option[data-hero="titan"]');
  await page.click('#hero-grid-p1 .hero-option[data-hero="nova"]');
  await sleep(120);
  await checkSetupFacing('style2-titan-nova');

  // Settings (#view-teacher) hero tab: all 6 heroes must face right (+1)
  await page.click('#btn-open-teacher');
  await page.waitForSelector('#view-teacher:not(.hidden)', { timeout: 5000 });
  await page.click('#view-teacher [data-tab="heroes"]');
  await sleep(150);
  const teacherErr = await page.evaluate(() => {
    const svgs = [...document.querySelectorAll('#hero-edit-grid svg')];
    if (svgs.length !== 6) return `expected 6 hero svgs in settings, found ${svgs.length}`;
    const bad = svgs.filter((el) => {
      const t = getComputedStyle(el).transform;
      const m = t && t !== 'none' ? t.match(/matrix\(([^,]+)/) : null;
      return m && parseFloat(m[1]) < 0;
    });
    return bad.length ? `${bad.length} hero svgs flipped in settings` : '';
  });
  if (teacherErr) throw new Error(teacherErr);

  // Both artbooks: verify every roster avatar, final card, and all 4 spotlight states (incl. Omega) load cleanly from canonical paths
  for (const [htmlFile, expectedPrefix] of [['artbook.html', 'assets/cyber/'], ['artbook-shonen.html', 'assets/shonen/']]) {
    await page.goto(`${BASE}${htmlFile}`, { waitUntil: 'networkidle' });
    await page.click('#revealOmegaBtn');
    await sleep(100);
    // Trigger all 4 spotlight state tabs across all 7 hero chapters (scrolling forces lazy images to load)
    const tabBtns = await page.locator('.spotlight-box .state-btn').all();
    for (const btn of tabBtns) {
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
    }
    await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll('.roster-tile-img, .spotlight-figure img')];
      await Promise.all(imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((res) => {
          img.addEventListener('load', res, { once: true });
          img.addEventListener('error', res, { once: true });
          setTimeout(res, 4000);
        });
      }));
    });
    const check = await page.evaluate((prefix) => {
      const imgs = [...document.querySelectorAll('img')];
      const staleLive = imgs.filter(i => (i.getAttribute('src') || '').includes('assets/artbook/live_')).map(i => i.getAttribute('src'));
      const spotlightSrcs = [...document.querySelectorAll('.spotlight-figure img')].map(i => i.getAttribute('src') || '');
      const badSpotlight = spotlightSrcs.filter(s => !s.startsWith(prefix));
      const broken = [...document.querySelectorAll('.roster-tile-img, .spotlight-figure img')]
        .filter(i => !i.complete || i.naturalWidth === 0)
        .map(i => i.getAttribute('src'));
      return { staleLive, badSpotlight, broken, spotlightCount: spotlightSrcs.length };
    }, expectedPrefix);
    if (check.staleLive.length || check.badSpotlight.length || check.broken.length || check.spotlightCount !== 13) {
      throw new Error(`${htmlFile} image check failed: ${JSON.stringify(check)}`);
    }
  }

  // Pixel-level <canvas> M-vs-F symmetry check: verify every Shonen M/F pair (18 pairs: Stand/DMG/KO)
  // and symmetric Cyber M/F pairs face the same canonical direction so 1P (M) & 2P (F + scaleX(-1)) are true mirror opposites
  await page.goto(BASE, { waitUntil: 'networkidle' });
  const symFailures = await page.evaluate(async () => {
    const loadImg = (src) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`failed to load ${src}`));
      img.src = src;
    });

    // Render sprite alpha onto a torso-centroid-aligned 96x64 grid so peripheral hair/capes don't shift alignment
    const toAlignedAlpha = (img, mirror) => {
      const raw = document.createElement('canvas');
      raw.width = img.naturalWidth;
      raw.height = img.naturalHeight;
      const rctx = raw.getContext('2d');
      if (mirror) {
        rctx.translate(raw.width, 0);
        rctx.scale(-1, 1);
      }
      rctx.drawImage(img, 0, 0);
      const data = rctx.getImageData(0, 0, raw.width, raw.height).data;
      let minX = raw.width, minY = raw.height, maxX = -1, maxY = -1;
      for (let y = 0; y < raw.height; y++) {
        for (let x = 0; x < raw.width; x++) {
          if (data[(y * raw.width + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const bw = Math.max(1, maxX - minX + 1);
      const bh = Math.max(1, maxY - minY + 1);
      const nw = Math.max(1, Math.round(bw * (64 / bh)));
      const scaled = document.createElement('canvas');
      scaled.width = nw;
      scaled.height = 64;
      const sctx = scaled.getContext('2d');
      sctx.drawImage(raw, minX, minY, bw, bh, 0, 0, nw, 64);
      const sdata = sctx.getImageData(0, 0, nw, 64).data;
      let sx = 0, sw = 0;
      for (let y = 10; y < 50; y++) {
        for (let x = 0; x < nw; x++) {
          const a = sdata[(y * nw + x) * 4 + 3];
          if (a > 128) { sx += x * a; sw += a; }
        }
      }
      const cx = sw ? sx / sw : nw / 2;
      const out = document.createElement('canvas');
      out.width = 96;
      out.height = 64;
      out.getContext('2d').drawImage(scaled, Math.round(48 - cx), 0);
      const odata = out.getContext('2d').getImageData(0, 0, 96, 64).data;
      const vec = new Float32Array(96 * 64);
      for (let i = 0; i < vec.length; i++) vec[i] = odata[i * 4 + 3] / 255;
      return vec;
    };

    const iou = (a, b) => {
      let inter = 0, uni = 0;
      for (let i = 0; i < a.length; i++) {
        inter += a[i] < b[i] ? a[i] : b[i];
        uni += a[i] > b[i] ? a[i] : b[i];
      }
      return uni ? inter / uni : 0;
    };

    const pairs = [];
    for (const h of ['blaze', 'frost', 'volt', 'sylvia', 'titan', 'nova']) {
      for (const st of ['', '_dmg', '_ko']) {
        pairs.push([`assets/shonen/${h}${st}_m.webp`, `assets/shonen/${h}${st}_f.webp`]);
      }
    }
    for (const h of ['frost', 'volt', 'sylvia', 'titan', 'nova']) {
      pairs.push([`assets/cyber/${h}_m.webp`, `assets/cyber/${h}_f.webp`]);
      pairs.push([`assets/cyber/${h}_ko_m.webp`, `assets/cyber/${h}_ko_f.webp`]);
    }
    for (const h of ['blaze', 'volt', 'sylvia', 'titan', 'nova']) {
      pairs.push([`assets/cyber/${h}_dmg_m.webp`, `assets/cyber/${h}_dmg_f.webp`]);
    }
    pairs.push(['assets/cyber/blaze_ko_m.webp', 'assets/cyber/blaze_ko_f.webp']);

    const bad = [];
    for (const [mSrc, fSrc] of pairs) {
      const [imM, imF] = await Promise.all([loadImg(mSrc), loadImg(fSrc)]);
      const vm = toAlignedAlpha(imM, false);
      const same = iou(vm, toAlignedAlpha(imF, false));
      const flipped = iou(vm, toAlignedAlpha(imF, true));
      if (flipped > same) {
        bad.push(`${fSrc} is mirrored relative to ${mSrc} (same=${same.toFixed(3)}, flipped=${flipped.toFixed(3)})`);
      }
    }
    return bad;
  });
  if (symFailures.length) {
    throw new Error(`M/F sprite horizontal symmetry violations:\n  - ${symFailures.join('\n  - ')}`);
  }
});

await browser.close();
server.close();
if (failures.length) {
  console.error(`\n${failures.length} scenario(s) failed`);
  process.exit(1);
}
console.log('\nall smoke scenarios passed');
