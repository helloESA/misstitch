# MISSTITCH — Stitch the Monsters Together

[![make.fun bounty](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200)
![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/helloESA/misstitch/rank.svg)
![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/helloESA/misstitch/reward.svg)

Bounty: [Make the best dungeon crawler game](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200) on [make.fun](https://make.fun)

A tailor doll crawls a giant sewing box where the whole dungeon is fabric:
quilt floors, hanging cloth walls, buttonhole doors, spool pillars, and
solid seam partitions, button stacks and cushions shaping every room. Click two
monsters to stitch them together with red thread — then let the charging
beetle drag its own partner into the pincushion.

## The dungeon

One connected map, not twelve stages: **3 floors (3+4+5 rooms), 12 patches
total** — Floor 1 has 3 rooms, Floor 2 has 4, Floor 3 has 5; each
floor a branching graph with a hub, a charge arena, a loot/key branch and a
loop back. Every patch is a wide quilt arena (904×448 world units) with its own layout of solid fabric obstacles — seam partitions, button stacks, cushions and spool pillars block the tailor, monsters and bosses alike; chargers bonk, dragged partners slam, and a red thread cannot be stitched straight through a seam wall, so kiting around pincushions is real level geometry, not an empty floor. Locked buttonhole doors need a Brass Button Key, zipper lifts join
the floors, and backtracking through mended patches is always open — mended
patches never respawn their monsters or taken loot.

- **Floor 1 — Patchwork Entry (3 rooms):** single stitch, first key vault, and the
  **Buttonhole Warden** boss guarding the zipper lift.
- **Floor 2 — Spool Gallery (4 rooms):** Golden Thimble shield (DEF +1), stitch a chain
  of three, Max HP 7, and the **Thimble Titan** boss at the lift gate.
- **Floor 3 — Velvet Deep (5 rooms):** Golden Needle (ATK +1), Red Scarf (SPD +10), knot
  pull — and the **Grand Scissors** final boss. Win by defeating Grand
  Scissors; lose when your thread HP runs out.
- **Lift requirements (not just the key):** the zipper lift qualification checklist sits
  under the HP panel in the left HUD (floor/patch/objective is only a
  transient entrance banner), on the patch map, and in the gallery,
  with ✓/✗ per requirement — **Floor 1→2: defeat Buttonhole Warden + Brass
  Button Key + Stitch Lv2**; **Floor 2→3: defeat Thimble Titan + Brass
  Button Key + Stitch Lv4 + Golden Thimble equipped**. A refused lift names
  every unmet requirement. XP on the mandatory route clears both level
  gates with room to spare (no grinding, monsters never respawn), and a
  missed key or thimble stays in its branch patch for backtracking, so the
  gates can never soft-lock.
- **3 bosses, exactly 2 phases each:** stitch both marked points, then poke
  (or knot-pull on Floor 3) to tear for −2 HP. At HP ≤ 50% each boss enters
  Phase 2 with a banner and a changed attack — Warden double-slams, Titan
  rolls faster and bounces back, Grand Scissors snips wider, faster, twice.
  There is no Phase 3, and a defeated boss never respawns.

## RPG hybrid: XP, stats, buffs, gallery

- **15 monsters · 3 bosses**, each monster with its own silhouette, stats and
  behaviour: Button Mite (zigzag weave + lunge), Charge Beetle (charger), Pin Hornet
  (pause-dash), Spool Golem (tanky anchor, telegraphed slam ring), Scissor Sprite (strafe + snip),
  Zipper Eel (sine swim + zip), Ribbon Snake (slither, coil-strike dash), Chalk Ghost (phase
  blink), Safety-Pin Crab (side snap), Yarn Spider (lunge), Needle Bat
  (erratic swoop), Patch Slime (hop tank), Tape Worm (burrow ambush), Iron
  Moth (orbit dive), Thimble Turtle (shell tank). All fifteen really spawn
  across the 12 patches; level, name, HP and ATK ride above every monster.
- **XP leveling:** monsters and mended patches grant XP; Stitch Lv 1–5 with an
  XP bar in the HUD. Every level up pauses the game and offers **choose 1 of 3
  buffs** (click or keys 1/2/3).
- **Stats in the HUD:** HP, ATK, DEF, SPD, CHAIN — all real numbers driving
  poke damage, shield blocks, move speed and stitch chain length/range.
- **Buff system (timed + charges, never stacks):** every buff ends when its
  timer OR its charges run out, and charges are spent by real use — Velvet
  Patch (+2 Max HP, 60s, 3 charges spent per hit taken), Swift Stitch (+28
  SPD, 45s, 5 per patch entered), Long Thread (+130 chain range, 45s, 5 per
  stitch link), Iron Thimble (+1 DEF shield, 45s, 2 per block), Sharp Needle
  (+1 ATK, 45s, 8 per poke hit). HUD icons carry a timer ring plus
  seconds·charges, blink under 8s, and expire with the stat effect fully
  reverted; picking the same buff again resets the timer and refills charges
  to the cap without stacking the stat. Buffs also drop as loot in the branch
  vaults, and level-up offers 3 choices shuffled from the pool of five.
- **Maps:** the HUD minimap shows only the current floor's rooms
  (**FLOOR n MAP · 3/4/5 ROOMS**) with explored state, doors, lift markers
  and your position. Tab opens the patch map **one floor at a time** —
  it starts on your floor, with large room nodes showing connections,
  locked/sealed doors, lift stubs, boss/loot markers, explored/mended
  state, your position, and that floor's lift checklist. Click the
  **FLOOR 1/2/3** tabs or press **Q/E** (or ←/→) to switch floors;
  Tab/Esc closes it.
- **Gallery (G key or the GALLERY button):** one-page codex grid of all 15
  monsters (portrait, name, HP, XP, role), the 3 bosses with their 2 phases,
  and every item/buff with duration and charges.
- **Named items:** Crimson Spool (heal), Brass Button Key (zipper lifts),
  Golden Thimble, Golden Needle, Red Scarf — names show on pickup, in the
  inventory, and in the gallery.

## Play

Open `game/index.html` in a desktop browser — fully offline, no network
requests, no build step. Or play the demo:
https://helloesa.github.io/misstitch/game/

- **WASD / arrows** move · **Click two monsters** stitch them · **Space** needle poke
- **E** knot pull (Floor 3) · **1/2/3** use inventory / choose level-up buff
- **G** gallery · **Tab** patch map (one floor; **Q/E** or ←/→ switch floor,
  click the FLOOR tabs) · **Mouse wheel / + / −** zoom the room
- **0** reset zoom · **P** pause · **R** restart · **M** mute

## Layout

- `game/` — the playable game (canvas 2.5D fabric diorama, generated WebAudio sounds)
  - `game/src/config.js` — sewing-box graph, monsters, items, buffs, XP table
  - `game/src/world.js` — game state, progression, stats, loot, thread links
  - `game/src/render.js` — diorama rendering, RPG HUD, quilt map, gallery
  - `game/src/main.js` — input, stitch combat, monster AI, leveling, boss
  - `game/src/audio.js` — synthesized sound effects
- `screenshots/` — four real renders of the game at 768×480
- `main.ts` — hand-in program (Node 22) writing the judge dossier
- `vendor/makefun-game.ts` — make.fun kit library, unchanged

MIT licensed. Original idea, art, sounds and names.
