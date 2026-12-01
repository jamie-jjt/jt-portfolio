/**
 * One-off asset fetcher. Downloads the UNMODIFIED variable woff2 files for the
 * typefaces chosen for this redesign into public/fonts/ so the site self-hosts
 * them instead of depending on a third-party CDN at runtime.
 *
 * Licence notes:
 *  - Fontshare / Indian Type Foundry faces ship under the ITF Free Font Licence:
 *    free for commercial use, self-hosting via @font-face explicitly allowed,
 *    modification AND subsetting forbidden. We therefore download the foundry's
 *    own woff2 byte-for-byte and never touch it.
 *  - JetBrains Mono is SIL OFL 1.1. We take Google's own pre-built latin subset
 *    file as served, again without modifying it.
 *
 * Run with: node scripts/fetch-fonts.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = new URL('../public/fonts/', import.meta.url);

const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/** Pulls the @font-face blocks out of a stylesheet into a usable shape. */
function parseFaces(css) {
  return [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(([, body]) => {
    const pick = (prop) => body.match(new RegExp(`${prop}:\\s*([^;]+);`))?.[1]?.trim() ?? '';
    const woff2 = body.match(/url\(['"]?(\S+?\.woff2)['"]?\)/)?.[1] ?? '';
    return {
      weight: pick('font-weight'),
      style: pick('font-style'),
      range: pick('unicode-range'),
      url: woff2.startsWith('//') ? `https:${woff2}` : woff2,
    };
  });
}

async function getText(url) {
  const response = await fetch(url, { headers: { 'user-agent': CHROME_UA } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return response.text();
}

async function download(url, filename) {
  const response = await fetch(url, { headers: { 'user-agent': CHROME_UA } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  await writeFile(new URL(filename, OUT), bytes);
  return bytes.length;
}

/** A Fontshare variable face is the one whose font-weight is a range. */
async function fontshare(slug, wantStyle, filename) {
  const css = await getText(`https://api.fontshare.com/v2/css?f[]=${slug}@variable&display=swap`);
  const face = parseFaces(css).find(
    (f) => f.weight.includes(' ') && f.style === wantStyle && f.url,
  );
  if (!face) throw new Error(`no variable ${wantStyle} face found for ${slug}`);
  const size = await download(face.url, filename);
  return { filename, weight: face.weight, style: face.style, size };
}

/** Google serves one file per unicode-range; we keep the plain latin subset. */
async function google(family, axis, filename) {
  const css = await getText(
    `https://fonts.googleapis.com/css2?family=${family}:wght@${axis}&display=swap`,
  );
  const faces = parseFaces(css).filter((f) => f.url);
  // The latin subset is the last block Google emits and excludes the "ext" ranges.
  const latin = faces.filter((f) => f.range.includes('U+0000') || f.range.includes('U+0041')).pop();
  const face = latin ?? faces.pop();
  if (!face) {
    // Non-fatal: Google occasionally shifts the response shape per user agent,
    // and an already-downloaded file should not be clobbered by a failed run.
    console.warn(`! skipped ${family}: no woff2 face in the API response`);
    return { filename, weight: '-', style: 'skipped', size: 0 };
  }
  const size = await download(face.url, filename);
  return { filename, weight: face.weight, style: face.style, size };
}

await mkdir(OUT, { recursive: true });

const results = [];
// Three families, no decorative italic: emphasis is carried by the weight
// axes of the two sans faces, not by a fourth file.
results.push(await fontshare('switzer', 'normal', 'Switzer-Variable.woff2'));
results.push(await fontshare('satoshi', 'normal', 'Satoshi-Variable.woff2'));
results.push(await google('JetBrains+Mono', '400..600', 'JetBrainsMono-Variable.woff2'));

let total = 0;
for (const r of results) {
  total += r.size;
  console.log(
    `${r.filename.padEnd(34)} ${r.style.padEnd(7)} wght ${r.weight.padEnd(9)} ${(r.size / 1024).toFixed(1)} KB`,
  );
}
console.log(`${''.padEnd(34)} ${'total'.padEnd(7)} ${''.padEnd(14)} ${(total / 1024).toFixed(1)} KB`);
