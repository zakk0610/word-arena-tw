import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  evaluatePresubmit,
  lintCopyContent,
  checkRepoDocIntegrity,
  parsePorcelainPaths,
  hasRoleSignOff,
  hasDocsChecked,
  hasTestsChecked,
  isBugfixCommit,
  extractAddedCodeLinesByFile,
  isShallowTruncatedCommit
} from '../../scripts/presubmit-gate.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('parsePorcelainPaths: preserves leading space on first modified file (no path truncation)', () => {
  const raw = ' M AGENTS.md\nM  README.md\n?? docs/new.md\n D old.md';
  assert.deepEqual(parsePorcelainPaths(raw), ['AGENTS.md', 'README.md', 'docs/new.md']);
});

test('Gate 1 (static copy lint): blocks banned terms & dev jargon in copy files', () => {
  const bad = [
    '# 風格 2 圖鑑',
    '雙人同屏對戰',
    '未來全息武道館',
    'Skill v2.0 烈焰紅髮',
    '男版 Option A',
    '隱藏限定 SSR',
    '雙性兔族毛絨臉',
    '半血受擊（≤ 60% HP）'
  ].join('\n');

  const violations = lintCopyContent('assets/cyber/GALLERY.md', bad);
  const ids = violations.map((v) => v.ruleId);
  assert.deepEqual(ids, [
    'style-number',
    'mainland-tongping',
    'mainland-quanxi',
    'dev-skill-version',
    'dev-option-code',
    'gacha-ssr',
    'ambiguous-intersex-rabbit',
    'raw-hp-label'
  ]);
});

test('Gate 1 (static copy lint): blocks retired proposal/README terms (錯題復仇, ガガァン, ★3, 大屏, 皆為程式碼即時繪製)', () => {
  const bad = [
    '觸控大屏即時對決',
    '答錯後以錯題復仇再考並標記 ✓ 已復仇學會',
    '小三 ★3 題庫',
    '漫畫狀聲詞 ガガァン!!',
    '所有角色皆為程式碼即時繪製'
  ].join('\n');

  const violations = lintCopyContent('docs/word_arena_teaching_proposal.md', bad);
  const ids = violations.map((v) => v.ruleId);
  assert.deepEqual(ids, [
    'mainland-daping',
    'legacy-revenge-term',
    'legacy-star-grade',
    'katakana-sfx',
    'outdated-all-procedural-art'
  ]);
});

test('Gate 1 (static copy lint): allows clean Traditional Chinese (Taiwan) copy including 雙風格 112 張', () => {
  const clean = [
    '# 言靈決鬥場 — 賽博漫畫風格角色與舞台圖鑑',
    '雙風格 112 張原創角色與舞台 WebP',
    '雙人同螢幕對戰',
    '未來全像武道館',
    '隱藏限定頭目',
    '正統毛絨兔族',
    '半血受擊（血量 ≤ 60%）'
  ].join('\n');

  const violations = lintCopyContent('assets/cyber/GALLERY.md', clean);
  assert.equal(violations.length, 0);
});

test('Gate 2 (specialist sign-off): blocks missing sign-off and accepts PASS or Skip-Sign-off with reason', () => {
  const blocked = evaluatePresubmit({
    files: ['artbook.html', 'assets/cyber/GALLERY.md'],
    commitMessage: 'docs: update artbook copy'
  });
  assert.equal(blocked.ok, false);
  assert.deepEqual(blocked.missingSignOffs.map((m) => m.role), ['professional-copy-reader']);

  const passed = evaluatePresubmit({
    files: ['artbook.html', 'assets/cyber/GALLERY.md'],
    commitMessage: 'docs: update artbook copy\n\nSign-off: professional-copy-reader (PASS)'
  });
  assert.equal(passed.ok, true);

  const skippedWithReason = evaluatePresubmit({
    files: ['artbook.html'],
    commitMessage: 'style: adjust margin\n\nSkip-Sign-off: professional-copy-reader (CSS margin only, zero text change)'
  });
  assert.equal(skippedWithReason.ok, true);

  // Empty skip reason must be rejected
  assert.equal(hasRoleSignOff('Skip-Sign-off: professional-copy-reader ()', 'professional-copy-reader'), false);
  assert.equal(hasRoleSignOff('Skip-Sign-off: professional-copy-reader (   )', 'professional-copy-reader'), false);
});

test('Gate 2 (specialist routing): audio, perf, gameplay, art, and diary files map to correct roles', () => {
  const res = evaluatePresubmit({
    files: ['js/audio.js', 'js/vfx.js', 'js/battle-combat.js', 'assets/cyber/mecha_stand.webp', 'docs/game-dev-diary.md'],
    commitMessage: 'feat: big update'
  });
  const roles = res.missingSignOffs.map((m) => m.role).sort();
  assert.deepEqual(roles, [
    'art-specialist',
    'game-studio-subagents',
    'professional-copy-reader',
    'web-perf-expert',
    'word-arena-audio-design'
  ]);
});

test('Gate 3 (co-change docs): feature JS requires BOTH proposal & README + dev-diary (or Docs-Checked)', () => {
  const blocked = evaluatePresubmit({
    files: ['js/battle-combat.js', 'tests/unit/turn-mode.test.mjs'],
    commitMessage: 'feat: add overdrive\n\nSign-off: game-studio-subagents (PASS)'
  });
  assert.equal(blocked.ok, false);
  assert.deepEqual(blocked.missingDocs.map((d) => d.scope), ['proposal', 'dev-diary']);

  // Updating only proposal without README must still flag README.md
  const onlyProposal = evaluatePresubmit({
    files: ['js/battle-combat.js', 'tests/unit/turn-mode.test.mjs', 'docs/word_arena_teaching_proposal.md', 'docs/game-dev-diary.md'],
    commitMessage: [
      'feat: add overdrive',
      '',
      'Sign-off: game-studio-subagents (PASS)',
      'Sign-off: professional-copy-reader (PASS)'
    ].join('\n')
  });
  assert.equal(onlyProposal.ok, false);
  assert.deepEqual(onlyProposal.missingDocs[0].missingRequiredFiles, ['README.md']);

  const withAllDocs = evaluatePresubmit({
    files: [
      'js/battle-combat.js',
      'tests/unit/turn-mode.test.mjs',
      'docs/word_arena_teaching_proposal.md',
      'README.md',
      'docs/game-dev-diary.md'
    ],
    commitMessage: [
      'feat: add overdrive',
      '',
      'Sign-off: game-studio-subagents (PASS)',
      'Sign-off: professional-copy-reader (PASS)'
    ].join('\n')
  });
  assert.equal(withAllDocs.ok, true);

  const withDocsChecked = evaluatePresubmit({
    files: ['js/battle-combat.js', 'tests/unit/turn-mode.test.mjs'],
    commitMessage: [
      'fix: clamp negative timer',
      '',
      'Sign-off: game-studio-subagents (PASS)',
      'Docs-Checked: proposal (internal bugfix, no feature change)',
      'Docs-Checked: dev-diary (minor defensive clamp)'
    ].join('\n')
  });
  assert.equal(withDocsChecked.ok, true);
  assert.equal(hasDocsChecked('Docs-Checked: proposal ()', 'proposal'), false);
});

test('Gate 3 (co-change docs): skills, workflow scripts, and Cyber/Shonen sprites enforce matching docs', () => {
  const cyberMissingGallery = evaluatePresubmit({
    files: ['assets/cyber/mecha_stand.webp', 'artbook.html', 'docs/game-dev-diary.md'],
    commitMessage: [
      'art: update mecha',
      '',
      'Sign-off: art-specialist (PASS)',
      'Sign-off: professional-copy-reader (PASS)'
    ].join('\n')
  });
  assert.equal(cyberMissingGallery.ok, false);
  assert.deepEqual(cyberMissingGallery.missingDocs[0].missingRequiredFiles, ['assets/cyber/GALLERY.md']);

  const cyberComplete = evaluatePresubmit({
    files: ['assets/cyber/mecha_stand.webp', 'artbook.html', 'assets/cyber/GALLERY.md', 'docs/game-dev-diary.md'],
    commitMessage: [
      'art: update mecha',
      '',
      'Sign-off: art-specialist (PASS)',
      'Sign-off: professional-copy-reader (PASS)'
    ].join('\n')
  });
  assert.equal(cyberComplete.ok, true);

  const shonenBlocked = evaluatePresubmit({
    files: ['assets/shonen/blaze_m.webp'],
    commitMessage: 'art: update shonen blaze\n\nSign-off: art-specialist (PASS)'
  });
  assert.equal(shonenBlocked.ok, false);
  assert.deepEqual(shonenBlocked.missingDocs.map((d) => d.scope), ['shonen-artbook', 'dev-diary']);

  const skillBlocked = evaluatePresubmit({
    files: ['docs/skills/word-arena-shonen-style/SKILL.md'],
    commitMessage: 'docs(skills): update shonen bible'
  });
  assert.equal(skillBlocked.ok, false);
  assert.deepEqual(skillBlocked.missingDocs.map((d) => d.scope), ['skills-index', 'dev-diary']);

  const workflowBlocked = evaluatePresubmit({
    files: ['scripts/presubmit-gate.mjs', 'tests/unit/presubmit-gate.test.mjs'],
    commitMessage: 'chore(presubmit): tighten rules'
  });
  assert.equal(workflowBlocked.ok, false);
  assert.deepEqual(workflowBlocked.missingDocs.map((d) => d.scope), ['workflow-docs', 'dev-diary']);
});

test('Gate 4 (repo-wide doc integrity): catches missing skills index, unlinked artbooks, broken links, stale diary headers, and wordbank drift', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-doc-integrity-'));
  try {
    fs.mkdirSync(path.join(tmp, 'docs/skills/alpha'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'js'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'artbook-new.html'), '<html></html>');
    fs.writeFileSync(path.join(tmp, 'docs/skills/alpha/SKILL.md'), '# alpha');
    fs.writeFileSync(path.join(tmp, 'docs/skills/README.md'), '# Skills\n');
    fs.writeFileSync(path.join(tmp, 'README.md'), '# Repo\n內建九大題庫\n[broken](./nope.md)\n');
    fs.writeFileSync(path.join(tmp, 'docs/word_arena_teaching_proposal.md'), '# Proposal\n內建 10 組題庫\n');
    fs.writeFileSync(path.join(tmp, 'docs/game-dev-diary.md'), '# Diary\n> 紀錄區間：2026-12-04 ～ 2026-12-06\n');
    fs.writeFileSync(path.join(tmp, 'docs/ai-agent-skill-dev-diary.md'), '# AI Diary\n> **Timeframe**: 2026-12-04\n');
    fs.writeFileSync(path.join(tmp, 'js/wordbanks.js'), "export const DEFAULT_WORDBANKS = [\n  { id: 'wb-a' },\n  { id: 'wb-b' }\n];\n");

    const issues = checkRepoDocIntegrity(tmp);
    const ruleIds = new Set(issues.map((i) => i.ruleId));
    assert.ok(ruleIds.has('skills-index-missing'));
    assert.ok(ruleIds.has('artbook-unlinked'));
    assert.ok(ruleIds.has('broken-md-link'));
    assert.ok(ruleIds.has('stale-diary-header'));
    assert.ok(ruleIds.has('wordbank-count-drift'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Gate 4 (repo-wide doc integrity): current repository passes with zero doc drift issues', () => {
  const issues = checkRepoDocIntegrity(REPO_ROOT);
  assert.deepEqual(issues, []);
});

test('Gate 5 (regression unit tests): blocks missing domain tests across state, distractors, wordbanks, battle, css, ui-app, and presubmit', () => {
  const res = evaluatePresubmit({
    files: [
      'js/state.js',
      'js/distractors.js',
      'js/wordbanks.js',
      'js/battle-combat.js',
      'css/battle-ui.css',
      'js/ui-setup.js',
      'scripts/presubmit-gate.mjs'
    ],
    commitMessage: [
      'fix: multi-domain patch',
      '',
      'Sign-off: professional-copy-reader (PASS)',
      'Sign-off: web-perf-expert (PASS)',
      'Sign-off: game-studio-subagents (PASS)',
      'Docs-Checked: proposal (test fixture)',
      'Docs-Checked: workflow-docs (test fixture)',
      'Docs-Checked: dev-diary (test fixture)'
    ].join('\n')
  });
  assert.equal(res.ok, false);
  assert.equal(res.isBugfix, true);
  assert.deepEqual(
    res.missingTests.map((t) => t.scope),
    ['state', 'distractors', 'wordbanks', 'battle', 'css', 'ui-app', 'presubmit']
  );
});

test('Gate 5 (regression unit tests): catches c74a80b-style miss where cloze test only imports distractors.js without battle or CSS tests', () => {
  const mockFiles = {
    'tests/unit/cloze.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { buildClozeQuestion } from '../../js/distractors.js';\ntest('algo', () => { assert.ok(buildClozeQuestion); });\n",
    'tests/unit/state.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { sanitizePolicy } from '../../js/state.js';\ntest('state', () => { assert.ok(sanitizePolicy); });\n"
  };
  const baseCommitMsg = [
    'feat: add cloze mode',
    '',
    'Sign-off: professional-copy-reader (PASS)',
    'Sign-off: web-perf-expert (PASS)',
    'Sign-off: game-studio-subagents (PASS)',
    'Docs-Checked: proposal (fixture)',
    'Docs-Checked: dev-diary (fixture)'
  ].join('\n');

  const incomplete = evaluatePresubmit({
    files: [
      'js/distractors.js',
      'js/state.js',
      'js/battle-questions.js',
      'js/battle-combat.js',
      'css/battle-ui.css',
      'tests/unit/cloze.test.mjs',
      'tests/unit/state.test.mjs'
    ],
    commitMessage: baseCommitMsg,
    readFileFn: (f) => mockFiles[f] ?? ''
  });
  assert.equal(incomplete.ok, false);
  assert.deepEqual(incomplete.missingTests.map((t) => t.scope), ['battle', 'css']);

  // Once cloze.test.mjs imports js/battle.js AND css-invariants.test.mjs is updated, Gate 5 passes
  const completeFiles = {
    ...mockFiles,
    'tests/unit/cloze.test.mjs': `${mockFiles['tests/unit/cloze.test.mjs']}import { handleAnswer } from '../../js/battle.js';\n`,
    'tests/unit/css-invariants.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('css', () => { assert.ok(true); });\n"
  };
  const complete = evaluatePresubmit({
    files: [
      'js/distractors.js',
      'js/state.js',
      'js/battle-questions.js',
      'js/battle-combat.js',
      'css/battle-ui.css',
      'tests/unit/cloze.test.mjs',
      'tests/unit/state.test.mjs',
      'tests/unit/css-invariants.test.mjs'
    ],
    commitMessage: baseCommitMsg,
    readFileFn: (f) => completeFiles[f] ?? ''
  });
  assert.equal(complete.ok, true);
});

test('Gate 5 (regression unit tests): catches 05edca0-style miss where distractors.test.mjs does not satisfy state.js persistence testing', () => {
  const mockFiles = {
    'tests/unit/distractors.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { pickSmartDistractors } from '../../js/distractors.js';\nimport { getSelectedWb } from '../../js/state.js';\ntest('d', () => { assert.ok(pickSmartDistractors && getSelectedWb); });\n"
  };
  const res = evaluatePresubmit({
    files: ['js/distractors.js', 'js/state.js', 'tests/unit/distractors.test.mjs'],
    commitMessage: [
      'feat: smart distractors',
      '',
      'Sign-off: web-perf-expert (PASS)',
      'Docs-Checked: dev-diary (fixture)'
    ].join('\n'),
    readFileFn: (f) => mockFiles[f] ?? ''
  });
  assert.equal(res.ok, false);
  assert.deepEqual(res.missingTests.map((t) => t.scope), ['state']);
});

test('Gate 5 (regression unit tests): bugfix catch-all guard blocks runtime-code fix commits without unit tests & rejects empty comment touches', () => {
  assert.equal(isBugfixCommit('fix(ui): repair broken button'), true);
  assert.equal(isBugfixCommit('chore: 修復題目重疊問題'), true);
  assert.equal(isBugfixCommit('docs: update readme copy'), false);

  // Bugfix on index.html (outside 7 domain rules) still triggers catch-all bugfix gate
  const htmlFixBlocked = evaluatePresubmit({
    files: ['index.html'],
    commitMessage: [
      'fix: restore missing cloze pill button',
      '',
      'Sign-off: professional-copy-reader (PASS)',
      'Docs-Checked: proposal (internal markup fix)',
      'Docs-Checked: dev-diary (internal markup fix)'
    ].join('\n')
  });
  assert.equal(htmlFixBlocked.ok, false);
  assert.deepEqual(htmlFixBlocked.missingTests.map((t) => t.scope), ['bugfix']);

  // Anti-empty-touch guard: comment/blank-only diff in tests/unit/ does NOT satisfy Gate 5
  const commentOnlyDiff = [
    'diff --git a/tests/unit/state.test.mjs b/tests/unit/state.test.mjs',
    '--- a/tests/unit/state.test.mjs',
    '+++ b/tests/unit/state.test.mjs',
    '@@ -1,0 +2,2 @@',
    '+// just a comment',
    '+   '
  ].join('\n');
  const addedMap = extractAddedCodeLinesByFile(commentOnlyDiff);
  assert.deepEqual(addedMap.get('tests/unit/state.test.mjs'), []);

  const emptyTouchBlocked = evaluatePresubmit({
    files: ['js/state.js', 'tests/unit/state.test.mjs'],
    commitMessage: [
      'fix(state): prevent leak',
      '',
      'Sign-off: web-perf-expert (PASS)',
      'Docs-Checked: dev-diary (fixture)'
    ].join('\n'),
    readFileFn: () => "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('x', () => { assert.ok(true); });\n",
    unitTestAddedLines: addedMap
  });
  assert.equal(emptyTouchBlocked.ok, false);
  assert.deepEqual(emptyTouchBlocked.emptyTouchTests, ['tests/unit/state.test.mjs']);
  assert.deepEqual(emptyTouchBlocked.missingTests.map((t) => t.scope), ['state']);
});

test('Gate 5 (regression unit tests): Tests-Checked rejects lazy/short excuses and ui-app accepts matching module or facade tests', () => {
  assert.equal(hasTestsChecked('Tests-Checked: css ()', 'css'), false);
  assert.equal(hasTestsChecked('Tests-Checked: css (skip)', 'css'), false);
  assert.equal(hasTestsChecked('Tests-Checked: css (later)', 'css'), false);
  assert.equal(hasTestsChecked('Tests-Checked: css (略)', 'css'), false);
  assert.equal(hasTestsChecked('Tests-Checked: css (short)', 'css'), false);
  assert.equal(hasTestsChecked('Tests-Checked: css (純色碼微調，無任何版面與效能不變量影響)', 'css'), true);

  const uiMatched = evaluatePresubmit({
    files: ['js/ui-setup.js', 'tests/unit/wordbanks.test.mjs'],
    commitMessage: [
      'fix(setup): dedupe subtitle',
      '',
      'Sign-off: professional-copy-reader (PASS)',
      'Docs-Checked: proposal (copy dedup only)',
      'Docs-Checked: dev-diary (copy dedup only)'
    ].join('\n'),
    readFileFn: () => "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nconst s = 'js/ui-setup.js';\ntest('ui', () => { assert.ok(s); });\n"
  });
  assert.equal(uiMatched.ok, true);

  const uiUnmatched = evaluatePresubmit({
    files: ['js/ui-setup.js', 'tests/unit/state.test.mjs'],
    commitMessage: [
      'fix(setup): dedupe subtitle',
      '',
      'Sign-off: professional-copy-reader (PASS)',
      'Docs-Checked: proposal (copy dedup only)',
      'Docs-Checked: dev-diary (copy dedup only)'
    ].join('\n'),
    readFileFn: () => "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { ctx } from '../../js/state.js';\ntest('state', () => { assert.ok(ctx); });\n"
  });
  assert.equal(uiUnmatched.ok, false);
  assert.deepEqual(uiUnmatched.missingTests.map((t) => t.scope), ['ui-app']);
});

test('CI shallow-clone guard: detects truncated fetch-depth=1 boundary and ci.yml configures fetch-depth >= 2 (or 0)', () => {
  assert.equal(isShallowTruncatedCommit(['abc1234'], true), true);
  assert.equal(isShallowTruncatedCommit(['abc1234', 'def5678'], true), false);
  assert.equal(isShallowTruncatedCommit(['abc1234'], false), false);
  assert.equal(isShallowTruncatedCommit(['abc1234', 'def5678'], false), false);

  const ciYml = fs.readFileSync(path.join(REPO_ROOT, '.github/workflows/ci.yml'), 'utf8');
  const match = ciYml.match(/actions\/checkout@v\d+[\s\S]*?fetch-depth:\s*(\d+)/);
  assert.ok(match, '.github/workflows/ci.yml must configure fetch-depth on actions/checkout so HEAD~1 exists for presubmit-gate.mjs --ci');
  const depth = Number(match[1]);
  assert.ok(depth === 0 || depth >= 2, `fetch-depth must be 0 or >= 2, got ${depth}`);
});


