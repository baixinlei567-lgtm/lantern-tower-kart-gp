// 燃灯塔卡丁大奖赛 · Lantern Tower Kart GP — make.fun kart-racer entry.
// Tagline: Drift around the Lantern Tower, draft down the Grand Canal.
// Description: A complete top-down arcade kart racer around the Randeng
//   Fo Shelita (Lantern Tower) and the Grand Canal in Tongzhou,
//   Beijing. You race five AI rivals — Dengdeng the tower spirit,
//   A-Lei, the Canal Cat, the Bell Keeper and the Night Ferry — on a
//   hand-shaped circuit with a canal straight, a fast sweeper, esses
//   and a hairpin behind the tower. Drift mini-turbo, slipstream
//   slingshot, lantern pickups that light the tower, boost pads,
//   cones, grass that bites, sector timing, a best-lap ghost,
//   three difficulties, 1/3/5 laps, timing tower, minimap, podium
//   standings and a results grade. All art is drawn in code (the
//   octagonal thirteen-layer tower with its 2,248 bronze bells, the
//   canal, grandstand crowd, lantern lamps and trees) and all sound
//   is synthesized with WebAudio; zero external assets, runs offline.
// How to play: WASD / arrow keys drive, Space or Shift + steer drifts
//   (release for a mini-turbo), R resets to track, P pauses, M mutes,
//   H shows help, Q in the menu cycles difficulty, 1/3/5 in the menu
//   picks lap count, Enter starts. Touch buttons appear on mobile.
// Screenshots: screenshots/1-start.jpg (title over the circuit),
//   2-race.jpg (racing with HUD and timing tower), 3-drift.jpg
//   (drifting with skid marks and smoke), 4-finish.jpg (podium
//   standings); shots.json is the replay recipe for each capture.
// Source outline: game/index.html is a single self-contained file —
//   track spline and sampling, roster and difficulties, pads / cones /
//   lanterns, race state, synthesized audio, keyboard and touch
//   input, kart physics with grip-vs-slide drift, AI driving with
//   curvature braking and rubber-banding, best-lap ghost recording,
//   lap and sector timing, collisions and pickups, slipstream,
//   scenery / tower / track / kart / HUD drawing, menu, countdown,
//   finish and help screens, screenshot presets and the main loop.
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
  console.log('kart dossier written to ' + join(out, 'dossier.json'));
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
