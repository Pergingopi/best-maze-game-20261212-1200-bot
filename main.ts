// LANTERN DEPTHS — make.fun entrypoint (Node 22+, standard library only).
//
// The game is the static site in game/ (index.html + ES modules, fully offline).
// This program hands it in: it copies game/ and screenshots/ beside this file into
// the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json there with the vendored make.fun library.
//
// Local check:  MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
// Play locally: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's limits: dossier text budget, at most 4 screenshots of
// at most 256 KiB each, and generous bounds on the game tree itself.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

try {
  copyEntry();
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`LANTERN DEPTHS handed in: game/, screenshots/ and dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written — the entry breaks a dossier rule: ${err.message}`);
    console.error('Fix the named file (screenshot count/size, game tree, or index.html) and run again locally.');
  } else {
    console.error(`main.ts: failed before writing dossier.json: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}
