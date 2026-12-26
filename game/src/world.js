// The sewing box: three floors, twelve patches, one connected dungeon.
// Floors hold 3, 4 and 5 patches. Every floor loops back on itself and
// hides a loot branch; the zipper lift sits in each boss patch.
const seam = (x, y, w, h) => ({ kind: 'seam', x, y, w, h });
const buttons = (x, y) => ({ kind: 'buttons', x, y, w: 64, h: 48 });
const cushion = (x, y) => ({ kind: 'cushion', x, y, w: 78, h: 52 });
const spool = (x, y) => ({ kind: 'spool', x: x - 20, y: y - 20, w: 40, h: 40 });

export const PATCHES = [
  { name: 'First Stitch', floor: 0, map: [0, 0], objective: 'Click two monsters to stitch them',
    doors: { east: 1, south: 2 },
    monsters: [['mite', 560, 140], ['beetle', 700, 300], ['mite', 430, 330]],
    loot: [['spool', 820, 90]], traps: [[640, 220], [300, 150]],
    obstacles: [seam(360, 60, 18, 150), buttons(520, 330), spool(760, 150)] },
  { name: 'Brass Key Vault', floor: 0, map: [1, 0], objective: 'Take the Brass Button Key',
    doors: { west: 0, south: 2 },
    monsters: [['hornet', 620, 130], ['crab', 700, 320]],
    loot: [['key', 800, 224]], traps: [[520, 224], [300, 330]],
    obstacles: [seam(430, 180, 190, 18), cushion(240, 110), spool(640, 360)] },
  { name: 'Loose Ends', floor: 0, map: [0, 1], objective: 'BOSS: stitch both points, then poke',
    doors: { north: 1, west: 0 }, boss: 'warden', lift: true,
    monsters: [['mite', 300, 120]], loot: [], traps: [[470, 120], [470, 330]],
    obstacles: [seam(200, 190, 18, 150), buttons(700, 90), cushion(680, 330)] },

  { name: 'Spool Gallery', floor: 1, map: [0, 0], objective: 'The spools are watching',
    doors: { east: 4, south: 5 },
    monsters: [['golem', 640, 200], ['sprite', 760, 120], ['bat', 500, 330]],
    loot: [['spool', 120, 90]], traps: [[430, 150], [700, 340], [280, 300]],
    obstacles: [spool(300, 160), spool(430, 300), seam(560, 60, 18, 130), buttons(760, 300)] },
  { name: 'Threadbare', floor: 1, map: [1, 0], objective: 'Claim the Golden Thimble',
    doors: { west: 3, south: 6 },
    monsters: [['snake', 600, 150], ['ghost', 720, 310], ['spider', 460, 300]],
    loot: [['thimble', 820, 100]], traps: [[540, 224], [300, 130], [760, 380]],
    obstacles: [seam(350, 240, 220, 18), cushion(180, 320), spool(680, 180)] },
  { name: 'Pinfall', floor: 1, map: [0, 1], objective: 'BOSS: it rolls. Mind the lane',
    doors: { north: 3, east: 6 }, boss: 'titan', lift: true,
    monsters: [['hornet', 280, 110]], loot: [], traps: [[450, 110], [450, 340], [720, 224]],
    obstacles: [buttons(240, 330), cushion(700, 80), seam(600, 300, 18, 110)] },
  { name: 'Second Key Vault', floor: 1, map: [1, 1], objective: 'Another key, another lock',
    doors: { north: 4, west: 5 },
    monsters: [['eel', 620, 140], ['slime', 720, 320], ['worm', 470, 320]],
    loot: [['key', 810, 224], ['spool', 130, 380]], traps: [[540, 224], [320, 140], [700, 90]],
    obstacles: [seam(400, 60, 18, 150), buttons(560, 340), spool(260, 260)] },
];

PATCHES.push(
  { name: 'Velvet Deep', floor: 2, map: [0, 0], objective: 'Deeper, darker, softer',
    doors: { east: 8, south: 9 },
    monsters: [['moth', 620, 130], ['turtle', 730, 310], ['bat', 480, 320]],
    loot: [['needle', 820, 90]], traps: [[540, 220], [300, 140], [720, 380], [180, 330]],
    obstacles: [seam(390, 170, 18, 170), cushion(600, 330), spool(760, 180)] },
  { name: 'Seamstress Row', floor: 2, map: [1, 0], objective: 'Her row, her rules',
    doors: { west: 7, east: 10, south: 11 },
    monsters: [['sprite', 560, 120], ['spider', 700, 300], ['ghost', 430, 320]],
    loot: [['scarf', 820, 360]], traps: [[520, 224], [300, 120], [760, 140], [640, 380]],
    obstacles: [seam(330, 60, 200, 18), buttons(580, 330), spool(240, 280)] },
  { name: 'Cutting Table', floor: 2, map: [0, 1], objective: 'Mind the edges',
    doors: { north: 7, east: 11 },
    monsters: [['eel', 600, 150], ['snake', 720, 320], ['crab', 460, 300]],
    loot: [['spool', 130, 100]], traps: [[540, 224], [320, 340], [760, 90], [200, 220]],
    obstacles: [cushion(360, 120), seam(620, 250, 190, 18), spool(800, 330)] },
  { name: 'Grand Scissors', floor: 2, map: [2, 0], objective: 'BOSS: stitch both blades, press E',
    doors: { west: 8 }, boss: 'scissors', lift: false,
    monsters: [], loot: [], traps: [[380, 110], [380, 340], [720, 110], [720, 340]],
    obstacles: [buttons(220, 90), buttons(220, 320), cushion(760, 200)] },
  { name: 'Hemline Hollow', floor: 2, map: [1, 1], objective: 'A quiet place to mend',
    doors: { north: 8, west: 9 },
    monsters: [['slime', 600, 160], ['worm', 720, 320]],
    loot: [['spool', 810, 100], ['spool', 810, 350]], traps: [[520, 224], [300, 140], [680, 380], [220, 330]],
    obstacles: [seam(420, 280, 220, 18), spool(280, 180), cushion(600, 80)] },
);

// What each lift demands before it will carry you down.
export function liftRequirements(floor, s) {
  if (floor === 0) return [
    { label: 'Defeat Buttonhole Warden', ok: s.bossesDown.has('warden') },
    { label: 'Brass Button Key', ok: s.keys > 0 },
    { label: `Stitch Lv 2 (now Lv ${s.level})`, ok: s.level >= 2 },
  ];
  if (floor === 1) return [
    { label: 'Defeat Thimble Titan', ok: s.bossesDown.has('titan') },
    { label: 'Brass Button Key', ok: s.keys > 0 },
    { label: `Stitch Lv 4 (now Lv ${s.level})`, ok: s.level >= 4 },
    { label: 'Golden Thimble', ok: s.items.has('thimble') },
  ];
  return [{ label: 'Defeat Grand Scissors', ok: s.bossesDown.has('scissors') }];
}
export const DOOR_POS = {
  north: { x: 452, y: 6 }, south: { x: 452, y: 442 },
  west: { x: 6, y: 224 }, east: { x: 898, y: 224 },
};
export const OPPOSITE = { north: 'south', south: 'north', west: 'east', east: 'west' };
