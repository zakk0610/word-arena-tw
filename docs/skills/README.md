# Word Arena TW — 專案 Skills 備份索引

本目錄收錄 `word-arena-tw` 專案專用的 AI 協作規範（Skills），方便在 GitHub 網頁版直接瀏覽與版本追蹤。

| Skill 名稱 | 適用情境 | 文件連結 |
| :--- | :--- | :--- |
| `word-arena-dev-workflow` | Solo Dev Git 流程（含 `git reset --soft` 補檔與收尾 `/learn` 提醒）、五道 Presubmit 閘門（含 Gate 1B 全站靜態效能快篩、Gate 1C 雙風格向量 UI 圖示與立繪選擇器快篩、依職能分流 Subagent 模型、Gate 3B 累計文件防漏 `docs:guard` 與回歸單元測試）、雲端 VM 依賴安裝與測試慣例、推前驗證清單（ESLint / Unit：含隨機數固定、Mock DOM 同步與 ≤70% 效能餘裕 / E2E：`cloze` 跳過退回詞 / 單檔打包 / CI 監看）、Token 切片讀檔與單次腳本收斂紀律、CSS/ESM 模組化、影分身對等、HUD Flex-End／延遲命中競態／高層起手對齊、頁面選字隔離、繁中大標題銳利度與**反卡頓紅線（禁 SVG `<g>` 動畫／動畫 `filter` 與 `backdrop-filter`／首擊同步 Convolver／強制回流／待機 30fps VFX 與量化 HUD）** | [SKILL.md](./word-arena-dev-workflow/SKILL.md) |
| `word-arena-copy-guidelines` | 台灣師生友善 UI 文案、4–7 字純中文招式名紅線、台灣用語與全形標點鐵律（`speak-human-tw` 雙軌盤點、去 AI 宣傳腔與破折號節制）、按鈕／分頁去贅字、禁多餘編號、同卡與同螢幕零重複及 HTML `<meta>` 數字同步規範 | [SKILL.md](./word-arena-copy-guidelines/SKILL.md) |
| `word-arena-audio-design` | 純 Web Audio API 混音總線（非同步空間卷積器防首擊卡頓）、雙風格大廳曲（`L1`/`L2`）與設定頁戰鬥曲試聽、128 步 A/B 動態配樂、試聽工坊、五聲音階連擊／護盾三拆與 Pinch／TTS 避讓規則 | [SKILL.md](./word-arena-audio-design/SKILL.md) |
| `word-arena-shonen-style` | 熱血王道（晴空金紅 Q 版武道會）美術聖經：2.75 頭身萌帥與等頭圍、男女五官黃金鐵律、統一 3/4 朝右與防畫風飄移重繪錨點、亮背景粗墨線、反鋼彈原創防線、5 關 QA 驗收、小怪單站姿省圖（獨立整圖優於紙娃娃、火焰加粗墨線）與先看圖再送出鐵律 | [SKILL.md](./word-arena-shonen-style/SKILL.md) |
| `word-arena-cyber-style` | 賽博漫畫風格美術聖經：2D 墨線與賽璐璐、60-30-10 與四區明度差鐵律、全陣容配色表與 4 關 QA 驗收 | [SKILL.md](./word-arena-cyber-style/SKILL.md) |

> **註**：跨專案通用 Skills（`game-studio-subagents`、`professional-copy-reader`、`web-perf-expert`）屬於帳號全域工具，不收錄於本專案目錄中。
