# MISSTITCH — Stitch the Monsters Together

[![make.fun bounty](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200)
![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/helloESA/misstitch/rank.svg)
![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/helloESA/misstitch/reward.svg)

Bounty: [Make the best dungeon crawler game](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200) on [make.fun](https://make.fun)

A tailor doll crawls a giant sewing box where the whole dungeon is fabric:
quilt floors, hanging cloth walls, buttonhole doors, spool pillars. Click two
monsters to stitch them together with red thread — then let the charging
beetle drag its own partner into the pincushion.

## The dungeon

One connected map, not twelve stages: **3 drawers × 4 patches = 12 rooms**,
each drawer a branching graph with a hub, a charge arena, a loot/key branch
and a loop back. Locked buttonhole doors need button keys, zipper lifts join
the drawers, and backtracking through mended patches is always open.

- **Drawer I — Patchwork Entry:** single stitch, button mites, first key vault.
- **Drawer II — Spool Gallery:** golden thimble shield, stitch a chain of three, thread HP 7.
- **Drawer III — Velvet Deep:** golden needle, red scarf, knot pull — and the
  Grand Scissors boss, whose two blades you stitch shut.

Progression is ability and visible transformation, never XP or stats: the
tailor gains a thimble shield, a longer chain, a golden needle and a scarf.

## Play

Open `game/index.html` in a desktop browser — fully offline, no network
requests, no build step. Or play the demo:
https://helloesa.github.io/misstitch/game/

- **WASD / arrows** move · **Click two monsters** stitch them · **Space** needle poke
- **E** knot pull (Drawer III) · **1/2/3** use inventory · **Tab** patch map
- **Mouse wheel / + / −** zoom the room · **0** reset zoom · **P** pause · **R** restart · **M** mute

## Layout

- `game/` — the playable game (canvas 2.5D fabric diorama, generated WebAudio sounds)
  - `game/src/config.js` — sewing-box graph: drawers, patches, exits, locks
  - `game/src/world.js` — game state, progression, loot, thread links
  - `game/src/render.js` — diorama rendering, stitched HUD, quilt map
  - `game/src/main.js` — input, stitch combat, beetle drag, boss
  - `game/src/audio.js` — synthesized sound effects
- `screenshots/` — four real renders of the game at 768×480
- `main.ts` — hand-in program (Node 22) writing the judge dossier
- `vendor/makefun-game.ts` — make.fun kit library, unchanged

MIT licensed. Original idea, art, sounds and names.
