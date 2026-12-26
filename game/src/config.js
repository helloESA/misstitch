// MISSTITCH world data: one connected sewing-box dungeon, not twelve stages.
// Each drawer is a branching graph: a hub patch, a charge arena, a loot/key
// branch, and a loop back, with locked buttonhole doors and zipper lifts
// between drawers. Backtracking is always allowed through open doors.
//
// Graph (E/W/N/S exits per patch, seal = opens when the room is mended):
//   Drawer I : 0 First Stitch - 1 Buttonholes - 2 Loose Ends -(key lift)-> 4
//              1 -S-> 3 Brass Key vault -E-> 2        (triangle loop)
//   Drawer II: 4 Spool Gallery -(thimble)-> 5 Threadbare - 6 Pinfall -(key lift)-> 8
//              5 -S-> 7 Second Key vault -E-> 6       (triangle loop)
//   Drawer III: 8 Velvet Deep - 9 Seamstress Row - 11 Grand Scissors (boss)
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

export const DRAWERS = [
  {
    name: 'Drawer I — Patchwork Entry', short: 'PATCHWORK ENTRY',
    wall: ['#39466b', '#46557f'], floor: ['#54679a', '#39466b'], trim: '#e8dcc3',
    unlock: 'Single stitch', hp: 5,
  },
  {
    name: 'Drawer II — Spool Gallery', short: 'SPOOL GALLERY',
    wall: ['#2e4a52', '#3d5a66'], floor: ['#4a6b74', '#33525c'], trim: '#e8dcc3',
    unlock: 'Golden thimble shield + chain of three', hp: 7,
  },
  {
    name: 'Drawer III — Velvet Deep', short: 'VELVET DEEP',
    wall: ['#4a3558', '#5a4066'], floor: ['#5a4066', '#3c2a4a'], trim: '#e8dcc3',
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
  { title: 'Buttonholes', purpose: 'Arena · three mites', map: [1, 0],
    pillars: [[200, 320], [384, 230], [568, 320]], traps: [[384, 400]],
    monsters: [['mite', 300, 260], ['mite', 480, 260], ['mite', 384, 340]], loot: [['spool', 640, 210]],
    exits: [{ dir: 'W', to: 0 }, { dir: 'E', to: 2, seal: true }, { dir: 'S', to: 3 }] },
  { title: 'Loose Ends', purpose: 'Charge arena · drag the mite', map: [2, 0],
    pillars: [[300, 210], [300, 390], [500, 300]], traps: [[620, 400], [170, 220]],
    monsters: [['beetle', 560, 280], ['mite', 430, 360]], loot: [['spool', 200, 400]],
    exits: [{ dir: 'W', to: 1 }, { dir: 'S', to: 3 }, { dir: 'E', to: 4, lock: 'key', lift: true }] },
  { title: 'Brass Key Vault', purpose: 'Loot branch · button key', map: [1, 1],
    pillars: [[220, 240], [548, 240], [384, 360]], traps: [[384, 230]],
    monsters: [['beetle', 500, 340], ['mite', 270, 340]], loot: [['key', 384, 415], ['spool', 620, 220]],
    exits: [{ dir: 'N', to: 1 }, { dir: 'E', to: 2 }] },
  { title: 'Spool Gallery', purpose: 'Hub · golden thimble', map: [0, 2],
    pillars: [[180, 240], [180, 390], [588, 240], [588, 390]], traps: [[384, 390]],
    monsters: [['beetle', 480, 280], ['mite', 300, 300]], loot: [['thimble', 384, 250]],
    exits: [{ dir: 'W', to: 2, lift: true }, { dir: 'E', to: 5, lock: 'thimble', seal: true }] },
  { title: 'Threadbare', purpose: 'Chain-of-three arena', map: [1, 2],
    pillars: [[320, 300], [470, 220], [470, 390]], traps: [[200, 400], [620, 220]],
    monsters: [['beetle', 580, 330], ['beetle', 240, 250], ['mite', 430, 320]], loot: [['spool', 384, 415]],
    exits: [{ dir: 'W', to: 4 }, { dir: 'E', to: 6, seal: true }, { dir: 'S', to: 7 }] },
  { title: 'Pinfall', purpose: 'Trap corridor', map: [2, 2],
    pillars: [[240, 300], [528, 300]], traps: [[384, 240], [384, 400], [620, 390]],
    monsters: [['beetle', 500, 260], ['mite', 300, 360], ['mite', 600, 300]], loot: [['spool', 160, 220]],
    exits: [{ dir: 'W', to: 5 }, { dir: 'S', to: 7 }, { dir: 'E', to: 8, lock: 'key', lift: true }] },
  { title: 'Second Key Vault', purpose: 'Loot branch · button key', map: [1, 3],
    pillars: [[200, 300], [384, 220], [568, 300], [384, 400]], traps: [[280, 390], [500, 390]],
    monsters: [['beetle', 540, 250], ['beetle', 240, 360]], loot: [['key', 640, 415], ['spool', 140, 220]],
    exits: [{ dir: 'N', to: 5 }, { dir: 'E', to: 6 }] },
  { title: 'Velvet Deep', purpose: 'Hub · golden needle', map: [0, 4],
    pillars: [[260, 240], [508, 240], [384, 380]], traps: [[180, 400], [588, 400]],
    monsters: [['beetle', 520, 330], ['mite', 300, 330], ['mite', 430, 260]], loot: [['spool', 384, 300]],
    exits: [{ dir: 'W', to: 6, lift: true }, { dir: 'E', to: 9, seal: true }, { dir: 'S', to: 10, lock: 'knot' }] },
  { title: 'Seamstress Row', purpose: 'Knot-pull arena', map: [1, 4],
    pillars: [[180, 320], [330, 220], [480, 390], [620, 250]], traps: [[384, 320]],
    monsters: [['beetle', 560, 360], ['beetle', 260, 260], ['mite', 450, 280]], loot: [['spool', 640, 415]],
    exits: [{ dir: 'W', to: 8 }, { dir: 'E', to: 11, seal: true }, { dir: 'S', to: 10 }] },
  { title: 'Cutting Table', purpose: 'Loot vault · knot shortcut', map: [1, 5],
    pillars: [[300, 300], [500, 300]], traps: [[384, 220], [200, 400], [568, 400]],
    monsters: [['beetle', 480, 250], ['mite', 300, 380]], loot: [['spool', 384, 415], ['spool', 620, 300]],
    exits: [{ dir: 'N', to: 9 }, { dir: 'W', to: 8, lock: 'knot' }] },
  { title: 'Grand Scissors', purpose: 'Boss · stitch the blades', map: [2, 4],
    pillars: [[170, 250], [598, 250]], traps: [[220, 400], [548, 400]],
    monsters: [], loot: [['spool', 384, 425]], boss: true,
    exits: [{ dir: 'W', to: 9 }] },
];

export const CONTROLS_LINE = 'WASD move · Click 2 monsters: stitch · Space poke · E knot pull · Wheel/+/- zoom · 0 reset zoom · Tab map · P pause · R restart · M mute';
