# 《言靈決鬥場 WORD ARENA》遊戲開發日記

> 按時間序記錄《言靈決鬥場 WORD ARENA》的功能演進、美術與效能迭代及實戰修復；AI 協作與 Skill 工程方法論另見 [ai-agent-skill-dev-diary.md](./ai-agent-skill-dev-diary.md)。

---

## 2026-12-04｜工程打底、重構與效能優化

### 模組拆分後的整站載入中斷與測試防線（PR #1、`9812ad9`）
專案從單檔拆分為零建置 ES Modules（`js/*.js`）後，整個遊戲在瀏覽器完全無法載入，原因有二：
1. `js/battle-combat.js` 重複 import `vfxEffects`／`vfxFloats`，觸發 `SyntaxError` 中斷整個模組依賴樹。
2. `SyntaxError` 同時遮蔽了另外 4 個跨模組函式漏掉 `export`（`onWrongOrTimeout`、`clearGameplayTimers`、`cancelTimerEntry`、`maybeScheduleAiSuper`），導致逾時與結算路徑會在執行期拋出 `ReferenceError`。

單檔檢查 `node --check` 抓不到這類跨模組缺漏，因此同日補齊自動化防線（`9812ad9`）：
- 建立 `eslint.config.mjs`（`no-undef`＋ESM 模式）抓跨檔漏匯出。
- 以 Node 內建零依賴 `node:test` 撰寫單元測試，驗證題庫解析與數學／時鐘題目產生器。
- 以 Playwright 建立端對端煙霧測試（`tests/e2e/smoke.mjs`），涵蓋設定頁、AI 對戰逾時／暫停／必殺／KO／再戰與雙人對戰，**出現任何未捕獲 `pageerror` 即判敗**，並接入 GitHub Actions CI。
- 清除誤提交的 `esbuild` 二進位檔並補上 `.gitignore`（`e2b9208`）。

### 核心大函式拆解與資料驗證（`a3004db` ～ `e8d1bdf`）
以「零行為變更」小步重構 5 個超過百行的核心函式，並保留 `js/ui.js` 與 `js/battle.js` 當成 Facade，外部呼叫端完全不用改：
- `finishBattle`（222 行）拆出停迴圈、清疊層、記 AI 戰績、KO 橫幅、結算卡片（`a3004db`）。
- `startBattle`（157 行）拆出題庫驗證、對戰設定解析、狀態建立、舞台與標籤渲染（`daec79e`）。
- `handleAnswer`（154 行）拆為答對／答錯解算器，維持 `Math.random()` 呼叫順序不變（`ae32772`）。
- `wireEvents` 依畫面拆分，`loadState` 拆出遷移與解析輔助函式（`1bff96d`、`48ddea0`）。
- 新增 `sanitizePolicy()`（`e8d1bdf`），凡來自 `localStorage` 或匯入備份檔的設定一律做白名單與範圍夾限，避免異常設定損壞對戰。

### 實測驅動的效能優化（`e6972e8` ～ `88c5d51`）
透過 Headless Chrome（Playwright + CDP）實測，優先消除 6 類拖慢教室舊電腦與平板的瓶頸：
1. **`localStorage` 瘦身（`e6972e8`）**：內建題庫每次載入本就會從程式重建，改為僅持久化自訂題庫，儲存體積從 ~60 KB 降至 ~3 KB；姓名輸入加 250ms debounce。
2. **HUD 零待機重排（`dd88d18`、`42bb42b`）**：`battleTick()` 倒數條從修改 `width` 改為 `transform: scaleX()`＋DOM 快取與變更檢查；計時數字加 `contain: strict`；能量珠重用既有點位不再重建 `innerHTML`。
3. **跨更新率一致（`711687b`）**：Canvas VFX 迴圈導入 `step = dtMs / 16.6667` 與 `ambientStepAccum`，修正 120Hz iPad 動畫跑兩倍速的問題。
4. **Canvas 繪製減壓（`b20ee46`）**：熱迴圈拔除高耗能的 `ctx.shadowBlur`，將 `ctx.save()/restore()` 提至粒子迴圈外層，並輕量化魔王靈氣濾鏡。
5. **CSS 平行載入（`26dd464`）**：`index.html` 改以平行 `<link>` 載入模組化 CSS，取代 `@import` 循序阻塞，並維持離線單檔打包相容。
6. **依需載圖與拔除動畫濾鏡（`9a72ee0`、`88c5d51`）**：非對戰畫面跳過載入 `_dmg`／`_ko` WebP；移除動態 CSS `drop-shadow` 濾鏡並節流魔王粒子。

---

## 2026-12-04 ～ 12-05｜賽博漫畫美術重製與首本設定集

### 破除「賽博＝全身黑」對比度問題（`a78cb97`、`bed891d`）
把 6 大英雄（男女雙版）＋隱藏機神共 13 位角色從 SVG 升級為 52 張 WebP 後，實機合成立刻暴露兩個對比度問題：
- 賽博漫畫暗夜舞台背景明度低（`L* = 5%–25%`），初代草稿穿黑外套＋黑長褲＋粗黑墨線，發生「三重暗度塌縮（Triple Value Collapse）」，角色直接融入暗場。
- 雙人對戰的暗夜街頭舞台（Stage D）初代反而偏亮吃掉角色輪廓，隨即重製為暗調高對比的 **Stage D v2**。

歷經 340+ 張草稿試錯，收斂出 [word-arena-cyber-style/SKILL.md](./skills/word-arena-cyber-style/SKILL.md) v2.0：
- **60-30-10 與四區相鄰明度差（`ΔV ≥ 20%`）**：以高明度街頭中性色（骨白、水泥灰、鈦銀、暖沙卡其）搭配撞色塊，強制限制死暗像素（`V < 18%`）在 30% 以內。
- **專屬光效色輪與一槽一主飾品**：例如 `03 霆 VOLT` 嚴禁混入青色（冰青光專屬 `02 霜 FROST`），6 位常駐英雄各自獨佔單一飾品槽位，避免撞款。
- **物理與邏輯逐張修正**：攔截重畫 `04 翠 SYLVIA` 必殺特寫弓弦切過額頭眼睛、`05 鎧 TITAN` 半血戰損盾牌噴火、`01 熾 BLAZE` 男版特寫義肢左右手穿幫，並統一 `06 星 NOVA` 雙性別皆為毛絨兔族。

### 選角演出與數位美術設定集（`47957b6`、`d0bf809` ～ `8a43343`）
- 選角頁加入街機風格轉場動畫與各英雄專屬元素音效（`47957b6`）。
- 整理草稿演進與修正案例，製作互動式數位美術設定集 [artbook.html](../artbook.html)（含四態即時切換與 5 組修改前後對比滑桿），並將專案專用 Skills 備份至 `docs/skills/`（`8a43343`）。

---

## 2026-12-05 ～ 12-06｜熱血王道 Q 版武道會重構與上線稽核

### Phase 1：日間明亮武道會與減法改版（PR #2 / `28ef350`）
賽博漫畫風格在白晝教室投影與幼兒園大班、低年級課堂顯得過暗偏硬派，因此將熱血王道風格重製為日間明亮的 Q 版武道會：
- 製作 4 張 1280×720 日間 2D 賽璐璐舞台（天下第一言靈武道會、青空修煉原、黃金演武殿、烈焰火山，總計 ~298 KB），新增獨立 `css/theme-shonen.css`。
- 強化教室大螢幕可讀性與打擊感：補齊四舞台頂部 HUD 深底遮罩、三階打擊停頓（45 / 110 / 160ms）、`1 滴血爆盾` 先微凍 280ms 再起算 1.2 秒無敵反攻、2 COMBO 起跳大橫幅；並將必殺音效爆點參數化對齊 `hitMs`，拆分朗讀與必殺的 BGM 壓低計時器（朗讀壓低至 `0.13`／`700ms`）。
- 敗者心理保護與文案減法：全面移除日文片假名 `ガガァン!!` 改用中文狀聲詞（`燃!!`／`癒!!`），敗方結算增設客觀惜敗鼓勵條與不屈台詞；拔除首頁重複的風格切換鈕與舞台角落重複名牌，全站統一為「**錯題再考**」。

### Phase 2：52 張 Q 版角色實裝與品質校準（PR #3 / `d389638` ～ `ae84899`）
52 張 2.75 頭身 Q 版角色的實作經驗沉澱為 [word-arena-shonen-style/SKILL.md](./skills/word-arena-shonen-style/SKILL.md) v1.1，主要解決四類問題：
1. **等頭圍歸一化**：武器過長會撐大整體 Bounding Box 導致角色頭圍縮水，改以「腳底到頭頂本體高度」統一縮放，讓 12 位常駐角色眼線對齊在 ±5% 內。
2. **男女五官與體態區隔**：`02 冰槍・蒼雪（女）` v2 誤複製男角粗眉冷笑，促成《男女五官體態黃金鐵律》（細拱眉、外眼角睫毛、雙高光、點狀鼻、腮紅與三種女角表情原型），並於 `741e3ad` 完成 9 位人類英雄站姿五官差異化精修。
3. **細節與低年級適齡把關**：攔截 `06 星法・黎明（女）` 長出四隻兔耳、`03 雷刃・迅影（女）` 露腰服裝不適合低年級教室、`01 焰拳・赤陽（男）` KO 換錯白道服與遺失頭帶、`02 冰槍・蒼雪（男）` 冰槍穿過小腿圖層（`1cc7805`）、`06 星法・黎明（男）` 特寫額頭雜星（`08e0a8b`）。
4. **原創機甲定型（Ω 隱藏機神）**：去除早期 V 字天線等商用機甲影子，重設計為 100% 原創的 **蒼銀烈金機甲龍王 Z / 鈦金機甲巨獸 Z**（熱血王道 `ca1ac4c`、`61ed91e`、`a15b3ef`；賽博漫畫於 `067353b` 同步更新），並於對戰場校準 `1.31x` 巨體比例與接地對齊（`c4deacf`）。

### 上線前效能／文案雙重稽核與第二本設定集（`6ab7566`、`8dc75d5`）
合併 PR #3 前，首度執行「效能專家＋專業文本審閱編輯」雙重獨立新對話稽核（`6ab7566`）：
- **效能實測成果**：
  - 13 張 Q 版必殺特寫縮至 `768×432 @ q=80`，省下 605.8 KB（-38.6%）。
  - 隱藏的 `.sprite-dmg`／`.sprite-ko` 改以 `data-href` 延後至倒數 950ms 後預載，消除 `t=0ms` 4G 頻寬爭奪，舞台首繪加速 **3.67 倍**。
  - 修正 `shonenKoSitDrop` 動畫被 CSS `!important` 鎖死的實機 Bug。
  - 拔除熱血王道昂貴的 CSS `filter` 與 `mask-image`，低階 Chromebook 戰鬥幀率提升 **約 99%**。
  - 離線打包器 `scripts/bundle-singlefile.mjs` 導入 `__img` 去重表，單檔減少 ~1.7 MB。
- **文案終審成果**：一次刪減 16 項冗餘（刪除設定頁重複按鈕、死元件 `#res-tip-bar`、移除「大屏／同屏／CSV／法術補血」、修正 `([)` 鍵標示）。
- 推出第二本數位美術設定集 [artbook-shonen.html](../artbook-shonen.html)，與 `artbook.html` 頂欄雙向互連（`8dc75d5`）。

---

## 2026-12-06｜對戰節奏、精靈圖朝向鎖、單人闖關與 CI 防呆

### 輪流驟死加速與手機版選項排版（`c085577`、`a0f2c73`）
- **R7 / R11 兩階段驟死加速（`c085577`）**：避免教室單點觸控「輪流作答」拖慢課堂節奏，第 7 回合起進入 **⚡ 加速對決**（限時 0.7×、傷害 +15%），第 11 回合起進入 **🔥 極限驟死**（限時 0.5×、傷害 +30%）；同時保留學生個別讓分秒數，並給予聽音題 +1.5 秒語音緩衝。
- **手機直式排版（`a0f2c73`）**：直式手機原本的 2×2 選項遇到長英文詞組容易折行擠壓，改為 **1×4 寬橫條選項按鈕**。

### 「2P 背對 1P」與 104 張精靈圖朝向鎖（`a456311` ～ `244e8ef`）
實機對戰發現 2P 角色偶爾會朝右背對 1P，排查出兩層成因：
1. **CSS 雙重翻轉**：`.fighter-wrap.p2 svg` 已有 `scaleX(-1)`，但熱血王道動畫／子容器又套了一次負 `scaleX`，負負得正翻回朝右（`a456311`）。
2. **底圖朝向不一**：盤點全 104 張精靈圖後，發現 9 張立繪／戰損／KO 圖（含 Nova 全套）與 8 張 Q 版特寫生成時即朝左（`9348673`、`27dcd0b`、`21686e9`）。

修圖之餘補上兩道永久單元測試杜絕回歸：
- [tests/unit/css-invariants.test.mjs](../tests/unit/css-invariants.test.mjs)：靜態掃描所有 `css/*.css` 與 `@keyframes`，禁止對 `.fighter-wrap.p2 .fighter-svg-box` 施加負 `scaleX`。
- [tests/unit/sprites-facing.test.mjs](../tests/unit/sprites-facing.test.mjs)＋`sprite-facing-manifest.json`：以 SHA-256 鎖定全 104 張角色精靈圖，日後只要重產或替換任一張圖，單元測試就會失敗，強迫先肉眼確認朝右再更新 manifest。

### 題庫擴編、單人闖關與聽音選英（`2c94e71` ～ `ab46e1a`）
- **題庫與分類標籤（`2c94e71` ～ `95708ce`）**：新增 *American Family and Friends 4* 第 2 版 U1–15（5 組 249 字）、`耐吉`（38 字）與 `1–10 純加法`，並導入 `全部`／`小學`／`進階英文`／`幼稚園`／`自訂` 分類篩選標籤。
- **玩家主導三關卡單人闖關（`92adb44`、`77c6001`）**：原本僅有雙人 PK 與限時搶答 AI，對剛學新單字或低年級學生壓力偏大，因此新增 **🗺️ 單人闖關模式**：預設不限時、答錯停留互動記憶卡（可重聽後主動按下一題）、三關卡進階（含第 3 關魔王蓄力破招與每關 2 次二選一提示）、戰敗可「再戰本關」保留進度、結算可一鍵「重練錯題」打專屬收尾特訓關；同步補上專屬單元與 Playwright E2E 測試，並依盲測試玩與文案審閱回饋修正操作與文案細節（`77c6001`）。
- **聽音選英（`ab46e1a`）**：將「聽音辨識」正名為「**聽音選中**」，並新增「**聽音選英（`listen2en`）**」（聽英語發音從 4 個英文選項選出對應字形），補齊 E2E 驗證。

### 平行對話 1 行改動打紅 CI 與三道防呆機制（`ae791a6` ～ `2b49d1e`）
兩個平行對話分別修改預設名單（`DEFAULT_ROSTER` v6 → v7，`ae791a6`、`dc223c9`）與實作 `聽音選英`（`ab46e1a`），因改動小而跳過本機單元測試，加上 rebase 後未重測即推送，導致 `state.test.mjs` 連續兩次打紅 `main` CI（`7c444ea`、`fa1bdef`）。

這兩次 CI 事故催生了三道防呆機制：
1. **根目錄立憲（`ded50d8`）**：新增 [AGENTS.md](../AGENTS.md)，讓每個新對話自動載入零例外驗證閘門、rebase 後必重測與推後必盯 `gh run watch`。
2. **本機機械護欄（`57d41b4`）**：加入 `.githooks/pre-push` 並由 `package.json` `prepare` 自動啟用，`git push` 前強制執行單元測試與 ESLint。
3. **測試去脆弱化（`2b49d1e`）**：將 `state.test.mjs` 的名冊遷移斷言從寫死字串解耦，改以 `DEFAULT_ROSTER` 動態比對，從根源消除改名單就破測試的假警報。

### 輪流必殺防鎖死與 iPad 雙人同時觸控優化（`932ab46`）
- **輪流模式必殺流程修復**：限定僅當前回合玩家可顯示並觸發必殺／補血且保留放招後作答權，消除 `superFreeze` 與爆盾觸發時的鎖死及時序衝突；對手快速作答時立即換題、輪到時重置計時起點，並在必殺演出結束後再播放聽音題語音。
- **iPad 雙人多點觸控優化**：統一 `#quiz-deck` 採用非 passive `touchstart`（追蹤 `changedTouches`）搭配 `pointerdown` 備援；就地重用選項按鈕節點、移除換題鎖定空窗、合併短時間重複的 TTS 朗讀、限制 VFX 爆發粒子上限，並補上觸控／GPU 轉場 CSS 測試、`turn-mode.test.mjs`、`dual-ipad-input.test.mjs` 與輪流模式 E2E 案例。

### Presubmit 自動把關與設定集／企劃文件全面同步（`9a23bd6`、`fc740a5`）
- **Presubmit 閘門上線（`9a23bd6`）**：新增 `scripts/presubmit-gate.mjs` 與 `.githooks/commit-msg`、CI 整合，以靜態文本快篩、專員背書檢查與連動文件檢查自動把關；同步以專員雙審完成賽博漫畫設定集與 `assets/cyber/GALLERY.md` 文案及 Ω 四態預覽圖對齊（`fc740a5`）。
- **全站文件補齊同步**：將教案企劃書、`README.md`、`LICENSE` 與 `docs/skills/README.md` 全面對齊現行 16 組題庫、單人闖關、聽音選英與 112 張原創 WebP 美術資產，並強化 Presubmit 閘門納入全專案文件一致性檢查與自動同步規範。
- **設定頁與題庫文案去贅字＋防回歸單元測試**：先前整理對戰設定頁題庫名稱時漏同步設定頁，導致「`🕐 認識時鐘` 副標重播 `認識時鐘`」、每列重複 `內建（唯讀）`、標題與右側徽章重複、數學／時鐘誤標「共 4 字」及內建單字殘留 `（複數）`/`（過去式）`/`（的）` 等贅字。本次於 `js/wordbanks.js` 抽出共用純函式 `formatWordbankBadge`／`formatWordbankMeta`／`formatEditor*` 供雙頁共用、清理內建詞條贅字與 `⭐ 星星` 撞星號問題，並在 `tests/unit/wordbanks.test.mjs` 補上標題不重播、徽章不重播、詞條括號白名單與雙頁共源檢查，從測試層杜絕再次回歸。

### 無限闖關模式、零新圖檔 3 層魔化 CG 與 9 輪獨立盲測驗證
- **玩家主導「♾️ 無限闖關」（`playMode: 'endless'`）**：延續單人闖關的無壓學習體驗（預設不限時、互動記憶卡、跨層洗牌字袋與錯題再考），加入逐層漸進血量與設上限反擊傷害、每 5 層魔王戰（第 10 層起附加 1 血護盾）與二選一祝福強化（滿血／普攻 +15%／提示上限 +1 最高 ×4／必殺 +25%），並於暫停選單提供 `🏁 結束並看成果` 隨時結算並持久化 `endlessRecord`。
- **零新圖檔 3 層動態魔化系統**：不新增任何圖片資源，直接重用既有 24 張雙畫風角色立繪，透過 `renderBattleHeroSvg()` 分層注入背景法陣／光環（`.mutation-fx-bg`）與外圍粒子（`.mutation-fx`），搭配 `sepia()` 色相歸一化 CSS 濾鏡與底圈氣場，實作出 7 種異變形態與輕量戰鬥特性（並維持 2P `scaleX(-1)` 朝向與雙畫風用語一致）。
- **跨關特技殘留修正**：修正三關闖關與無限闖關在過關時未清除殘留滿格能量、導致下一關開場馬上可按特技的問題，同步於轉場、祝福與記憶卡期間鎖定並隱藏 `#super-dock-p1`。
- **9 輪獨立盲測驗證＋全量回歸單元測試鎖定**：除 `tests/unit/endless.test.mjs` 與 `tests/e2e/endless.mjs` 外，每輪皆以 3 位全新無歷史脈絡的盲測試玩專員分頭壓測核心爬塔／邊界操控／雙畫風視覺與台灣文案，累計修復 `SFX.superReady` 缺漏、F10 魔王護盾被隱藏、Cut-In rAF 競態、1 血護盾雙重計時隱形無敵、連打錯題特訓狀態覆寫、手機版 HUD／接地／浮動文字裁切與全站雙畫風 WCAG AA 對比度問題，直至第 9 輪三位專員一致給出 PASS，並於 `tests/unit/endless-regressions.test.mjs` 與 `tests/unit/css-invariants.test.mjs` 補齊 14 個對應回歸單元測試永久防復發。

### 智慧干擾項引擎、「拼字填空」題型與 Gate 5 回歸測試閘門
- **零依賴智慧干擾項引擎（`05edca0`、`6ffaca1`）**：取代原本純隨機抽題庫造成的「詞性／字長一眼穿幫」，新增 `js/distractors.js`，針對四題型分別對齊來源題庫鄰近主題、中文詞性桶、英文拼字 Bigram 與輕量語音骨架，內建多義拆解互斥、47 組雙聽音同音異字排除、8 組異義白名單與大班看圖首音保護；1,520 字合併庫建表 `< 5ms`、單題平均 `< 0.35ms`，並以 `tests/unit/distractors.test.mjs` 與 `localStorage` 隔離測試全面鎖定。
- **新增「拼字填空（`cloze`）」題型（`c74a80b`、`238b7ef`）**：切入單字拼寫結構與自然發音（Phonics）辨析，於 `js/distractors.js` 內建 `buildClozeQuestion()` 優先挖空母音組合、r-控制母音、子音二合、弱音節字尾與雙子音並配同長度易混音組（多字片語自動鎖定實詞、看圖庫改以圖示提示、不可挖空縮寫或過短字詞平滑退回中翻英），答題瞬間就地填入正解字母並於記憶卡醒目標示；同步納入「混合題型」（大班看圖庫維持純認圖四題型），並於 `tests/unit/cloze.test.mjs`、`tests/unit/css-invariants.test.mjs` 與 Playwright E2E 補齊演算法、對戰層與版面防回歸測試。
- **Presubmit 升級五道閘門（新增 Gate 5 回歸單元測試）**：針對先前兩次改動與修復後漏補對戰層／持久化／CSS 單元測試的慣性疏失，於 `scripts/presubmit-gate.mjs` 新增 Gate 5 與 `npm run test:guard`，在 `commit-msg`、`pre-push` 與 CI 強制核對 7 個執行期領域（`state`、`distractors`、`wordbanks`、`battle`、`css`、`ui-app`、`presubmit`）皆須同步更新對應且具實質測試程式碼異動的 `tests/unit/*.test.mjs`（相關 JS 領域並檢核模組匯入／比對），同時攔截未補單元測試的 Bug 修復、僅改空白或註解的空改動，以及不足 6 字或敷衍的 `Tests-Checked` 理由，從工具層根絕漏寫回歸測試。

---

## 2026-12-08｜桌機大螢幕效能優化與魔王關進階機制

### 桌機 2K／4K 大螢幕掉幀排查與優化
- **實測定位根因**：使用者回報桌機大螢幕（熱血王道）略微卡頓，以 Headless Chrome + CDP 跨解析度（1080p／2K／4K）與消融實測抓出兩大填滿率瓶頸：`#vfx-canvas` 直接跟隨舞台像素寬高（4K 達 `3840×972`）且空幀也每秒 60 次呼叫 `clearRect()` 強迫全舞台重合成；加上魔王舞台與殘血覺醒使用全舞台高模糊 `inset box-shadow`。
- **實作與驗證**：於 `js/vfx.js` 加入 `MAX_VFX_CANVAS_W = 1440` 等比例上限（2K／4K 像素填色量分別減少 68%／86%）與 `canvasDirty` 空幀休眠機制；將 `.stage-ai-hard`、`.shonen-awakened::after` 與魔王／魔化腳底光環改為純漸層零模糊陰影，並將 `.fighter-svg-box` 與 `.super-active::after` 獨立合成層。經效能專員複測，2K PvP 待機由 `32.8 FPS` 恢復至 **`59.1 FPS`**（5 秒 `clearRect = 0`）、4K 待機翻倍至 **`48.3 FPS`**，並於 `tests/unit/css-invariants.test.mjs` 鎖定不變量。

### 無限闖關防禦成長、魔王必殺反震與隱藏龍王降臨
- **敵人防禦階梯成長**：於 `js/state.js` 補齊無限闖關每 5 層 `+4%` 防禦加成（`defBonus` 最高 `+40%`，並透過 `applyEndlessFloorStats()` 將總防禦上限設為 `50%`），讓高層戰局在血量、反擊與防禦三軸同步升級，突顯必殺技無視防禦的策略價值。
- **魔王「斬殺豁免反震」**：於 `js/battle-combat.js` 加入 `calcBossSuperRecoil()` 與 `applyBossSuperRecoil()`；單人三關第 3 關魔王與無限每 5 層魔王吃下必殺攻擊後，若**未遭直接擊倒**將於 220ms 後觸發 `⚡ 魔王反震`（隱藏頭目為 `⚡ 龍王反震`／`⚡ 機神反震`），傷害隨魔王反擊倍率縮放並強制保留 1 滴血不致死（亦不消耗護盾），一擊斬殺則零反擊，鼓勵玩家算血收尾。
- **魔王關 30% 亂數降臨隱藏龍王**：於 `generateEndlessFloor()` 與 `buildSoloLineup()` 導入 `BOSS_HIDDEN_DRAGON_CHANCE = 0.30`，單人第 3 關魔王與無限第 5 層魔王皆有 30% 機率由隱藏限定頭目 `zakk_mecha`（熱血「機甲龍王」／賽博「機神」）以 `1.31x` 巨型體型與專屬登場音效降臨，套用正常魔王數值與層數防禦加成（不觸發玩家彩蛋 `+500` 無敵防禦），確保刺激又公平可擊敗；同步補齊 `endless.test.mjs`、`solo-challenge.test.mjs` 與 `endless-regressions.test.mjs` 單元測試並更新教案與 `README.md`。

### 全站 1P／2P 朝向統一、WebP 像素對稱測試與 Gate 3B 文件防漏守門
- **賽博漫畫設定集改採單一素材來源（`2933a01`）**：移除 `assets/artbook/` 中 64 張過期且殘留朝左的複本，將 `artbook.html` 改由 `liveSpritePath()` 直接讀取 `assets/cyber/*.webp` 正式朝右素材，並翻轉賽博 `avatar_titan.webp`／`avatar_nova.webp` 與重建四舞台同框圖。
- **熱血王道蒼雪／黎明（女）3/4 朝右重繪與原畫風還原（`18bc3ac`、`f94dc76`）**：修正 1P／2P 選角頁與對戰舞台因原生立繪持武方向不一造成的左右不對稱；因原圖視線、披風與受擊吐氣已朝右、僅武器斜向左側，拒絕直接水平翻轉（否則會把既有視線與吐氣翻反），改將熱血 `frost_f`／`frost_dmg_f` 重繪為 3/4 朝右單手持槍不擋裙。星法・黎明（女）`nova_f`／`nova_dmg_f` 在發現中繼草稿引發畫風與服裝飄移後，改以原圖、男版與必殺特寫三錨點重繪，完整還原 2.75 頭身粗墨線原畫風與原版星空裙／金柄星杖（站姿→戰損輪廓 IoU 達 `0.969`、腳底鎖定 `y=585`、零去背漏色），並同步重建 `assets/artbook-shonen/avatar_frost.webp`、`avatar_nova.webp` 與四舞台同框圖。
- **零依賴純 JS WebP 像素級對稱測試與 CI 淺層 Clone 修復（`ed7aed8`、`4c3a27e`）**：新增零依賴 RFC 9649 WebP Alpha 解碼器 `tests/unit/webp-alpha.mjs`（與 Pillow 逐像素比對 `0/78` 誤差，全套約 0.8 秒），於 `tests/unit/sprites-facing.test.mjs` 自動驗證 104 張 WebP 規格、33 組雙風格男女水平剪影對稱 IoU、26 組 Stand→DMG 接地連續性，以及 12 張熱血人形 KO 坐姿朝右鎖定（水平翻正原先朝左、導致 2P 戰敗反轉朝右的 `assets/shonen/nova_ko_m.webp`、`nova_ko_f.webp`、`volt_ko_m.webp`），並新增 `tests/unit/setup-facing.test.mjs` 驗證 `js/ui-setup.js` 實際輸出的 1P／2P 朝向與頭像 `viewBox` 對稱對齊；同步修正 GitHub Actions `actions/checkout@v4` 預設 `fetch-depth: 1` 導致 `presubmit-gate.mjs --ci` 缺少 `HEAD~1` 誤判為初始 commit 的問題，於 `.github/workflows/ci.yml` 明確設定 `fetch-depth` 深度並在 `tests/unit/presubmit-gate.test.mjs` 補齊淺層邊界回歸測試。
- **Gate 3B 累計文件同步防漏守門（`npm run docs:guard`）**：針對先前連續多筆 commit 反覆使用 `Docs-Checked:` 跳過日記與 Skill 更新的漏洞，強化 `scripts/presubmit-gate.mjs` 擴大 `dev-diary` 涵蓋範圍（含 `artbook*.html`、`assets/artbook*`、`tests/unit/*.mjs`、CI 與 hooks），禁止 `feat:` 以 `Docs-Checked:` 跳過日記、封鎖敷衍或不足 6 字理由，並新增 `evaluateDocSyncStreak()` 與 `npm run docs:guard`（串接 `commit-msg`、`pre-push` 與 CI `fetch-depth: 10`），同一文件領域連續兩筆未更新即強制攔截，同時於 Gate 4 補上熱血特寫尺寸與單元測試規格交叉比對。

### 無限闖關高層魔王機制升級（每 10 層暗蝕龍王淨化 × 第 15／25 層超載斬殺與光稜鏡盾）
- **四專員聯合模擬與防死鎖重構**：針對「補血逆傷魔王」、「普攻幫王回滿血＋必殺限定」與「2/5 機率鏡盾反彈」三項創意，以遊戲總監、數值分析師（5,000 場蒙地卡羅壓測）、遊戲心理學家與系統架構師共同盤點並排除兩大結構風險：① 一般攻擊回滿血若必殺無法一刀斬殺會導致 100% 數學死鎖；② 無預告且超過 100% 的鏡盾反彈會讓全對玩家反遭彈死。
- **第 10／20／30… 層「暗蝕機甲龍王／機神（`reverse_heal`）」**：每 10 層固定由機甲龍王／機神鎮守，一般攻擊由暗影吸收（照常集氣與蓄力破招），誤按必殺僅扣 1 格能量防呆；滿能量時 `[W/E]` 維持標準「`💚 補血`」按鈕（不提前劇透），施放補血自補並同步射出聖光光束（`spawnPurifyVfx()`），造成至少 `28%` 魔王血量或 `2.4× mag`（並相容一般攻擊／必殺強化與 1.5× 奇蹟暴擊）的破盾傷害，全英雄約 3～4 次即可過關。
- **第 15／25／35… 層「噬能鏡盾魔王（`super_only`）」**：由 6 英雄魔神輪值；無鏡盾時答對一般攻擊會將受傷魔王補回滿血，但同時穩定替玩家累積必殺超載（基準 8 題，`ult_up` 強化每層 -1 題、最低 5 題），疊滿後必殺可一刀斬殺滿血魔王並貫穿 1 血護盾；每次行動結算有 `2/5`（40%）機率預先在身前展開六角光稜鏡盾（具防連開機制，並納入 `vfx.js` `hasActiveVfx` 確保空幀休眠不影響常駐鏡盾繪製），玩家答對一般攻擊即可直接敲碎鏡盾（不回血、零反傷），唯有未破盾硬按必殺才觸發隨層成長、單次上限 `18%` 血量且保留 1 滴血不致死的反彈。
- **去劇透探索設計（純視覺與實戰回饋）**：改以實戰探索為導向，移除所有高層魔王的事前攻略提示（過場副標、頂部膠囊、必殺／補血按鈕改字、公開 `README.md` 與教案細節），回歸標準按鈕與純粹視覺特效（身前光稜鏡盾、暗影吸收、聖光光束與滿載金框光暈），讓玩家在實戰試錯中親自發現破解方式；並於單元測試加入防劇透不變量鎖定。
- **第 20 層高連擊卡頓根治（Playwright + CDP 實測驗證）**：以 Headless Chrome 連續實打 F1→F20 排除記憶體／DOM／Event Listener 洩漏，定位高連擊持久戰與換層的四大渲染瓶頸並修正：① 僅於實際必殺時啟用 `.arena-stage.super-active`（取消一般攻擊高連擊重複疊畫全舞台圓錐遮罩）；② `js/vfx.js` 將 `MAX_VFX_CANVAS_W` 下修至 `960`、`MAX_VFX_PARTICLES` 下修至 `120`、`speedLines` 34→2 批次描邊、`screenFlash` 去除每幀 `createRadialGradient` 並保留給必殺；③ 換層 `.countdown-word` 改用輕量 `text-shadow` 取代 54px 雙重 `drop-shadow`；④ 移除 `.arena-scene` filter 轉場與 7 種 `.mut-*` SVG 尾端 `drop-shadow`（保留色調濾鏡與背景鬥氣），並於 `css-invariants.test.mjs` 鎖定所有效能不變量。

### 無限闖關高層再進化（絕招無效半血反噬 × 每 15 層絕招覺醒 × 第 20 層起魔王動態機制切換）
- **絕招無效統一半血反噬與能量歸零**：移除原先誤按必殺退還 `req - 1` 能量的保護，改以 `calcSuperNullRecoilDmg(curHp)` 與 `applySuperNullRecoil()` 統一處理暗蝕魔王無效必殺與鏡盾未破硬轟必殺：發射後能量歸零（不可緊接著改選補血），並將必殺光束反折造成現有血量一半的反噬傷害（至少保留 1 滴血、不消耗 1 血護盾、亦不額外觸發魔王反擊）。
- **每 15 層絕招階段覺醒升級（第 15／30／45 層）**：於 `js/state.js` 實作 `getEndlessSuperTier()` 與 `getEndlessSuperTierMeta()`（依序解鎖 `真・`／`極・`／`神・` 稱號，每階攻擊必殺 `+30%`、純補血 `+15%`，且與 `blessings.ultBonus` 嚴格隔離避免灌高補血逆傷或壓低超載門檻），並於 `js/vfx.js` 分層堆疊熾金外環、交叉斬擊、稜彩天降光柱與黃金螺旋光束，進場升級時同步施放覺醒光柱。
- **第 20 層起魔王動態機制切換**：保持 `floorCfg` 不可變，於執行期透過 `solo.bossPhase`、`getEffectiveBossArchetype()` 與 `stepBossMechanicRotation()` 每 `max(4, superReq + 1)` 題從安全白名單（`reverse_heal`、`mirror_stance`、`evade_stance`、`berserk_charge`；刻意排除 `super_only` 與燃命血契 `blood_pact` 以免回滿死局）切換一次機制且絕不連抽同型態；搭配零 `shadowBlur` 的 Canvas 階段光環與切換震波，維持全程零劇透實戰探索。
- **第 6 層起 8 種無限闖關普通關特殊敵人特性（零新圖檔 × 純視覺辨識）**：透過 `ENDLESS_SPECIALTIES` 與 `generateEndlessFloor()` 於非魔王層隨機配置（每層至多 1 種、近 2 層不重複），涵蓋：① **燃命血契（`blood_pact`）**：依進關血量與敵防／玩家攻擊力動態計算 `X = max(6, ceil(hitsToKill * 1.15) + 2)`，一般攻擊扣固定 `ceil(entryHp / X)` 且強制留 1 滴血不致死（不耗 1 血護盾、斬殺當擊與必殺免扣，Canvas 繪製血玉鎖鏈）；② **幻影反彈（`evade_reflect`）**：25% 偽隨機 PRD 閃避一般攻擊（最多連閃 2 次、保留連擊與 +1 能量、速答／黃金／破招必中）＋ 15% 必殺溫和反彈（單次上限 `min(50% 必殺傷, 18% 最大血量)`、留 1 滴血）；③ **連擊破甲（`combo_armor`）**：3 片旋轉金盾，有甲減傷 70%、全碎進入 1.6× 增傷、答錯復原；④ **不死核心（`undying_core`）**：65% 血量，一般攻擊擊倒觸發一次 55% 重生，必殺斬殺直接碎核跳過；⑤ **噬能磁場（`energy_siphon`）**：進關預充 1 格（加大高對比深紫底框 3 格能量條，滿 2 格脈衝預警），每 2 次一般答對自動蓄 1 格、滿能量連囤第 2 題或答錯立即吸走 1 格能量並蓄 1 格，集滿 3 格發動 1.15× 噬能衝擊（施放必殺可打散 1 格）；⑥ **疾風共鳴（`wind_resonance`）**：2.5 秒內快答 2.0× 傷害、慢答 0.6×；⑦ **輕霧考驗（`mist_veil`，第 12 層起）**：出題 4 秒後選項覆蓋純透明度薄霧（零 `backdrop-filter`），點擊重聽或提示立即吹散；⑧ **禁療鏡壁（`heal_mirror`，第 7 層起）**：敵人周身環繞 4 顆翠青雙色深框稜鏡碎片（零劇透純視覺辨識），若玩家施放補血技（`triggerSuperMove(1, 'heal')`），敵人將立刻獲得 `2× 補血量`（含 1.5× 暴擊補血、可疊加，上限 `3× maxHp`）的常駐鏡盾值（`mirrorBarrierHp`，統一顯示於敵方血條），期間一般攻擊無視敵防優先削盾並於擊碎後將溢出傷害依敵防貫穿本體，而攻擊必殺則會遭鏡盾反彈半血反噬（不扣鏡盾值），錯題再考與過關自動補血不受影響。
- **第 6 層起 15% 影分身對決（單實體零濾鏡架構）**：透過 `ENDLESS_CLONE_CHANCE = 0.15`、`initCloneState()`、`toggleCloneTarget()` 與 `reshuffleCloneSlots()` 於非魔王層觸發（與特殊敵人特性及 `phantom` 首擊格擋互斥，避免機制疊加過載）。維持單一 `players[2]` 狀態，僅在場上加掛無濾鏡 `#fighter-p2-ghost`（以純 GPU `opacity` 閃爍與無腳底光環當成公平破綻，本尊與分身皆不套 `.mut-*` 濾鏡），並於 Canvas 繪製零 `shadowBlur` 金色瞄準十字與懸浮箭頭；支援點擊角色、`🎯 換目標` 按鈕與 `Tab`／`←`／`→` 鍵切換鎖定。答對命中分身保留連擊與 `+1` 能量並煙霧破影（露出本尊 2 次必中空檔），識破直擊本尊享 `1.25×` 暴擊，攻擊必殺可直接掃空分身直擊本尊。
- **全盤 Retina（1920×1080@2x）整合效能健檢與防回歸鎖定**：以 Headless Chrome＋CDP 對 F1→F30 雙風格、高連擊魔王戰、Tier 3 絕招覺醒、7 種特性與影分身執行 2×2 消融實測，根除四大合成器與特效熱點：① 移除賽博漫畫戰鬥立繪常駐雙層 `drop-shadow`、`.fighter-aura` `mix-blend-mode`／`blur` 與雙風格 `.awakened`／`.invuln`／`.super-ready`／`.super-attacking`／`.hurt` 逐幀高斯濾鏡與圓錐遮罩（改以零濾鏡徑向光暈與 GPU `transform`／`opacity`）；② 將 6 階與重擊震動由全舞台 `#arena-stage`（含 `scale`／`rotate` 16MB 畫面外緩衝重繪）收斂至 `.fighters-layer` 純整數 `translate3d` 並加入 150ms 連打節流；③ `js/vfx.js` 調整 `MAX_VFX_PARTICLES = 84`、`MAX_VFX_EFFECTS = 48`、森弓必殺箭雨 22→16 避免 Tier 3 提早擠出特效，並移除常駐光稜鏡盾每幀 `createLinearGradient`；④ 將 `syncCloneDom()` 錨點量測移至 `requestAnimationFrame`、以 `restartAnimClass()` 取代 `battle.js` `offsetWidth` 強制重排、並快取 `ensureSpritesHydrated()` 避免殘血重複掃描 DOM；所有效能不變量已於 `tests/unit/css-invariants.test.mjs` 鎖定防回歸。

## 2026-12-13｜題庫擴充：Family & Friends 3、加減法拆分與注音符號

### 幼稚園注音符號題型、數學題庫拆分與 Family & Friends 3 題庫
- **新增「🔤 注音符號」題庫（`wb-zhuyin-k`）**：於 `js/wordbanks.js` 新增 `ZHUYIN_SYMBOLS`（37 個注音符號與示範字）與 `generateZhuyinQuestion()`，採「聽音選注音」出題：語音唸出示範字，四個選項皆為注音符號，干擾項優先取同發音部位的相近符號；沿用數學題的動態出題與錯題再考流程（`isZhuyin` 旗標），並讓 `isAudioQuestion()` 一律視為聽力題、固定自動朗讀。
- **數學題庫拆分**：「10 以內加減法」改為純減法「➖ 10 以內減法」（`sub10`）；「20 以內加減法」拆成「➕ 20 以內加法」（`add20`）與「➖ 20 以內減法」（`sub20`，新增 `wb-math-sub20`）；舊存檔的 `k10` 模式會退回純減法，既有題庫 id 不變，不需遷移。
- **新增 *Family & Friends 3*（第 2 版）5 組題庫**：依官方字彙表整理為 U1–3、U4–6、U7–9、U10–12、U13–15 共 244 字，一律改為美式用字（如 `fall`、`movie theater`、`pants`、`flashlight`、`sunscreen`），歸入「進階英文」標籤。
- **回歸測試**：`tests/unit/wordbanks.test.mjs` 新增拆分後各模式只出單一運算子、答案範圍、注音 37 符號全覆蓋、F&F3 美式用字與中文釋義不重複等斷言；`distractors.test.mjs` 與 `cloze.test.mjs` 的題庫數量與效能預算隨字庫（1,631 個不重複字）同步調整。
- **擴充「耐吉」題庫（`wb-naiji`，38 → 60 字）**：新增 22 個登山探險主題單字（`thought`、`expeditions`、`record`、`location`、`height`、`top of`、`explorer`、`large`、`include`、`porter`、`guide`、`part of`、`equipment`、`enough`、`oxygen`、`continue`、`climbers`、`give up`、`summit`、`tent`、`near`、`slept`；原 `laughed` 調整為原形 `laugh` 與重點標記微調），並同步更新教案字數統計（2,043 筆條目／1,643 不重複字）與 `wordbanks.test.mjs`、`distractors.test.mjs` 回歸測試。
### 影分身對決升級：誤擊分身增殖（最多 5 體列陣）
- **誤擊分身增殖至最多 5 體（`MAX_CLONE_SLOTS = 5`）**：升級 `js/state.js`（`multiplyCloneOnDecoyHit()`、多槽位 `toggleCloneTarget()` 與 `reshuffleCloneSlots()`）與 `js/battle-combat.js`；答對但打中分身時不再自動消散，而是保留玩家連擊與 `+1` 能量並分裂增殖多 1 個分身（由初始 2 體遞增至最多 5 體：1 本尊＋4 分身，滿 5 體再打中分身則重新洗牌換位），鼓勵玩家觀察腳底光環與不閃爍本尊；識破直擊本尊（`1.25×` 暴擊）或發動攻擊必殺可一次掃空全部分身並露出 2 次必中空檔，空檔結束重分身時回到初始 2 體。
- **零濾鏡 5 體 GPU 列陣與多槽位瞄準**：於 `index.html` 預置 `#fighter-p2-ghost`～`#fighter-p2-ghost-4`，搭配 `css/battle-arena.css` 純 GPU `translate`／`scale` 響應式 2～5 體列陣（維持零 CSS `filter`、零 `box-shadow` 與雙風格地板基準線對齊），支援點擊任一身影直接鎖定、`🎯 換目標`、`Tab`／`Shift+Tab` 與 `←`／`→` 方向鍵循環切換，並同步擴充 `js/vfx.js` 5 槽位動態錨點量測與準星縮放，補齊 `endless-regressions.test.mjs` 與 `css-invariants.test.mjs` 回歸測試。
- **強化英文聽音題（`聽音選英`／`聽音選中`）發音相近混淆選項**：升級 `js/distractors.js` 音韻特徵與抽樣權重，以長短母音／雙母音／r-控制母音、不發音字母、常見不規則字與大寫縮寫（如 `MRT`、`USA`）建立 `buildTokenPhoneticKey()`，結合零配置整數成本聲學編輯距離（`acousticEditSimPacked()`，對同發音部位有聲／無聲子音與相近母音賦予低替換成本）、韻尾與近似韻尾（`rimeFull`／`rimeCoarse`）、首音群、音節數對齊及多字片語框架加權（如 `play the piano` 優先配對 `play ...` 片語）；同時將 `聽音選中`（`listen`）由原本中文詞類／字數主導改為英語發音相似度主導（>80% 權重），並將兩類聽音題抽樣收斂至前段高相似候選池（兼顧防僵化多樣性、零同音字與零中文同義碰撞，1,000 題平均耗時維持 `< 0.5ms`），於 `tests/unit/distractors.test.mjs` 補齊最小音對、片語框架與 G2P 不變量測試。

---

## 2026-12-14｜英翻中英文題目出題自動發音

- **一般文字題庫 `en2zh` 補齊出題自動發音**：修正 `js/battle-questions.js` 的 `speakQuestionPrompt()` 條件（移除 `q.isPicture` 門檻），使所有英文題面的「英翻中（`en2zh`）」在開啟「自動英語發音（`autoTts`）」時皆於出題當下自動朗讀一次，與圖卡題庫體驗一致；「中翻英（`zh2en`）」與「拼字填空（`cloze`）」維持不出題劇透，而「聽音選中／聽音選英」持續必唸，並於 `tests/unit/turn-mode.test.mjs` 補齊回歸單元測試。

---

## 2026-12-15｜影分身各體獨立特效與實心／透明輪替

- **5 種獨立影分身特效與本尊實心／半透輪替**：於 `js/state.js` 新增 `CLONE_FX_COUNT = 5` 與 `slotFx` 隨機洗牌機制，每次分身出現、增殖（2→5 體）或重新洗牌時，為本尊與每位分身分配互不重複的 `clone-fx-0`～`clone-fx-4`（涵蓋青環實心、紫影半透、金閃相位、翠霧漂浮與赤湧實心）；本尊有時實心、有時半透明，不再能單靠固定實心外觀直接識破。
- **全體同步出招與隨機彈道起點**：修正 `js/battle-combat.js` 的 `triggerAttackAnimation(2)` 與 `js/vfx.js` 的 `spawnAttackVfx(2)`，敵方發動反擊時全體分身與本尊同步執行動畫與衝刺殘影，且彈道起點自所有存活槽位隨機抽選（不再固定從本尊 `realSlot` 射出），搭配 `resetAttackAnims()` 統一清理。
- **零濾鏡 CSS 動畫與 Canvas 腳環同步**：於 `js/battle-hud.js`、`js/battle-timers.js`、`css/battle-arena.css` 與 `css/theme-cyber.css` 實作純 GPU `opacity`／`transform` 分身動畫與賽博專屬色環（維持零 CSS `filter` 與零 `box-shadow`），並於 `js/vfx.js` 繪製零 `shadowBlur` 各槽位專屬地面／環繞特效，同步於 `tests/unit/endless-regressions.test.mjs` 與 `tests/unit/css-invariants.test.mjs` 補齊回歸斷言。

### 新增「🕒 進階時鐘（5分刻度）」題庫

- **新增 5 分刻度時鐘題庫（`wb-clock-5m`、`clockMode: 'k5'`）**：保留入門「🕐 認識時鐘（整點／半點）」（`wb-clock-k`），於 `js/wordbanks.js` 擴充 `makeClockEntry()` 支援 `00`～`59` 分鐘與標準台灣中文讀法（如 `2點05分`、`5點35分`），並在 `generateClockQuestion()` 實作 `k5` 模式（涵蓋 `00`、`05`、`10`…`55` 全 12 個 5 分刻度），干擾項優先配對 `±5 分`、`±10 分`、`±1 小時`（模擬接近整點時的時針誤判）與鏡像分鐘；同步於 `js/battle-questions.js` 傳遞 `clockModes` 與錯題再考模式，並補齊 `tests/unit/wordbanks.test.mjs` 與 `tests/unit/state.test.mjs` 回歸測試。

### 新增 Style 1 魔王關專屬頭目「獄炎修羅」

- **Style 1（熱血王道 Q 版）專屬魔王四態精靈圖**：依 2.75 頭身「萌帥」比例與亮橘金火山舞台高對比規範，設計並去背規格化原創敵人頭目 **`oni_boss`（獄炎修羅・黑曜鬼武神）**，包含站立（`oni_boss_m.webp` `450×600`）、冒蒸氣貼繃帶戰損（`oni_boss_dmg_m.webp` `450×600`）、頭頂大包螺旋眼坐地 KO（`oni_boss_ko_m.webp` `540×420`）與無字 16:9 破邪重擊特寫（`oni_boss_cutin.webp` `768×432`），並更新 `sprite-facing-manifest.json` 與 Stand→DMG 接地連續性測試。
- **單人／無盡魔王戰接線**：於 `js/heroes.js` 新增 `ONI_BOSS_HERO` 與 `resolveBossHeroId()`，並在 `js/battle.js`、`js/battle-hud.js` 讓 Style 1 單人第 3 關與無盡模式每 5 層（非隱藏機甲龍王）魔王戰自動改由「獄炎修羅」巨型頭目登場，搭配專屬勝負台詞與 `tests/unit/solo-challenge.test.mjs` 回歸測試。

### 新增熱血王道單人／無盡專屬 6 隻原創小怪（單張站姿省圖架構）

- **6 隻獨立原創 2.75 頭身小怪 WebP（`450×600` 站姿）**：取代單人／無盡非魔王層借用玩家英雄立繪，新增 **`mob_slime_knight`（史萊姆騎士）**、**`mob_goblin_rogue`（哥布林雙刀兵）**、**`mob_phantom_mage`（幽靈提燈法師）**、**`mob_clockwork_gunner`（發條砲手）**、**`mob_stone_golem`（石像守衛）** 與 **`mob_imp_lancer`（小惡魔槍兵）**；全部採單張站姿搭配引擎內建 CSS 震動閃白與傾斜淡出（省下 75% 圖量），並於無盡模式疊加 7 種異變光環／粒子變化出數十種強敵組合。
- **接線與測試**：於 `js/heroes.js` 新增 `SHONEN_MOB_HEROES`、`SHONEN_MOB_MAP` 與 `resolveSoloEnemyHeroId()`，並於 `js/battle.js`、`js/battle-hud.js` 讓熱血王道畫風的單人／無盡非魔王關自動對應登場（保留原有 6 種數值原型與賽博畫風隔離），同步更新 `sprite-facing-manifest.json` 與 `tests/unit/solo-challenge.test.mjs`。

---

## 2026-12-17｜無限爬塔新增「連點追擊（`tap_rush`）」怪物玩法

- **大招後 3.5 秒連點固定傷害視窗**：於 `js/state.js` 的 `ENDLESS_SPECIALTIES`（第 6 層起）新增第 9 種怪物特性 `tap_rush`（`ENDLESS_TAP_RUSH_DURATION_MS = 3500`、`ENDLESS_TAP_RUSH_FIXED_DMG = 60`、`ENDLESS_TAP_RUSH_OPEN_RATIO = 0.40`）。玩家對具該特性的怪物施放攻擊必殺技時，首擊造成 40% 破防開場傷害後（若怪物仍存活），立即開啟 3.5 秒「連點追擊」視窗並凍結答題與敵方計時。
- **全螢幕連點／鍵盤連打與零重排進度條**：於 `index.html`、`css/battle-ui.css` 與 `js/app.js` 新增 `#tap-rush-overlay`（支援滑鼠／觸控狂點畫面或按空白鍵／`Enter` 連打），每下無視敵方防禦固定造成 `60` 傷並於 `js/vfx.js` 繪製金藍準星光環與輕量衝擊波；進度條於 `js/battle-hud.js` 的 `battleTick()` 採 `transform: scaleX()` 更新維持零重排，且在暫停、時間結束或擊殺清層時自動收合清理，並於 `tests/unit/endless-regressions.test.mjs` 補齊完整回歸測試。

### 無盡模式每 10 層覺醒能力、玩家常駐鬥氣與絕招進化

- **每 10 層魔王突破專屬覺醒二選一**：於 `js/state.js` 新增 `ENDLESS_MILESTONE_BLESSINGS`（`aura_atk`「🔥 鬥氣覺醒」、`aura_ult`「⚡ 絕招進化」），並於 `js/battle-hud.js` 的 `showEndlessBlessingOverlay()` 在第 10、20、30… 層提供覺醒選擇（其餘每 5 層維持既有 4 選 2 強化，且疊滿攻／必殺祝福亦可觸發初階鬥氣）。
- **三階常駐玩家鬥氣（P1 Aura Lv.1～3）**：於 `css/battle-arena.css` 實作零 `filter`、零 `box-shadow` 動畫的 `.fighter-wrap.p1.player-aura-1/2/3` 地面光環與周身氣焰（青藍→金橙→神域三色），並於 `js/vfx.js` `startVfxLoop()` 依 `getEffectiveEndlessAuraTier()` 噴發對應色系上升氣焰與高階雷弧粒子。
- **絕招名稱與特效雙進化**：於 `js/state.js` 建立 `HERO_EVOLVED_SUPER_NAMES` 與 `getHeroEvolvedSuperName()`（涵蓋熱血王道與賽博漫畫雙畫風進階招式名），同步更新 `js/battle-hud.js` 必殺技按鈕與 `js/battle-combat.js` Cut-In 標題，並於 `js/vfx.js` `spawnAttackVfx()` 為 `ultEvoTier >= 1` 追加英雄專屬二段終結特效；補齊 `tests/unit/endless-regressions.test.mjs` 回歸測試。

---

## 2026-12-20｜無盡爬塔新增「跳層起手」起始樓層選擇

- **直達高難層起手（1 / 6 / 11 / 16 / 21 層）**：回應高熟練度學生覺得前幾層暖身過於簡單、幾乎全對的實戰回饋，於 `js/state.js` 新增 `ENDLESS_START_FLOORS`、`endlessStartFloor` 規則欄位與 `sanitizeEndlessStartFloor()`／`computeEndlessRunTally()`，並在 `index.html` 與 `js/ui-setup.js` 的「♾️ 無限闖關」設定區新增「起始樓層」快選列（第 1／6／11／16／21 層），可免磨前期直接體驗異變、9 種怪物特性、影分身與高階魔王輪替。
- **高層開場特性初始化與公平計分**：修正 `js/battle.js` 於高層起手時同步初始化 `blood_pact` 扣血係數、`mirrorShieldHp`、`bossCharged`、`stageIdx` 與對應 `superTier`；並於 `js/battle-hud.js` 以 `runClearedCount` 記錄本局實際通關層數，確保跳層起手在未突破起始層時不會誤計最高紀錄，累計突破層數（`totalFloors`）亦僅累加實際擊破層數而不灌水跳過樓層，同步於 `tests/unit/state.test.mjs` 與 `tests/unit/endless-regressions.test.mjs` 補齊回歸測試。

### 無盡爬塔新增敵方主動出招條（ATB 即時壓迫與神速擊退）

- **敵方主動攻擊計量條（ATB）**：解決高答對率學生於預設不限時模式下完全不挨打、缺乏緊迫感的問題。於 `js/state.js` 新增 `calcEndlessAtbIntervalMs()`（第 1 層 6.8 秒起隨樓層與魔王加速，最低 3.5 秒）、`calcEndlessAtbDamage()`、`initEndlessAtbState()`、`stepEndlessAtb()` 與 `applyEndlessAtbPushback()`；蓄滿即觸發 `triggerEndlessAtbStrike()` 主動突襲，並於記憶卡、絕招特寫、連點追擊、暫停與題目切換期間自動凍結。
- **快答壓制與零重排 HUD**：於 `index.html`、`css/battle-arena.css` 與 `js/battle-hud.js` 在敵方血條下方新增純 GPU `transform: scaleX()` 的 `#enemy-atb-wrap`（零 `filter`、零 `box-shadow` 動畫）；玩家普通答對擊退 35%、神速／暴擊答對擊退 65%（高危區顯示「⚡ 壓制！」）、補血必殺擊退 50%、攻擊必殺歸零，答錯反擊後亦重置避免雙連擊，並補齊 `tests/unit/state.test.mjs` 與 `tests/unit/endless-regressions.test.mjs` 回歸測試。

---

## 2026-12-25｜Web Audio 混音總線、動態配樂與戰鬥音效升級

- **防破音混音總線與自然短空間（零回音）**：於 `js/audio.js` 串入總線 `DynamicsCompressorNode`（消除必殺多軌疊加於 iPad 小喇叭削波破音），所有發聲補上 3–4ms 淡入防起音喀嗒聲；並以 0.28 秒平滑暗調短空間 `ConvolverNode` 取代長延遲回音（BGM 空間支線正確接回 `bgmGain` 內以套用音量、TTS 壓低與濾波，短促戰鬥／UI 音效與鼓組維持純乾聲零拖尾），同時相容缺少進階節點的環境優雅降級。
- **6 首動態 BGM 升級（128 步 A/B 段＋走音修復＋動態加層）**：將 6 首純合成配樂從 64 步擴充為 128 步（8 小節 A/B 段和聲變奏與第 8 小節鼓點過門），修復 `2B`（E 小調）主旋律缺升記號改為正確 `Fs5 (739.99 Hz)`；Kick 補 12ms 瞬態、Snare 補鼓體共鳴、賽博曲目（`2A/2B/2C`）加入 Kick 觸發的 Sidechain 抽吸感，並新增高連擊（`combo >= 5`）動態立體聲加層；TTS 語音避讓改監聽 `SpeechSynthesisUtterance.onend`/`onerror` 即時還原音量（附 2.4 秒保底）。
- **五聲音階連擊、護盾三拆與勝負音補齊**：將 `SFX.correct()` 改為大調五聲音階（`COMBO_PENTATONIC`）爬升並依熱血王道／賽博漫畫調整音色；`SFX.hit()` 補 32ms 撞擊瞬態與微隨機音高；`js/battle-combat.js` 拆分 `SFX.shieldUp()`（開盾）、`SFX.block()`（格擋彈反）與 `SFX.shieldBreak()`（破盾脆裂），雙人同螢幕模式並依 P1／P2 微調左右聲道；`js/battle-hud.js` 補上 `SFX.ko()` 終結重擊、凱旋和弦 `SFX.win()` 與對孩童友善的溫和惜敗音 `SFX.lose()`，同步新增 `tests/unit/audio.test.mjs` 與更新音訊 Skill 及說明文件。

---

## 2026-12-26｜開放全站頁面文字複製與首頁主標題清晰度優化

- **解除全站 `* { user-select: none }` 限制**：原本為防止雙人觸控對戰誤觸長按選字，誤將 `user-select: none` 寫在 `css/base.css` 的萬用選擇器 `*` 上，導致首頁、設定頁、詞庫列表與結算說明文字皆無法反白複製；現改為僅限定於 `#view-battle` 與 `button`，兼顧實戰觸控防誤觸與其餘頁面正常選取複製。
- **消除首頁主標題（`.hero-title`）重影與糊邊**：移除熱血王道於亮底上的偏移亮黃陰影（`2px 2px 0 #fef08a`），並一併移除賽博漫畫於繁體中文上的合成斜體（`font-style: italic`）與紅青錯位重影（`3px 3px 0 #ff2a85, -2px -1px 0 ...`），改以 `font-weight: 800; font-synthesis: none;`（避免微軟正黑體／蘋方體因缺乏 900 字重被瀏覽器合成假粗體糊邊）與適當字距／行高呈現銳利筆畫，並於 `tests/unit/css-invariants.test.mjs` 補齊回歸斷言。
- **全站對外文字去 AI 味與台灣用語盤點（`speak-human-tw`）**：清查全專案 16 份對外介面與文件，修正賽博漫畫角色星 NOVA 殘留中國用語「代碼」（`星隕代碼轟炸`／勝利台詞改為「星隕指令」），並收斂 `js/heroes.js`、教案企劃書、雙版本數位設定集與開發日記共 34 處重複破折號、中國用語「落地」與廣宣套話。

### 首頁與設定頁雙風格專屬大廳配樂與戰鬥曲即時試聽

- **新增 2 首大廳主題曲（`L1`／`L2`）**：原設計離開對戰頁即呼叫 `BGM.stop()`，導致首頁與對戰設定頁全程靜音。於 `js/audio.js` 補齊純 Web Audio API 合成的雙風格大廳曲目——熱血王道 `L1`「晨光武道廣場」（112 BPM，G 大調溫暖弦樂墊音＋輕快行進貝斯＋高八度鐘琴變奏）與賽博漫畫 `L2`「霓虹待機基地」（106 BPM，A 小調／Fmaj7 霓虹電鋼琴＋立體聲 16 分琶音＋柔順 Sidechain 低頻），以柔和音量（`0.21`）伴隨選角與設定流程。
- **零自動播放警告與跨頁無縫銜接**：`BGM.startLobby()` 在首次使用者互動前僅掛起待播狀態、不提前建立 `AudioContext`（避免 Chrome 自動播放警告），於第一次點擊／觸控／按鍵透過 `unlockAudio()`（相容 iPadOS 非同步 `resume()`）即時開播；首頁與對戰設定頁之間往返無縫延續不重頭斷音，切入教師／家長管理頁自動靜音，開戰倒數即無縫切回熱血戰鬥曲。
- **設定頁戰鬥配樂即時試聽**：於 `index.html` 與 `js/ui-setup.js` 補上依目前畫風動態對應的「戰鬥配樂」快選列（自動／隨機／3 首該畫風專屬戰鬥曲），點選即可透過 `BGM.previewTrack()` 即時試聽約一個完整 4 小節樂句（8.5 秒）後自動切回大廳主題曲，頂部切換畫風與音樂開關亦即時聯動；同步於 `tests/unit/audio.test.mjs` 補齊大廳曲目、手勢解鎖、試聽回復與跨頁狀態回歸測試。

### 全畫面 CDP 實測防卡頓大掃除與自動化效能紅線

回應實機「感覺有點 lag」回饋，以真實 Headless Chrome（Playwright＋CDP＋`4x CPU` 中低階平板節流）進行 2×2 隔離量測並一次修齊 4 大執行期瓶頸，同時寫入自動化單元測試鎖死防回歸：

- **首頁待機 0 Layout（`4x CPU` 主執行緒 `61.0% → 17.2%`、`maxFrame 49.9ms → 16.8ms` 零掉幀）**：移除 `css/base.css` 中 SVG 內部 `<g>` 的 CSS `transform` 動畫（`.home-ring-outer`／`.home-ring-inner`／`.home-crest-float`，原迫使 Blink 每秒 60 次強制 SVG Layout）、`.home-emblem-svg` 的 `drop-shadow` 濾鏡與 `.home-word-chip` 的 `backdrop-filter`，並拔除 `js/ui-home.js` 的同步 `void btn.offsetWidth` 強制回流，首頁由 `60.4 Layouts/s` 降至 `0.0 Layouts/s`。
- **首擊音訊解鎖減卡（`maxFrame 216.7ms → 150.0ms`）**：將 `js/audio.js` 的 `createShortRoomIR()` 與 2 個 `ConvolverNode` 移出首次 `pointerdown` 同步解鎖路徑，改由非同步計時器延後掛載（`tests/unit/audio.test.mjs` 強制鎖定同步路徑零 Convolver 建立）。
- **對戰 `4x CPU` 主執行緒減負 19～23 個百分點（無限 15 層 `82.3%–84.6% → 62.0%–65.8%`，回滿 `60.0 FPS`）**：`js/vfx.js` 於無主動攻勢（無光束／彈道／浮動數字）時以 `idleDrawAccumMs >= 32` 將待機 Canvas 重繪降頻至 ~30fps（出招即刻切回 60Hz/120Hz，維持跨更新率等速）；`js/battle-hud.js` 將倒數條／ATB 條／連點條 `scaleX()` 量化為 `0.5%` 步進快取，並於 `css/battle-ui.css` 與 `css/battle-arena.css` 為 `.timer-track`／`.enemy-atb-track` 補上 `contain: layout style paint`、拔除 Boss 動畫節點 `.ki-aura` 的 `filter`。
- **對戰設定頁減壓與選角零掉幀（`53.5 FPS / 100.0ms → 60.3 FPS / 16.8ms` 零掉幀）**：`js/ui-setup.js` 改以 `gridKey` 原地切換 `.selected-p1/.selected-p2`（不再每點一次英雄就整組重建 6 張 WebP 卡片）、拔除兩處 `void offsetWidth` 同步回流；`css/theme-cyber.css` 與 `css/base.css` 移除 30 個可見 CSS `filter`、旋轉 `conic-gradient` 與粒子 `box-shadow`；`js/app.js` 與 `js/ui-core.js` 改為首頁隱藏時僅標記 `_homeShowcaseDirty` 延後繪製，賽博對戰設定頁 `4x CPU` 待機主執行緒由 `52.8% → 35.8%`、切換畫風最大幀由 `116.6ms → 50.0ms`。

### 對戰開局殘餘長任務再縮減（音效房間回音分階段建立）

- 以 `4x CPU` 手機尺寸（`390×844`）再量一場 AI 對戰：對戰中維持 `60 FPS`（p95 `16.8ms`），但開戰約 1 秒後仍有一個 `130～160ms` 長任務，來源是 `js/audio.js` 延後建立的房間 IR 與 BGM／SFX 兩個 `ConvolverNode` 擠在同一個計時器任務。
- 改為 `60ms` 先建 BGM 回音、`120ms` 再建音效回音，長任務降至約 `25ms`；`tests/unit/audio.test.mjs` 補「分階段建立」斷言，`_flushRoomInitForTest` 改為依序跑完整條流程。

### 全站 74 枚雙風格客製向量 UI 圖示系統（`js/ui-icons.js`）

- **告別跨系統落差的扁平 Emoji**：過去頂部工具列、首頁／設定頁徽章、英雄五維屬性條、對戰 HUD 控制鈕、必殺／補血鈕與結算稱號皆仰賴作業系統預設 Emoji，不僅在不同系統外觀參差，也與兩套原創畫風格格不入。現新建 `js/ui-icons.js`，以 24×24 網格手繪 74 枚含主色層（`.ico-fill`）、輔色陰影層（`.ico-sub`）、高光反光（`.ico-hi`）與描邊層（`.ico-ink`）的多層向量 SVG 圖示。
- **CSS 變數即時雙風格切換、零額外效能成本**：所有圖示透過 `css/base.css`、`css/theme-shonen.css` 與 `css/theme-cyber.css` 綁定語意色盤：熱血王道呈現厚黑圓角墨線與暖陽雙色漫畫質感，賽博漫畫自動切換為銳利切角描邊與高飽和霓虹色系，並校準白晝高對比投影模式；嚴守零 CSS `filter`／`drop-shadow`／`backdrop-filter`、零 SVG `<g>` 動畫與 `pointer-events: none` 觸控穿透不變量。
- **靜態水合＋動態統一串接＋單檔打包相容**：啟動時由 `hydrateUiIcons()` 一次性升級 `index.html` 靜態介面圖示，動態介面與 Toast 透過 `setUiText()`／`iconizeHtml()`／`renderUiIcon()`（含防外部覆寫快取與 HTML 跳脫）渲染，刻意保留看圖題單字本體圖示（`🐱`／`🐶` 等）與學生名單原字；同步登錄 `scripts/bundle-singlefile.mjs`，並於 `tests/unit/ui-icons.test.mjs` 與 `tests/unit/css-invariants.test.mjs` 鎖定圖示完整性、XSS 防護與效能不變量。

---

## 2026-12-27｜獨立「耐吉」題庫檔案並擴充至 80 字

- **獨立題庫模組（`js/wordbank-naiji.js`）**：考量「耐吉」題庫（`wb-naiji`）會頻繁增刪單字與調整重點標記，將字表拆出至獨立檔案 `js/wordbank-naiji.js` 匯出 `NAIJI_WORDS`，由 `js/wordbanks.js` 匯入組合，並同步更新 `scripts/bundle-singlefile.mjs` 打包順序與 `scripts/presubmit-gate.mjs` 的 `wordbanks` 領域比對規則（支援 `js/wordbank-*.js`）。
- **擴充 13 個電子郵件與邀約主題單字（67 → 80 字）**：新增 `message`（訊息）、`another`（另一個）、`other`（其他）、`sent`（傳送）、`send`（送）、`address`（地址）、`click`（按）、`subject`（標題）、`invitation`（邀請）、`bowling`（保齡球）、`forward`（向前）、`looking forward`（期待）、`afterwards`（後來），同步更新教案企劃書統計（2,063 筆英語條目／1,657 個不重複字）與 `tests/unit/wordbanks.test.mjs`、`tests/unit/presubmit-gate.test.mjs` 回歸測試。

---

## 2026-12-30｜無限爬塔留存第一期：爬塔名人堂 2.0、雙軌等級與跨天斷點續爬

針對家庭實測「孩子只玩無限爬塔、玩久缺乏累積感、每天只有 5 分鐘常爬不到最高層就被中斷」與「希望最高分能留名、想要有等級」的回饋，召集四位遊戲設計專家診斷後，拆出純前端模組 `js/endless-meta.js` 實作第一期留存閉環（完全相容 `localStorage` 與單檔離線打包，維持零濾鏡／零回流效能紅線）：

- **爬塔名人堂 2.0 與「冠軍幻影」守門對決**：建立總榜（Top 10）、今日塔主（依本機日期自動歸零重搶）、連擊榜（Top 5）與 6 英雄館主牆四條賽道，防止單一高紀錄鎖死其他孩子動機；正規榜採防灌水排序（空降起手須實破 5 層以上且依實破層數排名，機甲彩蛋獨立分流）。結算畫面內嵌金／銀／銅街機留名牌匾，支援最近玩家與座號一鍵快選、自訂暱稱與離開前自動代存備援；爬塔途中即時預告「差 X 層超越某人」並在超越瞬間噴字回血，抵達現任總冠軍紀錄層（≥ 5 層，遇 10 的倍數層機甲龍王則自動順延至下一層）更會由冠軍的名字與英雄化身黃金「👑 冠軍幻影」守門。
- **雙軌等級成長（1～30 級個人等級 ＋ 1～5 階英雄熟練）**：依玩家姓名獨立存於 `studentStats[name]`，打輸與訂正錯題照樣領取經驗，首場即可升等；高年級題庫與錯字特訓享 1.2× 加成，單一題庫每日 250 經驗後啟動軟上限防無腦刷等。獎勵採「85% 視覺與招式進化（直接沿用現有常駐鬥氣 `auraTier` 與雙畫風進化絕招名）＋ 15% 早封頂輕特權（3 級提示 +1、5 級強化升級為 3 選 1、8 級過關多補血 5%）」兼顧爽感與手足公平。
- **過層自動存檔（5 分鐘跨天斷點續爬）**：每過一層與選完強化自動依玩家姓名寫入 `endlessCheckpoints`（最多保留 8 槽、30 天自動清理，鎖定傷害倍率、已超越名單與待選魔王強化避免遺失或洗榜），首頁王座膠囊與準備頁皆顯示一鍵「▶ 繼續第 X 層」，讓每天 5 分鐘的碎片時間也能分日挑戰高層；並於 `tests/unit/endless-meta.test.mjs`、`tests/unit/state.test.mjs` 與 `tests/unit/css-invariants.test.mjs` 補齊完整單元與效能不變量回歸測試。

---

## 2026-12-30｜熱血王道無限爬塔怪物與魔王池大擴充（跨作匯入 46 隻機甲／百鬼單位）

- **跨作匯入 46 隻 256×256 透明 WebP 單位（總計僅 932 KB）**：從同作者《機甲打字戰（`zakk0610/mecha-type-wars`）》引進全部 46 隻有效戰鬥素材（19 隻機甲敵軍／百鬼妖怪＋27 隻多形態與合體機甲，排除骨堆復活過場圖 `enemy_gashadokuro_bones.webp`）存放於 `assets/shonen/mtw_*.webp`。匯入時將原本朝左的 19 張 `enemy_*.webp` 批次水平翻轉為朝右，全 46 張經總覽圖逐張目視驗收並登錄 `tests/unit/sprite-facing-manifest.json`。
- **1:1 方形立繪地面對齊與三階解鎖抽池（`js/heroes.js`、`js/battle.js`、`js/battle-hud.js`）**：於 `renderShonenHeroSvg()` 補上 `square: true` 專屬佈局框（`x="8" y="16" width="164" height="164"`），讓 256×256 怪物與既有 450×600 英雄立繪對齊同一地面基準線；熱血王道無限爬塔改採三階解鎖抽池（F1–F10 共 25 隻、F11–F20 擴至 41 隻、F21+ 全解鎖 47 隻，保留既有 6 隻奇幻小怪並排除近 12 層重複）。
- **每 5 層 6 大輪替魔王與單人／賽博隔離**：除既有「獄炎修羅」外，將「黑曜機龍王」、「百鬼合體大將」及三大合體機甲（聖藍劍盾王、赤核霸砲神、輝星掠空王）加入每 5 層魔王輪替池（近 3 戰不重複，皆套用 `.zakk-giant` 巨人比例；每 10 層仍由隱藏機甲龍王降臨），且單人三關模式與賽博漫畫畫風完全不受影響；同步補齊 46 組台灣繁中對戰台詞、`tests/unit/shonen-tower-roster.test.mjs` 回歸測試與 `artbook-shonen.html` 紀錄。
