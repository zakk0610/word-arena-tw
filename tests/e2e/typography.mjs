// Real-browser E2E typography & geometry audit for quiz option buttons (.opt-btn / .opt-label / .opt-cloze-chunk).
// Guards minimum legible font sizes, Solo >= Dual monotonicity, prompt/option visual hierarchy,
// Cloze (拼字填空) >= short sizing & widest 2-letter ('mm'/'ww') zero-clipping,
// zero text clipping/overflow (including 24-char English phrases & 8-char Chinese), and zero .opt-key overlap
// across Desktop (1440x900), Classroom Projector (1024x768), iPad Portrait (768x1024), Mobile (390x844),
// and compact Mobile (375x620) in both Dual 2P and Solo/Endless Wide modes across Style 1 (Shonen) and Style 2 (Cyber).
// Run: CHROME_PATH=/usr/bin/google-chrome node tests/e2e/typography.mjs
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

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

const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900, minShort: { dual: 34, solo: 38 }, minCloze: { dual: 40, solo: 44 }, minLong: 16, strictSoloGtDual: false },
  { name: 'projector-1024x768', width: 1024, height: 768, minShort: { dual: 30, solo: 36 }, minCloze: { dual: 36, solo: 44 }, minLong: 16, strictSoloGtDual: true },
  { name: 'ipad-768x1024', width: 768, height: 1024, minShort: { dual: 24, solo: 29 }, minCloze: { dual: 28, solo: 34 }, minLong: 16, strictSoloGtDual: true },
  { name: 'mobile-390x844', width: 390, height: 844, minShort: { dual: 19, solo: 22 }, minCloze: { dual: 23, solo: 30 }, minLong: 14, strictSoloGtDual: true }
];

const SAMPLES = [
  { key: 'zh-short', tier: 'short', text: '蘋果' },
  { key: 'en-short', tier: 'short', text: 'apple' },
  { key: 'zh-med', tier: 'med', text: '畢業典禮歌' },
  { key: 'en-med', tier: 'med', text: 'grandmother' },
  { key: 'zh-long', tier: 'long', text: '輸入電子郵件地址' },
  { key: 'en-long', tier: 'long', text: 'sing the graduation song' }
];

const CLOZE_CHUNKS = ['mm', 'ww', 'oo', 'a'];

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const failures = [];
const t0 = Date.now();

try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#view-home:not(.hidden)', { timeout: 5000 });

    for (const style of ['style1', 'style2']) {
      const modeMetrics = {};
      for (const mode of ['dual', 'solo']) {
        const res = await page.evaluate(async ({ style, mode, samples, clozeChunks }) => {
          const { ctx } = await import('./js/state.js');
          const { applyThemeAndSoundUI } = await import('./js/ui.js');
          const { startBattle, renderQuestion } = await import('./js/battle.js');
          ctx.state.policy.artStyle = style;
          ctx.state.policy.playMode = mode;
          ctx.state.policy.autoTts = false;
          ctx.state.policy.bgmOn = false;
          ctx.state.policy.sfxOn = false;
          applyThemeAndSoundUI();
          startBattle(mode === 'solo' ? 'solo' : false);

          const b = ctx.battle;
          const p1 = b.players[1];
          const out = { promptFs: 0, tiers: {}, clozePromptFs: 0, cloze: {} };

          const inspectBtn = (btn, textEl) => {
            const keyEl = btn.querySelector('.opt-key');
            const btnRect = btn.getBoundingClientRect();
            const labelRect = textEl ? textEl.getBoundingClientRect() : btnRect;
            const fs = textEl ? parseFloat(getComputedStyle(textEl).fontSize) : parseFloat(getComputedStyle(btn).fontSize);
            const keyVisible = keyEl && getComputedStyle(keyEl).display !== 'none';
            let keyOverlap = false;
            if (keyVisible && textEl) {
              const kr = keyEl.getBoundingClientRect();
              const ix = Math.max(0, Math.min(kr.right, labelRect.right) - Math.max(kr.left, labelRect.left));
              const iy = Math.max(0, Math.min(kr.bottom, labelRect.bottom) - Math.max(kr.top, labelRect.top));
              keyOverlap = ix > 0.5 && iy > 0.5;
            }
            const csBtn = getComputedStyle(btn);
            const borderL = parseFloat(csBtn.borderLeftWidth) || 0;
            const borderR = parseFloat(csBtn.borderRightWidth) || 0;
            const borderT = parseFloat(csBtn.borderTopWidth) || 0;
            const borderB = parseFloat(csBtn.borderBottomWidth) || 0;
            return {
              fs: +fs.toFixed(1),
              btnW: Math.round(btnRect.width),
              btnH: Math.round(btnRect.height),
              clippedX: (textEl && textEl.scrollWidth > textEl.clientWidth + 1) || btn.scrollWidth > btn.clientWidth + 1,
              clippedY: btn.scrollHeight > btn.clientHeight + 1,
              outsideBtn:
                labelRect.left < btnRect.left + borderL - 0.5 ||
                labelRect.right > btnRect.right - borderR + 0.5 ||
                labelRect.top < btnRect.top + borderT - 0.5 ||
                labelRect.bottom > btnRect.bottom - borderB + 0.5,
              keyOverlap
            };
          };

          // 1. Text word options (short / med / long)
          for (let i = 0; i < samples.length; i += 4) {
            const batch = samples.slice(i, i + 4);
            while (batch.length < 4) batch.push(samples[0]);
            p1.currentQ = {
              word: { en: 'apple', zh: '蘋果' },
              dir: 'zh2en',
              isMath: false,
              isClock: false,
              isPicture: false,
              choices: batch.map(s => ({ en: s.text, zh: s.text })),
              correctIdx: 0,
              answered: false
            };
            renderQuestion(1);
            const promptEl = document.querySelector('#prompt-p1');
            out.promptFs = parseFloat(getComputedStyle(promptEl).fontSize);
            const btns = Array.from(document.querySelectorAll('#options-p1 .opt-btn'));

            for (let j = 0; j < Math.min(4, samples.length - i); j++) {
              const s = samples[i + j];
              const btn = btns[j];
              const label = btn.querySelector('.opt-label');
              out.tiers[s.key] = {
                tier: s.tier,
                hasOptLabel: !!label,
                hasExpectedTierClass: btn.classList.contains(`opt-len-${s.tier}`),
                ...inspectBtn(btn, label)
              };
            }
          }

          // 2. Cloze (拼字填空) 1-2 letter options including widest 'mm' / 'ww'
          p1.currentQ = {
            word: { en: 'summer', zh: '夏天' },
            dir: 'cloze',
            isMath: false,
            isClock: false,
            isPicture: false,
            clozeBefore: 'su',
            clozeAfter: 'er',
            clozeLen: 2,
            choices: clozeChunks.map(en => ({ en })),
            correctIdx: 0,
            answered: false
          };
          renderQuestion(1);
          const clozePromptEl = document.querySelector('#prompt-p1 .prompt-cloze-en');
          out.clozePromptFs = clozePromptEl ? +parseFloat(getComputedStyle(clozePromptEl).fontSize).toFixed(1) : 0;
          const clozeBtns = Array.from(document.querySelectorAll('#options-p1 .opt-btn.opt-cloze'));
          for (let j = 0; j < clozeChunks.length; j++) {
            const btn = clozeBtns[j];
            const chunkEl = btn?.querySelector('.opt-cloze-chunk');
            out.cloze[clozeChunks[j]] = btn
              ? { hasChunk: !!chunkEl, ...inspectBtn(btn, chunkEl) }
              : { hasChunk: false, fs: 0, clippedX: true, clippedY: true, outsideBtn: true, keyOverlap: false, btnW: 0, btnH: 0 };
          }
          return out;
        }, { style, mode, samples: SAMPLES, clozeChunks: CLOZE_CHUNKS });

        modeMetrics[mode] = res;
        const tag = `${vp.name} ${style} ${mode}`;

        const shortFs = Math.min(res.tiers['zh-short'].fs, res.tiers['en-short'].fs);
        const medFs = Math.min(res.tiers['zh-med'].fs, res.tiers['en-med'].fs);
        const longFs = Math.min(res.tiers['zh-long'].fs, res.tiers['en-long'].fs);
        const ratio = shortFs / (res.promptFs || 1);

        if (shortFs < vp.minShort[mode]) {
          failures.push(`${tag}: short font ${shortFs}px < min ${vp.minShort[mode]}px`);
        }
        if (longFs < vp.minLong) {
          failures.push(`${tag}: long font ${longFs}px < min ${vp.minLong}px`);
        }
        if (!(shortFs >= medFs && medFs >= longFs && shortFs > longFs)) {
          failures.push(`${tag}: tier hierarchy broken (short=${shortFs}, med=${medFs}, long=${longFs})`);
        }
        if (ratio < 0.72 || ratio > 0.90) {
          failures.push(`${tag}: short/prompt ratio ${ratio.toFixed(2)} outside [0.72, 0.90] (short=${shortFs}, prompt=${res.promptFs})`);
        }

        for (const [k, m] of Object.entries(res.tiers)) {
          if (!m.hasOptLabel) failures.push(`${tag} ${k}: missing .opt-label span`);
          if (!m.hasExpectedTierClass) failures.push(`${tag} ${k}: missing .opt-len-${m.tier} class`);
          if (m.clippedX) failures.push(`${tag} ${k}: horizontal text clipping (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
          if (m.clippedY) failures.push(`${tag} ${k}: vertical text overflow (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
          if (m.outsideBtn) failures.push(`${tag} ${k}: .opt-label rect escaped button bounds (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
          if (m.keyOverlap) failures.push(`${tag} ${k}: .opt-label overlaps .opt-key (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
        }

        // Cloze assertions
        const clozeFs = Math.min(...Object.values(res.cloze).map(c => c.fs));
        if (clozeFs < vp.minCloze[mode]) {
          failures.push(`${tag} cloze: font ${clozeFs}px < min ${vp.minCloze[mode]}px`);
        }
        if (clozeFs < shortFs) {
          failures.push(`${tag} cloze: font ${clozeFs}px must be >= short text option ${shortFs}px`);
        }
        for (const [ch, m] of Object.entries(res.cloze)) {
          if (!m.hasChunk) failures.push(`${tag} cloze(${ch}): missing .opt-cloze-chunk span`);
          if (m.clippedX) failures.push(`${tag} cloze(${ch}): horizontal clipping (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
          if (m.clippedY) failures.push(`${tag} cloze(${ch}): vertical overflow (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
          if (m.outsideBtn) failures.push(`${tag} cloze(${ch}): chunk escaped button bounds (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
          if (m.keyOverlap) failures.push(`${tag} cloze(${ch}): chunk overlaps .opt-key (fs=${m.fs}, btn=${m.btnW}x${m.btnH})`);
        }
      }

      // Solo >= Dual monotonicity (strictly > on viewports where Solo is much wider)
      for (const k of ['zh-short', 'en-short']) {
        const sFs = modeMetrics.solo.tiers[k].fs;
        const dFs = modeMetrics.dual.tiers[k].fs;
        if (vp.strictSoloGtDual ? !(sFs > dFs) : !(sFs >= dFs)) {
          failures.push(`${vp.name} ${style} ${k}: solo (${sFs}px) must be ${vp.strictSoloGtDual ? '>' : '>='} dual (${dFs}px)`);
        }
      }
      // Cloze Solo strictly > Dual on all viewports (both option and prompt)
      const soloClozeFs = modeMetrics.solo.cloze.mm.fs;
      const dualClozeFs = modeMetrics.dual.cloze.mm.fs;
      if (!(soloClozeFs > dualClozeFs)) {
        failures.push(`${vp.name} ${style} cloze: solo (${soloClozeFs}px) must be > dual (${dualClozeFs}px)`);
      }
      if (!(modeMetrics.solo.clozePromptFs > modeMetrics.dual.clozePromptFs)) {
        failures.push(`${vp.name} ${style} cloze prompt: solo (${modeMetrics.solo.clozePromptFs}px) must be > dual (${modeMetrics.dual.clozePromptFs}px)`);
      }

      // Compact mobile phone height (375x620, e.g. iPhone SE / Safari toolbar):
      // .opt-clock-text, .opt-math (1x4) and .opt-cloze (2x2 'mm'/'ww') must fit cleanly inside viewport
      if (vp.width <= 520) {
        await page.setViewportSize({ width: 375, height: 620 });
        for (const mode of ['dual', 'solo']) {
          const compactIssues = await page.evaluate(async ({ style, mode, clozeChunks }) => {
            const { ctx } = await import('./js/state.js');
            const { applyThemeAndSoundUI } = await import('./js/ui.js');
            const { startBattle, renderQuestion } = await import('./js/battle.js');
            ctx.state.policy.artStyle = style;
            ctx.state.policy.playMode = mode;
            ctx.state.policy.autoTts = false;
            ctx.state.policy.bgmOn = false;
            ctx.state.policy.sfxOn = false;
            applyThemeAndSoundUI();
            startBattle(mode === 'solo' ? 'solo' : false);
            const p1 = ctx.battle.players[1];
            const issues = [];

            const cases = [
              {
                label: 'clock-text',
                q: {
                  word: { en: '3:30', zh: '三點三十分', hour: 3, minute: 30, timeStr: '3:30', isClock: true },
                  dir: 'clock2time', isMath: false, isClock: true, clockDir: 'clock2time', isPicture: false,
                  choices: [
                    { hour: 3, minute: 30, timeStr: '3:30', zh: '三點半' },
                    { hour: 4, minute: 15, timeStr: '4:15', zh: '四點十五分' },
                    { hour: 6, minute: 0, timeStr: '6:00', zh: '六點整' },
                    { hour: 9, minute: 45, timeStr: '9:45', zh: '九點四十五分' }
                  ],
                  correctIdx: 0, answered: false
                }
              },
              {
                label: 'math',
                q: {
                  word: { en: '7 + 8 = ?', zh: '15', isMath: true },
                  dir: 'en2zh', isMath: true, isClock: false, isPicture: false,
                  choices: [{ zh: '15' }, { zh: '14' }, { zh: '16' }, { zh: '13' }],
                  correctIdx: 0, answered: false
                }
              },
              {
                label: 'cloze',
                q: {
                  word: { en: 'summer', zh: '夏天' },
                  dir: 'cloze', isMath: false, isClock: false, isPicture: false,
                  clozeBefore: 'su', clozeAfter: 'er', clozeLen: 2,
                  choices: clozeChunks.map(en => ({ en })),
                  correctIdx: 0, answered: false
                }
              }
            ];

            for (const c of cases) {
              p1.currentQ = c.q;
              renderQuestion(1);
              const btns = Array.from(document.querySelectorAll('#options-p1 .opt-btn'));
              const b3 = btns[3]?.getBoundingClientRect();
              if (!b3) {
                issues.push(`${c.label}: missing 4th option button`);
              } else if (b3.bottom > window.innerHeight + 1) {
                issues.push(`${c.label}: 4th button clipped off-screen (bottom=${Math.round(b3.bottom)} > vh=${window.innerHeight})`);
              }
              if (c.label === 'cloze') {
                const minFs = mode === 'solo' ? 28 : 20;
                for (let j = 0; j < btns.length; j++) {
                  const btn = btns[j];
                  const chunk = btn.querySelector('.opt-cloze-chunk');
                  const fs = chunk ? parseFloat(getComputedStyle(chunk).fontSize) : 0;
                  const br = btn.getBoundingClientRect();
                  const cr = chunk ? chunk.getBoundingClientRect() : br;
                  if (fs < minFs) issues.push(`cloze(${clozeChunks[j]}): fs ${fs.toFixed(1)}px < ${minFs}px`);
                  if ((chunk && chunk.scrollWidth > chunk.clientWidth + 1) || btn.scrollWidth > btn.clientWidth + 1) {
                    issues.push(`cloze(${clozeChunks[j]}): clippedX (fs=${fs.toFixed(1)}, btn=${Math.round(br.width)}x${Math.round(br.height)})`);
                  }
                  if (cr.left < br.left - 0.5 || cr.right > br.right + 0.5 || cr.top < br.top - 0.5 || cr.bottom > br.bottom + 0.5) {
                    issues.push(`cloze(${clozeChunks[j]}): chunk escaped button bounds`);
                  }
                }
              }
            }
            return issues;
          }, { style, mode, clozeChunks: CLOZE_CHUNKS });
          for (const msg of compactIssues) {
            failures.push(`mobile-375x620 ${style} ${mode} ${msg}`);
          }
        }
        await page.setViewportSize({ width: vp.width, height: vp.height });
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

const sec = ((Date.now() - t0) / 1000).toFixed(1);
if (failures.length) {
  console.log(`✗ Quiz option typography & geometry matrix (${sec}s) — ${failures.length} failure(s):`);
  failures.slice(0, 20).forEach(f => console.log('    ' + f));
  if (failures.length > 20) console.log(`    ... and ${failures.length - 20} more`);
  process.exit(1);
}
console.log(`✓ Quiz option typography & geometry matrix (4 viewports × 2 styles × 2 modes × text + cloze + compact 375x620) (${sec}s)`);
console.log('\nall typography scenarios passed');
