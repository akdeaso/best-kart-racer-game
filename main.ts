// BALD hand-in: copy game/ and screenshots/ to $MAKEFUN_OUTPUT_DIR (default /output) and write
// dossier.json with make.fun's own buildDossier, so the scorer's bytes and ours match.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const CAPS = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648 };
const IMAGE = /\.(png|jpe?g)$/i;

// A minimal PNG (salt-white with a checker band) so a dossier can still be written before the
// real renders exist. Only used when screenshots/ is missing or empty; the orchestrator replaces it.
function placeholderPng(w: number, h: number): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer): number => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer): Buffer => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const band = y > h * 0.42 && y < h * 0.58;
      const dark = band && ((x >> 3) + (y >> 3)) % 2 === 0;
      const px = band ? (dark ? [29, 27, 24] : [255, 255, 255]) : [243, 240, 232];
      raw.set(px, y * (w * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync(out, { recursive: true });
const gameOut = join(out, 'game'), shotsOut = join(out, 'screenshots');
rmSync(gameOut, { recursive: true, force: true });
rmSync(shotsOut, { recursive: true, force: true });
cpSync(join(here, 'game'), gameOut, { recursive: true });
mkdirSync(shotsOut, { recursive: true });

const shotsIn = join(here, 'screenshots');
const shots = existsSync(shotsIn) ? readdirSync(shotsIn).filter((n) => IMAGE.test(n) && !n.startsWith('.')).sort().slice(0, CAPS.screenshots.max) : [];
if (shots.length) {
  for (const n of shots) cpSync(join(shotsIn, n), join(shotsOut, n));
} else {
  console.warn('main.ts: no screenshots/ yet — writing a placeholder cover so the dossier can be built');
  writeFileSync(join(shotsOut, '01-cover.png'), placeholderPng(320, 180));
}

const dossier = buildDossier(out, CAPS);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`BALD: game/ + ${shots.length || 1} screenshot(s) copied, dossier.json ${dossier.length} bytes -> ${out}`);
