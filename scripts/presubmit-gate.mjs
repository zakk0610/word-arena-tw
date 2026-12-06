#!/usr/bin/env node
/**
 * Word Arena TW — Presubmit Gate
 * Enforces 4 iron laws on every commit & CI run:
 *   1. Static Copy Lint: blocks known banned phrasing / dev jargon in user-facing copy.
 *   2. Skill Specialist Sign-Off: requires `Sign-off: <role> (PASS)` (or explicit `Skip-Sign-off: <role> (<reason>)`)
 *      whenever changed files fall inside a specialist skill's strike zone.
 *   3. Co-Change Documentation Gate (Auto-Sync Without Asking): requires proactively updating ALL affected docs
 *      (teaching proposal + README / artbooks + GALLERY.md / skills index / workflow docs / dev diaries)
 *      in the same commit without asking the user, or explicit `Docs-Checked: <scope> (<reason>)` for internal-only fixes.
 *   4. Repo-Wide Doc Integrity Gate: guarantees skills index completeness, artbook links, zero broken relative
 *      markdown links, living-doc header hygiene, and live built-in wordbank count sync across README & proposal.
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

/* ==================== 2. SKILL SPECIALIST SIGN-OFF ==================== */

export const SPECIALIST_RULES = [
  {
    role: 'professional-copy-reader',
    label: '專業文本審閱編輯（professional-copy-reader）',
    patterns: [
      /^artbook(-shonen)?\.html$/,
      /^assets\/cyber\/GALLERY\.md$/,
      /^docs\/word_arena_teaching_proposal\.md$/,
      /^docs\/game-dev-diary\.md$/,
      /^docs\/ai-agent-skill-dev-diary\.md$/,
      /^docs\/skills\/README\.md$/,
      /^README\.md$/,
      /^index\.html$/,
      /^js\/ui-(home|setup|teacher)\.js$/,
      /^js\/battle-hud\.js$/,
      /^js\/heroes\.js$/,
      /^js\/wordbanks\.js$/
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
      /^js\/state\.js$/,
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
      /^js\/wordbanks\.js$/,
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
      /^assets\/(?:cyber|shonen)\/.+\.webp$/,
      /^scripts\/presubmit-gate\.mjs$/,
      /^docs\/skills\/[^/]+\/SKILL\.md$/
    ],
    mode: 'any',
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

  return issues;
}

/* ========================= CORE EVALUATION ========================= */

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function hasRoleSignOff(commitMessage, role) {
  const r = escapeRegExp(role);
  const passRe = new RegExp(`^Sign-off:\\s*${r}\\s*\\(\\s*PASS(?:\\b[^)]*)?\\)\\s*$`, 'im');
  const skipRe = new RegExp(`^Skip-Sign-off:\\s*${r}\\s*\\(\\s*[^)\\s][^)]*\\)\\s*$`, 'im');
  return passRe.test(commitMessage) || skipRe.test(commitMessage);
}

export function hasDocsChecked(commitMessage, scope) {
  const s = escapeRegExp(scope);
  const re = new RegExp(`^Docs-Checked:\\s*${s}\\s*\\(\\s*[^)\\s][^)]*\\)\\s*$`, 'im');
  return re.test(commitMessage);
}

export function evaluatePresubmit({ files, commitMessage = '', readFileFn = null, repoRoot = null }) {
  const normalizedFiles = [...new Set(files.map((f) => f.replace(/\\/g, '/')))];
  const fileSet = new Set(normalizedFiles);

  // Gate 1: Static copy lint
  const copyViolations = [];
  if (typeof readFileFn === 'function') {
    for (const file of normalizedFiles) {
      if (!isCopyLintTarget(file)) continue;
      const content = readFileFn(file);
      if (content !== null && content !== undefined) {
        copyViolations.push(...lintCopyContent(file, content));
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

    triggeredDocs.push({
      scope: rule.scope,
      label: rule.label,
      matchedFiles,
      docsPresent,
      missingRequiredFiles
    });

    if (!docsPresent && !hasDocsChecked(commitMessage, rule.scope)) {
      missingDocs.push({
        scope: rule.scope,
        label: rule.label,
        matchedFiles,
        missingRequiredFiles
      });
    }
  }

  // Gate 4: Repo-wide doc integrity check (when repoRoot is provided)
  const docIntegrityIssues = repoRoot ? checkRepoDocIntegrity(repoRoot) : [];

  const ok =
    copyViolations.length === 0 &&
    missingSignOffs.length === 0 &&
    missingDocs.length === 0 &&
    docIntegrityIssues.length === 0;

  return {
    ok,
    files: normalizedFiles,
    copyViolations,
    triggeredRoles,
    missingSignOffs,
    triggeredDocs,
    missingDocs,
    docIntegrityIssues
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

function getHeadCommitInfo() {
  const parents = git(['rev-list', '--parents', '-n', '1', 'HEAD']).split(/\s+/);
  const isMerge = parents.length > 2;
  const filesOut = git(['diff-tree', '--no-commit-id', '--name-only', '-r', '--diff-filter=ACMR', 'HEAD']);
  const files = filesOut ? filesOut.split(/\r?\n/).filter(Boolean) : [];
  const commitMessage = git(['log', '-1', '--pretty=%B']);
  return { isMerge, files, commitMessage };
}

function readDiskFile(filePath) {
  const abs = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(abs)) return null;
  return fs.readFileSync(abs, 'utf8');
}

function printReport(result, { checkOnly = false } = {}) {
  if (result.copyViolations.length > 0) {
    console.error('\n❌ [Gate 1: 靜態文本快篩失敗] 偵測到禁用詞或內部黑話：');
    for (const v of result.copyViolations) {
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
          console.log(`      原則：凡影響相關文件就直接一併更新，不要反問使用者；僅純內部修正不影響文件時才填寫 Docs-Checked: ${d.scope} (<理由>)`);
        }
      }
    }
    if (result.docIntegrityIssues.length === 0) {
      console.log('  ✅ Gate 4 全專案文件一致性：通過');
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
      console.error(`    請直接同步更新上述文件；僅確認屬純內部修正不影響文件內容時，才在 commit message 加入：`);
      console.error(`      Docs-Checked: ${d.scope} (<理由>)`);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const repoRoot = process.cwd();
  if (args.includes('--check')) {
    const files = getWorkingFiles();
    const res = evaluatePresubmit({ files, commitMessage: '', readFileFn: readDiskFile, repoRoot });
    printReport(res, { checkOnly: true });
    process.exit(res.copyViolations.length > 0 || res.docIntegrityIssues.length > 0 ? 1 : 0);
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
    const res = evaluatePresubmit({ files, commitMessage, readFileFn: readDiskFile, repoRoot });
    if (!res.ok) {
      printReport(res);
      process.exit(1);
    }
    console.log('✅ Presubmit Gate 通過（靜態文本快篩 + 專員背書 + 連動文件 + 全專案文件一致性）');
    process.exit(0);
  }

  if (args.includes('--ci')) {
    const { isMerge, files, commitMessage } = getHeadCommitInfo();
    if (isMerge) {
      console.log('ℹ️ Merge commit skipped by presubmit gate.');
      process.exit(0);
    }
    const res = evaluatePresubmit({ files, commitMessage, readFileFn: readDiskFile, repoRoot });
    if (!res.ok) {
      printReport(res);
      process.exit(1);
    }
    console.log('✅ CI Presubmit Gate 通過（靜態文本快篩 + 專員背書 + 連動文件 + 全專案文件一致性）');
    process.exit(0);
  }

  console.error('Usage: node scripts/presubmit-gate.mjs [--check | --commit-msg <file> | --ci]');
  process.exit(2);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) main();
