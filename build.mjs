import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyHtml(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function minifyJsSafe(js) {
  let out = '';
  let i = 0;
  const n = js.length;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let lastNonSpace = '';

  while (i < n) {
    const ch = js[i];
    const next = js[i + 1];

    if (!inSingle && !inDouble && !inTemplate) {
      // Strip // line comments
      if (ch === '/' && next === '/') {
        while (i < n && js[i] !== '\n') i++;
        continue;
      }
      // Strip /* block comments */
      if (ch === '/' && next === '*') {
        i += 2;
        while (i < n && !(js[i] === '*' && js[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
      // Collapse whitespace
      if (/\s/.test(ch)) {
        while (i < n && /\s/.test(js[i])) i++;
        const nextChar = js[i] || '';
        const needSpace =
          /[a-zA-Z0-9_$]/.test(lastNonSpace) && /[a-zA-Z0-9_$]/.test(nextChar);
        if (needSpace) out += ' ';
        continue;
      }
    }

    if (ch === '\\' && (inSingle || inDouble || inTemplate)) {
      out += ch + (next || '');
      i += 2;
      continue;
    }

    if (ch === "'" && !inDouble && !inTemplate) inSingle = !inSingle;
    else if (ch === '"' && !inSingle && !inTemplate) inDouble = !inDouble;
    else if (ch === '`' && !inSingle && !inDouble) inTemplate = !inTemplate;

    out += ch;
    if (!/\s/.test(ch)) lastNonSpace = ch;
    i++;
  }
  return out.trim();
}

function collectReferencedImages(html, css) {
  const refs = new Set();
  const htmlRe = /assets\/images\/([a-zA-Z0-9._-]+)/g;
  const cssRe = /images\/([a-zA-Z0-9._-]+)/g;
  let m;
  while ((m = htmlRe.exec(html)) !== null) refs.add(m[1]);
  while ((m = cssRe.exec(css)) !== null) refs.add(m[1]);
  return [...refs];
}

// Clean & recreate dist/
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets', 'images'), { recursive: true });

const rawHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const rawCss = fs.readFileSync(path.join(ROOT, 'assets', 'styles.css'), 'utf8');
const rawJs = fs.readFileSync(path.join(ROOT, 'assets', 'main.js'), 'utf8');

const minHtml = minifyHtml(rawHtml);
const minCss = minifyCss(rawCss);
const minJs = minifyJsSafe(rawJs);

fs.writeFileSync(path.join(DIST, 'index.html'), minHtml, 'utf8');
fs.writeFileSync(path.join(DIST, 'assets', 'styles.css'), minCss, 'utf8');
fs.writeFileSync(path.join(DIST, 'assets', 'main.js'), minJs, 'utf8');

// Verify minified JS syntax
execFileSync('node', ['--check', path.join(DIST, 'assets', 'main.js')]);

// Copy only referenced production images
const usedImages = collectReferencedImages(rawHtml, rawCss);
let totalImgBytes = 0;
for (const file of usedImages) {
  const src = path.join(ROOT, 'assets', 'images', file);
  const dst = path.join(DIST, 'assets', 'images', file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    totalImgBytes += fs.statSync(dst).size;
  }
}

console.log('Production build complete -> dist/');
console.log(`  index.html:      ${(rawHtml.length / 1024).toFixed(1)}KB -> ${(minHtml.length / 1024).toFixed(1)}KB`);
console.log(`  assets/styles.css: ${(rawCss.length / 1024).toFixed(1)}KB -> ${(minCss.length / 1024).toFixed(1)}KB`);
console.log(`  assets/main.js:    ${(rawJs.length / 1024).toFixed(1)}KB -> ${(minJs.length / 1024).toFixed(1)}KB`);
console.log(`  assets/images/:  ${usedImages.length} active files (${(totalImgBytes / 1024).toFixed(1)}KB total)`);

