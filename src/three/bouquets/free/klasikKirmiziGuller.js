import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createKlasikKirmiziGullerBouquet() {
  const ringPos = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.18;
    ringPos.push({
      id: 'rose',
      variant: 'crimson',
      pos: [Math.cos(a) * 0.62, 1.98, Math.sin(a) * 0.62],
      rot: [Math.sin(a) * 0.44, -a, -Math.cos(a) * 0.44],
      scale: 0.98,
      stemLength: 1.72,
      order: 0.56 + i * 0.04
    });
  }
  const innerPos = [
    { id: 'rose', variant: 'crimson', pos: [0, 2.30, 0], rot: [0.06, 0.2, 0], scale: 1.12, stemLength: 2.05, order: 0.82 },
    { id: 'rose', variant: 'crimson', pos: [-0.34, 2.18, 0.22], rot: [0.22, 0.5, 0.26], scale: 1.02, stemLength: 1.92, order: 0.72 },
    { id: 'rose', variant: 'crimson', pos: [0.34, 2.18, 0.20], rot: [0.22, -0.5, -0.26], scale: 1.02, stemLength: 1.92, order: 0.74 },
    { id: 'rose', variant: 'crimson', pos: [-0.26, 2.20, -0.32], rot: [-0.24, 0.4, 0.20], scale: 1.00, stemLength: 1.92, order: 0.76 },
    { id: 'rose', variant: 'crimson', pos: [0.26, 2.20, -0.32], rot: [-0.24, -0.4, -0.20], scale: 1.00, stemLength: 1.92, order: 0.78 }
  ];

  return buildCuratedFreeBouquet({
    wrapId: 'classic-charcoal',
    ribbonHex: '#7B2F3D',
    wrapOptions: { baseR: 0.50, waistR: 0.38, topR: 1.70, yTop: 1.90, backFlare: 0.58, sheets: 20 },
    collar: { count: 14, radius: 0.94, y: 1.66, primary: '#496C50', secondary: '#5D8162' },
    foliageId: 'eucalyptus',
    foliage: [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2;
      return {
        pos: [Math.cos(a) * 0.88, 0.90, Math.sin(a) * 0.88],
        rot: [Math.sin(a) * 0.36, -a, -Math.cos(a) * 0.42],
        scale: 0.92
      };
    }),
    flowers: [
      ...innerPos,
      ...ringPos,
      { id: 'babys-breath', variant: 'snow', pos: [-0.46, 2.02, 0.46], rot: [0.35, 0.6, 0.3], scale: 0.92, stemLength: 1.62, order: 0.86 },
      { id: 'babys-breath', variant: 'snow', pos: [0.48, 2.02, 0.42], rot: [0.35, -0.6, -0.3], scale: 0.92, stemLength: 1.62, order: 0.88 },
      { id: 'babys-breath', variant: 'snow', pos: [0.0, 2.12, -0.58], rot: [-0.34, 0.1, 0.0], scale: 0.96, stemLength: 1.68, order: 0.90 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.42, 0.05], camera: { yaw: 0.05, pitch: 0.32, dist: 4.9 } },
      { id: 'pin-2', pos: [0.76, 1.85, 0.44], camera: { yaw: 0.92, pitch: 0.18, dist: 5.2 } },
      { id: 'pin-3', pos: [-0.48, 1.25, 0.72], camera: { yaw: -0.55, pitch: 0.02, dist: 5.4 } }
    ]
  });
}
