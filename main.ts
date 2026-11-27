// DoorBuster — hand-in program for black-friday-deal-finder-01 (Node 22, standard library only).
//
// The product is the static site in app/: plain files a browser opens at app/index.html, no build
// step, no network request at runtime. Its deals live in app/data.js, each one found and checked
// against a live store or deals source on 27 Nov 2026, with the store link, sale price, usual
// price, check time and source recorded next to it.
//
// This program delivers the entry: it copies app/ and screenshots/ into the output directory and
// writes dossier.json there with the vendored make.fun library, byte for byte the way the scorer's
// own copy writes it. vendor/makefun-frontend.ts is the kit's file, left unchanged on purpose.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader's container MAKEFUN_OUTPUT_DIR is unset and /output is used.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(target, { recursive: true });
cpSync(join(root, 'app'), join(target, 'app'), { recursive: true });
mkdirSync(join(target, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(target, 'screenshots'), { recursive: true });
}

// The caps are the scorer's own (reference/gate.json): at most 4 screenshots of at most 256 KiB
// each, at most 993 files and 16 MiB under app/, and the dossier's source outline is shaped by
// text_max_bytes alone. Passing the same numbers keeps a local run honest about what the scorer
// would refuse.
const dossier = buildDossier(target, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(target, 'dossier.json'), dossier);
