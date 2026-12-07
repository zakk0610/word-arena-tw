/* ================= SMART DISTRACTOR ENGINE (ZERO-DEPENDENCY PURE MODULE) ================= */

const EMPTY_U16 = new Uint16Array(0);

// 47 homophone groups (22 built-in + 25 common custom-wordbank), keys normalized without dots
const HOMOPHONE_MAP = new Map();
[
  'be bee', 'buy by bye', 'eye i', 'for four', 'hear here', 'hi high', 'know no', 'meat meet',
  'pair pear', 'right write', 'sail sale', 'sea see', 'son sun', 'to too two', 'weak week',
  'wear where', 'weather whether', 'ant aunt', 'close clothes', 'miss ms', 'poor pour', 'read red',
  'ate eight', 'bare bear', 'blew blue', 'brake break', 'cent scent sent', 'dear deer', 'die dye',
  'fair fare', 'flour flower', 'hair hare', 'hole whole', 'hour our', 'knew new', 'knight night',
  'mail male', 'one won', 'peace piece', 'plain plane', 'road rode', 'tail tale',
  "their there they're", 'threw through', 'wait weight', 'way weigh', 'wood would'
].forEach((grp, idx) => { for (const w of grp.split(' ')) HOMOPHONE_MAP.set(w, idx + 1); });

// 8 legitimate distinct-meaning pairs allowed past Red Line 3 (article / plural surface variants)
const WHITELIST_ARTICLE_PAIRS = new Set(['a cold|cold', 'a few|few', 'a little|little']);
const WHITELIST_CORE_PAIRS = new Set(['glass|glasses', 'new|news', 'short|shorts', 'time|times', 'work|works']);
const SUFFIXES = 'tion sion ment ness able ful ous ing ive est er or ly ed al ic es s y'.split(' ');
const PHON_CONS_MAP = {
  igh: 'i', ough: 'o', ph: 'f', ck: 'k', qu: 'kw',
  tch: 'X', sh: 'X', ch: 'X', th: 'T', dg: 'j', x: 'ks', c: 'k', ng: 'N'
};
const PHON_VOW_MAP = { oo: 'u', ou: 'u', ow: 'u', ai: 'a', ay: 'a', oa: 'o' };
const DIR_CODE = { en2zh: 0, listen: 1, zh2en: 2, listen2en: 3 };

const PURE_LOWER_RE = /^[a-z]+$/;
const LEADING_EMOJI_RE = /^(?:(?:[0-9#*]\uFE0F?\u20E3|[\p{Extended_Pictographic}\u2600-\u27BF])[\uFE0F\u200D\u20E3]*\s*)+/u;
const ZH_SPECIAL_RE = /[（(；;／/、….]|\.\.\./;
const PAREN_RE = /（[^）]*）|\([^)]*\)/g;
const ELLIPSIS_RE = /…|\.\.\./g;
const ZH_BUCKETS = [
  ['weekday', /^(?:星期|週|禮拜)[一二三四五六日天]/, 0],
  ['month', /(?:^|[；;／/])(?:十[一二]|[一二三四五六七八九十])月(?:$|[；;／/])/, 0],
  ['number', /^(?:數字)?[零〇一二兩三四五六七八九十百千萬億]+$|(?:^|[；;／/])第[一二三四五六七八九十百千]+(?:$|[；;／/])/, 0],
  ['prep', /^在/, 0], ['quant', /^一[袋盒片碗盤杯瓶雙對套堆打個些]/, 0], ['ache', /痛$/, 0],
  ['plural', /（複數）|\(複數\)/, 1], ['past', /（過去式）|\(過去式\)|(?<![除為])了(?!解)/, 1],
  ['adj', /的(?:$|[；;／/])|（的）|\(的\)/, 1]
];

const normEn = en => String(en || '').trim().toLowerCase();
const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const buildConsKey = pk => (pk ? (pk[0] + pk.slice(1).replace(/[aiou]/g, '')).replace(/(.)\1+/g, '$1') : '');
const detectSuffix = s => (s.length < 4 ? '' : (SUFFIXES.find(suf => s.length >= suf.length + 2 && s.endsWith(suf)) || ''));

function buildBigrams(str) {
  const n = str.length - 1;
  if (n <= 0) return EMPTY_U16;
  const arr = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const v = (str.charCodeAt(i) << 7) | str.charCodeAt(i + 1);
    let j = i;
    while (j > 0 && arr[j - 1] > v) { arr[j] = arr[j - 1]; j--; }
    arr[j] = v;
  }
  let uniq = 1;
  for (let i = 1; i < n; i++) if (arr[i] !== arr[uniq - 1]) arr[uniq++] = arr[i];
  return uniq === n ? arr : arr.subarray(0, uniq);
}

function bigramDice(a, b) {
  const la = a.length, lb = b.length;
  if (la === 0 || lb === 0) return 0;
  let i = 0, j = 0, inter = 0;
  while (i < la && j < lb) {
    const va = a[i], vb = b[j];
    if (va === vb) { inter++; i++; j++; } else if (va < vb) i++; else j++;
  }
  return (2 * inter) / (la + lb);
}

// Lightweight phonetic skeleton (dg -> j runs before g(?=[eiy]) -> j)
function buildPhoneticKey(enAlpha) {
  if (!enAlpha) return '';
  let s = enAlpha
    .replace(/^(kn|wr|wh|ps|gh)/, m => (m[1] === 'h' ? m[0] : m[1]))
    .replace(/igh|ough|ph|ck|qu|tch|sh|ch|th|dg|x|(c)(?=[eiy])|c|(g)(?=[eiy])|ng(?![eiy])/g,
      (m, sc, sg) => (sc ? 's' : sg ? 'j' : PHON_CONS_MAP[m]));
  if (s.length > 3 && !s.endsWith('le')) s = s.replace(/e$/, '');
  return s.replace(/ee|ea|ie|ei|oo|ou|ow|ai|ay|oa|e/g, m => PHON_VOW_MAP[m] || 'i').replace(/(.)\1+/g, '$1');
}

const phonSim = (a, b) => (a.phonKey && a.phonKey === b.phonKey)
  ? 1
  : 0.6 * bigramDice(a.phonBigrams, b.phonBigrams) + (a.consKey && a.consKey === b.consKey ? 0.4 : 0);

function splitSenses(str) {
  if (!str || !/[；;／/、]/.test(str)) return str ? [str] : [];
  const out = [];
  for (let i = 0, depth = 0, start = 0; i <= str.length; i++) {
    const ch = str[i];
    if (ch === '（' || ch === '(') depth++;
    else if (ch === '）' || ch === ')') depth = Math.max(0, depth - 1);
    else if (i === str.length || (depth === 0 && '；;／/、'.includes(ch))) {
      const part = str.slice(start, i).trim();
      if (part && !out.includes(part)) out.push(part);
      start = i + 1;
    }
  }
  return out;
}

function classifyZhBucket(zhClean, zhBare) {
  if (!zhBare && !zhClean) return 'other';
  for (let i = 0; i < ZH_BUCKETS.length; i++) {
    if (ZH_BUCKETS[i][1].test(ZH_BUCKETS[i][2] ? zhClean : zhBare)) return ZH_BUCKETS[i][0];
  }
  return 'other';
}

function isAlphaSortedWords(words) {
  if (!Array.isArray(words) || words.length < 12) return false;
  let pairs = 0, ordered = 0, prev = null;
  for (const w of words) {
    const cur = normEn(w?.en);
    if (!cur) continue;
    if (prev !== null) { pairs++; if (prev <= cur) ordered++; }
    prev = cur;
  }
  return pairs > 0 && ordered / pairs >= 0.9;
}

function buildFeatures(word, eager) {
  const w = word && typeof word === 'object' ? word : {};
  const rawEn = String(w.en || '').trim();
  const pure = PURE_LOWER_RE.test(rawEn);
  const enNorm = pure ? rawEn : rawEn.toLowerCase();
  const enCompact = pure ? rawEn : enNorm.replace(/[\s-]+/g, '');
  const enCore = pure ? rawEn : enNorm.replace(/^(?:a|an|the)\s+/, '').replace(/[\s-]+/g, '');
  const enAlpha = pure ? rawEn : enNorm.replace(/[^a-z]/g, '');
  const wordCount = pure || !rawEn ? 1 : Math.min(3, rawEn.split(/\s+/).length);
  const caseType = pure ? 'lower' : (/[A-Z]/.test(rawEn) && !/[a-z]/.test(rawEn) ? 'upper' : (/^[A-Z]/.test(rawEn) ? 'cap' : 'lower'));
  const phonKey = eager ? buildPhoneticKey(enAlpha) : '';
  const rawZh = String(w.zh || '').trim();
  const hasLeadingEmoji = rawZh.length > 0 && (rawZh.charCodeAt(0) < 0x4E00 || rawZh.charCodeAt(0) > 0x9FFF)
    && LEADING_EMOJI_RE.test(rawZh);
  const zhClean = hasLeadingEmoji ? rawZh.replace(LEADING_EMOJI_RE, '').trim() : rawZh;
  const hasSpecialZh = ZH_SPECIAL_RE.test(zhClean);
  const hasParen = hasSpecialZh && /[（(]/.test(zhClean);
  const hasEllipsis = hasSpecialZh && /…|\.\.\./.test(zhClean);
  const zhBare = (hasParen || hasEllipsis) ? zhClean.replace(PAREN_RE, '').replace(ELLIPSIS_RE, '').trim() : zhClean;
  const sensesRaw = hasSpecialZh ? splitSenses(zhClean) : (zhClean ? [zhClean] : []);
  return {
    word: w, enNorm, enCompact, enCore, enAlpha, enLen: rawEn.length, wordCount, caseType,
    hasSpecial: !pure && /[-./']/.test(rawEn),
    first1: enAlpha[0] || enNorm[0] || '', first2: enAlpha.slice(0, 2), suffix: detectSuffix(enAlpha),
    bigrams: eager ? buildBigrams(enAlpha) : EMPTY_U16, phonKey,
    phonBigrams: eager ? buildBigrams(phonKey) : EMPTY_U16, consKey: eager ? buildConsKey(phonKey) : '',
    phon0: phonKey[0] || '', homoGroup: HOMOPHONE_MAP.get(pure ? rawEn : enNorm.replace(/\./g, '')) || 0,
    isPic: !!w.icon, hasLeadingEmoji, zhLen: zhBare.length, hasParen,
    hasSemi: hasSpecialZh && /[；;]/.test(zhClean), hasEllipsis,
    sensesRaw, sensesBare: (hasParen || hasEllipsis) ? splitSenses(zhBare) : sensesRaw,
    zhBucket: classifyZhBucket(zhClean, zhBare), star: !!w.star,
    _wbId: typeof w._wbId === 'string' ? w._wbId : '', _wbKind: typeof w._wbKind === 'string' ? w._wbKind : '',
    _wbIdx: Number.isInteger(w._wbIdx) ? w._wbIdx : -1, _wbAlpha: !!w._wbAlpha, _noProx: !!w._noProx, _idx: -1
  };
}

export function extractWordFeatures(word) { return buildFeatures(word, true); }

function ensureDerived(index, needBg, needPhon) {
  if (needBg && !index.hasBg) { for (const f of index.feats) f.bigrams = buildBigrams(f.enAlpha); index.hasBg = true; }
  if (needPhon && !index.hasPhon) {
    for (const f of index.feats) {
      const pk = buildPhoneticKey(f.enAlpha);
      f.phonKey = pk; f.phon0 = pk[0] || ''; f.phonBigrams = buildBigrams(pk); f.consKey = buildConsKey(pk);
    }
    index.hasPhon = true;
  }
}

export function getDistractorIndex(wb) {
  const words = Array.isArray(wb?.words) ? wb.words : [];
  if (wb?._distIndex && wb._distIndex.len === words.length && wb._distIndex.wordsRef === words) return wb._distIndex;
  const n = words.length, feats = new Array(n), byEn = new Map(), iconIndices = [];
  const wbIdFb = typeof wb?.id === 'string' ? wb.id : '', wbKindFb = typeof wb?.kind === 'string' ? wb.kind : '';
  const noProxFb = !!wb?.isWeakVirtual;
  const alphaFb = words.some(w => w?._wbAlpha !== undefined) ? false : isAlphaSortedWords(words);
  for (let i = 0; i < n; i++) {
    const w = words[i], f = buildFeatures(w, false);
    f._wbId ||= wbIdFb; f._wbKind ||= wbKindFb;
    if (f._wbIdx < 0) f._wbIdx = i;
    if (w?._wbAlpha === undefined) f._wbAlpha = alphaFb;
    if (w?._noProx === undefined) f._noProx = noProxFb;
    f._idx = i; feats[i] = f;
    if (f.enNorm && !byEn.has(f.enNorm)) byEn.set(f.enNorm, f);
    if (f.isPic) iconIndices.push(i);
  }
  const idx = {
    wordsRef: words, len: n, feats, byEn, iconIndices, allPic: n > 0 && iconIndices.length === n,
    hasBg: false, hasPhon: false, bCnt: new Int32Array(101), bOff: new Int32Array(101),
    scores: new Uint8Array(n), sorted: new Int32Array(n)
  };
  if (wb && typeof wb === 'object' && Object.isExtensible(wb)) {
    try { wb._distIndex = idx; } catch (e) { /* ignore non-writable */ }
  }
  return idx;
}

// Red Lines 1–3 conflict predicates (deferred to Top-K selection)
const sharesAny = (a, b) => { for (let i = 0; i < a.length; i++) if (b.includes(a[i])) return true; return false; };
const hasSenseConflict = (a, b) => sharesAny(a.sensesRaw, b.sensesRaw)
  || (!(a.hasParen && b.hasParen) && sharesAny(a.sensesBare, b.sensesBare));
const isWhitelistedPair = (a, b) => a.enCore === b.enCore
  ? (a.enCompact !== b.enCompact && WHITELIST_ARTICLE_PAIRS.has(pairKey(a.enNorm, b.enNorm)))
  : WHITELIST_CORE_PAIRS.has(pairKey(a.enCore, b.enCore));
const isListenHomophoneConflict = (a, b) => (a.homoGroup > 0 && a.homoGroup === b.homoGroup)
  || (a.enCompact.length > 0 && a.enCompact === b.enCompact);
function isPluralVariant(ca, cb) {
  const [sh, lo] = ca.length <= cb.length ? [ca, cb] : [cb, ca];
  if (sh.length < 3) return false;
  const diff = lo.length - sh.length;
  return diff === 1 ? lo === `${sh}s` : diff === 2 && (lo === `${sh}es` || (sh.endsWith('y') && lo === `${sh.slice(0, -1)}ies`));
}
const hasEnSurfaceConflict = (a, b) => a.enNorm === b.enNorm || (!isWhitelistedPair(a, b)
  && ((!!a.enCore && a.enCore === b.enCore) || (!(a.hasParen && b.hasParen) && isPluralVariant(a.enCore, b.enCore))));
const hasPairConflict = (a, b, isListen) => a.enNorm === b.enNorm
  || (isListen && isListenHomophoneConflict(a, b)) || hasSenseConflict(a, b) || hasEnSurfaceConflict(a, b);

function scoreCandidate(t, c, dirCode, isPicLowAge) {
  const sameWb = !!(t._wbId && c._wbId === t._wbId);
  const d = sameWb && !t._noProx && !c._noProx && !t._wbAlpha && !c._wbAlpha && t._wbIdx >= 0 && c._wbIdx >= 0
    ? Math.abs(t._wbIdx - c._wbIdx) : 99;
  const prox = d <= 5 ? 1 : d <= 10 ? 0.55 : d <= 18 ? 0.2 : 0;
  let s = 0;
  if (dirCode < 2) {
    if (isPicLowAge) return Math.round(prox * 20);
    const z = dirCode === 0;
    if (t.zhBucket !== 'other' && c.zhBucket === t.zhBucket) s += z ? 32 : 26;
    if (sameWb) s += (z ? 12 : 10) + Math.round(prox * (z ? 22 : 18));
    if (c.hasParen === t.hasParen) s += z ? 8 : 6;
    if (c.hasSemi === t.hasSemi) s += z ? 6 : 4;
    if (c.hasEllipsis === t.hasEllipsis) s += z ? 5 : 4;
    s += Math.max(0, (z ? 12 : 10) - Math.abs(t.zhLen - c.zhLen) * 4);
    s += z ? ((c.star === t.star ? 3 : 0) + (c.wordCount === t.wordCount ? 6 : 0))
      : (Math.round(phonSim(t, c) * 18) + (t.first1 && c.first1 === t.first1 ? 4 : 0));
    return s > 100 ? 100 : s;
  }
  const e = dirCode === 2, sc = isPicLowAge ? 0.25 : 1;
  if (c.wordCount === t.wordCount) s += e ? 26 : 20;
  s += Math.round(bigramDice(t.bigrams, c.bigrams) * (e ? 26 : 20) * sc);
  s += Math.max(0, (e ? 14 : 10) - Math.abs(t.enLen - c.enLen) * 2);
  if (c.caseType === t.caseType) s += e ? 12 : 6;
  if (c.hasSpecial === t.hasSpecial) s += e ? 6 : 4;
  if (sameWb) s += e ? 8 + Math.round(prox * 8) : 6;
  if (t.suffix && c.suffix === t.suffix) s += Math.round((e ? 7 : 6) * sc);
  if (e) {
    if (t.zhBucket !== 'other' && c.zhBucket === t.zhBucket) s += 6;
    if (t.first2 && c.first2 === t.first2) s += Math.round(8 * sc);
    else if (t.first1 && c.first1 === t.first1) s += Math.round(5 * sc);
  } else {
    s += Math.round(phonSim(t, c) * 32 * sc) + (t.phon0 && c.phon0 === t.phon0 ? Math.round(8 * sc) : 0);
  }
  return s > 100 ? 100 : s;
}

function shuffleRange(arr, start = 0, end = arr.length, count = end - start) {
  for (let i = start, limit = Math.min(end - 1, start + count); i < limit; i++) {
    const j = i + Math.floor(Math.random() * (end - i));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

function resolveTargetFeatures(index, word) {
  const enNorm = normEn(word?.en), indexed = enNorm ? index.byEn.get(enNorm) : undefined;
  if (indexed && String(indexed.word.zh || '').trim() === String(word?.zh || '').trim() && indexed.isPic === !!word?.icon) return indexed;
  const f = buildFeatures(word, true);
  if (indexed) {
    f._idx = indexed._idx; f._wbId ||= indexed._wbId; f._wbKind ||= indexed._wbKind;
    if (f._wbIdx < 0) f._wbIdx = indexed._wbIdx;
    if (word?._wbAlpha === undefined) f._wbAlpha = indexed._wbAlpha;
    if (word?._noProx === undefined) f._noProx = indexed._noProx;
  }
  return f;
}

// Exact competing-exponentials weighted pick (samples 32 when span > 64, scans on rare miss)
function pickWeightedInSlice(index, start, end, canPick, mode, damp) {
  const span = end - start;
  if (span <= 0) return -1;
  const { sorted, scores } = index;
  const sampled = span > 64, n = sampled ? 32 : span;
  let bestIdx = -1, bestKey = Infinity;
  for (let k = 0; k < n; k++) {
    const idx = sorted[start + (sampled ? Math.floor(Math.random() * span) : k)];
    if (!canPick(idx)) continue;
    const sc = scores[idx];
    const w = mode === 2 ? (sc + 5) ** 1.4 : mode === 3 ? (sc + 8) ** 1.1 : mode === 1 ? sc + 5 : 1 + damp * (sc / 15);
    const key = -Math.log(Math.random() || 1e-12) / w;
    if (key < bestKey) { bestKey = key; bestIdx = idx; }
  }
  if (bestIdx !== -1 || !sampled) return bestIdx;
  const off = Math.floor(Math.random() * span);
  for (let k = 0; k < span; k++) { const idx = sorted[start + ((off + k) % span)]; if (canPick(idx)) return idx; }
  return -1;
}

function fillFallback(feats, pickedIdx, picked, wantPicPool, targetOk, pairOk, commitPick) {
  const pri = [], rest = [];
  for (let i = 0; i < feats.length; i++) {
    if (!pickedIdx.includes(i) && targetOk(feats[i])) (wantPicPool && feats[i].isPic ? pri : rest).push(i);
  }
  for (const group of (wantPicPool ? [pri, rest] : [rest])) {
    shuffleRange(group);
    for (let k = 0; k < group.length && picked.length < 3; k++) {
      if (!pairOk || picked.every(p => pairOk(p, feats[group[k]]))) commitPick(group[k]);
    }
  }
}

export function pickSmartDistractors(wb, word, dir, opts = {}) {
  const index = getDistractorIndex(wb);
  const { feats, len, iconIndices, bCnt, bOff, scores, sorted } = index;
  const target = resolveTargetFeatures(index, word);
  const dirCode = DIR_CODE[dir] ?? 3;
  const isListen = dirCode === 1 || dirCode === 3, isPicModeDir = dirCode < 2;
  const isPicLowAge = target._wbKind === 'picture' || index.allPic;
  const isGentle = !!(opts.gentle || opts.isReview || opts.isDrill || target._wbId === 'wb-star-3' || isPicLowAge);
  const maxSameFirst1 = (isPicLowAge && !isPicModeDir) ? 1 : 3;

  // Red Line 4: lock to icon pool when >= 3 valid icon distractors exist
  const wantPicPool = target.isPic && isPicModeDir && iconIndices.length >= 3 && iconIndices.filter(idx =>
    feats[idx].enNorm !== target.enNorm && !(isListen && isListenHomophoneConflict(target, feats[idx]))).length >= 3;
  const excludeLeadingEmoji = !wantPicPool && !target.isPic && !target.hasLeadingEmoji;
  ensureDerived(index, dirCode >= 2, isListen);

  bCnt.fill(0);
  let totalM = 0;
  const tIdx = target._idx, tHomo = isListen ? target.homoGroup : 0;
  const pool = wantPicPool ? iconIndices : null, poolLen = pool ? pool.length : len;
  for (let k = 0; k < poolLen; k++) {
    const i = pool ? pool[k] : k, c = feats[i];
    if (i === tIdx || (tHomo > 0 && c.homoGroup === tHomo) || (excludeLeadingEmoji && c.hasLeadingEmoji)) {
      scores[i] = 255; continue;
    }
    const sc = scoreCandidate(target, c, dirCode, isPicLowAge);
    scores[i] = sc; bCnt[sc]++; totalM++;
  }
  for (let s = 100, pos = 0; s >= 0; s--) { bOff[s] = pos; pos += bCnt[s]; }
  for (let k = 0; k < poolLen; k++) { const i = pool ? pool[k] : k; if (scores[i] !== 255) sorted[bOff[scores[i]]++] = i; }

  const pickedIdx = [], picked = [];
  let sameFirst1 = 0;
  const commitPick = idx => {
    pickedIdx.push(idx); picked.push(feats[idx]);
    if (feats[idx].first1 && feats[idx].first1 === target.first1) sameFirst1++;
  };
  const canPickTier1 = idx => !pickedIdx.includes(idx)
    && !(sameFirst1 >= maxSameFirst1 && feats[idx].first1 && feats[idx].first1 === target.first1)
    && !hasPairConflict(target, feats[idx], isListen) && picked.every(p => !hasPairConflict(p, feats[idx], isListen));

  if (totalM >= 15) {
    const K1 = Math.min(totalM, Math.max(isPicLowAge ? 10 : 5, Math.min(14, Math.ceil(totalM * 0.12))));
    const K2 = Math.min(totalM, Math.max(K1, Math.max(isPicLowAge ? 20 : 10, Math.min(40, Math.ceil(totalM * 0.35)))));
    for (let s = 100, bStart = 0; s >= 0 && bStart < K2; s--) {
      const cnt = bCnt[s];
      if (cnt > 1 && ((bStart < K1 && bStart + cnt > K1) || (bStart < K2 && bStart + cnt > K2))) {
        shuffleRange(sorted, bStart, bStart + cnt, Math.min(cnt, Math.max(K2 - bStart, K1 - bStart + 8)));
      }
      bStart += cnt;
    }
    const modeA = isPicLowAge ? 3 : 2;
    const slices = isGentle ? [[0, K1, modeA], [K1, K2, 1], [K2, totalM, 1]] : [[0, K1, modeA], [0, K1, modeA], [K1, K2, 1]];
    for (const [s0, e0, mode] of slices) {
      let chosen = pickWeightedInSlice(index, s0, e0, canPickTier1, mode, 1);
      if (chosen === -1 && (s0 > 0 || e0 < K2)) chosen = pickWeightedInSlice(index, 0, K2, canPickTier1, 1, 1);
      if (chosen === -1) chosen = pickWeightedInSlice(index, 0, totalM, canPickTier1, 1, 1);
      if (chosen !== -1) commitPick(chosen);
    }
  } else if (totalM > 0) {
    const damp = Math.max(0, Math.min(1, (totalM - 4) / 10));
    for (let k = 0; k < 3 && picked.length < 3; k++) {
      const chosen = pickWeightedInSlice(index, 0, totalM, canPickTier1, 0, damp);
      if (chosen === -1) break;
      commitPick(chosen);
    }
  }

  // Tier 2 & 3 ordered fallback: relax emoji/surface first, then synonym/homophone, then any distinct entry
  const fallback = (targetOk, pairOk, usePic = wantPicPool) => {
    if (picked.length < 3) fillFallback(feats, pickedIdx, picked, usePic, targetOk, pairOk, commitPick);
  };
  const t2Ok = (a, b) => a.enNorm !== b.enNorm && !hasSenseConflict(a, b) && !(isListen && isListenHomophoneConflict(a, b));
  const diffEn = (a, b) => a.enNorm !== b.enNorm;
  fallback(c => t2Ok(target, c), t2Ok);
  fallback(c => diffEn(target, c), diffEn);
  fallback(c => c._idx !== tIdx && c.word !== word, null, false);

  const choices = shuffleRange([word, ...picked.map(f => f.word)]);
  const idx = choices.findIndex(c => normEn(c.en) === target.enNorm);
  const correctIdx = idx === -1 ? choices.indexOf(word) : idx;
  return { choices, correctIdx, isPicture: !!word?.icon && choices.every(c => !!c?.icon) };
}
