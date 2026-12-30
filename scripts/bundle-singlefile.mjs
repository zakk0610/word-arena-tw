#!/usr/bin/env node
/**
 * Zero-dependency single-file offline HTML bundler for Word Arena TW.
 * Bundles index.html + modular css/*.css (@import) + modular js/*.js ES modules
 * (including cyclic live function bindings & barrel re-exports) into a single
 * self-contained HTML file that runs directly over file:// without a server.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const DEFAULT_OUT = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4f5dae52-1d7d-4539-9347-399ca3dea44d/word_arena_tw.html';
const outPath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_OUT;

// Load order for all modular JS files
const MODULE_ORDER = [
  './ui-icons.js',
  './heroes.js',
  './wordbank-naiji.js',
  './wordbanks.js',
  './distractors.js',
  './stages.js',
  './endless-meta.js',
  './state.js',
  './audio.js',
  './vfx.js',
  './ui-core.js',
  './ui-home.js',
  './ui-setup.js',
  './ui-teacher.js',
  './ui.js',
  './battle-timers.js',
  './battle-questions.js',
  './battle-combat.js',
  './battle-hud.js',
  './battle.js',
  './app.js'
];

const ORDER_INDEX = new Map(MODULE_ORDER.map((id, i) => [id, i]));

function resolveCssImports(entryFile) {
  const dir = path.dirname(entryFile);
  const raw = fs.readFileSync(entryFile, 'utf8');
  return raw.replace(/@import\s+(?:url\()?['"]([^'"]+)['"]\)?;\s*/g, (_, relPath) => {
    const abs = path.resolve(dir, relPath);
    return `/* === ${relPath} === */\n${resolveCssImports(abs)}\n`;
  });
}

function transformModule(relId, code) {
  const myIdx = ORDER_INDEX.get(relId);
  const exportedNames = [];
  const reExportFrom = [];

  // 1. Rewrite static ESM imports: import { a, b as c } from './foo.js';
  //    If the target module loads AFTER relId (cyclic function import), emit a
  //    lazy forwarding wrapper so calling the function after init always resolves!
  let body = code.replace(
    /^import\s*\{([\s\S]*?)\}\s*from\s*['"](\.\/[^'"]+)['"];?\s*$/gm,
    (_, specifiers, fromMod) => {
      const targetIdx = ORDER_INDEX.get(fromMod);
      const isForward = targetIdx !== undefined && targetIdx >= myIdx;
      const parts = specifiers
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .map(part => {
          const m = part.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
          return m ? { orig: m[1], local: m[2] } : { orig: part, local: part };
        });

      if (isForward) {
        return parts
          .map(p => `const ${p.local} = (...__a) => __mod[${JSON.stringify(fromMod)}][${JSON.stringify(p.orig)}](...__a);`)
          .join('\n');
      }
      const mapped = parts.map(p => (p.orig === p.local ? p.orig : `${p.orig}: ${p.local}`)).join(', ');
      return `const { ${mapped} } = __mod[${JSON.stringify(fromMod)}];`;
    }
  );

  // 2. Rewrite barrel re-exports: export * from './sub.js';
  body = body.replace(
    /^export\s*\*\s*from\s*['"](\.\/[^'"]+)['"];?\s*$/gm,
    (_, fromMod) => {
      reExportFrom.push(fromMod);
      return `Object.assign(__exp, __mod[${JSON.stringify(fromMod)}]);`;
    }
  );

  // 3. Strip `export ` prefixes and record exported identifiers
  body = body.replace(
    /^export\s+(const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm,
    (_, kind, name) => {
      exportedNames.push(name);
      return `${kind} ${name}`;
    }
  );

  const exportAssign = exportedNames.length
    ? `    Object.assign(__exp, { ${exportedNames.join(', ')} });`
    : '';
  return `  /* ---- MODULE: ${relId} ---- */
  (function (__exp) {
${body}
${exportAssign}
  })(__mod[${JSON.stringify(relId)}]);`;
}

function bundle() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = resolveCssImports(path.join(ROOT, 'css', 'styles.css'));

  const preInit = MODULE_ORDER
    .map(id => `  __mod[${JSON.stringify(id)}] = Object.create(null);`)
    .join('\n');

  const moduleBlocks = MODULE_ORDER.map(relId => {
    const filePath = path.join(ROOT, 'js', relId.slice(2));
    const src = fs.readFileSync(filePath, 'utf8');
    return transformModule(relId, src);
  });

  // Inline local WebP/PNG sprites (deduplicated via shared lookup table) so offline single-file HTML works over file://
  const assetTable = new Map();
  const bodyWithAssets = moduleBlocks.join('\n\n').replace(/(['"])(assets\/(?:cyber|shonen)\/[a-z0-9_-]+\.(?:webp|png))\1/gi, (full, _q, relPath) => {
    const abs = path.join(ROOT, relPath);
    if (!fs.existsSync(abs)) return full;
    if (!assetTable.has(relPath)) {
      const ext = path.extname(relPath).toLowerCase() === '.png' ? 'png' : 'webp';
      const b64 = fs.readFileSync(abs).toString('base64');
      assetTable.set(relPath, `data:image/${ext};base64,${b64}`);
    }
    return `__img[${JSON.stringify(relPath)}]`;
  });

  const imgInit = [...assetTable.entries()]
    .map(([k, v]) => `  __img[${JSON.stringify(k)}] = ${JSON.stringify(v)};`)
    .join('\n');

  const bundledJs = `(function () {
  'use strict';
  const __img = Object.create(null);
${imgInit}
  const __mod = Object.create(null);
${preInit}

${bodyWithAssets}
})();`;

  // Syntax-check the bundled JS immediately before writing!
  new Function(bundledJs);

  const cssLinksRe = /(?:\s*<link\s+rel="stylesheet"\s+href="css\/[^"]+\.css"\s*\/?>)+/;
  const moduleScriptRe = /<script\s+type="module"\s+src="js\/app\.js"><\/script>/;

  const cssMatch = html.match(cssLinksRe);
  if (!cssMatch) {
    throw new Error('Could not find <link rel="stylesheet" href="css/*.css" /> in index.html');
  }
  if (!moduleScriptRe.test(html)) {
    throw new Error('Could not find <script type="module" src="js/app.js"></script> in index.html');
  }

  const linkedCss = [...cssMatch[0].matchAll(/href="(css\/[^"]+\.css)"/g)]
    .map(m => `/* === ${m[1]} === */\n${resolveCssImports(path.join(ROOT, m[1]))}`)
    .join('\n');

  const outHtml = html
    .replace(cssLinksRe, () => `\n  <style>\n${linkedCss || css}\n  </style>`)
    .replace(moduleScriptRe, () => `<script>\n${bundledJs}\n  </script>`);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, outHtml, 'utf8');

  const kb = (Buffer.byteLength(outHtml, 'utf8') / 1024).toFixed(1);
  console.log(`Bundled offline single-file HTML -> ${outPath} (${kb} KB, ${outHtml.split('\n').length} lines)`);
}

bundle();
