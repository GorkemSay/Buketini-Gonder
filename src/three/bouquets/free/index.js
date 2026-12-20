export const FREE_BOUQUET_LOADERS = Object.freeze({
  'pembe-zambak-gul': () => import('./pembeZambakGul.js').then((m) => m.createPembeZambakGulBouquet()),
  'klasik-kirmizi-guller': () => import('./klasikKirmiziGuller.js').then((m) => m.createKlasikKirmiziGullerBouquet()),
  'gunesli-aycicegi-papatya': () => import('./gunesliAycicegiPapatya.js').then((m) => m.createGunesliAycicegiPapatyaBouquet()),
  'zarif-beyaz-orkideler': () => import('./zarifBeyazOrkideler.js').then((m) => m.createZarifBeyazOrkidelerBouquet()),
  'lavanta-kir-papatyalari': () => import('./lavantaKirPapatyalari.js').then((m) => m.createLavantaKirPapatyalariBouquet()),
  'pastel-sakayik-ranunkul': () => import('./pastelSakayikRanunkul.js').then((m) => m.createPastelSakayikRanunkulBouquet()),
  'bahar-leylak-ortanca': () => import('./baharLeylakOrtanca.js').then((m) => m.createBaharLeylakOrtancaBouquet()),
  'kasimpati-karanfil-lisyantus': () => import('./kasimpatiKaranfilLisyantus.js').then((m) => m.createKasimpatiKaranfilLisyantusBouquet())
});

export async function loadFreeBouquet(bouquetId) {
  const loader = FREE_BOUQUET_LOADERS[bouquetId];
  if (!loader) {
    throw new Error(`Bouquet "${bouquetId}" is not a free curated bouquet.`);
  }
  return loader();
}
