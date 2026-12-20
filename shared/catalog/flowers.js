export const MOODS = Object.freeze(['morning', 'golden', 'starlight']);

export const OCCASIONS = Object.freeze(['partner', 'mother', 'sister', 'friend', 'support']);

export const CUSTOM_BUILDER_LIMITS = Object.freeze({
  minMainVarieties: 1,
  maxMainVarieties: 3,
  minFillerVarieties: 0,
  maxFillerVarieties: 2,
  minTotalStems: 5,
  maxTotalStems: 16,
  minStemsPerVariety: 1,
  maxStemsPerVariety: 9,
  maxFillerStemsPerVariety: 6,
  minBouquetsPerGift: 1,
  maxBouquetsPerGift: 4
});

export const FLOWERS = Object.freeze([
  {
    id: 'rose', nameTr: 'Gül', botanicalName: 'Rosa hybrida',
    role: 'main', tier: 'free', set: 'A', pieceEstimate: 18,
    variants: [
      { id: 'crimson', nameTr: 'Klasik Kırmızı', hex: '#b8323e' },
      { id: 'blush', nameTr: 'Pudra Pembe', hex: '#e7a1ad' },
      { id: 'cream', nameTr: 'Krem Beyaz', hex: '#f4e9dc' }
    ]
  },
  {
    id: 'tulip', nameTr: 'Lale', botanicalName: 'Tulipa gesneriana',
    role: 'main', tier: 'free', set: 'A', pieceEstimate: 12,
    variants: [
      { id: 'coral', nameTr: 'Mercan', hex: '#e07a67' },
      { id: 'pastel-pink', nameTr: 'Pastel Pembe', hex: '#f0b6c2' },
      { id: 'butter', nameTr: 'Açık Sarı', hex: '#f2d37c' },
      { id: 'lilac', nameTr: 'Leylak', hex: '#b99fd1' }
    ]
  },
  {
    id: 'stargazer-lily', nameTr: 'Stargazer Zambağı', botanicalName: 'Lilium orientalis',
    role: 'main', tier: 'free', set: 'A', pieceEstimate: 20,
    variants: [
      { id: 'magenta', nameTr: 'Fuşya Pembe', hex: '#c84b7a' },
      { id: 'soft-pink', nameTr: 'Yumuşak Pembe', hex: '#e89bb4' }
    ]
  },
  {
    id: 'babys-breath', nameTr: 'Cipso', botanicalName: 'Gypsophila paniculata',
    role: 'filler', tier: 'free', set: 'A', pieceEstimate: 11,
    variants: [{ id: 'snow', nameTr: 'Kar Beyazı', hex: '#f6f5f0' }]
  },
  {
    id: 'carnation', nameTr: 'Karanfil', botanicalName: 'Dianthus caryophyllus',
    role: 'main', tier: 'free', set: 'A', pieceEstimate: 16,
    variants: [
      { id: 'rose-pink', nameTr: 'Gül Kurusu', hex: '#d97c8c' },
      { id: 'ivory', nameTr: 'Fildişi', hex: '#f3ebe0' },
      { id: 'ruby', nameTr: 'Yakut', hex: '#a63348' }
    ]
  },
  {
    id: 'sunflower', nameTr: 'Ayçiçeği', botanicalName: 'Helianthus annuus',
    role: 'main', tier: 'free', set: 'A', pieceEstimate: 22,
    variants: [{ id: 'golden', nameTr: 'Altın Sarısı', hex: '#e8b431' }]
  },
  {
    id: 'lavender', nameTr: 'Lavanta', botanicalName: 'Lavandula angustifolia',
    role: 'filler', tier: 'free', set: 'A', pieceEstimate: 13,
    variants: [{ id: 'violet', nameTr: 'Lavanta Moru', hex: '#8f77b5' }]
  },
  {
    id: 'daisy', nameTr: 'Papatya', botanicalName: 'Bellis perennis',
    role: 'filler', tier: 'free', set: 'A', pieceEstimate: 10,
    variants: [
      { id: 'white', nameTr: 'Beyaz', hex: '#faf8f2' },
      { id: 'chamomile', nameTr: 'Kır Papatyası', hex: '#f3e7c8' }
    ]
  },
  {
    id: 'stock', nameTr: 'Şebboy', botanicalName: 'Matthiola incana',
    role: 'main', tier: 'free', set: 'A', pieceEstimate: 16,
    variants: [
      { id: 'mauve', nameTr: 'Mürdüm Pastel', hex: '#c59cb9' },
      { id: 'peach', nameTr: 'Şeftali', hex: '#e8b59a' },
      { id: 'cream', nameTr: 'Krem', hex: '#f4ece2' }
    ]
  },
  {
    id: 'hydrangea', nameTr: 'Ortanca', botanicalName: 'Hydrangea macrophylla',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 26,
    variants: [
      { id: 'sky', nameTr: 'Gökyüzü Mavisi', hex: '#8fb4d9' },
      { id: 'blush', nameTr: 'Pembe', hex: '#e2a9be' },
      { id: 'cream', nameTr: 'Krem Beyaz', hex: '#f1eee7' }
    ]
  },
  {
    id: 'lilac', nameTr: 'Leylak', botanicalName: 'Syringa vulgaris',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 22,
    variants: [
      { id: 'classic', nameTr: 'Klasik Leylak', hex: '#b395cf' },
      { id: 'white', nameTr: 'Beyaz Leylak', hex: '#f4f0f5' }
    ]
  },
  {
    id: 'lisianthus', nameTr: 'Lisyantus', botanicalName: 'Eustoma grandiflorum',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 16,
    variants: [
      { id: 'champagne', nameTr: 'Şampanya', hex: '#ebd5c4' },
      { id: 'lavender', nameTr: 'Açık Mor', hex: '#c9b3dc' },
      { id: 'rose', nameTr: 'Gül Pembe', hex: '#e3a1b4' }
    ]
  },
  {
    id: 'peony', nameTr: 'Şakayık', botanicalName: 'Paeonia lactiflora',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 24,
    variants: [
      { id: 'blush', nameTr: 'Pastel Pembe', hex: '#efb5c4' },
      { id: 'ivory', nameTr: 'Krem Fildişi', hex: '#f5ece3' },
      { id: 'coral', nameTr: 'Mercan Pembe', hex: '#e3877b' }
    ]
  },
  {
    id: 'ranunculus', nameTr: 'Ranunkül', botanicalName: 'Ranunculus asiaticus',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 20,
    variants: [
      { id: 'apricot', nameTr: 'Kayısı', hex: '#f0b28e' },
      { id: 'blush', nameTr: 'Pudra', hex: '#eab8c0' },
      { id: 'butter', nameTr: 'Tereyağı Sarısı', hex: '#f2dc96' }
    ]
  },
  {
    id: 'white-orchid', nameTr: 'Beyaz Orkide', botanicalName: 'Phalaenopsis amabilis',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 24,
    variants: [{ id: 'pure', nameTr: 'Saf Beyaz', hex: '#f8f5ef' }]
  },
  {
    id: 'chrysanthemum', nameTr: 'Kasımpatı', botanicalName: 'Chrysanthemum morifolium',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 20,
    variants: [
      { id: 'amber', nameTr: 'Sonbahar Sarısı', hex: '#df9f44' },
      { id: 'cream', nameTr: 'Krem', hex: '#efe5d6' },
      { id: 'plum', nameTr: 'Mürdüm', hex: '#9e5d7a' }
    ]
  },
  {
    id: 'lotus', nameTr: 'Nilüfer', botanicalName: 'Nelumbo nucifera',
    role: 'main', tier: 'free', set: 'B', pieceEstimate: 22,
    variants: [
      { id: 'dawn-pink', nameTr: 'Şafak Pembe', hex: '#ecc0cc' },
      { id: 'pure-white', nameTr: 'Beyaz', hex: '#f7f4ee' }
    ]
  },
  {
    id: 'sakura', nameTr: 'Kiraz Çiçeği', botanicalName: 'Prunus serrulata',
    role: 'filler', tier: 'free', set: 'B', pieceEstimate: 14,
    variants: [{ id: 'blossom', nameTr: 'Bahar Pembe', hex: '#f6cdd7' }]
  },
  {
    id: 'forget-me-not', nameTr: 'Unutma Beni', botanicalName: 'Myosotis sylvatica',
    role: 'filler', tier: 'free', set: 'B', pieceEstimate: 11,
    variants: [{ id: 'sky-blue', nameTr: 'Açık Mavi', hex: '#7eb2dc' }]
  },
  {
    id: 'camellia', nameTr: 'Kamelya', botanicalName: 'Camellia japonica',
    role: 'main', tier: 'free', set: 'C', pieceEstimate: 26,
    variants: [
      { id: 'crimson', nameTr: 'Kırmızı', hex: '#c43b52' },
      { id: 'blush', nameTr: 'Pudra Pembe', hex: '#f1b2c0' },
      { id: 'white', nameTr: 'Saf Beyaz', hex: '#f8f5f0' }
    ]
  },
  {
    id: 'dahlia', nameTr: 'Yıldız Çiçeği', botanicalName: 'Dahlia pinnata',
    role: 'main', tier: 'free', set: 'C', pieceEstimate: 28,
    variants: [
      { id: 'burgundy', nameTr: 'Bordo', hex: '#8f2546' },
      { id: 'peach', nameTr: 'Şeftali', hex: '#ef9b7e' },
      { id: 'ivory', nameTr: 'Fildişi', hex: '#f4ebe0' }
    ]
  },
  {
    id: 'magnolia', nameTr: 'Manolya', botanicalName: 'Magnolia grandiflora',
    role: 'main', tier: 'free', set: 'C', pieceEstimate: 22,
    variants: [
      { id: 'ivory', nameTr: 'Krem Beyaz', hex: '#f7f1e6' },
      { id: 'rose-blush', nameTr: 'Gül Pembe', hex: '#e8a8be' }
    ]
  },
  {
    id: 'calla-lily', nameTr: 'Kala', botanicalName: 'Zantedeschia aethiopica',
    role: 'main', tier: 'free', set: 'C', pieceEstimate: 16,
    variants: [
      { id: 'ivory', nameTr: 'Fildişi', hex: '#faf7f0' },
      { id: 'blush-pink', nameTr: 'Pudra Pembe', hex: '#eec2cf' },
      { id: 'gold', nameTr: 'Altın Sarısı', hex: '#efc65a' }
    ]
  },
  {
    id: 'iris', nameTr: 'Süsen', botanicalName: 'Iris germanica',
    role: 'main', tier: 'free', set: 'C', pieceEstimate: 20,
    variants: [
      { id: 'royal-violet', nameTr: 'Kraliyet Moru', hex: '#6f54a8' },
      { id: 'sky', nameTr: 'Gök Mavisi', hex: '#7ea7d8' },
      { id: 'ivory-gold', nameTr: 'Fildişi Altın', hex: '#f4ebd6' }
    ]
  },
  {
    id: 'poppy', nameTr: 'Gelincik', botanicalName: 'Papaver rhoeas',
    role: 'main', tier: 'free', set: 'C', pieceEstimate: 18,
    variants: [
      { id: 'scarlet', nameTr: 'Kızıl', hex: '#d9382e' },
      { id: 'apricot', nameTr: 'Kayısı', hex: '#f09a6e' },
      { id: 'white', nameTr: 'Beyaz', hex: '#f7f4ee' }
    ]
  },
  {
    id: 'hibiscus', nameTr: 'Japon Gülü', botanicalName: 'Hibiscus rosa-sinensis',
    role: 'main', tier: 'free', set: 'C', pieceEstimate: 20,
    variants: [
      { id: 'coral-red', nameTr: 'Mercan Kırmızı', hex: '#e04c56' },
      { id: 'sunset-gold', nameTr: 'Gün Batımı', hex: '#f0b34c' },
      { id: 'pink', nameTr: 'Pembe', hex: '#ea7da0' }
    ]
  },
  {
    id: 'hyacinth', nameTr: 'Sümbül', botanicalName: 'Hyacinthus orientalis',
    role: 'filler', tier: 'free', set: 'C', pieceEstimate: 18,
    variants: [
      { id: 'cobalt', nameTr: 'Kobalt Mavi', hex: '#657ec7' },
      { id: 'pink', nameTr: 'Pembe', hex: '#e89db6' },
      { id: 'cream', nameTr: 'Krem', hex: '#f5efe2' }
    ]
  },
  {
    id: 'mimosa', nameTr: 'Kır Mimozası', botanicalName: 'Acacia dealbata',
    role: 'filler', tier: 'free', set: 'C', pieceEstimate: 16,
    variants: [{ id: 'sun-gold', nameTr: 'Güneş Sarısı', hex: '#f4c83c' }]
  }
]);

export const FOLIAGE = Object.freeze([
  { id: 'eucalyptus', nameTr: 'Okaliptüs', tier: 'free', hex: '#6c8d79' },
  { id: 'fern', nameTr: 'Eğrelti Otu', tier: 'free', hex: '#4f7359' },
  { id: 'olive-branch', nameTr: 'Zeytin Dalı', tier: 'free', hex: '#6f8769' }
]);

export const WRAPS = Object.freeze([
  { id: 'blush-tissue', nameTr: 'Pudra Kâğıt', tier: 'free', hex: '#e8c4be' },
  { id: 'cream-linen', nameTr: 'Krem Keten', tier: 'free', hex: '#efe5d8' },
  { id: 'kraft-paper', nameTr: 'Kraft Kâğıt', tier: 'free', hex: '#c29c76' },
  { id: 'sage-matte', nameTr: 'Mat Adaçayı', tier: 'free', hex: '#889e8c' },
  { id: 'classic-charcoal', nameTr: 'Klasik Antrasit', tier: 'free', hex: '#44464b' },
  { id: 'velvet-obsidian-luminous', nameTr: 'Kadife Obsidiyen & Işıltılı Fiyonk', tier: 'premium', hex: '#1e1c24' },
  { id: 'frosted-crystal-dome', nameTr: 'Buzlu Kristal Fanus', tier: 'premium', hex: '#cbe7f0' },
  { id: 'pearl-gold-filigree', nameTr: 'İnci-Altın Filigran Kaide', tier: 'premium', hex: '#d4b47c' }
]);

export const RIBBON_PALETTE = Object.freeze([
  { id: 'terracotta', nameTr: 'Kiremit', hex: '#bf6350' },
  { id: 'champagne', nameTr: 'Şampanya', hex: '#d9be9c' },
  { id: 'sage', nameTr: 'Adaçayı', hex: '#4c6f5b' },
  { id: 'blush', nameTr: 'Pudra', hex: '#df9fa8' },
  { id: 'burgundy', nameTr: 'Bordo', hex: '#7b2f3d' },
  { id: 'ivory', nameTr: 'Fildişi', hex: '#f3ece2' },
  { id: 'dusty-blue', nameTr: 'Puslu Mavi', hex: '#6f8ea8' },
  { id: 'lavender', nameTr: 'Lavanta', hex: '#947eb0' }
]);
