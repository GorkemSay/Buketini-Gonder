import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createBordoYildizSusenBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'classic-charcoal',
    ribbonHex: '#7b2f3d',
    wrapOptions: { baseR: 0.52, waistR: 0.39, topR: 1.74, yTop: 1.82, backFlare: 0.48, sheets: 20 },
    collar: { count: 14, radius: 0.84, y: 1.72 },
    foliageId: 'fern',
    foliage: [
      { pos: [-0.88, 0.90, -0.32], scale: 0.88 },
      { pos: [0.88, 0.90, -0.30], scale: 0.88 },
      { pos: [0.0, 0.94, -0.78], scale: 0.90 },
      { pos: [-0.58, 0.88, 0.52], scale: 0.84 },
      { pos: [0.58, 0.88, 0.50], scale: 0.84 }
    ],
    flowers: [
      { id: 'dahlia', variant: 'burgundy', pos: [0.0, 2.40, -0.02], scale: 0.92, order: 0.78 },
      { id: 'iris', variant: 'royal-violet', pos: [-0.48, 2.24, -0.36], scale: 0.92, order: 0.72 },
      { id: 'iris', variant: 'royal-violet', pos: [0.48, 2.24, -0.34], scale: 0.92, order: 0.74 },
      { id: 'dahlia', variant: 'burgundy', pos: [-0.52, 2.12, 0.32], scale: 0.88, order: 0.64 },
      { id: 'dahlia', variant: 'burgundy', pos: [0.52, 2.12, 0.30], scale: 0.88, order: 0.66 },
      { id: 'iris', variant: 'sky', pos: [0.0, 2.08, 0.56], scale: 0.90, order: 0.60 },
      { id: 'hyacinth', variant: 'cobalt', pos: [-0.74, 2.04, -0.04], scale: 0.90, order: 0.82 },
      { id: 'hyacinth', variant: 'cobalt', pos: [0.74, 2.04, -0.04], scale: 0.90, order: 0.84 },
      { id: 'hyacinth', variant: 'cobalt', pos: [0.0, 2.22, -0.52], scale: 0.92, order: 0.86 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.54, 0.04], camera: { yaw: 0.06, pitch: 0.30, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.48, 2.38, -0.34], camera: { yaw: -0.72, pitch: 0.26, dist: 5.1 } },
      { id: 'pin-3', pos: [0.74, 2.24, 0.02], camera: { yaw: 0.82, pitch: 0.20, dist: 5.2 } }
    ]
  });
}
