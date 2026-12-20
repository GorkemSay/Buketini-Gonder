import { buildCuratedFreeBouquet } from './bouquetLayout.js';

export function createGunesliAycicegiPapatyaBouquet() {
  return buildCuratedFreeBouquet({
    wrapId: 'kraft-paper',
    ribbonHex: '#4C6F5B',
    wrapOptions: { baseR: 0.52, waistR: 0.40, topR: 1.76, yTop: 1.92, backFlare: 0.54, sheets: 20 },
    collar: { count: 14, radius: 0.95, y: 1.66, primary: '#567B52', secondary: '#6D9266' },
    foliageId: 'fern',
    foliage: [0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      return {
        pos: [Math.cos(a) * 0.86, 0.92, Math.sin(a) * 0.86],
        rot: [Math.sin(a) * 0.42, -a + Math.PI * 0.5, -Math.cos(a) * 0.38],
        scale: 0.94
      };
    }),
    flowers: [
      { id: 'sunflower', variant: 'golden', pos: [0.0, 2.34, -0.05], rot: [0.12, 0.0, 0.0], scale: 1.05, stemLength: 2.08, order: 0.78 },
      { id: 'sunflower', variant: 'golden', pos: [-0.58, 2.06, 0.24], rot: [0.34, -0.45, 0.32], scale: 0.94, stemLength: 1.82, order: 0.70 },
      { id: 'sunflower', variant: 'golden', pos: [0.58, 2.06, 0.24], rot: [0.34, 0.45, -0.32], scale: 0.94, stemLength: 1.82, order: 0.72 },
      { id: 'sunflower', variant: 'golden', pos: [0.0, 2.08, -0.58], rot: [-0.28, 0.0, 0.0], scale: 0.92, stemLength: 1.82, order: 0.74 },
      { id: 'daisy', variant: 'white', pos: [-0.28, 2.04, 0.56], rot: [0.46, 0.2, 0.22], scale: 1.0, stemLength: 1.72, order: 0.54 },
      { id: 'daisy', variant: 'chamomile', pos: [0.28, 2.04, 0.56], rot: [0.46, -0.2, -0.22], scale: 1.0, stemLength: 1.72, order: 0.56 },
      { id: 'daisy', variant: 'white', pos: [-0.74, 1.88, -0.22], rot: [-0.15, 0.8, 0.45], scale: 0.96, stemLength: 1.62, order: 0.58 },
      { id: 'daisy', variant: 'chamomile', pos: [0.74, 1.88, -0.22], rot: [-0.15, -0.8, -0.45], scale: 0.96, stemLength: 1.62, order: 0.60 },
      { id: 'daisy', variant: 'white', pos: [-0.36, 2.06, -0.48], rot: [-0.32, 0.3, 0.25], scale: 0.96, stemLength: 1.70, order: 0.62 },
      { id: 'daisy', variant: 'chamomile', pos: [0.36, 2.06, -0.48], rot: [-0.32, -0.3, -0.25], scale: 0.96, stemLength: 1.70, order: 0.64 },
      { id: 'babys-breath', variant: 'snow', pos: [0.0, 2.04, 0.62], rot: [0.44, 0.0, 0.0], scale: 0.90, stemLength: 1.65, order: 0.84 },
      { id: 'babys-breath', variant: 'snow', pos: [-0.52, 2.10, -0.05], rot: [0.1, 0.5, 0.32], scale: 0.88, stemLength: 1.65, order: 0.86 },
      { id: 'babys-breath', variant: 'snow', pos: [0.52, 2.10, -0.05], rot: [0.1, -0.5, -0.32], scale: 0.88, stemLength: 1.65, order: 0.88 }
    ],
    pins: [
      { id: 'pin-1', pos: [0.0, 2.48, 0.14], camera: { yaw: 0.05, pitch: 0.26, dist: 5.0 } },
      { id: 'pin-2', pos: [-0.30, 2.10, 0.60], camera: { yaw: -0.48, pitch: 0.22, dist: 4.9 } },
      { id: 'pin-3', pos: [0.54, 1.32, 0.66], camera: { yaw: 0.56, pitch: 0.04, dist: 5.5 } }
    ]
  });
}
