// Generates the PDF library manifest from the reader's LIBRARY definition, so
// the download site and the reader can never disagree about titles or slugs.
//
// Usage: node build-manifest.mjs <path-to-site/app.js> <out.json>

import fs from 'node:fs';

const [, , appJsPath, outPath] = process.argv;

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
const LIBRARY = eval(`(${match[0].replace(/^const LIBRARY = /, '').replace(/;$/, '')})`);

const manifest = {
  generatedFrom: 'Alanjiao1988/comic-webisite site/app.js',
  updatedAt: LIBRARY.updatedAt,
  series: LIBRARY.series.map((s) => ({
    id: s.id,
    title: s.title,
    label: s.label ?? null,
    books: s.books
      .filter((b) => b.pdf)
      .map((b) => ({
        id: b.id,
        title: b.title,
        sequence: b.sequence ?? '',
        summary: b.summary ?? '',
        pages: b.pages.length,
        file: `pdf/${s.id}/${b.id}.pdf`,
      })),
  })),
};

const total = manifest.series.reduce((n, s) => n + s.books.length, 0);
fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`wrote ${outPath}: ${manifest.series.length} series, ${total} books with a PDF`);
