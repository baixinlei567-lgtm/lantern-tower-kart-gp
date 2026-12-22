// The Lantern Tower Escape · 燃灯塔密室 — make.fun escape-room entry.
// Tagline: Three locks, one dawn, above the Grand Canal.
// Description: A complete one-room point-and-click escape game. Locked at
//   midnight in the keeper's study of the Lantern Tower in Tongzhou,
//   Beijing, the player explores a single candlelit frame — oak door,
//   canal window with the tower outside, a sunset painting, a pendulum
//   clock, bookshelves, a desk with lamp and radio, a floor safe, a plant
//   and the sleeping tower cat. Three locks guard the way out: the desk
//   drawer (small key hidden behind the painting, the clue in plain
//   sight), the safe's four-digit keypad (code broadcast by the battery
//   radio; the battery hides in the clock, released only at the tower
//   bell hour named in the keeper's memo), and the oak door itself
//   (brass key inside the safe). Inventory bar, lock tracker, clue
//   journal, contextual hints, timer and score are always on screen.
// How to play: Click objects to explore them up close; select an item in
//   the inventory bar, then click where to use it. Clock: H/M buttons or
//   arrow keys, then Strike. Safe: on-screen keypad or number keys.
//   H = hint, J = clue journal, M = mute, Esc = back, Enter = start.
// Features: six-step puzzle chain across three locks; seeded variants
//   (?seed=N changes the safe code, bell hour and book palette);
//   deterministic screenshot scenes (?shot=start|play|clock|radio|safe|end);
//   all art drawn in code on one canvas (moonlit tower, canal
//   reflections, dust motes, lamp flicker, dawn ending); all sound
//   synthesized with WebAudio (clicks, pickups, unlocks, tower bell,
//   radio code tones, cat purr, win chime); zero external assets,
//   runs offline from static files in desktop Chrome.
// Screenshots: screenshots/1-start.jpg (title over the room),
//   2-play.jpg (exploring, inventory and lock tracker visible),
//   3-safe.jpg (safe keypad close-up), 4-end.jpg (dawn escape);
//   shots.json is the replay recipe for each capture.
// Source outline: game/index.html is a single self-contained file —
//   seeded setup, state and inventory, WebAudio synth, HUD helpers,
//   canvas primitives, the room and its furniture, close-up panels for
//   every hotspot, clue journal, title and dawn-win scenes, pointer and
//   keyboard input, screenshot presets and the main loop.
// This file follows the starter template: it copies game/ and
// screenshots/ into the output directory and writes dossier.json with
// vendor/makefun-game.ts's buildDossier. Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with: node serve.ts  (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path
  // with the cap it is over, and exit 1. A local run is where you read
  // this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game
// and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each, where buildDossier itself stops at the first.
 */
function refusalReport(dir: string, gameDir: string, caps: DossierCaps, first: DossierError): string {
  const lines: string[] = [];
  const seen = new Set<string>();
  const add = (line: string) => { if (!seen.has(line)) { seen.add(line); lines.push(line); } };
  add(first.message);
  const maxImages = caps.screenshots?.max ?? DOSSIER_MAX_IMAGES;
  const maxImageBytes = caps.screenshots?.max_bytes ?? 262144;
  const shotsDir = join(dir, 'screenshots');
  let shots: string[] = [];
  try { shots = readdirSync(shotsDir).filter(n => /\.(png|jpe?g|webp)$/i.test(n)).sort(); } catch { /* none */ }
  if (shots.length > maxImages) add(`screenshots: ${shots.length} images, over the cap of ${maxImages}`);
  for (const name of shots) {
    const size = fileSize(join(shotsDir, name));
    if (size > maxImageBytes) add(`screenshots/${name}: ${size} bytes, over the cap of ${maxImageBytes}`);
  }
  let files = 0, bytes = 0;
  const walk = (rel: string) => {
    let entries: string[] = [];
    try { entries = readdirSync(join(dir, rel)); } catch { return; }
    for (const name of entries.sort()) {
      const child = rel ? `${rel}/${name}` : name;
      const st = lstatSync(join(dir, child));
      if (st.isDirectory()) { walk(child); continue; }
      files += 1; bytes += st.size;
      const pathBytes = Buffer.byteLength(child, 'utf8');
      const pathCap = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
      if (pathBytes > pathCap) add(`${child}: path is ${pathBytes} bytes, over the cap of ${pathCap}`);
      if (child === `${gameDir}/index.html` && st.size > INDEX_HTML_MAX_BYTES)
        add(`${child}: ${st.size} bytes, over the cap of ${INDEX_HTML_MAX_BYTES}`);
    }
  };
  walk(gameDir);
  const fileCap = caps.game_max_files ?? 993;
  const byteCap = caps.game_max_bytes ?? 50331648;
  if (files > fileCap) add(`${gameDir}/: ${files} files, over the cap of ${fileCap}`);
  if (bytes > byteCap) add(`${gameDir}/: ${bytes} bytes, over the cap of ${byteCap}`);
  const dossierCap = caps.dossier_max_bytes ?? DOSSIER_MAX_BYTES;
  add(`dossier cap: ${dossierCap} bytes (text_max_bytes ${caps.text_max_bytes ?? 'default'})`);
  return lines.join('\n');
}

function fileSize(path: string): number {
  const fd = openSync(path, 'r');
  try {
    const buf = Buffer.alloc(1);
    let total = 0, n = 0;
    // readSync returns bytes read; loop only to size files whose stat
    // raced a rewrite, which lstatSync already covers in practice.
    n = readSync(fd, buf, 0, 1, null);
    total += n;
    return lstatSync(path).size;
  } finally {
    closeSync(fd);
  }
}
