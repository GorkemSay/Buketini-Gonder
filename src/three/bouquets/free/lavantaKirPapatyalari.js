import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createLavantaKirPapatyalariBouquet() {
  const lavenderStems = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
    const a = (i / 9) * Math.PI * 2;
    const ringR = i % 2 === 0 ? 0.42 : 0.64;
    return {
      id: 'lavender',
      variant: 'violet',
      pos: [Math.cos(a) * ringR, 1.92 + (i % 3) * 0.08, Math.sin(a) * ringR],
      rot: [Math.sin(a) * 0.28, -a, -Math.cos(a) * 0.28],
      scale: 0.98 + (i % 2) * 0.08,
      stemLength: 1.72,
      order: 0.50 + i * 0.03
    };
  });

  return buildCuratedFreeBouquet({
    wrapId: 'sage-matte',
    ribbonHex: '#F3ECE2',
    wrapOptions: { baseR: 0.48, waistR: 0.36, topR: 1.66, yTop: 1.88, backFlare: 0.56, sheets: 20 },
    collar: { count: 14, radius: 0.90, y: 1.64, primary: '#6C8D79', secondary: '#83A18E' },
    foliageId: 'eucalyptus',
    foliage: [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + 0.15;
      return {
        pos: [Math.cos(a) * 0.84, 0.92, Math.sin(a) * 0.84],
        rot: [Math.sin(a) * 0.35, -a, -Math.cos(a) * 0.40],
        scale: 0.92
      };
    }),
    flowers: [
      ...lavenderStems,
      { id: 'daisy', variant: 'chamomile', pos: [0.0, 2.18, 0.04], rot: [0.16, 0.2, 0.0], scale: 1.06, stemLength: 1.90, order: 0.78 },
      { id: 'daisy', variant: 'white', pos: [-0.34, 2.02, 0.44], rot: [0.40, 0.3, 0.22], scale: 1.0, stemLength: 1.72, order: 0.72 },
      { id: 'daisy', variant: 'chamomile', pos: [0.36, 2.00, 0.42], rot: [0.40, -0.3, -0.22], scale: 1.0, stemLength: 1.72, order: 0.74 },
      { id: 'daisy', variant: 'white', pos: [-0.54, 1.94, -0.18], rot: [-0.12, 0.5, 0.34], scale: 0.94, stemLength: 1.66, order: 0.68 },
      { id: 'daisy', variant: 'chamomile', pos: [0.54, 1.94, -0.18], rot: [-0.12, -0.5, -0.34], scale: 0.94, stemLength: 1.66, order: 0.70 },
      { id: 'daisy', variant: 'white', pos: [0.0, 2.02, -0.52], rot: [-0.28, 0.0, 0.0], scale: 0.96, stemLength: 1.70, order: 0.76 },
      { id: 'daisy', variant: 'chamomile', pos: [-0.20, 1.94, 0.64], rot: [0.48, 0.1, 0.18], scale: 0.90, stemLength: 1.62, order: 0.80 },
      { id: 'forget-me-not', variant: 'sky-blue', pos: [0.22, 1.98, 0.22], rot: [0.25, 0.4, -0.18], scale: 0.96, stemLength: 1.65, order: 0.84 },
      { id: 'forget-me-not', variant: 'sky-blue', pos: [-0.30, 2.02, -0.32], rot: [-0.22, -0.3, 0.22], scale: 0.96, stemLength: 1.68, order: 0.86 },
      { id: 'forget-me-not', variant: 'sky-blue', pos: [0.32, 2.00, -0.34], rot: [-0.22, 0.5, -0.22], scale: 0.96, stemLength: 1.68, order: 0.88 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.52, 0.36], camera: { yaw: 0.08, pitch: 0.28, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.34, 2.08, 0.48], camera: { yaw: -0.45, pitch: 0.22, dist: 4.9 } },
      { id: 'pin-3', pos: [0.42, 1.32, 0.68], camera: { yaw: 0.52, pitch: 0.02, dist: 5.4 } }
    ]
  });
}
