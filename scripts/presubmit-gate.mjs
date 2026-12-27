#!/usr/bin/env node
/**
 * Word Arena TW — Presubmit Gate
 * Enforces 5 iron laws on every commit & CI run:
 *   1. Static Copy Lint: blocks known banned phrasing / dev jargon in user-facing copy.
 *   2. Skill Specialist Sign-Off: requires `Sign-off: <role> (PASS)` (or explicit `Skip-Sign-off: <role> (<reason>)`)
 *      whenever changed files fall inside a specialist skill's strike zone.
 *   3. Co-Change Documentation Gate (Auto-Sync Without Asking): requires proactively updating ALL affected docs
 *      (teaching proposal + README / artbooks + GALLERY.md / skills index / workflow docs / dev diaries)
 *      in the same commit without asking the user, or explicit `Docs-Checked: <scope> (<reason>)` for internal-only fixes.
 *   4. Repo-Wide Doc Integrity Gate: guarantees skills index completeness, artbook links, zero broken relative
 *      markdown links, living-doc header hygiene, and live built-in wordbank count sync across README & proposal.
 *   5. Regression Unit-Test Gate: requires matching, substantive unit tests in `tests/unit/*.test.mjs` for every
 *      modified runtime domain (state, distractors, wordbanks, battle, css, ui-app, presubmit) and every bugfix
 *      commit touching runtime code, preventing caught bugs from shipping without permanent unit-test coverage.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/* ========================= 1. STATIC COPY LINT ========================= */

const COPY_LINT_FILES = [
  /^artbook(-shonen)?\.html$/,
  /^assets\/cyber\/GALLERY\.md$/,
  /^docs\/word_arena_teaching_proposal\.md$/,
  /^README\.md$/,
  /^index\.html$/
];

const BANNED_COPY_RULES = [
  {
    id: 'style-number',
    regex: /風格\s*[12](?!\d)/,
    message: '禁止出現內部編號「風格 1 / 風格 2」，請改用「熱血王道／賽博漫畫」'
  },
  {
    id: 'mainland-tongping',
    regex: /同屏/,
    message: '大陸用語「同屏」，台灣用語請改為「同螢幕」'
  },
  {
    id: 'mainland-daping',
    regex: /大屏/,
    message: '大陸用語「大屏」，台灣用語請改為「大螢幕」'
  },
  {
    id: 'mainland-quanxi',
    regex: /全息/,
    message: '大陸用語「全息」，台灣用語請改為「全像」'
  },
  {
    id: 'legacy-revenge-term',
    regex: /錯題復仇|已復仇學會/,
    message: '全站已統一用語為「錯題再考」與「✓ 已學會」，請勿殘留「錯題復仇／已復仇學會」'
  },
  {
    id: 'katakana-sfx',
    regex: /ガガァン|ピカァン/,
    message: '請勿使用日文片假名狀聲詞，改用中文漫畫狀聲詞（如「燃!!」「轟!!」）'
  },
  {
    id: 'legacy-star-grade',
    regex: /★[3-7]/,
    message: '請移除內部星等代號（★3～★7），改用「小三～國中」'
  },
  {
    id: 'outdated-all-procedural-art',
    regex: /皆為程式碼即時繪製/,
    message: '角色與舞台已升級為原創 WebP 美術資產，請誠實標示原創設定＋AI 協作繪製，程式碼繪製僅指向量時鐘／特效／配樂'
  },
  {
    id: 'dev-skill-version',
    regex: /\bSkill\s*v\d+(?:\.\d+)?\b/i,
    message: '請勿在讀者可見文案暴露內部生圖代號（Skill vX.X）'
  },
  {
    id: 'dev-option-code',
    regex: /\bOption\s+[A-Z]\b/,
    message: '請勿在讀者可見文案暴露內部選項代號（Option A/B）'
  },
  {
    id: 'gacha-ssr',
    regex: /隱藏限定\s*SSR/i,
    message: '本遊戲無抽卡稀有度系統，請改用「隱藏限定頭目」或「隱藏角色」'
  },
  {
    id: 'ambiguous-intersex-rabbit',
    regex: /雙性兔/,
    message: '語意易誤讀（「雙性兔」），請改用「正統毛絨兔族」或「男女雙版皆為毛絨兔族」'
  },
  {
    id: 'raw-hp-label',
    regex: /(?:\d+%\s*HP|\bHP\s*[≤<>]=?\s*\d+)/,
    files: [/^assets\/cyber\/GALLERY\.md$/, /^artbook(-shonen)?\.html$/],
    message: '設定集與圖鑑請使用「血量」而非技術詞「HP」'
  }
];

export function isCopyLintTarget(filePath) {
  return COPY_LINT_FILES.some((re) => re.test(filePath));
}

export function lintCopyContent(filePath, content) {
  if (!isCopyLintTarget(filePath) || typeof content !== 'string') return [];
  const violations = [];
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip HTML comments that are not visible prose
    const trimmed = line.trim();
    if (trimmed.startsWith('<!--') && trimmed.endsWith('-->')) continue;

    for (const rule of BANNED_COPY_RULES) {
      if (rule.files && !rule.files.some((re) => re.test(filePath))) continue;
      if (rule.regex.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: rule.id,
          message: rule.message,
          snippet: trimmed.slice(0, 100)
        });
      }
    }
  }
  return violations;
}

/* ==================== 1B. STATIC PERFORMANCE LINT ==================== */

const PERF_LINT_JS_RE = /^js\/.+\.js$/;
const PERF_LINT_CSS_RE = /^css\/.+\.css$/;

export function isPerfLintTarget(filePath) {
  return PERF_LINT_JS_RE.test(filePath) || PERF_LINT_CSS_RE.test(filePath);
}

function stripBlockCommentsKeepLines(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\r\n]/g, ' '));
}

function stripJsCommentsKeepLines(text) {
  // Preserve line numbers while ignoring /* ... */ and full-line or trailing // comments (outside http:// URLs)
  return stripBlockCommentsKeepLines(text)
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//')) return '';
      return line.replace(/(^|[^:])\/\/.*$/, '$1');
    })
    .join('\n');
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function hasActiveCssDecl(body, propName) {
  const re = new RegExp(`(?:^|[;\\s])${propName}\\s*:\\s*([^;]+)`, 'gi');
  for (const m of body.matchAll(re)) {
    const val = m[1].trim().replace(/\s*!important\s*$/i, '').toLowerCase();
    if (val && val !== 'none') return val;
  }
  return null;
}

export function lintPerfContent(filePath, content) {
  if (!isPerfLintTarget(filePath) || typeof content !== 'string') return [];
  const violations = [];

  if (PERF_LINT_JS_RE.test(filePath)) {
    const cleaned = stripJsCommentsKeepLines(content);
    const lines = cleaned.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/\bvoid\s+[A-Za-z0-9_$.[\]()?]+\.(?:offsetWidth|offsetHeight|clientWidth|clientHeight|scrollTop|scrollLeft|getBoundingClientRect\s*\()/.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: 'js-forced-reflow',
          message: '禁止以同步強制回流（void el.offsetWidth 等）重啟動畫，請改用 requestAnimationFrame',
          snippet: line.trim().slice(0, 100)
        });
      }
      const shadowMatch = line.match(/\.shadowBlur\s*=\s*([^;)\n]+)/);
      if (shadowMatch && !/^0(?:\.0+)?$/.test(shadowMatch[1].trim())) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: 'js-canvas-shadowblur',
          message: '禁止在 Canvas 繪製熱迴圈設定 shadowBlur（會導致平板嚴重降幀），請改用分層筆劃或放射漸層',
          snippet: line.trim().slice(0, 100)
        });
      }
    }
    return violations;
  }

  // CSS static perf lint
  const cleaned = stripBlockCommentsKeepLines(content);
  const lines = cleaned.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/(?:^|[;\s])(?:-webkit-)?backdrop-filter\s*:\s*(?!none\b)/i.test(line)) {
      violations.push({
        file: filePath,
        line: i + 1,
        ruleId: 'css-backdrop-filter',
        message: '禁止使用 backdrop-filter（中低階平板與動畫元素每幀重算模糊成本過高），請改用高不透明度底色',
        snippet: line.trim().slice(0, 100)
      });
    }
  }

  // Strip @keyframes bodies (keeping line count) before inspecting selector blocks
  const noKeyframes = cleaned.replace(/@keyframes\s+[A-Za-z0-9_-]+\s*\{[\s\S]*?\n\}/g, (m) => m.replace(/[^\r\n]/g, ' '));
  const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;
  for (const m of noKeyframes.matchAll(ruleRe)) {
    const selector = m[1].trim();
    const selectorLine = lineNumberAt(noKeyframes, m.index + (m[1].length - m[1].trimStart().length));
    const body = m[2];
    const animVal = hasActiveCssDecl(body, 'animation');
    const isInfinite = Boolean(animVal && /\binfinite\b/i.test(animVal));
    if (!isInfinite) continue;

    if (hasActiveCssDecl(body, 'filter')) {
      violations.push({
        file: filePath,
        line: selectorLine,
        ruleId: 'css-infinite-filter',
        message: '禁止在連續循環動畫（infinite）選擇器上同時套用 CSS filter（每幀觸發離屏濾鏡光柵化），請改用 opacity 或漸層疊層',
        snippet: selector.replace(/\s+/g, ' ').slice(0, 100)
      });
    }
    if (/conic-gradient\s*\(/i.test(body)) {
      violations.push({
        file: filePath,
        line: selectorLine,
        ruleId: 'css-infinite-conic-spin',
        message: '禁止對 conic-gradient 套用連續循環旋轉動畫（大面積重繪耗電卡幀），請改用靜態放射漸層',
        snippet: selector.replace(/\s+/g, ' ').slice(0, 100)
      });
    }
  }

  return violations;
}

/* ==================== 1C. STATIC UI ICON & E2E SELECTOR LINT ==================== */

const UI_ICON_JS_RE = /^js\/(?:ui-(?!icons\.js)[^/]+|battle[^/]*)\.js$/;
const E2E_TEST_JS_RE = /^tests\/e2e\/[^/]+\.mjs$/;
// UI emojis owned by js/ui-icons.js (deliberately excludes picture-wordbank animals/food & roster heart)
const RAW_UI_EMOJI_RE = /(?:⚔️?|♾️?|🏆|👑|🌟|⭐|✨|🎵|🔕|🔊|🔇|🎨|🌙|⛶|⚙️?|🗺️?|📚|📘|📖|🎛️?|🦸|🏅|🎯|🎲|🔒|💾|📦|📂|📊|🗑️?|🔄|🏠|🔍|⏸️?|🏁|💡|💪|🪞|👹|🐉|🤖|😈|👻|🌌|🟢|🟡|🔴|🎧|📋|📝|🖐️?|⚖️?|☑️?|☐|👨‍👩‍👧‍👦|🎉|💫|🌆|🌧️?|🌿|⚠️?|✅|🚫|📄)/;

export function isUiIconLintTarget(filePath) {
  return filePath === 'js/ui-icons.js' || UI_ICON_JS_RE.test(filePath) || E2E_TEST_JS_RE.test(filePath);
}

export function lintUiIconContent(filePath, content) {
  if (!isUiIconLintTarget(filePath) || typeof content !== 'string') return [];
  const violations = [];
  const rawLines = content.split(/\r?\n/);
  const cleanedLines = stripJsCommentsKeepLines(content).split(/\r?\n/);

  if (filePath === 'js/ui-icons.js') {
    for (let i = 0; i < cleanedLines.length; i++) {
      const line = cleanedLines[i];
      if (/class="ico-hi"[^>]*\bstroke=/i.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: 'ui-icon-hi-stroke',
          message: '描邊型高光路徑禁止使用填色類 class="ico-hi"（開放曲線下方會誤填白斑），請改用 class="ico-hi-stroke"',
          snippet: line.trim().slice(0, 100)
        });
      }
      if (/'[^']*<g\b/i.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: 'ui-icon-svg-group',
          message: 'js/ui-icons.js 須維持扁平圖元，禁止使用 SVG <g> 群組',
          snippet: line.trim().slice(0, 100)
        });
      }
      if (/'[^']*(?:\bfilter\s*=|drop-shadow)/i.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: 'ui-icon-svg-filter',
          message: 'js/ui-icons.js 禁止內嵌 SVG filter 或 drop-shadow',
          snippet: line.trim().slice(0, 100)
        });
      }
    }
    return violations;
  }

  if (UI_ICON_JS_RE.test(filePath)) {
    for (let i = 0; i < cleanedLines.length; i++) {
      if (/\/\/\s*ui-icon-ok\b/.test(rawLines[i] || '')) continue;
      const line = cleanedLines[i];
      const m = line.match(/\.textContent\s*=\s*(['"`])([^'"`]*)\1/);
      if (m && RAW_UI_EMOJI_RE.test(m[2])) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: 'ui-icon-raw-textcontent',
          message: '偵測到對 .textContent 直接寫入 UI Emoji（會退回原生 Emoji），請改用 setUiText(el, ...)；若刻意保留請加 // ui-icon-ok',
          snippet: line.trim().slice(0, 100)
        });
      }
    }
    return violations;
  }

  if (E2E_TEST_JS_RE.test(filePath)) {
    for (let i = 0; i < cleanedLines.length; i++) {
      if (/\/\/\s*ui-icon-ok\b/.test(rawLines[i] || '')) continue;
      const line = cleanedLines[i];
      if (/#(?:hero-edit-grid|hero-grid-p[12])\s+svg(?!\.hero-manga-svg)\b/.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          ruleId: 'e2e-bare-hero-svg',
          message: '含角色立繪與 .ui-ico 的容器禁止查詢裸 svg（會誤數內聯小圖示），請鎖定 svg.hero-manga-svg',
          snippet: line.trim().slice(0, 100)
        });
      }
    }
  }

  return violations;
}

/* ==================== 2. SKILL SPECIALIST SIGN-OFF ==================== */

export const SPECIALIST_RULES = [
  {
    role: 'professional-copy-reader',
    label: '專業文本審閱編輯（professional-copy-reader）',
    patterns: [
      /^artbook(-shonen)?\.html$/,
      /^assets\/cyber\/GALLERY\.md$/,
      /^docs\/word_arena_teaching_proposal\.md$/,
      /^README\.md$/,
      /^index\.html$/,
      /^js\/ui-(home|setup|teacher)\.js$/,
      /^js\/battle-hud\.js$/,
      /^js\/heroes\.js$/
    ]
  },
  {
    role: 'art-specialist',
    label: '美術專員（art-specialist / cyber & shonen style）',
    patterns: [
      /^assets\/cyber\/.+\.webp$/,
      /^assets\/shonen\/.+\.webp$/,
      /^assets\/artbook\/.+\.webp$/,
      /^assets\/artbook-shonen\/.+\.webp$/
    ]
  },
  {
    role: 'web-perf-expert',
    label: '網頁效能專家（web-perf-expert）',
    patterns: [
      /^js\/vfx\.js$/,
      /^js\/battle-timers\.js$/,
      /^css\/battle-arena\.css$/,
      /^scripts\/bundle-singlefile\.mjs$/
    ]
  },
  {
    role: 'word-arena-audio-design',
    label: '音效與 BGM 設計（word-arena-audio-design）',
    patterns: [/^js\/audio\.js$/]
  },
  {
    role: 'game-studio-subagents',
    label: '遊戲設計／數值總監（game-studio-subagents）',
    patterns: [
      /^js\/battle\.js$/,
      /^js\/battle-combat\.js$/,
      /^js\/battle-questions\.js$/,
      /^js\/stages\.js$/
    ]
  }
];

/* ==================== 3. CO-CHANGE DOCUMENTATION GATE ==================== */

export const DOC_COCHANGE_RULES = [
  {
    scope: 'proposal',
    label: '功能／教案企劃與首頁說明連動文件（docs/word_arena_teaching_proposal.md 與 README.md）',
    triggerPatterns: [
      /^js\/app\.js$/,
      /^js\/battle.*\.js$/,
      /^js\/ui-(home|setup|teacher)\.js$/,
      /^js\/wordbank(?:s|-[^.]+)\.js$/,
      /^js\/stages\.js$/,
      /^index\.html$/
    ],
    mode: 'all',
    requiredDocs: ['docs/word_arena_teaching_proposal.md', 'README.md']
  },
  {
    scope: 'proposal-readme-sync',
    label: '教案企劃書與 README 雙向同步（docs/word_arena_teaching_proposal.md 與 README.md）',
    triggerPatterns: [
      /^docs\/word_arena_teaching_proposal\.md$/,
      /^README\.md$/
    ],
    mode: 'all',
    requiredDocs: ['docs/word_arena_teaching_proposal.md', 'README.md']
  },
  {
    scope: 'cyber-artbook',
    label: '賽博美術演進紀錄連動文件（artbook.html 與 assets/cyber/GALLERY.md）',
    triggerPatterns: [/^assets\/cyber\/.+\.webp$/],
    mode: 'all',
    requiredDocs: ['artbook.html', 'assets/cyber/GALLERY.md']
  },
  {
    scope: 'shonen-artbook',
    label: '熱血美術演進紀錄連動文件（artbook-shonen.html）',
    triggerPatterns: [/^assets\/shonen\/.+\.webp$/],
    mode: 'all',
    requiredDocs: ['artbook-shonen.html']
  },
  {
    scope: 'skills-index',
    label: '專案 Skills 索引同步（docs/skills/README.md）',
    triggerPatterns: [/^docs\/skills\/[^/]+\/SKILL\.md$/],
    mode: 'all',
    requiredDocs: ['docs/skills/README.md']
  },
  {
    scope: 'workflow-docs',
    label: '開發規範與 Presubmit 文件同步（AGENTS.md 與 docs/skills/word-arena-dev-workflow/SKILL.md）',
    triggerPatterns: [
      /^scripts\/presubmit-gate\.mjs$/,
      /^\.githooks\//,
      /^\.github\/workflows\/ci\.yml$/
    ],
    mode: 'all',
    requiredDocs: ['AGENTS.md', 'docs/skills/word-arena-dev-workflow/SKILL.md']
  },
  {
    scope: 'dev-diary',
    label: '開發日記同步（docs/game-dev-diary.md 或 docs/ai-agent-skill-dev-diary.md）',
    triggerPatterns: [
      /^js\/.+\.js$/,
      /^index\.html$/,
      /^artbook(-shonen)?\.html$/,
      /^assets\/(?:cyber|shonen|artbook|artbook-shonen)\/.+\.webp$/,
      /^scripts\/presubmit-gate\.mjs$/,
      /^\.github\/workflows\/ci\.yml$/,
      /^\.githooks\//,
      /^tests\/unit\/.+\.m?js$/,
      /^docs\/skills\/[^/]+\/SKILL\.md$/
    ],
    mode: 'any',
    noFeatureSkip: true,
    requiredDocs: ['docs/game-dev-diary.md', 'docs/ai-agent-skill-dev-diary.md']
  }
];

/* ==================== 4. REPO-WIDE DOC INTEGRITY GATE ==================== */

function collectMarkdownFilesForLinkCheck(repoRoot) {
  const targets = [];
  for (const rel of ['README.md', 'AGENTS.md', 'docs/skills/README.md']) {
    if (fs.existsSync(path.join(repoRoot, rel))) targets.push(rel);
  }
  const docsDir = path.join(repoRoot, 'docs');
  if (fs.existsSync(docsDir)) {
    for (const entry of fs.readdirSync(docsDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.md')) {
        targets.push(`docs/${entry.name}`);
      }
    }
  }
  return targets;
}

function stripFencedCodeBlocks(md) {
  return md.replace(/```[\s\S]*?```/g, '');
}

export function checkRepoDocIntegrity(repoRoot) {
  const issues = [];
  if (!repoRoot || !fs.existsSync(repoRoot)) return issues;

  const readIfExists = (rel) => {
    const abs = path.join(repoRoot, rel);
    return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  };

  // 4.1 Every docs/skills/<name>/SKILL.md must be linked in docs/skills/README.md
  const skillsDir = path.join(repoRoot, 'docs/skills');
  const skillsIndex = readIfExists('docs/skills/README.md');
  if (fs.existsSync(skillsDir) && skillsIndex !== null) {
    for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const skillFile = path.join(skillsDir, entry.name, 'SKILL.md');
      if (!fs.existsSync(skillFile)) continue;
      const expectedRef = `./${entry.name}/SKILL.md`;
      if (!skillsIndex.includes(expectedRef) && !skillsIndex.includes(`${entry.name}/SKILL.md`)) {
        issues.push({
          ruleId: 'skills-index-missing',
          file: 'docs/skills/README.md',
          message: `docs/skills/${entry.name}/SKILL.md 尚未列入 docs/skills/README.md 索引表`
        });
      }
    }
  }

  // 4.2 Every root artbook*.html must be linked in README.md and docs/word_arena_teaching_proposal.md
  const artbooks = fs
    .readdirSync(repoRoot, { withFileTypes: true })
    .filter((e) => e.isFile() && /^artbook.*\.html$/.test(e.name))
    .map((e) => e.name)
    .sort();
  for (const docRel of ['README.md', 'docs/word_arena_teaching_proposal.md']) {
    const content = readIfExists(docRel);
    if (content === null) continue;
    for (const ab of artbooks) {
      if (!content.includes(ab)) {
        issues.push({
          ruleId: 'artbook-unlinked',
          file: docRel,
          message: `根目錄設定集 ${ab} 未於 ${docRel} 提供連結`
        });
      }
    }
  }

  // 4.3 Zero broken relative local markdown links across key docs
  for (const docRel of collectMarkdownFilesForLinkCheck(repoRoot)) {
    const content = readIfExists(docRel);
    if (content === null) continue;
    const cleaned = stripFencedCodeBlocks(content);
    const linkRe = /\]\(([^)\s]+)\)/g;
    for (const m of cleaned.matchAll(linkRe)) {
      const rawTarget = m[1];
      if (/^(?:https?:|mailto:|file:|#)/i.test(rawTarget)) continue;
      const targetPath = rawTarget.split('#')[0];
      if (!targetPath) continue;
      const resolved = path.resolve(path.dirname(path.join(repoRoot, docRel)), targetPath);
      if (!fs.existsSync(resolved)) {
        issues.push({
          ruleId: 'broken-md-link',
          file: docRel,
          message: `失效的相對連結：${rawTarget}`
        });
      }
    }
  }

  // 4.4 Living diaries must not contain stale closed timeframe headers
  const diaryChecks = [
    { rel: 'docs/game-dev-diary.md', regex: /紀錄區間\s*[：:]/, label: '封閉的「紀錄區間」標頭' },
    { rel: 'docs/ai-agent-skill-dev-diary.md', regex: /\*\*Timeframe\*\*\s*:/i, label: 'closed "Timeframe:" header' }
  ];
  for (const dc of diaryChecks) {
    const content = readIfExists(dc.rel);
    if (content !== null && dc.regex.test(content)) {
      issues.push({
        ruleId: 'stale-diary-header',
        file: dc.rel,
        message: `活文件不應保留 ${dc.label}（隨後續更新即過期）`
      });
    }
  }

  // 4.5 Live built-in wordbank count sync between js/wordbanks.js and README.md / teaching proposal
  const wbSrc = readIfExists('js/wordbanks.js');
  if (wbSrc !== null) {
    const wbIds = [...new Set([...wbSrc.matchAll(/\bid:\s*['"](wb-[^'"]+)['"]/g)].map((m) => m[1]))];
    if (wbIds.length > 0) {
      const expected = `${wbIds.length} 組`;
      for (const docRel of ['README.md', 'docs/word_arena_teaching_proposal.md']) {
        const content = readIfExists(docRel);
        if (content === null) continue;
        if (/九大(?:內建)?題庫/.test(content) && wbIds.length !== 9) {
          issues.push({
            ruleId: 'wordbank-count-drift',
            file: docRel,
            message: `${docRel} 仍寫舊的「九大題庫」，實際 js/wordbanks.js 內建 ${wbIds.length} 組題庫`
          });
        } else if (!content.includes(expected)) {
          issues.push({
            ruleId: 'wordbank-count-drift',
            file: docRel,
            message: `${docRel} 未同步更新為現行內建題庫數（${expected}，來自 js/wordbanks.js）`
          });
        }
      }
    }
  }

  // 4.6 Shonen Cut-In dimension parity between SKILL.md and tests/unit/sprites-facing.test.mjs
  const shonenSkill = readIfExists('docs/skills/word-arena-shonen-style/SKILL.md');
  const spriteTest = readIfExists('tests/unit/sprites-facing.test.mjs');
  if (shonenSkill !== null && spriteTest !== null) {
    const testDimMatch = spriteTest.match(/shonen.*cutin[\s\S]{0,120}?width:\s*(\d+)[\s\S]{0,40}?height:\s*(\d+)|cutin[^}]*?768[^}]*?432/i);
    const expectedCutin = testDimMatch && testDimMatch[1] && testDimMatch[2]
      ? `${testDimMatch[1]}×${testDimMatch[2]}`
      : (spriteTest.includes('768') && spriteTest.includes('432') ? '768×432' : null);
    if (expectedCutin) {
      const skillCutinMatch = shonenSkill.match(/Cut-In\s*\(`?(\d+[×x]\d+)`?\s*WebP`?\)/i);
      if (skillCutinMatch && skillCutinMatch[1].replace('x', '×') !== expectedCutin) {
        issues.push({
          ruleId: 'shonen-cutin-dim-drift',
          file: 'docs/skills/word-arena-shonen-style/SKILL.md',
          message: `SKILL.md 標註 Cut-In 為 ${skillCutinMatch[1]}，與 tests/unit/sprites-facing.test.mjs 驗證的 ${expectedCutin} 不符`
        });
      }
    }
  }

  return issues;
}

/* ==================== 5. REGRESSION UNIT-TEST GATE ==================== */

const RUNTIME_CODE_PATTERNS = [
  /^js\/.+\.js$/,
  /^css\/.+\.css$/,
  /^index\.html$/,
  /^scripts\/.+\.m?js$/
];

const UNIT_TEST_FILE_RE = /^tests\/unit\/.+\.test\.mjs$/;
const BUGFIX_SUBJECT_RE = /^(?:fix|bugfix|hotfix)(?:\([^)]*\))?!?:/i;
const BUGFIX_BODY_RE = /\b(?:bugfix|regression|hotfix)\b|(?:修復|修補|修正|防呆|防回歸|防復發|漏測)/i;
const LAZY_TESTS_CHECKED_RE = /^(?:none|n\/a|na|skip|skipped|later|todo|tbd|minor|trivial|ok|pass|checked|無|略|跳過|暫時|之後補|晚點補|免測)$/i;

export const UNIT_TEST_COCHANGE_RULES = [
  {
    scope: 'state',
    label: '狀態持久化與設定驗證測試（state）',
    triggerPatterns: [/^js\/state\.js$/],
    testFilePatterns: [
      /^tests\/unit\/state\.test\.mjs$/,
      /^tests\/unit\/solo-challenge\.test\.mjs$/,
      /^tests\/unit\/endless(?:-regressions)?\.test\.mjs$/
    ],
    suggestion: 'tests/unit/state.test.mjs（或 solo-challenge / endless 狀態測試）'
  },
  {
    scope: 'distractors',
    label: '題目與智慧干擾項／拼字填空演算法測試（distractors）',
    triggerPatterns: [/^js\/distractors\.js$/],
    importPatterns: [/js\/distractors\.js/],
    fallbackTestPatterns: [/^tests\/unit\/(?:distractors|cloze)\.test\.mjs$/],
    suggestion: 'tests/unit/distractors.test.mjs 或 tests/unit/cloze.test.mjs'
  },
  {
    scope: 'wordbanks',
    label: '題庫資料與共用文案格式化測試（wordbanks）',
    triggerPatterns: [/^js\/wordbank(?:s|-[^.]+)\.js$/],
    testFilePatterns: [/^tests\/unit\/wordbanks\.test\.mjs$/],
    suggestion: 'tests/unit/wordbanks.test.mjs'
  },
  {
    scope: 'battle',
    label: '對戰核心、出題、計時與關卡邏輯測試（battle）',
    triggerPatterns: [/^js\/battle(?:-[^.]+)?\.js$/, /^js\/stages\.js$/],
    importPatterns: [/js\/battle(?:-[^.]+)?\.js/, /js\/stages\.js/],
    fallbackTestPatterns: [/^tests\/unit\/(?:turn-mode|solo-challenge|endless(?:-regressions)?|dual-ipad-input|cloze)\.test\.mjs$/],
    suggestion: 'tests/unit/*.test.mjs（須實際匯入 js/battle*.js 或 js/stages.js 驗證行為）'
  },
  {
    scope: 'css',
    label: 'CSS 版面、對比、觸控與效能不變量測試（css）',
    triggerPatterns: [/^css\/(?!styles\.css$).+\.css$/],
    testFilePatterns: [/^tests\/unit\/css-invariants\.test\.mjs$/],
    suggestion: 'tests/unit/css-invariants.test.mjs'
  },
  {
    scope: 'ui-app',
    label: '畫面控制、英雄、音效與特效模組測試（ui-app）',
    triggerPatterns: [
      /^js\/(?:app|ui(?:-[^.]+)?|heroes|audio|vfx)\.js$/,
      /^js\/(?!state\.js$|distractors\.js$|wordbank(?:s|-[^.]+)\.js$|battle(?:-[^.]+)?\.js$|stages\.js$).+\.js$/
    ],
    matchChangedModuleImport: true,
    fallbackTestPatterns: [UNIT_TEST_FILE_RE],
    suggestion: 'tests/unit/*.test.mjs（須匯入或檢查至少一個本次修改的 js/*.js 模組）'
  },
  {
    scope: 'presubmit',
    label: 'Presubmit 防呆閘門自測（presubmit）',
    triggerPatterns: [/^scripts\/presubmit-gate\.mjs$/],
    testFilePatterns: [/^tests\/unit\/presubmit-gate\.test\.mjs$/],
    suggestion: 'tests/unit/presubmit-gate.test.mjs'
  }
];

export function isBugfixCommit(commitMessage = '') {
  const trimmed = String(commitMessage || '').trim();
  if (!trimmed) return false;
  const subject = trimmed.split(/\r?\n/)[0] || '';
  return BUGFIX_SUBJECT_RE.test(subject) || BUGFIX_BODY_RE.test(trimmed);
}

export function extractAddedCodeLinesByFile(diffText) {
  const map = new Map();
  if (!diffText || typeof diffText !== 'string') return map;
  let currentFile = null;
  for (const line of diffText.split(/\r?\n/)) {
    const header = line.match(/^diff --git a\/.+ b\/(.+)$/);
    if (header) {
      currentFile = header[1].trim().replace(/\\/g, '/');
      if (!map.has(currentFile)) map.set(currentFile, []);
      continue;
    }
    if (!currentFile) continue;
    if (line.startsWith('+++ ') || line.startsWith('--- ') || line.startsWith('@@')) continue;
    if (!line.startsWith('+')) continue;
    const body = line.slice(1).trim();
    if (!body || body.startsWith('//') || body.startsWith('/*') || body.startsWith('*')) continue;
    map.get(currentFile).push(body);
  }
  return map;
}

function isSubstantiveCodeLine(line) {
  const body = String(line || '').trim();
  return Boolean(body && !body.startsWith('//') && !body.startsWith('/*') && !body.startsWith('*'));
}

function isValidUnitTestFile(file, { readFileFn, unitTestAddedLines }) {
  if (typeof readFileFn === 'function') {
    const content = readFileFn(file);
    if (typeof content !== 'string') return false;
    if (!/\btest\s*\(/.test(content) || !/\bassert\b/.test(content)) return false;
  }
  if (unitTestAddedLines instanceof Map) {
    const added = unitTestAddedLines.get(file);
    if (!added || added.length === 0) return false;
  }
  return true;
}

function doesUnitTestCoverRule(rule, matchedSourceFiles, testFile, readFileFn) {
  if (rule.testFilePatterns && rule.testFilePatterns.some((re) => re.test(testFile))) {
    return true;
  }
  if (typeof readFileFn === 'function') {
    const content = readFileFn(testFile);
    if (typeof content !== 'string') return false;
    if (rule.importPatterns && rule.importPatterns.some((re) => re.test(content))) {
      return true;
    }
    if (rule.matchChangedModuleImport) {
      return matchedSourceFiles.some((src) => {
        if (new RegExp(escapeRegExp(src)).test(content)) return true;
        if (/^js\/ui-[^.]+\.js$/.test(src) && /js\/ui\.js/.test(content)) return true;
        return false;
      });
    }
    return false;
  }
  if (rule.fallbackTestPatterns && rule.fallbackTestPatterns.some((re) => re.test(testFile))) {
    return true;
  }
  return false;
}

/* ========================= CORE EVALUATION ========================= */

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const FEATURE_SUBJECT_RE = /^feat(?:\([^)]*\))?!?:/i;
const LAZY_DOCS_CHECKED_RE = /^(?:none|n\/a|na|skip|skipped|later|todo|tbd|minor|trivial|ok|pass|checked|無|略|跳過|暫時|之後補|晚點補|免更新|不影響)$/i;

export function isFeatureCommit(commitMessage = '') {
  const trimmed = String(commitMessage || '').trim();
  if (!trimmed) return false;
  const subject = trimmed.split(/\r?\n/)[0] || '';
  return FEATURE_SUBJECT_RE.test(subject);
}

export function hasRoleSignOff(commitMessage, role) {
  const r = escapeRegExp(role);
  const passRe = new RegExp(`^Sign-off:\\s*${r}\\s*\\(\\s*PASS(?:\\b[^)]*)?\\)\\s*$`, 'im');
  const skipRe = new RegExp(`^Skip-Sign-off:\\s*${r}\\s*\\(\\s*[^)\\s][^)]*\\)\\s*$`, 'im');
  return passRe.test(commitMessage) || skipRe.test(commitMessage);
}

export function hasDocsChecked(commitMessage, scope) {
  const s = escapeRegExp(scope);
  const re = new RegExp(`^Docs-Checked:\\s*${s}\\s*\\(\\s*([^)]+)\\s*\\)\\s*$`, 'im');
  const m = commitMessage.match(re);
  if (!m) return false;
  const reason = m[1].trim();
  if (reason.replace(/\s+/g, '').length < 6) return false;
  if (LAZY_DOCS_CHECKED_RE.test(reason)) return false;
  return true;
}

export function hasTestsChecked(commitMessage, scope) {
  const s = escapeRegExp(scope);
  const re = new RegExp(`^Tests-Checked:\\s*${s}\\s*\\(\\s*([^)]+)\\s*\\)\\s*$`, 'im');
  const m = commitMessage.match(re);
  if (!m) return false;
  const reason = m[1].trim();
  if (reason.replace(/\s+/g, '').length < 6) return false;
  if (LAZY_TESTS_CHECKED_RE.test(reason)) return false;
  return true;
}

export function evaluateDocSyncStreak(commits, { scopes = null, maxConsecutiveSkips = 1 } = {}) {
  const violations = [];
  if (!Array.isArray(commits) || commits.length === 0) return violations;
  const scopeFilter = scopes ? new Set(scopes) : null;

  for (const rule of DOC_COCHANGE_RULES) {
    if (scopeFilter && !scopeFilter.has(rule.scope)) continue;
    const skippedCommits = [];
    for (const c of commits) {
      const files = (c.files || []).map((f) => f.replace(/\\/g, '/'));
      const fset = new Set(files);
      const docsPresent =
        rule.mode === 'any'
          ? rule.requiredDocs.some((d) => fset.has(d))
          : rule.requiredDocs.every((d) => fset.has(d));
      if (docsPresent) break; // real doc update resets streak for this scope

      const matched = files.filter((f) => rule.triggerPatterns.some((re) => re.test(f)));
      if (matched.length > 0) {
        const subject = String(c.commitMessage || '').trim().split(/\r?\n/)[0] || '(working/staged)';
        skippedCommits.push({ rev: c.rev || 'staged', subject, matchedFiles: matched });
      }
    }
    if (skippedCommits.length > maxConsecutiveSkips) {
      violations.push({
        scope: rule.scope,
        label: rule.label,
        requiredDocs: rule.requiredDocs,
        skippedCommits,
        maxConsecutiveSkips
      });
    }
  }
  return violations;
}

export function evaluatePresubmit({
  files,
  commitMessage = '',
  readFileFn = null,
  repoRoot = null,
  unitTestAddedLines = null,
  recentCommits = null,
  maxConsecutiveDocSkips = 1
}) {
  const normalizedFiles = [...new Set(files.map((f) => f.replace(/\\/g, '/')))];
  const fileSet = new Set(normalizedFiles);

  // Gate 1: Static copy lint, Gate 1B: Static performance lint, Gate 1C: Static UI icon lint
  const copyViolations = [];
  const perfViolations = [];
  const uiIconViolations = [];
  if (typeof readFileFn === 'function') {
    for (const file of normalizedFiles) {
      const checkCopy = isCopyLintTarget(file);
      const checkPerf = isPerfLintTarget(file);
      const checkUiIcon = isUiIconLintTarget(file);
      if (!checkCopy && !checkPerf && !checkUiIcon) continue;
      const content = readFileFn(file);
      if (content !== null && content !== undefined) {
        if (checkCopy) copyViolations.push(...lintCopyContent(file, content));
        if (checkPerf) perfViolations.push(...lintPerfContent(file, content));
        if (checkUiIcon) uiIconViolations.push(...lintUiIconContent(file, content));
      }
    }
  }

  // Gate 2: Required specialist sign-offs
  const triggeredRoles = [];
  const missingSignOffs = [];
  for (const rule of SPECIALIST_RULES) {
    const matchedFiles = normalizedFiles.filter((f) => rule.patterns.some((re) => re.test(f)));
    if (matchedFiles.length === 0) continue;
    triggeredRoles.push({ role: rule.role, label: rule.label, matchedFiles });
    if (!hasRoleSignOff(commitMessage, rule.role)) {
      missingSignOffs.push({ role: rule.role, label: rule.label, matchedFiles });
    }
  }

  // Gate 3: Co-change documentation gate
  const isFeature = isFeatureCommit(commitMessage);
  const triggeredDocs = [];
  const missingDocs = [];
  for (const rule of DOC_COCHANGE_RULES) {
    const matchedFiles = normalizedFiles.filter((f) => rule.triggerPatterns.some((re) => re.test(f)));
    if (matchedFiles.length === 0) continue;
    const docsPresent =
      rule.mode === 'any'
        ? rule.requiredDocs.some((d) => fileSet.has(d))
        : rule.requiredDocs.every((d) => fileSet.has(d));
    const missingRequiredFiles =
      rule.mode === 'any'
        ? (docsPresent ? [] : rule.requiredDocs)
        : rule.requiredDocs.filter((d) => !fileSet.has(d));
    const featureSkipBlocked = Boolean(rule.noFeatureSkip && isFeature);

    triggeredDocs.push({
      scope: rule.scope,
      label: rule.label,
      matchedFiles,
      docsPresent,
      missingRequiredFiles,
      featureSkipBlocked
    });

    const skipAllowed = !featureSkipBlocked && hasDocsChecked(commitMessage, rule.scope);
    if (!docsPresent && !skipAllowed) {
      missingDocs.push({
        scope: rule.scope,
        label: rule.label,
        matchedFiles,
        missingRequiredFiles,
        featureSkipBlocked
      });
    }
  }

  // Gate 3B: Cumulative consecutive Docs-Checked streak guard (prevents multi-commit doc amnesia)
  const docStreakViolations = Array.isArray(recentCommits) && triggeredDocs.length > 0
    ? evaluateDocSyncStreak(
      [{ rev: 'current', files: normalizedFiles, commitMessage }, ...recentCommits],
      { scopes: triggeredDocs.map((d) => d.scope), maxConsecutiveSkips: maxConsecutiveDocSkips }
    )
    : [];

  // Gate 4: Repo-wide doc integrity check (when repoRoot is provided)
  const docIntegrityIssues = repoRoot ? checkRepoDocIntegrity(repoRoot) : [];

  // Gate 5: Regression unit-test gate (domain co-change + bugfix guard + anti-empty-touch)
  const changedUnitTests = normalizedFiles.filter((f) => UNIT_TEST_FILE_RE.test(f));
  const emptyTouchTests = [];
  const validUnitTests = [];
  for (const tf of changedUnitTests) {
    if (isValidUnitTestFile(tf, { readFileFn, unitTestAddedLines })) {
      validUnitTests.push(tf);
    } else {
      emptyTouchTests.push(tf);
    }
  }

  const isBugfix = isBugfixCommit(commitMessage);
  const triggeredTests = [];
  const missingTests = [];
  for (const rule of UNIT_TEST_COCHANGE_RULES) {
    const matchedFiles = normalizedFiles.filter((f) => rule.triggerPatterns.some((re) => re.test(f)));
    if (matchedFiles.length === 0) continue;
    const coveringTests = validUnitTests.filter((tf) => doesUnitTestCoverRule(rule, matchedFiles, tf, readFileFn));
    const testsPresent = coveringTests.length > 0;
    const entry = {
      scope: rule.scope,
      label: rule.label,
      matchedFiles,
      coveringTests,
      testsPresent,
      suggestion: rule.suggestion
    };
    triggeredTests.push(entry);
    if (!testsPresent && !hasTestsChecked(commitMessage, rule.scope)) {
      missingTests.push(entry);
    }
  }

  // Catch-all bugfix guard for runtime files outside the 7 domain rules (e.g., index.html, bundle-singlefile.mjs)
  const runtimeCodeFiles = normalizedFiles.filter((f) => RUNTIME_CODE_PATTERNS.some((re) => re.test(f)));
  if (isBugfix && runtimeCodeFiles.length > 0 && triggeredTests.length === 0) {
    const testsPresent = validUnitTests.length > 0;
    const entry = {
      scope: 'bugfix',
      label: 'Bug 修復回歸單元測試（bugfix）',
      matchedFiles: runtimeCodeFiles,
      coveringTests: validUnitTests,
      testsPresent,
      suggestion: 'tests/unit/*.test.mjs（為本次修復的 Bug 補上永久回歸測試）'
    };
    triggeredTests.push(entry);
    if (!testsPresent && !hasTestsChecked(commitMessage, 'bugfix')) {
      missingTests.push(entry);
    }
  }

  const ok =
    copyViolations.length === 0 &&
    perfViolations.length === 0 &&
    uiIconViolations.length === 0 &&
    missingSignOffs.length === 0 &&
    missingDocs.length === 0 &&
    docStreakViolations.length === 0 &&
    docIntegrityIssues.length === 0 &&
    missingTests.length === 0;

  return {
    ok,
    files: normalizedFiles,
    copyViolations,
    perfViolations,
    uiIconViolations,
    triggeredRoles,
    missingSignOffs,
    triggeredDocs,
    missingDocs,
    docStreakViolations,
    docIntegrityIssues,
    isFeature,
    isBugfix,
    emptyTouchTests,
    triggeredTests,
    missingTests
  };
}

/* ========================= GIT HELPERS & CLI ========================= */

function git(args, { trim = true } = {}) {
  const out = execFileSync('git', args, { encoding: 'utf8' });
  return trim ? out.trim() : out.replace(/\r?\n$/, '');
}

function getStagedFiles() {
  const out = git(['diff', '--cached', '--name-only', '--diff-filter=ACMR']);
  return out ? out.split(/\r?\n/).filter(Boolean) : [];
}

export function parsePorcelainPaths(out) {
  if (!out) return [];
  const files = [];
  for (const line of out.split(/\r?\n/)) {
    if (!line || line.length < 4) continue;
    const status = line.slice(0, 2);
    if (status === '??') {
      files.push(line.slice(3).trim());
      continue;
    }
    if (status.includes('D')) continue;
    let p = line.slice(3).trim();
    if (p.includes(' -> ')) p = p.split(' -> ').pop().trim();
    if (p) files.push(p);
  }
  return files;
}

function getWorkingFiles() {
  return parsePorcelainPaths(git(['status', '--porcelain'], { trim: false }));
}

export function isShallowTruncatedCommit(parents, isShallow) {
  return Boolean(isShallow && Array.isArray(parents) && parents.length < 2);
}

function getCommitInfo(rev = 'HEAD') {
  const parents = git(['rev-list', '--parents', '-n', '1', rev]).split(/\s+/).filter(Boolean);
  const isMerge = parents.length > 2;
  let isShallow = false;
  try {
    isShallow = git(['rev-parse', '--is-shallow-repository']) === 'true';
  } catch {
    isShallow = false;
  }
  if (isShallowTruncatedCommit(parents, isShallow)) {
    throw new Error(
      `[presubmit-gate] 偵測到淺層 clone（fetch-depth: 1）缺少 ${rev}~1，無法正確計算單一 commit 的檔案變更。請在 CI actions/checkout 設定 fetch-depth: 10（或 0）。`
    );
  }
  const diffArgs = ['diff-tree', '--no-commit-id', '--name-only', '-r', '--diff-filter=ACMR'];
  if (parents.length < 2) diffArgs.push('--root');
  diffArgs.push(rev);
  const filesOut = git(diffArgs);
  const files = filesOut ? filesOut.split(/\r?\n/).filter(Boolean) : [];
  const commitMessage = git(['log', '-1', '--pretty=%B', rev]);
  return { isMerge, files, commitMessage, isRoot: parents.length < 2 };
}

function getRecentCommits(startRev = 'HEAD', limit = 10) {
  let isShallow = false;
  try {
    isShallow = git(['rev-parse', '--is-shallow-repository']) === 'true';
  } catch {
    isShallow = false;
  }
  let shas = [];
  try {
    const out = git(['rev-list', `--max-count=${limit}`, startRev]);
    shas = out ? out.split(/\r?\n/).filter(Boolean) : [];
  } catch {
    return [];
  }
  const commits = [];
  for (const sha of shas) {
    const parents = git(['rev-list', '--parents', '-n', '1', sha]).split(/\s+/).filter(Boolean);
    if (isShallowTruncatedCommit(parents, isShallow)) break;
    if (parents.length > 2) continue; // skip merge commits
    const diffArgs = ['diff-tree', '--no-commit-id', '--name-only', '-r', '--diff-filter=ACMR'];
    if (parents.length < 2) diffArgs.push('--root');
    diffArgs.push(sha);
    const filesOut = git(diffArgs);
    const files = filesOut ? filesOut.split(/\r?\n/).filter(Boolean) : [];
    const commitMessage = git(['log', '-1', '--pretty=%B', sha]);
    commits.push({ rev: sha.slice(0, 7), files, commitMessage });
  }
  return commits;
}

function getUnpushedCommits(baseRef = 'origin/main', limit = 12) {
  try {
    git(['rev-parse', '--verify', baseRef]);
  } catch {
    return [];
  }
  let shas = [];
  try {
    const out = git(['rev-list', `--max-count=${limit}`, `${baseRef}..HEAD`]);
    shas = out ? out.split(/\r?\n/).filter(Boolean) : [];
  } catch {
    return [];
  }
  const commits = [];
  for (const sha of shas) {
    const parents = git(['rev-list', '--parents', '-n', '1', sha]).split(/\s+/).filter(Boolean);
    if (parents.length > 2) continue;
    const diffArgs = ['diff-tree', '--no-commit-id', '--name-only', '-r', '--diff-filter=ACMR'];
    if (parents.length < 2) diffArgs.push('--root');
    diffArgs.push(sha);
    const filesOut = git(diffArgs);
    const files = filesOut ? filesOut.split(/\r?\n/).filter(Boolean) : [];
    const commitMessage = git(['log', '-1', '--pretty=%B', sha]);
    commits.push({ rev: sha.slice(0, 7), files, commitMessage });
  }
  return commits;
}

function getUnitTestAddedLines(mode, files, rev = 'HEAD', { isRoot = false } = {}) {
  let diffText = '';
  try {
    if (mode === 'staged') {
      diffText = git(['diff', '--cached', '-U0', '--', 'tests/unit/'], { trim: false });
    } else if (mode === 'commit') {
      const diffArgs = ['diff-tree', '--no-commit-id', '-p', '-U0'];
      if (isRoot) diffArgs.push('--root');
      diffArgs.push(rev, '--', 'tests/unit/');
      diffText = git(diffArgs, { trim: false });
    } else {
      diffText = git(['diff', 'HEAD', '-U0', '--', 'tests/unit/'], { trim: false });
    }
  } catch {
    diffText = '';
  }
  const map = extractAddedCodeLinesByFile(diffText);
  if (mode === 'working') {
    for (const f of files) {
      if (!UNIT_TEST_FILE_RE.test(f) || map.has(f)) continue;
      const content = readDiskFile(f);
      if (typeof content === 'string') {
        map.set(f, content.split(/\r?\n/).filter(isSubstantiveCodeLine));
      }
    }
  }
  return map;
}

function readDiskFile(filePath) {
  const abs = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(abs)) return null;
  return fs.readFileSync(abs, 'utf8');
}

function makeCommitFileReader(rev) {
  return (filePath) => {
    try {
      return execFileSync('git', ['show', `${rev}:${filePath}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return null;
    }
  };
}

function printDocStreakViolations(violations) {
  if (!violations || violations.length === 0) return;
  console.error('\n❌ [Gate 3B: 累計未同步文件攔截] 連續多次改動命中下列文件領域卻未更新（禁止連續以 Docs-Checked 跳過）：');
  for (const v of violations) {
    console.error(`  - ${v.label}（連續 ${v.skippedCommits.length} 筆未更新，上限 ${v.maxConsecutiveSkips} 筆）`);
    for (const c of v.skippedCommits) {
      console.error(`    • ${c.rev}: ${c.subject}`);
    }
    console.error(`    請直接一併更新：${v.requiredDocs.join(' / ')}（勿反問使用者！）`);
  }
}

function printReport(result, { checkOnly = false, testsOnly = false, docsOnly = false, unpushedStreakViolations = [] } = {}) {
  if (docsOnly) {
    console.log('\n📚 [Gate 3 / 3B / 4: 連動文件同步守門檢查]');
    if (result.triggeredDocs.length === 0) {
      console.log('  ✅ 工作區改動未命中須同步的連動文件');
    } else {
      for (const d of result.triggeredDocs) {
        if (d.docsPresent) {
          console.log(`  ✅ ${d.label}：已同步更新`);
        } else {
          console.error(`  ❌ ${d.label}：尚未同步更新（缺少：${d.missingRequiredFiles.join(', ')}）`);
          console.error(`     命中檔案：${d.matchedFiles.slice(0, 5).join(', ')}${d.matchedFiles.length > 5 ? ` 等 ${d.matchedFiles.length} 個檔案` : ''}`);
        }
      }
    }
    const allStreak = [...(result.docStreakViolations || []), ...unpushedStreakViolations];
    if (allStreak.length === 0) {
      console.log('  ✅ 累計未同步文件檢查（Gate 3B）：無連續跳過紀錄');
    } else {
      printDocStreakViolations(allStreak);
    }
    if (result.docIntegrityIssues.length === 0) {
      console.log('  ✅ 全專案文件一致性（Gate 4）：通過');
    } else {
      console.error('\n❌ [Gate 4: 全專案文件一致性檢查失敗]：');
      for (const issue of result.docIntegrityIssues) {
        console.error(`  - ${issue.file} [${issue.ruleId}] ${issue.message}`);
      }
    }
    return;
  }

  if (testsOnly) {
    console.log('\n🧪 [Gate 5: 回歸單元測試檢查]');
    if (result.triggeredTests.length === 0) {
      console.log('  ✅ 本次改動未命中須補齊單元測試的程式碼領域');
      return;
    }
    for (const t of result.triggeredTests) {
      if (t.testsPresent) {
        console.log(`  ✅ ${t.label}：已涵蓋（${t.coveringTests.join(', ')}）`);
      } else {
        console.error(`  ❌ ${t.label}：尚未補齊回歸單元測試`);
        console.error(`     命中檔案：${t.matchedFiles.slice(0, 5).join(', ')}${t.matchedFiles.length > 5 ? ` 等 ${t.matchedFiles.length} 個檔案` : ''}`);
        console.error(`     請補寫於：${t.suggestion}`);
      }
    }
    if (result.emptyTouchTests.length > 0) {
      console.error(`  ⚠️  以下測試檔僅異動空白／註解或缺少 test()/assert，不計入覆蓋：${result.emptyTouchTests.join(', ')}`);
    }
    return;
  }

  if (result.copyViolations.length > 0) {
    console.error('\n❌ [Gate 1: 靜態文本快篩失敗] 偵測到禁用詞或內部黑話：');
    for (const v of result.copyViolations) {
      console.error(`  - ${v.file}:${v.line} [${v.ruleId}] ${v.message}`);
      console.error(`    > ${v.snippet}`);
    }
  }

  if ((result.perfViolations || []).length > 0) {
    console.error('\n❌ [Gate 1B: 靜態效能紅線攔截] 偵測到已知造成卡頓的反模式：');
    for (const v of result.perfViolations) {
      console.error(`  - ${v.file}:${v.line} [${v.ruleId}] ${v.message}`);
      console.error(`    > ${v.snippet}`);
    }
  }

  if ((result.uiIconViolations || []).length > 0) {
    console.error('\n❌ [Gate 1C: UI 圖示與立繪選擇器靜態快篩攔截] 偵測到向量圖示／選擇器反模式：');
    for (const v of result.uiIconViolations) {
      console.error(`  - ${v.file}:${v.line} [${v.ruleId}] ${v.message}`);
      console.error(`    > ${v.snippet}`);
    }
  }

  if (result.docIntegrityIssues.length > 0) {
    console.error('\n❌ [Gate 4: 全專案文件一致性檢查失敗] 偵測到未同步文件或失效連結（請直接同步更新，勿反問使用者）：');
    for (const issue of result.docIntegrityIssues) {
      console.error(`  - ${issue.file} [${issue.ruleId}] ${issue.message}`);
    }
  }

  if (checkOnly) {
    console.log('\n📋 [Presubmit 預檢清單]');
    if (result.copyViolations.length === 0) {
      console.log('  ✅ Gate 1 靜態文本快篩：通過');
    }
    if ((result.perfViolations || []).length === 0) {
      console.log('  ✅ Gate 1B 靜態效能紅線：通過');
    }
    if ((result.uiIconViolations || []).length === 0) {
      console.log('  ✅ Gate 1C UI 圖示與選擇器快篩：通過');
    }
    if (result.triggeredRoles.length === 0) {
      console.log('  ✅ Gate 2 專員背書：本次改動未命中專員範圍');
    } else {
      console.log('  📌 Gate 2 本次 commit 需附上以下專員背書（須實際跑過對應 subagent 拿到 PASS）：');
      for (const r of result.triggeredRoles) {
        console.log(`     Sign-off: ${r.role} (PASS)   # 命中: ${r.matchedFiles.slice(0, 3).join(', ')}${r.matchedFiles.length > 3 ? ' ...' : ''}`);
      }
    }
    if (result.triggeredDocs.length === 0) {
      console.log('  ✅ Gate 3 連動文件：本次改動未觸發連動文件檢查');
    } else {
      for (const d of result.triggeredDocs) {
        if (d.docsPresent) {
          console.log(`  ✅ Gate 3 連動文件（${d.scope}）：已同步更新`);
        } else {
          console.log(`  ⚠️  Gate 3 連動文件（${d.scope}）尚未同步更新：${d.missingRequiredFiles.join(', ')}`);
          console.log(`      原則：凡影響相關文件就直接一併更新，不要反問使用者；僅純內部修正不影響文件時才填寫 Docs-Checked: ${d.scope} (<至少6字具體理由>)`);
        }
      }
    }
    if ((result.docStreakViolations || []).length > 0) {
      printDocStreakViolations(result.docStreakViolations);
    }
    if (result.docIntegrityIssues.length === 0) {
      console.log('  ✅ Gate 4 全專案文件一致性：通過');
    }
    if (result.triggeredTests.length === 0) {
      console.log('  ✅ Gate 5 回歸單元測試：本次改動未觸發程式碼領域測試檢查');
    } else {
      for (const t of result.triggeredTests) {
        if (t.testsPresent) {
          console.log(`  ✅ Gate 5 回歸單元測試（${t.scope}）：已涵蓋（${t.coveringTests.join(', ')}）`);
        } else {
          console.log(`  ⚠️  Gate 5 回歸單元測試（${t.scope}）尚未補齊：命中 ${t.matchedFiles.slice(0, 3).join(', ')}${t.matchedFiles.length > 3 ? ' ...' : ''}`);
          console.log(`      請補寫單元測試於：${t.suggestion}（抓到的每個 Bug 皆須於同 commit 補齊 Unit Test！）`);
        }
      }
      if (result.emptyTouchTests.length > 0) {
        console.log(`  ⚠️  Gate 5 偵測到空改動測試檔（無實質新增測試程式碼）：${result.emptyTouchTests.join(', ')}`);
      }
    }
    return;
  }

  if (result.missingSignOffs.length > 0) {
    console.error('\n❌ [Gate 2: Skill 專員背書未通過] 本次改動命中下列專員的打擊範圍：');
    for (const m of result.missingSignOffs) {
      console.error(`  - ${m.label}`);
      console.error(`    命中檔案：${m.matchedFiles.slice(0, 5).join(', ')}${m.matchedFiles.length > 5 ? ` 等 ${m.matchedFiles.length} 個檔案` : ''}`);
      console.error(`    請實際呼叫對應 subagent 審核通過後，在 commit message 加入：`);
      console.error(`      Sign-off: ${m.role} (PASS)`);
      console.error(`    （若確實未涉及該專員範圍，請填寫具體理由：Skip-Sign-off: ${m.role} (<理由>)）`);
    }
  }

  if (result.missingDocs.length > 0) {
    console.error('\n❌ [Gate 3: 連動文件未同步更新] 有相關需要更新的文件應直接一併更新，不要反問使用者：');
    for (const d of result.missingDocs) {
      console.error(`  - ${d.label}`);
      console.error(`    命中檔案：${d.matchedFiles.slice(0, 5).join(', ')}${d.matchedFiles.length > 5 ? ` 等 ${d.matchedFiles.length} 個檔案` : ''}`);
      console.error(`    缺少更新：${d.missingRequiredFiles.join(', ')}`);
      if (d.featureSkipBlocked) {
        console.error(`    🚫 feat commit 嚴禁以 Docs-Checked 跳過 ${d.scope}，請務必於同 commit 直接同步文件！`);
      } else {
        console.error(`    請直接同步更新上述文件；僅確認屬純內部修正不影響文件內容時，才在 commit message 加入：`);
        console.error(`      Docs-Checked: ${d.scope} (<至少6字具體理由，禁止連續兩筆 commit 跳過>)`);
      }
    }
  }

  printDocStreakViolations(result.docStreakViolations);

  if (result.missingTests.length > 0) {
    const bugBanner = result.isBugfix
      ? '🐛 偵測到 Bug 修復 commit！抓到的每個 Bug 都必須在同一個 commit 補上永久回歸 Unit Test：'
      : '以下修改的程式碼／CSS 領域尚未補齊對應的 Unit Test（防止修好的 Bug 再次復發）：';
    console.error(`\n❌ [Gate 5: 回歸單元測試未補齊] ${bugBanner}`);
    for (const t of result.missingTests) {
      console.error(`  - ${t.label}`);
      console.error(`    命中檔案：${t.matchedFiles.slice(0, 5).join(', ')}${t.matchedFiles.length > 5 ? ` 等 ${t.matchedFiles.length} 個檔案` : ''}`);
      console.error(`    請補寫測試於：${t.suggestion}`);
      console.error(`    （僅純視覺／註解微調等完全無行為與不變量變更時，才可填寫具體理由：Tests-Checked: ${t.scope} (<至少6字具體理由>)；Bug 修復嚴禁跳過！）`);
    }
    if (result.emptyTouchTests.length > 0) {
      console.error(`  ⚠️  以下測試檔僅異動空白／註解或缺少 test()/assert，不計入有效覆蓋：${result.emptyTouchTests.join(', ')}`);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const repoRoot = process.cwd();
  if (args.includes('--check')) {
    const files = getWorkingFiles();
    const unitTestAddedLines = getUnitTestAddedLines('working', files);
    const recentCommits = getRecentCommits('HEAD', 10);
    const res = evaluatePresubmit({ files, commitMessage: '', readFileFn: readDiskFile, repoRoot, unitTestAddedLines, recentCommits });
    printReport(res, { checkOnly: true });
    process.exit(res.copyViolations.length > 0 || res.perfViolations.length > 0 || res.docIntegrityIssues.length > 0 || res.docStreakViolations.length > 0 ? 1 : 0);
  }

  if (args.includes('--check-docs')) {
    const files = getWorkingFiles();
    const recentCommits = getRecentCommits('HEAD', 10);
    const res = evaluatePresubmit({ files, commitMessage: '', readFileFn: readDiskFile, repoRoot, recentCommits });

    // Also inspect unpushed commit range (origin/main..HEAD) so pre-push blocks cumulative skips across commits
    let unpushedStreakViolations = [];
    const unpushed = getUnpushedCommits('origin/main', 12);
    if (unpushed.length > 0) {
      const triggeredScopes = new Set();
      for (const c of unpushed) {
        for (const rule of DOC_COCHANGE_RULES) {
          if (c.files.some((f) => rule.triggerPatterns.some((re) => re.test(f)))) {
            triggeredScopes.add(rule.scope);
          }
        }
      }
      if (triggeredScopes.size > 0) {
        const seen = new Set(unpushed.map((c) => c.rev));
        const combined = [...unpushed, ...recentCommits.filter((c) => !seen.has(c.rev))];
        const workingViolatedScopes = new Set(res.docStreakViolations.map((v) => v.scope));
        unpushedStreakViolations = evaluateDocSyncStreak(combined, {
          scopes: [...triggeredScopes].filter((s) => !workingViolatedScopes.has(s)),
          maxConsecutiveSkips: 1
        });
      }
    }

    printReport(res, { docsOnly: true, unpushedStreakViolations });
    const hasFail =
      res.missingDocs.length > 0 ||
      res.docStreakViolations.length > 0 ||
      unpushedStreakViolations.length > 0 ||
      res.docIntegrityIssues.length > 0;
    process.exit(hasFail ? 1 : 0);
  }

  if (args.includes('--check-tests')) {
    const files = getWorkingFiles();
    const unitTestAddedLines = getUnitTestAddedLines('working', files);
    const res = evaluatePresubmit({ files, commitMessage: '', readFileFn: readDiskFile, repoRoot: null, unitTestAddedLines });
    printReport(res, { testsOnly: true });
    process.exit(res.missingTests.length > 0 ? 1 : 0);
  }

  const commitMsgIdx = args.indexOf('--commit-msg');
  if (commitMsgIdx !== -1) {
    const msgFile = args[commitMsgIdx + 1];
    if (!msgFile || !fs.existsSync(msgFile)) {
      console.error('Usage: node scripts/presubmit-gate.mjs --commit-msg <commit-msg-file>');
      process.exit(2);
    }
    const commitMessage = fs.readFileSync(msgFile, 'utf8');
    if (/^Merge\s/i.test(commitMessage.trim())) process.exit(0);
    const files = getStagedFiles();
    const unitTestAddedLines = getUnitTestAddedLines('staged', files);
    const recentCommits = getRecentCommits('HEAD', 10);
    const res = evaluatePresubmit({ files, commitMessage, readFileFn: readDiskFile, repoRoot, unitTestAddedLines, recentCommits });
    if (!res.ok) {
      printReport(res);
      process.exit(1);
    }
    console.log('✅ Presubmit Gate 通過（靜態文本快篩 + 專員背書 + 連動文件 + 累計文件守門 + 全專案文件一致性 + 回歸單元測試）');
    process.exit(0);
  }

  if (args.includes('--ci')) {
    const { isMerge, files, commitMessage, isRoot } = getCommitInfo('HEAD');
    if (isMerge) {
      console.log('ℹ️ Merge commit skipped by presubmit gate.');
      process.exit(0);
    }
    const unitTestAddedLines = getUnitTestAddedLines('commit', files, 'HEAD', { isRoot });
    const recentCommits = isRoot ? [] : getRecentCommits('HEAD~1', 10);
    const res = evaluatePresubmit({ files, commitMessage, readFileFn: readDiskFile, repoRoot, unitTestAddedLines, recentCommits });
    if (!res.ok) {
      printReport(res);
      process.exit(1);
    }
    console.log('✅ CI Presubmit Gate 通過（靜態文本快篩 + 專員背書 + 連動文件 + 累計文件守門 + 全專案文件一致性 + 回歸單元測試）');
    process.exit(0);
  }

  const auditIdx = args.indexOf('--audit');
  if (auditIdx !== -1) {
    const rev = args[auditIdx + 1] || 'HEAD';
    const { isMerge, files, commitMessage, isRoot } = getCommitInfo(rev);
    if (isMerge) {
      console.log(`ℹ️ Merge commit ${rev} skipped by presubmit gate.`);
      process.exit(0);
    }
    const unitTestAddedLines = getUnitTestAddedLines('commit', files, rev, { isRoot });
    const recentCommits = isRoot ? [] : getRecentCommits(`${rev}~1`, 10);
    const res = evaluatePresubmit({
      files,
      commitMessage,
      readFileFn: makeCommitFileReader(rev),
      repoRoot: null,
      unitTestAddedLines,
      recentCommits
    });
    if (!res.ok) {
      printReport(res);
      process.exit(1);
    }
    console.log(`✅ Commit ${rev} 通過 5 道 Presubmit Gate（含 Gate 3B 累計文件守門）`);
    process.exit(0);
  }

  console.error('Usage: node scripts/presubmit-gate.mjs [--check | --check-docs | --check-tests | --commit-msg <file> | --ci | --audit <rev>]');
  process.exit(2);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) main();

