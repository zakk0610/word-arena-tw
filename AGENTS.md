# AGENTS.md — Word Arena TW 協作守則

任何 AI 代理或開發者在 `zakk0610/word-arena-tw` 進行修改、commit 或 push 前，皆須遵守以下核心規則（完整架構與美術／文案／音效規範見 `docs/skills/`）。

## 1. Git 工作流（Solo Dev）
- 直接 rebase 到最新 `origin/main` 並推上 `main`，**不開 PR、不留 feature branch**。
- **推上前先徵得使用者同意**（除非該輪已明確授權推送）。
- **CL 小而獨立**：一個 commit 只處理單一主題；絕不提交 `node_modules/`、`dist/`、`test-results/` 或暫存檔。

## 2. 連動文件主動同步（不要反問使用者）
- 凡是修改影響到相關文件（`docs/word_arena_teaching_proposal.md`、`README.md`、`artbook*.html`、`assets/cyber/GALLERY.md`、`docs/skills/README.md`、`docs/game-dev-diary.md`、`docs/ai-agent-skill-dev-diary.md`、`AGENTS.md`、`LICENSE` 等），**直接一併更新，不要反問使用者「要不要順便更新」**。
- `feat:` commit 嚴禁以 `Docs-Checked:` 跳過 `dev-diary`；其餘純內部修正才可填寫 `Docs-Checked: <scope> (<至少6字具體理由>)`，且 **Gate 3B 禁止同一文件領域連續兩筆 commit 跳過未更新**（`commit-msg`、`pre-push` 與 CI 自動攔截）。

## 3. 零例外驗證與 Presubmit 閘門（小改動亦不得跳過）
任何改動都必須在本機通過驗證：

1. **五道 Presubmit 閘門＋文件／測試守門**（靜態文本快篩 ＋ Skill 專員背書 ＋ 連動文件與 **Gate 3B 累計防漏** ＋ 全專案文件一致性 ＋ **回歸單元測試**；`.githooks/commit-msg`、`.githooks/pre-push` 與 CI 自動執行）：
   ```bash
   npm run presubmit && npm run docs:guard && npm run test:guard
   ```
   - 凡命中專員範圍的檔案，須實際召喚對應 subagent 審核通過後，於 commit message 附上 `Sign-off: <role> (PASS)`（未實際跑過嚴禁偽造），並**依工作性質分級選用模型與精準送審**：
     - **`flash`（規則核對／純檢索）**：`professional-copy-reader`（文案去贅字、字數與禁用詞核對）與 `research`（檔案／呼叫點盤點）一律指定 `Model: "flash"`。
     - **`inherit`（跨模組推理／實機診斷）**：`web-perf-expert`（CDP 效能、跨視窗排版流與緩衝區實測）、`game-studio-subagents`（玩法取捨、數值與狀態機時序邊界）、`art-specialist`（像素與構圖驗收）維持 `Model: "inherit"`，不降級為 `flash`。
     - **送審前自檢＋聚焦 `git diff`（減少高階專員來回輪數）**：送審前主代理須先自檢特效／粒子上限與窄螢幕（如 `390×844`）排版同寬不重疊，且 Prompt 僅聚焦本次 `git diff` 相關檔案與行號，避免專員通讀無關大檔或多輪返工。
   - **抓到 Bug 必補 Unit Test（Gate 5）**：凡修改任一執行期領域（`state`、`distractors`、`wordbanks`〔含 `js/wordbank-*.js`〕、`battle`、`css`、`ui-app`、`presubmit`）或修復任何 Bug（含自測、subagent 審核與使用者回報），須於同一個 commit 補齊對應且具實質斷言的 `tests/unit/*.test.mjs`；`Tests-Checked: <scope> (<至少6字具體理由>)` 僅限純視覺／註解微調等無行為變更之例外，Bug 修復嚴禁跳過。
2. **單元測試（零依賴，約 1 秒，絕不跳過；日常可用 `npm run test:unit:dot` 精簡輸出）**：
   ```bash
   npm run test:unit:dot
   ```
3. **ESLint（抓 ES Module 漏 import/export，須 0 errors）**：
   ```bash
   npm run lint
   ```
4. **Playwright E2E 煙霧測試**：
   ```bash
   CHROME_PATH=/usr/bin/google-chrome npm run test:e2e
   ```
5. **單檔離線打包驗證**（有改 `index.html` 的 CSS `<link>` 或 `js/*.js` 的 `import`/`export` 時必跑）：
   ```bash
   node scripts/bundle-singlefile.mjs /tmp/test_bundle.html && rm -f /tmp/test_bundle.html
   ```

> 在新環境執行一次 `npm run hooks:install`（`npm ci` 透過 `prepare` 自動啟用），讓 `.githooks/commit-msg` 與 `.githooks/pre-push` 自動把關。

## 4. Rebase 後必重測 & 推後必盯 CI
- **禁止 rebase 後未重測就 push**。取得推送同意後，一律執行：
  ```bash
  git fetch && git rebase origin/main && npm run test:unit:dot && ([ ! -d node_modules ] || npm run lint) && git push origin main
  ```
  若 rebase 拉入新 commit 且涉及 UI／對戰邏輯，須一併重跑 E2E。
- **推上後必確認 CI 綠燈**：執行 `gh run list --limit 3` 並將 `gh run watch <run-id> --exit-status` 導向暫存檔避免洗版（失敗時再印出尾段），確認 `ci` 與 `pages-build-deployment` 皆為 `success` 才算完成；若失敗須立即修復。

## 5. 對話收尾學習沉澱（主動提醒 `/learn`）
- 凡該輪對話曾出現**使用者糾正、踩到環境／程式雷點、修補非明顯 Bug 或建立可重用新流程**，於任務收尾前必須主動執行以下兩件事之一：
  1. 直接列出 1～3 條可沉澱進 `AGENTS.md` 或 `docs/skills/` 的具體規則提案供使用者確認；
  2. 提醒使用者可在該對話直接輸入 `/learn` 將本輪經驗持久化為專案規則或個人 Skill（遠端對話寫入 repo 後須隨 commit 推送，其他新對話才會載入）。
- 若該輪僅為純查詢或無新教訓的例行微調，無須硬湊提案。

## 6. Token 節流與單輪收斂
- **先釐清再切片讀檔**：需求有歧義時，先以單次 `rg -n` 定位關鍵字並立刻詢問釐清，**嚴禁在確認範圍前預讀整份大檔**；讀檔一律帶 `StartLine`／`EndLine` 只讀目標區段（50～120 行）。
- **單一腳本一次驗完演算法與效能餘裕**：涉及評分權重、隨機抽樣或效能預算（如 `< 0.6ms`）時，先在單次腳本內同時驗完「正確性＋多輪防鎖死＋**≤ 70% 預算餘裕**（預留平行測試 CPU 抖動）」再寫入正式檔案，禁止多輪零碎改檔試跑。
- **指令與測試精簡輸出**：日常驗證優先合併指令並使用 `npm run test:unit:dot`；未推送 commit 補檔時用 `git reset --soft HEAD~1` 重新提交，避免局部 `--amend` 導致 `commit-msg` hook 漏計已提交的測試／文件。

## 7. 零卡頓效能紅線（腳本＋自動化測試永久把關）
- **Gate 1B 靜態效能快篩（`scripts/presubmit-gate.mjs`，`commit-msg`／`pre-push`／CI 即時攔截全站 `js/*.js` 與 `css/*.css`）**：禁止 `void *.offsetWidth` 等同步強制回流、Canvas `shadowBlur`、`backdrop-filter`、連續 `infinite` 動畫節點套用 `filter:`，以及旋轉 `conic-gradient`。
- **Gate 1C UI 圖示與立繪選擇器快篩（`scripts/presubmit-gate.mjs`）**：自動攔截 `js/ui-icons.js` 中 `class="ico-hi"` 混用 `stroke=`（須改 `class="ico-hi-stroke"`）或 `<g>`／`filter`、`js/ui-*.js`／`js/battle*.js` 直接對 `.textContent` 寫入 UI Emoji（須改 `setUiText()`），以及 `tests/e2e/*.mjs` 對立繪容器查詢裸 `svg`（須鎖定 `svg.hero-manga-svg`）。
- 嚴禁對 SVG 內部 `<g>` 套用 CSS `transform` 動畫、嚴禁在動畫節點或選角卡片群掛 CSS `filter`／`backdrop-filter`／粒子 `box-shadow` 或旋轉大面積 `conic-gradient`（由 `tests/unit/css-invariants.test.mjs` 自動攔截）。
- 嚴禁在首次使用者手勢（`ensureAudio()`／`unlockAudio()`）同步建立 `ConvolverNode` 或脈衝響應（一律非同步延後，由 `tests/unit/audio.test.mjs` 鎖定）。
- 嚴禁在 `js/ui-home.js`／`js/ui-setup.js` 使用 `void el.offsetWidth` 強制回流，或點選英雄時整組清空重建 WebP 卡片；對戰倒數條／ATB 條須維持 `contain` 隔離與 `0.5%` 量化快取，Canvas VFX 無主動攻勢時自動降頻至 ~30fps。

## 8. 專案詳細規範（`docs/skills/`）
- 開發流程與效能不變量：[word-arena-dev-workflow](./docs/skills/word-arena-dev-workflow/SKILL.md)
- UI 文案規範：[word-arena-copy-guidelines](./docs/skills/word-arena-copy-guidelines/SKILL.md)
- 音效與 BGM 規範：[word-arena-audio-design](./docs/skills/word-arena-audio-design/SKILL.md)
- 美術聖經：[word-arena-shonen-style](./docs/skills/word-arena-shonen-style/SKILL.md)（熱血王道）、[word-arena-cyber-style](./docs/skills/word-arena-cyber-style/SKILL.md)（賽博漫畫）
