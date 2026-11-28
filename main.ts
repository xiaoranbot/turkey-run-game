// Gobble Dash hand-in for turkey-run-game-01 (Node 22, standard library
// only). It assembles the entry in /output: the static game/ folder, the
// screenshots/ folder, and dossier.json — the summary the judge reads —
// built with the kit's vendored library. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice and must write the same bytes both times, so
// everything below is deterministic: fixed file order, no timestamps.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The caps the gate scores against (reference/gate.json): only
// text_max_bytes shapes the dossier's bytes; the rest refuse an entry
// the scorer would refuse outright.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

function fail(message) {
  throw new Error('gobble-dash hand-in: ' + message);
}

function copyTree(src, dest) {
  let files = 0;
  let bytes = 0;
  mkdirSync(dest, { recursive: true });
  const entries = readdirSync(src, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      const sub = copyTree(from, to);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      const data = readFileSync(from);
      writeFileSync(to, data);
      files += 1;
      bytes += data.length;
    } else {
      fail('unsupported entry under ' + from + ' (only files and directories)');
    }
  }
  return { files, bytes };
}

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(path));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

function main() {
  const gameDir = join(rootDir, 'game');
  const shotsDir = join(rootDir, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    fail('game/index.html is missing — the game cannot open');
  }
  if (!existsSync(shotsDir)) fail('screenshots/ is missing — 3 or 4 screenshots are required');
  const shots = listFiles(shotsDir).filter((p) => !p.split('/').pop().startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    fail('screenshots/ holds ' + shots.length + ' images, need 3 or 4');
  }
  for (const shot of shots) {
    if (statSync(shot).size > DOSSIER_CAPS.screenshots.max_bytes) {
      fail('screenshot over 256 KiB: ' + shot);
    }
  }

  mkdirSync(outDir, { recursive: true });
  const gameCopied = copyTree(gameDir, join(outDir, 'game'));
  const shotsCopied = copyTree(shotsDir, join(outDir, 'screenshots'));

  const dossier = buildDossier(outDir, DOSSIER_CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  console.log('game/: ' + gameCopied.files + ' files, ' + gameCopied.bytes + ' bytes');
  console.log('screenshots/: ' + shotsCopied.files + ' files, ' + shotsCopied.bytes + ' bytes');
  console.log('dossier.json: ' + dossier.length + ' bytes');
  console.log('hand-in written to ' + outDir);
}

main();
