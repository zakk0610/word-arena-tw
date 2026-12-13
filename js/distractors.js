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
const LETTER_PHON = {
  A: 'A', B: 'bE', C: 'sE', D: 'dE', E: 'E', F: 'ef', G: 'jE', H: 'AX',
  I: 'I', J: 'jA', K: 'kA', L: 'el', M: 'em', N: 'en', O: 'Q', P: 'pE',
  Q: 'kyU', R: 'ar', S: 'es', T: 'tE', U: 'yU', V: 'vE', W: 'dublyU',
  X: 'eks', Y: 'wI', Z: 'zE'
};
const PHON_STOP = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on', 'at', 'for']);
const PHON_CONS_MAP = {
  ph: 'f', ck: 'k', qu: 'kw', tch: 'X', sh: 'X', ch: 'X', th: 'T', dg: 'j', x: 'ks', c: 'k', ng: 'N', nk: 'Nk'
};
const LONG_VOW_MAP = { a: 'A', e: 'E', i: 'I', o: 'Q', u: 'U' };
const IRREG_PHON = {
  of: 'uv', the: 'Tu', a: 'u', an: 'an', to: 'tU', do: 'dU', who: 'hU', two: 'tU',
  shoe: 'XU', shoes: 'XUs', canoe: 'kunU', key: 'kE', keys: 'kEs',
  one: 'wun', once: 'wuns', some: 'sum', come: 'kum', done: 'dun', none: 'nun',
  love: 'luv', lovely: 'luvlE', glove: 'gluv', gloves: 'gluvs', above: 'ubuv',
  move: 'mUv', movie: 'mUvE', movies: 'mUvEs', prove: 'prUv', lose: 'lUs',
  have: 'hav', give: 'giv', live: 'liv',
  are: 'ar', were: 'wR', where: 'wer', there: 'Ter', their: 'Ter',
  eye: 'I', eyes: 'Is', buy: 'bI', guy: 'gI', bye: 'bI', july: 'julI',
  height: 'hIt', heights: 'hIts', great: 'grAt', break: 'brAk', steak: 'stAk',
  bread: 'bred', head: 'hed', dead: 'ded', ready: 'redE', already: 'olredE',
  heavy: 'hevE', weather: 'weTR', sweater: 'swetR', breakfast: 'brekfust',
  healthy: 'helTE', instead: 'insted', feather: 'feTR', leather: 'leTR',
  bear: 'ber', pear: 'per', wear: 'wer',
  water: 'wotR', watch: 'woX', wash: 'woX', want: 'wont', what: 'wot',
  said: 'sed', says: 'sez', friend: 'frend', friends: 'frends',
  busy: 'bizE', build: 'bild', built: 'bilt', fruit: 'frUt', juice: 'jUs', suit: 'sUt',
  science: 'sIuns', quiet: 'kwIut', diet: 'dIut', giant: 'jIunt', lion: 'lIun'
};

// Acoustic phoneme classes (1..8 consonants by manner/place, 9 front vowels, 10 back/central/rhotic vowels)
const PHON_CLASS = new Uint8Array(128);
for (const [chars, cls] of [
  ['pb', 1], ['td', 2], ['kg', 3], ['fv', 4], ['szXTj', 5],
  ['lr', 6], ['mnN', 7], ['why', 8], ['iEeaAI', 9], ['oQuUWROY', 10]
]) {
  for (let i = 0; i < chars.length; i++) PHON_CLASS[chars.charCodeAt(i)] = cls;
}
const EDIT_ROW = new Uint16Array(64);
const isPhonVowelCode = code => code < 128 && PHON_CLASS[code] >= 9;

function hashStr(str) {
  if (!str) return 0;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) || 1;
}

function buildCoarseSig(str) {
  if (!str) return 0;
  let sig = 1;
  for (let i = 0, lim = Math.min(5, str.length); i < lim; i++) {
    const code = str.charCodeAt(i);
    sig = sig * 12 + (code < 128 ? PHON_CLASS[code] : 11);
  }
  return sig;
}

const DIR_CODE = { en2zh: 0, listen: 1, zh2en: 2, listen2en: 3 };

const PURE_LOWER_RE = /^[a-z]+$/;
const ALPHA_TOK_RE = /[A-Za-z]+/g;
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
const CLOSED_ZH_BUCKETS = new Set(['weekday', 'month', 'number']);

const normEn = en => String(en || '').trim().toLowerCase();
const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const buildConsKey = pk => (pk ? (pk[0] + pk.slice(1).replace(/[iEeaAIoQuUWROY]/g, '')).replace(/(.)\1+/g, '$1') : '');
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

// Grapheme-to-phoneme token skeleton (dg -> j runs in single pass with gu/g so bridge/fridge -> brij/frij)
function buildTokenPhoneticKey(rawTok) {
  if (!rawTok) return '';
  if (rawTok === 'T' || (rawTok.length >= 2 && rawTok.length <= 5 && rawTok === rawTok.toUpperCase())) {
    let acr = '';
    for (let i = 0; i < rawTok.length; i++) acr += LETTER_PHON[rawTok[i]] || rawTok[i].toLowerCase();
    return acr.replace(/(.)\1+/g, '$1');
  }
  let s = rawTok.toLowerCase();
  if (IRREG_PHON[s]) return IRREG_PHON[s];

  s = s
    .replace(/^wh(?=o)/, 'h')
    .replace(/^(?:kn|gn)/, 'n')
    .replace(/^wr/, 'r')
    .replace(/^wh/, 'w')
    .replace(/^ps/, 's')
    .replace(/(?:tion|sion|cian)/g, 'Xn')
    .replace(/ture/g, 'Xr')
    .replace(/(?:ought|aught)/g, 'ot')
    .replace(/augh/g, 'af')
    .replace(/enough/g, 'enuf')
    .replace(/([tr])ough/g, '$1uf')
    .replace(/cough/g, 'of')
    .replace(/through/g, 'TrU')
    .replace(/ough/g, 'Q')
    .replace(/eigh/g, 'A')
    .replace(/igh/g, 'I')
    .replace(/ould/g, 'ud')
    .replace(/alk/g, 'ok')
    .replace(/alm/g, 'om')
    .replace(/imb(?=$|s$|ed$|ing$|er)/g, 'Im')
    .replace(/omb(?=$|s$|ed$|ing$|er)/g, 'Qm')
    .replace(/i(nd|ld)(?=$|s$)/g, 'I$1')
    .replace(/o(ld|st)(?=$|s$)/g, 'Q$1')
    .replace(/mb(?=$|s$|ed$|ing$|er)/g, 'm')
    .replace(/gn(?=$|s$|ed$)/g, 'n')
    .replace(/(gu)(?=[eiy])|ph|ck|qu|tch|sh|ch|th|dg|nk|ng|x|(c)(?=[eiy])|c|(g)(?=[eiy])/g,
      (m, hg, sc, sg) => (hg ? 'g' : sc ? 's' : sg ? 'j' : PHON_CONS_MAP[m]))
    .replace(/(?!^)gh/g, '');

  // Magic-e long vowel when preceded by a single vowel (skips vowel teams like sauce/house/juice/leave)
  s = s.replace(/(?<![aeiou])([aeiou])([^aeiouyRXTN])e(ly|s|d)?$/, (m, v, c, suf) => {
    if (c === 'r') return m;
    const lv = LONG_VOW_MAP[v] || v;
    if (suf === 'ly') return `${lv}${c}lE`;
    if (suf === 's') return `${lv}${c}${/[sxzXj]/.test(c) ? 'is' : 's'}`;
    if (suf === 'd') return `${lv}${c}${/[td]/.test(c) ? 'id' : /[pkfXsT]/.test(c) ? 't' : 'd'}`;
    return lv + c;
  });

  if (s.length > 5 && /[^aeiouy]ely$/.test(s)) s = `${s.slice(0, -3)}lE`;
  else if (s.length > 3 && /[^aeiouy]le$/.test(s)) s = `${s.slice(0, -2)}Rl`;
  else if (s.length > 4 && /[^aeiouy]es$/.test(s)) {
    s = /[sxzXj]es$/.test(s) ? `${s.slice(0, -2)}is` : `${s.slice(0, -2)}s`;
  } else if (s.length > 4 && /ed$/.test(s)) {
    s = /[td]ed$/.test(s) ? `${s.slice(0, -2)}id` : /[pkfXsT]ed$/.test(s) ? `${s.slice(0, -2)}t` : `${s.slice(0, -2)}d`;
  } else if (s.length >= 3 && /[^aeiouy]e$/.test(s)) {
    s = s.slice(0, -1);
  }

  return s
    .replace(/wor(?=[^aeiouy])/g, 'wR')
    .replace(/er|ir|ur/g, 'R')
    .replace(/^(.{3,})(?:or|ar)(s?)$/, '$1R$2')
    .replace(/or(?=[^aeiouy]|$)/g, 'O')
    .replace(/oi|oy/g, 'Y')
    .replace(/^(.{3,})ey(s?)$/, '$1E$2')
    .replace(/oo|ui|ue|ew/g, 'U')
    .replace(/ou|ow/g, 'W')
    .replace(/au|aw|al(?=[lktdmf])/g, 'o')
    .replace(/ee|ea|ie|ei/g, 'E')
    .replace(/ai|ay|ey/g, 'A')
    .replace(/oa/g, 'Q')
    .replace(/^([bcdfghjklmnprstvwzXT]{1,2})y(s?)$/, '$1I$2')
    .replace(/(?!^)y/g, 'E')
    .replace(/(.)\1+/g, '$1');
}

function packPhonStr(str) {
  const n = str.length;
  if (!n) return EMPTY_U16;
  const arr = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const code = str.charCodeAt(i);
    arr[i] = (code << 4) | (code < 128 ? PHON_CLASS[code] : 0);
  }
  return arr;
}

function populatePhonFeatures(f) {
  const raw = f.rawEn;
  let phonKey = '', headPhon = '', firstTok = '', lastTok = '';
  if (f.pure) {
    phonKey = buildTokenPhoneticKey(raw);
    headPhon = phonKey;
  } else if (raw) {
    const normDots = raw.replace(/\./g, '');
    const toks = normDots.match(ALPHA_TOK_RE);
    if (toks && toks.length === 1) {
      phonKey = buildTokenPhoneticKey(toks[0]);
      headPhon = phonKey;
    } else if (toks && toks.length > 1) {
      if (f.wordCount > 1) {
        firstTok = toks[0].toLowerCase();
        lastTok = toks[toks.length - 1].toLowerCase();
      }
      let full = '', bestHead = '', bestScore = -1;
      for (let i = 0; i < toks.length; i++) {
        const t = toks[i], low = t.toLowerCase();
        const pk = buildTokenPhoneticKey(t);
        full += pk;
        const sc = (PHON_STOP.has(low) ? 0 : 100) + t.length;
        if (sc >= bestScore) { bestScore = sc; bestHead = pk; }
      }
      phonKey = full.replace(/(.)\1+/g, '$1');
      headPhon = bestHead || phonKey;
    }
  }
  let syl = 0, firstV = -1, lastV = -1;
  for (let i = 0; i < phonKey.length; i++) {
    if (isPhonVowelCode(phonKey.charCodeAt(i))) syl++;
  }
  for (let i = 0; i < headPhon.length; i++) {
    if (isPhonVowelCode(headPhon.charCodeAt(i))) {
      if (firstV === -1) firstV = i;
      lastV = i;
    }
  }
  const rimeFull = lastV >= 0 ? headPhon.slice(lastV) : headPhon;
  const rimeBase = (rimeFull.length >= 3 && rimeFull.endsWith('s')) ? rimeFull.slice(0, -1) : rimeFull;
  const onsetKey = firstV >= 0 ? headPhon.slice(0, firstV + 1) : headPhon.slice(0, 2);
  const consKey = buildConsKey(phonKey);
  const c0 = phonKey.charCodeAt(0) || 0;
  const cEnd = headPhon.charCodeAt(headPhon.length - 1) || 0;
  const phonPacked = packPhonStr(phonKey);
  f.phonKey = phonKey;
  f.phonH = hashStr(phonKey);
  f.headPhon = headPhon;
  f.phonPacked = phonPacked;
  f.headPacked = headPhon === phonKey ? phonPacked : packPhonStr(headPhon);
  f.phon0 = phonKey[0] || '';
  f.coarse0 = c0 < 128 ? PHON_CLASS[c0] : 0;
  f.onsetH = onsetKey.length >= 2 ? hashStr(onsetKey) : 0;
  f.rimeFullH = hashStr(rimeFull);
  f.rimeFullLen = rimeFull.length;
  f.rimeBaseH = rimeBase.length >= 2 ? hashStr(rimeBase) : 0;
  f.rimeCoarse = rimeBase.length >= 2 ? buildCoarseSig(rimeBase) : 0;
  f.lastVowel = lastV >= 0 ? headPhon.charCodeAt(lastV) : 0;
  f.phonEnd = cEnd;
  f.endClass = cEnd < 128 ? PHON_CLASS[cEnd] : 0;
  f.sylCount = syl || 1;
  f.firstTokH = hashStr(firstTok);
  f.lastTokH = hashStr(lastTok);
  f.phonBigrams = buildBigrams(phonKey);
  f.consKey = consKey;
  f.consH = consKey.length >= 2 ? hashStr(consKey) : 0;
}

// Allocation-free integer-cost acoustic Levenshtein similarity over packed (code<<4)|cls Uint16Arrays
function acousticEditSimPacked(pa, pb) {
  const la = pa.length, lb = pb.length;
  if (!la || !lb) return 0;
  const maxL = la >= lb ? la : lb;
  const minL = la <= lb ? la : lb;
  const diff = maxL - minL;
  if (diff >= maxL || diff > 3 || (maxL >= 6 && diff * 2 > maxL)) return 0;
  const s1 = la <= lb ? pa : pb, s2 = la <= lb ? pb : pa;
  const m = minL, n = maxL >= 63 ? 63 : maxL;
  for (let j = 0; j <= n; j++) EDIT_ROW[j] = j * 4;
  for (let i = 0; i < m; i++) {
    const v1 = s1[i], cls1 = v1 & 15;
    let prev = EDIT_ROW[0];
    EDIT_ROW[0] = (i + 1) * 4;
    for (let j = 0; j < n; j++) {
      const tmp = EDIT_ROW[j + 1];
      const v2 = s2[j];
      let sub = 0;
      if (v1 !== v2) {
        const cls2 = v2 & 15;
        sub = (cls1 && cls1 === cls2) ? 2
          : (cls1 >= 9 && cls2 >= 9) ? 3
          : ((cls1 >= 9) !== (cls2 >= 9)) ? 5 : 4;
      }
      let best = prev + sub;
      const del = tmp + 4, ins = EDIT_ROW[j] + 4;
      if (del < best) best = del;
      if (ins < best) best = ins;
      EDIT_ROW[j + 1] = best;
      prev = tmp;
    }
  }
  const dist = EDIT_ROW[n], denom = 4 * n;
  return dist >= denom ? 0 : 1 - dist / denom;
}

function calcListenPhonScore(t, c) {
  const tp = t.phonPacked, cp = c.phonPacked;
  const la = tp.length, lb = cp.length;
  if (!la || !lb) return 0;
  const sylDiff = Math.abs(t.sylCount - c.sylCount);
  const sharedFrame = (t.firstTokH !== 0 && t.firstTokH === c.firstTokH)
    || (t.lastTokH !== 0 && t.lastTokH === c.lastTokH);
  if (sylDiff >= 3 && !sharedFrame) return 0;
  const bgSim = bigramDice(t.phonBigrams, c.phonBigrams);
  const sameRimeFull = t.rimeFullH !== 0 && t.rimeFullH === c.rimeFullH;
  const sameRimeBase = !sameRimeFull && t.rimeBaseH !== 0 && t.rimeBaseH === c.rimeBaseH;
  const sameRimeCoarse = !sameRimeFull && !sameRimeBase && t.rimeCoarse !== 0 && t.rimeCoarse === c.rimeCoarse;
  const sameOnset = t.onsetH !== 0 && t.onsetH === c.onsetH;
  const maxL = la >= lb ? la : lb;

  // Exact DP on close-length (+/-2 phonemes, +/-1 syllable) neighbors; fast bigram estimate on distant lengths
  const lenDiff = la >= lb ? la - lb : lb - la;
  let editFull = 0, editHead = 0;
  if (lenDiff === 0 && t.phonH === c.phonH) {
    editFull = 1; editHead = 1;
  } else if (sylDiff <= 1 && lenDiff <= 2) {
    const cueCnt = (t.coarse0 === c.coarse0 ? 1 : 0) + (t.lastVowel === c.lastVowel ? 1 : 0) + (t.endClass === c.endClass ? 1 : 0);
    if (bgSim > 0 || sameRimeFull || sameRimeBase || sameRimeCoarse || sameOnset || cueCnt >= (maxL >= 6 ? 2 : 1)) {
      editFull = acousticEditSimPacked(tp, cp);
      editHead = (sharedFrame && (t.headPacked !== tp || c.headPacked !== cp))
        ? acousticEditSimPacked(t.headPacked, c.headPacked) : editFull;
    }
  } else if (sharedFrame && (t.headPacked !== tp || c.headPacked !== cp)) {
    editFull = bgSim * 0.8;
    editHead = acousticEditSimPacked(t.headPacked, c.headPacked);
  } else if (bgSim > 0 && lenDiff <= 3) {
    editFull = bgSim * 0.75;
    editHead = editFull;
  }

  let s = editFull * 36 + editHead * 14 + bgSim * 6;

  // Rhyme, near-rhyme (rimeCoarse), and vowel-nucleus bonus (scaled by syllable parity)
  const rScale = sylDiff === 0 ? 1 : sylDiff === 1 ? 0.55 : 0.2;
  if (sameRimeFull) s += (t.rimeFullLen >= 2 ? 15 : 9) * rScale;
  else if (sameRimeBase) s += 11 * rScale;
  else if (sameRimeCoarse) s += 8 * rScale;
  else {
    if (sylDiff === 0 && t.lastVowel && t.lastVowel === c.lastVowel) s += 5;
    if (t.phonEnd && t.phonEnd === c.phonEnd) s += 3;
  }

  // Onset & initial consonant-class bonus (damped across large syllable gaps)
  const oScale = sylDiff <= 1 ? 1 : 0.45;
  if (sameOnset) s += 12 * oScale;
  else if (la >= 2 && lb >= 2 && tp[0] === cp[0] && tp[1] === cp[1]) s += 9 * oScale;
  else if (tp[0] === cp[0]) s += 6 * oScale;
  else if (t.coarse0 && t.coarse0 === c.coarse0) s += 3 * oScale;

  if (t.consH !== 0 && t.consH === c.consH) s += 5;

  // Shared phrase frame (e.g. "play the piano" <-> "play the guitar", "instead of" <-> "part of")
  if (sharedFrame) s += 14;
  else if (t.wordCount === c.wordCount) s += t.wordCount > 1 ? 7 : 4;

  s += Math.max(0, 10 - sylDiff * 5);
  return s > 100 ? 100 : s;
}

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
  const rawZh = String(w.zh || '').trim();
  const hasLeadingEmoji = rawZh.length > 0 && (rawZh.charCodeAt(0) < 0x4E00 || rawZh.charCodeAt(0) > 0x9FFF)
    && LEADING_EMOJI_RE.test(rawZh);
  const zhClean = hasLeadingEmoji ? rawZh.replace(LEADING_EMOJI_RE, '').trim() : rawZh;
  const hasSpecialZh = ZH_SPECIAL_RE.test(zhClean);
  const hasParen = hasSpecialZh && /[（(]/.test(zhClean);
  const hasEllipsis = hasSpecialZh && /…|\.\.\./.test(zhClean);
  const zhBare = (hasParen || hasEllipsis) ? zhClean.replace(PAREN_RE, '').replace(ELLIPSIS_RE, '').trim() : zhClean;
  const sensesRaw = hasSpecialZh ? splitSenses(zhClean) : (zhClean ? [zhClean] : []);
  const f = {
    word: w, rawEn, pure, enNorm, enCompact, enCore, enAlpha, enLen: rawEn.length, wordCount, caseType,
    hasSpecial: !pure && /[-./']/.test(rawEn),
    first1: enAlpha[0] || enNorm[0] || '', first2: enAlpha.slice(0, 2), suffix: detectSuffix(enAlpha),
    bigrams: eager ? buildBigrams(enAlpha) : EMPTY_U16,
    phonKey: '', phonH: 0, headPhon: '', phonPacked: EMPTY_U16, headPacked: EMPTY_U16,
    phon0: '', coarse0: 0, onsetH: 0, rimeFullH: 0, rimeFullLen: 0, rimeBaseH: 0, rimeCoarse: 0,
    lastVowel: 0, phonEnd: 0, endClass: 0, sylCount: 1, firstTokH: 0, lastTokH: 0,
    phonBigrams: EMPTY_U16, consKey: '', consH: 0,
    homoGroup: HOMOPHONE_MAP.get(pure ? rawEn : enNorm.replace(/\./g, '')) || 0,
    isPic: !!w.icon, hasLeadingEmoji, zhLen: zhBare.length, hasParen,
    hasSemi: hasSpecialZh && /[；;]/.test(zhClean), hasEllipsis,
    sensesRaw, sensesBare: (hasParen || hasEllipsis) ? splitSenses(zhBare) : sensesRaw,
    zhBucket: classifyZhBucket(zhClean, zhBare), star: !!w.star,
    _wbId: typeof w._wbId === 'string' ? w._wbId : '', _wbKind: typeof w._wbKind === 'string' ? w._wbKind : '',
    _wbIdx: Number.isInteger(w._wbIdx) ? w._wbIdx : -1, _wbAlpha: !!w._wbAlpha, _noProx: !!w._noProx, _idx: -1
  };
  if (eager) populatePhonFeatures(f);
  return f;
}

export function extractWordFeatures(word) { return buildFeatures(word, true); }

function ensureDerived(index, needBg, needPhon) {
  if (needBg && !index.hasBg) { for (const f of index.feats) f.bigrams = buildBigrams(f.enAlpha); index.hasBg = true; }
  if (needPhon && !index.hasPhon) {
    for (const f of index.feats) populatePhonFeatures(f);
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

  // dirCode 0: en2zh (visual English -> Chinese choices)
  if (dirCode === 0) {
    if (isPicLowAge) return Math.round(prox * 20);
    if (t.zhBucket !== 'other' && c.zhBucket === t.zhBucket) s += 32;
    if (sameWb) s += 12 + Math.round(prox * 22);
    if (c.hasParen === t.hasParen) s += 8;
    if (c.hasSemi === t.hasSemi) s += 6;
    if (c.hasEllipsis === t.hasEllipsis) s += 5;
    s += Math.max(0, 12 - Math.abs(t.zhLen - c.zhLen) * 4);
    if (c.star === t.star) s += 3;
    if (c.wordCount === t.wordCount) s += 6;
    return s > 100 ? 100 : s;
  }

  // dirCode 1: listen (audio English -> Chinese/picture choices; prioritize English phonetic confusability)
  if (dirCode === 1) {
    const phon = calcListenPhonScore(t, c);
    if (isPicLowAge) {
      s = Math.round(phon * 0.8 + prox * 12);
      return s > 100 ? 100 : s;
    }
    s = Math.round(phon * 0.82);
    if (t.zhBucket !== 'other' && c.zhBucket === t.zhBucket) {
      s += CLOSED_ZH_BUCKETS.has(t.zhBucket) ? 10 : 4;
    }
    s += Math.max(0, 4 - Math.abs(t.zhLen - c.zhLen));
    if (c.hasParen === t.hasParen) s += 2;
    if (sameWb) s += 2 + Math.round(prox * 2);
    return s > 100 ? 100 : s;
  }

  // dirCode 2: zh2en (visual Chinese/picture -> English choices)
  if (dirCode === 2) {
    const sc = isPicLowAge ? 0.25 : 1;
    if (c.wordCount === t.wordCount) s += 26;
    s += Math.round(bigramDice(t.bigrams, c.bigrams) * 26 * sc);
    s += Math.max(0, 14 - Math.abs(t.enLen - c.enLen) * 2);
    if (c.caseType === t.caseType) s += 12;
    if (c.hasSpecial === t.hasSpecial) s += 6;
    if (sameWb) s += 8 + Math.round(prox * 8);
    if (t.suffix && c.suffix === t.suffix) s += Math.round(7 * sc);
    if (t.zhBucket !== 'other' && c.zhBucket === t.zhBucket) s += 6;
    if (t.first2 && c.first2 === t.first2) s += Math.round(8 * sc);
    else if (t.first1 && c.first1 === t.first1) s += Math.round(5 * sc);
    return s > 100 ? 100 : s;
  }

  // dirCode 3: listen2en (audio English -> English choices; prioritize English phonetic + orthographic confusability)
  const sc = isPicLowAge ? 0.35 : 1;
  const phon = calcListenPhonScore(t, c);
  s = Math.round(phon * 0.78 * sc);
  if (phon >= 24 || isPicLowAge) s += Math.round(bigramDice(t.bigrams, c.bigrams) * 10 * sc);
  s += Math.max(0, 5 - Math.abs(t.enLen - c.enLen));
  if (c.caseType === t.caseType) s += 4;
  if (c.hasSpecial === t.hasSpecial) s += 2;
  if (sameWb) s += 3;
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
  // Cap outlier dominance in mode 4 so #1 phonetic minimal pair is heavily favored (~60-70%) without 20/20 lock-in
  const floorSc = mode === 4 ? scores[sorted[Math.min(end - 1, start + 3)]] : 0;
  let bestIdx = -1, bestKey = Infinity;
  for (let k = 0; k < n; k++) {
    const idx = sorted[start + (sampled ? Math.floor(Math.random() * span) : k)];
    if (!canPick(idx)) continue;
    const sc = scores[idx];
    let w;
    if (mode === 4) {
      const eff = Math.min(sc, floorSc + 15);
      w = (eff + 10) ** 1.4;
    } else {
      w = mode === 2 ? (sc + 5) ** 1.4 : mode === 3 ? (sc + 8) ** 1.1 : mode === 1 ? sc + 5 : 1 + damp * (sc / 15);
    }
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

  if (isListen && !isPicLowAge) {
    if (totalM >= 15) {
      const K1 = Math.min(totalM, isGentle ? 6 : 5);
      const K1b = Math.min(totalM, isGentle ? 8 : 6);
      const K2 = Math.min(totalM, isGentle ? 10 : 8);
      for (let s = 100, bStart = 0; s >= 0 && bStart < K2; s--) {
        const cnt = bCnt[s];
        if (cnt > 1) shuffleRange(sorted, bStart, bStart + cnt, Math.min(cnt, K2 - bStart + 4));
        bStart += cnt;
      }
      const slices = [[0, K1, 4], [0, K1b, 4], [0, K2, 4]];
      for (const [s0, e0, mode] of slices) {
        let chosen = pickWeightedInSlice(index, s0, e0, canPickTier1, mode, 1);
        if (chosen === -1 && (s0 > 0 || e0 < K2)) chosen = pickWeightedInSlice(index, 0, K2, canPickTier1, 4, 1);
        if (chosen === -1) chosen = pickWeightedInSlice(index, 0, totalM, canPickTier1, 1, 1);
        if (chosen !== -1) commitPick(chosen);
      }
    } else if (totalM > 0) {
      const mode = totalM >= 7 ? 4 : 0;
      const damp = Math.max(0, Math.min(1, (totalM - 4) / 10));
      for (let k = 0; k < 3 && picked.length < 3; k++) {
        const chosen = pickWeightedInSlice(index, 0, totalM, canPickTier1, mode, damp);
        if (chosen === -1) break;
        commitPick(chosen);
      }
    }
  } else if (totalM >= 15) {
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

/* ================= PHONICS SPELLING CLOZE GENERATOR ================= */
const CLOZE_TOKEN_RE = /[A-Za-z]+/g;
const CLOZE_STOPWORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'my', 'your', 'his', 'her',
  'our', 'their', 'for', 'and', 'or', 'is', 'are', 'am', 'be', 'do', 'go',
  'up', 'by', 'as', 'it', 'me', 'us', 'we', 'he', 'no', 'so', 'if'
]);

// Direct key -> confusable distractor maps (zero shadowing, zero dead code, all 2-letter same-length)
const CLOZE_PAIR_ANY = {
  // Vowel teams
  ea: ['ee', 'ie', 'ei', 'ai'],
  ee: ['ea', 'ie', 'ei', 'ey'],
  ie: ['ei', 'ee', 'ea', 'ai'],
  ei: ['ie', 'ea', 'ee', 'ai'],
  ai: ['ay', 'ea', 'ei', 'ie'],
  ay: ['ai', 'ey', 'ea', 'ei'],
  ey: ['ay', 'ee', 'ea', 'ie'],
  ou: ['ow', 'oa', 'oo', 'au'],
  ow: ['ou', 'oa', 'oo', 'aw'],
  oa: ['ou', 'ow', 'oo', 'au'],
  oo: ['ou', 'oa', 'ow', 'ue'],
  au: ['aw', 'ou', 'ow', 'oa'],
  aw: ['au', 'ow', 'ou', 'oa'],
  oi: ['oy', 'ou', 'ow', 'ai'],
  oy: ['oi', 'ay', 'ey', 'ow'],
  ue: ['ui', 'oo', 'ew', 'ou'],
  ui: ['ue', 'oo', 'ie', 'ou'],
  ew: ['ue', 'oo', 'ow', 'aw'],
  // R-controlled vowels
  ar: ['er', 'ir', 'or', 'ur'],
  er: ['ar', 'ir', 'or', 'ur'],
  ir: ['er', 'ur', 'ar', 'or'],
  or: ['ar', 'er', 'ur', 'ir'],
  ur: ['er', 'ir', 'or', 'ar'],
  // Medial / final digraphs & nasal clusters (no word-initial wh, no fake silent gh)
  ch: ['sh', 'th', 'ck', 'ph'],
  sh: ['ch', 'th', 'ck', 'ph'],
  th: ['ch', 'sh', 'ck', 'ph'],
  ph: ['ch', 'sh', 'th', 'gh'],
  ck: ['ch', 'sh', 'th', 'nk'],
  ng: ['nk', 'nt', 'nd', 'ck'],
  nk: ['ng', 'nt', 'nd', 'ck'],
  // Double consonants
  bb: ['pp', 'dd', 'tt'],
  cc: ['ss', 'tt', 'zz'],
  dd: ['tt', 'bb', 'gg'],
  ff: ['pp', 'bb', 'tt'],
  gg: ['dd', 'bb', 'tt'],
  ll: ['rr', 'nn', 'mm'],
  mm: ['nn', 'll', 'rr'],
  nn: ['mm', 'll', 'rr'],
  pp: ['bb', 'tt', 'ff'],
  rr: ['ll', 'nn', 'mm'],
  ss: ['cc', 'zz', 'll'],
  tt: ['dd', 'pp', 'll'],
  zz: ['ss', 'cc', 'tt']
};

const CLOZE_PAIR_START = {
  kn: ['wr', 'gn', 'wh'],
  wr: ['kn', 'gn', 'wh'],
  wh: ['ch', 'sh', 'th', 'ph'],
  ch: ['sh', 'th', 'wh', 'ph'],
  sh: ['ch', 'th', 'wh', 'ph'],
  th: ['ch', 'sh', 'wh', 'ph'],
  ph: ['ch', 'sh', 'th', 'wh']
};

// Syllabic -le/-el/-al/-il endings require a preceding consonant (never split tail/sail/feel/mile)
const CLOZE_PAIR_END_CONS = {
  le: ['el', 'al', 'il'],
  el: ['le', 'al', 'il'],
  al: ['el', 'le', 'il'],
  il: ['el', 'al', 'le']
};

const CLOZE_PAIR_END_ANY = {
  ce: ['se', 'ze', 'ge'],
  se: ['ce', 'ze', 'ge'],
  ze: ['se', 'ce', 'ge'],
  ge: ['ce', 'se', 'ze']
};

const CLOZE_BLEND_GROUPS = [
  ['st', 'sp', 'sk', 'sc', 'sm', 'sn', 'sw', 'sl'],
  ['bl', 'cl', 'fl', 'gl', 'pl', 'sl'],
  ['br', 'cr', 'dr', 'fr', 'gr', 'pr', 'tr']
];
const CLOZE_BLEND_START = new Map();
for (const grp of CLOZE_BLEND_GROUPS) {
  for (const b of grp) {
    if (!CLOZE_BLEND_START.has(b)) CLOZE_BLEND_START.set(b, grp.filter(x => x !== b));
  }
}

const CLOZE_VOWELS = ['a', 'e', 'i', 'o', 'u'];
const CLOZE_Y_DIST = ['i', 'e', 'a', 'u'];
const CLOZE_SINGLE_CONS = {
  b: ['d', 'p', 't', 'g'],
  c: ['k', 's', 'g', 'z'],
  d: ['b', 't', 'p', 'g'],
  f: ['v', 'p', 'w', 'h'],
  g: ['j', 'c', 'k', 'd'],
  h: ['w', 'f', 'n', 'p'],
  j: ['g', 'y', 'c', 'z'],
  k: ['c', 't', 'g', 'p'],
  l: ['r', 'n', 't', 'd'],
  m: ['n', 'w', 'r', 'l'],
  n: ['m', 'r', 'l', 'h'],
  p: ['b', 't', 'd', 'f'],
  q: ['k', 'c', 'g', 'w'],
  r: ['l', 'n', 'w', 'm'],
  s: ['z', 'c', 'x', 'f'],
  t: ['d', 'p', 'k', 'b'],
  v: ['f', 'w', 'b', 'p'],
  w: ['v', 'h', 'm', 'r'],
  x: ['s', 'z', 'k', 'c'],
  y: ['i', 'e', 'a', 'u'],
  z: ['s', 'c', 'x', 'j']
};

function matchChunkCase(sample, text) {
  if (!sample) return text;
  if (sample === sample.toUpperCase() && sample !== sample.toLowerCase()) return text.toUpperCase();
  if (sample[0] === sample[0].toUpperCase() && sample[0] !== sample[0].toLowerCase()) {
    return text[0].toUpperCase() + text.slice(1).toLowerCase();
  }
  return text.toLowerCase();
}

function isVowelChar(ch) {
  return ch === 'a' || ch === 'e' || ch === 'i' || ch === 'o' || ch === 'u';
}

function collectClozeSpans(token, avoidStart = false) {
  const lower = token.toLowerCase();
  const len = lower.length;
  const tier1 = [];
  const tier2 = [];

  if (len >= 4) {
    for (let i = 0; i <= len - 2; i++) {
      const sub = lower.slice(i, i + 2);
      if (i === 0 && CLOZE_PAIR_START[sub]) {
        tier1.push({ start: 0, len: 2, dists: CLOZE_PAIR_START[sub] });
        continue;
      }
      if (i === len - 2) {
        if (CLOZE_PAIR_END_CONS[sub] && !isVowelChar(lower[i - 1])) {
          tier1.push({ start: i, len: 2, dists: CLOZE_PAIR_END_CONS[sub] });
          continue;
        }
        if (CLOZE_PAIR_END_ANY[sub]) {
          tier1.push({ start: i, len: 2, dists: CLOZE_PAIR_END_ANY[sub] });
          continue;
        }
      }
      if (CLOZE_PAIR_ANY[sub]) {
        tier1.push({ start: i, len: 2, dists: CLOZE_PAIR_ANY[sub] });
        continue;
      }
      if (i === 0 && CLOZE_BLEND_START.has(sub)) {
        tier2.push({ start: 0, len: 2, dists: CLOZE_BLEND_START.get(sub) });
      }
    }
  }

  const pickPreferred = list => {
    if (!avoidStart) return list;
    const inner = list.filter(c => c.start > 0);
    return inner.length ? inner : list;
  };
  if (tier1.length) return pickPreferred(tier1);
  if (tier2.length) return pickPreferred(tier2);

  const vowelInterior = [];
  const vowelEdge = [];
  const yCands = [];
  const consInterior = [];
  const consAny = [];
  for (let i = 0; i < len; i++) {
    const ch = lower[i];
    if (isVowelChar(ch)) {
      const cand = { start: i, len: 1, dists: CLOZE_VOWELS.filter(v => v !== ch) };
      if (i > 0 && i < len - 1) vowelInterior.push(cand);
      else vowelEdge.push(cand);
    } else if (ch === 'y' && i > 0) {
      yCands.push({ start: i, len: 1, dists: CLOZE_Y_DIST });
    } else if (CLOZE_SINGLE_CONS[ch]) {
      const cand = { start: i, len: 1, dists: CLOZE_SINGLE_CONS[ch] };
      if (i > 0 && i < len - 1) consInterior.push(cand);
      consAny.push(cand);
    }
  }
  if (vowelInterior.length) return vowelInterior;
  if (yCands.length) return yCands;
  if (vowelEdge.length) return pickPreferred(vowelEdge);
  if (consInterior.length) return consInterior;
  return pickPreferred(consAny);
}

export function buildClozeQuestion(word, opts = {}) {
  const rawEn = String(word?.en || '');
  if (!rawEn || /[/.]/.test(rawEn)) return null;

  const tokens = [];
  let skippedAlpha = false;
  CLOZE_TOKEN_RE.lastIndex = 0;
  let m;
  while ((m = CLOZE_TOKEN_RE.exec(rawEn)) !== null) {
    const text = m[0];
    if (text.length < 3 || text === text.toUpperCase()) {
      skippedAlpha = true;
      continue;
    }
    tokens.push({ text, start: m.index, isStop: CLOZE_STOPWORDS.has(text.toLowerCase()) });
  }
  if (!tokens.length) return null;

  const contentTokens = tokens.filter(t => !t.isStop);
  // Never fall back to blanking a stopword inside a phrase (e.g. "the UK" / "the USA")
  let candidates;
  if (contentTokens.length) {
    candidates = contentTokens;
  } else if (tokens.length === 1 && !skippedAlpha) {
    candidates = tokens;
  } else {
    return null;
  }

  const maxLen = Math.max(...candidates.map(t => t.text.length));
  const topTokens = candidates.filter(t => t.text.length >= Math.max(4, maxLen - 1) || t.text.length === maxLen);
  const chosenTok = topTokens[Math.floor(Math.random() * topTokens.length)];

  const spans = collectClozeSpans(chosenTok.text, !!opts.avoidStart);
  if (!spans.length) return null;
  const span = spans[Math.floor(Math.random() * spans.length)];

  const absStart = chosenTok.start + span.start;
  const absEnd = absStart + span.len;
  const ansRaw = rawEn.slice(absStart, absEnd);

  if (!span.dists || span.dists.length < 3) return null;
  const distractors = shuffleRange(span.dists.slice()).slice(0, 3).map(d => matchChunkCase(ansRaw, d));
  const optStrings = shuffleRange([ansRaw, ...distractors]);
  const choices = optStrings.map(txt => ({ en: txt, zh: txt }));
  const correctIdx = choices.findIndex(c => c.en === ansRaw);

  return {
    clozeBefore: rawEn.slice(0, absStart),
    clozeAfter: rawEn.slice(absEnd),
    clozeLen: span.len,
    choices,
    correctIdx
  };
}


