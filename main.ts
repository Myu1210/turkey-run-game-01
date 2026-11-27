// Gobble Run entry point: copies game/ and screenshots/ into /output and
// writes /output/dossier.json from the vendored make.fun library.
// Run with: node main.ts   (Node 22+, no flags, no build, no install)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = '/output';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), `${out}/game`, { recursive: true });
cpSync(join(here, 'screenshots'), `${out}/screenshots`, { recursive: true });
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(`${out}/dossier.json`, dossier);
console.log(`wrote ${out}/dossier.json (${dossier.length} bytes)`);
