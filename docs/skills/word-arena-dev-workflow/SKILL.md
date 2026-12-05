---
name: word-arena-dev-workflow
description: Word Arena TW solo-dev Git workflow, push-approval gate, verification checklist (ESLint, unit tests, Playwright E2E, single-file bundler), CSS/ESM modularization rules, and core performance invariants. Use whenever refactoring, fixing bugs, optimizing, or preparing commits/pushes in zakk0610/word-arena-tw.
---
# Word Arena TW — 開發、驗證與發佈規範

操作 `zakk0610/word-arena-tw` 時，必須遵守以下由使用者確立的開發流程與工程不變量：

## 1. Git 工作流與推送門檻（Solo Dev）
- **只有一位開發者**：直接 rebase 到最新 `origin/main` 並推上 `main`，**不開 PR、不留 feature branch**（若有臨時分支必須刪除）。
- **推上前一定要先問使用者**（除非使用者在該輪明確授權「推上」）：先在本地完成 commit 與驗證，列出 commit 清單與測試結果，取得同意後再 `git fetch && git rebase origin/main && git push origin main`。
- **CL 越小越獨立越好**：一次只做一個主題或拆分一個大函式，不把無關修改混在同一個 commit。
- **不進垃圾檔**：絕不提交 `node_modules/`、`dist/`、`test-results/` 或暫存測試檔。

## 2. 推送前必跑驗證清單（全專案單一 QA 標準）
> 注意：`node --check` 只能抓單檔語法錯誤，抓不到跨模組漏 import／export 導致的執行期 `ReferenceError`，因此必跑 ESLint 與測試。

1. **Lint（抓 ES Module 缺漏 import/export）**：`npm run lint`（須為 0 errors）
2. **單元測試**：`npm run test:unit`（`node --test "tests/unit/*.test.mjs"`，含詞庫／數學／時鐘與 `state.js` 遷移／`sanitizePolicy`）
3. **E2E 煙霧測試**：`CHROME_PATH=/usr/bin/google-chrome npm run test:e2e`（雲端 VM 下載 Chromium 會被擋，務必帶 `CHROME_PATH` 用系統 Chrome；CI 上由 `.github/workflows/ci.yml` 自動裝 Playwright Chromium）
4. **單檔離線打包驗證**：只要改到 `index.html` 的 CSS `<link>` 或 `js/*.js` 的 `import`/`export`，必跑：
   ```bash
   node scripts/bundle-singlefile.mjs /tmp/test_bundle.html && rm -f /tmp/test_bundle.html
   ```
5. **純重構確認**：無行為變更的大函式拆分應比對字串常數無增減、隨機數呼叫順序不變。
6. **推上後確認 CI**：用 `gh run list --limit 3` / `gh run watch` 確認 GitHub Actions `ci` 與 Pages 部署皆綠燈。

## 3. 核心架構、模組拆分與效能不變量（避免回歸）
- **CSS / ESM 模組拆分**：
  - 單一 CSS 過大時依「層疊順序」拆檔，並在 `index.html` 使用**平行 `<link rel="stylesheet">`** 載入（**勿用 `@import` 瀑布流**），同時維持 `scripts/bundle-singlefile.mjs` 相容。
  - 拆分大型 Vanilla JS（如 `ui.js`、`battle.js`）時保留原檔名作 **Facade**（`export * from './sub-module.js'`），維持既有呼叫端零改動。
- **`localStorage` 瘦身**：`saveState()` 與 `loadState()` 遷移寫入皆透過 `buildPersistableState()` 排除 `builtin` 題庫（維持 `< 3 KB`，避免重複寫入 60 KB 內建題庫）；姓名 `oninput` 採 250ms debounce。
- **Policy 驗證**：任何來自 `localStorage` 或備份匯入（`app.js`）的 `policy` 都必須經過 `sanitizePolicy()`（`js/state.js`）。
- **HUD 零待機回流**：`battleTick()`（`js/battle-hud.js`）對倒數條使用 `transform: scaleX()` + DOM 快取與髒檢查，`#timer-text-p1/p2` 維持 `contain: strict` 與固定寬度，能量珠重用既有節點不重建 `innerHTML`。
- **Style 2 WebP 按需載入**：`renderCyberHeroSvg(heroId, gender, opts)` 預設只輸出 `sprite-main`，僅對戰內的 `renderBattleHeroSvg()` 傳入 `{ includeStates: true }` 載入 `_dmg` / `_ko`。
- **VFX 跨更新率與繪製效能**：`js/vfx.js` 的 `startVfxLoop()` 必須以 `step = dtMs / 16.6667` 與 `ambientStepAccum` 歸一化（確保 60Hz / 120Hz 一致）；禁止在熱迴圈使用 Canvas `shadowBlur` 或每顆粒子呼叫 `ctx.save()/restore()`。
- **名冊版本與快取**：修改 `DEFAULT_ROSTER` 時注意 `ROSTER_VERSION`；若沒升版號，舊瀏覽器的 `localStorage` 會沿用舊名單，只有新訪客或清快取才會看到新名單。
