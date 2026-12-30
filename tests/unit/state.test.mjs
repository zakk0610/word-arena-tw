// Unit tests for state policy sanitization and storage migrations. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ctx,
  DEFAULT_POLICY,
  DEFAULT_ROSTER,
  STORAGE_KEY,
  QTYPE_LABELS,
  isZakkName,
  isListenQType,
  sanitizePolicy,
  sanitizeCustomWordbanks,
  loadState,
  saveState,
  getSelectedWb,
  getTurnOverdriveStage,
  getTurnOverdriveDmgMult,
  isAudioQuestion,
  getEffectiveTimeLimit,
  ENDLESS_START_FLOORS,
  sanitizeEndlessStartFloor,
  computeEndlessRunTally,
  calcEndlessAtbIntervalMs,
  calcEndlessAtbDamage,
  initEndlessAtbState,
  stepEndlessAtb,
  applyEndlessAtbPushback
} from '../../js/state.js';
import { pickSmartDistractors } from '../../js/distractors.js';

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

test('sanitizePolicy: preserves valid overrides across enums, numbers, pinCode, booleans', () => {
  const out = sanitizePolicy({
    playMode: 'ai',
    qType: 'listen',
    timeLimit: 5,
    maxHp: 3000,
    wrongReview: false,
    starWeight: 3,
    wrongRule: 'hurt_self',
    autoTts: false,
    aiLevel: 'hard',
    shieldEnabled: false,
    superReq: 5,
    p1BonusTime: 3,
    p1DmgMult: 1.25,
    p2BonusTime: 5,
    p2DmgMult: 0.8,
    pinEnabled: true,
    pinCode: '9876',
    rosterEnabled: false,
    splitWb: true,
    artStyle: 'style2',
    bgmTrack: '2C',
    bgmOn: false,
    soundOn: false,
    daylight: true
  });
  assert.equal(out.playMode, 'ai');
  assert.equal(out.qType, 'listen');
  assert.equal(out.timeLimit, 5);
  assert.equal(out.maxHp, 3000);
  assert.equal(out.wrongRule, 'hurt_self');
  assert.equal(out.aiLevel, 'hard');
  assert.equal(out.artStyle, 'style2');
  assert.equal(out.bgmTrack, '2C');
  assert.equal(out.pinCode, '9876');
  assert.equal(out.daylight, true);
  assert.equal(out.p1DmgMult, 1.25);
});

test('sanitizePolicy: rejects invalid enums, NaN/out-of-range numbers, non-booleans, unknown keys', () => {
  const out = sanitizePolicy({
    playMode: 'hacked',
    qType: 123,
    timeLimit: 99,
    maxHp: 'NaN',
    starWeight: -5,
    superReq: 999,
    p1BonusTime: -10,
    p2DmgMult: 50,
    pinCode: 'ab!@#',
    bgmOn: 'yes',
    daylight: 1,
    __proto__: { polluted: true },
    extraJunk: 'should be ignored'
  });
  assert.equal(out.playMode, DEFAULT_POLICY.playMode);
  assert.equal(out.qType, DEFAULT_POLICY.qType);
  assert.equal(out.timeLimit, DEFAULT_POLICY.timeLimit);
  assert.equal(out.maxHp, DEFAULT_POLICY.maxHp);
  assert.equal(out.starWeight, 1);
  assert.equal(out.superReq, 10);
  assert.equal(out.p1BonusTime, 0);
  assert.equal(out.p2DmgMult, 3);
  assert.equal(out.pinCode, '1234');
  assert.equal(out.bgmOn, DEFAULT_POLICY.bgmOn);
  assert.equal(out.daylight, DEFAULT_POLICY.daylight);
  assert.equal('extraJunk' in out, false);
});

test('sanitizePolicy: handles null/undefined and allows timeLimit 0 (unlimited)', () => {
  assert.deepEqual(sanitizePolicy(null), DEFAULT_POLICY);
  assert.deepEqual(sanitizePolicy(undefined), DEFAULT_POLICY);
  assert.equal(sanitizePolicy({ timeLimit: 0 }).timeLimit, 0);
  assert.equal(sanitizePolicy({ timeLimit: '0' }).timeLimit, 0);
});

test('sanitizeCustomWordbanks: skips builtins, dedupes words, avoids colliding IDs', () => {
  const out = sanitizeCustomWordbanks([
    { id: 'wb-star-3', name: 'Fake Builtin', builtin: true, words: [{ en: 'cat', zh: '貓' }] },
    { id: 'wb-star-3', name: 'Colliding ID', builtin: false, words: [{ en: 'Cat', zh: '貓' }, { en: 'cat', zh: '貓2' }] },
    { id: 'empty', name: 'Empty', builtin: false, words: [{ en: '', zh: '無' }] }
  ]);
  assert.equal(out.length, 1);
  assert.notEqual(out[0].id, 'wb-star-3');
  assert.equal(out[0].words.length, 1);
  assert.equal(out[0].words[0].en, 'Cat');
});

test('loadState: migrates legacy wordbank IDs, roster v4 typos, Zakk names, custom students, and studentStats keys', () => {
  assert.ok(Array.isArray(DEFAULT_ROSTER) && DEFAULT_ROSTER.length > 0);
  const trimmedRoster = DEFAULT_ROSTER.map(n => (typeof n === 'string' ? n.trim() : ''));
  assert.ok(trimmedRoster.every(Boolean), 'DEFAULT_ROSTER entries must be non-empty strings');
  assert.equal(new Set(trimmedRoster).size, DEFAULT_ROSTER.length, 'DEFAULT_ROSTER entries must be unique');
  assert.ok(DEFAULT_ROSTER.every(n => !isZakkName(n)), 'DEFAULT_ROSTER must not contain plain Zakk Easter egg name');

  const saved = {
    rosterVersion: 4,
    defaultTimeVersion: 0,
    selectedWbIds: ['wb-g3-u1'],
    roster: ['11 李東驗', '11 陳雞豪', 'Zakk', '99 王小明'],
    p1Name: 'Zakk',
    p2Name: '11 陳雞豪',
    studentStats: { '11 陳雞豪': { wins: 2 } },
    policy: { timeLimit: 5, playMode: 'invalid', maxHp: 1000 }
  };
  withMockStorage({ [STORAGE_KEY]: JSON.stringify(saved) }, () => {
    const st = loadState();
    assert.deepEqual(st.selectedWbIds, ['wb-star-3']);
    assert.deepEqual(st.roster, [...DEFAULT_ROSTER, '99 王小明']);
    assert.equal(st.p1Name, '');
    assert.equal(st.p2Name, '11 陳❤️豪');
    assert.deepEqual(st.studentStats['11 陳❤️豪'], { wins: 2 });
    assert.equal('11 陳雞豪' in st.studentStats, false);
    assert.equal(st.policy.timeLimit, 10); // defaultTimeVersion 0 -> 1 resets timeLimit to 10
    assert.equal(st.policy.playMode, 'dual'); // invalid enum sanitized
    assert.equal(st.policy.maxHp, 1000);
  });
});

test('saveState: omits built-in wordbanks from localStorage while keeping custom wordbanks', () => {
  const prevState = ctx.state;
  const customWb = { id: 'wb-custom-test', name: 'Test', grade: '自訂', builtin: false, words: [{ en: 'sun', zh: '太陽', star: false }] };
  ctx.state = { ...prevState, wordbanks: [customWb, ...prevState.wordbanks] };
  try {
    withMockStorage({}, (store) => {
      saveState();
      const raw = store.get(STORAGE_KEY);
      assert.ok(raw && raw.length < 5000, `persisted state too large: ${raw?.length} bytes`);
      const persisted = JSON.parse(raw);
      assert.equal(persisted.wordbanks.length, 1);
      assert.equal(persisted.wordbanks[0].id, 'wb-custom-test');
      const reloaded = loadState();
      assert.equal(reloaded.wordbanks[0].id, 'wb-custom-test');
      assert.ok(reloaded.wordbanks.some(w => w.builtin));
    });
  } finally {
    ctx.state = prevState;
  }
});

test('saveState: runtime distractor metadata (_distIndex, _wb*, _noProx) never mutates customWb or leaks to localStorage', () => {
  const prevState = ctx.state;
  const customWb = {
    id: 'wb-custom-meta-leak',
    name: 'Meta Leak Test',
    grade: '自訂',
    builtin: false,
    words: [
      { en: 'apple', zh: '蘋果', star: false },
      { en: 'banana', zh: '香蕉', star: false },
      { en: 'cherry', zh: '櫻桃', star: false },
      { en: 'grape', zh: '葡萄', star: true }
    ]
  };
  ctx.state = { ...prevState, wordbanks: [customWb, ...prevState.wordbanks] };
  try {
    const sel = getSelectedWb([customWb.id]);
    assert.equal(sel.words.length, 4);
    assert.equal(sel.words[0]._wbId, customWb.id);

    for (const dir of ['en2zh', 'zh2en', 'listen', 'listen2en']) {
      const q = pickSmartDistractors(sel, sel.words[0], dir);
      assert.equal(q.choices.length, 4);
    }
    assert.ok(sel._distIndex, 'expected pickSmartDistractors to populate _distIndex on merged selection');

    withMockStorage({}, (store) => {
      saveState();

      // 1. Original customWb and its word entries remain untouched
      assert.equal('_distIndex' in customWb, false);
      const wordMetaKeys = ['_wbId', '_wbKind', '_wbIdx', '_wbAlpha', '_noProx'];
      for (const w of customWb.words) {
        for (const key of wordMetaKeys) {
          assert.equal(key in w, false, `customWb word "${w.en}" must not be polluted with ${key}`);
        }
      }

      // 2. Persisted localStorage payload contains no runtime distractor metadata and stays compact
      const raw = store.get(STORAGE_KEY);
      assert.ok(raw && Buffer.byteLength(raw, 'utf8') < 5000, `persisted state too large: ${raw ? Buffer.byteLength(raw, 'utf8') : 0} bytes`);
      for (const key of [...wordMetaKeys, '_distIndex']) {
        assert.equal(raw.includes(key), false, `localStorage must not contain ${key}`);
      }
    });
  } finally {
    ctx.state = prevState;
  }
});

test('turn overdrive: stage thresholds, damage multipliers, 4s floor, bonusTime & audio buffer', () => {
  // Stage thresholds: R1-6 -> 0, R7-10 -> 1, R11+ -> 2; disabled -> 0
  assert.equal(getTurnOverdriveStage(1, true), 0);
  assert.equal(getTurnOverdriveStage(6, true), 0);
  assert.equal(getTurnOverdriveStage(7, true), 1);
  assert.equal(getTurnOverdriveStage(10, true), 1);
  assert.equal(getTurnOverdriveStage(11, true), 2);
  assert.equal(getTurnOverdriveStage(15, false), 0);

  // Damage multipliers
  assert.equal(getTurnOverdriveDmgMult(0), 1);
  assert.equal(getTurnOverdriveDmgMult(1), 1.15);
  assert.equal(getTurnOverdriveDmgMult(2), 1.3);

  // Effective time limits (10s base)
  assert.equal(getEffectiveTimeLimit(10, 0, 0, false), 10);
  assert.equal(getEffectiveTimeLimit(10, 0, 1, false), 7);
  assert.equal(getEffectiveTimeLimit(10, 0, 2, false), 5);

  // 15s / 8s / 5s bases with 0.5s ceiling and 4s hard floor
  assert.equal(getEffectiveTimeLimit(15, 0, 1, false), 10.5);
  assert.equal(getEffectiveTimeLimit(15, 0, 2, false), 7.5);
  assert.equal(getEffectiveTimeLimit(8, 0, 1, false), 6);
  assert.equal(getEffectiveTimeLimit(8, 0, 2, false), 4);
  assert.equal(getEffectiveTimeLimit(5, 0, 1, false), 4);
  assert.equal(getEffectiveTimeLimit(5, 0, 2, false), 4);

  // Handicap bonusTime preserved 100%, audio buffer +1.5s only in overdrive
  assert.equal(getEffectiveTimeLimit(10, 3, 0, true), 13);
  assert.equal(getEffectiveTimeLimit(10, 3, 1, false), 10);
  assert.equal(getEffectiveTimeLimit(10, 3, 1, true), 11.5);
  assert.equal(getEffectiveTimeLimit(10, 5, 2, true), 11.5);

  // Unlimited timeLimit (0) stays 0
  assert.equal(getEffectiveTimeLimit(0, 5, 2, true), 0);

  // Audio question & listening qType detection
  assert.equal(isListenQType('listen'), true);
  assert.equal(isListenQType('listen2en'), true);
  assert.equal(isListenQType('en2zh'), false);
  assert.equal(isListenQType('zh2en'), false);
  assert.equal(isListenQType('cloze'), false);
  assert.equal(isListenQType('mix'), false);
  assert.equal(QTYPE_LABELS.listen, '聽音→中');
  assert.equal(QTYPE_LABELS.listen2en, '聽音→英');
  assert.equal(QTYPE_LABELS.cloze, '拼字填空');
  assert.equal(sanitizePolicy({ qType: 'listen2en' }).qType, 'listen2en');
  assert.equal(sanitizePolicy({ qType: 'cloze' }).qType, 'cloze');
  assert.equal(isAudioQuestion({ dir: 'listen' }), true);
  assert.equal(isAudioQuestion({ dir: 'listen2en' }), true);
  assert.equal(isAudioQuestion({ dir: 'cloze' }), false);
  assert.equal(isAudioQuestion({ isClock: true, clockDir: 'time2clock' }), true);
  assert.equal(isAudioQuestion({ isMath: true, speechZh: '一加一' }, 'listen'), true);
  assert.equal(isAudioQuestion({ isMath: true, speechZh: '一加一' }, 'listen2en'), true);
  assert.equal(isAudioQuestion({ isMath: true, speechZh: '一加一' }, 'cloze'), false);
  assert.equal(isAudioQuestion({ dir: 'en2zh' }), false);

  // sanitizePolicy preserves turnSpeedup boolean
  assert.equal(sanitizePolicy({ turnSpeedup: false }).turnSpeedup, false);
  assert.equal(sanitizePolicy({ turnSpeedup: 'nope' }).turnSpeedup, true);
});

test('solo challenge: playMode solo, soloTimeLimit, soloRecord sanitization, and virtual weak wordbank', async () => {
  const { SOLO_STAGES, WEAK_WB_ID, buildWeakWordbank, getSelectedWb } = await import('../../js/state.js');

  assert.equal(SOLO_STAGES.length, 3);
  assert.equal(SOLO_STAGES[2].boss, true);
  assert.equal(DEFAULT_POLICY.soloTimeLimit, 0);

  const soloPol = sanitizePolicy({ playMode: 'solo', soloTimeLimit: 15 });
  assert.equal(soloPol.playMode, 'solo');
  assert.equal(soloPol.soloTimeLimit, 15);
  assert.equal(sanitizePolicy({ soloTimeLimit: 999 }).soloTimeLimit, 0);

  // buildWeakWordbank requires >= 4 valid words and sorts by wrong count descending
  assert.equal(buildWeakWordbank({ apple: { zh: '蘋果', count: 2 } }), null);
  const weakMap = {
    cat: { zh: '貓', count: 1 },
    dog: { zh: '狗', count: 5 },
    bird: { zh: '鳥', count: 3 },
    fish: { zh: '魚', count: 2 }
  };
  const weakWb = buildWeakWordbank(weakMap);
  assert.ok(weakWb);
  assert.equal(weakWb.id, WEAK_WB_ID);
  assert.equal(weakWb.words[0].en, 'dog');
  assert.equal(weakWb.words.length, 4);

  // loadState sanitizes soloRecord and retains WEAK_WB_ID when weakWords >= 4
  withMockStorage({
    [STORAGE_KEY]: JSON.stringify({
      rosterVersion: 5,
      defaultTimeVersion: 1,
      selectedWbIds: [WEAK_WB_ID],
      weakWords: weakMap,
      soloRecord: { clears: 2, bestStage: 9, wordsReviewed: 64 },
      policy: { playMode: 'solo', soloTimeLimit: 0 }
    })
  }, () => {
    const st = loadState();
    assert.deepEqual(st.selectedWbIds, [WEAK_WB_ID]);
    assert.deepEqual(st.soloRecord, { clears: 2, bestStage: 3, wordsReviewed: 64 });
    assert.equal(st.policy.playMode, 'solo');
  });

  // getSelectedWb resolves WEAK_WB_ID dynamically from ctx.state.weakWords
  const prevWeak = ctx.state.weakWords;
  ctx.state.weakWords = weakMap;
  try {
    const sel = getSelectedWb([WEAK_WB_ID]);
    assert.equal(sel.count, 1);
    assert.equal(sel.words.length, 4);
  } finally {
    ctx.state.weakWords = prevWeak;
  }
});

test('getSelectedWb: zhuyin, split math & mixed dynamic bank flags (hasMath/hasZhuyin/isZhuyinOnly)', () => {
  const zOnly = getSelectedWb(['wb-zhuyin-k']);
  assert.equal(zOnly.isZhuyinOnly, true);
  assert.equal(zOnly.hasZhuyin, true);
  assert.equal(zOnly.hasMath, false);
  assert.equal(zOnly.isDynamicOnly, true);
  assert.deepEqual(zOnly.mathModes, ['zhuyin']);

  const sub10Only = getSelectedWb(['wb-math-k']);
  assert.equal(sub10Only.isZhuyinOnly, false);
  assert.equal(sub10Only.hasZhuyin, false);
  assert.equal(sub10Only.hasMath, true);
  assert.equal(sub10Only.isMathOnly, true);
  assert.deepEqual(sub10Only.mathModes, ['sub10']);

  const mixedMathZhuyin = getSelectedWb(['wb-zhuyin-k', 'wb-math-sub20']);
  assert.equal(mixedMathZhuyin.isZhuyinOnly, false);
  assert.equal(mixedMathZhuyin.hasZhuyin, true);
  assert.equal(mixedMathZhuyin.hasMath, true);
  assert.equal(mixedMathZhuyin.isDynamicOnly, true);
  assert.deepEqual(mixedMathZhuyin.mathModes, ['zhuyin', 'sub20']);

  const mixedZhuyinClock = getSelectedWb(['wb-zhuyin-k', 'wb-clock-k']);
  assert.equal(mixedZhuyinClock.isZhuyinOnly, false);
  assert.equal(mixedZhuyinClock.hasZhuyin, true);
  assert.equal(mixedZhuyinClock.hasMath, false);
  assert.equal(mixedZhuyinClock.isDynamicOnly, true);
  assert.deepEqual(mixedZhuyinClock.clockModes, ['k30']);

  const clock5mOnly = getSelectedWb(['wb-clock-5m']);
  assert.equal(clock5mOnly.isClockOnly, true);
  assert.equal(clock5mOnly.isDynamicOnly, true);
  assert.deepEqual(clock5mOnly.clockModes, ['k5']);

  // Fallback mathMode when a custom math bank omits mathMode
  const prevWbs = ctx.state.wordbanks;
  ctx.state.wordbanks = [...prevWbs, { id: 'wb-math-legacy-no-mode', name: 'Legacy', kind: 'math', words: [] }];
  try {
    const legacy = getSelectedWb(['wb-math-legacy-no-mode']);
    assert.deepEqual(legacy.mathModes, ['sub10']);
    assert.equal(legacy.hasMath, true);
    assert.equal(legacy.hasZhuyin, false);
  } finally {
    ctx.state.wordbanks = prevWbs;
  }
});

test('isAudioQuestion: zhuyin questions always count as audio questions regardless of qType', () => {
  assert.equal(isAudioQuestion({ isZhuyin: true, isMath: true }, 'en2zh'), true);
  assert.equal(isAudioQuestion({ isZhuyin: true, isMath: true }, 'zh2en'), true);
  assert.equal(isAudioQuestion({ isMath: true, speechZh: '3 加 4 等於多少？' }, 'en2zh'), false);
  assert.equal(isAudioQuestion({ isMath: true, speechZh: '3 加 4 等於多少？' }, 'listen'), true);
});

test('sanitizePolicy & sanitizeEndlessStartFloor: validates jump-start floor presets', () => {
  assert.deepEqual([...ENDLESS_START_FLOORS], [1, 6, 11, 16, 21]);
  assert.equal(DEFAULT_POLICY.endlessStartFloor, 1);
  for (const f of ENDLESS_START_FLOORS) {
    assert.equal(sanitizeEndlessStartFloor(f), f);
    assert.equal(sanitizePolicy({ endlessStartFloor: f }).endlessStartFloor, f);
  }
  assert.equal(sanitizeEndlessStartFloor(7), 1);
  assert.equal(sanitizeEndlessStartFloor(99), 1);
  assert.equal(sanitizeEndlessStartFloor('bad'), 1);
  assert.equal(sanitizePolicy({ endlessStartFloor: 13 }).endlessStartFloor, 1);
  assert.equal(sanitizePolicy({}).endlessStartFloor, 1);
});

test('computeEndlessRunTally: jump-start runs never inflate runClearedCount with skipped floors', () => {
  // Lost on starting floor F16 without clearing any floor
  assert.deepEqual(
    computeEndlessRunTally({ startFloor: 16, floor: 16, clearedFloors: 0, runClearedCount: 0 }),
    { startFloor: 16, clearedFloors: 0, runClearedCount: 0 }
  );
  // Started at F16, beat F16 & F17, stopped at F18
  assert.deepEqual(
    computeEndlessRunTally({ startFloor: 16, floor: 18, clearedFloors: 17, runClearedCount: 2 }),
    { startFloor: 16, clearedFloors: 17, runClearedCount: 2 }
  );
  // Legacy fallback without explicit runClearedCount
  assert.deepEqual(
    computeEndlessRunTally({ startFloor: 11, floor: 13, clearedFloors: 12 }),
    { startFloor: 11, clearedFloors: 12, runClearedCount: 2 }
  );
  // Standard F1 start
  assert.deepEqual(
    computeEndlessRunTally({ startFloor: 1, floor: 6, clearedFloors: 5, runClearedCount: 5 }),
    { startFloor: 1, clearedFloors: 5, runClearedCount: 5 }
  );
});

test('Endless ATB helpers: interval scaling, boss speed bonus, step trigger, and pushback', () => {
  assert.equal(calcEndlessAtbIntervalMs(1, false), 6800);
  assert.ok(calcEndlessAtbIntervalMs(10, true) < calcEndlessAtbIntervalMs(10, false), 'Boss ATB must charge faster');
  assert.equal(calcEndlessAtbIntervalMs(30, true), 3500, 'ATB interval must clamp at 3500ms floor');

  assert.equal(calcEndlessAtbDamage({ counterDmg: 200 }, false), 150);
  assert.equal(calcEndlessAtbDamage({ counterDmg: 200 }, true), 203);

  const atb = initEndlessAtbState({ floor: 1, boss: false });
  assert.equal(atb.enabled, true);
  assert.equal(atb.progress, 0);
  assert.equal(atb.intervalMs, 6800);

  const s1 = stepEndlessAtb(atb, 3.4);
  assert.equal(s1.triggered, false);
  assert.ok(Math.abs(atb.progress - 0.5) < 1e-4);

  const pbNorm = applyEndlessAtbPushback(atb, 'normal');
  assert.equal(pbNorm.suppressed, false);
  assert.ok(Math.abs(atb.progress - 0.15) < 1e-4);

  atb.progress = 0.80;
  const pbFast = applyEndlessAtbPushback(atb, 'fast');
  assert.equal(pbFast.suppressed, true, 'Fast pushback from >=0.70 must flag suppressed');
  assert.ok(Math.abs(atb.progress - 0.15) < 1e-4);

  applyEndlessAtbPushback(atb, 'super');
  assert.equal(atb.progress, 0);

  atb.progress = 0.90;
  const s2 = stepEndlessAtb(atb, 1.0);
  assert.equal(s2.triggered, true);
  assert.equal(atb.progress, 0);
  assert.equal(atb.strikes, 1);
});

test('loadState initializes and sanitizes endlessHall and endlessCheckpoints safely', () => {
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  try {
    store.set(STORAGE_KEY, JSON.stringify({
      endlessHall: {
        topFloors: [
          { name: '  小明  ', heroId: 'invalid_hero', reachedFloor: 9, runClearedCount: 9, score: 9500, level: 99 },
          { name: '', reachedFloor: 20 }
        ],
        recentNames: ['小明', 'zakk', '小明', '小美']
      },
      endlessCheckpoints: {
        '小明': { nextFloor: 6, runClearedCount: 5, hp: 1400, maxHp: 2000, ts: Date.now() },
        'bad': { nextFloor: 1, runClearedCount: 0, hp: 0 }
      }
    }));
    const loaded = loadState();
    assert.equal(loaded.endlessHall.topFloors.length, 1);
    assert.equal(loaded.endlessHall.topFloors[0].name, '小明');
    assert.equal(loaded.endlessHall.topFloors[0].heroId, 'blaze');
    assert.equal(loaded.endlessHall.topFloors[0].level, 30);
    assert.deepEqual(loaded.endlessHall.recentNames, ['小明', '小美']);
    assert.equal(loaded.endlessCheckpoints['小明']?.nextFloor, 6);
    assert.equal(loaded.endlessCheckpoints['bad'], undefined);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});


