// Comprehensive deterministic E2E test suite for Endless Tower Mode (無限闖關).
// Run: CHROME_PATH=/usr/bin/google-chrome node tests/e2e/endless.mjs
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

// Build exact en -> zh lookup map from wb-star-3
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
    if (await page.isVisible('#endless-blessing-overlay')) return 'blessing';
    const ready = await page.evaluate(() => {
      const deck = document.getElementById('quiz-deck');
      const ov = document.getElementById('countdown-overlay');
      const mem = document.getElementById('memory-card-p1');
      const bless = document.getElementById('endless-blessing-overlay');
      const hasAnswered = !!document.querySelector('#options-p1 .opt-btn.correct, #options-p1 .opt-btn.wrong');
      return !deck?.classList.contains('super-frozen')
        && ov?.classList.contains('hidden')
        && mem?.classList.contains('hidden')
        && bless?.classList.contains('hidden')
        && !hasAnswered
        && document.querySelectorAll('#options-p1 .opt-btn').length === 4;
    });
    if (ready) return 'ready';
    await sleep(100);
  }
  return 'timeout';
}

function parseFloorNum(badgeText) {
  const m = String(badgeText || '').match(/第\s*(\d+)\s*層/);
  return m ? Number(m[1]) : 0;
}

try {
  await scenario('Endless Setup UI: pill, policy badge, route preview with record, hidden P2 picker & soloTimeLimit isolation', {
    policy: { playMode: 'dual', timeLimit: 10, soloTimeLimit: 0, wrongReview: true },
    endlessRecord: { bestFloor: 7, totalFloors: 14, bestRunWords: 32 }
  }, async (page) => {
    await page.click('#btn-start-setup');
    await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });

    await page.click('#setup-playmode .pill[data-val="solo"]');
    await sleep(120);
    await page.click('#setup-solomode .pill[data-val="endless"]');
    await sleep(150);

    const check = await page.evaluate(() => {
      const endlessPill = document.querySelector('#setup-solomode .pill[data-val="endless"]');
      return {
        pillText: endlessPill?.textContent?.trim() || '',
        pillHasIco: !!endlessPill?.querySelector('.ui-ico[data-ico="infinity"] svg'),
        pillActive: !!endlessPill?.classList.contains('active'),
        policyBadge: document.getElementById('policy-summary-badge')?.textContent?.trim() || '',
        p2Label: document.getElementById('p2-card-label')?.textContent?.trim() || '',
        p2LabelHasIco: !!document.querySelector('#p2-card-label .ui-ico[data-ico="infinity"] svg'),
        previewVisible: !document.getElementById('solo-route-preview')?.classList.contains('hidden'),
        previewRows: document.querySelectorAll('#solo-route-preview .solo-stage-row').length,
        recordText: document.querySelector('#solo-route-preview .solo-record-pill')?.textContent?.trim() || '',
        p2PickerHidden: !!document.getElementById('p2-picker-body')?.classList.contains('hidden'),
        randP2Hidden: !!document.getElementById('btn-rand-p2')?.classList.contains('hidden'),
        timeActive: document.querySelector('#setup-time .pill.active')?.dataset.val || ''
      };
    });

    if (!check.pillText.includes('無限闖關') || !check.pillHasIco || !check.pillActive) {
      throw new Error(`endless pill not active/labelled properly: ${JSON.stringify(check)}`);
    }
    if (!check.policyBadge.includes('單人 · 無限闖關')) {
      throw new Error(`unexpected policy badge: "${check.policyBadge}"`);
    }
    if (!check.p2Label.includes('無限闖關情報') || !check.p2LabelHasIco || !check.previewVisible || check.previewRows !== 3) {
      throw new Error(`unexpected #solo-route-preview state: ${JSON.stringify(check)}`);
    }
    if (!check.recordText.includes('最高第 7 層') || !check.recordText.includes('14 層')) {
      throw new Error(`unexpected endless record pill: "${check.recordText}"`);
    }
    if (!check.p2PickerHidden || !check.randP2Hidden) {
      throw new Error(`expected P2 picker hidden in endless mode: ${JSON.stringify(check)}`);
    }
    if (check.timeActive !== '0') {
      throw new Error(`expected soloTimeLimit=0 active in endless setup, got ${check.timeActive}`);
    }

    // Verify soloTimeLimit stays isolated from PvP timeLimit and endless sub-mode is remembered
    await page.click('#setup-time .pill[data-val="15"]');
    await page.click('#setup-playmode .pill[data-val="pvp"]');
    await sleep(100);
    const pvpTime = await page.evaluate(() => document.querySelector('#setup-time .pill.active')?.dataset.val);
    if (pvpTime !== '10') throw new Error(`PvP timeLimit polluted by endless soloTimeLimit: got ${pvpTime}`);

    await page.click('#setup-playmode .pill[data-val="solo"]');
    await sleep(100);
    const resumed = await page.evaluate(() => ({
      endlessActive: !!document.querySelector('#setup-solomode .pill[data-val="endless"]')?.classList.contains('active'),
      soloTime: document.querySelector('#setup-time .pill.active')?.dataset.val
    }));
    if (!resumed.endlessActive || resumed.soloTime !== '15') {
      throw new Error(`expected setup to remember endless mode & soloTimeLimit=15: ${JSON.stringify(resumed)}`);
    }
  });

  await scenario('Endless Climb F1 -> F6: mutations, super-reset, F5 Void Boss -> Blessing modal + keyboard lock -> F6 deep-1 -> early cash-out -> record & wrong-word drill', {
    policy: {
      playMode: 'endless',
      qType: 'en2zh',
      maxHp: 1600,
      superReq: 2,
      soloTimeLimit: 0,
      wrongReview: true,
      shieldEnabled: true,
      autoTts: false
    },
    selectedWbIds: ['wb-star-3']
  }, async (page) => {
    await page.click('#btn-start-setup');
    await page.waitForSelector('#view-setup:not(.hidden)', { timeout: 5000 });
    await page.click('#btn-launch-battle');
    await waitBattleActive(page);

    const visitedFloors = new Set();
    let sawFullSuperOnF1 = false;
    let verifiedF1ToF2TransitionReset = false;
    let verifiedF2EntryReset = false;
    let sawF3Mutation = false;
    let sawF5VoidBoss = false;
    let handledBlessing = false;
    let reachedF6 = false;

    const end = Date.now() + 90000;
    while (Date.now() < end) {
      // Check transition overlay immediately for F1 -> F2 super dock hide
      const trans = await page.evaluate(() => {
        const ov = document.getElementById('countdown-overlay');
        const ovVisible = !!ov && !ov.classList.contains('hidden');
        const ovText = ov?.textContent || '';
        const dockHidden = !!document.getElementById('super-dock-p1')?.classList.contains('hidden');
        const filledGems = document.querySelectorAll('#energy-p1 .energy-gem.filled-p1').length;
        return { ovVisible, ovText, dockHidden, filledGems };
      });
      if (trans.ovVisible && trans.ovText.includes('第 1 層突破')) {
        verifiedF1ToF2TransitionReset = true;
        if (!trans.dockHidden || trans.filledGems !== 0) {
          throw new Error(`super did not reset during F1 -> F2 transition: ${JSON.stringify(trans)}`);
        }
        await sleep(120);
        continue;
      }

      const st = await waitQuestionReady(page, 4000);
      if (st === 'result') throw new Error('endless match ended unexpectedly before reaching F6');

      if (st === 'blessing') {
        handledBlessing = true;
        const blessCheck = await page.evaluate(() => ({
          title: document.getElementById('endless-blessing-title')?.textContent?.trim() || '',
          choiceCount: document.querySelectorAll('#endless-blessing-choices .blessing-choice-btn').length
        }));
        if (!blessCheck.title.includes('第 5 層魔王突破') || blessCheck.choiceCount !== 2) {
          throw new Error(`unexpected blessing modal state: ${JSON.stringify(blessCheck)}`);
        }

        // Verify keyboard lock while blessing modal is open (1, A, H, Q, Space, Enter must do nothing)
        const beforeLock = await page.evaluate(() => ({
          answeredOpts: document.querySelectorAll('#options-p1 .opt-btn.correct, #options-p1 .opt-btn.wrong').length,
          eliminatedOpts: document.querySelectorAll('#options-p1 .opt-btn.opt-eliminated').length,
          promptText: document.getElementById('prompt-p1')?.textContent?.trim() || '',
          hintText: document.getElementById('btn-solo-hint')?.textContent?.trim() || '',
          hpText: document.getElementById('hp-text-p1')?.textContent?.trim() || ''
        }));
        await page.keyboard.press('1');
        await page.keyboard.press('a');
        await page.keyboard.press('h');
        await page.keyboard.press('q');
        await page.keyboard.press(' ');
        await page.keyboard.press('Enter');
        await sleep(220);

        const afterLock = await page.evaluate(() => ({
          overlayStillOpen: !document.getElementById('endless-blessing-overlay')?.classList.contains('hidden'),
          answeredOpts: document.querySelectorAll('#options-p1 .opt-btn.correct, #options-p1 .opt-btn.wrong').length,
          eliminatedOpts: document.querySelectorAll('#options-p1 .opt-btn.opt-eliminated').length,
          promptText: document.getElementById('prompt-p1')?.textContent?.trim() || '',
          hintText: document.getElementById('btn-solo-hint')?.textContent?.trim() || '',
          hpText: document.getElementById('hp-text-p1')?.textContent?.trim() || '',
          cutinShown: !!document.getElementById('cutin-banner')?.classList.contains('show')
        }));
        if (
          !afterLock.overlayStillOpen
          || afterLock.cutinShown
          || afterLock.answeredOpts !== beforeLock.answeredOpts
          || afterLock.eliminatedOpts !== beforeLock.eliminatedOpts
          || afterLock.promptText !== beforeLock.promptText
          || afterLock.hintText !== beforeLock.hintText
          || afterLock.hpText !== beforeLock.hpText
        ) {
          throw new Error(`keyboard shortcuts were not locked during blessing modal: before=${JSON.stringify(beforeLock)}, after=${JSON.stringify(afterLock)}`);
        }

        // Choose first blessing and wait for transition into F6
        await page.locator('#endless-blessing-choices .blessing-choice-btn').first().click();
        await sleep(1250);
        continue;
      }

      if (st === 'timeout') continue;

      const snap = await page.evaluate(() => {
        const badge = document.getElementById('hud-mode-badge')?.textContent?.trim() || '';
        const f2 = document.getElementById('fighter-p2');
        const f2Classes = f2 ? Array.from(f2.classList) : [];
        const mutClasses = f2Classes.filter(c => c.startsWith('mut-'));
        const mutFxCount = document.querySelectorAll('#fighter-svg-p2 .mutation-fx').length;
        const mutVoidFxCount = document.querySelectorAll('#fighter-svg-p2 .mutation-fx.mut-void').length;
        const stageClasses = Array.from(document.getElementById('arena-stage')?.classList || []);
        const dockHidden = !!document.getElementById('super-dock-p1')?.classList.contains('hidden');
        const filledGems = document.querySelectorAll('#energy-p1 .energy-gem.filled-p1').length;
        return {
          badge,
          f2Classes,
          mutClasses,
          mutFxCount,
          mutVoidFxCount,
          stageClasses,
          dockHidden,
          filledGems
        };
      });

      const floor = parseFloorNum(snap.badge);
      if (!floor) throw new Error(`could not parse floor from badge "${snap.badge}"`);

      if (!visitedFloors.has(floor)) {
        visitedFloors.add(floor);

        // Every new floor entry must start with 0 energy and hidden super dock
        if (floor >= 2 && (!snap.dockHidden || snap.filledGems !== 0)) {
          throw new Error(`F${floor} entry carried over super energy: dockHidden=${snap.dockHidden}, gems=${snap.filledGems}`);
        }
        if (floor === 2) verifiedF2EntryReset = true;

        if (floor <= 2) {
          if (snap.mutClasses.length !== 0 || snap.mutFxCount !== 0) {
            throw new Error(`F${floor} should be unmutated, got mutClasses=${snap.mutClasses}, mutFxCount=${snap.mutFxCount}`);
          }
          if (snap.stageClasses.includes('endless-deep-1') || snap.stageClasses.includes('endless-deep-2')) {
            throw new Error(`F${floor} should not have deep atmosphere class: ${snap.stageClasses.join(' ')}`);
          }
        } else if (floor === 3) {
          if (snap.mutClasses.length !== 1 || snap.mutClasses[0] === 'mut-void' || snap.mutClasses[0] === 'mut-golden' || snap.mutFxCount !== 1) {
            throw new Error(`F3 should have 1 non-boss/non-golden mutation + .mutation-fx, got ${JSON.stringify(snap)}`);
          }
          sawF3Mutation = true;
        } else if (floor === 5) {
          if (!snap.f2Classes.includes('boss-aura') || !snap.mutClasses.includes('mut-void') || snap.mutVoidFxCount !== 1) {
            throw new Error(`F5 should be Void Boss with .boss-aura, .mut-void, .mutation-fx.mut-void: ${JSON.stringify(snap)}`);
          }
          // Regression check (#15 Bug #1): F5 boss shield stays hidden (<F10), while unhidden #shield-p2 (F10+) resolves visibility:visible while #energy-p2 stays hidden
          const shieldCss = await page.evaluate(() => {
            const sh = document.getElementById('shield-p2');
            const e2 = document.getElementById('energy-p2');
            if (!sh || !e2) return null;
            const initiallyHidden = sh.classList.contains('hidden');
            sh.classList.remove('hidden');
            const visibleWhenShown = getComputedStyle(sh).visibility;
            const energyVis = getComputedStyle(e2).visibility;
            if (initiallyHidden) sh.classList.add('hidden');
            return { initiallyHidden, visibleWhenShown, energyVis };
          });
          if (!shieldCss?.initiallyHidden || shieldCss.visibleWhenShown !== 'visible' || shieldCss.energyVis !== 'hidden') {
            throw new Error(`F10+ Void Boss #shield-p2 CSS visibility regression: ${JSON.stringify(shieldCss)}`);
          }
          sawF5VoidBoss = true;
        } else if (floor === 6) {
          if (!snap.stageClasses.includes('endless-deep-1')) {
            throw new Error(`F6 should apply .endless-deep-1 to #arena-stage, got: ${snap.stageClasses.join(' ')}`);
          }
          const isF6Clone = snap.f2Classes.includes('clone-active');
          if (isF6Clone) {
            if (snap.mutClasses.length !== 0 || snap.mutFxCount !== 0) {
              throw new Error(`F6 shadow-clone must suppress .mut-* & .mutation-fx, got ${JSON.stringify(snap)}`);
            }
          } else if (snap.mutClasses.length !== 1 || snap.mutClasses[0] === 'mut-void' || snap.mutFxCount !== 1) {
            throw new Error(`F6 should have mutated non-boss + .mutation-fx, got ${JSON.stringify(snap)}`);
          }
          reachedF6 = true;
          break;
        }
      }

      if (floor === 1 && !snap.dockHidden && snap.filledGems >= 2) {
        sawFullSuperOnF1 = true;
      }

      // Answer correctly without firing super on F1 so F1->F2 proves super-reset across floor transition
      await pickOption(page, true);
      await sleep(180);
    }

    if (!sawFullSuperOnF1) throw new Error('expected P1 to reach full super energy on F1 before clearing F1');
    if (!verifiedF1ToF2TransitionReset || !verifiedF2EntryReset) {
      throw new Error(`super-reset across F1->F2 not verified: transition=${verifiedF1ToF2TransitionReset}, f2Entry=${verifiedF2EntryReset}`);
    }
    if (!sawF3Mutation) throw new Error('did not verify F3 mutated enemy');
    if (!sawF5VoidBoss) throw new Error('did not verify F5 Void Boss');
    if (!handledBlessing) throw new Error('did not encounter #endless-blessing-overlay after F5 Void Boss');
    if (!reachedF6) throw new Error('failed to reach F6 after selecting blessing');

    // Deliberately answer 1 question wrong on F6 so wrongList has an unfixed word for the drill flow
    await pickOption(page, false);
    await page.waitForSelector('#btn-mem-next', { timeout: 2500 });
    await page.click('#btn-mem-next');
    await waitQuestionReady(page, 3000);

    // Pause -> verify early cash-out button -> cash out cleanly
    await page.click('#btn-battle-pause');
    await page.waitForSelector('#modal-pause:not(.hidden)', { timeout: 2000 });
    const finishBtnText = (await page.textContent('#btn-endless-finish'))?.trim() || '';
    if (!(await page.isVisible('#btn-endless-finish')) || !finishBtnText.includes('結束並看成果')) {
      throw new Error(`expected visible #btn-endless-finish in pause modal, got "${finishBtnText}"`);
    }
    await page.click('#btn-endless-finish');
    await page.waitForSelector('#modal-result:not(.hidden)', { timeout: 3000 });

    const resCheck = await page.evaluate(() => ({
      koHidden: !!document.getElementById('ko-banner')?.classList.contains('hidden'),
      countdownHidden: !!document.getElementById('countdown-overlay')?.classList.contains('hidden'),
      countdownEmpty: (document.getElementById('countdown-overlay')?.innerHTML || '').trim() === '',
      p1Ko: !!document.getElementById('fighter-p1')?.classList.contains('ko'),
      p2Ko: !!document.getElementById('fighter-p2')?.classList.contains('ko'),
      headline: document.getElementById('res-headline')?.textContent?.trim() || '',
      gridHtml: document.getElementById('res-grid')?.innerHTML || '',
      isSoloGrid: !!document.getElementById('res-grid')?.classList.contains('solo-result-grid'),
      retryHidden: !!document.getElementById('btn-solo-retry-stage')?.classList.contains('hidden'),
      drillVisible: !document.getElementById('btn-solo-drill-wrong')?.classList.contains('hidden'),
      drillText: document.getElementById('btn-solo-drill-wrong')?.textContent?.trim() || '',
      superDockHidden: !!document.getElementById('super-dock-p1')?.classList.contains('hidden'),
      savedState: JSON.parse(localStorage.getItem('word_arena_tw_state_v1') || '{}')
    }));

    if (!resCheck.koHidden || resCheck.p1Ko || resCheck.p2Ko) {
      throw new Error(`early cash-out should not show fake KO banner/KO fighter state: ${JSON.stringify({ koHidden: resCheck.koHidden, p1Ko: resCheck.p1Ko, p2Ko: resCheck.p2Ko })}`);
    }
    if (!resCheck.countdownHidden || !resCheck.countdownEmpty) {
      throw new Error(`early cash-out left #countdown-overlay visible/populated: ${JSON.stringify({ countdownHidden: resCheck.countdownHidden, countdownEmpty: resCheck.countdownEmpty })}`);
    }
    if (!resCheck.headline.includes('無限闖關結算！抵達第 6 層')) {
      throw new Error(`unexpected early cash-out headline: "${resCheck.headline}"`);
    }
    if (!resCheck.isSoloGrid || !resCheck.gridHtml.includes('刷新最高紀錄：第 5 層') || !resCheck.gridHtml.includes('突破 5 層')) {
      throw new Error(`unexpected endless result box content: isSoloGrid=${resCheck.isSoloGrid}`);
    }
    if (!resCheck.retryHidden || !resCheck.drillVisible || !resCheck.drillText.includes('重練錯題')) {
      throw new Error(`unexpected endless result buttons: retryHidden=${resCheck.retryHidden}, drillVisible=${resCheck.drillVisible}, drillText="${resCheck.drillText}"`);
    }
    if (!resCheck.superDockHidden) {
      throw new Error('super-dock-p1 remained visible above endless result modal');
    }

    const rec = resCheck.savedState.endlessRecord;
    if (!rec || rec.bestFloor !== 5 || rec.totalFloors !== 5 || rec.bestRunWords < 5) {
      throw new Error(`unexpected saved endlessRecord: ${JSON.stringify(rec)}`);
    }

    // Launch wrong-word drill directly from Endless result screen & clear it
    await page.click('#btn-solo-drill-wrong');
    await waitBattleActive(page);
    const drillInit = await page.evaluate(() => ({
      badge: document.getElementById('hud-mode-badge')?.textContent?.trim() || '',
      hasDeepClass: document.getElementById('arena-stage')?.classList.contains('endless-deep-1')
    }));
    if (!drillInit.badge.includes('錯題特訓') || drillInit.hasDeepClass) {
      throw new Error(`unexpected drill state after endless cash-out: ${JSON.stringify(drillInit)}`);
    }

    for (let i = 0; i < 10; i++) {
      const st = await waitQuestionReady(page, 4000);
      if (st === 'result') break;
      if (st === 'ready') {
        await pickOption(page, true);
        await sleep(300);
      }
    }
    await page.waitForSelector('#modal-result:not(.hidden)', { timeout: 5000 });
    const drillEnd = await page.evaluate(() => ({
      headline: document.getElementById('res-headline')?.textContent?.trim() || '',
      rematchText: document.getElementById('btn-rematch')?.textContent?.trim() || '',
      rematchHasIco: !!document.querySelector('#btn-rematch .ui-ico[data-ico="infinity"] svg'),
      superHidden: !!document.getElementById('super-dock-p1')?.classList.contains('hidden'),
      savedState: JSON.parse(localStorage.getItem('word_arena_tw_state_v1') || '{}')
    }));
    if (!drillEnd.headline.includes('錯題特訓全清') || !drillEnd.superHidden) {
      throw new Error(`unexpected drill finish after endless: ${JSON.stringify({ headline: drillEnd.headline, superHidden: drillEnd.superHidden })}`);
    }
    if (!drillEnd.rematchText.includes('再闖一次') || !drillEnd.rematchHasIco) {
      throw new Error(`expected Endless-origin drill rematch label "再闖一次" with infinity icon, got "${drillEnd.rematchText}"`);
    }
    if ((drillEnd.savedState.soloRecord?.wordsReviewed || 0) !== 0) {
      throw new Error(`Endless-origin drill polluted 3-stage soloRecord.wordsReviewed: ${JSON.stringify(drillEnd.savedState.soloRecord)}`);
    }
    if (drillEnd.savedState.policy?.playMode !== 'endless' || drillEnd.savedState.endlessRecord?.bestFloor !== 5) {
      throw new Error(`drill overwrote endless playMode or record: ${JSON.stringify({ playMode: drillEnd.savedState.policy?.playMode, rec: drillEnd.savedState.endlessRecord })}`);
    }
  });
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`\n${failures.length} endless scenario(s) failed`);
  process.exit(1);
}
console.log('\nall endless scenarios passed');
