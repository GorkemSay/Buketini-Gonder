import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createKasimpatiKaranfilLisyantusBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'kraft-paper',
    ribbonHex: '#BF6350',
    wrapOptions: { baseR: 0.52, waistR: 0.40, topR: 1.76, yTop: 1.92, backFlare: 0.58, sheets: 20 },
    collar: { count: 14, radius: 0.95, y: 1.66, primary: '#567855', secondary: '#6E906B' },
    foliageId: 'eucalyptus',
    foliage: [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      return {
        pos: [Math.cos(a) * 0.88, 0.92, Math.sin(a) * 0.88],
        rot: [Math.sin(a) * 0.34, -a, -Math.cos(a) * 0.40],
        scale: 0.92
      };
    }),
    flowers: [
      { id: 'chrysanthemum', variant: 'amber', pos: [0.0, 2.28, -0.02], rot: [0.14, 0.1, 0.0], scale: 1.10, stemLength: 2.02, order: 0.80 },
      { id: 'chrysanthemum', variant: 'plum', pos: [-0.46, 2.04, 0.24], rot: [0.32, -0.4, 0.30], scale: 0.98, stemLength: 1.78, order: 0.72 },
      { id: 'chrysanthemum', variant: 'cream', pos: [0.48, 2.04, 0.22], rot: [0.32, 0.4, -0.30], scale: 0.98, stemLength: 1.78, order: 0.74 },
      { id: 'chrysanthemum', variant: 'amber', pos: [0.0, 2.08, -0.52], rot: [-0.28, 0.0, 0.0], scale: 0.96, stemLength: 1.82, order: 0.76 },
      { id: 'carnation', variant: 'rose-pink', pos: [-0.20, 1.98, 0.56], rot: [0.46, 0.2, 0.18], scale: 1.0, stemLength: 1.72, order: 0.54 },
      { id: 'carnation', variant: 'ivory', pos: [0.22, 1.98, 0.54], rot: [0.46, -0.2, -0.18], scale: 1.0, stemLength: 1.72, order: 0.57 },
      { id: 'carnation', variant: 'rose-pink', pos: [-0.70, 1.88, -0.18], rot: [-0.14, 0.6, 0.42], scale: 0.96, stemLength: 1.62, order: 0.60 },
      { id: 'carnation', variant: 'ruby', pos: [0.70, 1.88, -0.18], rot: [-0.14, -0.6, -0.42], scale: 0.96, stemLength: 1.62, order: 0.63 },
      { id: 'carnation', variant: 'ivory', pos: [0.0, 1.92, 0.64], rot: [0.52, 0.0, 0.0], scale: 0.92, stemLength: 1.65, order: 0.66 },
      { id: 'lisianthus', variant: 'champagne', pos: [-0.38, 2.06, -0.40], rot: [-0.24, 0.4, 0.26], scale: 0.98, stemLength: 1.74, order: 0.82 },
      { id: 'lisianthus', variant: 'lavender', pos: [0.38, 2.06, -0.40], rot: [-0.24, -0.4, -0.26], scale: 0.98, stemLength: 1.74, order: 0.84 },
      { id: 'lisianthus', variant: 'rose', pos: [-0.46, 2.02, -0.02], rot: [0.06, 0.6, 0.34], scale: 0.92, stemLength: 1.68, order: 0.86 },
      { id: 'lisianthus', variant: 'champagne', pos: [0.46, 2.02, -0.02], rot: [0.06, -0.6, -0.34], scale: 0.92, stemLength: 1.68, order: 0.88 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.42, 0.04], camera: { yaw: 0.05, pitch: 0.30, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.22, 2.08, 0.58], camera: { yaw: -0.44, pitch: 0.20, dist: 4.9 } },
      { id: 'pin-3', pos: [0.40, 2.16, -0.38], camera: { yaw: 0.88, pitch: 0.26, dist: 5.2 } }
    ]
  });
}
