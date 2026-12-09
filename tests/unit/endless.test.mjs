// Dedicated unit tests for Endless Tower mode (mutations, blessings, floor generator, policy/record persistence, mutation SVG overlays).
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ctx,
  DEFAULT_POLICY,
  STORAGE_KEY,
  ENDLESS_MUTATIONS,
  ENDLESS_BLESSINGS,
  BOSS_HIDDEN_DRAGON_CHANCE,
  MAX_ENDLESS_DEF_BONUS,
  MAX_ENDLESS_TOTAL_DEF,
  ENDLESS_MIRROR_CHANCE,
  getEndlessMutation,
  generateEndlessFloor,
  applyEndlessFloorStats,
  calcEndlessOverloadReq,
  calcEndlessMirrorReflectRate,
  calcReverseHealPurifyDmg,
  rollBossMirrorShield,
  sanitizePolicy,
  sanitizeEndlessRecord,
  loadState,
  saveState
} from '../../js/state.js';
import { HEROES, getHero, renderBattleHeroSvg } from '../../js/heroes.js';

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

test('ENDLESS_MUTATIONS: defines 7 distinct mutations with valid fields and lookup helper', () => {
  const expectedIds = ['demon', 'inferno', 'frost', 'volt', 'phantom', 'golden', 'void'];
  assert.equal(ENDLESS_MUTATIONS.length, 7);
  assert.deepEqual(ENDLESS_MUTATIONS.map(m => m.id), expectedIds);

  const icons = new Set();
  const prefix1s = new Set();
  const prefix2s = new Set();
  const traits = new Set();
  const classes = new Set();

  for (const m of ENDLESS_MUTATIONS) {
    assert.equal(typeof m.id, 'string');
    assert.ok(m.id.length > 0);
    assert.equal(typeof m.icon, 'string');
    assert.ok(m.icon.length > 0);
    assert.equal(typeof m.prefix1, 'string');
    assert.ok(m.prefix1.length > 0);
    assert.equal(typeof m.prefix2, 'string');
    assert.ok(m.prefix2.length > 0);
    assert.equal(typeof m.traitShort, 'string');
    assert.ok(m.traitShort.length > 0);
    assert.equal(m.cssClass, `mut-${m.id}`);

    icons.add(m.icon);
    prefix1s.add(m.prefix1);
    prefix2s.add(m.prefix2);
    traits.add(m.traitShort);
    classes.add(m.cssClass);

    assert.deepEqual(getEndlessMutation(m.id), m);
  }

  assert.equal(icons.size, 7, 'mutation icons/badges must be distinct');
  assert.equal(prefix1s.size, 7, 'Style 1 mutation prefixes must be distinct');
  assert.equal(prefix2s.size, 7, 'Style 2 mutation prefixes must be distinct');
  assert.equal(traits.size, 7, 'mutation short traits must be distinct');
  assert.equal(classes.size, 7, 'mutation CSS classes must be distinct');

  assert.equal(getEndlessMutation(null), null);
  assert.equal(getEndlessMutation(''), null);
  assert.equal(getEndlessMutation('unknown_mut'), null);
});

test('ENDLESS_BLESSINGS: defines 4 valid blessings and includes NO instant full-energy blessing', () => {
  assert.equal(ENDLESS_BLESSINGS.length, 4);
  const expectedIds = ['full_heal', 'atk_up', 'hint_cap', 'ult_up'];
  assert.deepEqual(ENDLESS_BLESSINGS.map(b => b.id), expectedIds);

  const titles = new Set();
  for (const b of ENDLESS_BLESSINGS) {
    assert.equal(typeof b.id, 'string');
    assert.equal(typeof b.icon, 'string');
    assert.ok(b.icon.length > 0);
    assert.equal(typeof b.title, 'string');
    assert.ok(b.title.length > 0);
    assert.equal(typeof b.desc, 'string');
    assert.ok(b.desc.length > 0);
    titles.add(b.title);

    // Guard against reintroducing an instant full-energy blessing
    assert.equal(/energy/i.test(b.id), false, `unexpected energy blessing id: ${b.id}`);
    assert.equal(/能量|滿氣|蓄滿/.test(b.title + b.desc), false, `unexpected instant energy blessing copy: ${b.title} / ${b.desc}`);
    // Guard against ambiguous 本輪, bookish filler, and title/desc echo
    assert.equal(/本輪|立即回復|上限|次數|傷害/.test(b.title + b.desc), false, `redundant blessing copy: ${b.title} / ${b.desc}`);
    assert.equal(b.desc.length <= 6, true, `blessing desc should stay concise timing tag: ${b.desc}`);
  }
  const byId = Object.fromEntries(ENDLESS_BLESSINGS.map(b => [b.id, b]));
  assert.equal(byId.full_heal.desc, '立刻生效');
  assert.equal(byId.atk_up.desc, '整場生效');
  assert.equal(byId.hint_cap.desc, '每層生效');
  assert.equal(byId.ult_up.desc, '整場生效');
  assert.equal(titles.size, 4);
});

test('generateEndlessFloor: floors 1..25 enforce mutation cadence, boss rules, deepStage, theme cycle, HP & counter caps', () => {
  const heroIds = HEROES.map(h => h.id);
  const nonBossMutIds = new Set(ENDLESS_MUTATIONS.filter(m => m.id !== 'void').map(m => m.id));
  const recentHeroIds = [];
  const recentMutations = [];
  const floors = [];

  for (let f = 1; f <= 25; f++) {
    const cfg = generateEndlessFloor(f, {
      p1HeroId: 'blaze',
      hpScale: 1,
      recentHeroIds,
      recentMutations,
      heroIds
    });
    floors.push(cfg);
    recentHeroIds.push(cfg.heroId);
    if (cfg.mutationId && cfg.mutationId !== 'void') {
      recentMutations.push(cfg.mutationId);
    }

    assert.equal(cfg.floor, f);
    assert.equal(cfg.stage, f);
    assert.equal(cfg.label, `第 ${f} 層`);
    assert.ok(heroIds.includes(cfg.heroId) || (cfg.boss && cfg.heroId === 'zakk_mecha'), `invalid heroId at F${f}: ${cfg.heroId}`);
    assert.ok(cfg.gender === 'm' || cfg.gender === 'f');

    // F1 avoids mirror match with P1 hero
    if (f === 1) {
      assert.notEqual(cfg.heroId, 'blaze');
    }

    // F1-F2 unmutated, every 5th is void boss, F3+ non-boss mutated
    if (f % 5 === 0) {
      assert.equal(cfg.boss, true, `F${f} must be boss`);
      assert.equal(cfg.mutationId, 'void', `F${f} boss must use void mutation`);
      assert.equal(cfg.mutation?.id, 'void');
      assert.equal(cfg.hasShield, f >= 10, `F${f} boss hasShield must be ${f >= 10}`);
      assert.equal(cfg.phantomShield, false);
    } else if (f <= 2) {
      assert.equal(cfg.boss, false);
      assert.equal(cfg.mutationId, null);
      assert.equal(cfg.mutation, null);
      assert.equal(cfg.hasShield, false);
      assert.equal(cfg.phantomShield, false);
    } else {
      assert.equal(cfg.boss, false);
      assert.ok(nonBossMutIds.has(cfg.mutationId), `F${f} should have non-boss mutation, got ${cfg.mutationId}`);
      assert.equal(cfg.mutation?.id, cfg.mutationId);
      assert.equal(cfg.hasShield, false);
      assert.equal(cfg.phantomShield, cfg.mutationId === 'phantom');
    }

    // deepStage progression: 0 for F1-5, 1 for F6-10, 2 for F11+
    const expectedDeep = f >= 11 ? 2 : (f >= 6 ? 1 : 0);
    assert.equal(cfg.deepStage, expectedDeep, `unexpected deepStage at F${f}`);

    // Theme cycling within each 5-floor block: 1-2 ai-easy, 3-4 ai-normal, 5 ai-hard
    const mod = ((f - 1) % 5) + 1;
    const expectedTheme = mod <= 2 ? 'ai-easy' : (mod <= 4 ? 'ai-normal' : 'ai-hard');
    assert.equal(cfg.theme, expectedTheme, `unexpected theme at F${f}`);

    // Counterattack caps (boss always stronger than adjacent regular floors from F5..F25)
    if (cfg.boss) {
      assert.ok(cfg.counterDmg <= 540, `boss counterDmg exceeded cap at F${f}: ${cfg.counterDmg}`);
    } else if (cfg.mutationId === 'demon') {
      assert.ok(cfg.counterDmg <= 520, `demon counterDmg exceeded cap at F${f}: ${cfg.counterDmg}`);
    } else {
      assert.ok(cfg.counterDmg <= 480, `normal counterDmg exceeded cap at F${f}: ${cfg.counterDmg}`);
    }
  }

  // Hero no-repeat within last 4 floors (every window of 4 consecutive floors has 4 distinct heroes)
  for (let i = 3; i < floors.length; i++) {
    const win = floors.slice(i - 3, i + 1).map(c => c.heroId);
    assert.equal(new Set(win).size, 4, `hero repeated within 4 floors at F${i + 1}: ${win.join(',')}`);
  }

  // Non-boss mutation no-repeat within last 3 mutated floors (every 3 consecutive mutated non-boss floors are distinct)
  const mutatedNonBoss = floors.filter(c => !c.boss && c.mutationId);
  for (let i = 2; i < mutatedNonBoss.length; i++) {
    const win = mutatedNonBoss.slice(i - 2, i + 1).map(c => c.mutationId);
    assert.equal(new Set(win).size, 3, `mutation repeated within 3 floors: ${win.join(',')}`);
  }

  // Progressive Boss HP & counterDmg scaling across F5 < F10 < F15 < F20 < F25, and Boss baseCounter > prior regular floor
  const bosses = floors.filter(c => c.boss);
  assert.deepEqual(bosses.map(b => b.floor), [5, 10, 15, 20, 25]);
  for (let i = 1; i < bosses.length; i++) {
    assert.ok(bosses[i].hp > bosses[i - 1].hp, `boss HP did not scale from F${bosses[i - 1].floor} to F${bosses[i].floor}`);
    assert.ok(bosses[i].baseCounterDmg > bosses[i - 1].baseCounterDmg, `boss counterDmg did not scale from F${bosses[i - 1].floor} to F${bosses[i].floor}`);
  }
  for (const b of bosses) {
    const prevFloor = floors[b.floor - 2];
    assert.ok(
      b.baseCounterDmg > prevFloor.baseCounterDmg,
      `boss F${b.floor} counter (${b.baseCounterDmg}) must exceed prior floor F${prevFloor.floor} (${prevFloor.baseCounterDmg})`
    );
  }

  // Progressive non-boss base HP scaling (normalize golden's 1.15x & undying_core's 0.65x to compare underlying curve)
  const nonBosses = floors.filter(c => !c.boss);
  const normHp = (c) => {
    let base = c.hp;
    if (c.specialtyId === 'undying_core') base = base / 0.65;
    if (c.mutationId === 'golden') base = base / 1.15;
    return Math.round(base);
  };
  for (let i = 1; i < nonBosses.length; i++) {
    assert.ok(
      normHp(nonBosses[i]) > normHp(nonBosses[i - 1]),
      `non-boss base HP did not scale from F${nonBosses[i - 1].floor} (${normHp(nonBosses[i - 1])}) to F${nonBosses[i].floor} (${normHp(nonBosses[i])})`
    );
  }
  const f9Base = generateEndlessFloor(9, { hpScale: 1, specialtyRoll: 1 });
  const f9Undying = generateEndlessFloor(9, { hpScale: 1, specialtyId: 'undying_core' });
  assert.equal(f9Undying.specialtyId, 'undying_core');
  assert.equal(Math.round(normHp(f9Undying) / 10), Math.round(normHp(f9Base) / 10), 'undying_core HP should scale cleanly at 0.65x base HP');

  // Verify extreme floor counterattack cap holds even at F100/F101, Blitz 1000-HP scaling, and Infinity floor guard
  const f100 = generateEndlessFloor(100, { hpScale: 1 });
  const f101 = generateEndlessFloor(101, { hpScale: 1 });
  assert.equal(f100.counterDmg, 540);
  assert.ok(f101.counterDmg <= 520);
  assert.ok(f101.baseCounterDmg <= 480);

  const blitzBoss = generateEndlessFloor(15, { hpScale: 0.5 });
  assert.equal(blitzBoss.counterDmg, Math.round(440 * 0.5));
  assert.equal(blitzBoss.infernoBurn, 20);

  const infFloor = generateEndlessFloor(Infinity, { hpScale: 1 });
  assert.equal(infFloor.floor, 1);
  assert.ok(Number.isFinite(infFloor.hp));
});

test('generateEndlessFloor: golden never spawns before F7 and can spawn at F7+', () => {
  for (let f = 1; f <= 6; f++) {
    for (let trial = 0; trial < 80; trial++) {
      const cfg = generateEndlessFloor(f, { recentMutations: ['demon', 'inferno'] });
      assert.notEqual(cfg.mutationId, 'golden', `golden spawned illegally on F${f}`);
    }
  }

  let sawGoldenAt7Plus = false;
  for (let trial = 0; trial < 200; trial++) {
    const cfg = generateEndlessFloor(7 + (trial % 3), { recentMutations: ['demon', 'inferno'] });
    if (cfg.mutationId === 'golden') {
      sawGoldenAt7Plus = true;
      break;
    }
  }
  assert.equal(sawGoldenAt7Plus, true, 'expected golden mutation to spawn at F7+ within 200 trials');
});

test('generateEndlessFloor & applyEndlessFloorStats: defense scales +4% per 5-floor tier up to +40% and total DEF caps at 50%', () => {
  assert.equal(generateEndlessFloor(1).defBonus, 0);
  assert.equal(generateEndlessFloor(4).defBonus, 0);
  assert.equal(generateEndlessFloor(5).defBonus, 4);
  assert.equal(generateEndlessFloor(9).defBonus, 4);
  assert.equal(generateEndlessFloor(10).defBonus, 8);
  assert.equal(generateEndlessFloor(25).defBonus, 20);
  assert.equal(generateEndlessFloor(50).defBonus, MAX_ENDLESS_DEF_BONUS);
  assert.equal(generateEndlessFloor(100).defBonus, MAX_ENDLESS_DEF_BONUS);

  const voltBase = { hp: 1800, atk: 115, def: 0, mag: 260, ult: 420, zakkBuff: false };
  const titanBase = { hp: 2450, atk: 90, def: 22, mag: 360, ult: 280, zakkBuff: false };

  const f15Volt = applyEndlessFloorStats(voltBase, generateEndlessFloor(15));
  assert.equal(f15Volt.def, 12);
  assert.equal(voltBase.def, 0, 'applyEndlessFloorStats must not mutate base stats');

  const f50Titan = applyEndlessFloorStats(titanBase, generateEndlessFloor(50));
  assert.equal(f50Titan.def, MAX_ENDLESS_TOTAL_DEF, 'total defense must cap at 50% so normal hits stay viable');
});

test('generateEndlessFloor: 30% hidden dragon (zakk_mecha) spawns only on Boss floors and never on regular floors', () => {
  assert.equal(BOSS_HIDDEN_DRAGON_CHANCE, 0.30);
  for (const f of [1, 2, 3, 4, 6, 9, 11, 14]) {
    const cfg = generateEndlessFloor(f, { dragonRoll: 0.01 });
    assert.equal(cfg.isHiddenDragon, false, `F${f} must never spawn hidden dragon`);
    assert.notEqual(cfg.heroId, 'zakk_mecha');
  }

  const bossDragon = generateEndlessFloor(5, { dragonRoll: 0.29 });
  assert.equal(bossDragon.boss, true);
  assert.equal(bossDragon.isHiddenDragon, true);
  assert.equal(bossDragon.heroId, 'zakk_mecha');
  assert.equal(bossDragon.gender, 'm');
  assert.equal(bossDragon.mutationId, 'void');

  const bossRegular = generateEndlessFloor(5, { dragonRoll: 0.30 });
  assert.equal(bossRegular.isHiddenDragon, false);
  assert.notEqual(bossRegular.heroId, 'zakk_mecha');

  // Empirical distribution check over 400 random F5 boss rolls (~30% expected)
  let dragonCount = 0;
  for (let i = 0; i < 400; i++) {
    if (generateEndlessFloor(5).isHiddenDragon) dragonCount++;
  }
  assert.ok(dragonCount >= 70 && dragonCount <= 180, `unexpected hidden dragon rate: ${dragonCount}/400`);
});

test('Endless Boss archetypes: F5 standard, F10/20/30 guaranteed Mecha Dragon reverse_heal, F15/25/35 super_only + 2/5 mirror shield', () => {
  // F5 stays standard Boss (keeps 30% surprise dragon roll, no mirror shield)
  const f5 = generateEndlessFloor(5, { dragonRoll: 0.99 });
  assert.equal(f5.bossArchetype, 'standard');
  assert.equal(f5.mirrorChance, 0);
  assert.equal(f5.mirrorReflectRate, 0);

  // Every 10th floor (F10/20/30) ALWAYS spawns Mecha Dragon with reverse_heal even when dragonRoll = 0.99
  for (const floor of [10, 20, 30]) {
    const cfg = generateEndlessFloor(floor, { dragonRoll: 0.99 });
    assert.equal(cfg.boss, true);
    assert.equal(cfg.bossArchetype, 'reverse_heal');
    assert.equal(cfg.isHiddenDragon, true, `F${floor} must guarantee Mecha Dragon`);
    assert.equal(cfg.heroId, 'zakk_mecha');
    assert.equal(cfg.mirrorChance, 0);
    assert.equal(cfg.title, '機甲龍王降臨');
  }

  // F15/25/35 spawn 6-hero Void Bosses with super_only + 2/5 (40%) mirror shield & scaling reflect rate
  assert.equal(ENDLESS_MIRROR_CHANCE, 0.40);
  const expectedReflect = { 15: 1.4, 25: 2.0, 35: 2.2 };
  for (const [fStr, expRate] of Object.entries(expectedReflect)) {
    const f = Number(fStr);
    const cfg = generateEndlessFloor(f, { dragonRoll: 0.01 });
    assert.equal(cfg.boss, true);
    assert.equal(cfg.bossArchetype, 'super_only');
    assert.equal(cfg.isHiddenDragon, false, `F${f} should showcase 6-hero Void Bosses`);
    assert.notEqual(cfg.heroId, 'zakk_mecha');
    assert.equal(cfg.mirrorChance, 0.40);
    assert.equal(cfg.mirrorReflectRate, expRate);
    assert.equal(calcEndlessMirrorReflectRate(f), expRate);
    assert.equal(cfg.title, '魔神降臨');
  }

  // Overload requirement scales cleanly with ult_up blessings and floors at 5
  assert.equal(calcEndlessOverloadReq(0), 8);
  assert.equal(calcEndlessOverloadReq(0.25), 7);
  assert.equal(calcEndlessOverloadReq(0.50), 6);
  assert.equal(calcEndlessOverloadReq(0.75), 5);
  assert.equal(calcEndlessOverloadReq(1.50), 5);

  // Reverse-heal Purify damage protects low-mag heroes (>= 28% Boss maxHp), honors atk/ult blessings, and applies 1.5x Miracle Crit above floor
  assert.equal(calcReverseHealPurifyDmg(2550, 260, null), 714);
  assert.equal(calcReverseHealPurifyDmg(2550, 480, null), 1152);
  assert.equal(calcReverseHealPurifyDmg(2550, 260, { atkBonus: 0.30, ultBonus: 0.50 }), 1071);
  assert.equal(calcReverseHealPurifyDmg(4750, 260, null, false), 1330);
  assert.equal(calcReverseHealPurifyDmg(4750, 260, null, true), 1995, 'Miracle Purify crit must scale 1.5x above the 28% Boss floor on F30');

  // Mirror shield roll respects 2/5 threshold, justBroke anti-repeat guard, and non-number safety
  const f15 = generateEndlessFloor(15);
  assert.equal(rollBossMirrorShield(f15, false, 0.0), true);
  assert.equal(rollBossMirrorShield(f15, false, 0.399), true);
  assert.equal(rollBossMirrorShield(f15, false, 0.40), false);
  assert.equal(rollBossMirrorShield(f15, true, 0.01), false, 'justBroke must prevent immediate back-to-back mirror shield');
  assert.equal(rollBossMirrorShield(f15, false, null), false);
  assert.equal(rollBossMirrorShield(f5, false, 0.01), false);
});

test('sanitizePolicy & sanitizeEndlessRecord & localStorage budget (<3KB)', () => {
  const pEndless = sanitizePolicy({ playMode: 'endless', timeLimit: 8, soloTimeLimit: 15 });
  assert.equal(pEndless.playMode, 'endless');
  assert.equal(pEndless.timeLimit, 8);
  assert.equal(pEndless.soloTimeLimit, 15);

  const pInvalidSoloTime = sanitizePolicy({ playMode: 'endless', soloTimeLimit: 99 });
  assert.equal(pInvalidSoloTime.playMode, 'endless');
  assert.equal(pInvalidSoloTime.soloTimeLimit, DEFAULT_POLICY.soloTimeLimit);

  assert.deepEqual(sanitizeEndlessRecord(null), { bestFloor: 0, totalFloors: 0, bestRunWords: 0 });
  assert.deepEqual(sanitizeEndlessRecord(undefined), { bestFloor: 0, totalFloors: 0, bestRunWords: 0 });
  assert.deepEqual(
    sanitizeEndlessRecord({ bestFloor: -5, totalFloors: '12.6', bestRunWords: 'bad' }),
    { bestFloor: 0, totalFloors: 13, bestRunWords: 0 }
  );
  assert.deepEqual(
    sanitizeEndlessRecord({ bestFloor: 14, totalFloors: 42, bestRunWords: 68 }),
    { bestFloor: 14, totalFloors: 42, bestRunWords: 68 }
  );

  // loadState sanitizes persisted endlessRecord & playMode
  withMockStorage({
    [STORAGE_KEY]: JSON.stringify({
      rosterVersion: 5,
      defaultTimeVersion: 1,
      policy: { playMode: 'endless', soloTimeLimit: 10 },
      endlessRecord: { bestFloor: '9.4', totalFloors: -2, bestRunWords: 37 }
    })
  }, () => {
    const st = loadState();
    assert.equal(st.policy.playMode, 'endless');
    assert.equal(st.policy.soloTimeLimit, 10);
    assert.deepEqual(st.endlessRecord, { bestFloor: 9, totalFloors: 0, bestRunWords: 37 });
  });

  // saveState keeps localStorage payload strictly under 3KB budget
  const prevState = ctx.state;
  ctx.state = {
    ...prevState,
    policy: sanitizePolicy({ playMode: 'endless', soloTimeLimit: 0 }),
    endlessRecord: { bestFloor: 15, totalFloors: 63, bestRunWords: 88 }
  };
  try {
    withMockStorage({}, (store) => {
      saveState();
      const raw = store.get(STORAGE_KEY);
      assert.ok(raw, 'expected state to be persisted');
      const byteLen = Buffer.byteLength(raw, 'utf8');
      assert.ok(byteLen < 3072, `persisted state exceeded 3KB budget: ${byteLen} bytes`);
      const parsed = JSON.parse(raw);
      assert.equal(parsed.policy.playMode, 'endless');
      assert.deepEqual(parsed.endlessRecord, { bestFloor: 15, totalFloors: 63, bestRunWords: 88 });
    });
  } finally {
    ctx.state = prevState;
  }
});

test('renderBattleHeroSvg: injects .mutation-fx-bg before <image and .mutation-fx after <image with zero id attrs, and omits both when null/omitted', () => {
  const mutIds = ENDLESS_MUTATIONS.map(m => m.id);
  const styles = ['style1', 'style2'];

  for (const style of styles) {
    const hero = getHero('blaze', style);
    for (const gender of ['m', 'f']) {
      const svgOmitted = renderBattleHeroSvg(hero, gender);
      const svgNull = renderBattleHeroSvg(hero, gender, null);
      const svgInvalid = renderBattleHeroSvg(hero, gender, 'not-a-mutation');

      for (const [label, svg] of [['omitted', svgOmitted], ['null', svgNull], ['invalid', svgInvalid]]) {
        assert.ok(svg.includes('preserveAspectRatio="xMidYMax meet"'), `${style}/${gender} ${label} missing preserveAspectRatio="xMidYMax meet"`);
        assert.equal(svg.includes('mutation-fx-bg'), false, `${style}/${gender} ${label} should have no .mutation-fx-bg`);
        assert.equal(svg.includes('mutation-fx'), false, `${style}/${gender} ${label} should have no .mutation-fx`);
      }

      for (const mutId of mutIds) {
        const svg = renderBattleHeroSvg(hero, gender, mutId);
        assert.ok(svg.includes('preserveAspectRatio="xMidYMax meet"'), `${style}/${gender}/${mutId} missing preserveAspectRatio="xMidYMax meet"`);
        const bgMarker = `<g class="mutation-fx-bg mut-${mutId}">`;
        const fgMarker = `<g class="mutation-fx mut-${mutId}">`;
        const bgIdx = svg.indexOf(bgMarker);
        const firstImgIdx = svg.indexOf('<image');
        const lastImgIdx = svg.lastIndexOf('<image');
        const fgIdx = svg.indexOf(fgMarker);
        const endSvgIdx = svg.lastIndexOf('</svg>');

        assert.ok(bgIdx >= 0, `${style}/${gender}/${mutId} missing ${bgMarker}`);
        assert.ok(firstImgIdx > bgIdx, `${style}/${gender}/${mutId} .mutation-fx-bg must appear before <image`);
        assert.ok(fgIdx > lastImgIdx, `${style}/${gender}/${mutId} .mutation-fx must appear after <image`);
        assert.ok(endSvgIdx > fgIdx, `${style}/${gender}/${mutId} .mutation-fx must precede </svg>`);

        const bgSlice = svg.slice(bgIdx, firstImgIdx).trim();
        const fgSlice = svg.slice(fgIdx, endSvgIdx);
        assert.ok(bgSlice.endsWith('</g>'), `${style}/${gender}/${mutId} .mutation-fx-bg must close </g>`);
        assert.ok(fgSlice.endsWith('</g>'), `${style}/${gender}/${mutId} .mutation-fx must close </g>`);
        assert.equal(
          /\bid\s*=/.test(bgSlice),
          false,
          `${style}/${gender}/${mutId} .mutation-fx-bg SVG must contain zero id= attributes`
        );
        assert.equal(
          /\bid\s*=/.test(fgSlice),
          false,
          `${style}/${gender}/${mutId} .mutation-fx SVG must contain zero id= attributes`
        );
      }
    }
  }
});
