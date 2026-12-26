// MISSTITCH world data: one connected sewing-box dungeon, not twelve stages.
// Each floor is a branching graph: a hub patch, a charge arena, a loot/key
// branch, and a loop back, with locked buttonhole doors and zipper lifts
// between floors. Backtracking is always allowed through open doors.
//
// Graph (E/W/N/S exits per patch, seal = opens when the room is mended):
//   Floor 1 : 0 First Stitch - 1 Buttonholes - 2 Loose Ends -(key lift)-> 4
//              1 -S-> 3 Brass Key vault -E-> 2        (triangle loop)
//   Floor 2: 4 Spool Gallery -(thimble)-> 5 Threadbare - 6 Pinfall -(key lift)-> 8
//              5 -S-> 7 Second Key vault -E-> 6       (triangle loop)
//   Floor 3: 8 Velvet Deep - 9 Seamstress Row - 11 Grand Scissors (boss)
//              9 -S-> 10 Cutting Table loot vault -(knot shortcut)-> 8 (loop)

export const VIEW = { w: 768, h: 480 };
// Wider arena revision: the world itself grew from 768x480 to 960x600 and
// the playable quilt floor from 680x324 to 880x420 (about +29% each way),
// with a lower cloth wall. Default zoom 0.80 frames the whole sewing box;
// actors are drawn larger to stay big silhouettes at judge size.
export const WORLD = { w: 960, h: 600 };
export const ROOM = { x0: 40, y0: 126, x1: 920, y1: 546 };
export const ZOOM = { def: 0.8, min: 0.62, max: 1.55 };

export const PALETTE = {
  ink: '#171e30', deep: '#232b42', indigo: '#39466b', indigoLight: '#54679a',
  cream: '#f4ead2', cloth: '#e8dcc3', gold: '#c9a44c', goldDark: '#7a5c1e',
  thread: '#d64541', threadLight: '#ff8a80', wood: '#a9714f', woodDark: '#7a4a35',
};

export const FLOORS = [
  {
    name: 'Floor 1 — Patchwork Entry', short: 'PATCHWORK ENTRY',
    wall: ['#39466b', '#46557f'], tiles: ['#54679a', '#39466b'], trim: '#e8dcc3',
    unlock: 'Single stitch', hp: 5,
  },
  {
    name: 'Floor 2 — Spool Gallery', short: 'SPOOL GALLERY',
    wall: ['#2e4a52', '#3d5a66'], tiles: ['#4a6b74', '#33525c'], trim: '#e8dcc3',
    unlock: 'Golden thimble shield + chain of three', hp: 7,
  },
  {
    name: 'Floor 3 — Velvet Deep', short: 'VELVET DEEP',
    wall: ['#4a3558', '#5a4066'], tiles: ['#5a4066', '#3c2a4a'], trim: '#e8dcc3',
    unlock: 'Golden needle + knot pull', hp: 7,
  },
];

// exits: { dir, to, seal?, lock?: 'key'|'thimble'|'knot', lift? }
// map: [col,row] node position on the quilt map (free graph layout).
export const PATCHES = [
  { title: 'First Stitch', purpose: 'Hub · learn the stitch', map: [0, 0],
    pillars: [[307, 284], [656, 284]], traps: [[708, 453]],
    monsters: [['mite', 591, 349], ['slime', 747, 284]], loot: [['spool', 410, 479]],
    exits: [{ dir: 'E', to: 1, seal: true }] },
  { title: 'Buttonholes', purpose: 'Arena · mites + Pin Hornet', map: [1, 0],
    pillars: [[242, 375], [480, 258], [718, 375]], traps: [[480, 479]],
    monsters: [['mite', 371, 297], ['hornet', 604, 284], ['snake', 480, 414]], loot: [['spool', 811, 232]],
    exits: [{ dir: 'W', to: 0 }, { dir: 'E', to: 2, seal: true }, { dir: 'S', to: 3 }] },
  { title: 'Loose Ends', purpose: 'BOSS · Buttonhole Warden guards the lift', map: [2, 0],
    pillars: [[371, 232], [371, 466], [630, 349]], traps: [[785, 479], [203, 245]],
    monsters: [['beetle', 708, 323], ['mite', 540, 427]], loot: [['spool', 242, 479]], boss: 'warden',
    exits: [{ dir: 'W', to: 1 }, { dir: 'S', to: 3 }, { dir: 'E', to: 4, lock: 'key', lift: true, seal: true }] },
  { title: 'Brass Key Vault', purpose: 'Loot branch · button key', map: [1, 1],
    pillars: [[268, 271], [692, 271], [480, 427]], traps: [[480, 258]],
    monsters: [['beetle', 630, 401], ['crab', 332, 401], ['eel', 480, 284]], loot: [['key', 480, 498], ['buff_swift', 785, 245]],
    exits: [{ dir: 'N', to: 1 }, { dir: 'E', to: 2 }] },
  { title: 'Spool Gallery', purpose: 'Hub · golden thimble', map: [0, 2],
    pillars: [[216, 271], [216, 466], [744, 271], [744, 466]], traps: [[480, 466]],
    monsters: [['beetle', 604, 323], ['mite', 371, 349], ['bat', 720, 427]], loot: [['thimble', 480, 284]],
    exits: [{ dir: 'W', to: 2, lift: true }, { dir: 'E', to: 5, lock: 'thimble', seal: true }] },
  { title: 'Threadbare', purpose: 'Chain-of-three arena', map: [1, 2],
    pillars: [[397, 349], [591, 245], [591, 466]], traps: [[242, 479], [785, 245]],
    monsters: [['beetle', 734, 388], ['golem', 294, 297], ['worm', 540, 375]], loot: [['spool', 480, 498]],
    exits: [{ dir: 'W', to: 4 }, { dir: 'E', to: 6, seal: true }, { dir: 'S', to: 7 }] },
  { title: 'Pinfall', purpose: 'BOSS · Thimble Titan guards the lift', map: [2, 2],
    pillars: [[294, 349], [666, 349]], traps: [[480, 271], [480, 479], [785, 466]],
    monsters: [['hornet', 630, 284], ['mite', 371, 427], ['spider', 760, 375]], loot: [['spool', 190, 245]], boss: 'titan',
    exits: [{ dir: 'W', to: 5 }, { dir: 'S', to: 7 }, { dir: 'E', to: 8, lock: 'key', lift: true, seal: true }] },
  { title: 'Second Key Vault', purpose: 'Loot branch · button key', map: [1, 3],
    pillars: [[242, 349], [480, 245], [718, 349], [480, 479]], traps: [[345, 466], [630, 466]],
    monsters: [['golem', 682, 297], ['hornet', 294, 427], ['ghost', 480, 349]], loot: [['key', 811, 498], ['buff_long', 164, 245]],
    exits: [{ dir: 'N', to: 5 }, { dir: 'E', to: 6 }] },
  { title: 'Velvet Deep', purpose: 'Hub · golden needle', map: [0, 4],
    pillars: [[320, 271], [640, 271], [480, 453]], traps: [[216, 479], [744, 479]],
    monsters: [['sprite', 656, 388], ['beetle', 371, 401], ['moth', 540, 291]], loot: [['spool', 480, 349]],
    exits: [{ dir: 'W', to: 6, lift: true }, { dir: 'E', to: 9, seal: true }, { dir: 'S', to: 10, lock: 'knot' }] },
  { title: 'Seamstress Row', purpose: 'Knot-pull arena', map: [1, 4],
    pillars: [[216, 375], [410, 245], [604, 466], [785, 284]], traps: [[480, 375]],
    monsters: [['sprite', 708, 427], ['golem', 320, 310], ['bat', 565, 310]], loot: [['spool', 811, 498]],
    exits: [{ dir: 'W', to: 8 }, { dir: 'E', to: 11, seal: true }, { dir: 'S', to: 10 }] },
  { title: 'Cutting Table', purpose: 'Loot vault · buffs + shortcut', map: [1, 5],
    pillars: [[371, 349], [630, 349]], traps: [[480, 245], [242, 479], [718, 479]],
    monsters: [['sprite', 604, 284], ['turtle', 371, 453], ['golem', 700, 453]], loot: [['buff_sharp', 480, 498], ['buff_iron', 785, 349]],
    exits: [{ dir: 'N', to: 9 }, { dir: 'W', to: 8, lock: 'knot' }] },
  { title: 'Grand Scissors', purpose: 'Boss · stitch the blades', map: [2, 4],
    pillars: [[203, 284], [757, 284]], traps: [[268, 479], [692, 479]],
    monsters: [], loot: [['spool', 480, 511]], boss: 'scissors',
    exits: [{ dir: 'W', to: 9 }] },
];

export const CONTROLS_LINE = 'WASD move · Click 2 monsters: stitch · Space poke · E knot pull · G gallery · Wheel/+/- zoom · Tab map · P pause · R restart · M mute';


// RPG hybrid data: five monster species + boss, named items, timed
// buffs (refresh on re-pickup, never stack), XP leveling. Every number here is shown in the HUD or gallery
// and drives real behaviour in main.js.
export const MONSTERS = {
  mite:   { name: 'Button Mite',   hp: 2, xp: 10, r: 20, role: 'Fast chaser',      desc: 'Small brass button. Rushes the tailor; easy drag bait.' },
  beetle: { name: 'Charge Beetle', hp: 3, xp: 18, r: 29, role: 'Charger',          desc: 'Telegraphs, then charges and drags stitched partners.' },
  hornet: { name: 'Pin Hornet',    hp: 3, xp: 16, r: 22, role: 'Pause-dash',       desc: 'Hovers, locks a line, then pin-dashes straight through.' },
  golem:  { name: 'Spool Golem',   hp: 7, xp: 30, r: 38, role: 'Tank · anchor',    desc: 'Slow spool giant. Heavy HP; drags only half as far.' },
  sprite: { name: 'Scissor Sprite',hp: 3, xp: 24, r: 24, role: 'Strafe + snip',    desc: 'Floor 3. Sidesteps, then snip-dashes across your path.' },
  eel:    { name: 'Zipper Eel',    hp: 3, xp: 18, r: 24, role: 'Sine swim + zip',  desc: 'Zipper teeth. Swims in S-curves, then zips straight.' },
  snake:  { name: 'Ribbon Snake',  hp: 3, xp: 16, r: 23, role: 'Slither chaser',   desc: 'Silk ribbon. Slithers side to side as it closes in.' },
  ghost:  { name: 'Chalk Ghost',   hp: 4, xp: 26, r: 26, role: 'Phase drift',      desc: 'Tailor chalk spirit. Fades, drifts, blinks closer.' },
  crab:   { name: 'Safety-Pin Crab',hp: 4, xp: 20, r: 27, role: 'Side snap',       desc: 'Walks sideways, snaps its pin claws in a dash.' },
  spider: { name: 'Yarn Spider',   hp: 3, xp: 22, r: 25, role: 'Lunge weaver',     desc: 'Waits at range on yarn legs, then lunges.' },
  bat:    { name: 'Needle Bat',    hp: 2, xp: 18, r: 21, role: 'Erratic swoop',    desc: 'Fluttering needle wings. Swoops in wild arcs.' },
  slime:  { name: 'Patch Slime',   hp: 4, xp: 12, r: 27, role: 'Hop tank',         desc: 'Quilt jelly. Squashes, hops, squashes again.' },
  worm:   { name: 'Tape Worm',     hp: 4, xp: 24, r: 24, role: 'Burrow ambush',    desc: 'Measuring tape. Burrows, surfaces beside you.' },
  moth:   { name: 'Iron Moth',     hp: 3, xp: 26, r: 24, role: 'Orbit dive',       desc: 'Circles you like a lamp, then dives.' },
  turtle: { name: 'Thimble Turtle',hp: 8, xp: 32, r: 34, role: 'Shell tank',       desc: 'Thimble shell. Slow, heavy, shrugs off pokes.' },
};
export const MONSTER_ORDER = ['mite','beetle','hornet','golem','sprite','eel','snake','ghost','crab','spider','bat','slime','worm','moth','turtle'];

// One boss per floor, exactly two phases each: Phase 2 begins at HP <= 50%
// with a banner and a changed attack. There is no Phase 3.
export const BOSSES = {
  warden:   { name: 'Buttonhole Warden', hp: 8,  xp: 60,  floor: 1, points: [[-118, -20], [118, -20]],
              desc: 'Floor 1 boss. Stitch both button arms, poke to tear. Phase 2: double slam.' },
  titan:    { name: 'Thimble Titan',     hp: 10, xp: 80,  floor: 2, points: [[-128, 10], [128, 10]],
              desc: 'Floor 2 boss. Stitch both spool chains, poke to tear. Phase 2: faster double roll.' },
  scissors: { name: 'Grand Scissors',    hp: 8,  xp: 100, floor: 3, points: [[-92, -66], [92, -66]],
              desc: 'Floor 3 boss. Stitch both blades, E knot pull. Phase 2: wider, faster snips.' },
};
export const BOSS_ORDER = ['warden', 'titan', 'scissors'];

export const ITEMS = {
  spool:  { name: 'Crimson Spool',   desc: 'Heal +2 thread HP (key 1/2/3), +1 on pickup if hurt.' },
  key:    { name: 'Brass Button Key',desc: 'Opens one zipper lift between floors.' },
  thimble:{ name: 'Golden Thimble',  desc: 'Floor 2 shield: blocks a hit, recharges in 6s. DEF +1.' },
  needle: { name: 'Golden Needle',   desc: 'Floor 3 weapon: unlocks E knot pull, ATK +1.' },
  scarf:  { name: 'Red Scarf',       desc: 'Floor 3 garb: knot-pull sash, SPD +10.' },
};

// Timed AND charge-based: a buff ends when its timer OR its charges hit
// zero. Charges are spent by real use (see `use`); re-pickup refreshes
// the timer and refills charges up to the cap, never stacking the stat.
export const BUFFS = {
  velvet: { name: 'Velvet Patch', icon: '♥', color: '#ff8a80', duration: 60, charges: 3, use: 'per hit taken',   desc: '+2 Max HP, heal 2 · 3 hits' },
  swift:  { name: 'Swift Stitch', icon: '»', color: '#9fd8c9', duration: 45, charges: 5, use: 'per patch entered', desc: '+28 SPD · 5 patches' },
  long:   { name: 'Long Thread',  icon: '∞', color: '#b9c4de', duration: 45, charges: 5, use: 'per stitch link', desc: '+130 chain range · 5 links' },
  iron:   { name: 'Iron Thimble', icon: '⛨', color: '#c9a44c', duration: 45, charges: 2, use: 'per block',       desc: '+1 DEF shield · 2 blocks' },
  sharp:  { name: 'Sharp Needle', icon: '†', color: '#f4ead2', duration: 45, charges: 8, use: 'per poke hit',    desc: '+1 ATK poke · 8 hits' },
};
export const BUFF_ORDER = ['velvet', 'swift', 'long', 'iron', 'sharp'];

// cumulative XP needed for Stitch Lv 1..5
export const XP_LEVELS = [0, 40, 105, 190, 295];
export const PATCH_XP = 15;

// shared hit-test rectangles (screen space) for clickable UI
export const GALLERY_BTN = { x: 650, y: 82, w: 108, h: 20 };
export const LEVEL_CARDS = [0, 1, 2].map((i) => ({ x: 84 + i * 208, y: 190, w: 192, h: 150 }));
