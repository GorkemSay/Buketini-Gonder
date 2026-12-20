import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createKalaBeyazGullerBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'sage-matte',
    ribbonHex: '#f3ece2',
    wrapOptions: { baseR: 0.52, waistR: 0.39, topR: 1.74, yTop: 1.82, backFlare: 0.48, sheets: 20 },
    collar: { count: 14, radius: 0.84, y: 1.72 },
    foliageId: 'eucalyptus',
    foliage: [
      { pos: [-0.88, 0.90, -0.32], scale: 0.88 },
      { pos: [0.88, 0.90, -0.30], scale: 0.88 },
      { pos: [0.0, 0.94, -0.78], scale: 0.90 },
      { pos: [-0.58, 0.88, 0.52], scale: 0.84 },
      { pos: [0.58, 0.88, 0.50], scale: 0.84 }
    ],
    flowers: [
      { id: 'calla-lily', variant: 'ivory', pos: [0.0, 2.42, -0.06], scale: 0.98, order: 0.78 },
      { id: 'calla-lily', variant: 'ivory', pos: [-0.46, 2.26, -0.36], scale: 0.92, order: 0.72 },
      { id: 'calla-lily', variant: 'ivory', pos: [0.46, 2.26, -0.34], scale: 0.92, order: 0.74 },
      { id: 'rose', variant: 'cream', pos: [0.0, 2.06, 0.54], scale: 0.98, order: 0.62 },
      { id: 'rose', variant: 'cream', pos: [-0.54, 2.08, 0.28], scale: 0.94, order: 0.64 },
      { id: 'rose', variant: 'cream', pos: [0.54, 2.08, 0.28], scale: 0.94, order: 0.66 },
      { id: 'calla-lily', variant: 'blush-pink', pos: [-0.74, 2.04, -0.02], scale: 0.88, order: 0.56 },
      { id: 'calla-lily', variant: 'blush-pink', pos: [0.74, 2.04, -0.02], scale: 0.88, order: 0.58 },
      { id: 'babys-breath', variant: 'snow', pos: [-0.28, 2.16, 0.42], scale: 0.92, order: 0.84 },
      { id: 'babys-breath', variant: 'snow', pos: [0.28, 2.16, 0.42], scale: 0.92, order: 0.86 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.58, 0.0], camera: { yaw: 0.08, pitch: 0.28, dist: 5.0 } },
      { id: 'pin-2', pos: [0.0, 2.20, 0.58], camera: { yaw: -0.14, pitch: 0.18, dist: 4.8 } },
      { id: 'pin-3', pos: [-0.58, 2.10, 0.44], camera: { yaw: -0.66, pitch: 0.20, dist: 5.2 } }
    ]
  });
}
