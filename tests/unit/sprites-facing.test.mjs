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
