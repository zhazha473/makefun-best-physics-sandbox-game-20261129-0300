// SCRAPYARD SKYLINE — the entry program (Node 22, standard library only).
//
// What it does: copies this repository's game/ and screenshots/ into the
// output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// /output/dossier.json with buildDossier from the kit's vendored library.
// The program runs twice and both runs must write identical bytes.
//
// Run it locally like this:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for a game entry: text budget, at most 4 screenshots
// of at most 256 KiB each, at most 993 game files / 48 MiB, paths <= 1000 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn() {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
  let dossier;
  try {
    dossier = buildDossier(outputDir, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shotCount = readdirSync(join(outputDir, 'screenshots')).length;
  const gameBytes = statSync(join(outputDir, 'game', 'index.html')).size;
  console.log(`main.ts: wrote ${outputDir}/dossier.json (${dossier.length} bytes, ${shotCount} screenshots, game/index.html ${gameBytes} bytes)`);
}

handIn();
