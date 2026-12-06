# AGENTS.md — Word Arena TW 協作守則

任何 AI 代理或開發者在 `zakk0610/word-arena-tw` 進行修改、commit 或 push 前，皆須遵守以下核心規則（完整架構與美術／文案／音效規範見 `docs/skills/`）。

## 1. Git 工作流（Solo Dev）
- 直接 rebase 到最新 `origin/main` 並推上 `main`，**不開 PR、不留 feature branch**。
- **推上前先徵得使用者同意**（除非該輪已明確授權推送）。
- **CL 小而獨立**：一個 commit 只處理單一主題；絕不提交 `node_modules/`、`dist/`、`test-results/` 或暫存檔。

## 2. 零例外驗證閘門（小改動亦不得跳過）
任何對 `js/`、`css/`、`index.html`、`tests/` 的改動——包含只改 1 行預設名單（`DEFAULT_ROSTER`）、題庫、文案或常數——都必須在本地通過驗證：

1. **單元測試（零依賴，約 1 秒，絕不跳過）**：
   ```bash
   npm run test:unit
   ```
2. **ESLint（抓 ES Module 漏 import/export，須 0 errors）**：
   ```bash
   npm run lint
   ```
3. **Playwright E2E 煙霧測試**：
   ```bash
   CHROME_PATH=/usr/bin/google-chrome npm run test:e2e
   ```
4. **單檔離線打包驗證**（有改 `index.html` 的 CSS `<link>` 或 `js/*.js` 的 `import`/`export` 時必跑）：
   ```bash
   node scripts/bundle-singlefile.mjs /tmp/test_bundle.html && rm -f /tmp/test_bundle.html
   ```

> 建議在新環境執行一次 `npm run hooks:install`（`npm ci` 也會透過 `prepare` 自動啟用），讓 `.githooks/pre-push` 在每次 `git push` 前自動擋下未通過的測試。

## 3. Rebase 後必重測 & 推後必盯 CI
- **禁止 rebase 後未重測就 push**（避免多對話平行修改造成 HEAD 衝突而破測試）。取得推送同意後，一律執行：
  ```bash
  git fetch && git rebase origin/main && npm run test:unit && ([ ! -d node_modules ] || npm run lint) && git push origin main
  ```
  若 rebase 拉入新 commit 且涉及 UI／對戰邏輯，須一併重跑 E2E。
- **推上後必確認 CI 綠燈**：執行 `gh run list --limit 3` / `gh run watch <run-id> --exit-status`，確認 `ci` 與 `pages-build-deployment` 皆為 `success` 才算完成；若失敗須立即修復。

## 4. 專案詳細規範（`docs/skills/`）
- 開發流程與效能不變量：`docs/skills/word-arena-dev-workflow/SKILL.md`
- UI 文案規範：`docs/skills/word-arena-copy-guidelines/SKILL.md`
- 音效與 BGM 規範：`docs/skills/word-arena-audio-design/SKILL.md`
- Style 1／Style 2 美術聖經：`docs/skills/word-arena-shonen-style/`、`docs/skills/word-arena-cyber-style/`
