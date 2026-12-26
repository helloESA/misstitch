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
// Roomier play space: shorter cloth wall, wider quilt floor. The camera
// zooms this world layer; the HUD stays screen-sized (and smaller).
export const ROOM = { x0: 44, y0: 128, x1: 724, y1: 452 };
export const ZOOM = { def: 0.9, min: 0.62, max: 1.55 };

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
    pillars: [[250, 250], [520, 250]], traps: [[560, 380]],
    monsters: [['mite', 470, 300], ['mite', 590, 250]], loot: [['spool', 330, 400]],
    exits: [{ dir: 'E', to: 1, seal: true }] },
  { title: 'Buttonholes', purpose: 'Arena · mites + Pin Hornet', map: [1, 0],
    pillars: [[200, 320], [384, 230], [568, 320]], traps: [[384, 400]],
    monsters: [['mite', 300, 260], ['hornet', 480, 250], ['mite', 384, 350]], loot: [['spool', 640, 210]],
    exits: [{ dir: 'W', to: 0 }, { dir: 'E', to: 2, seal: true }, { dir: 'S', to: 3 }] },
  { title: 'Loose Ends', purpose: 'Charge arena · drag the mite', map: [2, 0],
    pillars: [[300, 210], [300, 390], [500, 300]], traps: [[620, 400], [170, 220]],
    monsters: [['beetle', 560, 280], ['mite', 430, 360]], loot: [['spool', 200, 400]],
    exits: [{ dir: 'W', to: 1 }, { dir: 'S', to: 3 }, { dir: 'E', to: 4, lock: 'key', lift: true }] },
  { title: 'Brass Key Vault', purpose: 'Loot branch · button key', map: [1, 1],
    pillars: [[220, 240], [548, 240], [384, 360]], traps: [[384, 230]],
    monsters: [['beetle', 500, 340], ['mite', 270, 340]], loot: [['key', 384, 415], ['buff_swift', 620, 220]],
    exits: [{ dir: 'N', to: 1 }, { dir: 'E', to: 2 }] },
  { title: 'Spool Gallery', purpose: 'Hub · golden thimble', map: [0, 2],
    pillars: [[180, 240], [180, 390], [588, 240], [588, 390]], traps: [[384, 390]],
    monsters: [['beetle', 480, 280], ['mite', 300, 300]], loot: [['thimble', 384, 250]],
    exits: [{ dir: 'W', to: 2, lift: true }, { dir: 'E', to: 5, lock: 'thimble', seal: true }] },
  { title: 'Threadbare', purpose: 'Chain-of-three arena', map: [1, 2],
    pillars: [[320, 300], [470, 220], [470, 390]], traps: [[200, 400], [620, 220]],
    monsters: [['beetle', 580, 330], ['golem', 240, 260], ['mite', 430, 320]], loot: [['spool', 384, 415]],
    exits: [{ dir: 'W', to: 4 }, { dir: 'E', to: 6, seal: true }, { dir: 'S', to: 7 }] },
  { title: 'Pinfall', purpose: 'Trap corridor · hornet dash', map: [2, 2],
    pillars: [[240, 300], [528, 300]], traps: [[384, 240], [384, 400], [620, 390]],
    monsters: [['hornet', 500, 250], ['mite', 300, 360], ['beetle', 600, 320]], loot: [['spool', 160, 220]],
    exits: [{ dir: 'W', to: 5 }, { dir: 'S', to: 7 }, { dir: 'E', to: 8, lock: 'key', lift: true }] },
  { title: 'Second Key Vault', purpose: 'Loot branch · button key', map: [1, 3],
    pillars: [[200, 300], [384, 220], [568, 300], [384, 400]], traps: [[280, 390], [500, 390]],
    monsters: [['golem', 540, 260], ['hornet', 240, 360]], loot: [['key', 640, 415], ['buff_long', 140, 220]],
    exits: [{ dir: 'N', to: 5 }, { dir: 'E', to: 6 }] },
  { title: 'Velvet Deep', purpose: 'Hub · golden needle', map: [0, 4],
    pillars: [[260, 240], [508, 240], [384, 380]], traps: [[180, 400], [588, 400]],
    monsters: [['sprite', 520, 330], ['beetle', 300, 340], ['mite', 430, 255]], loot: [['spool', 384, 300]],
    exits: [{ dir: 'W', to: 6, lift: true }, { dir: 'E', to: 9, seal: true }, { dir: 'S', to: 10, lock: 'knot' }] },
  { title: 'Seamstress Row', purpose: 'Knot-pull arena', map: [1, 4],
    pillars: [[180, 320], [330, 220], [480, 390], [620, 250]], traps: [[384, 320]],
    monsters: [['sprite', 560, 360], ['golem', 260, 270], ['hornet', 450, 270]], loot: [['spool', 640, 415]],
    exits: [{ dir: 'W', to: 8 }, { dir: 'E', to: 11, seal: true }, { dir: 'S', to: 10 }] },
  { title: 'Cutting Table', purpose: 'Loot vault · buffs + shortcut', map: [1, 5],
    pillars: [[300, 300], [500, 300]], traps: [[384, 220], [200, 400], [568, 400]],
    monsters: [['sprite', 480, 250], ['golem', 300, 380]], loot: [['buff_sharp', 384, 415], ['buff_iron', 620, 300]],
    exits: [{ dir: 'N', to: 9 }, { dir: 'W', to: 8, lock: 'knot' }] },
  { title: 'Grand Scissors', purpose: 'Boss · stitch the blades', map: [2, 4],
    pillars: [[170, 250], [598, 250]], traps: [[220, 400], [548, 400]],
    monsters: [], loot: [['spool', 384, 425]], boss: true,
    exits: [{ dir: 'W', to: 9 }] },
];

export const CONTROLS_LINE = 'WASD move · Click 2 monsters: stitch · Space poke · E knot pull · G gallery · Wheel/+/- zoom · Tab map · P pause · R restart · M mute';


// RPG hybrid data: five monster species + boss, named items, stackable
// buffs, XP leveling. Every number here is shown in the HUD or gallery
// and drives real behaviour in main.js.
export const MONSTERS = {
  mite:   { name: 'Button Mite',   hp: 2, xp: 10, r: 18, role: 'Fast chaser',      desc: 'Small brass button. Rushes the tailor; easy drag bait.' },
  beetle: { name: 'Charge Beetle', hp: 3, xp: 18, r: 26, role: 'Charger',          desc: 'Telegraphs, then charges and drags stitched partners.' },
  hornet: { name: 'Pin Hornet',    hp: 3, xp: 16, r: 20, role: 'Pause-dash',       desc: 'Hovers, locks a line, then pin-dashes straight through.' },
  golem:  { name: 'Spool Golem',   hp: 7, xp: 30, r: 34, role: 'Tank · anchor',    desc: 'Slow spool giant. Heavy HP; drags only half as far.' },
  sprite: { name: 'Scissor Sprite',hp: 3, xp: 24, r: 21, role: 'Strafe + snip',    desc: 'Floor 3. Sidesteps, then snip-dashes across your path.' },
  boss:   { name: 'Grand Scissors',hp: 6, xp: 100,r: 60, role: 'BOSS',             desc: 'Stitch both blades shut, then E knot pull. Repeat.' },
};

export const ITEMS = {
  spool:  { name: 'Crimson Spool',   desc: 'Heal +2 thread HP (key 1/2/3), +1 on pickup if hurt.' },
  key:    { name: 'Brass Button Key',desc: 'Opens one zipper lift between floors.' },
  thimble:{ name: 'Golden Thimble',  desc: 'Floor 2 shield: blocks a hit, recharges in 6s. DEF +1.' },
  needle: { name: 'Golden Needle',   desc: 'Floor 3 weapon: unlocks E knot pull, ATK +1.' },
  scarf:  { name: 'Red Scarf',       desc: 'Floor 3 garb: knot-pull sash, SPD +10.' },
};

export const BUFFS = {
  velvet: { name: 'Velvet Patch', icon: '♥', color: '#ff8a80', desc: '+2 Max HP and heal 2' },
  swift:  { name: 'Swift Stitch', icon: '»', color: '#9fd8c9', desc: '+28 SPD' },
  long:   { name: 'Long Thread',  icon: '∞', color: '#b9c4de', desc: '+110 chain range' },
  iron:   { name: 'Iron Thimble', icon: '⛨', color: '#c9a44c', desc: '+1 DEF shield charge' },
  sharp:  { name: 'Sharp Needle', icon: '†', color: '#f4ead2', desc: '+1 ATK poke damage' },
};
export const BUFF_ORDER = ['velvet', 'swift', 'long', 'iron', 'sharp'];

// cumulative XP needed for Stitch Lv 1..5
export const XP_LEVELS = [0, 40, 105, 190, 295];
export const PATCH_XP = 15;

// shared hit-test rectangles (screen space) for clickable UI
export const GALLERY_BTN = { x: 636, y: 100, w: 122, h: 24 };
export const LEVEL_CARDS = [0, 1, 2].map((i) => ({ x: 84 + i * 208, y: 190, w: 192, h: 150 }));
