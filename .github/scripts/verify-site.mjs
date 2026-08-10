// Pre-deploy gate for the comic site.
//
// Catches the two failure modes that have actually bitten this project:
//   1. app.js declares pages whose image files are not in the repo. This is how
//      `ancient-wars/kalinga-ashoka` ended up live-but-untracked: the book was
//      referenced with 26 pages while its folder was missing entirely, so a
//      full redeploy would have silently dropped it.
//   2. The published site outgrows the GitHub Pages 1 GB hard limit.
//
// Usage: node .github/scripts/verify-site.mjs <siteDir>

import fs from 'node:fs';
import path from 'node:path';

const siteDir = process.argv[2] ?? 'site';
const PAGES_LIMIT_BYTES = 1024 ** 3; // GitHub Pages hard limit: 1 GB
const WARN_RATIO = 0.85;

function loadLibrary(appJsPath) {
  const src = fs.readFileSync(appJsPath, 'utf8');
  const match = src.match(/const LIBRARY = \{[\s\S]*?\n\};/);
  if (!match) throw new Error('Could not locate the LIBRARY literal in app.js');

  const pad = (v) => String(v).padStart(2, '0');
  const IMAGE_EXTENSION = 'jpg';
  const pagePaths = (folder, count, series = 'seven-wonders') =>
    Array.from(
      { length: count },
      (_, i) => `./assets/${series}/${folder}/page-${pad(i + 1)}.${IMAGE_EXTENSION}`,
    );
  const pagesWithCover = (cover, folder, count, series = 'seven-wonders') => [
    cover,
    ...pagePaths(folder, count, series),
  ];
  const PDF_SITE = 'https://alanjiao1988.github.io/comic-pdf/';
  const pdfUrl = (series, book) => `${PDF_SITE}pdf/${series}/${book}.pdf`;

  const body = match[0].replace(/^const LIBRARY = /, '').replace(/;$/, '');
  // eslint-disable-next-line no-eval
  return eval(`(${body})`);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const errors = [];
const warnings = [];

const library = loadLibrary(path.join(siteDir, 'app.js'));

// --- 1. every referenced file must exist ------------------------------------
// PDFs are hosted separately (Alanjiao1988/comic-pdf) to stay under the Pages
// 1 GB cap, so book.pdf is an absolute URL rather than a repo path. We cannot
// check the bytes from here, but we can enforce the canonical shape so a typo
// in a series/book slug is still caught.
const PDF_BASE = 'https://alanjiao1988.github.io/comic-pdf/pdf/';
const referenced = new Set();
for (const series of library.series) {
  for (const book of series.books) {
    if (book.pdf) {
      const expected = `${PDF_BASE}${series.id}/${book.id}.pdf`;
      if (book.pdf !== expected) {
        errors.push(`${series.id}/${book.id}: pdf URL is "${book.pdf}", expected "${expected}"`);
      }
    }
    for (const ref of [...(book.pages ?? []), book.cover].filter(Boolean)) {
      referenced.add(path.normalize(ref.replace(/^\.\//, '')));
    }
  }
}

const manifest = JSON.parse(
  fs.readFileSync(path.join(siteDir, 'manifest.webmanifest'), 'utf8'),
);
for (const icon of manifest.icons ?? []) {
  referenced.add(path.normalize(icon.src.replace(/^\.\//, '')));
}

const missing = [...referenced].filter((rel) => !fs.existsSync(path.join(siteDir, rel)));

// --- 2. no orphaned media ---------------------------------------------------
const media = walk(path.join(siteDir, 'assets')).filter((f) => /\.(jpg|png|pdf)$/i.test(f));
const orphans = media.filter((f) => !referenced.has(path.relative(siteDir, f)));

// --- 3. page counts must match what is on disk ------------------------------
for (const series of library.series) {
  for (const book of series.books) {
    const declared = (book.pages?.length ?? 0) - 1; // pages[0] is the cover
    const dir = path.join(siteDir, 'assets', series.id, book.id);
    if (!fs.existsSync(dir)) continue;
    const actual = fs.readdirSync(dir).filter((n) => /^page-\d+\.jpg$/.test(n)).length;
    if (declared !== actual) {
      errors.push(
        `${series.id}/${book.id}: app.js declares ${declared} pages but ${actual} page-NN.jpg exist on disk`,
      );
    }
  }
}

// --- 4. GitHub Pages size ceiling -------------------------------------------
const totalBytes = walk(siteDir).reduce((sum, f) => sum + fs.statSync(f).size, 0);
const totalMb = totalBytes / 1024 ** 2;
const usedPct = (totalBytes / PAGES_LIMIT_BYTES) * 100;

if (totalBytes > PAGES_LIMIT_BYTES) {
  errors.push(
    `site/ is ${totalMb.toFixed(0)} MB, over the GitHub Pages 1 GB hard limit. Move to a host without this ceiling (see README "长期有效性").`,
  );
} else if (totalBytes > PAGES_LIMIT_BYTES * WARN_RATIO) {
  warnings.push(
    `site/ is ${totalMb.toFixed(0)} MB — ${usedPct.toFixed(0)}% of the GitHub Pages 1 GB limit. Plan the next host before it fills.`,
  );
}

for (const rel of missing) errors.push(`referenced but missing from the repo: ${rel}`);
for (const f of orphans) warnings.push(`on disk but never referenced: ${path.relative(siteDir, f)}`);

// --- report -----------------------------------------------------------------
const books = library.series.reduce((n, s) => n + s.books.length, 0);
console.log(
  `series: ${library.series.length}  books: ${books}  referenced files: ${referenced.size}  site: ${totalMb.toFixed(0)} MB (${usedPct.toFixed(0)}% of Pages limit)`,
);

for (const w of warnings) console.log(`::warning::${w}`);
for (const e of errors) console.log(`::error::${e}`);

if (errors.length) {
  console.error(`\nFAILED: ${errors.length} problem(s) would ship a broken site.`);
  process.exit(1);
}
console.log('\nOK: every referenced asset is present and the site fits in the Pages limit.');
