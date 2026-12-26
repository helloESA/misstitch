# MISSTITCH

[![make.fun bounty](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200)
![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/helloESA/misstitch/rank.svg)
![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/helloESA/misstitch/reward.svg)

A tailor doll, one red thread, and a sewing box that bites back.

You are the tailor. The dungeon is a giant sewing box: indigo quilt
floors, buttonhole doors, spool pillars, seam partitions and pincushion
traps. You do not swing a sword — you **stitch two monsters together**
with red thread, then let the lunging one drag its partner into a
pincushion, a wall, or its own friend.

## The dungeon

- **3 floors, 12 patches** (3 + 4 + 5 rooms), one connected dungeon with
  branches, loops, loot vaults and backtracking — not a stage list.
- **15 monsters**, each with its own behaviour: weaving mites, charging
  beetles, slamming spool golems, blinking chalk ghosts, burrowing tape
  worms and more.
- **3 bosses**, one per floor, each with **2 phases**: Buttonhole Warden,
  Thimble Titan and the Grand Scissors.
- Zipper lifts between floors demand more than a key: a boss down, a
  Brass Button Key, a Stitch level, and the Golden Thimble.
- Deeper floors hit harder. The game does not print the numbers; you
  will feel them.

## RPG stitching

- **XP and Stitch Lv 1–5**, with HP / ATK / DEF / SPD / CHAIN stats.
- Level-ups offer **1 of 3 buffs**. Buffs burn down by **duration and
  charges** — Velvet Patch spends on hits taken, Sharp Needle on pokes,
  Long Thread on links made. When either runs out, the buff ends.
- Proper loot: Crimson Spool, Brass Button Key, Golden Thimble,
  Golden Needle and the Red Scarf.
- A **gallery** (G) catalogues every monster, boss, item and buff.
- The qualification checklist for the next lift lives under your HP.
  The floor banner greets you at each entrance, then gets out of the way.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Click two monsters | Stitch them together |
| Space | Poke |
| E | Knot pull / ride the zipper lift |
| Mouse wheel, + / −, 0 | Zoom the room |
| Tab | Patch map (per floor, Q/E to switch) |
| G | Gallery |
| P / Esc | Pause |
| M | Mute |

Seam partitions block your thread — position matters. Low button stacks
and cushions stop bodies, not thread.

## Run it

Static files, no build step, no network. Serve `game/` with any static
server and open `game/index.html` in a desktop browser, or play the demo:
https://helloesa.github.io/misstitch/game/

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22) copies `game/`
and `screenshots/` out and writes `dossier.json` via the kit library in
`vendor/makefun-game.ts`.

MIT licensed. Every stitch of art and sound is drawn and synthesized in
code — no borrowed assets.
