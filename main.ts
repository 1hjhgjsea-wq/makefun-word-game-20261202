// Wordspire's hand-in (Node 22, standard library only): the game is this directory's
// game/ folder, plain static files a desktop browser loads offline (game/index.html and
// its ES modules, no library and no network request), and the program hands it in. It
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `python3 -m http.server` inside game/, then open
// http://localhost:8000. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** A screenshot's pixel size, read from its own header bytes. */
interface ImageSize { width: number; height: number }

/**
 * The width and height of a PNG (from its IHDR chunk) or a JPEG (from its first
 * start-of-frame marker), or null when the file is neither. buildDossier checks
 * the magic bytes and the byte cap; the gate also checks the pixel caps, so this
 * catches a too-big or too-small screenshot here, before the dossier is written.
 */
function imageSize(path: string): ImageSize | null {
  const bytes = readFileSync(path);
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 24 && pngMagic.every((b, i) => bytes[i] === b)) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) break;
      const marker = bytes[at + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { at += 2; continue; }
      const length = bytes.readUInt16BE(at + 2);
      if (length < 2 || at + 2 + length > bytes.length) break;
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
        return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
      }
      at += 2 + length;
    }
  }
  return null;
}

/** Refuse with a clear message when a screenshot breaks the gate's pixel caps. */
function checkScreenshotSizes(dir: string): void {
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) return;
  for (const name of readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()) {
    const path = join(shotsDir, name);
    if (!statSync(path).isFile()) continue;
    const size = imageSize(path);
    if (size === null) {
      console.error(`main.ts: screenshots/${name} is neither a PNG nor a JPEG`);
      process.exitCode = 1;
      return;
    }
    const long = Math.max(size.width, size.height);
    const short = Math.min(size.width, size.height);
    if (long > 1280 || short < 480) {
      console.error(`main.ts: screenshots/${name} is ${size.width}x${size.height}: the long side must be at most 1280 and the short side at least 480`);
      process.exitCode = 1;
      return;
    }
  }
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  checkScreenshotSizes(out);
  if (process.exitCode === 1) process.exit(1);
  const written = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), written);
  // Second check: the dossier on disk must be byte for byte what buildDossier writes
  // from the same game/ and screenshots/ — rebuild it fresh and compare.
  const rebuilt = buildDossier(out, caps);
  if (!Buffer.from(written).equals(Buffer.from(rebuilt))) {
    console.error('main.ts: dossier.json does not match a fresh buildDossier run');
    process.exitCode = 1;
  } else {
    const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
    const gameFiles = readdirSync(join(out, 'game'), { recursive: true }).length;
    console.log(`main.ts: handed in game/ (${gameFiles} entries), screenshots/ (${shots.map((n) => {
      const size = imageSize(join(out, 'screenshots', n))!;
      return `${n} ${size.width}x${size.height}`;
    }).join(', ')}), dossier.json (${written.length} bytes)`);
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print it and exit 1. The grader keeps a
  // run's output from you, so a local run (above) is where you read this before you submit.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
