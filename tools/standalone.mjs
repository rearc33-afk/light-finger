// Optional: packs the whole game into one HTML file you can double-click.
// Usage: npm install && npm run standalone [output.html]   (GitHub Pages does not need this.)
import { build } from 'esbuild';
import { readFileSync as rd, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2] || root + 'lightfinger-standalone.html', safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const js = (await build({ entryPoints: [root + 'src/main.js'], bundle: true, minify: true, format: 'esm', write: false })).outputFiles[0].text;
const css = rd(root + 'style.css', 'utf8').replace(/url\((vendor\/fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${rd(root + f).toString('base64')})`);
writeFileSync(out, rd(root + 'index.html', 'utf8').replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`).replace('<script type="module" src="src/main.js"></script>', () => `<script>${safe(rd(root + 'vendor/supabase.js', 'utf8'))}</script>\n<script type="module">${safe(js)}</script>`));
console.log('Wrote', out);
