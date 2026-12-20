import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createPastelSakayikRanunkulBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'blush-tissue',
    ribbonHex: '#DF9FA8',
    wrapOptions: { baseR: 0.52, waistR: 0.40, topR: 1.78, yTop: 1.94, backFlare: 0.62, sheets: 22 },
    collar: { count: 14, radius: 0.96, y: 1.68, primary: '#6C8E69', secondary: '#84A380' },
    foliageId: 'eucalyptus',
    foliage: [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      return {
        pos: [Math.cos(a) * 0.88, 0.92, Math.sin(a) * 0.88],
        rot: [Math.sin(a) * 0.34, -a, -Math.cos(a) * 0.40],
        scale: 0.92
      };
    }),
    flowers: [
      { id: 'peony', variant: 'blush', pos: [0.0, 2.28, -0.02], rot: [0.12, 0.2, 0.0], scale: 1.12, stemLength: 2.02, order: 0.80 },
      { id: 'peony', variant: 'ivory', pos: [-0.48, 2.08, 0.22], rot: [0.30, -0.4, 0.32], scale: 1.02, stemLength: 1.84, order: 0.72 },
      { id: 'peony', variant: 'blush', pos: [0.48, 2.08, 0.20], rot: [0.30, 0.4, -0.32], scale: 1.02, stemLength: 1.84, order: 0.74 },
      { id: 'peony', variant: 'ivory', pos: [0.0, 2.12, -0.50], rot: [-0.28, 0.1, 0.0], scale: 1.02, stemLength: 1.86, order: 0.76 },
      { id: 'ranunculus', variant: 'apricot', pos: [-0.22, 1.98, 0.56], rot: [0.46, 0.2, 0.18], scale: 1.0, stemLength: 1.72, order: 0.52 },
      { id: 'ranunculus', variant: 'butter', pos: [0.24, 1.98, 0.54], rot: [0.46, -0.2, -0.18], scale: 1.0, stemLength: 1.72, order: 0.55 },
      { id: 'ranunculus', variant: 'blush', pos: [-0.70, 1.88, -0.18], rot: [-0.14, 0.6, 0.44], scale: 0.96, stemLength: 1.62, order: 0.58 },
      { id: 'ranunculus', variant: 'apricot', pos: [0.70, 1.88, -0.18], rot: [-0.14, -0.6, -0.44], scale: 0.96, stemLength: 1.62, order: 0.61 },
      { id: 'ranunculus', variant: 'butter', pos: [-0.36, 2.02, -0.44], rot: [-0.28, 0.4, 0.24], scale: 0.96, stemLength: 1.70, order: 0.64 },
      { id: 'ranunculus', variant: 'blush', pos: [0.38, 2.02, -0.44], rot: [-0.28, -0.4, -0.24], scale: 0.96, stemLength: 1.70, order: 0.67 },
      { id: 'babys-breath', variant: 'snow', pos: [0.0, 2.00, 0.62], rot: [0.42, 0.0, 0.0], scale: 0.90, stemLength: 1.64, order: 0.85 },
      { id: 'babys-breath', variant: 'snow', pos: [-0.54, 2.04, 0.02], rot: [0.08, 0.5, 0.34], scale: 0.90, stemLength: 1.65, order: 0.87 },
      { id: 'babys-breath', variant: 'snow', pos: [0.54, 2.04, 0.02], rot: [0.08, -0.5, -0.34], scale: 0.90, stemLength: 1.65, order: 0.89 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.44, 0.05], camera: { yaw: 0.06, pitch: 0.30, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.24, 2.08, 0.58], camera: { yaw: -0.44, pitch: 0.20, dist: 4.9 } },
      { id: 'pin-3', pos: [0.48, 2.16, 0.22], camera: { yaw: 0.62, pitch: 0.24, dist: 5.1 } }
    ]
  });
}
