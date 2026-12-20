import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createZarifBeyazOrkidelerBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'cream-linen',
    ribbonHex: '#D9BE9C',
    wrapOptions: { baseR: 0.50, waistR: 0.38, topR: 1.72, yTop: 1.92, backFlare: 0.64, sheets: 20 },
    collar: { count: 14, radius: 0.94, y: 1.66, primary: '#638968', secondary: '#7EA080' },
    foliageId: 'eucalyptus',
    foliage: [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      return {
        pos: [Math.cos(a) * 0.86, 0.92, Math.sin(a) * 0.86],
        rot: [Math.sin(a) * 0.32, -a, -Math.cos(a) * 0.38],
        scale: 0.92
      };
    }),
    flowers: [
      { id: 'white-orchid', variant: 'pure', pos: [-0.14, 1.88, -0.05], rot: [0.12, 0.15, 0.10], scale: 1.05, stemLength: 1.70, order: 0.72 },
      { id: 'white-orchid', variant: 'pure', pos: [0.18, 1.86, -0.18], rot: [-0.08, 2.2, -0.12], scale: 1.02, stemLength: 1.68, order: 0.76 },
      { id: 'white-orchid', variant: 'pure', pos: [-0.46, 1.80, 0.18], rot: [0.22, -0.75, 0.24], scale: 0.96, stemLength: 1.62, order: 0.66 },
      { id: 'white-orchid', variant: 'pure', pos: [0.44, 1.80, 0.22], rot: [0.22, 0.85, -0.22], scale: 0.96, stemLength: 1.62, order: 0.68 },
      { id: 'white-orchid', variant: 'pure', pos: [0.0, 1.84, -0.44], rot: [-0.24, 3.1, 0.05], scale: 0.96, stemLength: 1.65, order: 0.70 },
      { id: 'rose', variant: 'cream', pos: [0.0, 1.94, 0.46], rot: [0.42, 0.1, 0.0], scale: 1.02, stemLength: 1.68, order: 0.54 },
      { id: 'rose', variant: 'cream', pos: [-0.46, 1.88, -0.28], rot: [-0.22, 0.6, 0.25], scale: 0.94, stemLength: 1.62, order: 0.56 },
      { id: 'rose', variant: 'cream', pos: [0.46, 1.88, -0.28], rot: [-0.22, -0.6, -0.25], scale: 0.94, stemLength: 1.62, order: 0.58 },
      { id: 'babys-breath', variant: 'snow', pos: [-0.26, 2.02, 0.36], rot: [0.26, 0.4, 0.22], scale: 0.92, stemLength: 1.65, order: 0.84 },
      { id: 'babys-breath', variant: 'snow', pos: [0.26, 2.02, 0.36], rot: [0.26, -0.4, -0.22], scale: 0.92, stemLength: 1.65, order: 0.86 },
      { id: 'babys-breath', variant: 'snow', pos: [0.0, 2.10, -0.42], rot: [-0.24, 0.0, 0.0], scale: 0.94, stemLength: 1.68, order: 0.88 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.08, 2.38, 0.14], camera: { yaw: 0.25, pitch: 0.26, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.36, 1.32, 0.72], camera: { yaw: -0.48, pitch: 0.02, dist: 5.4 } },
      { id: 'pin-3', pos: [0.34, 2.48, 0.20], camera: { yaw: 0.52, pitch: 0.28, dist: 5.2 } }
    ]
  });
}
