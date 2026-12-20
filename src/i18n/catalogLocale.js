import { getLocale } from './index.js';

export const BOUQUETS_EN = Object.freeze({
  'pembe-zambak-gul': {
    name: 'Pink Lily & Rose',
    shortTag: 'Romantic Classic',
    wrapLabel: 'Blush Tissue · Terracotta Satin',
    meanings: ['Grace', 'Affection', 'Sincerity'],
    meaningText: 'Soft pink roses, noble stargazer lilies, and airy baby’s breath come together in a timeless expression of gratitude and warmth.'
  },
  'klasik-kirmizi-guller': {
    name: 'Classic Red Roses',
    shortTag: 'Partner & Anniversary',
    wrapLabel: 'Classic Charcoal · Burgundy Satin',
    meanings: ['Passion', 'Devotion', 'Deep Love'],
    meaningText: 'Red roses that speak the feelings hardest to put into words, framed in matte charcoal wrap and eucalyptus sprigs.'
  },
  'gunesli-aycicegi-papatya': {
    name: 'Sunny Sunflowers & Daisy',
    shortTag: 'Joy & Energy',
    wrapLabel: 'Kraft Paper · Sage Ribbon',
    meanings: ['Joy', 'Friendship', 'Hope'],
    meaningText: 'Bright sunflowers turning toward the light and crisp meadow daisies—a cheerful thank-you for sisters and best friends.'
  },
  'zarif-beyaz-orkideler': {
    name: 'Graceful White Orchids',
    shortTag: 'Mother & Gratitude',
    wrapLabel: 'Cream Linen · Champagne Ribbon',
    meanings: ['Gratitude', 'Elegance', 'Serenity'],
    meaningText: 'With poised symmetry and pure ivory petals, Phalaenopsis orchids symbolize deep respect, care, and quiet grace.'
  },
  'lavanta-kir-papatyalari': {
    name: 'Lavender & Meadow Daisies',
    shortTag: 'Calm & Nostalgic',
    wrapLabel: 'Matte Sage · Ivory Ribbon',
    meanings: ['Calm', 'Peace', 'Loyalty'],
    meaningText: 'Violet lavender spikes and warm meadow daisies wrapped in matte sage bring a gentle breath of calm to any day.'
  },
  'pastel-sakayik-ranunkul': {
    name: 'Pastel Peony & Ranunculus',
    shortTag: 'Soft Romantic',
    wrapLabel: 'Blush Tissue · Blush Satin',
    meanings: ['Good Fortune', 'Delicacy', 'Admiration'],
    meaningText: 'Layered blush peonies and apricot ranunculus blooms form a dreamy, celebratory pastel bouquet.'
  },
  'bahar-leylak-ortanca': {
    name: 'Spring Lilac & Hydrangea',
    shortTag: 'Mother & Sister',
    wrapLabel: 'Cream Linen · Lavender Satin',
    meanings: ['Early Spring', 'Tenderness', 'Memories'],
    meaningText: 'Sky-blue hydrangea domes paired with classic lilac clusters evoke nostalgic spring mornings and family warmth.'
  },
  'kasimpati-karanfil-lisyantus': {
    name: 'Chrysanthemum, Carnation & Lisianthus',
    shortTag: 'Classic Florist Mix',
    wrapLabel: 'Kraft Paper · Terracotta Satin',
    meanings: ['Longevity', 'Admiration', 'Harmony'],
    meaningText: 'Warm autumn chrysanthemums, dusty-rose carnations, and champagne lisianthus blend into a timeless florist harmony.'
  },
  'kamelya-manolya-bahcesi': {
    name: 'Camellia & Magnolia Grace',
    shortTag: 'Refined Collection',
    wrapLabel: 'Cream Linen · Champagne Ribbon',
    meanings: ['Elegance', 'Poise', 'Warmth'],
    meaningText: 'Symmetrical layered camellias and creamy magnolia cups paired with olive branches offer calm, enduring elegance.'
  },
  'kala-beyaz-guller': {
    name: 'Calla Lily & Ivory Roses',
    shortTag: 'Modern Minimalist',
    wrapLabel: 'Matte Sage · Ivory Ribbon',
    meanings: ['Purity', 'Balance', 'Simplicity'],
    meaningText: 'Sculptural ivory calla lilies and cream roses wrapped in matte sage create a serene, modern minimalist bouquet.'
  },
  'bordo-yildiz-susen': {
    name: 'Burgundy Dahlia & Iris',
    shortTag: 'Bold & Regal',
    wrapLabel: 'Classic Charcoal · Burgundy Satin',
    meanings: ['Strength', 'Inspiration', 'Originality'],
    meaningText: 'Deep burgundy dahlias, royal violet irises, and cobalt hyacinths make a striking and unforgettable statement.'
  },
  'gelincik-mimoza-gunesi': {
    name: 'Scarlet Poppy & Mimosa',
    shortTag: 'Warm & Vibrant',
    wrapLabel: 'Kraft Paper · Terracotta Satin',
    meanings: ['Vitality', 'Spring', 'Sincerity'],
    meaningText: 'Scarlet poppies, sun-gold mimosa sprays, and crisp daisies wrapped in kraft paper bring a joyful spring breeze.'
  },
  'isiltili-gece-laleleri': {
    name: 'Luminous Night Tulips',
    shortTag: 'Special Support Edition',
    wrapLabel: 'Velvet Obsidian · Luminous Satin Bow',
    meanings: ['Wonder', 'Night Glow', 'Rarity'],
    meaningText: 'Thirteen pink LEGO tulips with glowing amber LED hearts, velvet obsidian wrap, and a luminous satin bow that shines in Starlight mode.'
  },
  'kehribar-kalpli-zambaklar': {
    name: 'Amber-Heart Stargazer Lilies',
    shortTag: 'Special Support Edition',
    wrapLabel: 'Velvet Obsidian · Luminous Satin Bow',
    meanings: ['Admiration', 'Radiance', 'Permanence'],
    meaningText: 'Seven luminous magenta micro-brick stargazer lilies with amber LED cores and balanced night bloom—a signature collector piece.'
  },
  'kristal-ay-niluferi': {
    name: 'Crystal Moon Lotus',
    shortTag: 'Special Support Edition',
    wrapLabel: 'Frosted Crystal Dome · Aurora Fireflies',
    meanings: ['Clarity', 'Stillness', 'Eternal Light'],
    meaningText: 'A pearl-cyan lotus floating inside a frosted crystal bell jar surrounded by gentle drifting aurora fireflies.'
  },
  'altin-safak-kiraz-cicegi': {
    name: 'Golden Dawn Sakura',
    shortTag: 'Special Support Edition',
    wrapLabel: 'Pearl-Gold Filigree Pedestal',
    meanings: ['Renewal', 'Refinement', 'Golden Moments'],
    meaningText: 'Sculptural brushed pearl-gold branches carrying softly glowing sakura blossoms and drifting luminous petals.'
  }
});

export const FLOWERS_EN = Object.freeze({
  rose: 'Rose',
  tulip: 'Tulip',
  'stargazer-lily': 'Stargazer Lily',
  'babys-breath': 'Baby’s Breath',
  carnation: 'Carnation',
  sunflower: 'Sunflower',
  lavender: 'Lavender',
  daisy: 'Daisy',
  stock: 'Stock Flower',
  hydrangea: 'Hydrangea',
  lilac: 'Lilac',
  lisianthus: 'Lisianthus',
  peony: 'Peony',
  ranunculus: 'Ranunculus',
  'white-orchid': 'White Orchid',
  chrysanthemum: 'Chrysanthemum',
  lotus: 'Lotus',
  sakura: 'Cherry Blossom',
  'forget-me-not': 'Forget-Me-Not',
  camellia: 'Camellia',
  dahlia: 'Dahlia',
  magnolia: 'Magnolia',
  'calla-lily': 'Calla Lily',
  iris: 'Iris',
  poppy: 'Poppy',
  hibiscus: 'Hibiscus',
  hyacinth: 'Hyacinth',
  mimosa: 'Mimosa'
});

export const CATALOG_ITEMS_EN = Object.freeze({
  eucalyptus: 'Eucalyptus',
  fern: 'Fern',
  'olive-branch': 'Olive Branch',
  'blush-tissue': 'Blush Tissue',
  'cream-linen': 'Cream Linen',
  'kraft-paper': 'Kraft Paper',
  'sage-matte': 'Matte Sage',
  'classic-charcoal': 'Classic Charcoal',
  'velvet-obsidian-luminous': 'Velvet Obsidian & Luminous Bow',
  'frosted-crystal-dome': 'Frosted Crystal Dome',
  'pearl-gold-filigree': 'Pearl-Gold Filigree Pedestal',
  terracotta: 'Terracotta',
  champagne: 'Champagne',
  sage: 'Sage',
  blush: 'Blush',
  burgundy: 'Burgundy',
  ivory: 'Ivory',
  'dusty-blue': 'Dusty Blue',
  lavender: 'Lavender'
});

export function localizeBouquet(bouquet) {
  if (!bouquet) return { name: '', shortTag: '', wrapLabel: '', meanings: [], meaningText: '' };
  if (getLocale() === 'en' && BOUQUETS_EN[bouquet.id]) {
    return BOUQUETS_EN[bouquet.id];
  }
  return {
    name: bouquet.nameTr || '',
    shortTag: bouquet.shortTagTr || '',
    wrapLabel: bouquet.wrapLabelTr || '',
    meanings: bouquet.meaningsTr || [],
    meaningText: bouquet.meaningTextTr || ''
  };
}

export function localizeFlowerName(flower) {
  if (!flower) return '';
  if (getLocale() === 'en' && FLOWERS_EN[flower.id]) return FLOWERS_EN[flower.id];
  return flower.nameTr || '';
}

export function localizeItemName(item) {
  if (!item) return '';
  if (getLocale() === 'en' && CATALOG_ITEMS_EN[item.id]) return CATALOG_ITEMS_EN[item.id];
  return item.nameTr || '';
}

const VARIANT_NAME_EN = Object.freeze({
  'Klasik Kırmızı': 'Classic Crimson',
  'Pudra Pembe': 'Blush Pink',
  'Krem Beyaz': 'Cream White',
  Mercan: 'Coral',
  'Pastel Pembe': 'Pastel Pink',
  'Açık Sarı': 'Butter Yellow',
  Leylak: 'Lilac',
  'Fuşya Pembe': 'Magenta Pink',
  'Yumuşak Pembe': 'Soft Pink',
  'Kar Beyazı': 'Snow White',
  'Gül Kurusu': 'Dusty Rose',
  Fildişi: 'Ivory',
  Yakut: 'Ruby',
  'Altın Sarısı': 'Golden Yellow',
  'Lavanta Moru': 'Lavender Violet',
  Beyaz: 'White',
  'Kır Papatyası': 'Chamomile',
  'Mürdüm Pastel': 'Pastel Mauve',
  Şeftali: 'Peach',
  Krem: 'Cream',
  'Gökyüzü Mavisi': 'Sky Blue',
  Pembe: 'Pink',
  'Klasik Leylak': 'Classic Lilac',
  'Beyaz Leylak': 'White Lilac',
  Şampanya: 'Champagne',
  'Açık Mor': 'Light Violet',
  'Gül Pembe': 'Rose Pink',
  'Krem Fildişi': 'Cream Ivory',
  'Mercan Pembe': 'Coral Pink',
  Kayısı: 'Apricot',
  Pudra: 'Blush',
  'Tereyağı Sarısı': 'Butter Yellow',
  'Saf Beyaz': 'Pure White',
  'Sonbahar Sarısı': 'Autumn Amber',
  Mürdüm: 'Plum',
  'Şafak Pembe': 'Dawn Pink',
  'Bahar Pembe': 'Spring Blossom',
  'Açık Mavi': 'Sky Blue',
  Kırmızı: 'Crimson',
  Bordo: 'Burgundy',
  'Kraliyet Moru': 'Royal Violet',
  'Gök Mavisi': 'Sky Blue',
  'Fildişi Altın': 'Ivory Gold',
  Kızıl: 'Scarlet',
  'Mercan Kırmızı': 'Coral Red',
  'Gün Batımı': 'Sunset Gold',
  'Kobalt Mavi': 'Cobalt Blue',
  'Güneş Sarısı': 'Sun Gold'
});

export function localizeVariantName(variant) {
  if (!variant) return '';
  if (getLocale() === 'en' && VARIANT_NAME_EN[variant.nameTr]) return VARIANT_NAME_EN[variant.nameTr];
  return variant.nameTr || '';
}
