#!/usr/bin/env node
/**
 * Zero-dependency single-file offline HTML bundler for Word Arena TW.
 * Bundles index.html + css/styles.css + js/*.js ES modules into a single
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

// Topological order (guaranteed zero circular dependencies)
const MODULE_ORDER = [
  './heroes.js',
  './wordbanks.js',
  './stages.js',
  './state.js',
  './audio.js',
  './vfx.js',
  './ui.js',
  './battle.js',
  './app.js'
];

function transformModule(relId, code) {
  const exportedNames = [];

  // 1. Rewrite static ESM imports: import { a, b as c } from './foo.js';
  let body = code.replace(
    /^import\s*\{([\s\S]*?)\}\s*from\s*['"](\.\/[^'"]+)['"];?\s*$/gm,
    (_, specifiers, fromMod) => {
      const mapped = specifiers
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .map(part => {
          const m = part.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
          return m ? `${m[1]}: ${m[2]}` : part;
        })
        .join(', ');
      return `const { ${mapped} } = __mod[${JSON.stringify(fromMod)}];`;
    }
  );

  // 2. Strip `export ` prefixes and record exported identifiers
  body = body.replace(
    /^export\s+(const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm,
    (_, kind, name) => {
      exportedNames.push(name);
      return `${kind} ${name}`;
    }
  );

  const exportObj = exportedNames.join(', ');
  return `  /* ---- MODULE: ${relId} ---- */
  __mod[${JSON.stringify(relId)}] = (function () {
${body}
    return { ${exportObj} };
  })();`;
}

function bundle() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'css', 'styles.css'), 'utf8');

  const moduleBlocks = MODULE_ORDER.map(relId => {
    const filePath = path.join(ROOT, 'js', relId.slice(2));
    const src = fs.readFileSync(filePath, 'utf8');
    return transformModule(relId, src);
  });

  let bundledJs = `(function () {
  'use strict';
  const __mod = Object.create(null);

${moduleBlocks.join('\n\n')}
})();`;

  // Inline local WebP/PNG sprites so the single-file offline HTML works 100% standalone over file://
  bundledJs = bundledJs.replace(/(['"])(assets\/cyber\/[a-z0-9_-]+\.(?:webp|png))\1/gi, (full, q, relPath) => {
    const abs = path.join(ROOT, relPath);
    if (!fs.existsSync(abs)) return full;
    const ext = path.extname(relPath).toLowerCase() === '.png' ? 'png' : 'webp';
    const b64 = fs.readFileSync(abs).toString('base64');
    return `${q}data:image/${ext};base64,${b64}${q}`;
  });

  // Syntax-check the bundled JS immediately before writing!
  new Function(bundledJs);

  const cssLinkRe = /<link\s+rel="stylesheet"\s+href="css\/styles\.css"\s*\/?>/;
  const moduleScriptRe = /<script\s+type="module"\s+src="js\/app\.js"><\/script>/;

  if (!cssLinkRe.test(html)) {
    throw new Error('Could not find <link rel="stylesheet" href="css/styles.css" /> in index.html');
  }
  if (!moduleScriptRe.test(html)) {
    throw new Error('Could not find <script type="module" src="js/app.js"></script> in index.html');
  }

  const outHtml = html
    .replace(cssLinkRe, () => `<style>\n${css}\n  </style>`)
    .replace(moduleScriptRe, () => `<script>\n${bundledJs}\n  </script>`);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, outHtml, 'utf8');

  const kb = (Buffer.byteLength(outHtml, 'utf8') / 1024).toFixed(1);
  console.log(`Bundled offline single-file HTML -> ${outPath} (${kb} KB, ${outHtml.split('\n').length} lines)`);
}

bundle();
