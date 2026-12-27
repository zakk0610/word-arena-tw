import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  evaluatePresubmit,
  lintCopyContent,
  lintPerfContent,
  isPerfLintTarget,
  lintUiIconContent,
  isUiIconLintTarget,
  checkRepoDocIntegrity,
  parsePorcelainPaths,
  hasRoleSignOff,
  hasDocsChecked,
  hasTestsChecked,
  isBugfixCommit,
  isFeatureCommit,
  evaluateDocSyncStreak,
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
    commitMessage: 'docs: update artbook copy\n\nSign-off: professional-copy-reader (PASS)\nDocs-Checked: dev-diary (isolated gate 2 fixture)'
  });
  assert.equal(passed.ok, true);

  const skippedWithReason = evaluatePresubmit({
    files: ['artbook.html'],
    commitMessage: 'style: adjust margin\n\nSkip-Sign-off: professional-copy-reader (CSS margin only, zero text change)\nDocs-Checked: dev-diary (CSS margin only, zero text change)'
  });
  assert.equal(skippedWithReason.ok, true);

  // Empty skip reason must be rejected
  assert.equal(hasRoleSignOff('Skip-Sign-off: professional-copy-reader ()', 'professional-copy-reader'), false);
  assert.equal(hasRoleSignOff('Skip-Sign-off: professional-copy-reader (   )', 'professional-copy-reader'), false);
});

test('Gate 2 (specialist routing): audio, perf, gameplay, art, and public copy files map to correct roles', () => {
  const res = evaluatePresubmit({
    files: ['js/audio.js', 'js/vfx.js', 'js/battle-combat.js', 'assets/cyber/mecha_stand.webp', 'README.md'],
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

test('Gate 2 (token-saving scope): internal diaries, raw wordbanks data, and state.js do not trigger heavy subagents', () => {
  const res = evaluatePresubmit({
    files: ['js/wordbanks.js', 'js/wordbank-naiji.js', 'js/state.js', 'docs/game-dev-diary.md', 'docs/ai-agent-skill-dev-diary.md'],
    commitMessage: 'feat: add words and state flag'
  });
  assert.deepEqual(res.missingSignOffs.map((m) => m.role), []);
  assert.deepEqual(res.missingTests.map((t) => t.scope), ['state', 'wordbanks']);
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
    'Docs-Checked: proposal (fixture for gate 5)'
  ].join('\n');

  const incomplete = evaluatePresubmit({
    files: [
      'js/distractors.js',
      'js/state.js',
      'js/battle-questions.js',
      'js/battle-combat.js',
      'css/battle-ui.css',
      'docs/game-dev-diary.md',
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
      'docs/game-dev-diary.md',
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
    files: ['js/distractors.js', 'js/state.js', 'docs/game-dev-diary.md', 'tests/unit/distractors.test.mjs'],
    commitMessage: [
      'feat: smart distractors',
      '',
      'Sign-off: professional-copy-reader (PASS)',
      'Sign-off: web-perf-expert (PASS)'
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

test('CI shallow-clone guard: detects truncated fetch-depth=1 boundary and ci.yml configures fetch-depth >= 10 (or 0) for Gate 3B streak checks', () => {
  assert.equal(isShallowTruncatedCommit(['abc1234'], true), true);
  assert.equal(isShallowTruncatedCommit(['abc1234', 'def5678'], true), false);
  assert.equal(isShallowTruncatedCommit(['abc1234'], false), false);
  assert.equal(isShallowTruncatedCommit(['abc1234', 'def5678'], false), false);

  const ciYml = fs.readFileSync(path.join(REPO_ROOT, '.github/workflows/ci.yml'), 'utf8');
  const match = ciYml.match(/actions\/checkout@v\d+[\s\S]*?fetch-depth:\s*(\d+)/);
  assert.ok(match, '.github/workflows/ci.yml must configure fetch-depth on actions/checkout so HEAD~1 and streak history exist for presubmit-gate.mjs --ci');
  const depth = Number(match[1]);
  assert.ok(depth === 0 || depth >= 10, `fetch-depth must be 0 or >= 10, got ${depth}`);
});

test('Gate 3 (strict Docs-Checked & expanded triggers): blocks lazy excuses, blocks feat: skipping dev-diary, and triggers on artbook/test/CI edits', () => {
  assert.equal(hasDocsChecked('Docs-Checked: dev-diary ()', 'dev-diary'), false);
  assert.equal(hasDocsChecked('Docs-Checked: dev-diary (skip)', 'dev-diary'), false);
  assert.equal(hasDocsChecked('Docs-Checked: dev-diary (ok)', 'dev-diary'), false);
  assert.equal(hasDocsChecked('Docs-Checked: dev-diary (之後補)', 'dev-diary'), false);
  assert.equal(hasDocsChecked('Docs-Checked: dev-diary (short)', 'dev-diary'), false);
  assert.equal(hasDocsChecked('Docs-Checked: dev-diary (純視覺微調不影響文件紀錄)', 'dev-diary'), true);

  assert.equal(isFeatureCommit('feat(battle): add new mode'), true);
  assert.equal(isFeatureCommit('fix(battle): clamp damage'), false);

  // feat: commit CANNOT skip dev-diary even with a long Docs-Checked reason
  const featSkipBlocked = evaluatePresubmit({
    files: ['js/state.js', 'tests/unit/state.test.mjs'],
    commitMessage: [
      'feat(state): add new persistence flag',
      '',
      'Sign-off: web-perf-expert (PASS)',
      'Docs-Checked: dev-diary (trying to skip dev diary on a feature commit)'
    ].join('\n')
  });
  assert.equal(featSkipBlocked.ok, false);
  assert.deepEqual(featSkipBlocked.missingDocs.map((d) => d.scope), ['dev-diary']);
  assert.equal(featSkipBlocked.missingDocs[0].featureSkipBlocked, true);

  // Standalone artbook, unit-test infra, and CI edits all trigger dev-diary
  for (const rel of ['artbook.html', 'tests/unit/webp-alpha.mjs', '.github/workflows/ci.yml']) {
    const res = evaluatePresubmit({
      files: [rel],
      commitMessage: 'chore: update infrastructure'
    });
    assert.ok(
      res.triggeredDocs.some((d) => d.scope === 'dev-diary'),
      `${rel} must trigger dev-diary co-change rule`
    );
  }
});

test('Gate 3B (cumulative doc-sync streak): allows 1 skip, blocks 2nd consecutive skip on same scope, and resets once docs update', () => {
  const prevSkipped = {
    rev: '18bc3ac',
    files: ['assets/shonen/frost_f.webp'],
    commitMessage: 'fix(shonen): redraw frost_f\n\nSign-off: art-specialist (PASS)\nDocs-Checked: dev-diary (visual fix only)'
  };
  const olderSynced = {
    rev: '0b25e3e',
    files: ['scripts/presubmit-gate.mjs', 'docs/game-dev-diary.md'],
    commitMessage: 'chore: sync diary'
  };

  // 1st skip after a synced commit is allowed
  const firstSkip = evaluatePresubmit({
    files: ['assets/shonen/frost_f.webp'],
    commitMessage: [
      'fix(shonen): redraw frost_f',
      '',
      'Sign-off: art-specialist (PASS)',
      'Docs-Checked: shonen-artbook (artbook loads sprite directly)',
      'Docs-Checked: dev-diary (single visual touch-up commit)'
    ].join('\n'),
    recentCommits: [olderSynced]
  });
  assert.equal(firstSkip.ok, true);
  assert.equal(firstSkip.docStreakViolations.length, 0);

  // 2nd consecutive skip on dev-diary is HARD-BLOCKED even with valid Docs-Checked!
  const secondSkipBlocked = evaluatePresubmit({
    files: ['assets/shonen/nova_f.webp'],
    commitMessage: [
      'fix(shonen): redraw nova_f',
      '',
      'Sign-off: art-specialist (PASS)',
      'Docs-Checked: shonen-artbook (artbook loads sprite directly)',
      'Docs-Checked: dev-diary (second visual touch-up commit)'
    ].join('\n'),
    recentCommits: [prevSkipped, olderSynced]
  });
  assert.equal(secondSkipBlocked.ok, false);
  assert.deepEqual(
    secondSkipBlocked.docStreakViolations.map((v) => v.scope),
    ['shonen-artbook', 'dev-diary']
  );

  // Updating the docs on the 2nd commit immediately resets the streak and passes Gate 3B
  const syncedNow = evaluatePresubmit({
    files: ['assets/shonen/nova_f.webp', 'artbook-shonen.html', 'docs/game-dev-diary.md'],
    commitMessage: [
      'fix(shonen): redraw nova_f and sync diary',
      '',
      'Sign-off: art-specialist (PASS)',
      'Sign-off: professional-copy-reader (PASS)'
    ].join('\n'),
    recentCommits: [prevSkipped, olderSynced]
  });
  assert.equal(syncedNow.ok, true);
  assert.equal(syncedNow.docStreakViolations.length, 0);

  // Pure function check: unrelated scopes do not pollute each other
  const isolated = evaluateDocSyncStreak(
    [
      { rev: 'c2', files: ['js/state.js'], commitMessage: 'fix: state 2' },
      { rev: 'c1', files: ['assets/shonen/nova_f.webp'], commitMessage: 'fix: art 1' }
    ],
    { scopes: ['shonen-artbook'], maxConsecutiveSkips: 1 }
  );
  assert.equal(isolated.length, 0);
});

test('Gate 4.6 & docs:guard wiring: catches Shonen Cut-In spec drift and enforces package.json + pre-push hook wiring', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-cutin-parity-'));
  try {
    fs.mkdirSync(path.join(tmp, 'docs/skills/word-arena-shonen-style'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'tests/unit'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'docs/skills/README.md'), './word-arena-shonen-style/SKILL.md\n');
    fs.writeFileSync(path.join(tmp, 'docs/skills/word-arena-shonen-style/SKILL.md'), '- **16:9 Cut-In (`960×540` WebP)**: old spec\n');
    fs.writeFileSync(path.join(tmp, 'tests/unit/sprites-facing.test.mjs'), 'const cutin = { width: 768, height: 432 };\n');
    const issues = checkRepoDocIntegrity(tmp);
    assert.ok(issues.some((i) => i.ruleId === 'shonen-cutin-dim-drift'), 'expected shonen-cutin-dim-drift');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['docs:guard'], 'node scripts/presubmit-gate.mjs --check-docs');

  const prePush = fs.readFileSync(path.join(REPO_ROOT, '.githooks/pre-push'), 'utf8');
  assert.match(prePush, /presubmit-gate\.mjs\s+--check-docs/);
});

test('Gate 1B (static perf lint): blocks forced reflow, shadowBlur, backdrop-filter, infinite+filter, and spinning conic-gradient', () => {
  assert.equal(isPerfLintTarget('js/new-widget.js'), true);
  assert.equal(isPerfLintTarget('css/new-panel.css'), true);
  assert.equal(isPerfLintTarget('tests/unit/foo.test.mjs'), false);

  const badJs = [
    '// zero shadowBlur and no void el.offsetWidth in comments',
    'void btn.offsetWidth;',
    'ctx.shadowBlur = 14;',
    'ctx.shadowBlur = 0; // resetting to 0 is allowed',
    'const w = el.offsetWidth; // reading cached width without void reflow trick is allowed'
  ].join('\n');
  const jsViolations = lintPerfContent('js/new-widget.js', badJs);
  assert.deepEqual(jsViolations.map((v) => v.ruleId), ['js-forced-reflow', 'js-canvas-shadowblur']);
  assert.deepEqual(jsViolations.map((v) => v.line), [2, 3]);

  const badCss = [
    '/* backdrop-filter: blur(8px); inside comment must be ignored */',
    '.glass { backdrop-filter: blur(6px); }',
    '.ok-flash { filter: brightness(1.2); animation: hitFlash 0.4s ease; }',
    '.bad-loop { filter: drop-shadow(0 0 8px red); animation: pulse 1.2s ease infinite; }',
    '.bad-conic { background: conic-gradient(red, blue); animation: spin 7s linear infinite; }',
    '.ok-none { filter: none; animation: pulse 1.2s ease infinite; }'
  ].join('\n');
  const cssViolations = lintPerfContent('css/new-panel.css', badCss);
  assert.deepEqual(cssViolations.map((v) => v.ruleId), [
    'css-backdrop-filter',
    'css-infinite-filter',
    'css-infinite-conic-spin'
  ]);

  // evaluatePresubmit must fail when any changed JS/CSS triggers Gate 1B
  const blocked = evaluatePresubmit({
    files: ['js/new-widget.js'],
    commitMessage: 'chore: tweak widget\n\nDocs-Checked: dev-diary (isolated gate 1b test)\nTests-Checked: ui-app (isolated gate 1b test)',
    readFileFn: () => 'void el.offsetWidth;'
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.perfViolations.length, 1);
  assert.equal(blocked.perfViolations[0].ruleId, 'js-forced-reflow');
});

test('Gate 1B (static perf lint): live repository js/*.js and css/*.css pass with zero violations', () => {
  for (const dir of ['js', 'css']) {
    const absDir = path.join(REPO_ROOT, dir);
    for (const name of fs.readdirSync(absDir)) {
      const rel = `${dir}/${name}`;
      if (!isPerfLintTarget(rel)) continue;
      const content = fs.readFileSync(path.join(absDir, name), 'utf8');
      const violations = lintPerfContent(rel, content);
      assert.deepEqual(
        violations,
        [],
        `Expected zero Gate 1B perf violations in ${rel}, got: ${JSON.stringify(violations)}`
      );
    }
  }
});

test('Gate 1C (static UI icon & E2E selector lint): blocks ico-hi+stroke, <g>/filter in ui-icons, raw UI emoji textContent, and bare hero svg selectors', () => {
  assert.equal(isUiIconLintTarget('js/ui-icons.js'), true);
  assert.equal(isUiIconLintTarget('js/battle-hud.js'), true);
  assert.equal(isUiIconLintTarget('js/ui-setup.js'), true);
  assert.equal(isUiIconLintTarget('tests/e2e/smoke.mjs'), true);
  assert.equal(isUiIconLintTarget('js/wordbanks.js'), false);
  assert.equal(isUiIconLintTarget('js/vfx.js'), false);

  const badIcons = [
    "  '<path class=\"ico-hi\" d=\"M1 1l5 5\" stroke=\"var(--ico-hi)\"/>'",
    "  '<path class=\"ico-hi-stroke\" d=\"M1 1l5 5\" stroke=\"var(--ico-hi)\"/>'",
    "  '<g transform=\"scale(1)\"><circle cx=\"12\" cy=\"12\" r=\"5\"/></g>'",
    "  '<circle filter=\"url(#glow)\" cx=\"12\" cy=\"12\" r=\"5\"/>'"
  ].join('\n');
  assert.deepEqual(
    lintUiIconContent('js/ui-icons.js', badIcons).map((v) => v.ruleId),
    ['ui-icon-hi-stroke', 'ui-icon-svg-group', 'ui-icon-svg-filter']
  );

  const badUiJs = [
    "badgeEl.textContent = '⚔️ 錯題特訓 · 剩 2 題';",
    "setUiText(badgeEl, '⚔️ 錯題特訓 · 剩 2 題');",
    "el.textContent = '🐱 貓咪';",
    "el.textContent = '🏆 保留原字'; // ui-icon-ok"
  ].join('\n');
  const uiViolations = lintUiIconContent('js/battle-combat.js', badUiJs);
  assert.deepEqual(uiViolations.map((v) => v.ruleId), ['ui-icon-raw-textcontent']);
  assert.deepEqual(uiViolations.map((v) => v.line), [1]);

  const badE2e = [
    "const svgs = [...document.querySelectorAll('#hero-edit-grid svg')];",
    "const good = [...document.querySelectorAll('#hero-edit-grid svg.hero-manga-svg')];",
    "const alsoBad = document.querySelectorAll('#hero-grid-p1 svg');"
  ].join('\n');
  assert.deepEqual(
    lintUiIconContent('tests/e2e/smoke.mjs', badE2e).map((v) => [v.line, v.ruleId]),
    [[1, 'e2e-bare-hero-svg'], [3, 'e2e-bare-hero-svg']]
  );

  const blocked = evaluatePresubmit({
    files: ['js/battle-combat.js'],
    commitMessage: 'fix(battle): badge\n\nSign-off: game-studio-subagents (PASS)\nDocs-Checked: proposal (test)\nDocs-Checked: dev-diary (test)\nTests-Checked: battle (test)',
    readFileFn: () => "badgeEl.textContent = '⚔️ 錯題特訓';"
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.uiIconViolations.length, 1);
  assert.equal(blocked.uiIconViolations[0].ruleId, 'ui-icon-raw-textcontent');
});

test('Gate 1C (static UI icon & E2E selector lint): live repository targets pass with zero violations', () => {
  for (const dir of ['js', 'tests/e2e']) {
    const absDir = path.join(REPO_ROOT, dir);
    for (const name of fs.readdirSync(absDir)) {
      const rel = `${dir}/${name}`;
      if (!isUiIconLintTarget(rel)) continue;
      const content = fs.readFileSync(path.join(absDir, name), 'utf8');
      const violations = lintUiIconContent(rel, content);
      assert.deepEqual(
        violations,
        [],
        `Expected zero Gate 1C UI icon violations in ${rel}, got: ${JSON.stringify(violations)}`
      );
    }
  }
});





