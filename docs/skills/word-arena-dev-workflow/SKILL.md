---
name: word-arena-dev-workflow
description: Word Arena TW solo-dev Git workflow, push-approval gate, mandatory pre-push & post-rebase verification (ESLint, unit tests, Playwright E2E, single-file bundler), CSS/ESM modularization rules, and core performance invariants. Use whenever editing any code, data (roster/wordbanks), tests, or copy, or preparing commits/pushes in zakk0610/word-arena-tw.
---
# Word Arena TW — 開發、驗證與發佈規範

操作 `zakk0610/word-arena-tw` 時，必須遵守以下由使用者確立的開發流程與工程不變量：

## 1. Git 工作流與推送門檻（Solo Dev）
- **只有一位開發者**：直接 rebase 到最新 `origin/main` 並推上 `main`，**不開 PR、不留 feature branch**（若有臨時分支必須刪除）。
- **推上前一定要先問使用者**（除非使用者在該輪明確授權「推上」）：先在本機完成 commit 與完整驗證，列出 commit 清單與測試結果，取得同意後再推送。
- **Rebase 後必重測（防平行對話踩雷）**：拿到推送同意後，推送指令一律綁定驗證：
  ```bash
  git fetch && git rebase origin/main && npm run test:unit:dot && ([ ! -d node_modules ] || npm run lint) && git push origin main
  ```
  只要 `git rebase origin/main` 拉入任何遠端新 commit，**不可沿用 rebase 前的測試結果直接 push**；若新進 commit 或自身改動涉及 UI／對戰流程，亦須重跑 E2E。
- **本機 `commit-msg` 與 `pre-push` 防呆**：執行 `npm run hooks:install`（或 `npm ci`）啟用 `.githooks/commit-msg`（執行 `scripts/presubmit-gate.mjs --commit-msg`）與 `.githooks/pre-push`（執行 `scripts/presubmit-gate.mjs --ci`、`--check-docs`、`npm run test:unit:dot` 與 `npm run lint`）。
  - **未推送 commit 補檔技巧**：`.githooks/commit-msg` 係檢查 `git diff --cached`（相對 `HEAD`）；若需將補丁併入上一筆尚未推送的 commit，先執行 `git reset --soft HEAD~1` 讓程式碼、測試與連動文件同時回到暫存區再 `git commit`，勿直接對單一檔案 `git commit --amend` 以免誤觸 Gate 3／Gate 5。
- **連動文件主動同步（不要反問使用者）**：凡本次修改影響到相關文件（`docs/word_arena_teaching_proposal.md`、`README.md`、`artbook*.html`、`assets/cyber/GALLERY.md`、`docs/skills/README.md`、開發日記、`AGENTS.md` 等），**直接一併更新，不要反問使用者「要不要順便更新」**；`feat:` 嚴禁以 `Docs-Checked:` 跳過 `dev-diary`，且 Gate 3B 禁止同一文件領域連續兩筆 commit 跳過未更新（其餘單次純內部修正須填至少 6 字具體理由）。
- **CL 越小越獨立越好**：一次只做一個主題或拆分一個大函式，不把無關修改混在同一個 commit。
- **不進垃圾檔**：絕不提交 `node_modules/`、`dist/`、`test-results/` 或暫存測試檔。
- **對話收尾主動提醒 `/learn`**：凡本輪對話有使用者糾正、修補非明顯雷點或建立可重用新流程，收尾前須主動摘要 1～3 條可寫入 `AGENTS.md`／`docs/skills/` 的規則提案，並提醒使用者可輸入 `/learn` 持久化（遠端對話須推送至 repo 或存成個人 Skill，後續新對話才會生效）。

## 2. 推送前必跑驗證清單（全專案單一 QA 標準）
> 注意：
> - **零例外原則**：任何對 `js/`、`css/`、`index.html`、`tests/` 的修改——**包含只改 1 行預設名單（`DEFAULT_ROSTER`）、題庫、文案或常數**——一律禁止跳過單元測試（零依賴、約 1 秒；日常可用 `npm run test:unit:dot` 精簡輸出）。
> - `node --check` 只能抓單檔語法錯誤，抓不到跨模組漏 import／export 導致的執行期 `ReferenceError`，因此必跑 ESLint 與測試。
> - **雲端 VM 依賴安裝**：若環境尚無 `node_modules/`，執行 `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci` 可快速安裝 `eslint`／`playwright` 並啟用 `.githooks`（避開 Chromium 下載失敗）。
> - **測試輔助函式慣例**：`tests/unit/css-invariants.test.mjs` 若需呼叫 `vfx.js`，須於該 `test(..., async () => ...)` 內動態 `await import('../../js/vfx.js')`；`tests/unit/endless-regressions.test.mjs` 的 `cleanupBattleResources()` 為模組頂層匯入，非 `withBattleHarness()` 回呼屬性。

1. **五道 Presubmit 閘門＋文件／測試守門**：`npm run presubmit && npm run docs:guard && npm run test:guard`（靜態文本快篩、Skill 專員背書、連動文件與 **Gate 3B 累計防漏**、全專案文件一致性與**回歸單元測試**）：
   - 命中專員範圍須實際跑過對應 subagent 審核並附上 `Sign-off: <role> (PASS)`，且**依工作性質分流模型**：規則核對／檢索型（`professional-copy-reader`、`research`）一律用 `Model: "flash"`；跨模組狀態推理與實機診斷型（`web-perf-expert`、`game-studio-subagents`、`art-specialist`）維持 `Model: "inherit"`（送審前先自檢特效上限與 `390×844` 窄螢幕排版不重疊，並在 Prompt 聚焦本次 `git diff` 區段以單輪過關、避免多輪重測燒 token）。
   - 凡修改執行期領域（`state`、`distractors`、`wordbanks`〔含 `js/wordbank-*.js`〕、`battle`、`css`、`ui-app`、`presubmit`）或修復任何 Bug，皆須於同 commit 補齊對應且具實質斷言的 `tests/unit/*.test.mjs`；`Tests-Checked: <scope> (<至少6字具體理由>)` 僅限純視覺／註解微調等無行為變更之例外，Bug 修復嚴禁跳過。
2. **Lint（抓 ES Module 缺漏 import/export）**：`npm run lint`（須為 0 errors）
3. **單元測試**：`npm run test:unit:dot`（或完整 TAP 輸出 `npm run test:unit`，含題庫／數學／時鐘、干擾項／拼字填空、`state.js` 遷移／`sanitizePolicy`、對戰行為回歸、CSS 不變量、零依賴純 JS WebP 像素對稱／Stand→DMG 接地連續性與對戰設定頁朝向測試 `sprites-facing.test.mjs` / `setup-facing.test.mjs`，以及 `presubmit-gate` 測試）
   - **傷害／機率測試必固定 `Math.random`**：凡測試 `handleAnswer()` 或戰鬥傷害倍率／扣血門檻，必須在測試區段固定 `Math.random`（並於 `finally` 還原），避免 10% 隨機暴擊／閃避造成 CI 偶發紅燈。
   - **效能門檻預留平行負載餘裕**：`node --test` 會多檔平行競爭 CPU，任何微基準測試（如 `< 0.6ms`/題）單獨試跑時須壓在上限的 **≤ 70%**（如 `≤ 0.42ms`），避免 `pre-push` 或 CI 平行執行時超標。
   - **Mock DOM 同步與 `cloze` E2E 確定性**：單元測試 Mock DOM 的 `set innerHTML` 須同步更新 `textContent`（剝除 `<svg>` 與標籤）；對 `wb-star-3` 做 `cloze` E2E 時須允許推進跳過 `<3` 字母退回詞（`in`／`on`），避免 CI 隨機紅燈。
4. **E2E 煙霧測試**：`CHROME_PATH=/usr/bin/google-chrome npm run test:e2e`（雲端 VM 下載 Chromium 會被擋，務必帶 `CHROME_PATH` 用系統 Chrome；CI 上由 `.github/workflows/ci.yml` 自動裝 Playwright Chromium）
5. **單檔離線打包驗證**：只要改到 `index.html` 的 CSS `<link>` 或 `js/*.js` 的 `import`/`export`，必跑：
   ```bash
   node scripts/bundle-singlefile.mjs /tmp/test_bundle.html && rm -f /tmp/test_bundle.html
   ```
6. **純重構確認**：無行為變更的大函式拆分應比對字串常數無增減、隨機數呼叫順序不變。
7. **推上後確認 CI（結案必備）**：`git push` 後必用 `gh run list --limit 3` 並將 `gh run watch <run-id> --exit-status` 導向暫存檔避免洗版（失敗時再印出尾段），確認 GitHub Actions `ci`（`.github/workflows/ci.yml` 維持 `fetch-depth: 10` 供 `presubmit-gate.mjs --ci` 比對 `HEAD~1` 與 Gate 3B 連續紀錄）與 `pages-build-deployment` 皆綠燈才可回報完成；若紅燈須立即修復，不可把紅燈留在 `main`。

## 3. 核心架構、模組拆分與效能不變量（避免回歸）
- **CSS / ESM 模組拆分**：
  - 單一 CSS 過大時依「層疊順序」拆檔，並在 `index.html` 使用**平行 `<link rel="stylesheet">`** 載入（**勿用 `@import` 循序阻塞**），同時維持 `scripts/bundle-singlefile.mjs` 相容。
  - 拆分大型 Vanilla JS（如 `ui.js`、`battle.js`）時保留原檔名作 **Facade**（`export * from './sub-module.js'`），維持既有呼叫端零改動。
- **`localStorage` 瘦身**：`saveState()` 與 `loadState()` 遷移寫入皆透過 `buildPersistableState()` 排除 `builtin` 題庫（維持 `< 3 KB`，避免重複寫入 60 KB 內建題庫）；姓名 `oninput` 採 250ms debounce。
- **Policy 驗證**：任何來自 `localStorage` 或備份匯入（`app.js`）的 `policy` 都必須經過 `sanitizePolicy()`（`js/state.js`）。
- **HUD 零待機重排（Reflow）與量化更新**：`battleTick()`（`js/battle-hud.js`）對倒數條、ATB 條與連點條使用 `transform: scaleX()` 並量化為 `0.5%` 步進（`Math.round(ratio * 200) / 200`）＋ DOM 變更快取（`_lastTimerScale`／`_lastAtbScale`），`#timer-text-p1/p2` 維持 `contain: strict` 與固定寬度，`.timer-track`／`.enemy-atb-track` 維持 `contain: layout style paint`，能量珠重用既有節點不重建 `innerHTML`。
- **雙風格 WebP 依需延後載入**：`renderShonenHeroSvg()` 與 `renderCyberHeroSvg()` 預設只輸出 `sprite-main`，僅對戰內的 `renderBattleHeroSvg()` 傳入 `{ includeStates: true }` 並透過 `data-href` ＋ `hydrateBattleSprites()` 延後載入 `_dmg` / `_ko`。
- **VFX 跨更新率與待機 30fps 節流**：`js/vfx.js` 的 `startVfxLoop()` 必須以 `step = dtMs / 16.6667` 與 `ambientStepAccum` 正規化（確保 60Hz / 120Hz 一致）；當畫面僅有常駐待機特效（無攻擊彈道／光束／浮動數字）時須以 `idleDrawAccumMs >= 32` 降頻至 ~30fps 重繪，出招瞬間即回復 60Hz/120Hz；禁止在熱迴圈使用 Canvas `shadowBlur` 或每顆粒子呼叫 `ctx.save()/restore()`。
- **反卡頓紅線（由 `scripts/presubmit-gate.mjs` Gate 1B 於 `commit-msg` 秒攔，並由 `tests/unit/css-invariants.test.mjs` 與 `tests/unit/audio.test.mjs` 自動鎖死）**：
  - **全站靜態效能快篩（Gate 1B，涵蓋所有 `js/*.js` 與 `css/*.css`）**：commit 當下自動攔截 `void *.offsetWidth/offsetHeight/getBoundingClientRect()` 強制回流、Canvas `shadowBlur != 0`、`backdrop-filter`、`infinite` 循環動畫＋`filter:`，以及 `infinite` 循環旋轉 `conic-gradient`。
  - **禁 SVG 內部 `<g>` 跑 CSS transform 動畫／禁 `backdrop-filter` 掛動畫元素**：Blink 無法將 SVG `<g>` 動畫送上 GPU compositor（會導致首頁待機 `60 Layouts/s`）；`.home-emblem-svg` 不得掛 `filter: drop-shadow`，`.home-word-chip` 不得掛 `backdrop-filter`。
  - **禁動畫節點或選角卡片群掛 CSS `filter`／粒子 `box-shadow`／旋轉大面積 `conic-gradient`**：`.hero-option` 以 `opacity`＋框線區分選取（禁 20+ 個 offscreen filter 層）；`.hero-live-art` 與 `.boss-aura .ki-aura` 禁動態 `filter`；`.hero-live-bg` 禁連續旋轉；`.hero-live-sparks i` 禁 `box-shadow`。
  - **禁首次手勢同步建構 `ConvolverNode`／IR**：`ensureAudio()`／`unlockAudio()` 同步路徑內不得呼叫 `createConvolver()`（會造成首次點擊 `120–217ms` 凍結），空間混響節點一律以非同步排程延後掛載。
  - **禁同步強制回流與無謂整組重建**：`js/ui-home.js` 與 `js/ui-setup.js` 嚴禁 `void el.offsetWidth` 強制回流（改用 `requestAnimationFrame`）；`renderHeroGrid()` 須依 `gridKey` 原地更新選取 class 而不清空重建 WebP 卡片；`renderHomeShowcase()` 於首頁隱藏時僅標記 `_homeShowcaseDirty` 延後繪製。
- **名冊版本與快取**：修改 `DEFAULT_ROSTER` 時注意 `ROSTER_VERSION`（若沒升版號，舊瀏覽器的 `localStorage` 會沿用舊名單，只有新訪客或清快取才會看到新名單），且修改後必跑 `npm run test:unit`。
- **影分身對等與防破綻不變量（Shadow-Clone Parity）**：`solo.clone` 啟用時，本尊（`#fighter-p2`）與所有可見分身（`CLONE_GHOST_IDS`）在靜態與動態皆不得有「本尊限定」辨識破綻：
  - 透過 `slotFx` 洗牌指派互不重複的純 GPU `clone-fx-0..4`（含實心與半透輪替，維持零 CSS `filter`/`box-shadow`）與 Canvas 地面特效，且本尊與分身立繪須傳入一致的 `visualMutId`。
  - 敵方出招時 `triggerAttackAnimation(2)` 須讓本尊與所有可見分身**同步執行動畫與 `dashTrail`**，`spawnAttackVfx(2)` 須自所有存活槽位**隨機抽選彈道起點**（嚴禁寫死 `realSlot`）。
  - `cleanupBattleResources()` 與 `resetAttackAnims()` 須同步清理本尊與所有 `CLONE_GHOST_IDS` 的 `clone-fx-*`、`dataset.cloneFx`、`ATK_ANIM_CLASSES` 與 `--dash-x`/`--dash-y`；單元測試驗證 `restartAnimClass()` 結果前須呼叫 `flushRafs()`。
- **HUD Flex-End 子項寬度不變量**：`.hud-side.p1`／`.hud-side.p2` 採垂直 Flex（P2 為 `align-items: flex-end`），任何新增於血條下方的子條／狀態列皆須明定 `width: 100%`（或 `align-self: stretch`），並於送審前自檢 `390×844` 與 `1280×900` 是否與 `.hp-shell` 同寬，避免 `flex: 1; min-width: 0` 軌道坍縮為 `2px`。
- **延遲命中計時器雙重競態防護**：凡透過 `scheduleBattleTimer(..., impactDelay, { key })` 排程的敵方攻擊／反擊／突襲，皆須實作雙重保護：(1) 於 `onWrongOrTimeout`、`triggerSuperMove`、`advanceSoloStage`、`cleanupBattleResources` 主動取消待決計時器；(2) 於命中回呼內檢查 `ended`、`superFreeze`、`tapRush?.active`、`stageAdvancing`、`awaitingContinue`、`awaitingBlessing` 與攻擊方 `hp <= 0`。
- **高層起手狀態對齊與公平計分**：新增跳層或中段起手入口時，`createBattleState()` 須與 `enterEndlessFloor()` 完整對齊高層特性初始化（如 `blood_pact`、`mirrorShieldHp`、`bossCharged`、`superTier`、`atb`），且累計層數統計須區分「最高突破層數（`clearedFloors`）」與「本局實質通關數（`runClearedCount`）」，嚴禁將跳過樓層灌水計入累計紀錄。
- **頁面選字範圍與觸控隔離不變量**：嚴禁於 `css/base.css` 的萬用選擇器 `*` 設定 `user-select: none`（會封死首頁、設定頁、詞庫與結算複習的複製功能）；僅於 `#view-battle` 與 `button` 套用 `user-select: none`／`-webkit-touch-callout: none`，並由 `tests/unit/css-invariants.test.mjs` 鎖定。
- **繁中大標題銳利度不變量**：`.hero-title` 等大號繁體中文標題須設 `font-synthesis: none`（避免微軟正黑體／蘋方體缺 `900` 字重被瀏覽器合成假粗體糊邊），且禁止於亮底加淺色硬偏移 `text-shadow`、雙向色差偏移陰影或合成 `font-style: italic`，並於 `tests/unit/css-invariants.test.mjs` 鎖定防回歸。
- **雙風格客製向量 UI 圖示紅線（Gate 1C＋`tests/unit/ui-icons.test.mjs` 自動把關）**：動態含圖示 UI 文字一律走 `setUiText()`／`iconizeHtml()`／`renderUiIcon()`（保留看圖題單字本體與學生名單原字）；`js/ui-icons.js` 描邊高光走 `class="ico-hi-stroke"`（禁 `.ico-hi` 配 `stroke=`）、零 `<g>`／`filter`、`pointer-events: none`，且含立繪容器之 E2E 查詢須鎖定 `svg.hero-manga-svg`。

## 4. Token 節流紀律（減少 Context 膨脹與來回輪數）
- **先問再讀、只讀切片**：遇到跨模組歧義（如「發音題」可能指英文聽音、注音或填空），先用一次 `rg -n` 確認候選位置即呼叫 `ask_question`，確認後僅以 `StartLine`／`EndLine` 讀取相關函式，禁止預讀整份數百行檔案。
- **單次腳本收斂演算法微調**：調整權重、隨機抽樣或熱迴圈效能時，於單次腳本一併跑完代表性樣本、百輪多樣性壓力測試與效能計時，一次收斂後再編輯正式檔案。
