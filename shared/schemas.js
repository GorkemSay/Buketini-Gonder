import { z } from 'zod';
import {
  ALL_BOUQUET_IDS,
  CUSTOM_BUILDER_LIMITS,
  FREE_FILLER_FLOWER_IDS,
  FREE_FOLIAGE_IDS,
  FREE_MAIN_FLOWER_IDS,
  FREE_WRAP_IDS,
  MOODS,
  getBouquetById,
  getFlowerById,
  isPremiumBouquetId
} from './catalog.js';

const SINGLE_LINE_CONTROL_RE = /[\u0000-\u001F\u007F]/;
const MULTI_LINE_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const singleLineText = (maxLen, minLen = 0) =>
  z.string().trim().min(minLen).max(maxLen).refine(
    (v) => !SINGLE_LINE_CONTROL_RE.test(v),
    'Geçersiz kontrol karakteri içeriyor.'
  );

const multiLineText = (maxLen, minLen = 0) =>
  z.string().trim().min(minLen).max(maxLen).refine(
    (v) => !MULTI_LINE_CONTROL_RE.test(v),
    'Geçersiz kontrol karakteri içeriyor.'
  );

export const hexColorSchema = z.string().regex(HEX_COLOR_RE, 'Geçerli bir hex renk kodu girin.');
export const moodSchema = z.enum(/** @type {[string, ...string[]]} */ (MOODS));
export const localeSchema = z.enum(['tr', 'en']);

export const bloomPinSchema = z.object({
  id: singleLineText(40, 1),
  label: singleLineText(60, 1),
  text: multiLineText(280, 1)
}).strict();

function assertUniqueFlowerIds(items, pathKey, label, ctx) {
  const seen = new Set();
  for (let i = 0; i < items.length; i += 1) {
    const id = items[i].flowerId;
    if (seen.has(id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [pathKey, i, 'flowerId'],
        message: `Aynı ${label} birden fazla kez eklenemez.`
      });
    }
    seen.add(id);
  }
}

function createFlowerEntrySchema(allowedIds, maxStems) {
  const allowedSet = new Set(allowedIds);
  return z.object({
    flowerId: z.string().refine((id) => allowedSet.has(id), 'Seçilen çiçek ücretsiz tasarlayıcıda kullanılamaz.'),
    variantId: singleLineText(40, 1).optional(),
    count: z.number().int().min(CUSTOM_BUILDER_LIMITS.minStemsPerVariety).max(maxStems)
  }).strict().superRefine((entry, ctx) => {
    if (!entry.variantId) return;
    const flower = getFlowerById(entry.flowerId);
    if (!flower?.variants.some((v) => v.id === entry.variantId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['variantId'],
        message: 'Seçilen renk varyantı bu çiçeğe ait değil.'
      });
    }
  });
}

const mainFlowerEntrySchema = createFlowerEntrySchema(FREE_MAIN_FLOWER_IDS, CUSTOM_BUILDER_LIMITS.maxStemsPerVariety);
const fillerFlowerEntrySchema = createFlowerEntrySchema(FREE_FILLER_FLOWER_IDS, CUSTOM_BUILDER_LIMITS.maxFillerStemsPerVariety);

const freeWrapSet = new Set(FREE_WRAP_IDS);
const freeFoliageSet = new Set(FREE_FOLIAGE_IDS);
const allBouquetSet = new Set(ALL_BOUQUET_IDS);

export const customBouquetRecipeSchema = z.object({
  mainFlowers: z.array(mainFlowerEntrySchema)
    .min(CUSTOM_BUILDER_LIMITS.minMainVarieties)
    .max(CUSTOM_BUILDER_LIMITS.maxMainVarieties),
  fillers: z.array(fillerFlowerEntrySchema)
    .min(CUSTOM_BUILDER_LIMITS.minFillerVarieties)
    .max(CUSTOM_BUILDER_LIMITS.maxFillerVarieties)
    .default([]),
  foliageId: z.string()
    .refine((id) => freeFoliageSet.has(id), 'Seçilen yeşillik ücretsiz tasarlayıcıda kullanılamaz.')
    .default('eucalyptus'),
  wrapId: z.string().refine((id) => freeWrapSet.has(id), 'Seçilen sargı ücretsiz tasarlayıcıda kullanılamaz.'),
  ribbonHex: hexColorSchema
}).strict().superRefine((recipe, ctx) => {
  assertUniqueFlowerIds(recipe.mainFlowers, 'mainFlowers', 'ana çiçek', ctx);
  assertUniqueFlowerIds(recipe.fillers, 'fillers', 'tamamlayıcı çiçek', ctx);

  const totalStems =
    recipe.mainFlowers.reduce((sum, item) => sum + item.count, 0) +
    recipe.fillers.reduce((sum, item) => sum + item.count, 0);

  if (totalStems < CUSTOM_BUILDER_LIMITS.minTotalStems) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['mainFlowers'],
      message: `Toplam sap sayısı en az ${CUSTOM_BUILDER_LIMITS.minTotalStems} olmalıdır.`
    });
  }
  if (totalStems > CUSTOM_BUILDER_LIMITS.maxTotalStems) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['mainFlowers'],
      message: `Toplam sap sayısı en fazla ${CUSTOM_BUILDER_LIMITS.maxTotalStems} olabilir.`
    });
  }
});

const sharedItemFields = {
  title: singleLineText(80, 1),
  personalNote: multiLineText(800),
  secretPs: multiLineText(400).default(''),
  pins: z.array(bloomPinSchema).max(5).default([])
};

const catalogBouquetItemSchema = z.object({
  kind: z.literal('catalog'),
  bouquetId: z.string().refine((id) => allBouquetSet.has(id), 'Bilinmeyen buket kimliği.'),
  ...sharedItemFields
}).strict();

const customBouquetItemSchema = z.object({
  kind: z.literal('custom'),
  recipe: customBouquetRecipeSchema,
  ...sharedItemFields
}).strict();

export const giftBouquetItemSchema = z.discriminatedUnion('kind', [
  catalogBouquetItemSchema,
  customBouquetItemSchema
]);

export const envelopeSchema = z.object({
  recipientName: singleLineText(60, 1),
  addressedTo: singleLineText(80, 1),
  deliveryTag: singleLineText(40, 1),
  postageText: singleLineText(40, 1),
  sealLabel: singleLineText(16, 1)
}).strict();

export const openingLetterSchema = z.object({
  dateLabel: singleLineText(60).default(''),
  greeting: singleLineText(100, 1),
  paragraphs: z.array(multiLineText(1000, 1)).min(1).max(8),
  closing: singleLineText(80, 1),
  signature: singleLineText(80, 1),
  postmarkTop: singleLineText(24).default(''),
  postmarkMid: singleLineText(24).default(''),
  postmarkBottom: singleLineText(24).default('')
}).strict().superRefine((letter, ctx) => {
  const totalLength = letter.paragraphs.reduce((sum, p) => sum + p.length, 0);
  if (totalLength > 4000) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['paragraphs'],
      message: 'Mektup metni toplamda 4000 karakteri geçemez.'
    });
  }
});

export const atmosphereSchema = z.object({
  defaultMood: moodSchema.default('morning'),
  defaultSnow: z.boolean().default(false),
  defaultChimes: z.boolean().default(false)
}).strict();

export const lockSecretSchema = z.object({
  secret: singleLineText(32, 4),
  hint: singleLineText(120).default('')
}).strict();

export const createGiftSchema = z.object({
  locale: localeSchema.default('tr'),
  envelope: envelopeSchema,
  letter: openingLetterSchema,
  atmosphere: atmosphereSchema.default({ defaultMood: 'morning', defaultSnow: false, defaultChimes: false }),
  lock: lockSecretSchema.nullable().optional(),
  bouquets: z.array(giftBouquetItemSchema)
    .min(CUSTOM_BUILDER_LIMITS.minBouquetsPerGift)
    .max(CUSTOM_BUILDER_LIMITS.maxBouquetsPerGift)
}).strict();

export const updateGiftSchema = createGiftSchema.partial().strict();

export const unlockGiftSchema = z.object({
  secret: singleLineText(32, 1)
}).strict();

export const abuseReportSchema = z.object({
  slug: singleLineText(64, 1),
  reason: z.enum(['harassment', 'spam', 'inappropriate', 'other']),
  details: multiLineText(500).default('')
}).strict();

export function extractRequiredPremiumBouquetIds(gift) {
  const required = new Set();
  const bouquets = Array.isArray(gift?.bouquets) ? gift.bouquets : [];
  for (const item of bouquets) {
    if (item?.kind === 'catalog' && isPremiumBouquetId(item.bouquetId)) {
      const bouquet = getBouquetById(item.bouquetId);
      if (bouquet?.tier === 'premium') required.add(bouquet.id);
    }
  }
  return [...required];
}

export function validateGiftEntitlements(gift, ownedBouquetIds = []) {
  const ownedSet = new Set(ownedBouquetIds);
  const requiredPremiumIds = extractRequiredPremiumBouquetIds(gift);
  const missingPremiumIds = requiredPremiumIds.filter((id) => !ownedSet.has(id));
  return {
    ok: missingPremiumIds.length === 0,
    requiredPremiumIds,
    missingPremiumIds
  };
}
