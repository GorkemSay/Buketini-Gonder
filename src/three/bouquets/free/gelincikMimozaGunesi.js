import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createGelincikMimozaGunesiBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'kraft-paper',
    ribbonHex: '#bf6350',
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
      { id: 'poppy', variant: 'scarlet', pos: [0.0, 2.38, -0.02], scale: 0.96, order: 0.78 },
      { id: 'poppy', variant: 'scarlet', pos: [-0.50, 2.16, 0.30], scale: 0.92, order: 0.68 },
      { id: 'poppy', variant: 'apricot', pos: [0.52, 2.16, 0.28], scale: 0.92, order: 0.70 },
      { id: 'poppy', variant: 'scarlet', pos: [0.0, 2.04, 0.58], scale: 0.90, order: 0.60 },
      { id: 'poppy', variant: 'apricot', pos: [-0.46, 2.18, -0.40], scale: 0.90, order: 0.64 },
      { id: 'poppy', variant: 'scarlet', pos: [0.46, 2.18, -0.38], scale: 0.90, order: 0.66 },
      { id: 'mimosa', variant: 'sun-gold', pos: [-0.72, 2.08, -0.02], scale: 0.96, order: 0.82 },
      { id: 'mimosa', variant: 'sun-gold', pos: [0.72, 2.08, -0.02], scale: 0.96, order: 0.84 },
      { id: 'mimosa', variant: 'sun-gold', pos: [0.0, 2.24, -0.50], scale: 0.98, order: 0.86 },
      { id: 'daisy', variant: 'white', pos: [-0.30, 2.10, 0.46], scale: 0.88, order: 0.88 },
      { id: 'daisy', variant: 'white', pos: [0.30, 2.10, 0.44], scale: 0.88, order: 0.90 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.52, 0.04], camera: { yaw: 0.08, pitch: 0.28, dist: 4.9 } },
      { id: 'pin-2', pos: [-0.72, 2.26, 0.02], camera: { yaw: -0.78, pitch: 0.22, dist: 5.1 } },
      { id: 'pin-3', pos: [0.52, 2.06, 0.46], camera: { yaw: 0.64, pitch: 0.18, dist: 5.2 } }
    ]
  });
}
