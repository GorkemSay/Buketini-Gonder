import { isPremiumBouquetId } from '../../../shared/catalog.js';
import { loadFreeBouquet } from './free/index.js';
import { loadPremiumBouquet } from './premium/index.js';

export async function loadCatalogBouquet(bouquetId) {
  if (isPremiumBouquetId(bouquetId)) {
    return loadPremiumBouquet(bouquetId);
  }
  return loadFreeBouquet(bouquetId);
}

export { loadFreeBouquet, loadPremiumBouquet };
