import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePresubmit,
  lintCopyContent,
  hasRoleSignOff,
  hasDocsChecked
} from '../../scripts/presubmit-gate.mjs';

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

test('Gate 1 (static copy lint): allows clean Traditional Chinese (Taiwan) copy', () => {
  const clean = [
    '# 言靈決鬥場 — 賽博漫畫風格角色與舞台圖鑑',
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

test('Gate 2 (specialist routing): audio, perf, gameplay, and art files map to correct roles', () => {
  const res = evaluatePresubmit({
    files: ['js/audio.js', 'js/vfx.js', 'js/battle-combat.js', 'assets/cyber/mecha_stand.webp'],
    commitMessage: 'feat: big update'
  });
  const roles = res.missingSignOffs.map((m) => m.role).sort();
  assert.deepEqual(roles, [
    'art-specialist',
    'game-studio-subagents',
    'web-perf-expert',
    'word-arena-audio-design'
  ]);
});

test('Gate 3 (co-change docs): feature JS requires proposal/README or Docs-Checked', () => {
  const blocked = evaluatePresubmit({
    files: ['js/battle-combat.js'],
    commitMessage: 'feat: add overdrive\n\nSign-off: game-studio-subagents (PASS)'
  });
  assert.equal(blocked.ok, false);
  assert.deepEqual(blocked.missingDocs.map((d) => d.scope), ['proposal']);

  const withProposal = evaluatePresubmit({
    files: ['js/battle-combat.js', 'docs/word_arena_teaching_proposal.md'],
    commitMessage: [
      'feat: add overdrive',
      '',
      'Sign-off: game-studio-subagents (PASS)',
      'Sign-off: professional-copy-reader (PASS)'
    ].join('\n')
  });
  assert.equal(withProposal.ok, true);

  const withDocsChecked = evaluatePresubmit({
    files: ['js/battle-combat.js'],
    commitMessage: [
      'fix: clamp negative timer',
      '',
      'Sign-off: game-studio-subagents (PASS)',
      'Docs-Checked: proposal (internal bugfix, no feature change)'
    ].join('\n')
  });
  assert.equal(withDocsChecked.ok, true);
  assert.equal(hasDocsChecked('Docs-Checked: proposal ()', 'proposal'), false);
});

test('Gate 3 (co-change docs): Cyber & Shonen sprites require matching artbook & gallery updates', () => {
  const cyberMissingGallery = evaluatePresubmit({
    files: ['assets/cyber/mecha_stand.webp', 'artbook.html'],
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
    files: ['assets/cyber/mecha_stand.webp', 'artbook.html', 'assets/cyber/GALLERY.md'],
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
  assert.deepEqual(shonenBlocked.missingDocs.map((d) => d.scope), ['shonen-artbook']);
});
