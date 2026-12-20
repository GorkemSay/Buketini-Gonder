export const PREMIUM_BOUQUET_LOADERS = Object.freeze({
  'isiltili-gece-laleleri': () => import('./isiltiliGeceLaleleri.js').then((m) => m.createIsiltiliGeceLaleleriBouquet()),
  'kehribar-kalpli-zambaklar': () => import('./kehribarKalpliZambaklar.js').then((m) => m.createKehribarKalpliZambaklarBouquet()),
  'kristal-ay-niluferi': () => import('./kristalAyNiluferi.js').then((m) => m.createKristalAyNiluferiBouquet()),
  'altin-safak-kiraz-cicegi': () => import('./altinSafakKirazCicegi.js').then((m) => m.createAltinSafakKirazCicegiBouquet())
});

export async function loadPremiumBouquet(bouquetId) {
  const loader = PREMIUM_BOUQUET_LOADERS[bouquetId];
  if (!loader) {
    throw new Error(`Bouquet "${bouquetId}" is not a premium collector bouquet.`);
  }
  return loader();
}
