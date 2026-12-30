// Unit tests for Style 1 (Shonen) Endless Tower expanded roster (46 Mecha Type Wars units + 8 existing = 54 total).
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HEROES,
  ONI_BOSS_HERO,
  SHONEN_MOB_HEROES,
  SHONEN_MOB_MAP,
  SHONEN_TOWER_BOSS_HEROES,
  SHONEN_TOWER_BOSS_IDS,
  SHONEN_TOWER_MOB_TIERS,
  SHONEN_SPRITE_ASSETS,
  HERO_WIN_QUOTES,
  HERO_LOSE_QUOTES,
  getShonenTowerMobPool,
  pickShonenTowerEnemyId,
  resolveSoloEnemyHeroId,
  getHero,
  renderShonenHeroSvg,
  renderBattleHeroSvg,
  renderHeroPortraitSvg
} from '../../js/heroes.js';
import { generateEndlessFloor } from '../../js/state.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('Shonen tower roster: all 46 imported MTW units + 6 fantasy mobs + 1 oni_boss register assets, quotes, and square SVG framing', () => {
  assert.equal(SHONEN_TOWER_BOSS_IDS.length, 6, 'Expected 6 rotating Shonen tower bosses (oni_boss + 5 MTW bosses)');
  assert.ok(SHONEN_TOWER_BOSS_IDS.includes('oni_boss'));
  assert.ok(SHONEN_TOWER_BOSS_IDS.includes('mtw_enemy_boss'));
  assert.ok(SHONEN_TOWER_BOSS_IDS.includes('mtw_enemy_yokai_gattai'));
  assert.ok(SHONEN_TOWER_BOSS_IDS.includes('mtw_mecha_combine_aegisblade'));
  assert.ok(SHONEN_TOWER_BOSS_IDS.includes('mtw_mecha_combine_railcannon'));
  assert.ok(SHONEN_TOWER_BOSS_IDS.includes('mtw_mecha_combine_skywing'));

  assert.equal(SHONEN_TOWER_MOB_TIERS.tier1.length, 25, 'Tier 1 (F1+) must have 6 existing fantasy mobs + 19 MTW base units');
  assert.equal(SHONEN_TOWER_MOB_TIERS.tier2.length, 16, 'Tier 2 (F11+) must unlock 16 MTW elite/evo/humanoid units');
  assert.equal(SHONEN_TOWER_MOB_TIERS.tier3.length, 6, 'Tier 3 (F21+) must unlock 6 MTW deep/humanoid_evo units');

  const allMobIds = [
    ...SHONEN_TOWER_MOB_TIERS.tier1,
    ...SHONEN_TOWER_MOB_TIERS.tier2,
    ...SHONEN_TOWER_MOB_TIERS.tier3
  ];
  assert.equal(new Set(allMobIds).size, 47, 'All 47 tower mob IDs must be unique across tiers');

  const allMtwIds = [
    ...SHONEN_TOWER_BOSS_IDS.filter(id => id.startsWith('mtw_')),
    ...allMobIds.filter(id => id.startsWith('mtw_'))
  ];
  assert.equal(allMtwIds.length, 46, 'Expected exactly 46 imported MTW units (5 bosses + 41 mobs)');

  for (const id of allMtwIds) {
    const hero = getHero(id, 'style1');
    const asset = SHONEN_SPRITE_ASSETS[id];
    assert.ok(asset, `${id} must exist in SHONEN_SPRITE_ASSETS`);
    assert.equal(asset.square, true, `${id} must declare square: true for 256x256 framing`);
    assert.ok(fs.existsSync(path.join(ROOT, asset.m)), `${id} WebP must exist on disk at ${asset.m}`);
    assert.ok(Array.isArray(HERO_WIN_QUOTES[id]) && HERO_WIN_QUOTES[id].length >= 1, `${id} must have win quote`);
    assert.ok(typeof HERO_LOSE_QUOTES[id] === 'string' && HERO_LOSE_QUOTES[id].length >= 6, `${id} must have lose quote`);
    assert.equal(hero.isShonen, true, `${id} must resolve as style1 Shonen hero`);
    assert.equal(hero.hasHiResArt, true, `${id} must set hasHiResArt`);

    const svg = renderShonenHeroSvg(id, 'm', { includeStates: true });
    assert.match(svg, /x="8" y="16" width="164" height="164"/, `${id} must render with square ground-aligned image box`);
    assert.ok(svg.includes(asset.m), `${id} SVG must reference ${asset.m}`);

    const battleSvg = renderBattleHeroSvg(hero, 'm', 'inferno');
    assert.ok(battleSvg.includes('mut-inferno'), `${id} must support Endless mutation overlays`);

    const portraitSvg = renderHeroPortraitSvg(hero, 'm');
    assert.ok(portraitSvg.includes(`viewBox="${asset.portraitVbM}"`), `${id} portrait must use its square portrait viewBox (${asset.portraitVbM})`);
  }
});

test('Shonen tower tiers: getShonenTowerMobPool unlocks progressively at F1, F11, and F21', () => {
  assert.equal(getShonenTowerMobPool(1).length, 25);
  assert.equal(getShonenTowerMobPool(10).length, 25);
  assert.equal(getShonenTowerMobPool(11).length, 41);
  assert.equal(getShonenTowerMobPool(20).length, 41);
  assert.equal(getShonenTowerMobPool(21).length, 47);
  assert.equal(getShonenTowerMobPool(99).length, 47);
});

test('Shonen tower picker: avoids recent 12 mobs on normal floors, avoids recent 3 bosses on Boss floors, and preserves Hidden Dragon', () => {
  const f1 = generateEndlessFloor(1, { heroIds: HEROES.map(h => h.id) });
  const recent12 = SHONEN_TOWER_MOB_TIERS.tier1.slice(0, 12);
  for (let i = 0; i < 30; i++) {
    const picked = pickShonenTowerEnemyId(f1, { recentEnemyIds: recent12, rng: () => i / 30 });
    assert.ok(SHONEN_MOB_HEROES[picked], `Picked "${picked}" must be a valid mob`);
    assert.ok(!recent12.includes(picked), `Picked mob "${picked}" must not repeat within recent 12`);
  }

  const f5Boss = { floor: 5, boss: true, isHiddenDragon: false, heroId: 'blaze' };
  const recent3Bosses = SHONEN_TOWER_BOSS_IDS.slice(0, 3);
  const seenBosses = new Set();
  for (let i = 0; i < 12; i++) {
    const picked = pickShonenTowerEnemyId(f5Boss, { recentBossIds: recent3Bosses, rng: () => i / 12 });
    assert.ok(SHONEN_TOWER_BOSS_HEROES[picked], `Picked boss "${picked}" must be a valid tower boss`);
    assert.ok(!recent3Bosses.includes(picked), `Picked boss "${picked}" must not repeat within recent 3`);
    seenBosses.add(picked);
  }
  assert.equal(seenBosses.size, 3, 'All remaining 3 non-recent rotating bosses must be reachable');

  const f10Dragon = { floor: 10, boss: true, isHiddenDragon: true, heroId: 'zakk_mecha' };
  assert.equal(pickShonenTowerEnemyId(f10Dragon), 'zakk_mecha', 'Hidden Dragon floors must always stay zakk_mecha');
});

test('resolveSoloEnemyHeroId: honors towerEnemyId only in style1, preserves Solo 3-stage fallback and style2 heroes', () => {
  const endlessMobFloor = { floor: 12, boss: false, isHiddenDragon: false, heroId: 'volt', towerEnemyId: 'mtw_enemy_kitsune' };
  assert.equal(resolveSoloEnemyHeroId(endlessMobFloor, 'style1'), 'mtw_enemy_kitsune');
  assert.equal(resolveSoloEnemyHeroId(endlessMobFloor, 'style2'), 'volt', 'Style 2 must ignore style1 towerEnemyId');

  const endlessBossFloor = { floor: 15, boss: true, isHiddenDragon: false, heroId: 'titan', towerEnemyId: 'mtw_mecha_combine_aegisblade' };
  assert.equal(resolveSoloEnemyHeroId(endlessBossFloor, 'style1'), 'mtw_mecha_combine_aegisblade');
  assert.equal(resolveSoloEnemyHeroId(endlessBossFloor, 'style2'), 'titan');

  const hiddenDragonFloor = { floor: 10, boss: true, isHiddenDragon: true, heroId: 'zakk_mecha', towerEnemyId: 'mtw_enemy_boss' };
  assert.equal(resolveSoloEnemyHeroId(hiddenDragonFloor, 'style1'), 'zakk_mecha');
  assert.equal(resolveSoloEnemyHeroId(hiddenDragonFloor, 'style2'), 'zakk_mecha');

  // Solo 3-stage mode has no towerEnemyId -> keeps existing SHONEN_MOB_MAP and oni_boss fallback
  const soloStage1 = { stage: 1, boss: false, isHiddenDragon: false, heroId: 'frost' };
  const soloStage3 = { stage: 3, boss: true, isHiddenDragon: false, heroId: 'blaze' };
  assert.equal(resolveSoloEnemyHeroId(soloStage1, 'style1'), SHONEN_MOB_MAP.frost);
  assert.equal(resolveSoloEnemyHeroId(soloStage3, 'style1'), ONI_BOSS_HERO.id);
});

test('battle.js & battle-hud.js: wire towerEnemyId selection, anti-repeat tracking, and giant boss class for all rotating bosses', () => {
  const battleSrc = fs.readFileSync(path.join(ROOT, 'js/battle.js'), 'utf8');
  const hudSrc = fs.readFileSync(path.join(ROOT, 'js/battle-hud.js'), 'utf8');
  assert.match(battleSrc, /floor1\.towerEnemyId\s*=\s*pickShonenTowerEnemyId\(/);
  assert.match(battleSrc, /recentTowerEnemyIds:/);
  assert.match(battleSrc, /recentTowerBossIds:/);
  assert.match(battleSrc, /Boolean\(h2\.isBoss\)/);
  assert.match(hudSrc, /nextFloorCfg\.towerEnemyId\s*=\s*pickShonenTowerEnemyId\(/);
  assert.match(hudSrc, /solo\.recentTowerEnemyIds\s*=/);
  assert.match(hudSrc, /solo\.recentTowerBossIds\s*=/);
  assert.match(hudSrc, /Boolean\(h2\.isBoss\)/);
});
