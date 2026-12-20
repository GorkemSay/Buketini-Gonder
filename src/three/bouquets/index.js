import { isPremiumBouquetId } from '../../../shared/catalog.js';
import { loadFreeBouquet } from './free/index.js';
import { loadPremiumBouquet } from './premium/index.js';

export async function loadCatalogBouquet(bouquetId) {
  if (isPremiumBouquetId(bouquetId)) {
    return loadPremiumBouquet(bouquetId);
  }
  return loadFreeBouquet(bouquetId);
}

export async function loadBouquetItem(item) {
  if (!item || typeof item !== 'object') {
    throw new Error('Invalid bouquet item.');
  }
  if (item.kind === 'custom') {
    const mod = await import('./customAssembler.js');
    return mod.assembleCustomBouquet(item.recipe);
  }
  if (item.kind === 'catalog') {
    return loadCatalogBouquet(item.bouquetId);
  }
  throw new Error(`Unsupported bouquet kind: "${item.kind}".`);
}

export { loadFreeBouquet, loadPremiumBouquet };
