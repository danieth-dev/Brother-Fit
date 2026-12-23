/* Copia solo la app web (igual que .github/workflows/deploy.yml) a www/ para Capacitor. */
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'www');
const ENTRIES = [
  'index.html',
  'privacidad.html',
  'manifest.webmanifest',
  'sw.js',
  '.nojekyll',
  'css',
  'js',
  'fonts',
  'icons',
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const entry of ENTRIES) {
  const src = resolve(ROOT, entry);
  if (!existsSync(src)) continue;
  cpSync(src, resolve(OUT, entry), { recursive: true });
}
