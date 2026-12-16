// Dedicated unit tests for Solo Challenge mode state, stages, policy, and virtual weak-words bank.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getHero, resolveBossHeroId, resolveSoloEnemyHeroId } from '../../js/heroes.js';
import {
  ctx,
  DEFAULT_POLICY,
  SOLO_STAGES,
  WEAK_WB_ID,
  STORAGE_KEY,
  sanitizePolicy,
  buildWeakWordbank,
  loadState,
  saveState,
  getSelectedWb
} from '../../js/state.js';

function withMockStorage(initial, fn) {
  const store = new Map(Object.entries(initial));
  const prev = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  try {
    return fn(store);
  } finally {
    if (prev === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prev;
  }
}

test('SOLO_STAGES: defines 3 escalating stages with unique themes and final boss flag', () => {
  assert.equal(SOLO_STAGES.length, 3);
  assert.deepEqual(SOLO_STAGES.map(s => s.stage), [1, 2, 3]);
  assert.deepEqual(SOLO_STAGES.map(s => s.theme), ['ai-easy', 'ai-normal', 'ai-hard']);
  assert.ok(SOLO_STAGES[0].hp < SOLO_STAGES[1].hp && SOLO_STAGES[1].hp < SOLO_STAGES[2].hp);
  assert.ok(SOLO_STAGES[0].counterDmg < SOLO_STAGES[1].counterDmg && SOLO_STAGES[1].counterDmg < SOLO_STAGES[2].counterDmg);
  assert.equal(SOLO_STAGES[0].boss, false);
  assert.equal(SOLO_STAGES[1].boss, false);
  assert.equal(SOLO_STAGES[2].boss, true);
});

test('sanitizePolicy: soloTimeLimit is validated independently from PvP timeLimit', () => {
  assert.equal(DEFAULT_POLICY.timeLimit, 10);
  assert.equal(DEFAULT_POLICY.soloTimeLimit, 0);

  const p1 = sanitizePolicy({ playMode: 'solo', timeLimit: 8, soloTimeLimit: 15 });
  assert.equal(p1.playMode, 'solo');
  assert.equal(p1.timeLimit, 8);
  assert.equal(p1.soloTimeLimit, 15);

  const p2 = sanitizePolicy({ playMode: 'solo', soloTimeLimit: '5' });
  assert.equal(p2.soloTimeLimit, 5);
  assert.equal(p2.timeLimit, 10);

  const p3 = sanitizePolicy({ playMode: 'solo', soloTimeLimit: 99 });
  assert.equal(p3.soloTimeLimit, 0);
});

test('buildWeakWordbank: requires >= 4 valid entries, sorts by error count, trims fields', () => {
  assert.equal(buildWeakWordbank(null), null);
  assert.equal(buildWeakWordbank({}), null);
  assert.equal(buildWeakWordbank({
    a: { zh: '一', count: 5 },
    b: { zh: '二', count: 3 },
    c: { zh: '', count: 9 },
    d: { zh: '四', count: 1 }
  }), null);

  const wb = buildWeakWordbank({
    ' apple ': { zh: ' 蘋果 ', count: 2 },
    banana: { zh: '香蕉', count: 7 },
    cat: { zh: '貓', count: 1 },
    dog: { zh: '狗', count: 4 },
    broken: null
  });
  assert.ok(wb);
  assert.equal(wb.id, WEAK_WB_ID);
  assert.equal(wb.isWeakVirtual, true);
  assert.deepEqual(wb.words.map(w => w.en), ['banana', 'dog', 'apple', 'cat']);
  assert.equal(wb.words[2].zh, '蘋果');
});

test('getSelectedWb: merges WEAK_WB_ID cleanly with normal banks without duplicate words', () => {
  const prevWeak = ctx.state.weakWords;
  ctx.state.weakWords = {
    apple: { zh: '蘋果', count: 5 },
    custom1: { zh: '自訂一', count: 4 },
    custom2: { zh: '自訂二', count: 3 },
    custom3: { zh: '自訂三', count: 2 }
  };
  try {
    const weakOnly = getSelectedWb([WEAK_WB_ID]);
    assert.equal(weakOnly.count, 1);
    assert.equal(weakOnly.words.length, 4);

    const combined = getSelectedWb([WEAK_WB_ID, 'wb-star-3']);
    const lowerEns = combined.words.map(w => w.en.toLowerCase());
    assert.equal(new Set(lowerEns).size, lowerEns.length, 'combined words should be case-insensitively deduplicated');
    assert.ok(lowerEns.includes('custom1'));
  } finally {
    ctx.state.weakWords = prevWeak;
  }
});

test('loadState & saveState: persists soloRecord safely and strips dangling WEAK_WB_ID', () => {
  withMockStorage({
    [STORAGE_KEY]: JSON.stringify({
      rosterVersion: 5,
      defaultTimeVersion: 1,
      selectedWbIds: [WEAK_WB_ID],
      weakWords: {}, // too few weak words -> WEAK_WB_ID must fall back to default bank
      soloRecord: { clears: -3, bestStage: 42, wordsReviewed: '18.7' },
      policy: { playMode: 'solo', soloTimeLimit: 0 }
    })
  }, () => {
    const st = loadState();
    assert.notEqual(st.selectedWbIds[0], WEAK_WB_ID);
    assert.deepEqual(st.soloRecord, { clears: 0, bestStage: 3, wordsReviewed: 19 });
  });

  const prevState = ctx.state;
  ctx.state = {
    ...prevState,
    soloRecord: { clears: 3, bestStage: 3, wordsReviewed: 95 }
  };
  try {
    withMockStorage({}, (store) => {
      saveState();
      const raw = store.get(STORAGE_KEY);
      assert.ok(raw && raw.length < 5000, `persisted state too large: ${raw?.length} bytes`);
      const parsed = JSON.parse(raw);
      assert.deepEqual(parsed.soloRecord, { clears: 3, bestStage: 3, wordsReviewed: 95 });
    });
  } finally {
    ctx.state = prevState;
  }
});

test('buildSoloLineup: Stage 3 Boss supports 30% hidden dragon spawn, non-boss stages never roll dragon, retry preserves lineup', async () => {
  const { buildSoloLineup } = await import('../../js/battle.js');

  const dragonLineup = buildSoloLineup('blaze', 1, { dragonRoll: 0.1 });
  assert.equal(dragonLineup[0].isHiddenDragon, false);
  assert.equal(dragonLineup[1].isHiddenDragon, false);
  assert.notEqual(dragonLineup[0].heroId, 'zakk_mecha');
  assert.notEqual(dragonLineup[1].heroId, 'zakk_mecha');
  assert.equal(dragonLineup[2].boss, true);
  assert.equal(dragonLineup[2].isHiddenDragon, true);
  assert.equal(dragonLineup[2].heroId, 'zakk_mecha');
  assert.equal(dragonLineup[2].gender, 'm');

  const normalLineup = buildSoloLineup('blaze', 1, { dragonRoll: 0.5 });
  assert.equal(normalLineup[2].isHiddenDragon, false);
  assert.notEqual(normalLineup[2].heroId, 'zakk_mecha');

  // Retry preserves exact boss lineup (dragon stays dragon without rerolling)
  const retried = buildSoloLineup('blaze', 1, { retryFrom: { lineup: dragonLineup, stageIdx: 2 } });
  assert.equal(retried[2].heroId, 'zakk_mecha');
  assert.equal(retried[2].isHiddenDragon, true);
});

test('Style 1 Boss resolution: non-dragon bosses resolve to oni_boss with 4-state WebP assets', () => {
  assert.equal(resolveBossHeroId({ boss: true, isHiddenDragon: false, heroId: 'frost' }, 'style1'), 'oni_boss');
  assert.equal(resolveBossHeroId({ boss: true, isHiddenDragon: true, heroId: 'zakk_mecha' }, 'style1'), 'zakk_mecha');
  assert.equal(resolveBossHeroId({ boss: false, isHiddenDragon: false, heroId: 'frost' }, 'style1'), 'frost');
  assert.equal(resolveBossHeroId({ boss: true, isHiddenDragon: false, heroId: 'frost' }, 'style2'), 'frost');

  const oni = getHero('oni_boss', 'style1');
  assert.equal(oni.id, 'oni_boss');
  assert.equal(oni.short, '獄炎修羅');
  assert.equal(oni.isShonen, true);
  assert.equal(oni.hasHiResArt, true);
  const battleSvg = oni.svg('m', { includeStates: true });
  assert.match(battleSvg, /oni_boss_m\.webp/);
  assert.match(battleSvg, /oni_boss_dmg_m\.webp/);
  assert.match(battleSvg, /oni_boss_ko_m\.webp/);
});

test('Style 1 Solo/Endless mob resolution: non-boss stages map to 6 standing-only mob sprites', () => {
  const expectedMap = {
    blaze: 'mob_imp_lancer',
    frost: 'mob_slime_knight',
    volt: 'mob_goblin_rogue',
    sylvia: 'mob_clockwork_gunner',
    titan: 'mob_stone_golem',
    nova: 'mob_phantom_mage'
  };
  for (const [heroId, mobId] of Object.entries(expectedMap)) {
    assert.equal(resolveSoloEnemyHeroId({ boss: false, isHiddenDragon: false, heroId }, 'style1'), mobId);
    assert.equal(resolveSoloEnemyHeroId({ boss: false, isHiddenDragon: false, heroId }, 'style2'), heroId);
    const mob = getHero(mobId, 'style1');
    assert.equal(mob.isMob, true);
    assert.equal(mob.isShonen, true);
    const svg = mob.svg('m', { includeStates: true });
    assert.match(svg, new RegExp(`${mobId}\\.webp`));
    assert.equal(/has-dmg-art|has-ko-art/.test(svg), false, `${mobId} should use standing-only CSS hurt/KO fallback`);
  }
  assert.equal(resolveSoloEnemyHeroId({ boss: true, isHiddenDragon: false, heroId: 'frost' }, 'style1'), 'oni_boss');
  assert.equal(resolveSoloEnemyHeroId({ boss: true, isHiddenDragon: true, heroId: 'zakk_mecha' }, 'style1'), 'zakk_mecha');
});


