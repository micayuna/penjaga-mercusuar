// PENJAGA MERCUSUAR — entri make.fun best-open-world-game.
// Program ini menyalin game/ dan screenshots/ ke folder output, lalu menulis
// dossier.json (ringkasan yang dibaca juri) dengan library vendor make.fun.
// Jalankan lokal:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Mainkan lokal:   cd game && python3 -m http.server 8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps persis gerbang server make.fun: teks dossier maks 163.840 byte,
// screenshot maks 4 file masing-masing maks 262.144 byte (256 KiB).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json tertulis ke', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Dossier ditolak gerbang:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
