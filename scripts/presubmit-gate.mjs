#!/usr/bin/env node
/**
 * Word Arena TW — Presubmit Gate
 * Enforces 3 iron laws on every commit & CI run:
 *   1. Static Copy Lint: blocks known banned phrasing / dev jargon in user-facing copy.
 *   2. Skill Specialist Sign-Off: requires `Sign-off: <role> (PASS)` (or explicit `Skip-Sign-off: <role> (<reason>)`)
 *      whenever changed files fall inside a specialist skill's strike zone.
 *   3. Co-Change Documentation Gate: requires updating living docs (teaching proposal / README / artbooks / GALLERY.md)
 *      or explicit `Docs-Checked: <scope> (<reason>)` when adding/modifying features or art assets.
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
    regex: /風格\s*[12]/,
    message: '禁止出現內部編號「風格 1 / 風格 2」，請改用「熱血少年／賽博漫畫」'
  },
  {
    id: 'mainland-tongping',
    regex: /同屏/,
    message: '大陸用語「同屏」，台灣用語請改為「同螢幕」'
  },
  {
    id: 'mainland-quanxi',
    regex: /全息/,
    message: '大陸用語「全息」，台灣用語請改為「全像」'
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
    // Skip HTML comments and script/style CSS declarations that are not prose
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
    label: '功能／教案企劃連動文件（docs/word_arena_teaching_proposal.md 或 README.md）',
    triggerPatterns: [
      /^js\/app\.js$/,
      /^js\/battle.*\.js$/,
      /^js\/ui-(home|setup|teacher)\.js$/,
      /^js\/wordbanks\.js$/,
      /^js\/stages\.js$/,
      /^index\.html$/
    ],
    mode: 'any',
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
  }
];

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

export function evaluatePresubmit({ files, commitMessage = '', readFileFn = null }) {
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

  const ok =
    copyViolations.length === 0 &&
    missingSignOffs.length === 0 &&
    missingDocs.length === 0;

  return {
    ok,
    files: normalizedFiles,
    copyViolations,
    triggeredRoles,
    missingSignOffs,
    triggeredDocs,
    missingDocs
  };
}

/* ========================= GIT HELPERS & CLI ========================= */

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function getStagedFiles() {
  const out = git(['diff', '--cached', '--name-only', '--diff-filter=ACMR']);
  return out ? out.split(/\r?\n/).filter(Boolean) : [];
}

function getWorkingFiles() {
  const out = git(['status', '--porcelain']);
  if (!out) return [];
  const files = [];
  for (const line of out.split(/\r?\n/)) {
    if (!line || line.startsWith('?? ')) {
      if (line.startsWith('?? ')) files.push(line.slice(3).trim());
      continue;
    }
    const status = line.slice(0, 2);
    if (status.includes('D')) continue;
    let p = line.slice(3).trim();
    if (p.includes(' -> ')) p = p.split(' -> ').pop().trim();
    if (p) files.push(p);
  }
  return files;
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
          console.log(`      請更新上述文件，或於 commit message 註明：Docs-Checked: ${d.scope} (<確認不需更新的理由>)`);
        }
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
    console.error('\n❌ [Gate 3: 連動文件未同步更新] 本次改動需連動檢查對應文件：');
    for (const d of result.missingDocs) {
      console.error(`  - ${d.label}`);
      console.error(`    命中檔案：${d.matchedFiles.slice(0, 5).join(', ')}${d.matchedFiles.length > 5 ? ` 等 ${d.matchedFiles.length} 個檔案` : ''}`);
      console.error(`    缺少更新：${d.missingRequiredFiles.join(', ')}`);
      console.error(`    請一併更新上述文件，若確認屬純修正不影響文件內容，請在 commit message 加入：`);
      console.error(`      Docs-Checked: ${d.scope} (<理由>)`);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--check')) {
    const files = getWorkingFiles();
    const res = evaluatePresubmit({ files, commitMessage: '', readFileFn: readDiskFile });
    printReport(res, { checkOnly: true });
    process.exit(res.copyViolations.length > 0 ? 1 : 0);
  }

  const commitMsgIdx = args.indexOf('--commit-msg');
  if (commitMsgIdx !== -1) {
    const msgFile = args[commitMsgIdx + 1];
    if (!msgFile || !fs.existsSync(msgFile)) {
      console.error('Usage: node scripts/presubmit-gate.mjs --commit-msg <commit-msg-file>');
      process.exit(2);
    }
    const commitMessage = fs.readFileSync(msgFile, 'utf8');
    // Skip git-generated merge / revert / fixup messages? Keep enforcement except merge commits.
    if (/^Merge\s/i.test(commitMessage.trim())) process.exit(0);
    const files = getStagedFiles();
    const res = evaluatePresubmit({ files, commitMessage, readFileFn: readDiskFile });
    if (!res.ok) {
      printReport(res);
      process.exit(1);
    }
    console.log('✅ Presubmit Gate 通過（靜態文本快篩 + 專員背書 + 連動文件）');
    process.exit(0);
  }

  if (args.includes('--ci')) {
    const { isMerge, files, commitMessage } = getHeadCommitInfo();
    if (isMerge) {
      console.log('ℹ️ Merge commit skipped by presubmit gate.');
      process.exit(0);
    }
    const res = evaluatePresubmit({ files, commitMessage, readFileFn: readDiskFile });
    if (!res.ok) {
      printReport(res);
      process.exit(1);
    }
    console.log('✅ CI Presubmit Gate 通過（靜態文本快篩 + 專員背書 + 連動文件）');
    process.exit(0);
  }

  console.error('Usage: node scripts/presubmit-gate.mjs [--check | --commit-msg <file> | --ci]');
  process.exit(2);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) main();
