# AI Agent, Subagent & Skill Engineering Diary — Field Playbook

> Project-agnostic AI agent, subagent, and Skill engineering patterns distilled from building [Word Arena TW](./game-dev-diary.md). Continuously updated as recurring failure modes are converted into permanent guardrails.

---

## 1. The 4-Layer Agent Governance Stack

Chat rules evaporate across sessions or parallel runs. Push recurring rules into a **4-Layer Governance Stack**:

| Layer | Mechanism | Scope | What It Solves |
| :--- | :--- | :--- | :--- |
| **L1 — Repo Constitution** | Root [`AGENTS.md`](../AGENTS.md) (<80 lines) | Auto-loaded in **every** conversation | Non-negotiable Git workflow, zero-exception test gates, rebase-then-retest, CI watch. |
| **L2 — Mechanical Guardrails** | `scripts/presubmit-gate.mjs`, `.githooks/commit-msg` & `pre-push`, CI, invariant unit tests, asset SHA-256 manifests | Enforced by software, **not LLM memory** | Stops "just a 1-line edit" complacency, doc drift, broken module imports, CSS regressions, and wrong-facing AI sprites. |
| **L3 — Project Domain Skills** | [`docs/skills/word-arena-*`](./skills/) | Loaded on demand per task domain | Encodes project-specific taste (art bibles, copy laws, audio recipes, perf invariants) so fresh sessions never regress to generic AI defaults. |
| **L4 — Clean-Context Global Subagents** | `web-perf-expert`, `professional-copy-reader`, `game-studio-subagents`, ad-hoc Art QA | Reusable across **all** your repos | Breaks author blindness and LLM sycophancy via fresh-context, adversarial, evidence-driven audits. |

**Rule of Thumb**: When a bug happens twice, push enforcement as close to **L2** as possible. Prose rules (L1/L3) degrade under long context; mechanical checks (L2) do not.

---

## 2. Hard-Won Lessons (Real Failures → Reusable Patterns)

### Lesson 1 — Never Trust LLM Discipline on "Tiny Edits" or Parallel Rebases
- **Incident**: Parallel conversations edited a single-line default data list and a new quiz mode; `main` CI broke twice in one day (`ae791a6` → `fa1bdef`).
- **Root cause**: Agents rationalize that 1-line data/copy tweaks don't need tests, and assume pre-rebase green results stay valid after `git rebase origin/main`.
- **Permanent fix (`ded50d8`, `57d41b4`, `2b49d1e`)**:
  1. Chain rebase + test + push into one atomic command in `AGENTS.md`:
     ```bash
     git fetch && git rebase origin/main && npm run test:unit && ([ ! -d node_modules ] || npm run lint) && git push origin main
     ```
  2. Enforce it mechanically with `.githooks/pre-push` (auto-enabled via `package.json`'s `prepare` script), and require `gh run watch <run-id> --exit-status` after every push.
  3. Decouple fragile tests from volatile user data so legitimate 1-line updates stop causing false-positive test failures.

### Lesson 2 — Syntax Checks (`node --check`) Are Blind to Modular Bugs
- **Incident (PR #1)**: A duplicate `import` broke the entire zero-build ES Module graph and hid 4 missing cross-module `export`s (`ReferenceError` at runtime), while single-file syntax checks reported green.
- **Minimum verification pyramid (`9812ad9`)**:
  1. **ESLint (`sourceType: "module"`, `no-undef`)** — catches missing imports/exports in <1s.
  2. **Zero-dependency unit suite (`node:test`)** — runs in <1s so verification stays cheap enough to execute on every edit.
  3. **Headless browser E2E smoke test** — fails hard on *any* `pageerror` or console error across real user journeys. *(Cloud VM tip: when Playwright Chromium downloads are blocked, pass `CHROME_PATH=/usr/bin/google-chrome`.)*

### Lesson 3 — Clean-Context Subagents Beat Self-Review
Self-review in the same session rubber-stamps its own blind spots and sunk-cost bias. Delegate pre-ship audits to **fresh-context, narrowly-scoped specialist subagents**:

1. **Empirical Performance Specialist (`web-perf-expert`)**:
   - Demand **measured runtime telemetry** (Playwright + CDP metrics, rAF frame histograms, 4G RTT throttling, 2×2 isolation tests, GC heap checks)—never speculative code opinions.
   - *Proof ([game-dev-diary.md](./game-dev-diary.md))*: Surfaced a 3.67× first-paint bottleneck, +99% low-end FPS gain, -1.7 MB offline bundle bloat, and a frozen CSS animation—none caught by static review.
2. **Subtraction-First Copy Auditor (`professional-copy-reader`)**:
   - Counter AI **Additive Bias** (constantly piling on pills, badges, subtitles, duplicate buttons, and dev jargon). Run strictly **read-only** (`enable_write_tools: false`) with three checks: the **Subtract-First Test** (*"If we delete this text, does comprehension suffer? If not, DELETE it"*), **One-Screen Zero-Duplication**, and a mandatory **Post-Edit Final Diff Gate**.
   - *Proof ([game-dev-diary.md](./game-dev-diary.md))*: Stripped duplicate toggles, dead DOM widgets, redundant labels, leftover foreign SFX, and mixed terminology across multiple pre-ship passes.
3. **Blind Playtester (`game-studio-subagents`)**:
   - **Never give `blind_playtester` the design doc or PR summary.** Hand them only the runnable app so they uncover genuine onboarding friction that unit and E2E tests miss.
4. **Subagent Permission & Token Hygiene**:
   - Default reviewers to `enable_write_tools: false`. When profiling/simulation roles need shell execution (`enable_write_tools: true`), explicitly forbid editing tracked repo files (scratch scripts live in `/tmp` and get deleted).
   - Never point subagents at giant generated outputs (e.g., base64-inlined single-file bundles); always target clean modular source paths.

### Lesson 4 — Turn AI Image Generation into an Engineering Pipeline
Generating consistent multi-state sprites across contrasting dark and bright themes required burning through hundreds of early drafts until we replaced subjective prompts with quantifiable gates (full art bibles: [`word-arena-cyber-style`](./skills/word-arena-cyber-style/SKILL.md), [`word-arena-shonen-style`](./skills/word-arena-shonen-style/SKILL.md); case studies in [game-dev-diary.md](./game-dev-diary.md)):

1. **Quantified Automated Gates**: Enforce grayscale `25%` squint tests on **all** live stage backgrounds, adjacent value-delta thresholds (`|ΔV| ≥ 20%`), alpha-mask dark-pixel caps (`≤ 30%`), and body-height normalization (**sole-to-crown**, never weapon bounding box) for `±5%` head-size/eye-line parity.
2. **Explicit Environment Laws**: Write opposite contrast specs for dark stages (high-key neutrals + `V ≥ 26%` cloth floor + `2–4px` hard cel rim-light) vs. bright stages (`4–5px` dark outlines + dark grounding anchors + white buffers against matching skies).
3. **Base-Pose Sign-Off + Single-Anchor Anti-Drift Redraws**: Never batch-generate variants (`DMG`, `KO`, `Cut-In`) until 100% of base poses pass QA; then pass each locked base sprite as the reference anchor to every derived state. When fixing an existing sprite's facing or pose, **never naively horizontal-flip asymmetric art** (flips already-aligned gaze, cape, or DMG steam backwards) and **never chain a retry off an unapproved/style-drifted intermediate draft**—always re-anchor directly to original production sprites + sibling roster refs so brushwork and costume never drift.
4. **Explicit Negative Specs**: Enumerate strictly forbidden AI failure modes in tables (gender/expression drift, extra anatomy, commercial IP tropes, weapon-face clipping, stray text in cut-ins, duplicate accessory slots, hue bleed across characters).
5. **Deterministic Chroma-Key Pipeline**: Ban airbrush haze/fog inside prompts so 2D edges extract cleanly; match backdrop color to avoid palette collision (magenta for green characters, green for others) and run deterministic BFS flood-fill + 2px border despill.
6. **Lock Visual Fixes in Zero-Dependency Pixel Unit Tests**: Encode recurring visual bugs as fast L2 unit tests—not just static CSS assertions ([`css-invariants.test.mjs`](../tests/unit/css-invariants.test.mjs)) and SHA-256 manifests, but a zero-dependency pure-JS RFC 9649 WebP alpha decoder ([`webp-alpha.mjs`](../tests/unit/webp-alpha.mjs)) + pixel-level silhouette symmetry IoU & Stand→DMG ground-line continuity tests ([`sprites-facing.test.mjs`](../tests/unit/sprites-facing.test.mjs)) and rendered Setup UI facing tests ([`setup-facing.test.mjs`](../tests/unit/setup-facing.test.mjs)) running in `<1s` with zero browser/Pillow dependencies, while asserting single-source-of-truth artbook sprite paths with zero duplicated copies.

### Lesson 5 — Prototype Non-Visual Systems with Interactive Audition Artifacts
Before wiring procedural audio, animations, or color themes into production, build a standalone interactive HTML sandbox running the **exact production logic** with side-by-side toggles (see [`word-arena-audio-design`](./skills/word-arena-audio-design/SKILL.md)). Lock human sign-off in the sandbox, then integrate.

### Lesson 6 — Treat Skills & Docs Like Versioned Code (Enforce Doc Sync & Regression Tests in Presubmit)
- **Split Project vs. Global Skills**: Commit domain-coupled specs (art bibles, copy laws, audio recipes) in-repo under `docs/skills/`; keep project-agnostic auditors (perf, copy, blind playtester) as account-level global skills reusable across every repo.
- **Grow Skills from Real Failures**: Start lean on Day 0; whenever you correct the agent or fix a recurring mistake, append the exact rule + concrete bad/good example to the right Skill instead of leaving it buried in chat history.
- **Never Rely on Reminders (or Asking the User) for Doc Sync or Bugfix Unit Tests**: Agents routinely ask *"Would you like me to also update README / docs?"* and ship review-caught bugfixes with tests covering only one layer (e.g., algorithm tests added while battle-layer or CSS fixes go untested). Enforce proactive co-change mechanically inside a single **5-gate presubmit script** (`scripts/presubmit-gate.mjs` wired to `.githooks/commit-msg`, `.githooks/pre-push`, CI, `npm run presubmit`, `npm run docs:guard`, and `npm run test:guard`, with `--audit <rev>` for historical backtesting):
  1. **Static Copy Lint** on user-facing docs/UI.
  2. **Specialist Sign-Off Routing** (`Sign-off: <role> (PASS)` whenever files enter a specialist's strike zone).
  3. **Co-Change Doc Gate + Cumulative Streak Guard (`Gate 3B` / `npm run docs:guard`)**: Per-commit `Docs-Checked:` escape hatches invite *"Death by a Thousand Skips"*—agents rationalize skipping docs on 4–5 consecutive "small" commits until the user catches stale diaries/skills. Close the loophole mechanically: reject short `<6-char`/lazy `Docs-Checked:` reasons, forbid `feat:` commits from skipping `dev-diary`, cover artbooks/tests/CI/hooks in trigger patterns, and run `evaluateDocSyncStreak()` across `commit-msg`, `pre-push` (`--check-docs`), and CI so **2 consecutive skips on the same doc scope hard-block commit and push**.
  4. **Repo-Wide Doc Integrity Gate** (verifies skills index completeness, artbook links, zero broken relative markdown links, living-doc header hygiene, live code-to-doc count parity, and Skill-vs-unit-test spec parity such as Shonen Cut-In dimensions).
  5. **Regression Unit-Test Gate** (maps every runtime code & CSS domain to its matching unit test suite, verifies modified test files target the changed domain via suite mapping or module import/reference and add substantive non-comment code lines, catches `fix:`/`bugfix:` runtime commits lacking unit tests, and rejects short `<6-char` or lazy `Tests-Checked:` excuses).
- **Guard CI Checkout Depth (`fetch-depth: 10`)**: `actions/checkout@v4` defaults to a shallow clone (`fetch-depth: 1`), which truncates `HEAD~1` and makes `git diff-tree --root HEAD` falsely list every file in the repo during CI presubmit checks. Configure `fetch-depth: 10` (or `0`) in `.github/workflows/ci.yml` so both single-commit diffing and multi-commit Gate 3B streak lookback work on CI, fail fast on shallow-truncated boundaries (`isShallowTruncatedCommit()`), and lock the workflow config in unit tests.

---

## 3. Rapid-Bootstrap Playbook for Any New Project

### Step 1 — Day-0 Repo Setup (~10 minutes)
1. Add a lean root `AGENTS.md` (<80 lines) using the starter template in §4 (including the **"update related docs without asking"** and **"every bugfix adds a regression unit test"** rules).
2. Add a zero-dependency `scripts/presubmit-gate.mjs` + `.githooks/commit-msg` & `.githooks/pre-push` wired via `package.json` (`"prepare": "git config core.hooksPath .githooks || true"`) running all 5 presubmit gates (including cumulative doc-sync & regression unit-test guards), lint, and fast unit tests (<3s).
3. Enable CI (`fetch-depth: 10` or `0`) with presubmit gate, lint, unit tests, and at least one headless smoke test that fails on any uncaught runtime error.

### Step 2 — Feature Loop & Subagent Invocation Matrix
**Feature loop**: Audition → Small single-topic CLs (use barrel facades when splitting large modules) → Clean-Context Audit (below) → Lock every caught bug in L2 unit tests (`npm run test:guard`) & sync coupled docs (`npm run docs:guard`) → Atomic Rebase & CI Watch → Distill recurring fixes into L2 tests or L3 Skills.

| When You Are Doing… | Summon / Load | Permission Mode | Key Output to Demand |
| :--- | :--- | :--- | :--- |
| Any code, data, test, or copy edit | Repo `AGENTS.md` + `<project>-dev-workflow` | Normal | Zero-error lint, unit, E2E, green CI |
| UI changes, new screens, or docs | `professional-copy-reader` + `<project>-copy-guidelines` | Read-only (`write: false`) | Subtract-first deletion list + Post-Edit Final Diff Gate |
| Pre-launch perf check or lag reports | `web-perf-expert` | Scratch exec (`write: true`, no repo edits) | Measured ms / KB / FPS / 2×2 isolation numbers |
| Gameplay loop, onboarding UX, or balance | `game-studio-subagents` (`blind_playtester`, `economy_analyst`, `game_director`) | Read-only (or scratch exec for playtest/sim) | Unbiased friction log / balance report |
| AI-generated art batches | `<project>-art-style` Skill + Clean-Context Art QA | Read-only QA + deterministic post-proc | Base-pose sign-off, telemetry gates, SHA-256 manifest |
| Procedural audio, shaders, or themes | `<project>-audio-design` (Audition-First) | Interactive HTML artifact | Side-by-side toggles running exact prod code |

---

## 4. Minimal `AGENTS.md` Starter Template

```markdown
# AGENTS.md — <Project Name> Collaboration Rules

## 1. Git Workflow & Proactive Doc Sync
- Rebase onto latest `origin/main` (or follow team PR policy); keep CLs small and single-topic.
- **Update related docs without asking**: whenever code, assets, or skills affect README, specs, indexes, or diaries, update them in the same commit instead of asking the user (never skip the same doc scope twice in a row).
- Ask for push approval before pushing unless explicitly authorized in the current turn.
- Never commit build outputs, dependencies, or scratch test artifacts.

## 2. Zero-Exception Verification & Presubmit Gate (Even for 1-Line Edits)
1. Presubmit gate: `npm run presubmit && npm run docs:guard && npm run test:guard` (copy lint, specialist sign-off, co-change & cumulative doc sync, repo doc integrity, domain regression unit tests)
   - **Every bugfix adds a regression unit test**: any runtime domain change or caught bug must ship with a substantive matching unit test in the same commit.
2. Lint: `<lint command>` (0 errors)
3. Fast unit tests: `<unit test command>`
4. E2E / build check: `<e2e or build command>`

## 3. Mandatory Post-Rebase Re-Test & CI Watch
Never push after a rebase without re-running verification:
  git fetch && git rebase origin/main && <fast tests + lint> && git push
After pushing, verify CI reaches `success` (`gh run watch <id> --exit-status`).

## 4. Project Skills
- Workflow & perf invariants: `docs/skills/<project>-dev-workflow/SKILL.md`
- Copy guidelines: `docs/skills/<project>-copy-guidelines/SKILL.md`
- Domain / art / audio specs: `docs/skills/...`
```

---

## 2026-12-13｜Token 消耗排查與 Presubmit／Hook 輕量化

- **根因盤點**：在單一超長對話中累計召喚 17 個獨立 Subagent 與 73 次背景任務（log 總計 918 KB），主要浪費來自三處：① Gate 3 強制每筆 commit 更新開發日記、Gate 2 又將開發日記與 `js/wordbanks.js` 列入 `professional-copy-reader`，導致 100% 的 commit 都被迫啟動滿血唯讀審核員整檔重讀；② `js/state.js` 任何布林旗標改動都觸發完整 Chrome CDP 效能實測（`web-perf-expert`）；③ `.githooks/pre-push` 印出 45 KB 完整 TAP 報告與 `gh run watch` 數百行刷新洗版。
- **實際修正**：
  - [scripts/presubmit-gate.mjs](../scripts/presubmit-gate.mjs)：將 `professional-copy-reader` 收斂至面向使用者的公開文案與 UI 模組（移除內部開發日記與已有單元測試把關的 `js/wordbanks.js`），將 `web-perf-expert` 收斂至渲染／計時／打包熱路徑（移除 `js/state.js`），並於 `tests/unit/presubmit-gate.test.mjs` 補齊回歸鎖定。
  - [package.json](../package.json) & [.githooks/pre-push](../.githooks/pre-push)：新增 `npm run test:unit:dot`（Node 內建 `dot` reporter，正常輸出由 45 KB 降至 <1 KB、失敗仍完整印出錯誤）並切換至 `pre-push` hook。
  - [AGENTS.md](../AGENTS.md) & [word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)：確立**依工作性質分級選用 Subagent 模型**：規則核對／檢索型（`professional-copy-reader`、`research`）固定用 `flash`，跨 CSS 權重／排版流／Canvas 緩衝區與狀態機時序診斷型（`web-perf-expert`、`game-studio-subagents`、`art-specialist`）維持 `inherit` 高階模型（實戰證明高階模型能抓出 `390×844` `flex-shrink` 真身縮窄 23%、`49/48` 特效溢位與跨幀錨點快取失效等深層 Bug）；改由「送審前主代理先自檢上限與窄螢幕座標＋Prompt 聚焦 `git diff` 單輪過關」消除多輪返工耗損，並規範 `gh run watch` 導向暫存檔避免洗版。

---

## 2026-12-23｜對話收尾主動提醒 `/learn` 與知識沉澱規範

- **背景**：遠端對話彼此隔離且 `/learn` 僅能由使用者手動觸發，無法從單一對話批次對其他歷史討論執行 `/learn`。
- **實際修正**：於 [AGENTS.md](../AGENTS.md)（§5）與 [word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)（§1）新增「對話收尾主動提醒 `/learn`」規則：凡本輪對話出現使用者糾正、非明顯踩坑或可重用新流程，代理程式須於收尾前主動摘要 1～3 條可寫入 `AGENTS.md`／`docs/skills/` 的提案並提醒執行 `/learn`，確保未來所有新討論都能持續沉澱經驗並透過 repo 推送同步。

### 從實戰審閱與雲端 VM 踩雷沉澱 Skill 規範（`/learn`）

- **文案規範補強（[word-arena-copy-guidelines](./skills/word-arena-copy-guidelines/SKILL.md)）**：針對進化絕招名與覺醒卡片文案常見失誤，新增「4–7 字純中文招式名紅線」（禁用大陸用語「代碼」、艱深物理術語「軌域／全頻／奇點」、希臘字母 `Ω` 與跨英雄重複套詞），並規定同卡 `title`/`desc` 勿自我重複、全站統一「一般攻擊」「必殺技」。
- **開發與測試手冊補強（[word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)）**：記錄雲端 VM 缺 `node_modules/` 時改用 `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci` 快速安裝 `eslint`/`playwright` 並啟用 `.githooks`，以及 `css-invariants.test.mjs` 動態匯入 `vfx.js` 與 `endless-regressions.test.mjs` 模組頂層 `cleanupBattleResources()` 的慣例。

### 影分身對等與防破綻不變量沉澱（`/learn`）

- **沉澱規則**：將實戰中「各體獨立特效與實心／半透輪替」、「敵方同步出招與隨機彈道起點」及「`CLONE_GHOST_IDS` 跨場清理／`flushRafs()` 測試時序」整理為「影分身對等與防破綻不變量（Shadow-Clone Parity）」，寫入 [word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md) §3 並同步更新 [Skills 索引](./skills/README.md)，避免日後修改對戰／VFX 模組時重新引入本尊限定辨識破綻。

### 切片讀檔、單次腳本收斂、效能餘裕與測試防抖規範沉澱（`/learn`）

- **根因盤點**：在開發英文聽音相近音混淆引擎時，因未於釐清「英文聽音 vs 注音」前先控制讀檔粒度，開頭一次載入多份 600～960 行大檔，並將演算法微調拆成多輪試跑，造成累積 Context 重複計費；平行測試與 CI 實戰也抓到三項工程邊界：① 單檔微基準測試 `0.47ms` 在 `node --test` 多檔平行競爭 CPU 時可抖動至 `0.62ms > 0.6ms`；② `handleAnswer()` 內未固定 `Math.random()` 的 10% 隨機暴擊會造成傷害倍率測試約 9% 偶發失敗；③ 對尚未推送的 commit 直接局部 `git commit --amend` 會因 `commit-msg` hook 僅看 `git diff --cached` 而漏計已在 `HEAD` 內的測試與日記。
- **實際修正**：於 [AGENTS.md](../AGENTS.md) 新增常駐 `## 6. Token 節流與單輪收斂`，並於 [word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)（同步全域 Skill 與 [docs/skills/README.md](./skills/README.md)）補齊「先 `rg -n` 釐清再 `StartLine`/`EndLine` 切片讀檔」、「單次腳本一次驗完正確性＋多輪多樣性＋`≤ 70%` 效能上限餘裕」、「傷害／機率單元測試強制固定 `Math.random`」及「未推送 commit 補檔改用 `git reset --soft HEAD~1`」四項守則。

### 無盡爬塔跳層起手與敵方 ATB 實戰規則沉澱（`/learn`）

- **[word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)（同步更新專案檔與全域 Skill）**：將本次專員審核與實機量測抓出的三類缺陷寫進 §3 工程不變量：① **HUD Flex-End 子項寬度不變量**（`.hud-side.p2` 為 `align-items: flex-end`，子條須明定 `width: 100%` 防 `flex: 1` 軌道坍縮為 `2px`）；② **延遲命中計時器雙重競態防護**（中斷路徑主動取消＋回呼守門防答錯雙連擊與特寫誤傷）；③ **高層起手狀態對齊與公平計分**（`createBattleState()` 對齊 `enterEndlessFloor()`，並以 `runClearedCount` 獨立計數防跳層灌水）。
- **`tw-kids-game-ux-guardrails`（跨專案全域 Skill）**：依使用者實戰回饋（「孩子幾乎都會答對覺得太簡單」），補上「高答對率玩家的主動壓迫軸（防全對就無敵）」設計準則，規範兒童教育對戰遊戲提供跳層起手與主動時間／反應壓迫（並於記憶卡檢討期間自動凍結）。
### 敵人精靈圖省圖原則與對話內看圖簽核流程（`/learn`）

- **實戰教訓沉澱**：在設計 Style 1 魔王（獄炎修羅）與單人／無限小怪時，驗證出「4 層紙娃娃貼圖拼裝」會造成動作死板與貼紙接縫（「好醜喔」），而**非魔王小怪僅畫單張站姿（沿用 CSS 震動／淡出與頭像回退）**反而能以更少圖量（6 張取代 11 張）產出高質感原創敵人，再搭配 7 種異變光環變化出 40+ 種強敵；同時確立火焰／光效須加粗墨線防 `#00FF00` 去背溢色，且產圖後須先在對話內讓使用者看圖確認，不依賴遠端檔案連結簽核。
- **Skill 同步**：於 [word-arena-shonen-style](./skills/word-arena-shonen-style/SKILL.md)（§3）與 [Skills 備份索引](./skills/README.md) 補齊上述四項鐵律。

---

## 2026-12-26｜頁面選字隔離、繁中大標清晰度與 `speak-human-tw` 盤點沉澱（`/learn`）

- **CSS／UX 工程不變量沉澱**：回應實測發現全域 `* { user-select: none }` 封死全站文字複製、以及 `.hero-title` 亮底偏移黃影／賽博合成斜體／缺 `900` 字重假粗體導致繁中大標糊邊，於 [word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)（§3）與跨專案全域 Skill `tw-kids-game-ux-guardrails` 新增「頁面選字範圍與觸控隔離」與「繁中大標題銳利度（`font-synthesis: none`、禁用合成斜體與硬偏移陰影）」兩項常駐紅線。
- **去 AI 味、全形標點與 `<meta>` 數字同步雙軌沉澱**：於 [word-arena-copy-guidelines](./skills/word-arena-copy-guidelines/SKILL.md)（v2.1，同步更新專案版與帳號全域版）補入 `speak-human-tw` 兩輪清單盤點流程、中文 UI／戰鬥浮字／CSV 表頭全形標點鐵律（防 `(1000 血)`、`(×0)`、`血!`、`(英文)` 回流）、禁用中國用語（「代碼／落地／同屏」）與 AI 廣宣空詞（「打造／無縫／雙璧／爆棚／極度搶眼」）、短台詞零破折號，以及 HTML `<meta>`（`description`／`og:description`／`twitter:description`）與內文案例／代數強制同步；同步更新 [Skills 備份索引](./skills/README.md) 與鎖定於 `tests/unit/setup-facing.test.mjs`、`tests/unit/copy-localization.test.mjs`。

### 零卡頓效能紅線自動化防線沉澱（防回歸）

- **問題模式**：單靠口頭規範無法阻止後續調整美術或音效時再度引入效能退化（例如首頁 SVG `<g>` CSS 動畫觸發 60 Layouts/s、首次點擊同步建立 `ConvolverNode` 凍結 >120ms、選角卡片群掛載 30 個 CSS `filter`、或點選英雄整組重建 WebP）。
- **永久防線**：將五項實測確認的反卡頓紅線同時寫入 [AGENTS.md](../AGENTS.md)（§7）、[word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)（§3）、[word-arena-audio-design](./skills/word-arena-audio-design/SKILL.md)（§1）與 [Skills 備份索引](./skills/README.md)，並在 `tests/unit/css-invariants.test.mjs` 與 `tests/unit/audio.test.mjs` 加入對應斷言（任何違規提交將被 `pre-push` 與 CI 自動擋下）。
- **升級為全站腳本秒攔（Gate 1B）**：於 `scripts/presubmit-gate.mjs` 增設 `lintPerfContent()`（Gate 1B 靜態效能紅線），在 `commit-msg`、`pre-push` 與 CI 階段對所有 `js/*.js` 與 `css/*.css` 自動攔截 `void *.offsetWidth` 強制回流、Canvas `shadowBlur`、`backdrop-filter`、`infinite` 動畫掛 `filter` 與旋轉 `conic-gradient`（首次實掃即順手抓出並清掉 `css/battle-arena.css:400` 與 `css/battle-animations.css:275` 殘留的循環動畫濾鏡），並以 `tests/unit/presubmit-gate.test.mjs` 鎖定全站現存原始碼零違規。

### 向量 UI 圖示規則腳本化（Gate 1C＋極簡 Skill 指標，`/learn`）

- **腳本優先取代長篇 Skill**：針對全站 74 枚客製向量 SVG 圖示升級過程中抓出的三類實戰陷阱（開放描邊曲線誤掛填色類 `.ico-hi` 出現白斑、動態改寫 `.textContent` 漏用 `setUiText()` 退回原生 Emoji、以及 E2E 查詢 `#hero-edit-grid svg` 誤計入內聯小圖示），改於 `scripts/presubmit-gate.mjs` 增設 **Gate 1C（`lintUiIconContent()`）** 在 `commit-msg`／`pre-push`／CI 零 token 自動秒攔，並於 `tests/unit/presubmit-gate.test.mjs` 補齊正反例與全站現存碼零違規掃描。
- **極簡 Skill 同步**：[AGENTS.md](../AGENTS.md)、[word-arena-dev-workflow](./skills/word-arena-dev-workflow/SKILL.md)（同步更新帳號全域 Skill）與 [docs/skills/README.md](./skills/README.md) 僅保留簡短指標與測試慣例（Mock DOM `innerHTML` 同步 `textContent`、`wb-star-3` 的 `cloze` E2E 跳過 `<3` 字母退回詞），避免規則檔無謂膨脹。

