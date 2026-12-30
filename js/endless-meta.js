/* ================= ENDLESS HALL OF FAME, DUAL-TRACK LEVELING & CHECKPOINTS ================= */

export const PLAYER_MAX_LEVEL = 30;
export const HERO_MASTERY_THRESHOLDS = Object.freeze([0, 35, 95, 190, 340]);
export const HALL_MAX_FLOORS = 10;
export const HALL_MAX_COMBOS = 5;
export const HALL_MAX_DAILY = 3;
export const HALL_MAX_ZAKK = 3;
export const HALL_MAX_RECENT_NAMES = 4;
export const CHECKPOINT_MAX_SLOTS = 8;
export const CHECKPOINT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
export const DAILY_WB_XP_SOFT_CAP = 250;
export const DAILY_WB_XP_OVERCAP_RATE = 0.35;

const VALID_HERO_IDS = new Set(['blaze', 'frost', 'volt', 'sylvia', 'titan', 'nova', 'zakk_mecha']);

export function isZakkNameMeta(name) {
  if (!name) return false;
  return /\bzakk\b/i.test(String(name).trim());
}

export function normalizePlayerName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim().slice(0, 12);
}

export function getLocalDateKey(now = new Date()) {
  const d = (now instanceof Date && !Number.isNaN(now.getTime())) ? now : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/* ----------------- DUAL-TRACK LEVELING ----------------- */

export function getPlayerLevelReqXp(level) {
  const lv = Math.max(1, Math.min(PLAYER_MAX_LEVEL, Math.floor(Number(level) || 1)));
  return 40 + (lv - 1) * 35;
}

export function calcPlayerLevelState(totalXp = 0) {
  const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  let rem = safeXp;
  while (level < PLAYER_MAX_LEVEL) {
    const req = getPlayerLevelReqXp(level);
    if (rem < req) {
      return {
        level,
        totalXp: safeXp,
        curXp: rem,
        nextReq: req,
        pct: Math.min(100, Math.round((rem / req) * 100)),
        isMax: false
      };
    }
    rem -= req;
    level += 1;
  }
  const maxReq = getPlayerLevelReqXp(PLAYER_MAX_LEVEL);
  return {
    level: PLAYER_MAX_LEVEL,
    totalXp: safeXp,
    curXp: maxReq,
    nextReq: maxReq,
    pct: 100,
    isMax: true
  };
}

export function calcHeroMasteryState(heroXp = 0) {
  const safeXp = Math.max(0, Math.floor(Number(heroXp) || 0));
  let tier = 1;
  for (let i = HERO_MASTERY_THRESHOLDS.length - 1; i >= 0; i--) {
    if (safeXp >= HERO_MASTERY_THRESHOLDS[i]) {
      tier = i + 1;
      break;
    }
  }
  const isMax = tier >= HERO_MASTERY_THRESHOLDS.length;
  const floorXp = HERO_MASTERY_THRESHOLDS[tier - 1] || 0;
  const nextThreshold = isMax ? floorXp : HERO_MASTERY_THRESHOLDS[tier];
  const span = Math.max(1, nextThreshold - floorXp);
  const curXp = isMax ? span : (safeXp - floorXp);
  return {
    tier,
    totalXp: safeXp,
    curXp,
    nextReq: span,
    pct: isMax ? 100 : Math.min(100, Math.round((curXp / span) * 100)),
    isMax
  };
}

export function getPlayerLevelPerks(level = 1, heroMasteryTier = 1) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  const ht = Math.max(1, Math.min(5, Math.floor(Number(heroMasteryTier) || 1)));
  const extraHints = lv >= 3 ? 1 : 0;
  const blessingChoices = lv >= 5 ? 3 : 2;
  const extraHealPct = lv >= 8 ? 0.05 : 0;
  const baseAuraTier = (lv >= 15 || ht >= 5) ? 3 : ((lv >= 10 || ht >= 4) ? 2 : ((lv >= 5 || ht >= 2) ? 1 : 0));
  const baseUltEvoTier = (lv >= 15 || ht >= 5) ? 2 : ((lv >= 10 || ht >= 3) ? 1 : 0);

  const perkSummary = [];
  if (extraHints > 0) perkSummary.push('提示 +1');
  if (blessingChoices >= 3) perkSummary.push('強化 3 選 1');
  if (extraHealPct > 0) perkSummary.push('過關多補血');
  if (baseUltEvoTier >= 2) perkSummary.push('終極絕招');
  else if (baseUltEvoTier >= 1) perkSummary.push('絕招進化');
  else if (baseAuraTier >= 1) perkSummary.push('常駐鬥氣');

  let nextMilestoneText = '已解鎖全部能力';
  if (lv < 3) nextMilestoneText = '3 級解鎖提示 +1';
  else if (lv < 5) nextMilestoneText = '5 級解鎖強化 3 選 1';
  else if (lv < 8) nextMilestoneText = '8 級解鎖過關多補血';
  else if (lv < 10) nextMilestoneText = '10 級解鎖絕招進化';
  else if (lv < 15) nextMilestoneText = '15 級解鎖滿階鬥氣';

  return {
    extraHints,
    blessingChoices,
    extraHealPct,
    baseAuraTier,
    baseUltEvoTier,
    perkSummary,
    nextMilestoneText
  };
}

export function resolveWordbankXpWeight(selectedWbs = []) {
  const list = Array.isArray(selectedWbs) ? selectedWbs : [];
  const highGrades = new Set(['小五', '小六', '國中', '美語', '進階英文', '錯字']);
  for (const wb of list) {
    if (!wb) continue;
    if (wb.isWeakVirtual || highGrades.has(wb.grade) || highGrades.has(wb.tag)) return 1.2;
  }
  return 1.0;
}

export function resolveWordbankShortLabel(selectedWbs = []) {
  const list = (Array.isArray(selectedWbs) ? selectedWbs : []).filter(Boolean);
  if (!list.length) return '綜合';
  if (list.length > 1) return '多題庫';
  const wb = list[0];
  if (wb.isWeakVirtual) return '錯字';
  if (wb.kind === 'math') return wb.mathMode === 'zhuyin' ? '注音' : '數學';
  if (wb.kind === 'clock') return '時鐘';
  if (wb.kind === 'picture') return '看圖';
  const validGrades = new Set(['大班', '小三', '小四', '小五', '小六', '國中', '美語', '自訂']);
  if (validGrades.has(wb.grade)) return wb.grade;
  if (wb.tag && !/[★*]/.test(String(wb.tag))) return String(wb.tag).slice(0, 4);
  return '小學';
}

export function calcEndlessRunXp({
  correct = 0,
  runClearedCount = 0,
  bossClears = 0,
  revengeHits = 0,
  wbTierWeight = 1,
  dailyWbXpBefore = 0
} = {}) {
  const c = Math.max(0, Math.floor(Number(correct) || 0));
  const fl = Math.max(0, Math.floor(Number(runClearedCount) || 0));
  const bc = Math.max(0, Math.floor(Number(bossClears) || 0));
  const rv = Math.max(0, Math.floor(Number(revengeHits) || 0));
  if (c <= 0 && fl <= 0) {
    return { earnedXp: 0, heroEarnedXp: 0, softCapped: false, rawBase: 0 };
  }
  const rawBase = Math.max(12, c * 4 + fl * 14 + bc * 25 + rv * 8);
  const weight = Math.max(1, Math.min(1.5, Number(wbTierWeight) || 1));
  const weighted = Math.round(rawBase * weight);
  const prior = Math.max(0, Math.floor(Number(dailyWbXpBefore) || 0));
  const fullRoom = Math.max(0, DAILY_WB_XP_SOFT_CAP - prior);
  const fullPart = Math.min(weighted, fullRoom);
  const overPart = Math.max(0, weighted - fullPart);
  const earnedXp = Math.max(4, Math.round(fullPart + overPart * DAILY_WB_XP_OVERCAP_RATE));
  const heroEarnedXp = Math.max(3, Math.round(earnedXp * 0.75));
  return { earnedXp, heroEarnedXp, softCapped: overPart > 0, rawBase };
}

export function getStudentProgression(studentStats, playerName, heroId = 'blaze') {
  const cleanName = normalizePlayerName(playerName);
  const rec = (cleanName && studentStats && typeof studentStats === 'object') ? studentStats[cleanName] : null;
  const xp = Math.max(0, Math.floor(Number(rec?.xp) || 0));
  const safeHero = VALID_HERO_IDS.has(heroId) ? heroId : 'blaze';
  const heroXp = Math.max(0, Math.floor(Number(rec?.heroXp?.[safeHero]) || 0));
  const levelState = calcPlayerLevelState(xp);
  const heroState = calcHeroMasteryState(heroXp);
  const perks = getPlayerLevelPerks(levelState.level, heroState.tier);
  return {
    exists: !!rec,
    name: cleanName,
    xp,
    levelState,
    heroXp,
    heroState,
    perks,
    bestFloor: Math.max(0, Math.floor(Number(rec?.bestFloor) || 0))
  };
}

export function awardPlayerXp(state, {
  playerName,
  heroId = 'blaze',
  xpResult,
  wbKey = 'default',
  clearedFloors = 0,
  isStandard = true,
  dateKey = getLocalDateKey()
} = {}) {
  const cleanName = normalizePlayerName(playerName);
  if (!state || !cleanName || isZakkNameMeta(cleanName)) return null;
  if (!state.studentStats || typeof state.studentStats !== 'object') state.studentStats = {};
  if (!state.studentStats[cleanName] || typeof state.studentStats[cleanName] !== 'object') {
    state.studentStats[cleanName] = { games: 0, wins: 0, correct: 0, wrong: 0, maxCombo: 0, bestMs: 0 };
  }
  const st = state.studentStats[cleanName];
  const prevXp = Math.max(0, Math.floor(Number(st.xp) || 0));
  const prevLevelState = calcPlayerLevelState(prevXp);
  const safeHero = VALID_HERO_IDS.has(heroId) ? heroId : 'blaze';
  if (!st.heroXp || typeof st.heroXp !== 'object') st.heroXp = {};
  const prevHeroXp = Math.max(0, Math.floor(Number(st.heroXp[safeHero]) || 0));
  const prevHeroState = calcHeroMasteryState(prevHeroXp);

  const earnedXp = Math.max(0, Math.floor(Number(xpResult?.earnedXp) || 0));
  const heroEarnedXp = Math.max(0, Math.floor(Number(xpResult?.heroEarnedXp) || 0));

  st.xp = prevXp + earnedXp;
  const levelState = calcPlayerLevelState(st.xp);
  st.level = levelState.level;

  st.heroXp[safeHero] = prevHeroXp + heroEarnedXp;
  const heroState = calcHeroMasteryState(st.heroXp[safeHero]);

  if (!st.dailyXp || typeof st.dailyXp !== 'object' || st.dailyXp.dateKey !== dateKey) {
    st.dailyXp = { dateKey, byWb: {} };
  }
  if (!st.dailyXp.byWb || typeof st.dailyXp.byWb !== 'object') st.dailyXp.byWb = {};
  const safeWbKey = String(wbKey || 'default').slice(0, 48);
  st.dailyXp.byWb[safeWbKey] = Math.max(0, Math.floor(Number(st.dailyXp.byWb[safeWbKey]) || 0)) + earnedXp;

  const prevBestFloor = Math.max(0, Math.floor(Number(st.bestFloor) || 0));
  const safeCleared = Math.max(0, Math.floor(Number(clearedFloors) || 0));
  const personalBestFloorBroken = !!(isStandard && safeCleared > 0 && safeCleared > prevBestFloor);
  if (personalBestFloorBroken) {
    st.bestFloor = safeCleared;
  }

  return {
    name: cleanName,
    prevLevel: prevLevelState.level,
    newLevel: levelState.level,
    leveledUp: levelState.level > prevLevelState.level,
    prevHeroTier: prevHeroState.tier,
    newHeroTier: heroState.tier,
    heroTierUp: heroState.tier > prevHeroState.tier,
    earnedXp,
    heroEarnedXp,
    softCapped: !!xpResult?.softCapped,
    personalBestFloorBroken,
    prevBestFloor,
    newBestFloor: Math.max(prevBestFloor, personalBestFloorBroken ? safeCleared : prevBestFloor),
    levelState,
    heroState,
    perks: getPlayerLevelPerks(levelState.level, heroState.tier)
  };
}

export function getDailyWbXpSpent(studentStats, playerName, wbKey = 'default', dateKey = getLocalDateKey()) {
  const cleanName = normalizePlayerName(playerName);
  const rec = (cleanName && studentStats && typeof studentStats === 'object') ? studentStats[cleanName] : null;
  if (!rec?.dailyXp || rec.dailyXp.dateKey !== dateKey) return 0;
  const safeWbKey = String(wbKey || 'default').slice(0, 48);
  return Math.max(0, Math.floor(Number(rec.dailyXp.byWb?.[safeWbKey]) || 0));
}

/* ----------------- HALL OF FAME 2.0 ----------------- */

export function createDefaultEndlessHall() {
  return {
    version: 1,
    topFloors: [],
    topCombos: [],
    heroChamps: {},
    dailyBest: { dateKey: '', entries: [] },
    zakkHall: [],
    recentNames: []
  };
}

function sanitizeHallEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = normalizePlayerName(raw.name);
  if (!name) return null;
  const heroId = VALID_HERO_IDS.has(raw.heroId) ? raw.heroId : 'blaze';
  const startFloor = Math.max(1, Math.floor(Number(raw.startFloor) || 1));
  const reachedFloor = Math.max(0, Math.floor(Number(raw.reachedFloor) || 0));
  const runClearedCount = Math.max(0, Math.floor(Number(raw.runClearedCount ?? reachedFloor) || 0));
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 40) : `run_${Date.now()}`,
    name,
    heroId,
    gender: raw.gender === 'f' ? 'f' : 'm',
    reachedFloor,
    runClearedCount,
    startFloor,
    score: Math.max(0, Math.floor(Number(raw.score) || 0)),
    maxCombo: Math.max(0, Math.floor(Number(raw.maxCombo) || 0)),
    correct: Math.max(0, Math.floor(Number(raw.correct) || 0)),
    wbTag: String(raw.wbTag || '小學').slice(0, 6),
    dateKey: typeof raw.dateKey === 'string' ? raw.dateKey.slice(0, 10) : '',
    level: Math.max(1, Math.min(PLAYER_MAX_LEVEL, Math.floor(Number(raw.level) || 1))),
    jumpStart: !!(raw.jumpStart || startFloor > 1),
    ts: Math.max(0, Math.floor(Number(raw.ts) || 0))
  };
}

export function sanitizeEndlessHall(raw) {
  const out = createDefaultEndlessHall();
  if (!raw || typeof raw !== 'object') return out;
  if (Array.isArray(raw.topFloors)) {
    out.topFloors = raw.topFloors.map(sanitizeHallEntry).filter(Boolean).slice(0, HALL_MAX_FLOORS);
  }
  if (Array.isArray(raw.topCombos)) {
    out.topCombos = raw.topCombos.map(sanitizeHallEntry).filter(Boolean).slice(0, HALL_MAX_COMBOS);
  }
  if (raw.heroChamps && typeof raw.heroChamps === 'object') {
    for (const [hid, val] of Object.entries(raw.heroChamps)) {
      if (!VALID_HERO_IDS.has(hid) || hid === 'zakk_mecha') continue;
      const clean = sanitizeHallEntry({ ...val, heroId: hid });
      if (clean && clean.reachedFloor > 0) out.heroChamps[hid] = clean;
    }
  }
  if (raw.dailyBest && typeof raw.dailyBest === 'object') {
    out.dailyBest = {
      dateKey: typeof raw.dailyBest.dateKey === 'string' ? raw.dailyBest.dateKey.slice(0, 10) : '',
      entries: Array.isArray(raw.dailyBest.entries)
        ? raw.dailyBest.entries.map(sanitizeHallEntry).filter(Boolean).slice(0, HALL_MAX_DAILY)
        : []
    };
  }
  if (Array.isArray(raw.zakkHall)) {
    out.zakkHall = raw.zakkHall.map(sanitizeHallEntry).filter(Boolean).slice(0, HALL_MAX_ZAKK);
  }
  if (Array.isArray(raw.recentNames)) {
    const seen = new Set();
    out.recentNames = raw.recentNames
      .map(normalizePlayerName)
      .filter(n => n && !isZakkNameMeta(n) && !seen.has(n) && (seen.add(n), true))
      .slice(0, HALL_MAX_RECENT_NAMES);
  }
  return out;
}

export function calcEndlessScore({
  runClearedCount = 0,
  bossClears = 0,
  maxCombo = 0,
  correct = 0,
  speedCrits = 0,
  champDefeated = false
} = {}) {
  const fl = Math.max(0, Math.floor(Number(runClearedCount) || 0));
  const bc = Math.max(0, Math.floor(Number(bossClears) || 0));
  const mc = Math.max(0, Math.floor(Number(maxCombo) || 0));
  const cr = Math.max(0, Math.floor(Number(correct) || 0));
  const sc = Math.max(0, Math.floor(Number(speedCrits) || 0));
  return Math.max(0, fl * 1000 + bc * 500 + mc * 80 + cr * 15 + sc * 40 + (champDefeated ? 1500 : 0));
}

export function isEndlessStandardRun({
  startFloor = 1,
  maxHp = 2000,
  p1DmgMult = 1,
  isZakk = false
} = {}) {
  return Math.floor(Number(startFloor) || 1) === 1
    && Number(maxHp || 2000) <= 2000
    && Number(p1DmgMult || 1) <= 1.001
    && !isZakk;
}

function getEffectiveRankFloor(entry) {
  if (!entry) return 0;
  return entry.jumpStart ? entry.runClearedCount : entry.reachedFloor;
}

export function compareFloorEntries(a, b) {
  const efDiff = getEffectiveRankFloor(b) - getEffectiveRankFloor(a);
  if (efDiff !== 0) return efDiff;
  if (!!a.jumpStart !== !!b.jumpStart) return a.jumpStart ? 1 : -1;
  const scoreDiff = (b.score || 0) - (a.score || 0);
  if (scoreDiff !== 0) return scoreDiff;
  return (b.ts || 0) - (a.ts || 0);
}

export function compareComboEntries(a, b) {
  const cDiff = (b.maxCombo || 0) - (a.maxCombo || 0);
  if (cDiff !== 0) return cDiff;
  const scoreDiff = (b.score || 0) - (a.score || 0);
  if (scoreDiff !== 0) return scoreDiff;
  return (b.ts || 0) - (a.ts || 0);
}

function upsertSortedBoard(entries, candidate, compareFn, limit) {
  const list = Array.isArray(entries) ? entries.map(e => ({ ...e })) : [];
  const existingIdx = list.findIndex(e => e.name === candidate.name);
  if (existingIdx >= 0) {
    if (compareFn(candidate, list[existingIdx]) < 0) {
      list[existingIdx] = { ...candidate };
    } else {
      // Keep best score/floor, only refresh latest level badge
      list[existingIdx].level = Math.max(list[existingIdx].level || 1, candidate.level || 1);
    }
  } else {
    list.push({ ...candidate });
  }
  list.sort(compareFn);
  return list.slice(0, limit);
}

export function getEndlessHallSnapshot(hall, dateKey = getLocalDateKey()) {
  const safe = sanitizeEndlessHall(hall);
  const topFloors = [...safe.topFloors].sort(compareFloorEntries);
  const topCombos = [...safe.topCombos].sort(compareComboEntries);
  const dailyEntries = safe.dailyBest.dateKey === dateKey
    ? [...safe.dailyBest.entries].sort(compareFloorEntries)
    : [];
  const zakkHall = [...safe.zakkHall].sort(compareFloorEntries);
  const champion = topFloors.find(e => !e.jumpStart && e.reachedFloor > 0) || topFloors[0] || null;
  const todayChampion = dailyEntries[0] || null;
  return {
    topFloors,
    topCombos,
    heroChamps: safe.heroChamps,
    dailyEntries,
    zakkHall,
    champion,
    todayChampion,
    recentNames: safe.recentNames
  };
}

export function getNextHallTarget(hall, currentFloor = 0, playerName = '', dateKey = getLocalDateKey()) {
  const snap = getEndlessHallSnapshot(hall, dateKey);
  const cur = Math.max(0, Math.floor(Number(currentFloor) || 0));
  const cleanSelf = normalizePlayerName(playerName);
  const standardAbove = snap.topFloors.filter(e => !e.jumpStart && e.reachedFloor > cur);
  if (!standardAbove.length) return null;
  const rivals = standardAbove.filter(e => !cleanSelf || e.name !== cleanSelf);
  const pool = rivals.length ? rivals : standardAbove;
  // Pick the closest floor above currentFloor
  const closest = [...pool].sort((a, b) => a.reachedFloor - b.reachedFloor)[0];
  if (!closest) return null;
  return {
    name: closest.name,
    reachedFloor: closest.reachedFloor,
    heroId: closest.heroId,
    diff: closest.reachedFloor - cur,
    isSelf: !!(cleanSelf && closest.name === cleanSelf)
  };
}

export function getChampionShadowConfig(hall, floorNum = 1, playerName = '', dateKey = getLocalDateKey()) {
  const f = Math.max(1, Math.floor(Number(floorNum) || 1));
  if (f < 5) return null;
  const snap = getEndlessHallSnapshot(hall, dateKey);
  const champ = snap.champion;
  if (!champ || champ.jumpStart || champ.reachedFloor < 5) return null;
  // Every 10th floor is guaranteed Mecha Dragon Boss; shift shadow to reachedFloor + 1 so F10/20/30 champions still guard the throne!
  const targetFloor = (champ.reachedFloor % 10 === 0) ? (champ.reachedFloor + 1) : champ.reachedFloor;
  if (targetFloor !== f) return null;
  const cleanSelf = normalizePlayerName(playerName);
  return {
    name: champ.name,
    heroId: champ.heroId || 'blaze',
    gender: champ.gender === 'f' ? 'f' : 'm',
    reachedFloor: champ.reachedFloor,
    shadowFloor: targetFloor,
    level: champ.level || 1,
    isSelfShadow: !!(cleanSelf && champ.name === cleanSelf)
  };
}

function computeProjectedImprovedRank(entries, candidate, compareFn, limit) {
  const list = Array.isArray(entries) ? entries : [];
  const existing = list.find(e => e.name === candidate.name);
  // Existing player only qualifies as a new board entry if this run strictly improves their prior record
  if (existing && compareFn(candidate, existing) >= 0) return 0;
  const projected = upsertSortedBoard(list, candidate, compareFn, limit);
  const idx = projected.findIndex(e => e.name === candidate.name);
  return idx >= 0 ? (idx + 1) : 0;
}

export function evaluateEndlessHallQualification(hall, rawCandidate, dateKey = getLocalDateKey()) {
  const snap = getEndlessHallSnapshot(hall, dateKey);
  const startFloor = Math.max(1, Math.floor(Number(rawCandidate?.startFloor) || 1));
  const reachedFloor = Math.max(0, Math.floor(Number(rawCandidate?.reachedFloor) || 0));
  const runClearedCount = Math.max(0, Math.floor(Number(rawCandidate?.runClearedCount ?? reachedFloor) || 0));
  const maxCombo = Math.max(0, Math.floor(Number(rawCandidate?.maxCombo) || 0));
  const isZakk = !!(rawCandidate?.isZakk || isZakkNameMeta(rawCandidate?.name));
  const jumpStart = !!(rawCandidate?.wasNonStandard) || startFloor > 1 || !isEndlessStandardRun({
    startFloor,
    maxHp: rawCandidate?.maxHp ?? 2000,
    p1DmgMult: rawCandidate?.p1DmgMult ?? 1,
    isZakk: false
  });
  const candidate = sanitizeHallEntry({
    ...rawCandidate,
    name: normalizePlayerName(rawCandidate?.name) || '__preview__',
    startFloor,
    reachedFloor,
    runClearedCount,
    jumpStart,
    dateKey,
    ts: rawCandidate?.ts || Date.now()
  });
  const nextTarget = getNextHallTarget(hall, reachedFloor, rawCandidate?.name || '', dateKey);

  if (!candidate || (runClearedCount <= 0 && maxCombo < 5)) {
    return {
      qualifies: false,
      isZakk,
      jumpStart,
      floorRank: 0,
      dailyRank: 0,
      comboRank: 0,
      isNewHeroChamp: false,
      isNewChampion: false,
      beatenChampionName: '',
      nextTarget
    };
  }

  if (isZakk) {
    const zRank = runClearedCount > 0
      ? computeProjectedImprovedRank(snap.zakkHall, candidate, compareFloorEntries, HALL_MAX_ZAKK)
      : 0;
    return {
      qualifies: zRank > 0,
      isZakk: true,
      jumpStart,
      floorRank: zRank,
      dailyRank: 0,
      comboRank: 0,
      isNewHeroChamp: false,
      isNewChampion: false,
      beatenChampionName: '',
      nextTarget
    };
  }

  const eligibleForFloorBoard = runClearedCount > 0 && (!jumpStart || runClearedCount >= 5);
  let floorRank = 0;
  let dailyRank = 0;
  let isNewChampion = false;
  let beatenChampionName = '';

  if (eligibleForFloorBoard) {
    floorRank = computeProjectedImprovedRank(snap.topFloors, candidate, compareFloorEntries, HALL_MAX_FLOORS);
    dailyRank = computeProjectedImprovedRank(snap.dailyEntries, candidate, compareFloorEntries, HALL_MAX_DAILY);
    const prevChamp = snap.champion;
    if (!jumpStart && floorRank === 1) {
      if (!prevChamp || compareFloorEntries(candidate, prevChamp) < 0) {
        isNewChampion = true;
        if (prevChamp && prevChamp.name !== candidate.name) {
          beatenChampionName = prevChamp.name;
        }
      }
    }
  }

  let comboRank = 0;
  if (maxCombo >= 5) {
    comboRank = computeProjectedImprovedRank(snap.topCombos, candidate, compareComboEntries, HALL_MAX_COMBOS);
  }

  const heroId = candidate.heroId;
  const prevHeroChamp = snap.heroChamps[heroId];
  const isNewHeroChamp = !!(
    !jumpStart
    && runClearedCount > 0
    && heroId !== 'zakk_mecha'
    && (!prevHeroChamp || compareFloorEntries(candidate, prevHeroChamp) < 0)
  );

  const qualifies = floorRank > 0 || dailyRank > 0 || comboRank > 0 || isNewHeroChamp;
  return {
    qualifies,
    isZakk: false,
    jumpStart,
    floorRank,
    dailyRank,
    comboRank,
    isNewHeroChamp,
    isNewChampion,
    beatenChampionName,
    nextTarget
  };
}

export function recordEndlessHallEntry(state, rawCandidate, dateKey = getLocalDateKey()) {
  if (!state) return null;
  const cleanName = normalizePlayerName(rawCandidate?.name);
  if (!cleanName) return null;
  state.endlessHall = sanitizeEndlessHall(state.endlessHall);
  const hall = state.endlessHall;
  const qual = evaluateEndlessHallQualification(hall, { ...rawCandidate, name: cleanName }, dateKey);

  const entry = sanitizeHallEntry({
    ...rawCandidate,
    id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    jumpStart: qual.jumpStart,
    dateKey,
    ts: rawCandidate?.ts || Date.now()
  });
  if (!entry) return null;

  if (!qual.isZakk) {
    hall.recentNames = [cleanName, ...hall.recentNames.filter(n => n !== cleanName)].slice(0, HALL_MAX_RECENT_NAMES);
  }

  if (qual.isZakk) {
    if (qual.floorRank > 0) {
      hall.zakkHall = upsertSortedBoard(hall.zakkHall, entry, compareFloorEntries, HALL_MAX_ZAKK);
    }
    return { saved: qual.qualifies, entry, ...qual };
  }

  if (qual.floorRank > 0) {
    hall.topFloors = upsertSortedBoard(hall.topFloors, entry, compareFloorEntries, HALL_MAX_FLOORS);
  }
  if (qual.dailyRank > 0) {
    const baseDaily = hall.dailyBest.dateKey === dateKey ? hall.dailyBest.entries : [];
    hall.dailyBest = {
      dateKey,
      entries: upsertSortedBoard(baseDaily, entry, compareFloorEntries, HALL_MAX_DAILY)
    };
  }
  if (qual.comboRank > 0) {
    hall.topCombos = upsertSortedBoard(hall.topCombos, entry, compareComboEntries, HALL_MAX_COMBOS);
  }
  if (qual.isNewHeroChamp) {
    hall.heroChamps[entry.heroId] = { ...entry };
  }

  return { saved: qual.qualifies, entry, ...qual };
}

/* ----------------- CROSS-DAY CHECKPOINT ----------------- */

export function getCheckpointKey(playerName = '') {
  const clean = normalizePlayerName(playerName);
  return clean || '__guest__';
}

function sanitizeSingleCheckpoint(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (isZakkNameMeta(raw.playerName) || raw.heroId === 'zakk_mecha') return null;
  const nextFloor = Math.floor(Number(raw.nextFloor) || 0);
  const runClearedCount = Math.floor(Number(raw.runClearedCount) || 0);
  const hp = Math.floor(Number(raw.hp) || 0);
  const maxHp = Math.max(200, Math.floor(Number(raw.maxHp) || 2000));
  if (nextFloor < 2 || runClearedCount < 1 || hp <= 0) return null;
  const heroId = VALID_HERO_IDS.has(raw.heroId) ? raw.heroId : 'blaze';
  const b = (raw.blessings && typeof raw.blessings === 'object') ? raw.blessings : {};
  const p1DmgMult = Number.isFinite(Number(raw.p1DmgMult))
    ? Math.max(0.25, Math.min(3, Number(raw.p1DmgMult)))
    : 1;
  const startFloor = Math.max(1, Math.floor(Number(raw.startFloor) || 1));
  const maxHpPolicy = Math.max(500, Math.min(10000, Math.floor(Number(raw.maxHpPolicy) || 2000)));
  const wasNonStandard = !!(raw.wasNonStandard || !isEndlessStandardRun({
    startFloor,
    maxHp: maxHpPolicy,
    p1DmgMult,
    isZakk: false
  }));
  return {
    playerName: normalizePlayerName(raw.playerName),
    heroId,
    gender: raw.gender === 'f' ? 'f' : 'm',
    nextFloor,
    startFloor,
    clearedFloors: Math.max(1, Math.floor(Number(raw.clearedFloors) || (nextFloor - 1))),
    runClearedCount,
    bossClears: Math.max(0, Math.floor(Number(raw.bossClears) || 0)),
    champDefeated: !!raw.champDefeated,
    pendingBlessingFloor: Math.max(0, Math.floor(Number(raw.pendingBlessingFloor) || 0)),
    overtakenNames: Array.isArray(raw.overtakenNames)
      ? [...new Set(raw.overtakenNames.map(normalizePlayerName).filter(Boolean))].slice(0, 16)
      : [],
    p1DmgMult,
    wasNonStandard,
    hp: Math.min(maxHp, hp),
    maxHp,
    shield: !!raw.shield,
    blessings: {
      atkBonus: Math.max(0, Math.min(5, Number(b.atkBonus) || 0)),
      ultBonus: Math.max(0, Math.min(5, Number(b.ultBonus) || 0)),
      maxHints: Math.max(2, Math.min(4, Math.floor(Number(b.maxHints) || 2))),
      auraTier: Math.max(0, Math.min(3, Math.floor(Number(b.auraTier) || 0))),
      ultEvoTier: Math.max(0, Math.min(3, Math.floor(Number(b.ultEvoTier) || 0)))
    },
    recentHeroIds: Array.isArray(raw.recentHeroIds) ? raw.recentHeroIds.slice(-3) : [],
    recentMutations: Array.isArray(raw.recentMutations) ? raw.recentMutations.slice(-2) : [],
    recentSpecialties: Array.isArray(raw.recentSpecialties) ? raw.recentSpecialties.slice(-2) : [],
    correct: Math.max(0, Math.floor(Number(raw.correct) || 0)),
    wrong: Math.max(0, Math.floor(Number(raw.wrong) || 0)),
    maxCombo: Math.max(0, Math.floor(Number(raw.maxCombo) || 0)),
    speedCrits: Math.max(0, Math.floor(Number(raw.speedCrits) || 0)),
    goldenHits: Math.max(0, Math.floor(Number(raw.goldenHits) || 0)),
    healCrits: Math.max(0, Math.floor(Number(raw.healCrits) || 0)),
    revengeHits: Math.max(0, Math.floor(Number(raw.revengeHits) || 0)),
    fastestMs: Number.isFinite(Number(raw.fastestMs)) && Number(raw.fastestMs) > 0 ? Number(raw.fastestMs) : null,
    wrongList: Array.isArray(raw.wrongList) ? raw.wrongList.slice(0, 20).map(w => ({
      en: String(w?.en || ''),
      zh: String(w?.zh || ''),
      fixed: !!w?.fixed,
      ...(w?.isMath ? { isMath: true } : {}),
      ...(w?.isClock ? { isClock: true } : {}),
      ...(w?.isZhuyin ? { isZhuyin: true } : {})
    })).filter(w => w.en) : [],
    seenWords: Array.isArray(raw.seenWords) ? raw.seenWords.slice(0, 80).map(s => String(s)) : [],
    wbIds: Array.isArray(raw.wbIds) ? raw.wbIds.slice(0, 8).map(s => String(s)) : [],
    qType: typeof raw.qType === 'string' ? raw.qType : 'en2zh',
    soloTimeLimit: Math.max(0, Math.floor(Number(raw.soloTimeLimit) || 0)),
    maxHpPolicy,
    ts: Math.max(0, Math.floor(Number(raw.ts) || Date.now()))
  };
}

export function sanitizeEndlessCheckpoints(raw, nowMs = Date.now()) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const entries = [];
  for (const [k, v] of Object.entries(raw)) {
    const clean = sanitizeSingleCheckpoint(v);
    if (!clean) continue;
    if (nowMs - clean.ts > CHECKPOINT_MAX_AGE_MS) continue;
    const key = k === '__guest__' ? '__guest__' : getCheckpointKey(k);
    entries.push([key, clean]);
  }
  entries.sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0));
  for (const [k, v] of entries.slice(0, CHECKPOINT_MAX_SLOTS)) {
    out[k] = v;
  }
  return out;
}

export function getEndlessCheckpoint(state, playerName = '', nowMs = Date.now()) {
  if (!state?.endlessCheckpoints || typeof state.endlessCheckpoints !== 'object') return null;
  if (isZakkNameMeta(playerName)) return null;
  const key = getCheckpointKey(playerName);
  const cp = sanitizeSingleCheckpoint(state.endlessCheckpoints[key]);
  if (!cp || (nowMs - cp.ts > CHECKPOINT_MAX_AGE_MS)) return null;
  return cp;
}

export function saveEndlessCheckpoint(state, playerName = '', data = null, nowMs = Date.now()) {
  if (!state || !data) return null;
  if (isZakkNameMeta(playerName) || data.heroId === 'zakk_mecha') return null;
  const key = getCheckpointKey(playerName);
  const clean = sanitizeSingleCheckpoint({ ...data, playerName: normalizePlayerName(playerName), ts: nowMs });
  if (!clean) return null;
  const map = (state.endlessCheckpoints && typeof state.endlessCheckpoints === 'object')
    ? { ...state.endlessCheckpoints, [key]: clean }
    : { [key]: clean };
  state.endlessCheckpoints = sanitizeEndlessCheckpoints(map, nowMs);
  return clean;
}

export function clearEndlessCheckpoint(state, playerName = '') {
  if (!state?.endlessCheckpoints || typeof state.endlessCheckpoints !== 'object') return;
  const key = getCheckpointKey(playerName);
  if (key in state.endlessCheckpoints) {
    delete state.endlessCheckpoints[key];
  }
}
