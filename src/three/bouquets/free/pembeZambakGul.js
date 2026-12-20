import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createPembeZambakGulBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'blush-tissue',
    ribbonHex: '#E5ACB9',
    wrapOptions: { baseR: 0.52, waistR: 0.40, topR: 1.78, yTop: 1.94, backFlare: 0.62, sheets: 22 },
    collar: { count: 14, radius: 0.96, y: 1.68 },
    foliageId: 'eucalyptus',
    foliage: [
      { pos: [-0.95, 0.92, -0.35], rot: [-0.25, 0.4, 0.55], scale: 0.92 },
      { pos: [0.96, 0.90, -0.30], rot: [-0.22, -0.5, -0.52], scale: 0.92 },
      { pos: [0.05, 0.98, -0.78], rot: [-0.45, 0.1, 0.05], scale: 0.96 },
      { pos: [-0.62, 0.88, 0.52], rot: [0.35, 0.7, 0.42], scale: 0.82 },
      { pos: [0.64, 0.88, 0.50], rot: [0.35, -0.7, -0.42], scale: 0.82 }
    ],
    flowers: [
      { id: 'stargazer-lily', variant: 'soft-pink', pos: [0.0, 2.38, -0.05], rot: [0.18, 0.3, 0.0], scale: 0.92, stemLength: 2.1, order: 0.78 },
      { id: 'stargazer-lily', variant: 'soft-pink', pos: [-0.56, 2.08, 0.28], rot: [0.42, -0.35, 0.34], scale: 0.82, stemLength: 1.85, order: 0.72 },
      { id: 'stargazer-lily', variant: 'soft-pink', pos: [0.58, 2.06, 0.26], rot: [0.40, 0.42, -0.32], scale: 0.82, stemLength: 1.85, order: 0.74 },
      { id: 'rose', variant: 'blush', pos: [0.0, 1.98, 0.56], rot: [0.46, 0.1, 0.0], scale: 1.04, stemLength: 1.7, order: 0.58 },
      { id: 'rose', variant: 'cream', pos: [-0.44, 1.96, -0.36], rot: [-0.28, 0.8, 0.22], scale: 0.96, stemLength: 1.7, order: 0.60 },
      { id: 'rose', variant: 'blush', pos: [0.46, 1.96, -0.34], rot: [-0.28, -0.7, -0.22], scale: 0.96, stemLength: 1.7, order: 0.62 },
      { id: 'rose', variant: 'cream', pos: [-0.76, 1.84, 0.05], rot: [0.15, 0.4, 0.48], scale: 0.90, stemLength: 1.6, order: 0.64 },
      { id: 'rose', variant: 'blush', pos: [0.76, 1.84, 0.05], rot: [0.15, -0.4, -0.48], scale: 0.90, stemLength: 1.6, order: 0.66 },
      { id: 'stock', variant: 'cream', pos: [-0.36, 1.90, -0.62], rot: [-0.28, 0.4, 0.24], scale: 0.96, stemLength: 1.65, order: 0.50 },
      { id: 'stock', variant: 'cream', pos: [0.36, 1.92, -0.60], rot: [-0.26, -0.4, -0.24], scale: 0.96, stemLength: 1.65, order: 0.52 },
      { id: 'stock', variant: 'cream', pos: [0.0, 2.02, -0.72], rot: [-0.32, 0.1, 0.0], scale: 1.0, stemLength: 1.75, order: 0.54 },
      { id: 'babys-breath', variant: 'snow', pos: [-0.32, 1.98, 0.42], rot: [0.32, 0.5, 0.28], scale: 0.96, stemLength: 1.6, order: 0.84 },
      { id: 'babys-breath', variant: 'snow', pos: [0.34, 1.98, 0.40], rot: [0.32, -0.5, -0.28], scale: 0.96, stemLength: 1.6, order: 0.86 },
      { id: 'babys-breath', variant: 'snow', pos: [0.0, 2.16, -0.34], rot: [-0.22, 0.0, 0.0], scale: 1.0, stemLength: 1.7, order: 0.88 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.52, 0.05], camera: { yaw: 0.08, pitch: 0.30, dist: 5.0 } },
      { id: 'pin-2', pos: [0.0, 2.08, 0.62], camera: { yaw: -0.16, pitch: 0.18, dist: 4.8 } },
      { id: 'pin-3', pos: [-0.38, 2.16, 0.42], camera: { yaw: -0.62, pitch: 0.28, dist: 5.2 } }
    ]
  });
}
