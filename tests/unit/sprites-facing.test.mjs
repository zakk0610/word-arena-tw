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

function listBattleSprites() {
  const out = [];
  for (const dir of SPRITE_DIRS) {
    const absDir = path.join(ROOT, dir);
    for (const name of fs.readdirSync(absDir).sort()) {
      if (!name.endsWith('.webp') || name.includes('cutin') || name.startsWith('stage_')) continue;
      out.push(`${dir}/${name}`);
    }
  }
  return out;
}

test('sprite facing: all Shonen & Cyber battle sprites exist, are valid WebP, and match right-facing manifest', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const actualSprites = listBattleSprites();

  // 1. Every sprite on disk must be in the manifest with facing === 'right' and matching hash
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

test('sprite facing: every sprite referenced by js/heroes.js is covered by the verified manifest', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const heroesSrc = fs.readFileSync(path.join(ROOT, 'js/heroes.js'), 'utf8');
  const refs = [...new Set([...heroesSrc.matchAll(/assets\/(?:shonen|cyber)\/[a-z0-9_-]+\.webp/gi)].map(m => m[0]))]
    .filter(rel => !rel.includes('cutin') && !path.basename(rel).startsWith('stage_'));

  assert.ok(refs.length >= 70, `expected >= 70 sprite refs in js/heroes.js, found ${refs.length}`);
  for (const rel of refs) {
    assert.ok(manifest[rel], `js/heroes.js references "${rel}" which is missing from sprite-facing-manifest.json`);
  }
});
