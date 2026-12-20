import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createBaharLeylakOrtancaBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'cream-linen',
    ribbonHex: '#947EB0',
    wrapOptions: { baseR: 0.52, waistR: 0.40, topR: 1.78, yTop: 1.94, backFlare: 0.62, sheets: 22 },
    collar: { count: 14, radius: 0.96, y: 1.68, primary: '#567B5A', secondary: '#6F9372' },
    foliageId: 'fern',
    foliage: [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + 0.2;
      return {
        pos: [Math.cos(a) * 0.88, 0.92, Math.sin(a) * 0.88],
        rot: [Math.sin(a) * 0.40, -a + Math.PI * 0.5, -Math.cos(a) * 0.38],
        scale: 0.94
      };
    }),
    flowers: [
      { id: 'hydrangea', variant: 'sky', pos: [0.0, 2.22, 0.04], rot: [0.14, 0.2, 0.0], scale: 1.12, stemLength: 1.96, order: 0.78 },
      { id: 'hydrangea', variant: 'blush', pos: [-0.50, 1.98, 0.26], rot: [0.34, -0.4, 0.30], scale: 0.98, stemLength: 1.74, order: 0.68 },
      { id: 'hydrangea', variant: 'sky', pos: [0.50, 1.98, 0.24], rot: [0.34, 0.4, -0.30], scale: 0.98, stemLength: 1.74, order: 0.70 },
      { id: 'hydrangea', variant: 'cream', pos: [0.0, 2.02, -0.48], rot: [-0.26, 0.0, 0.0], scale: 0.96, stemLength: 1.76, order: 0.72 },
      { id: 'lilac', variant: 'classic', pos: [-0.36, 1.92, -0.56], rot: [-0.30, 0.4, 0.26], scale: 1.0, stemLength: 1.72, order: 0.52 },
      { id: 'lilac', variant: 'white', pos: [0.36, 1.94, -0.54], rot: [-0.28, -0.4, -0.26], scale: 1.0, stemLength: 1.72, order: 0.55 },
      { id: 'lilac', variant: 'classic', pos: [-0.72, 1.80, -0.10], rot: [0.08, 0.6, 0.46], scale: 0.94, stemLength: 1.60, order: 0.58 },
      { id: 'lilac', variant: 'white', pos: [0.72, 1.80, -0.10], rot: [0.08, -0.6, -0.46], scale: 0.94, stemLength: 1.60, order: 0.61 },
      { id: 'lilac', variant: 'classic', pos: [0.0, 1.98, -0.68], rot: [-0.34, 0.0, 0.0], scale: 1.02, stemLength: 1.76, order: 0.64 },
      { id: 'forget-me-not', variant: 'sky-blue', pos: [-0.22, 2.00, 0.58], rot: [0.44, 0.2, 0.20], scale: 0.96, stemLength: 1.66, order: 0.84 },
      { id: 'forget-me-not', variant: 'sky-blue', pos: [0.24, 2.00, 0.56], rot: [0.44, -0.2, -0.20], scale: 0.96, stemLength: 1.66, order: 0.86 },
      { id: 'forget-me-not', variant: 'sky-blue', pos: [0.0, 2.12, -0.26], rot: [-0.18, 0.0, 0.0], scale: 0.96, stemLength: 1.70, order: 0.88 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.40, 0.10], camera: { yaw: 0.06, pitch: 0.28, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.42, 2.46, -0.52], camera: { yaw: -0.78, pitch: 0.26, dist: 5.3 } },
      { id: 'pin-3', pos: [0.24, 2.14, 0.56], camera: { yaw: 0.42, pitch: 0.22, dist: 4.9 } }
    ]
  });
}
