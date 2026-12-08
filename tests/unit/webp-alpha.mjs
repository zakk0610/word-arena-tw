// Zero-dependency WebP container & alpha-channel decoder (RFC 9649) for unit tests.
// Supports VP8X+ALPH (raw & VP8L-compressed, all 4 filters), standalone VP8L, and VP8 header dimensions.

const CODE_LEN_ORDER = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

// RFC 9649 Section 3.4.2.2 2D distance map (dx, dy) for plane codes 1..120
const DIST_MAP = [
  [0, 1], [1, 0], [1, 1], [-1, 1], [0, 2], [2, 0], [1, 2], [-1, 2],
  [2, 1], [-2, 1], [2, 2], [-2, 2], [0, 3], [3, 0], [1, 3], [-1, 3],
  [3, 1], [-3, 1], [2, 3], [-2, 3], [3, 2], [-3, 2], [0, 4], [4, 0],
  [1, 4], [-1, 4], [4, 1], [-4, 1], [3, 3], [-3, 3], [2, 4], [-2, 4],
  [4, 2], [-4, 2], [0, 5], [3, 4], [-3, 4], [4, 3], [-4, 3], [5, 0],
  [1, 5], [-1, 5], [5, 1], [-5, 1], [2, 5], [-2, 5], [5, 2], [-5, 2],
  [4, 4], [-4, 4], [3, 5], [-3, 5], [5, 3], [-5, 3], [0, 6], [6, 0],
  [1, 6], [-1, 6], [6, 1], [-6, 1], [2, 6], [-2, 6], [6, 2], [-6, 2],
  [4, 5], [-4, 5], [5, 4], [-5, 4], [3, 6], [-3, 6], [6, 3], [-6, 3],
  [0, 7], [7, 0], [1, 7], [-1, 7], [5, 5], [-5, 5], [7, 1], [-7, 1],
  [4, 6], [-4, 6], [6, 4], [-6, 4], [2, 7], [-2, 7], [7, 2], [-7, 2],
  [3, 7], [-3, 7], [7, 3], [-7, 3], [5, 6], [-5, 6], [6, 5], [-6, 5],
  [8, 0], [4, 7], [-4, 7], [7, 4], [-7, 4], [8, 1], [8, 2], [6, 6],
  [-6, 6], [8, 3], [5, 7], [-5, 7], [7, 5], [-7, 5], [8, 4], [6, 7],
  [-6, 7], [7, 6], [-7, 6], [8, 5], [7, 7], [-7, 7], [8, 6], [8, 7]
];

class BitReader {
  constructor(bytes, start = 0, end = bytes.length) {
    this.bytes = bytes;
    this.pos = start;
    this.end = end;
    this.buf = 0;
    this.bits = 0;
  }

  fill(n) {
    while (this.bits < n && this.pos < this.end) {
      this.buf |= this.bytes[this.pos++] << this.bits;
      this.bits += 8;
    }
  }

  readBits(n) {
    if (n === 0) return 0;
    this.fill(n);
    const val = this.buf & ((1 << n) - 1);
    this.buf >>>= n;
    this.bits -= n;
    return val;
  }

  peekBits(n) {
    this.fill(n);
    return this.buf & ((1 << n) - 1);
  }

  dropBits(n) {
    this.buf >>>= n;
    this.bits -= n;
  }
}

function reverseBits(v, len) {
  let out = 0;
  for (let i = 0; i < len; i++) {
    out = (out << 1) | (v & 1);
    v >>>= 1;
  }
  return out;
}

function buildHuffmanTree(codeLengths) {
  let maxLen = 0;
  let nonZero = 0;
  let singleSym = 0;
  for (let i = 0; i < codeLengths.length; i++) {
    const l = codeLengths[i];
    if (l > 0) {
      nonZero++;
      singleSym = i;
      if (l > maxLen) maxLen = l;
    }
  }
  if (nonZero === 0) return { single: 0 };
  if (nonZero === 1) return { single: singleSym };

  const counts = new Int32Array(maxLen + 1);
  for (let i = 0; i < codeLengths.length; i++) {
    if (codeLengths[i] > 0) counts[codeLengths[i]]++;
  }
  const nextCode = new Int32Array(maxLen + 1);
  let code = 0;
  for (let bits = 1; bits <= maxLen; bits++) {
    code = (code + counts[bits - 1]) << 1;
    nextCode[bits] = code;
  }

  const size = 1 << maxLen;
  const syms = new Uint16Array(size);
  const lens = new Uint8Array(size);
  for (let sym = 0; sym < codeLengths.length; sym++) {
    const len = codeLengths[sym];
    if (len === 0) continue;
    const rev = reverseBits(nextCode[len]++, len);
    const step = 1 << len;
    for (let idx = rev; idx < size; idx += step) {
      syms[idx] = sym;
      lens[idx] = len;
    }
  }
  return { maxLen, syms, lens };
}

function decodeSymbol(br, tree) {
  if (tree.single !== undefined) return tree.single;
  const idx = br.peekBits(tree.maxLen);
  const len = tree.lens[idx];
  br.dropBits(len);
  return tree.syms[idx];
}

function readPrefixCode(br, alphabetSize) {
  const simple = br.readBits(1);
  if (simple) {
    const numSyms = br.readBits(1) + 1;
    const isFirst8 = br.readBits(1);
    const sym0 = br.readBits(isFirst8 ? 8 : 1);
    if (numSyms === 1) return { single: sym0 };
    const sym1 = br.readBits(8);
    const lens = new Uint8Array(Math.max(alphabetSize, sym0 + 1, sym1 + 1));
    lens[sym0] = 1;
    lens[sym1] = 1;
    return buildHuffmanTree(lens);
  }

  const numCodeLenCodes = br.readBits(4) + 4;
  const clcl = new Uint8Array(19);
  for (let i = 0; i < numCodeLenCodes; i++) {
    clcl[CODE_LEN_ORDER[i]] = br.readBits(3);
  }
  const clTree = buildHuffmanTree(clcl);

  let maxSym = alphabetSize;
  if (br.readBits(1)) {
    const lenNBits = 2 + 2 * br.readBits(3);
    maxSym = 2 + br.readBits(lenNBits);
    if (maxSym > alphabetSize) maxSym = alphabetSize;
  }

  const lens = new Uint8Array(alphabetSize);
  let prevLen = 8;
  let i = 0;
  let count = maxSym;
  while (i < alphabetSize && count > 0) {
    count--;
    const sym = decodeSymbol(br, clTree);
    if (sym < 16) {
      lens[i++] = sym;
      if (sym !== 0) prevLen = sym;
    } else if (sym === 16) {
      const rep = br.readBits(2) + 3;
      for (let r = 0; r < rep && i < alphabetSize; r++) lens[i++] = prevLen;
    } else if (sym === 17) {
      const rep = br.readBits(3) + 3;
      i += rep;
    } else if (sym === 18) {
      const rep = br.readBits(7) + 11;
      i += rep;
    }
  }
  return buildHuffmanTree(lens);
}

function decodeLz77Value(br, code) {
  if (code < 4) return code + 1;
  const extraBits = (code - 2) >> 1;
  const offset = (2 + (code & 1)) << extraBits;
  return offset + br.readBits(extraBits) + 1;
}

function subSampleSize(size, bits) {
  return (size + (1 << bits) - 1) >> bits;
}

function addPixels(a, b) {
  const pa = ((a >>> 24) + (b >>> 24)) & 0xff;
  const pr = (((a >>> 16) & 0xff) + ((b >>> 16) & 0xff)) & 0xff;
  const pg = (((a >>> 8) & 0xff) + ((b >>> 8) & 0xff)) & 0xff;
  const pb = ((a & 0xff) + (b & 0xff)) & 0xff;
  return ((pa << 24) | (pr << 16) | (pg << 8) | pb) >>> 0;
}

function avg2(a, b) {
  return ((((a ^ b) & 0xfefefefe) >>> 1) + (a & b)) >>> 0;
}

function clamp255(v) {
  return v < 0 ? 0 : (v > 255 ? 255 : v);
}

function clampAddSubFull(a, b, c) {
  const pa = clamp255((a >>> 24) + (b >>> 24) - (c >>> 24));
  const pr = clamp255(((a >>> 16) & 0xff) + ((b >>> 16) & 0xff) - ((c >>> 16) & 0xff));
  const pg = clamp255(((a >>> 8) & 0xff) + ((b >>> 8) & 0xff) - ((c >>> 8) & 0xff));
  const pb = clamp255((a & 0xff) + (b & 0xff) - (c & 0xff));
  return ((pa << 24) | (pr << 16) | (pg << 8) | pb) >>> 0;
}

function clampAddSubHalf(a, b) {
  const ch = (x, y) => clamp255(x + (((x - y) / 2) | 0));
  const pa = ch(a >>> 24, b >>> 24);
  const pr = ch((a >>> 16) & 0xff, (b >>> 16) & 0xff);
  const pg = ch((a >>> 8) & 0xff, (b >>> 8) & 0xff);
  const pb = ch(a & 0xff, b & 0xff);
  return ((pa << 24) | (pr << 16) | (pg << 8) | pb) >>> 0;
}

function selectPred(l, t, tl) {
  const pa = (l >>> 24) + (t >>> 24) - (tl >>> 24);
  const pr = ((l >>> 16) & 0xff) + ((t >>> 16) & 0xff) - ((tl >>> 16) & 0xff);
  const pg = ((l >>> 8) & 0xff) + ((t >>> 8) & 0xff) - ((tl >>> 8) & 0xff);
  const pb = (l & 0xff) + (t & 0xff) - (tl & 0xff);
  const dl = Math.abs(pa - (l >>> 24)) + Math.abs(pr - ((l >>> 16) & 0xff)) + Math.abs(pg - ((l >>> 8) & 0xff)) + Math.abs(pb - (l & 0xff));
  const dt = Math.abs(pa - (t >>> 24)) + Math.abs(pr - ((t >>> 16) & 0xff)) + Math.abs(pg - ((t >>> 8) & 0xff)) + Math.abs(pb - (t & 0xff));
  return dl < dt ? l : t;
}

function predictPixel(mode, l, t, tl, tr) {
  switch (mode) {
    case 0: return 0xff000000;
    case 1: return l;
    case 2: return t;
    case 3: return tr;
    case 4: return tl;
    case 5: return avg2(avg2(l, tr), t);
    case 6: return avg2(l, tl);
    case 7: return avg2(l, t);
    case 8: return avg2(tl, t);
    case 9: return avg2(t, tr);
    case 10: return avg2(avg2(l, tl), avg2(t, tr));
    case 11: return selectPred(l, t, tl);
    case 12: return clampAddSubFull(l, t, tl);
    case 13: return clampAddSubHalf(avg2(l, t), tl);
    default: return 0xff000000;
  }
}

function colorTransformDelta(t, c) {
  const st = t >= 128 ? t - 256 : t;
  const sc = c >= 128 ? c - 256 : c;
  return (st * sc) >> 5;
}

function decodeVp8lImageData(br, width, height, isTopLevel) {
  const useCache = br.readBits(1);
  let cacheBits = 0;
  let cacheSize = 0;
  let cache = null;
  if (useCache) {
    cacheBits = br.readBits(4);
    cacheSize = 1 << cacheBits;
    cache = new Uint32Array(cacheSize);
  }

  let huffBits = 0;
  let huffImg = null;
  let huffW = 1;
  let numGroups = 1;
  if (isTopLevel && br.readBits(1)) {
    huffBits = br.readBits(3) + 2;
    huffW = subSampleSize(width, huffBits);
    const huffH = subSampleSize(height, huffBits);
    huffImg = decodeVp8lImageData(br, huffW, huffH, false);
    for (let i = 0; i < huffImg.length; i++) {
      const g = (huffImg[i] >>> 8) & 0xffff;
      if (g + 1 > numGroups) numGroups = g + 1;
    }
  }

  const groups = new Array(numGroups);
  for (let g = 0; g < numGroups; g++) {
    groups[g] = [
      readPrefixCode(br, 256 + 24 + cacheSize),
      readPrefixCode(br, 256),
      readPrefixCode(br, 256),
      readPrefixCode(br, 256),
      readPrefixCode(br, 40)
    ];
  }

  const total = width * height;
  const pixels = new Uint32Array(total);
  const cacheShift = 32 - cacheBits;
  let pos = 0;

  while (pos < total) {
    let grp = groups[0];
    if (huffImg) {
      const x = pos % width;
      const y = (pos / width) | 0;
      const idx = ((y >> huffBits) * huffW) + (x >> huffBits);
      grp = groups[(huffImg[idx] >>> 8) & 0xffff];
    }
    const sym = decodeSymbol(br, grp[0]);
    if (sym < 256) {
      const r = decodeSymbol(br, grp[1]);
      const b = decodeSymbol(br, grp[2]);
      const a = decodeSymbol(br, grp[3]);
      const argb = ((a << 24) | (r << 16) | (sym << 8) | b) >>> 0;
      pixels[pos++] = argb;
      if (cache) cache[Math.imul(argb, 0x1e35a7bd) >>> cacheShift] = argb;
    } else if (sym < 256 + 24) {
      const length = decodeLz77Value(br, sym - 256);
      const distCode = decodeSymbol(br, grp[4]);
      const rawDist = decodeLz77Value(br, distCode);
      let dist;
      if (rawDist <= 120) {
        const [dx, dy] = DIST_MAP[rawDist - 1];
        dist = dx + dy * width;
        if (dist < 1) dist = 1;
      } else {
        dist = rawDist - 120;
      }
      for (let k = 0; k < length && pos < total; k++) {
        const argb = pixels[pos - dist];
        pixels[pos++] = argb;
        if (cache) cache[Math.imul(argb, 0x1e35a7bd) >>> cacheShift] = argb;
      }
    } else {
      const argb = cache[sym - 280];
      pixels[pos++] = argb;
    }
  }
  return pixels;
}

function decodeVp8lStream(bytes, start, end, width, height) {
  const br = new BitReader(bytes, start, end);
  const transforms = [];
  let curW = width;

  while (br.readBits(1)) {
    const type = br.readBits(2);
    if (type === 0 || type === 1) {
      const bits = br.readBits(3) + 2;
      const tw = subSampleSize(curW, bits);
      const th = subSampleSize(height, bits);
      const data = decodeVp8lImageData(br, tw, th, false);
      transforms.push({ type, bits, tw, data, origW: curW });
    } else if (type === 2) {
      transforms.push({ type, origW: curW });
    } else if (type === 3) {
      const tableSize = br.readBits(8) + 1;
      const palette = decodeVp8lImageData(br, tableSize, 1, false);
      for (let i = 1; i < tableSize; i++) palette[i] = addPixels(palette[i], palette[i - 1]);
      const bits = tableSize <= 2 ? 3 : (tableSize <= 4 ? 2 : (tableSize <= 16 ? 1 : 0));
      const origW = curW;
      curW = subSampleSize(curW, bits);
      transforms.push({ type, bits, palette, origW, packedW: curW });
    }
  }

  let pixels = decodeVp8lImageData(br, curW, height, true);

  for (let ti = transforms.length - 1; ti >= 0; ti--) {
    const tr = transforms[ti];
    if (tr.type === 2) {
      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];
        const g = (p >>> 8) & 0xff;
        const r = (((p >>> 16) & 0xff) + g) & 0xff;
        const b = ((p & 0xff) + g) & 0xff;
        pixels[i] = ((p & 0xff00ff00) | (r << 16) | b) >>> 0;
      }
    } else if (tr.type === 1) {
      const { bits, tw, data, origW } = tr;
      for (let y = 0; y < height; y++) {
        const rowOff = y * origW;
        const tRow = (y >> bits) * tw;
        for (let x = 0; x < origW; x++) {
          const t = data[tRow + (x >> bits)];
          const g2r = t & 0xff;
          const g2b = (t >>> 8) & 0xff;
          const r2b = (t >>> 16) & 0xff;
          const p = pixels[rowOff + x];
          const g = (p >>> 8) & 0xff;
          let r = ((p >>> 16) & 0xff) + colorTransformDelta(g2r, g);
          r &= 0xff;
          let b = (p & 0xff) + colorTransformDelta(g2b, g) + colorTransformDelta(r2b, r);
          b &= 0xff;
          pixels[rowOff + x] = ((p & 0xff00ff00) | (r << 16) | b) >>> 0;
        }
      }
    } else if (tr.type === 0) {
      const { bits, tw, data, origW } = tr;
      pixels[0] = addPixels(pixels[0], 0xff000000);
      for (let x = 1; x < origW; x++) pixels[x] = addPixels(pixels[x], pixels[x - 1]);
      for (let y = 1; y < height; y++) {
        const rowOff = y * origW;
        const prevOff = (y - 1) * origW;
        const tRow = (y >> bits) * tw;
        pixels[rowOff] = addPixels(pixels[rowOff], pixels[prevOff]);
        for (let x = 1; x < origW; x++) {
          const mode = (data[tRow + (x >> bits)] >>> 8) & 0xff;
          const pred = predictPixel(
            mode,
            pixels[rowOff + x - 1],
            pixels[prevOff + x],
            pixels[prevOff + x - 1],
            x + 1 < origW ? pixels[prevOff + x + 1] : pixels[rowOff]
          );
          pixels[rowOff + x] = addPixels(pixels[rowOff + x], pred);
        }
      }
    } else if (tr.type === 3) {
      const { bits, palette, origW, packedW } = tr;
      const out = new Uint32Array(origW * height);
      if (bits === 0) {
        for (let i = 0; i < out.length; i++) {
          const idx = (pixels[i] >>> 8) & 0xff;
          out[i] = idx < palette.length ? palette[idx] : 0;
        }
      } else {
        const pixelsPerByte = 1 << bits;
        const bitWidth = 8 >> bits;
        const mask = (1 << bitWidth) - 1;
        for (let y = 0; y < height; y++) {
          const dstRow = y * origW;
          const srcRow = y * packedW;
          for (let x = 0; x < origW; x++) {
            const packed = (pixels[srcRow + (x >> bits)] >>> 8) & 0xff;
            const idx = (packed >>> ((x & (pixelsPerByte - 1)) * bitWidth)) & mask;
            out[dstRow + x] = idx < palette.length ? palette[idx] : 0;
          }
        }
      }
      pixels = out;
    }
  }

  return pixels;
}

function unfilterAlpha(alpha, width, height, filter) {
  if (filter === 0) return;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let pred = 0;
      if (filter === 1) {
        pred = x > 0 ? alpha[row + x - 1] : (y > 0 ? alpha[row - width] : 0);
      } else if (filter === 2) {
        pred = y > 0 ? alpha[row - width + x] : (x > 0 ? alpha[row + x - 1] : 0);
      } else if (filter === 3) {
        if (x === 0 && y === 0) pred = 0;
        else if (y === 0) pred = alpha[row + x - 1];
        else if (x === 0) pred = alpha[row - width];
        else pred = clamp255(alpha[row + x - 1] + alpha[row - width + x] - alpha[row - width + x - 1]);
      }
      alpha[row + x] = (alpha[row + x] + pred) & 0xff;
    }
  }
}

export function readWebpInfo(buf) {
  if (buf.length < 16 || buf.subarray(0, 4).toString('ascii') !== 'RIFF' || buf.subarray(8, 12).toString('ascii') !== 'WEBP') {
    throw new Error('Not a valid RIFF WEBP buffer');
  }
  const tag = buf.subarray(12, 16).toString('ascii');
  if (tag === 'VP8X') {
    const flags = buf[20];
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height, hasAlpha: Boolean(flags & 0x10), format: 'VP8X' };
  }
  if (tag === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    const width = 1 + (bits & 0x3fff);
    const height = 1 + ((bits >>> 14) & 0x3fff);
    const hasAlpha = Boolean((bits >>> 28) & 1);
    return { width, height, hasAlpha, format: 'VP8L' };
  }
  if (tag === 'VP8 ') {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height, hasAlpha: false, format: 'VP8 ' };
  }
  throw new Error(`Unsupported WebP chunk "${tag}"`);
}

export function decodeWebpAlpha(buf) {
  const info = readWebpInfo(buf);
  const { width, height } = info;
  let off = 12;

  while (off + 8 <= buf.length) {
    const tag = buf.subarray(off, off + 4).toString('ascii');
    const sz = buf.readUInt32LE(off + 4);
    const dataStart = off + 8;
    const dataEnd = dataStart + sz;

    if (tag === 'ALPH') {
      const hdr = buf[dataStart];
      const comp = hdr & 0x03;
      const filter = (hdr >> 2) & 0x03;
      const alpha = new Uint8Array(width * height);
      if (comp === 0) {
        alpha.set(buf.subarray(dataStart + 1, dataStart + 1 + alpha.length));
      } else if (comp === 1) {
        const argb = decodeVp8lStream(buf, dataStart + 1, dataEnd, width, height);
        for (let i = 0; i < alpha.length; i++) alpha[i] = (argb[i] >>> 8) & 0xff;
      } else {
        throw new Error(`Unsupported ALPH compression method ${comp}`);
      }
      unfilterAlpha(alpha, width, height, filter);
      return { width, height, alpha };
    }

    if (tag === 'VP8L') {
      if (buf[dataStart] !== 0x2f) throw new Error('Invalid VP8L signature');
      const argb = decodeVp8lStream(buf, dataStart + 5, dataEnd, width, height);
      const alpha = new Uint8Array(width * height);
      for (let i = 0; i < alpha.length; i++) alpha[i] = (argb[i] >>> 24) & 0xff;
      return { width, height, alpha };
    }

    off += 8 + sz + (sz & 1);
  }

  const opaque = new Uint8Array(width * height);
  opaque.fill(255);
  return { width, height, alpha: opaque };
}
