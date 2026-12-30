// Course definitions. Distances in metres along the fall line ("s"), x is across it.
// kickers: s, x (offset from the centre line), w(idth), len(gth), h(eight)
export const MAPS = [
  {
    id: 'dawn', name: 'Alpenglow Ridge', place: 'Sunrise, wide groomed piste',
    blurb: 'Rolling groomers and big, forgiving kickers in first light.',
    seed: 11, length: 2300, grade: 0.36, width: 30, curve: 46, roll: 1.5, wall: 0.55,
    mountains: 950, trees: 0.42, treeIn: 0.0, rocks: 0.35, pisted: 1, ice: 0.12, moguls: [],
    kickers: [
      { s: 190, x: 0, w: 9, len: 10, h: 1.7 }, { s: 420, x: -6, w: 9, len: 11, h: 2.3 }, { s: 640, x: 7, w: 10, len: 12, h: 2.8 },
      { s: 1130, x: 0, w: 12, len: 13, h: 3.3 }, { s: 1400, x: -8, w: 9, len: 11, h: 2.4 }, { s: 1405, x: 9, w: 9, len: 12, h: 2.9 },
      { s: 1720, x: 0, w: 12, len: 13, h: 3.4 }, { s: 1990, x: 2, w: 13, len: 14, h: 3.9 },
    ],
    rails: [{ s: 300, x: 7, len: 16 }, { s: 1560, x: -5, len: 20 }],
    lakes: [{ s: 880, len: 120, w: 62 }],
    sun: { el: 9, az: 38, color: [1.0, 0.72, 0.47], power: 5.2 },
    sky: { turbidity: 1.5, cloud: 0.44, cirrus: 0.55, tint: [0.86, 0.95, 1.22], gain: 1.0, night: 0 },
    fog: { density: 0.00016, height: 260, mist: 0.0045, shafts: 1.0 }, exposure: 1.6, snowfall: 0.12,
    grade_: { lift: [0.008, 0.0, 0.018], gain: [1.01, 0.995, 1.0], gamma: [1.0, 1.0, 1.02], shadows: [0.88, 0.97, 1.16], highs: [1.03, 1.0, 0.95], sat: 1.16, contrast: 1.12 },
  },
  {
    id: 'forest', name: 'Blackpine Hollow', place: 'Morning mist, tight tree run',
    blurb: 'Thread old-growth spruce while the sun cuts through the mist.',
    seed: 37, length: 2100, grade: 0.33, width: 13, curve: 58, roll: 2.0, wall: 0.42,
    mountains: 620, trees: 0.92, treeH: 1.4, treeIn: 0.02, rocks: 0.25, pisted: 0.25, ice: 0.05, moguls: [[760, 880]],
    kickers: [
      { s: 210, x: 0, w: 7, len: 9, h: 1.6 }, { s: 450, x: 3, w: 7, len: 10, h: 2.0 }, { s: 690, x: -3, w: 7, len: 10, h: 2.2 },
      { s: 960, x: 0, w: 8, len: 11, h: 2.5 }, { s: 1480, x: 0, w: 8, len: 11, h: 2.6 }, { s: 1800, x: -2, w: 9, len: 12, h: 3.0 },
    ],
    rails: [{ s: 340, x: -4, len: 14, log: 1 }, { s: 1640, x: 4, len: 18, log: 1 }],
    lakes: [{ s: 1210, len: 130, w: 50 }],
    sun: { el: 17, az: -15, color: [1.0, 0.87, 0.74], power: 5.6 },
    sky: { turbidity: 2.6, cloud: 0.5, cirrus: 0.4, tint: [0.80, 0.92, 1.24], gain: 0.9, night: 0 },
    fog: { density: 0.00022, height: 110, mist: 0.0095, shafts: 1.5 }, exposure: 1.05, snowfall: 0.45,
    grade_: { lift: [0.0, 0.008, 0.012], gain: [1.0, 1.0, 0.99], gamma: [0.98, 0.99, 1.0], shadows: [0.86, 0.97, 1.16], highs: [1.03, 0.995, 0.98], sat: 1.08, contrast: 1.16 },
  },
  {
    id: 'glacier', name: 'Glacier Veil', place: 'High noon, steep blue ice',
    blurb: 'The steepest, fastest line. Two frozen lakes and very little grip.',
    seed: 71, length: 2500, grade: 0.46, width: 34, curve: 38, roll: 2.3, wall: 0.7,
    mountains: 1300, trees: 0.0, treeIn: 0, rocks: 0.9, pisted: 0.35, ice: 0.6, moguls: [[1500, 1620]],
    kickers: [
      { s: 230, x: 0, w: 11, len: 11, h: 2.2 }, { s: 480, x: 8, w: 10, len: 12, h: 2.9 }, { s: 1050, x: -7, w: 11, len: 13, h: 3.2 },
      { s: 1330, x: 0, w: 13, len: 14, h: 3.9 }, { s: 2070, x: 0, w: 13, len: 14, h: 4.0 }, { s: 2280, x: 6, w: 11, len: 13, h: 3.5 },
    ],
    rails: [],
    lakes: [{ s: 740, len: 150, w: 80 }, { s: 1800, len: 130, w: 70 }],
    sun: { el: 38, az: 24, color: [1.0, 0.95, 0.87], power: 4.4 },
    sky: { turbidity: 0.7, cloud: 0.3, cirrus: 0.7, tint: [0.92, 0.98, 1.06], gain: 1.0, night: 0 },
    fog: { density: 0.00009, height: 420, mist: 0.004, shafts: 0.7 }, exposure: 1.12, snowfall: 0.05,
    grade_: { lift: [0.0, 0.004, 0.014], gain: [0.98, 1.0, 1.04], gamma: [1.0, 1.0, 1.02], shadows: [0.84, 0.98, 1.14], highs: [1.02, 1.0, 0.98], sat: 1.1, contrast: 1.1 },
  },
  {
    id: 'night', name: 'Aurora Park', place: 'Midnight, floodlit terrain park',
    blurb: 'Rails, back-to-back jumps and a half-pipe under the northern lights.',
    seed: 97, length: 1900, grade: 0.32, width: 27, curve: 20, roll: 0.8, wall: 0.48,
    mountains: 800, trees: 0.5, treeIn: 0, rocks: 0.2, pisted: 1, ice: 0.3, moguls: [],
    kickers: [
      { s: 170, x: 0, w: 10, len: 11, h: 2.2 }, { s: 380, x: -7, w: 8, len: 11, h: 2.6 }, { s: 384, x: 7, w: 8, len: 12, h: 3.1 },
      { s: 560, x: 0, w: 11, len: 13, h: 3.3 }, { s: 720, x: 0, w: 12, len: 14, h: 3.7 },
      { s: 1440, x: 0, w: 12, len: 13, h: 3.3 }, { s: 1610, x: 0, w: 13, len: 14, h: 4.0 },
    ],
    rails: [{ s: 262, x: -5, len: 18 }, { s: 268, x: 5, len: 22 }, { s: 470, x: 0, len: 20 }, { s: 1360, x: -4, len: 24 }],
    lakes: [{ s: 890, len: 100, w: 52 }], pipes: [[1010, 1280]],
    sun: { el: 34, az: -42, color: [0.55, 0.72, 1.0], power: 0.62 },
    sky: { turbidity: 1, cloud: 0.22, cirrus: 0.25, tint: [0.5, 0.75, 1.2], gain: 0.030, night: 1 },
    fog: { density: 0.0003, height: 180, mist: 0.008, shafts: 0.6 }, exposure: 3.1, snowfall: 0.3,
    lamps: true,
    grade_: { lift: [0.0, 0.006, 0.02], gain: [1.02, 1.0, 1.0], gamma: [1.0, 1.0, 1.03], shadows: [0.82, 0.98, 1.2], highs: [1.1, 1.0, 0.88], sat: 1.12, contrast: 1.08 },
  },
];

// Survival courses: one life, back to the top after any crash. Each borrows the light and
// weather of a cruise map. "sections" are [hazard, from, to, options]; see hazards.js.
const [dawn, forest, glacier, night] = MAPS;
const hard = (base, o) => ({ ...base, hard: true, kickers: [], rails: [], moguls: [], pipes: undefined, treeIn: 0, curve: 26, ...o });
MAPS.push(
  hard(dawn, {
    id: 'rush', name: 'Rush Hour', place: 'Packed piste, first chair', blurb: 'Everyone in the valley is on this run. Skiers cut across, walkers stop dead, nobody looks uphill.',
    seed: 23, length: 1500, grade: 0.36, width: 18, trees: 0.6, lakes: [{ s: 930, len: 100, w: 50 }],
    sections: [
      ['people', 110, 330, { ski: 4, stand: 2 }], ['rocks', 340, 450, { d: 0.65 }], ['people', 350, 450, { walk: 3 }],
      ['ditches', 465, 590, { gap: 60, w: [5, 7], bridge: 0.5 }], ['people', 600, 860, { ski: 8, walk: 4, stand: 3 }], ['kicker', 690, 710, { h: 2.0 }],
      ['people', 880, 980, { walk: 7 }], ['canyon', 1010, 1050, { w: 13, h: 2.5 }], ['logs', 1120, 1200, { gap: 46, wall: 0.5 }],
      ['people', 1210, 1440, { ski: 9, walk: 5, stand: 2 }], ['holes', 1230, 1430, { cell: 15, d: 0.6 }], ['trees', 1220, 1440, { cell: 13, d: 0.6 }],
    ],
  }),
  hard(forest, {
    id: 'timber', name: 'Widowmaker Woods', place: 'Tight trees, fallen logs', blurb: 'The storm brought half the forest down across the run. Jump the logs, thread the rest.',
    seed: 41, length: 1350, grade: 0.34, width: 17, treeH: 1.25, lakes: [{ s: 790, len: 90, w: 44 }],
    sections: [
      ['trees', 110, 260, { cell: 11, d: 0.6, clear: 3.4 }], ['logs', 190, 330, { gap: 52, wall: 0.2 }], ['rocks', 260, 350, { d: 0.4 }],
      ['trees', 360, 560, { cell: 7.5, d: 0.85 }], ['people', 380, 540, { walk: 3 }], ['ditches', 575, 700, { gap: 56, w: [5, 6.5] }], ['trees', 590, 720, { d: 0.5 }],
      ['people', 740, 850, { walk: 4, stand: 1 }], ['logs', 875, 1040, { gap: 44, wall: 0.6 }], ['trees', 880, 1060, { cell: 9, d: 0.7 }],
      ['canyon', 1075, 1115, { w: 12, h: 2.3 }], ['trees', 1160, 1320, { cell: 6.8, d: 0.9, clear: 2.3 }], ['logs', 1215, 1300, { gap: 42, wall: 0.4 }],
    ],
  }),
  hard(glacier, {
    id: 'crevasse', name: 'Crevasse Field', place: 'Open cracks, bare ice', blurb: 'The glacier has split. Hit the gaps with speed or you are going in.',
    seed: 83, length: 1500, grade: 0.42, width: 20, ice: 0.45, lakes: [{ s: 760, len: 110, w: 60 }],
    sections: [
      ['holes', 110, 240, { cell: 14, d: 0.6, clear: 3.2 }], ['ditches', 250, 440, { gap: 54, w: [5, 7], bridge: 0.3 }], ['rocks', 280, 440, { d: 0.45 }],
      ['canyon', 470, 510, { w: 15, h: 2.8 }], ['rocks', 560, 690, { d: 0.8 }], ['people', 710, 820, { walk: 5, stand: 2 }],
      ['holes', 840, 1010, { cell: 10, d: 0.9, clear: 1.7 }], ['people', 850, 1000, { walk: 2 }], ['ditches', 1025, 1200, { gap: 46, w: [5.5, 7.2] }],
      ['rocks', 1040, 1200, { d: 0.5 }], ['canyon', 1235, 1275, { w: 17, h: 3.0 }], ['holes', 1345, 1460, { cell: 11, d: 0.9 }], ['rocks', 1330, 1460, { cell: 9, d: 0.5 }],
    ],
  }),
  hard(night, {
    id: 'blackout', name: 'Blackout', place: 'Everything, in the dark', blurb: 'Every hazard on the mountain, lit by a few lamps. The hardest run here.',
    seed: 131, length: 1600, grade: 0.38, width: 17, trees: 0.6, pipes: [], lakes: [{ s: 1010, len: 90, w: 46 }],
    sections: [
      ['trees', 110, 230, { cell: 10, d: 0.65, clear: 3 }], ['logs', 170, 290, { gap: 50, wall: 0.3 }], ['ditches', 300, 420, { gap: 50, w: [5, 7] }], ['rocks', 300, 430, { d: 0.6 }],
      ['people', 440, 620, { ski: 6, walk: 4, stand: 2 }], ['holes', 450, 620, { cell: 14, d: 0.6 }], ['canyon', 640, 680, { w: 15, h: 2.7 }],
      ['trees', 735, 940, { cell: 7, d: 0.9, clear: 2.3 }], ['logs', 760, 940, { gap: 44, wall: 0.5 }], ['people', 960, 1060, { walk: 6 }],
      ['ditches', 1080, 1230, { gap: 44, w: [5.5, 7.2] }], ['trees', 1090, 1230, { cell: 10, d: 0.6 }], ['holes', 1240, 1390, { cell: 10.5, d: 0.9 }], ['people', 1240, 1390, { walk: 4 }],
      ['canyon', 1405, 1445, { w: 16, h: 2.9 }], ['rocks', 1500, 1575, { cell: 6.5, d: 0.85 }],
    ],
  }),
);
