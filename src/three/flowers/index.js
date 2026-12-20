import { createRoseFlower } from './rose.js';
import { createTulipFlower } from './tulip.js';
import { createStargazerLilyFlower } from './stargazerLily.js';
import { createBabysBreathFlower } from './babysBreath.js';
import { createCarnationFlower } from './carnation.js';
import { createSunflowerFlower } from './sunflower.js';
import { createLavenderFlower } from './lavender.js';
import { createDaisyFlower } from './daisy.js';
import { createStockFlower } from './stock.js';
import { createHydrangeaFlower } from './hydrangea.js';
import { createLilacFlower } from './lilac.js';
import { createLisianthusFlower } from './lisianthus.js';
import { createPeonyFlower } from './peony.js';
import { createRanunculusFlower } from './ranunculus.js';
import { createWhiteOrchidFlower } from './whiteOrchid.js';
import { createChrysanthemumFlower } from './chrysanthemum.js';
import { createLotusFlower } from './lotus.js';
import { createSakuraFlower } from './sakura.js';
import { createForgetMeNotFlower } from './forgetMeNot.js';
import { createEucalyptusSprig, createFernFrond, createFoliageSprig } from './foliage.js';

export const FLOWER_BUILDERS = Object.freeze({
  rose: createRoseFlower,
  tulip: createTulipFlower,
  'stargazer-lily': createStargazerLilyFlower,
  'babys-breath': createBabysBreathFlower,
  carnation: createCarnationFlower,
  sunflower: createSunflowerFlower,
  lavender: createLavenderFlower,
  daisy: createDaisyFlower,
  stock: createStockFlower,
  hydrangea: createHydrangeaFlower,
  lilac: createLilacFlower,
  lisianthus: createLisianthusFlower,
  peony: createPeonyFlower,
  ranunculus: createRanunculusFlower,
  'white-orchid': createWhiteOrchidFlower,
  chrysanthemum: createChrysanthemumFlower,
  lotus: createLotusFlower,
  sakura: createSakuraFlower,
  'forget-me-not': createForgetMeNotFlower
});

export function createFreeFlower(flowerId, options = {}) {
  const builder = FLOWER_BUILDERS[flowerId];
  if (!builder) {
    throw new Error(`Unknown free flower ID: "${flowerId}".`);
  }
  return builder(options);
}

export { createEucalyptusSprig, createFernFrond, createFoliageSprig };
