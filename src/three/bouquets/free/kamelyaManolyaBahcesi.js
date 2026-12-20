import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createKamelyaManolyaBahcesiBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'cream-linen',
    ribbonHex: '#d9be9c',
    wrapOptions: { baseR: 0.52, waistR: 0.39, topR: 1.74, yTop: 1.82, backFlare: 0.48, sheets: 20 },
    collar: { count: 14, radius: 0.84, y: 1.72 },
    foliageId: 'olive-branch',
    foliage: [
      { pos: [-0.88, 0.90, -0.32], scale: 0.88 },
      { pos: [0.88, 0.90, -0.30], scale: 0.88 },
      { pos: [0.0, 0.94, -0.78], scale: 0.90 },
      { pos: [-0.58, 0.88, 0.52], scale: 0.84 },
      { pos: [0.58, 0.88, 0.50], scale: 0.84 }
    ],
    flowers: [
      { id: 'magnolia', variant: 'ivory', pos: [0.0, 2.40, -0.04], scale: 0.92, order: 0.76 },
      { id: 'camellia', variant: 'blush', pos: [-0.52, 2.18, 0.32], scale: 0.94, order: 0.68 },
      { id: 'camellia', variant: 'white', pos: [0.54, 2.16, 0.30], scale: 0.92, order: 0.70 },
      { id: 'camellia', variant: 'blush', pos: [0.0, 2.04, 0.62], scale: 0.90, order: 0.60 },
      { id: 'magnolia', variant: 'rose-blush', pos: [-0.46, 2.16, -0.44], scale: 0.86, order: 0.62 },
      { id: 'magnolia', variant: 'ivory', pos: [0.46, 2.16, -0.42], scale: 0.86, order: 0.64 },
      { id: 'camellia', variant: 'white', pos: [-0.74, 2.02, -0.02], scale: 0.86, order: 0.56 },
      { id: 'camellia', variant: 'blush', pos: [0.74, 2.02, -0.02], scale: 0.86, order: 0.58 },
      { id: 'babys-breath', variant: 'snow', pos: [-0.28, 2.12, 0.44], scale: 0.92, order: 0.84 },
      { id: 'babys-breath', variant: 'snow', pos: [0.30, 2.12, 0.42], scale: 0.92, order: 0.86 },
      { id: 'babys-breath', variant: 'snow', pos: [0.0, 2.24, -0.44], scale: 0.94, order: 0.88 }
    ],
    pins: [
      { id: 'pin-1', pos: [-0.52, 2.34, 0.34], camera: { yaw: -0.62, pitch: 0.24, dist: 5.0 } },
      { id: 'pin-2', pos: [0.0, 2.54, 0.02], camera: { yaw: 0.06, pitch: 0.30, dist: 4.9 } },
      { id: 'pin-3', pos: [0.58, 2.08, 0.50], camera: { yaw: 0.68, pitch: 0.18, dist: 5.2 } }
    ]
  });
}
