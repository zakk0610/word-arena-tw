// Unit tests guarding sprite facing direction across both Style 1 (Shonen) and Style 2 (Cyber).
// Every battle sprite (Stand / DMG / KO) MUST face RIGHT in its source WebP so 1P faces right and
// 2P (flipped via CSS scaleX(-1)) faces left toward 1P.
// When adding or regenerating any sprite, visually verify it faces RIGHT, then update sprite-facing-manifest.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { decodeWebpAlpha, readWebpInfo } from './webp-alpha.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MANIFEST_PATH = path.join(ROOT, 'tests/unit/sprite-facing-manifest.json');
const SPRITE_DIRS = ['assets/shonen', 'assets/cyber'];

function sha256Short(absPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex').slice(0, 16);
}

const ARTBOOK_TRACKED_DIRS = ['assets/artbook', 'assets/artbook-shonen'];
const ARTBOOK_TRACKED_RE = /^(?:avatar_[a-z0-9_]+|stage_all[a-z0-9_]+)\.webp$/;

function listCharacterSprites() {
  const out = [];
  for (const dir of SPRITE_DIRS) {
    const absDir = path.join(ROOT, dir);
    for (const name of fs.readdirSync(absDir).sort()) {
      if (!name.endsWith('.webp') || name.startsWith('stage_')) continue;
      out.push(`${dir}/${name}`);
    }
  }
  return out;
}

function listTrackedArtbookFacingAssets() {
  const out = [];
  for (const dir of ARTBOOK_TRACKED_DIRS) {
    const absDir = path.join(ROOT, dir);
    if (!fs.existsSync(absDir)) continue;
    for (const name of fs.readdirSync(absDir).sort()) {
      if (!ARTBOOK_TRACKED_RE.test(name)) continue;
      out.push(`${dir}/${name}`);
    }
  }
  return out;
}

function alphaBbox({ width, height, alpha }) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (alpha[row + x] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, maxX, maxY };
}

// Normalize decoded sprite alpha onto a torso-centroid-aligned 96x64 silhouette
// so peripheral hair/weapons never shift torso alignment when comparing horizontal polarity.
function toAlignedSilhouette(decoded, mirror = false) {
  const { width, alpha } = decoded;
  const { minX, minY, maxX, maxY } = alphaBbox(decoded);
  const bw = Math.max(1, maxX - minX + 1);
  const bh = Math.max(1, maxY - minY + 1);
  const nw = Math.max(1, Math.round(bw * (64 / bh)));
  const scaled = new Float32Array(nw * 64);

  for (let sy = 0; sy < 64; sy++) {
    const srcY = minY + Math.min(bh - 1, Math.floor((sy + 0.5) * bh / 64));
    const row = srcY * width;
    for (let sx = 0; sx < nw; sx++) {
      const rx = Math.min(bw - 1, Math.floor((sx + 0.5) * bw / nw));
      const srcX = mirror ? (maxX - rx) : (minX + rx);
      scaled[sy * nw + sx] = alpha[row + srcX] / 255;
    }
  }

  let sumX = 0;
  let sumW = 0;
  for (let y = 10; y < 50; y++) {
    for (let x = 0; x < nw; x++) {
      const a = scaled[y * nw + x];
      if (a > 0.5) { sumX += x * a; sumW += a; }
    }
  }
  const cx = sumW ? sumX / sumW : nw / 2;
  const ox = Math.round(48 - cx);
  const out = new Float32Array(96 * 64);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < nw; x++) {
      const dx = x + ox;
      if (dx >= 0 && dx < 96) out[y * 96 + dx] = scaled[y * nw + x];
    }
  }
  return out;
}

function silhouetteIoU(a, b) {
  let inter = 0;
  let uni = 0;
  for (let i = 0; i < a.length; i++) {
    inter += a[i] < b[i] ? a[i] : b[i];
    uni += a[i] > b[i] ? a[i] : b[i];
  }
  return uni ? inter / uni : 0;
}

const alphaCache = new Map();
function getDecodedAlpha(relPath) {
  if (!alphaCache.has(relPath)) {
    alphaCache.set(relPath, decodeWebpAlpha(fs.readFileSync(path.join(ROOT, relPath))));
  }
  return alphaCache.get(relPath);
}

test('sprite facing: all 104 Shonen & Cyber sprites + artbook avatars/lineups exist, are valid WebP, and match right-facing manifest', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const actualSprites = [...listCharacterSprites(), ...listTrackedArtbookFacingAssets()];

  // 1. Every tracked sprite/avatar/lineup on disk must be in the manifest with facing === 'right' and matching hash
  for (const rel of actualSprites) {
    const abs = path.join(ROOT, rel);
    const buf = fs.readFileSync(abs);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${rel} is not a valid RIFF container`);
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `${rel} is not a valid WebP file`);

    const entry = manifest[rel];
    assert.ok(
      entry,
      `Unaudited sprite "${rel}" found — visually verify it faces RIGHT (1P->2P) and add it to tests/unit/sprite-facing-manifest.json`
    );
    assert.equal(entry.facing, 'right', `${rel} manifest entry must declare facing: "right"`);
    if (/^assets\/(?:shonen|cyber)\/(?:blaze|frost|volt|sylvia|titan|nova)(?:_(?:dmg|ko))?_[mf]\.webp$/.test(rel)) {
      assert.equal(
        entry.pairSymmetry,
        'aligned',
        `${rel} manifest entry must declare pairSymmetry: "aligned" (verified M/F same canonical direction so 1P vs 2P are mirror opposites)`
      );
    }
    assert.equal(
      sha256Short(abs),
      entry.sha256,
      `Sprite "${rel}" changed on disk — visually verify it still faces RIGHT (1P->2P) and update its sha256 in tests/unit/sprite-facing-manifest.json`
    );
  }

  // 2. Every manifest entry must exist on disk (no stale entries)
  for (const rel of Object.keys(manifest)) {
    assert.ok(
      actualSprites.includes(rel),
      `Stale entry "${rel}" in tests/unit/sprite-facing-manifest.json (file no longer exists)`
    );
  }
});

test('sprite facing: every character sprite referenced by js/heroes.js is covered by the verified manifest', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const heroesSrc = fs.readFileSync(path.join(ROOT, 'js/heroes.js'), 'utf8');
  const refs = [...new Set([...heroesSrc.matchAll(/assets\/(?:shonen|cyber)\/[a-z0-9_-]+\.webp/gi)].map(m => m[0]))]
    .filter(rel => !path.basename(rel).startsWith('stage_'));

  assert.ok(refs.length >= 100, `expected >= 100 sprite refs in js/heroes.js, found ${refs.length}`);
  for (const rel of refs) {
    assert.ok(manifest[rel], `js/heroes.js references "${rel}" which is missing from sprite-facing-manifest.json`);
  }
});

test('sprite facing: artbook.html and artbook-shonen.html use canonical right-facing game sprites directly (no stale live_* or left-facing final duplicates)', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const artbookDir = path.join(ROOT, 'assets/artbook');
  const staleLiveFiles = fs.readdirSync(artbookDir).filter(n => n.startsWith('live_') && n.endsWith('.webp'));
  assert.deepEqual(
    staleLiveFiles,
    [],
    `Found ${staleLiveFiles.length} duplicate assets/artbook/live_*.webp files — artbook.html must read canonical assets/cyber/*.webp directly`
  );

  for (const [htmlFile, expectedPrefix] of [
    ['artbook.html', 'assets/cyber/'],
    ['artbook-shonen.html', 'assets/shonen/']
  ]) {
    const html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
    assert.equal(
      html.includes('assets/artbook/live_'),
      false,
      `${htmlFile} must not reference stale assets/artbook/live_* duplicates`
    );

    // Every final: true evolution card must point directly to a manifest-verified canonical sprite
    const finalMatches = [...html.matchAll(/\{\s*img:\s*'([^']+)'[^}]*final:\s*true/g)];
    assert.ok(finalMatches.length >= 10, `expected >= 10 final: true cards in ${htmlFile}, found ${finalMatches.length}`);
    for (const m of finalMatches) {
      const imgPath = m[1];
      assert.ok(
        imgPath.startsWith(expectedPrefix),
        `${htmlFile} final card "${imgPath}" must point directly to canonical ${expectedPrefix}* (prevents left-facing duplicate drift)`
      );
      assert.ok(
        manifest[imgPath] && manifest[imgPath].facing === 'right',
        `${htmlFile} final card "${imgPath}" must be right-facing in sprite-facing-manifest.json`
      );
    }

    // Every roster avatar referenced by the artbook must exist in the verified manifest
    const avatarMatches = [...html.matchAll(/src="(assets\/artbook(?:-shonen)?\/avatar_[a-z0-9_]+\.webp)"/g)];
    assert.equal(avatarMatches.length, 6, `expected 6 roster avatars in ${htmlFile}, found ${avatarMatches.length}`);
    for (const m of avatarMatches) {
      assert.ok(
        manifest[m[1]] && manifest[m[1]].facing === 'right',
        `${htmlFile} roster avatar "${m[1]}" must be verified right-facing in sprite-facing-manifest.json`
      );
    }

    // Every stage lineup composite referenced by the artbook must be verified right-facing
    const stageLineupRefs = [...new Set([...html.matchAll(/assets\/artbook(?:-shonen)?\/stage_all[a-z0-9_]+\.webp/g)].map(m => m[0]))];
    assert.equal(stageLineupRefs.length, 2, `expected 2 stage_all* lineup refs in ${htmlFile}, found ${stageLineupRefs.length}`);
    for (const rel of stageLineupRefs) {
      assert.ok(
        manifest[rel] && manifest[rel].facing === 'right',
        `${htmlFile} stage lineup "${rel}" must be verified right-facing in sprite-facing-manifest.json`
      );
    }

    // Every concrete assets/*.webp path referenced in the artbook must exist on disk
    const staticWebpRefs = [...new Set([...html.matchAll(/assets\/[a-z0-9_/-]+\.webp/gi)].map(m => m[0]))];
    for (const rel of staticWebpRefs) {
      assert.ok(
        fs.existsSync(path.join(ROOT, rel)),
        `${htmlFile} references missing asset "${rel}"`
      );
    }
  }
});

test('sprite pixels: all Shonen & Cyber sprites match canonical WebP dimensions and alpha transparency specs', () => {
  for (const rel of listCharacterSprites()) {
    const info = readWebpInfo(fs.readFileSync(path.join(ROOT, rel)));
    const isCutin = rel.includes('cutin');
    const isKo = rel.includes('_ko');
    const isMtwSquare = /^assets\/shonen\/mtw_.+\.webp$/.test(rel);
    const expected = isCutin
      ? (rel.startsWith('assets/shonen/') ? '768x432' : '960x540')
      : (isMtwSquare ? '256x256' : (isKo ? '540x420' : '450x600'));
    assert.equal(`${info.width}x${info.height}`, expected, `${rel} must be ${expected}`);
    if (!isCutin) {
      assert.equal(info.hasAlpha, true, `${rel} battle sprite must have an alpha channel`);
    }
  }
});

test('sprite pixels: M/F horizontal silhouette symmetry across Shonen & Cyber pairs (1P vs 2P mirror opposites)', () => {
  const pairs = [];
  for (const h of ['blaze', 'frost', 'volt', 'sylvia', 'titan', 'nova']) {
    for (const st of ['', '_dmg', '_ko']) {
      // Shonen volt_ko M/F sit front-splayed with asymmetric detached top-right puff vs top-left ponytail;
      // their right-facing polarity is locked explicitly by the Shonen KO canonical template test below.
      if (h === 'volt' && st === '_ko') continue;
      pairs.push([`assets/shonen/${h}${st}_m.webp`, `assets/shonen/${h}${st}_f.webp`]);
    }
  }
  for (const h of ['frost', 'volt', 'sylvia', 'titan', 'nova']) {
    pairs.push([`assets/cyber/${h}_m.webp`, `assets/cyber/${h}_f.webp`]);
    pairs.push([`assets/cyber/${h}_ko_m.webp`, `assets/cyber/${h}_ko_f.webp`]);
  }
  for (const h of ['blaze', 'volt', 'sylvia', 'titan', 'nova']) {
    pairs.push([`assets/cyber/${h}_dmg_m.webp`, `assets/cyber/${h}_dmg_f.webp`]);
  }
  pairs.push(['assets/cyber/blaze_ko_m.webp', 'assets/cyber/blaze_ko_f.webp']);

  const violations = [];
  for (const [mRel, fRel] of pairs) {
    const vm = toAlignedSilhouette(getDecodedAlpha(mRel), false);
    const same = silhouetteIoU(vm, toAlignedSilhouette(getDecodedAlpha(fRel), false));
    const flipped = silhouetteIoU(vm, toAlignedSilhouette(getDecodedAlpha(fRel), true));
    if (flipped > same) {
      violations.push(`${fRel} is horizontally mirrored relative to ${mRel} (same=${same.toFixed(3)}, flipped=${flipped.toFixed(3)})`);
    }
  }
  assert.deepEqual(
    violations,
    [],
    `Backwards M/F sprites break 1P vs 2P mirror symmetry:\n  - ${violations.join('\n  - ')}`
  );

  // Positive control: prove the detector catches an artificially mirrored sprite
  const frostM = toAlignedSilhouette(getDecodedAlpha('assets/shonen/frost_m.webp'), false);
  const brokenFrostF = getDecodedAlpha('assets/shonen/frost_f.webp');
  const mirroredSame = silhouetteIoU(frostM, toAlignedSilhouette(brokenFrostF, true));
  const mirroredFixed = silhouetteIoU(frostM, toAlignedSilhouette(brokenFrostF, false));
  assert.ok(mirroredFixed > mirroredSame, 'symmetry detector positive control must flag a mirrored sprite');
});

test('sprite pixels: all 12 Shonen humanoid KO sprites match canonical right-facing sitting orientation (prevents 2P facing flip on defeat)', () => {
  const canonicalRightKo = toAlignedSilhouette(getDecodedAlpha('assets/shonen/frost_ko_f.webp'), false);
  const violations = [];
  for (const h of ['blaze', 'frost', 'volt', 'sylvia', 'titan', 'nova']) {
    for (const g of ['m', 'f']) {
      const rel = `assets/shonen/${h}_ko_${g}.webp`;
      const dec = getDecodedAlpha(rel);
      const same = silhouetteIoU(canonicalRightKo, toAlignedSilhouette(dec, false));
      const flipped = silhouetteIoU(canonicalRightKo, toAlignedSilhouette(dec, true));
      if (flipped >= same) {
        violations.push(`${rel} faces LEFT instead of RIGHT (same=${same.toFixed(3)}, flipped=${flipped.toFixed(3)})`);
      }
    }
  }
  assert.deepEqual(
    violations,
    [],
    `Left-facing Shonen KO sprites cause 2P to flip right upon defeat:\n  - ${violations.join('\n  - ')}`
  );

  // Positive control: prove mirroring any of the 3 previously inverted KO sprites immediately fails the check
  for (const rel of ['assets/shonen/nova_ko_m.webp', 'assets/shonen/nova_ko_f.webp', 'assets/shonen/volt_ko_m.webp']) {
    const dec = getDecodedAlpha(rel);
    const same = silhouetteIoU(canonicalRightKo, toAlignedSilhouette(dec, false));
    const flipped = silhouetteIoU(canonicalRightKo, toAlignedSilhouette(dec, true));
    assert.ok(same > flipped, `positive control failed for ${rel}`);
  }
});

test('sprite pixels: Stand -> DMG continuity (zero vertical feet jump & Shonen right-facing orientation lock)', () => {
  const shonenFeetYs = [];
  for (const style of ['shonen', 'cyber']) {
    const pairs = [];
    for (const h of ['blaze', 'frost', 'volt', 'sylvia', 'titan', 'nova']) {
      for (const g of ['m', 'f']) {
        pairs.push([`assets/${style}/${h}_${g}.webp`, `assets/${style}/${h}_dmg_${g}.webp`, true]);
      }
    }
    pairs.push(
      style === 'shonen'
        ? ['assets/shonen/omega_m.webp', 'assets/shonen/omega_dmg_m.webp', false]
        : ['assets/cyber/mecha_stand.webp', 'assets/cyber/mecha_dmg.webp', false]
    );
    if (style === 'shonen') {
      pairs.push(['assets/shonen/oni_boss_m.webp', 'assets/shonen/oni_boss_dmg_m.webp', false]);
    }

    for (const [standRel, dmgRel, isHumanoid] of pairs) {
      const standDec = getDecodedAlpha(standRel);
      const dmgDec = getDecodedAlpha(dmgRel);
      const sb = alphaBbox(standDec);
      const db = alphaBbox(dmgDec);
      assert.ok(
        Math.abs(sb.maxY - db.maxY) <= 4,
        `${standRel} -> ${dmgRel} feet ground line jumped vertically (${sb.maxY} -> ${db.maxY})`
      );
      if (style === 'shonen') {
        if (isHumanoid) shonenFeetYs.push(sb.maxY, db.maxY);
        const sv = toAlignedSilhouette(standDec, false);
        const same = silhouetteIoU(sv, toAlignedSilhouette(dmgDec, false));
        const flipped = silhouetteIoU(sv, toAlignedSilhouette(dmgDec, true));
        assert.ok(
          same > flipped + 0.1,
          `${dmgRel} flipped orientation relative to ${standRel} (same=${same.toFixed(3)}, flipped=${flipped.toFixed(3)})`
        );
      }
    }
  }

  const minFeet = Math.min(...shonenFeetYs);
  const maxFeet = Math.max(...shonenFeetYs);
  assert.ok(
    maxFeet - minFeet <= 4,
    `Shonen humanoid Stand/DMG feet ground line drift too wide: ${minFeet}..${maxFeet}`
  );
});
