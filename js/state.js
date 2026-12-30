/* ================= STATE, POLICY & STORAGE MODULE ================= */
import { DEFAULT_HERO_STATS } from './heroes.js';
import { DEFAULT_WORDBANKS, getWordbankTag } from './wordbanks.js';
import {
  createDefaultEndlessHall,
  sanitizeEndlessHall,
  sanitizeEndlessCheckpoints
} from './endless-meta.js';
export * from './endless-meta.js';

export const DEFAULT_POLICY = {
  playMode: 'dual',      // dual | ai | turn | solo | endless
  qType: 'en2zh',        // en2zh | zh2en | listen | listen2en | cloze | mix
  timeLimit: 10,         // seconds, 0 = unlimited
  soloTimeLimit: 0,      // seconds for solo challenge mode, 0 = unlimited (default)
  endlessStartFloor: 1,  // 1 | 6 | 11 | 16 | 21 (jump-start floor for Endless Tower)
  maxHp: 2000,
  wrongReview: true,
  starWeight: 2,
  wrongRule: 'heal_opp', // heal_opp | hurt_self | streak_only
  autoTts: true,
  aiLevel: 'normal',     // easy | normal | hard
  shieldEnabled: true,
  superReq: 3,
  p1BonusTime: 0,
  p1DmgMult: 1,
  p2BonusTime: 0,
  p2DmgMult: 1,
  pinEnabled: false,
  pinCode: '1234',
  rosterEnabled: true,
  splitWb: false,
  artStyle: 'style1',    // style1 (熱血王道) | style2 (賽博漫畫)
  bgmTrack: 'auto',      // auto | random | 1A | 1B | 1C | 2A | 2B | 2C
  bgmOn: true,
  soundOn: true,
  daylight: false,
  turnSpeedup: true
};

export const WEAK_WB_ID = 'wb-weak-auto';

export const SOLO_STAGES = [
  { stage: 1, theme: 'ai-easy',   hp: 1000, counterDmg: 180, label: '第 1 關', title: '暖身守門', boss: false },
  { stage: 2, theme: 'ai-normal', hp: 1500, counterDmg: 240, label: '第 2 關', title: '進階強敵', boss: false },
  { stage: 3, theme: 'ai-hard',   hp: 2200, counterDmg: 300, label: '魔王關',  title: '終極魔王', boss: true }
];

export const ENDLESS_MUTATIONS = [
  { id: 'demon',   icon: '😈', prefix1: '魔化', prefix2: '黑化', traitShort: '反擊更痛',   cssClass: 'mut-demon' },
  { id: 'inferno', icon: '🔥', prefix1: '狂焰', prefix2: '過熱', traitShort: '反擊灼傷',   cssClass: 'mut-inferno' },
  { id: 'frost',   icon: '❄️', prefix1: '霜獄', prefix2: '極寒', traitShort: '冰甲減傷',   cssClass: 'mut-frost' },
  { id: 'volt',    icon: '⚡', prefix1: '雷煞', prefix2: '超載', traitShort: '三擊蓄力',   cssClass: 'mut-volt' },
  { id: 'phantom', icon: '👻', prefix1: '幽影', prefix2: '幻影', traitShort: '開場薄盾',   cssClass: 'mut-phantom' },
  { id: 'golden',  icon: '👑', prefix1: '黃金', prefix2: '極金', traitShort: '擊敗大補血', cssClass: 'mut-golden' },
  { id: 'void',    icon: '🌌', prefix1: '魔神', prefix2: '深淵', traitShort: '蓄力重擊',   cssClass: 'mut-void' }
];

export const ENDLESS_BLESSINGS = [
  { id: 'full_heal', icon: '❤️', title: '血量全滿',    desc: '立刻生效' },
  { id: 'atk_up',    icon: '⚔️', title: '一般攻擊 +15%', desc: '整場生效' },
  { id: 'hint_cap',  icon: '💡', title: '提示 +1',     desc: '每層生效' },
  { id: 'ult_up',    icon: '⚡', title: '必殺技 +25%',  desc: '整場生效' }
];

export const ENDLESS_MILESTONE_BLESSINGS = [
  { id: 'aura_atk', icon: '🔥', title: '鬥氣覺醒', desc: '一般攻擊 +20% · 鬥氣升級' },
  { id: 'aura_ult', icon: '⚡', title: '絕招進化', desc: '必殺技 +35% · 招式與鬥氣升級' }
];

const HERO_EVOLVED_SUPER_NAMES = Object.freeze({
  style1: Object.freeze({
    blaze: ['蒼炎爆裂拳', '紅蓮・天翔拳'],
    frost: ['極冰千槍陣', '永凍・萬槍破'],
    volt: ['天翔雷神斬', '蒼穹・瞬雷斬'],
    sylvia: ['流星破星箭', '翠星・萬箭陣'],
    titan: ['泰坦震天崩', '金剛・裂地砲'],
    nova: ['超新星爆裂砲', '銀河・星隕擊'],
    zakk_mecha: ['極限機神砲', '神威・機神破界砲']
  }),
  style2: Object.freeze({
    blaze: ['超頻爆炎拳', '赤核・極限炎砲'],
    frost: ['極寒光束刺', '零度・全區冰封'],
    volt: ['電漿神速斬', '超導・極速雷斬'],
    sylvia: ['全像流星雨', '光束・星穹箭雨'],
    titan: ['超重裝震爆', '鋼鐵・震地星崩'],
    nova: ['超新星光束砲', '星雲・重力流星砲'],
    zakk_mecha: ['超頻機神砲', '終極・機神破界砲']
  })
});

export function getHeroEvolvedSuperName(hero, artStyle = 'style1', evoTier = 0) {
  const base = hero?.superName || '必殺技';
  const tier = Math.max(0, Math.floor(Number(evoTier) || 0));
  if (tier <= 0 || !hero?.id) return base;
  const styleDict = HERO_EVOLVED_SUPER_NAMES[artStyle === 'style2' ? 'style2' : 'style1'];
  const forms = styleDict?.[hero.id];
  if (!forms || forms.length === 0) return base;
  return forms[Math.min(forms.length - 1, tier - 1)];
}

export function getEffectiveEndlessAuraTier(blessings = null) {
  if (!blessings) return 0;
  const explicit = Math.max(0, Math.min(3, Math.floor(Number(blessings.auraTier) || 0)));
  const atkB = Number(blessings.atkBonus) || 0;
  const ultB = Number(blessings.ultBonus) || 0;
  const passive = (atkB >= 0.30 || ultB >= 0.50) ? 1 : 0;
  return Math.max(explicit, passive);
}

export function getEndlessMutation(id) {
  if (!id) return null;
  return ENDLESS_MUTATIONS.find(m => m.id === id) || null;
}

const DEFAULT_ENDLESS_HERO_IDS = ['blaze', 'frost', 'volt', 'sylvia', 'titan', 'nova'];
export const BOSS_HIDDEN_DRAGON_CHANCE = 0.30;
export const MAX_ENDLESS_DEF_BONUS = 40;
export const MAX_ENDLESS_TOTAL_DEF = 50;
export const ENDLESS_MIRROR_CHANCE = 0.40;
export const ENDLESS_OVERLOAD_BASE_REQ = 8;
export const ENDLESS_OVERLOAD_MIN_REQ = 5;
export const ENDLESS_PRD_EVADE_C = 0.084744;
export const ENDLESS_EVADE_MAX_STREAK = 2;
export const ENDLESS_SUPER_REFLECT_CHANCE = 0.15;
export const BOSS_ROTATION_POOL = Object.freeze([
  'reverse_heal',
  'mirror_stance',
  'evade_stance',
  'berserk_charge'
]);

const SUPER_TIER_TABLE = Object.freeze([
  Object.freeze({ tier: 0, prefix: '', ultBonus: 0, healBonus: 0 }),
  Object.freeze({ tier: 1, prefix: '真・', ultBonus: 0.30, healBonus: 0.15 }),
  Object.freeze({ tier: 2, prefix: '極・', ultBonus: 0.60, healBonus: 0.30 }),
  Object.freeze({ tier: 3, prefix: '神・', ultBonus: 0.90, healBonus: 0.45 })
]);

export function rollBossHiddenDragon(roll = Math.random()) {
  if (typeof roll !== 'number' || !Number.isFinite(roll)) return false;
  return roll >= 0 && roll < BOSS_HIDDEN_DRAGON_CHANCE;
}

export function calcEndlessOverloadReq(ultBonus = 0) {
  const steps = Math.max(0, Math.floor(((Number(ultBonus) || 0) + 1e-6) / 0.25));
  return Math.max(ENDLESS_OVERLOAD_MIN_REQ, ENDLESS_OVERLOAD_BASE_REQ - steps);
}

export function calcEndlessMirrorReflectRate(floor) {
  const tier = Math.max(1, Math.floor((Number(floor) || 5) / 5));
  return Math.min(2.2, +(0.8 + (tier - 1) * 0.3).toFixed(2));
}

export function calcSuperNullRecoilDmg(curHp) {
  const h = Math.max(0, Math.floor(Number(curHp) || 0));
  return h >= 2 ? Math.floor(h / 2) : 0;
}

export function getEndlessSuperTier(floor) {
  const f = Math.max(0, Math.floor(Number(floor) || 0));
  return Math.min(SUPER_TIER_TABLE.length - 1, Math.floor(f / 15));
}

export function getEndlessSuperTierMeta(tier) {
  const idx = Math.max(0, Math.min(SUPER_TIER_TABLE.length - 1, Math.floor(Number(tier) || 0)));
  return SUPER_TIER_TABLE[idx];
}

export function getBossRotationInterval(superReq = 3) {
  const req = Math.max(2, Math.floor(Number(superReq) || 3));
  return Math.max(4, req + 1);
}

export function initBossPhaseState(floorCfg, superReq = 3) {
  const enabled = !!(
    floorCfg
    && floorCfg.boss
    && (Number(floorCfg.floor) || 0) >= 20
    && floorCfg.bossArchetype !== 'super_only'
  );
  if (!enabled) {
    return {
      enabled: false,
      activePhase: null,
      turnCount: 0,
      rotateEvery: getBossRotationInterval(superReq),
      pool: []
    };
  }
  // On 15-floor Super Awakening milestones (F30/60/90...), open with berserk_charge so players can test their newly awakened Super immediately instead of hitting reverse_heal turn 1
  const isSuperMilestone = (Number(floorCfg.floor) || 0) % 15 === 0;
  const initialPhase = isSuperMilestone
    ? 'berserk_charge'
    : (BOSS_ROTATION_POOL.includes(floorCfg.bossArchetype) ? floorCfg.bossArchetype : BOSS_ROTATION_POOL[0]);
  return {
    enabled: true,
    activePhase: initialPhase,
    turnCount: 0,
    rotateEvery: getBossRotationInterval(superReq),
    pool: [...BOSS_ROTATION_POOL]
  };
}

export function getEffectiveBossArchetype(solo) {
  if (!solo || !solo.isEndless || solo.isDrill) return null;
  if (solo.bossPhase?.enabled && solo.bossPhase.activePhase) {
    return solo.bossPhase.activePhase;
  }
  return solo.currentFloorCfg?.bossArchetype || null;
}

export function stepBossMechanicRotation(solo, rng = Math.random) {
  const bp = solo?.bossPhase;
  if (!bp || !bp.enabled || !Array.isArray(bp.pool) || bp.pool.length < 2) {
    return { switched: false, prevPhase: bp?.activePhase || null, nextPhase: bp?.activePhase || null };
  }
  const prevPhase = bp.activePhase;
  bp.turnCount = (bp.turnCount || 0) + 1;
  const interval = Math.max(2, bp.rotateEvery || 4);
  if (bp.turnCount < interval) {
    return { switched: false, prevPhase, nextPhase: prevPhase };
  }
  bp.turnCount = 0;
  const candidates = bp.pool.filter(p => p !== prevPhase);
  const rawRoll = typeof rng === 'function' ? rng() : Math.random();
  const safeRoll = (typeof rawRoll === 'number' && Number.isFinite(rawRoll) && rawRoll >= 0 && rawRoll < 1) ? rawRoll : 0;
  const nextPhase = candidates[Math.floor(safeRoll * candidates.length)] || candidates[0];
  bp.activePhase = nextPhase;

  if (prevPhase === 'mirror_stance' && nextPhase !== 'mirror_stance') {
    solo.mirrorShieldHp = 0;
    solo.mirrorJustBroke = false;
  }
  if (nextPhase === 'mirror_stance') {
    solo.mirrorShieldHp = 1;
    solo.mirrorJustBroke = false;
  }
  if (prevPhase === 'evade_stance' && nextPhase !== 'evade_stance') {
    solo.evadeAttempts = 0;
    solo.evadeStreak = 0;
  }
  if (nextPhase === 'berserk_charge') {
    solo.bossCharged = true;
    solo.bossHits = 0;
  }
  return { switched: true, prevPhase, nextPhase };
}

export function rollPrdEvade(stateObj, roll = Math.random()) {
  if (!stateObj) return false;
  if ((stateObj.evadeStreak || 0) >= ENDLESS_EVADE_MAX_STREAK) {
    stateObj.evadeStreak = 0;
    stateObj.evadeAttempts = 1;
    return false;
  }
  const attempts = Math.max(1, (stateObj.evadeAttempts || 0) + 1);
  const prob = Math.min(1, attempts * ENDLESS_PRD_EVADE_C);
  const r = (typeof roll === 'number' && Number.isFinite(roll)) ? roll : Math.random();
  if (r >= 0 && r < prob) {
    stateObj.evadeAttempts = 0;
    stateObj.evadeStreak = (stateObj.evadeStreak || 0) + 1;
    return true;
  }
  stateObj.evadeAttempts = attempts;
  stateObj.evadeStreak = 0;
  return false;
}

export function rollEnemySuperReflect(roll = Math.random()) {
  if (typeof roll !== 'number' || !Number.isFinite(roll)) return false;
  return roll >= 0 && roll < ENDLESS_SUPER_REFLECT_CHANCE;
}

export function calcReverseHealPurifyDmg(bossMaxHp, healAmt, blessings = null, isCrit = false) {
  const atkB = Math.max(0, Number(blessings?.atkBonus) || 0);
  const ultB = Math.max(0, Number(blessings?.ultBonus) || 0);
  const blessingMult = 1 + Math.max(atkB, ultB);
  const critMult = isCrit ? 1.5 : 1;
  const base = Math.max(
    Math.round((Number(bossMaxHp) || 0) * 0.28),
    Math.round((Number(healAmt) || 0) * 2.4)
  );
  return Math.max(100, Math.round(base * blessingMult * critMult));
}

export function rollBossMirrorShield(floorCfg, justBroke = false, roll = Math.random()) {
  if (!floorCfg || (floorCfg.bossArchetype !== 'super_only' && floorCfg.bossArchetype !== 'mirror_stance') || justBroke) return false;
  if (typeof roll !== 'number' || !Number.isFinite(roll)) return false;
  const chance = Number(floorCfg.mirrorChance) || 0;
  return chance > 0 && roll >= 0 && roll < chance;
}

export const ENDLESS_SPECIALTY_CHANCE = 0.38;
export const ENDLESS_HEAL_MIRROR_MULT = 2;
export const ENDLESS_TAP_RUSH_DURATION_MS = 3500;
export const ENDLESS_TAP_RUSH_FIXED_DMG = 60;
export const ENDLESS_TAP_RUSH_OPEN_RATIO = 0.40;
export const ENDLESS_SPECIALTIES = Object.freeze([
  Object.freeze({ id: 'combo_armor', minFloor: 6 }),
  Object.freeze({ id: 'tap_rush', minFloor: 6 }),
  Object.freeze({ id: 'blood_pact', minFloor: 7 }),
  Object.freeze({ id: 'evade_reflect', minFloor: 7 }),
  Object.freeze({ id: 'wind_resonance', minFloor: 7 }),
  Object.freeze({ id: 'heal_mirror', minFloor: 7 }),
  Object.freeze({ id: 'undying_core', minFloor: 8 }),
  Object.freeze({ id: 'energy_siphon', minFloor: 9 }),
  Object.freeze({ id: 'mist_veil', minFloor: 12 })
]);

export function calcTapRushOpeningDmg(ultDmg) {
  return Math.max(50, Math.round((Number(ultDmg) || 0) * ENDLESS_TAP_RUSH_OPEN_RATIO));
}

export function calcTapRushTapDmg() {
  return ENDLESS_TAP_RUSH_FIXED_DMG;
}

export function getEndlessSpecialty(id) {
  return ENDLESS_SPECIALTIES.find(s => s.id === id) || null;
}

export function calcHealMirrorShieldGain(healAmt, maxCap = 0) {
  const h = Math.max(0, Math.floor(Number(healAmt) || 0));
  if (h <= 0) return 0;
  const gain = Math.round(h * ENDLESS_HEAL_MIRROR_MULT);
  const cap = Math.floor(Number(maxCap) || 0);
  return cap > 0 ? Math.min(cap, gain) : gain;
}

export function absorbMirrorBarrierDmg(barrierHp, rawDmg) {
  const cur = Math.max(0, Math.floor(Number(barrierHp) || 0));
  const dmg = Math.max(0, Math.floor(Number(rawDmg) || 0));
  if (cur <= 0 || dmg <= 0) {
    return { absorbed: 0, overflow: dmg, remaining: cur, shattered: false };
  }
  const absorbed = Math.min(cur, dmg);
  const remaining = cur - absorbed;
  const overflow = dmg - absorbed;
  return { absorbed, overflow, remaining, shattered: remaining === 0 };
}

export function calcBloodPactX(enemyHp, enemyDef = 0, p1Atk = 100, p1DmgMult = 1, atkBonus = 0) {
  const targetHp = Math.max(100, Math.floor(Number(enemyHp) || 900));
  const defMult = 1 - Math.min(MAX_ENDLESS_TOTAL_DEF, Math.max(0, Number(enemyDef) || 0)) / 100;
  const atk = Math.max(40, Number(p1Atk) || 100);
  const dmgMult = Math.max(0.25, Number(p1DmgMult) || 1);
  const bonusMult = 1 + Math.max(0, Number(atkBonus) || 0);
  let rem = targetHp;
  let hitsToKill = 0;
  while (rem > 0 && hitsToKill < 100) {
    hitsToKill += 1;
    const base = hitsToKill >= 3 ? 220 : (hitsToKill === 2 ? 150 : 100);
    const raw = Math.round(base * (atk / 100) * dmgMult * bonusMult);
    const eff = Math.max(10, Math.round(raw * defMult));
    rem -= eff;
  }
  return Math.max(6, Math.ceil(hitsToKill * 1.15) + 2);
}

export function calcBloodPactCost(entryHp, x) {
  const baseHp = Math.max(1, Math.floor(Number(entryHp) || 1));
  const denom = Math.max(1, Math.floor(Number(x) || 6));
  return Math.max(1, Math.ceil(baseHp / denom));
}

export function calcBloodPactRecoil(curHp, cost) {
  const hp = Math.max(0, Math.floor(Number(curHp) || 0));
  const c = Math.max(0, Math.floor(Number(cost) || 0));
  if (hp <= 1 || c <= 0) return 0;
  // Non-lethal 1-HP glass-cannon floor: never kills player on a correct answer or burns 1-HP clutch shield
  return Math.min(c, hp - 1);
}

export const ENDLESS_CLONE_CHANCE = 0.15;
export const MAX_CLONE_SLOTS = 5;
export const CLONE_FX_COUNT = 5;
export const CLONE_GHOST_IDS = Object.freeze([
  'fighter-p2-ghost',
  'fighter-p2-ghost-2',
  'fighter-p2-ghost-3',
  'fighter-p2-ghost-4'
]);
export const CLONE_GHOST_SVG_IDS = Object.freeze([
  'fighter-svg-p2-ghost',
  'fighter-svg-p2-ghost-2',
  'fighter-svg-p2-ghost-3',
  'fighter-svg-p2-ghost-4'
]);

function pickCloneSlot(count, roll) {
  const n = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(count) || 2)));
  const r = (typeof roll === 'number' && Number.isFinite(roll)) ? Math.max(0, Math.min(0.999999, roll)) : 0;
  return Math.min(n - 1, Math.floor(r * n));
}

function rollCloneSlotFx(count, rng = Math.random) {
  const n = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(count) || 2)));
  const pool = [0, 1, 2, 3, 4];
  for (let i = pool.length - 1; i > 0; i--) {
    const raw = typeof rng === 'function' ? rng() : Math.random();
    const r = (typeof raw === 'number' && Number.isFinite(raw)) ? Math.max(0, Math.min(0.999999, raw)) : 0;
    const j = Math.floor(r * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, n);
}

export function rollEndlessCloneFloor(floorCfg, roll = Math.random()) {
  if (!floorCfg || floorCfg.boss || (Number(floorCfg.floor) || 1) < 6 || floorCfg.specialtyId) return false;
  return typeof roll === 'number' && Number.isFinite(roll) && roll >= 0 && roll < ENDLESS_CLONE_CHANCE;
}

export function initCloneState(active = false, rng = Math.random) {
  if (!active) {
    return { active: false, count: 1, realSlot: 1, targetSlot: 1, revealedHits: 0, decoyCleared: true, slotFx: [] };
  }
  const r = typeof rng === 'function' ? rng() : Math.random();
  const count = 2;
  const realSlot = pickCloneSlot(count, r);
  return {
    active: true,
    count,
    realSlot,
    targetSlot: 0,
    revealedHits: 0,
    decoyCleared: false,
    slotFx: rollCloneSlotFx(count, rng)
  };
}

export function toggleCloneTarget(clone, explicitSlot = null, step = 1) {
  if (!clone || !clone.active || clone.decoyCleared) return false;
  const count = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(clone.count) || 2)));
  clone.count = count;
  if (explicitSlot !== null && explicitSlot !== undefined) {
    if (!Number.isInteger(explicitSlot) || explicitSlot < 0 || explicitSlot >= count) return false;
    if (clone.targetSlot === explicitSlot) return false;
    clone.targetSlot = explicitSlot;
    return true;
  }
  const delta = step < 0 ? -1 : 1;
  const cur = (Number.isInteger(clone.targetSlot) && clone.targetSlot >= 0 && clone.targetSlot < count)
    ? clone.targetSlot
    : 0;
  clone.targetSlot = (cur + delta + count) % count;
  return true;
}

export function multiplyCloneOnDecoyHit(clone, rng = Math.random) {
  if (!clone || !clone.active || clone.decoyCleared) {
    return { multiplied: false, prevCount: 1, count: 1, realSlot: clone?.realSlot ?? 0 };
  }
  const prevCount = Math.max(2, Math.min(MAX_CLONE_SLOTS, Math.floor(Number(clone.count) || 2)));
  const nextCount = Math.min(MAX_CLONE_SLOTS, prevCount + 1);
  const r = typeof rng === 'function' ? rng() : Math.random();
  clone.count = nextCount;
  clone.realSlot = pickCloneSlot(nextCount, r);
  clone.decoyCleared = false;
  clone.revealedHits = 0;
  clone.slotFx = rollCloneSlotFx(nextCount, rng);
  if (!Number.isInteger(clone.targetSlot) || clone.targetSlot < 0 || clone.targetSlot >= nextCount) {
    clone.targetSlot = 0;
  }
  return {
    multiplied: nextCount > prevCount,
    prevCount,
    count: nextCount,
    realSlot: clone.realSlot
  };
}

export function reshuffleCloneSlots(clone, rng = Math.random) {
  if (!clone || !clone.active) return false;
  const r = typeof rng === 'function' ? rng() : Math.random();
  clone.count = 2;
  clone.realSlot = pickCloneSlot(2, r);
  clone.decoyCleared = false;
  clone.revealedHits = 0;
  clone.slotFx = rollCloneSlotFx(2, rng);
  if (!Number.isInteger(clone.targetSlot) || clone.targetSlot < 0 || clone.targetSlot >= 2) {
    clone.targetSlot = 0;
  }
  return true;
}

export function applyEndlessFloorStats(baseStats, floorCfg) {
  if (!baseStats) return baseStats;
  const bonus = Math.max(0, Number(floorCfg?.defBonus) || 0);
  if (bonus <= 0 || baseStats.zakkBuff) return { ...baseStats };
  return {
    ...baseStats,
    def: Math.min(MAX_ENDLESS_TOTAL_DEF, (Number(baseStats.def) || 0) + bonus)
  };
}

export function generateEndlessFloor(floorNum, opts = {}) {
  const rawFloor = Number(floorNum);
  const floor = Number.isFinite(rawFloor) ? Math.max(1, Math.floor(rawFloor)) : 1;
  const {
    p1HeroId = '',
    hpScale = 1,
    recentHeroIds = [],
    recentMutations = [],
    recentSpecialties = [],
    heroIds = DEFAULT_ENDLESS_HERO_IDS,
    allowHiddenDragon = true,
    dragonRoll = null,
    specialtyRoll = null,
    specialtyId: forcedSpecialtyId = null,
    cloneRoll = null,
    forceClone = false
  } = opts;
  const safeScale = (Number.isFinite(Number(hpScale)) && Number(hpScale) > 0) ? Number(hpScale) : 1;
  const dmgScale = Math.max(0.5, Math.min(1.5, safeScale));
  const isBoss = floor % 5 === 0;
  const tier = Math.floor(floor / 5);
  const isEvery10Boss = isBoss && floor % 10 === 0;
  const isSuperOnlyBoss = isBoss && floor >= 15 && floor % 10 === 5;
  const bossArchetype = isEvery10Boss
    ? 'reverse_heal'
    : (isSuperOnlyBoss ? 'super_only' : (isBoss ? 'standard' : null));

  let hasClone = false;
  if (!isBoss) {
    if (forceClone) {
      hasClone = true;
    } else if (!forcedSpecialtyId && floor >= 6) {
      const explicitSpec = typeof specialtyRoll === 'number' && Number.isFinite(specialtyRoll);
      const cRoll = (typeof cloneRoll === 'number' && Number.isFinite(cloneRoll))
        ? cloneRoll
        : (explicitSpec ? 1 : Math.random());
      hasClone = rollEndlessCloneFloor({ boss: false, floor, specialtyId: null }, cRoll);
    }
  }

  let mutationId = null;
  if (isBoss) {
    mutationId = 'void';
  } else if (floor >= 3) {
    const eligible = ENDLESS_MUTATIONS
      .filter(m => m.id !== 'void' && (m.id !== 'golden' || floor >= 7) && (!hasClone || m.id !== 'phantom'))
      .map(m => m.id);
    const recentMuts = Array.isArray(recentMutations) ? recentMutations.slice(-2) : [];
    const pool = eligible.filter(id => !recentMuts.includes(id));
    const pickFrom = pool.length ? pool : eligible;
    mutationId = pickFrom[Math.floor(Math.random() * pickFrom.length)];
  }
  const mutation = getEndlessMutation(mutationId);

  let specialtyId = null;
  if (!isBoss && !hasClone) {
    if (forcedSpecialtyId && getEndlessSpecialty(forcedSpecialtyId)) {
      specialtyId = forcedSpecialtyId;
    } else if (floor >= 6) {
      const sRoll = (typeof specialtyRoll === 'number' && Number.isFinite(specialtyRoll)) ? specialtyRoll : Math.random();
      if (sRoll >= 0 && sRoll < ENDLESS_SPECIALTY_CHANCE) {
        const eligibleSpecs = ENDLESS_SPECIALTIES
          .filter(s => floor >= s.minFloor)
          .map(s => s.id);
        const recentSpecs = Array.isArray(recentSpecialties) ? recentSpecialties.slice(-2) : [];
        const specPool = eligibleSpecs.filter(id => !recentSpecs.includes(id));
        const pickSpec = specPool.length ? specPool : eligibleSpecs;
        if (pickSpec.length) {
          specialtyId = pickSpec[Math.floor(Math.random() * pickSpec.length)];
        }
      }
    }
  }
  const specialty = getEndlessSpecialty(specialtyId);

  // Every 10th floor (F10/20/30...) guarantees Mecha Dragon Boss; F5 keeps 30% surprise roll; F15/25/35... use 6-hero Void Bosses
  const isHiddenDragon = allowHiddenDragon !== false && (
    isEvery10Boss
    || (bossArchetype === 'standard' && rollBossHiddenDragon(typeof dragonRoll === 'number' ? dragonRoll : Math.random()))
  );

  let heroId;
  let gender;
  if (isHiddenDragon) {
    heroId = 'zakk_mecha';
    gender = 'm';
  } else {
    const validHeroes = (Array.isArray(heroIds) && heroIds.length) ? heroIds : DEFAULT_ENDLESS_HERO_IDS;
    const recentH = Array.isArray(recentHeroIds) ? recentHeroIds.slice(-3) : [];
    let heroPool = validHeroes.filter(id => !recentH.includes(id));
    if (floor === 1 && p1HeroId) {
      const noMirror = heroPool.filter(id => id !== p1HeroId);
      if (noMirror.length) heroPool = noMirror;
    }
    if (!heroPool.length) {
      heroPool = validHeroes.filter(id => id !== recentH[recentH.length - 1]);
    }
    if (!heroPool.length) heroPool = validHeroes;
    heroId = heroPool[Math.floor(Math.random() * heroPool.length)];
    gender = floor % 2 === 1 ? 'f' : 'm';
  }

  let baseHp;
  if (isBoss) {
    baseHp = 2000 + (tier - 1) * 550;
  } else if (floor <= 10) {
    baseHp = 900 + (floor - 1) * 150;
  } else {
    baseHp = 2250 + (floor - 10) * 110;
  }
  if (mutationId === 'golden') {
    baseHp = Math.round(baseHp * 1.15);
  }
  if (specialtyId === 'undying_core') {
    baseHp = Math.round(baseHp * 0.65);
  }
  const hp = Math.max(300, Math.round(baseHp * safeScale));

  const rawBaseCounter = isBoss
    ? Math.min(540, 290 + tier * 50)
    : Math.min(480, 150 + floor * 18);
  const baseCounterDmg = Math.max(60, Math.round(rawBaseCounter * dmgScale));
  const demonCap = Math.round(520 * dmgScale);
  const counterDmg = mutationId === 'demon'
    ? Math.min(demonCap, Math.round(baseCounterDmg * 1.15))
    : baseCounterDmg;
  const infernoBurn = Math.max(15, Math.round(40 * dmgScale));
  const defBonus = Math.min(MAX_ENDLESS_DEF_BONUS, tier * 4);
  const mirrorChance = isSuperOnlyBoss ? ENDLESS_MIRROR_CHANCE : 0;
  const mirrorReflectRate = isSuperOnlyBoss ? calcEndlessMirrorReflectRate(floor) : 0;

  const mod = ((floor - 1) % 5) + 1;
  const theme = mod <= 2 ? 'ai-easy' : (mod <= 4 ? 'ai-normal' : 'ai-hard');
  const deepStage = floor >= 11 ? 2 : (floor >= 6 ? 1 : 0);

  let title;
  if (isHiddenDragon) {
    title = '機甲龍王降臨';
  } else if (isBoss) {
    title = '魔神降臨';
  } else {
    title = mutation ? mutation.traitShort : '暖身試煉';
  }

  return {
    floor,
    stage: floor,
    theme,
    deepStage,
    hp,
    baseCounterDmg,
    counterDmg,
    infernoBurn,
    defBonus,
    label: `第 ${floor} 層`,
    title,
    boss: isBoss,
    bossArchetype,
    mirrorChance,
    mirrorReflectRate,
    isHiddenDragon,
    heroId,
    gender,
    mutationId,
    mutation,
    specialtyId,
    specialty,
    hasClone,
    hasShield: isBoss && floor >= 10,
    phantomShield: mutationId === 'phantom'
  };
}

export const AI_TIERS = {
  easy:   { label: '史萊姆', min: 3200, max: 4900, acc: 0.64, superHesitate: 0.35, randomSkill: 0.45, checkLethal: false },
  normal: { label: '騎士', min: 2350, max: 3650, acc: 0.78, superHesitate: 0.12, randomSkill: 0.15, checkLethal: false },
  hard:   { label: '魔王', min: 1220, max: 1880, acc: 0.92, superHesitate: 0.00, randomSkill: 0.00, checkLethal: true }
};

export const DEFAULT_ROSTER = [
  '00 Hayden',
  '01 陳先生',
  '02 卡卡',
  '03 Jenny',
  '04 ２akk'
];

export const STORAGE_KEY = 'word_arena_tw_state_v1';

export function isZakkName(name) {
  if (!name) return false;
  return /\bzakk\b/i.test(String(name).trim());
}

const BUILTIN_WB_IDS = new Set(DEFAULT_WORDBANKS.map(w => w.id));

export function sanitizeCustomWordbanks(rawWbs) {
  if (!Array.isArray(rawWbs)) return [];
  const seenIds = new Set(BUILTIN_WB_IDS);
  const out = [];
  rawWbs.forEach((wb, idx) => {
    if (!wb || typeof wb !== 'object' || wb.builtin) return;
    if (!Array.isArray(wb.words)) return;
    const cleanWords = [];
    const seenWords = new Set();
    wb.words.forEach(w => {
      if (!w || typeof w !== 'object') return;
      const en = String(w.en || '').trim();
      const zh = String(w.zh || '').trim();
      if (!en || !zh) return;
      const key = en.toLowerCase();
      if (seenWords.has(key)) return;
      seenWords.add(key);
      cleanWords.push({ en, zh, star: !!w.star });
    });
    if (!cleanWords.length) return;
    let id = typeof wb.id === 'string' && wb.id.trim() ? wb.id.trim() : `wb-custom-${Date.now()}-${idx}`;
    if (seenIds.has(id)) id = `${id}-${idx}`;
    seenIds.add(id);
    out.push({
      id,
      name: String(wb.name || '未命名題庫').trim() || '未命名題庫',
      grade: String(wb.grade || '自訂'),
      builtin: false,
      words: cleanWords
    });
  });
  return out;
}

const ROSTER_VERSION = 7;
const DEFAULT_TIME_VERSION = 1;

function createDefaultState() {
  return {
    wordbanks: structuredClone(DEFAULT_WORDBANKS),
    selectedWbIds: [DEFAULT_WORDBANKS[0].id],
    selectedWbIdsP2: ['wb-math-k'],
    policy: structuredClone(DEFAULT_POLICY),
    heroStats: {},
    rosterVersion: ROSTER_VERSION,
    defaultTimeVersion: DEFAULT_TIME_VERSION,
    roster: [...DEFAULT_ROSTER],
    studentStats: {},
    weakWords: {},
    aiRecord: { easy: { w: 0, l: 0 }, normal: { w: 0, l: 0 }, hard: { w: 0, l: 0 } },
    soloRecord: { clears: 0, bestStage: 0, wordsReviewed: 0 },
    endlessRecord: { bestFloor: 0, totalFloors: 0, bestRunWords: 0 },
    endlessHall: createDefaultEndlessHall(),
    endlessCheckpoints: {},
    p1Hero: 'blaze',
    p2Hero: 'frost',
    p1Gender: 'm',
    p2Gender: 'f',
    p1Name: '',
    p2Name: ''
  };
}

export function buildWeakWordbank(weakWords) {
  if (!weakWords || typeof weakWords !== 'object') return null;
  const merged = new Map();
  for (const [rawEn, info] of Object.entries(weakWords)) {
    if (!rawEn || !info || typeof info !== 'object') continue;
    const en = String(rawEn).trim();
    const zh = String(info.zh || '').trim();
    if (!en || !zh) continue;
    const key = en.toLowerCase();
    const count = Number(info.count) || 0;
    const prev = merged.get(key);
    if (!prev) {
      merged.set(key, { en, zh, count });
    } else {
      prev.count += count;
      prev.zh = zh;
    }
  }
  const words = Array.from(merged.values())
    .sort((a, b) => b.count - a.count)
    .map(({ en, zh }) => ({ en, zh, star: false }));
  if (words.length < 4) return null;
  return {
    id: WEAK_WB_ID,
    name: '🔥 常見錯字特訓',
    grade: '錯字',
    builtin: true,
    isWeakVirtual: true,
    words
  };
}

function mapLegacyWbId(id) {
  if (typeof id !== 'string') return id;
  if (id.startsWith('wb-g3-')) return 'wb-star-3';
  if (id.startsWith('wb-g4-')) return 'wb-star-4';
  if (id.startsWith('wb-g5-')) return 'wb-star-5';
  if (id.startsWith('wb-g6-')) return 'wb-star-6';
  return id;
}

function resolveWordbanksAndSelection(parsed) {
  // Always refresh built-in wordbanks (★3～★6 + ★7 1200) while preserving custom teacher wordbanks!
  const customWbs = sanitizeCustomWordbanks(parsed.wordbanks);
  const mergedWbs = [...customWbs, ...structuredClone(DEFAULT_WORDBANKS)];
  const hasWeak = !!buildWeakWordbank(parsed.weakWords);
  const validId = (id) => (id === WEAK_WB_ID && hasWeak) || mergedWbs.some(w => w.id === id);

  let selIds = [];
  if (Array.isArray(parsed.selectedWbIds)) {
    selIds = [...new Set(parsed.selectedWbIds.map(mapLegacyWbId))].filter(validId);
  } else if (parsed.selectedWbId) {
    const mapped = mapLegacyWbId(parsed.selectedWbId);
    if (validId(mapped)) selIds = [mapped];
  }
  if (!selIds.length) selIds = [mergedWbs[0].id];

  let selIdsP2 = [];
  if (Array.isArray(parsed.selectedWbIdsP2)) {
    selIdsP2 = [...new Set(parsed.selectedWbIdsP2.map(mapLegacyWbId))].filter(validId);
  }
  if (!selIdsP2.length) {
    selIdsP2 = mergedWbs.some(w => w.id === 'wb-math-k') ? ['wb-math-k'] : [mergedWbs[0].id];
  }

  return { wordbanks: mergedWbs, selectedWbIds: selIds, selectedWbIdsP2: selIdsP2 };
}

function fixRosterName(n) {
  if (n === '11 李東驗') return '10 李咚驗';
  if (typeof n === 'string' && n.includes('陳雞豪')) return n.replace(/陳雞豪/g, '陳❤️豪');
  return n;
}

function migrateRosterAndNames(parsed, mergedPolicy) {
  // Migrate saved rosters to v5 (fix legacy seat 10/11 typos; Zakk hidden as pure Easter egg)
  const prevVer = Number(parsed.rosterVersion || 0);
  const hasRoster = Array.isArray(parsed.roster) && parsed.roster.length > 0;
  const needsRosterUpgrade = prevVer !== ROSTER_VERSION || !hasRoster;
  let nextRoster = hasRoster ? parsed.roster : [...DEFAULT_ROSTER];
  if (needsRosterUpgrade) {
    if (prevVer >= 2 && prevVer < ROSTER_VERSION && hasRoster) {
      nextRoster = parsed.roster
        .filter(n => !isZakkName(n))
        .map(fixRosterName);
      if (prevVer < 7) {
        const legacyDefaults = new Set([
          '00 卡卡', '00 陳先生', '01 黃振蜓', '02 劉已橙', '03 林已橙', '04 簡紫燕',
          '05 黃尾達', '06 溫蟻任', '07 白踝天', '08 淋千雨', '09 鄧脖瑞', '10 李咚驗',
          '11 陳❤️豪', '12 陳剩勳', '13 宋沉羊', '14 李城鉛'
        ]);
        const customOnly = nextRoster.filter(n => !legacyDefaults.has(n) && !DEFAULT_ROSTER.includes(n));
        nextRoster = [...DEFAULT_ROSTER, ...customOnly];
      }
      if (!nextRoster.length) nextRoster = [...DEFAULT_ROSTER];
    } else {
      mergedPolicy.rosterEnabled = true;
      nextRoster = [...DEFAULT_ROSTER];
    }
  }
  const p1Name = isZakkName(parsed.p1Name) ? '' : fixRosterName(parsed.p1Name || '');
  const p2Name = isZakkName(parsed.p2Name) ? '' : fixRosterName(parsed.p2Name || '');
  const strippedZakkName = p1Name !== (parsed.p1Name || '') || p2Name !== (parsed.p2Name || '');
  return { roster: nextRoster, p1Name, p2Name, needsRosterUpgrade, strippedZakkName };
}

function migrateStudentStats(rawStats) {
  const nextStudentStats = (rawStats && typeof rawStats === 'object') ? { ...rawStats } : {};
  Object.keys(nextStudentStats).forEach(k => {
    if (k.includes('陳雞豪')) {
      const nk = k.replace(/陳雞豪/g, '陳❤️豪');
      if (!nextStudentStats[nk]) nextStudentStats[nk] = nextStudentStats[k];
      delete nextStudentStats[k];
    }
  });
  return nextStudentStats;
}

function sanitizeAiRecord(rawRec) {
  const out = { easy: { w: 0, l: 0 }, normal: { w: 0, l: 0 }, hard: { w: 0, l: 0 } };
  if (rawRec && typeof rawRec === 'object') {
    ['easy', 'normal', 'hard'].forEach(k => {
      if (rawRec[k] && typeof rawRec[k] === 'object') {
        out[k].w = Math.max(0, Number(rawRec[k].w) || 0);
        out[k].l = Math.max(0, Number(rawRec[k].l) || 0);
      }
    });
  }
  return out;
}

function sanitizeSoloRecord(rawRec) {
  const out = { clears: 0, bestStage: 0, wordsReviewed: 0 };
  if (rawRec && typeof rawRec === 'object') {
    out.clears = Math.max(0, Math.round(Number(rawRec.clears) || 0));
    out.bestStage = Math.max(0, Math.min(3, Math.round(Number(rawRec.bestStage) || 0)));
    out.wordsReviewed = Math.max(0, Math.round(Number(rawRec.wordsReviewed) || 0));
  }
  return out;
}

export const QTYPE_LABELS = {
  en2zh: '英→中',
  zh2en: '中→英',
  listen: '聽音→中',
  listen2en: '聽音→英',
  cloze: '拼字填空',
  mix: '混合題型'
};

export function isListenQType(qType) {
  return qType === 'listen' || qType === 'listen2en';
}

export function sanitizeEndlessRecord(rawRec) {
  const out = { bestFloor: 0, totalFloors: 0, bestRunWords: 0 };
  if (rawRec && typeof rawRec === 'object') {
    out.bestFloor = Math.max(0, Math.round(Number(rawRec.bestFloor) || 0));
    out.totalFloors = Math.max(0, Math.round(Number(rawRec.totalFloors) || 0));
    out.bestRunWords = Math.max(0, Math.round(Number(rawRec.bestRunWords) || 0));
  }
  return out;
}

const POLICY_ENUMS = {
  playMode: new Set(['dual', 'ai', 'turn', 'solo', 'endless']),
  qType: new Set(['en2zh', 'zh2en', 'listen', 'listen2en', 'cloze', 'mix']),
  wrongRule: new Set(['heal_opp', 'hurt_self', 'streak_only']),
  aiLevel: new Set(['easy', 'normal', 'hard']),
  artStyle: new Set(['style1', 'style2']),
  bgmTrack: new Set(['auto', 'random', '1A', '1B', '1C', '2A', '2B', '2C'])
};
const ALLOWED_TIME_LIMITS = new Set([0, 5, 8, 10, 15]);
export const ENDLESS_START_FLOORS = Object.freeze([1, 6, 11, 16, 21]);
const ALLOWED_ENDLESS_START_FLOORS = new Set(ENDLESS_START_FLOORS);

export function sanitizeEndlessStartFloor(val) {
  const n = Number(val);
  return ALLOWED_ENDLESS_START_FLOORS.has(n) ? n : 1;
}

export function computeEndlessRunTally(solo) {
  const startFloor = Math.max(1, Math.floor(Number(solo?.startFloor) || 1));
  const clearedFloors = Math.max(0, Math.floor(Number(solo?.clearedFloors) || 0));
  const runClearedCount = solo?.runClearedCount !== undefined && solo?.runClearedCount !== null
    ? Math.max(0, Math.floor(Number(solo.runClearedCount) || 0))
    : (clearedFloors >= startFloor ? (clearedFloors - startFloor + 1) : 0);
  return { startFloor, clearedFloors, runClearedCount };
}

export const ENDLESS_ATB_BASE_MS = 6800;
export const ENDLESS_ATB_FLOOR_STEP_MS = 180;
export const ENDLESS_ATB_BOSS_BONUS_MS = 500;
export const ENDLESS_ATB_MIN_MS = 3500;
export const ENDLESS_ATB_DMG_RATIO = 0.75;

export function calcEndlessAtbIntervalMs(floor = 1, isBoss = false) {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  const raw = ENDLESS_ATB_BASE_MS - (f - 1) * ENDLESS_ATB_FLOOR_STEP_MS - (isBoss ? ENDLESS_ATB_BOSS_BONUS_MS : 0);
  return Math.max(ENDLESS_ATB_MIN_MS, Math.round(raw));
}

export function calcEndlessAtbDamage(floorCfg, isBossCharged = false) {
  const base = Math.max(60, Math.round(Number(floorCfg?.counterDmg) || 150));
  const scaled = Math.max(40, Math.round(base * ENDLESS_ATB_DMG_RATIO));
  return isBossCharged ? Math.round(scaled * 1.35) : scaled;
}

export function initEndlessAtbState(floorCfg) {
  const intervalMs = calcEndlessAtbIntervalMs(floorCfg?.floor || 1, !!floorCfg?.boss);
  return {
    enabled: true,
    progress: 0,
    intervalMs,
    strikes: 0
  };
}

export function stepEndlessAtb(atb, dtSec) {
  if (!atb || !atb.enabled) return { triggered: false, progress: 0 };
  const dtMs = Math.max(0, Number(dtSec) || 0) * 1000;
  const interval = Math.max(1000, Number(atb.intervalMs) || ENDLESS_ATB_BASE_MS);
  const next = Math.max(0, (Number(atb.progress) || 0) + dtMs / interval);
  if (next >= 1) {
    atb.progress = 0;
    atb.strikes = (atb.strikes || 0) + 1;
    return { triggered: true, progress: 0 };
  }
  atb.progress = next;
  return { triggered: false, progress: next };
}

export function applyEndlessAtbPushback(atb, kind = 'normal') {
  if (!atb || !atb.enabled) return { prev: 0, next: 0, suppressed: false };
  const prev = Math.max(0, Math.min(1, Number(atb.progress) || 0));
  let drop = 0.35;
  if (kind === 'super') drop = 1;
  else if (kind === 'fast') drop = 0.65;
  else if (kind === 'heal') drop = 0.50;
  else if (kind === 'reset') drop = 1;
  const next = Math.max(0, +(prev - drop).toFixed(4));
  atb.progress = next;
  return { prev, next, suppressed: (kind === 'fast' || kind === 'super') && prev >= 0.70 };
}

const POLICY_BOOLEANS = [
  'wrongReview', 'autoTts', 'shieldEnabled', 'pinEnabled',
  'rosterEnabled', 'splitWb', 'bgmOn', 'soundOn', 'daylight', 'turnSpeedup'
];

export function getTurnOverdriveStage(turnRound, enabled) {
  if (!enabled) return 0;
  if (turnRound >= 11) return 2;
  if (turnRound >= 7) return 1;
  return 0;
}

export function getTurnOverdriveDmgMult(stage) {
  if (stage >= 2) return 1.3;
  if (stage === 1) return 1.15;
  return 1;
}

export function isAudioQuestion(q, qType = '') {
  if (!q) return false;
  if (isListenQType(q.dir)) return true;
  if (q.isClock && q.clockDir === 'time2clock') return true;
  if (q.isZhuyin) return true;
  if (q.isMath && q.speechZh && isListenQType(qType)) return true;
  return false;
}

export function getEffectiveTimeLimit(baseTimeLimit, bonusTime = 0, stage = 0, isAudio = false) {
  if (!baseTimeLimit || baseTimeLimit <= 0) return 0;
  const mult = stage >= 2 ? 0.5 : (stage === 1 ? 0.7 : 1);
  const scaled = stage > 0
    ? Math.min(baseTimeLimit, Math.max(4, Math.ceil(baseTimeLimit * mult * 2) / 2))
    : baseTimeLimit;
  const audioBuf = (stage > 0 && isAudio) ? 1.5 : 0;
  return scaled + (bonusTime || 0) + audioBuf;
}

export function sanitizePolicy(rawPolicy) {
  const src = (rawPolicy && typeof rawPolicy === 'object') ? rawPolicy : {};
  const out = structuredClone(DEFAULT_POLICY);

  for (const [k, allowed] of Object.entries(POLICY_ENUMS)) {
    if (typeof src[k] === 'string' && allowed.has(src[k])) out[k] = src[k];
  }

  if (src.timeLimit !== undefined && src.timeLimit !== null && src.timeLimit !== '') {
    const tl = Number(src.timeLimit);
    if (ALLOWED_TIME_LIMITS.has(tl)) out.timeLimit = tl;
  }
  if (src.soloTimeLimit !== undefined && src.soloTimeLimit !== null && src.soloTimeLimit !== '') {
    const stl = Number(src.soloTimeLimit);
    if (ALLOWED_TIME_LIMITS.has(stl)) out.soloTimeLimit = stl;
  }
  if (src.endlessStartFloor !== undefined && src.endlessStartFloor !== null && src.endlessStartFloor !== '') {
    out.endlessStartFloor = sanitizeEndlessStartFloor(src.endlessStartFloor);
  }

  const pickNum = (key, lo, hi, round = false) => {
    if (src[key] === undefined || src[key] === null || src[key] === '') return;
    const n = Number(src[key]);
    if (!Number.isFinite(n)) return;
    const clamped = Math.max(lo, Math.min(hi, n));
    out[key] = round ? Math.round(clamped) : clamped;
  };
  pickNum('maxHp', 500, 10000, true);
  pickNum('starWeight', 1, 5, true);
  pickNum('superReq', 1, 10, true);
  pickNum('p1BonusTime', 0, 30);
  pickNum('p2BonusTime', 0, 30);
  pickNum('p1DmgMult', 0.25, 3);
  pickNum('p2DmgMult', 0.25, 3);

  if (src.pinCode !== undefined && src.pinCode !== null) {
    const digits = String(src.pinCode).replace(/\D/g, '').slice(0, 6);
    if (digits) out.pinCode = digits;
  }

  for (const k of POLICY_BOOLEANS) {
    if (typeof src[k] === 'boolean') out[k] = src[k];
  }
  return out;
}

export function loadState() {
  try {
    const hasStorage = typeof localStorage !== 'undefined' && localStorage !== null;
    const raw = hasStorage ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      const { wordbanks, selectedWbIds, selectedWbIdsP2 } = resolveWordbanksAndSelection(parsed);

      const prevTimeVer = Number(parsed.defaultTimeVersion || 0);
      const needsTimeDefaultSync = prevTimeVer < DEFAULT_TIME_VERSION;
      const mergedPolicy = sanitizePolicy(parsed.policy);
      if (needsTimeDefaultSync) mergedPolicy.timeLimit = 10;

      const { roster, p1Name, p2Name, needsRosterUpgrade, strippedZakkName } = migrateRosterAndNames(parsed, mergedPolicy);
      const nextState = {
        wordbanks,
        selectedWbIds,
        selectedWbIdsP2,
        policy: mergedPolicy,
        heroStats: (parsed.heroStats && typeof parsed.heroStats === 'object') ? parsed.heroStats : {},
        rosterVersion: ROSTER_VERSION,
        defaultTimeVersion: DEFAULT_TIME_VERSION,
        roster,
        studentStats: migrateStudentStats(parsed.studentStats),
        weakWords: (parsed.weakWords && typeof parsed.weakWords === 'object') ? parsed.weakWords : {},
        aiRecord: sanitizeAiRecord(parsed.aiRecord),
        soloRecord: sanitizeSoloRecord(parsed.soloRecord),
        endlessRecord: sanitizeEndlessRecord(parsed.endlessRecord),
        endlessHall: sanitizeEndlessHall(parsed.endlessHall),
        endlessCheckpoints: sanitizeEndlessCheckpoints(parsed.endlessCheckpoints),
        p1Hero: parsed.p1Hero || 'blaze',
        p2Hero: parsed.p2Hero || 'frost',
        p1Gender: parsed.p1Gender === 'f' ? 'f' : 'm',
        p2Gender: parsed.p2Gender === 'm' ? 'm' : 'f',
        p1Name,
        p2Name
      };
      if ((needsRosterUpgrade || needsTimeDefaultSync || strippedZakkName) && hasStorage) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPersistableState(nextState))); } catch (e) {}
      }
      return nextState;
    }
  } catch (e) { /* ignore storage errors */ }
  return createDefaultState();
}

const initialState = loadState();

export const ctx = {
  state: initialState,
  editingWbId: initialState.wordbanks[0].id,
  editingSplitSide: 1,
  setupGradeFilter: '全部',
  setupHallTab: 'floors',
  teacherGradeFilter: '全部',
  battle: null,
  nextMatchId: 0
};

export function allocateMatchId() {
  ctx.nextMatchId += 1;
  return ctx.nextMatchId;
}

export function getState() { return ctx.state; }
export function setState(next) {
  ctx.state = next;
  if (!ctx.state.wordbanks.some(w => w.id === ctx.editingWbId)) {
    ctx.editingWbId = ctx.state.wordbanks[0]?.id || '';
  }
}
export function reloadState() {
  const fresh = loadState();
  setState(fresh);
  return fresh;
}
export function getBattle() { return ctx.battle; }
export function setBattle(next) { ctx.battle = next; }

function buildPersistableState(state) {
  // Built-in wordbanks are always refreshed from DEFAULT_WORDBANKS on load; omit them to keep storage tiny (~3KB vs ~60KB).
  // 不把彩蛋名字寫入預設名稱，確保重新整理後依然保持隱藏
  return {
    ...state,
    wordbanks: Array.isArray(state.wordbanks) ? state.wordbanks.filter(w => w && !w.builtin) : [],
    p1Name: isZakkName(state.p1Name) ? '' : (state.p1Name || ''),
    p2Name: isZakkName(state.p2Name) ? '' : (state.p2Name || '')
  };
}

export function saveState() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage !== null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPersistableState(ctx.state)));
    }
  } catch (e) {}
}

export function getHeroStats(heroId, playerName = '') {
  const base = DEFAULT_HERO_STATS[heroId] || DEFAULT_HERO_STATS.blaze;
  const custom = (ctx.state && ctx.state.heroStats && ctx.state.heroStats[heroId]) || {};
  const zakkBuff = isZakkName(playerName);
  const bonus = zakkBuff ? 500 : 0;
  // Non-numeric custom values (e.g. from an imported backup) fall back to the hero default instead of NaN
  const pick = (key, lo, hi) => {
    const n = Number(custom[key] ?? base[key]);
    return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : base[key]));
  };
  return {
    role: base.role,
    aiSpeed: base.aiSpeed,
    aiHealHp: base.aiHealHp,
    aiStyle: base.aiStyle,
    zakkBuff,
    hp:  pick('hp', 500, 5000) + bonus,
    atk: pick('atk', 50, 200) + bonus,
    def: pick('def', 0, 50) + bonus,
    mag: pick('mag', 100, 1000) + bonus,
    ult: pick('ult', 100, 1000) + bonus
  };
}

function isWordbankAlphaSorted(words) {
  if (!Array.isArray(words) || words.length < 12) return false;
  let pairs = 0;
  let ordered = 0;
  let prev = null;
  for (let i = 0; i < words.length; i++) {
    const raw = words[i]?.en;
    if (!raw) continue;
    const cur = String(raw).trim().toLowerCase();
    if (!cur) continue;
    if (prev !== null) {
      pairs++;
      if (prev <= cur) ordered++;
    }
    prev = cur;
  }
  return pairs > 0 && (ordered / pairs) >= 0.9;
}

export function getSelectedWb(ids = null) {
  const targetIds = Array.isArray(ids) ? ids : (ctx.state.selectedWbIds || []);
  const picked = ctx.state.wordbanks.filter(w => targetIds.includes(w.id));
  if (targetIds.includes(WEAK_WB_ID)) {
    const weakWb = buildWeakWordbank(ctx.state.weakWords);
    if (weakWb) picked.unshift(weakWb);
  }
  const wordMap = new Map();
  const mathModes = [];
  const clockModes = [];
  let zhuyinCount = 0;
  let hasPicture = false;
  let regularCount = 0;

  picked.forEach(wb => {
    if (wb.kind === 'math') {
      mathModes.push(wb.mathMode || 'sub10');
      if (wb.mathMode === 'zhuyin') zhuyinCount++;
      return;
    }
    if (wb.kind === 'clock') {
      clockModes.push(wb.clockMode || 'k30');
      return;
    }
    regularCount++;
    if (wb.kind === 'picture') hasPicture = true;
    if (!Array.isArray(wb.words)) return;
    const isAlphaSorted = isWordbankAlphaSorted(wb.words);
    const noProx = !!wb.isWeakVirtual;
    const wbKind = wb.kind || '';
    wb.words.forEach((w, idx) => {
      if (!w || !w.en) return;
      const key = String(w.en || '').trim().toLowerCase();
      if (!key) return;
      if (!wordMap.has(key)) {
        wordMap.set(key, {
          en: w.en,
          zh: w.zh,
          star: !!w.star,
          ...(w.icon ? { icon: w.icon } : {}),
          _wbId: wb.id,
          _wbKind: wbKind,
          _wbIdx: idx,
          _wbAlpha: isAlphaSorted,
          _noProx: noProx
        });
      } else {
        const cur = wordMap.get(key);
        if (w.star) cur.star = true;
        if (w.icon && !cur.icon) cur.icon = w.icon;
      }
    });
  });

  const words = Array.from(wordMap.values());
  const hasZhuyin = zhuyinCount > 0;
  const hasMath = mathModes.length > zhuyinCount;
  const isMathOnly = mathModes.length > 0 && clockModes.length === 0 && words.length === 0;
  const isClockOnly = clockModes.length > 0 && mathModes.length === 0 && words.length === 0;
  const isDynamicOnly = (mathModes.length + clockModes.length) > 0 && words.length === 0;
  return {
    count: picked.length,
    name: picked.length === 1 ? picked[0].name : `已選 ${picked.length} 個題庫`,
    words,
    mathModes,
    clockModes,
    hasMath,
    hasZhuyin,
    isMathOnly,
    isZhuyinOnly: isMathOnly && zhuyinCount === mathModes.length,
    isClockOnly,
    isDynamicOnly,
    hasPicture,
    regularCount
  };
}

export function filterWordbanks(filterVal) {
  if (!filterVal || filterVal === '全部') return ctx.state.wordbanks;
  if (filterVal === '自訂') return ctx.state.wordbanks.filter(wb => !wb.builtin);
  return ctx.state.wordbanks.filter(wb => getWordbankTag(wb) === filterVal || wb.grade === filterVal);
}
