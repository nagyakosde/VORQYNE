/**
 * VORQYNE webshop catalogue and cart logic.
 *
 * Exact Printful catalogue data captured 2026-12-17. Live checkout remains
 * disabled until Gewerbe + ELSTER registration and secure backend sync.
 * Sticker rule: one transparent/no-background sticker only in the app.
 * True downloadable Printful 3D model files were not available; only
 * verified mockup URLs are populated below.
 */

const tshirtLifestyle = {
  ...require('../components/ShopLifestyleTshirtA'),
  ...require('../components/ShopLifestyleTshirtB'),
};
const hoodieLifestyle = {
  ...require('../components/ShopLifestyleHoodieA'),
  ...require('../components/ShopLifestyleHoodieB'),
};
const shoeLifestyle = {
  ...require('../components/ShopLifestyleShoesA'),
  ...require('../components/ShopLifestyleShoesB'),
};
const embroideredImages = require('../components/ShopEmbroidered');
const newCategoryImages = require('../components/ShopNewCategories');
const vorqiLifestyle = require('../components/ShopVorqiLifestyle');
const kidsLifestyle = require('../components/ShopKidsLifestyle');
const giftLifestyle = {
  ...require('../components/ShopLifestyleGiftA'),
  ...require('../components/ShopLifestyleGiftB'),
};

const SHOP_CATEGORIES = [
  { id: 'clothing', name: 'Ruházat' },
  { id: 'embroidered', name: 'Hímzett' },
  { id: 'shoes', name: 'Cipő' },
  { id: 'gifts', name: 'Ajándéktárgyak' },
  { id: 'stickers', name: 'Matrica' },
  { id: 'bags', name: 'Táskák' },
  { id: 'summer', name: 'Nyári' },
  { id: 'kids', name: 'Gyerek' },
];

const COLOR_SWATCHES = {
  white: '#FFFFFF',
  'black-heather': '#3A3A3D',
  black: '#111111',
  'team-purple': '#5B2CB4',
  navy: '#172554',
  azalea: '#E75480',
  pink: '#EC4899',
  purple: '#7C3AED',
  royal: '#2456C8',
  heliconia: '#D81B74',
  'light-pink': '#F9A8D4',
  clear: '#DDE7F2',
  transparent: 'transparent',
  natural: '#D8C3A5',
  rope: '#C9B18C',
  dark: '#23232B',
};

function slug(label) {
  return String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const EU_CLOTHING_SIZES = {
  XS: 'EU 44', S: 'EU 46', M: 'EU 48', L: 'EU 50', XL: 'EU 52',
  '2XL': 'EU 54', '3XL': 'EU 56', '4XL': 'EU 58', '5XL': 'EU 60',
};

function pricedVariants(entries) {
  return entries.map(([label, priceCents]) => ({
    id: slug(label),
    label,
    displayLabel: EU_CLOTHING_SIZES[label] ? `${EU_CLOTHING_SIZES[label]} (${label})` : label,
    priceCents,
  }));
}

function color(id, label, options = {}) {
  return {
    id,
    label,
    confirmed: true,
    swatch: COLOR_SWATCHES[id] || null,
    mockupImages: options.mockupImages || [],
    threeDImages: options.threeDImages || [],
    lifestyleImages: options.lifestyleImages || [],
    variantPrices: options.variantPrices || null,
    availableVariantIds: options.availableVariantIds || null,
    unavailableVariantIds: options.unavailableVariantIds || [],
  };
}

function priceMap(entries) {
  return Object.fromEntries(entries.map(([label, priceCents]) => [slug(label), priceCents]));
}

function availableIds(labels) {
  return labels.map(slug);
}

const TSHIRT_WHITE = [
  ['XS', 1400], ['S', 1400], ['M', 1400], ['L', 1400], ['XL', 1400],
  ['2XL', 1550], ['3XL', 1700], ['4XL', 1900],
];
const TSHIRT_COLOR = [
  ['S', 1400], ['M', 1400], ['L', 1400], ['XL', 1400], ['2XL', 1550],
];
const HOODIE_WHITE = [
  ['S', 2550], ['M', 2550], ['L', 2550], ['XL', 2550],
  ['2XL', 2700], ['3XL', 2900], ['4XL', 3050], ['5XL', 3200],
];
const HOODIE_COLOR = [
  ['S', 2550], ['M', 2550], ['L', 2550], ['XL', 2550], ['2XL', 2700],
];
// Kids sizes (Gildan youth XS–XL): customers see the age group and the EU
// body-height in cm; Printful variant keys stay XS–XL.
const KIDS_SIZE_LABELS = [
  ['XS', 'Gyerek 110 cm (XS)'],
  ['S', 'Gyerek 116 cm (S)'],
  ['M', 'Gyerek 122–128 cm (M)'],
  ['L', 'Gyerek 134–152 cm (L)'],
  ['XL', 'Ifjúsági 158–176 cm (XL)'],
];

function kidsVariants(priceCents) {
  return KIDS_SIZE_LABELS.map(([label, displayLabel]) => ({
    id: slug(label),
    label,
    displayLabel,
    priceCents,
  }));
}
// Printful variant keys stay US men's sizes; customers always see EU sizes.
const SHOE_SIZES = [
  ['US 5', 'EU 37,5'], ['US 5.5', 'EU 38'], ['US 6', 'EU 38,5'],
  ['US 6.5', 'EU 39'], ['US 7', 'EU 40'], ['US 7.5', 'EU 40,5'],
  ['US 8', 'EU 41'], ['US 8.5', 'EU 42'], ['US 9', 'EU 42,5'],
  ['US 9.5', 'EU 43'], ['US 10', 'EU 44'], ['US 10.5', 'EU 44,5'],
  ['US 11', 'EU 45'], ['US 11.5', 'EU 45,5'], ['US 12', 'EU 46'],
  ['US 12.5', 'EU 47'], ['US 13', 'EU 47,5'],
];

function shoeProduct({ id, name, englishName, priceCents, lifestylePrefix, mockupImagesByColor = {} }) {
  return {
    id,
    name,
    englishName,
    categoryId: 'shoes',
    imageIndex: 0,
    variantLabel: 'EU méret',
    purchasable: true,
    availabilityPending: false,
    colorListPending: false,
    sizeListPending: false,
    priceMinCents: priceCents,
    priceMaxCents: priceCents,
    variants: SHOE_SIZES.map(([printfulLabel, label]) => ({ id: slug(printfulLabel), label, displayLabel: label, printfulLabel, priceCents })),
    colorOptions: [
      color('black', 'Fekete', {
        mockupImages: mockupImagesByColor.black || [],
        lifestyleImages: [{ uri: shoeLifestyle[`${lifestylePrefix}-black`], label: 'VORQYNE személyes kép · Fekete' }],
      }),
      color('white', 'Fehér', {
        mockupImages: mockupImagesByColor.white || [],
        lifestyleImages: [{ uri: shoeLifestyle[`${lifestylePrefix}-white`], label: 'VORQYNE személyes kép · Fehér' }],
      }),
    ],
  };
}

const SHOP_PRODUCTS = [
  {
    id: 'winged-v-t-shirt',
    printfulProductId: 509979821,
    name: 'VORQYNE Póló',
    categoryId: 'clothing',
    imageIndex: 1,
    variantLabel: 'EU méret',
    colorListPending: false,
    priceMinCents: 1400,
    priceMaxCents: 1900,
    variants: pricedVariants(TSHIRT_WHITE),
    colorOptions: [
      color('white', 'Fehér', {
        mockupImages: [], // low-res Printful _thumb removed; high-res embedded lifestyle leads
        lifestyleImages: [{ uri: tshirtLifestyle.white, label: 'VORQYNE személyes kép · Fehér' }],
        variantPrices: priceMap(TSHIRT_WHITE),
        availableVariantIds: availableIds(TSHIRT_WHITE.map(([label]) => label)),
        unavailableVariantIds: ['xs'],
      }),
      color('black-heather', 'Black Heather', {
        lifestyleImages: [{ uri: tshirtLifestyle['black-heather'], label: 'VORQYNE személyes kép · Black Heather' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('black', 'Fekete', {
        lifestyleImages: [{ uri: tshirtLifestyle.black, label: 'VORQYNE személyes kép · Fekete' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('team-purple', 'Team Purple', {
        lifestyleImages: [{ uri: tshirtLifestyle['team-purple'], label: 'VORQYNE személyes kép · Team Purple' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('navy', 'Navy', {
        lifestyleImages: [{ uri: tshirtLifestyle.navy, label: 'VORQYNE személyes kép · Navy' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('pink', 'Pink', {
        lifestyleImages: [{ uri: tshirtLifestyle.pink, label: 'VORQYNE személyes kép · Pink' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
    ],
  },
  {
    id: 'winged-v-hoodie',
    printfulProductId: 509916381,
    name: 'VORQYNE Kapucnis',
    categoryId: 'clothing',
    imageIndex: 2,
    variantLabel: 'EU méret',
    colorListPending: false,
    priceMinCents: 2550,
    priceMaxCents: 3200,
    variants: pricedVariants(HOODIE_WHITE),
    colorOptions: [
      ['white', 'Fehér', HOODIE_WHITE],
      ['black', 'Fekete', HOODIE_COLOR],
      ['navy', 'Navy', HOODIE_COLOR],
      ['purple', 'Purple', HOODIE_COLOR],
      ['royal', 'Royal', HOODIE_COLOR],
      ['heliconia', 'Heliconia', HOODIE_COLOR],
      ['light-pink', 'Light Pink', HOODIE_COLOR],
    ].map(([id, label, entries]) => color(id, label, {
      mockupImages: [], // low-res Printful _thumb removed; high-res embedded lifestyle leads
      lifestyleImages: [{ uri: hoodieLifestyle[id], label: `VORQYNE személyes kép · ${label}` }],
      variantPrices: priceMap(entries),
      availableVariantIds: availableIds(entries.map(([size]) => size)),
    })),
  },
  {
    id: 'vorqi-t-shirt',
    printfulProductId: 514620602,
    name: 'VORQI Póló',
    englishName: 'VORQI T-Shirt',
    categoryId: 'clothing',
    imageIndex: 17,
    variantLabel: 'EU méret',
    colorListPending: false,
    description: 'Unisex póló · elöl nyomtatott VORQI grafikával',
    priceMinCents: 1400,
    priceMaxCents: 1900,
    variants: pricedVariants(TSHIRT_WHITE),
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: vorqiLifestyle['tee-white'], label: 'VORQI személyes kép · Fehér' }],
        variantPrices: priceMap(TSHIRT_WHITE),
        availableVariantIds: availableIds(TSHIRT_WHITE.map(([label]) => label)),
        unavailableVariantIds: ['xs'],
      }),
      color('black-heather', 'Black Heather', {
        lifestyleImages: [{ uri: vorqiLifestyle['tee-black-heather'], label: 'VORQI személyes kép · Black Heather' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('black', 'Fekete', {
        lifestyleImages: [{ uri: vorqiLifestyle['tee-black'], label: 'VORQI személyes kép · Fekete' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('team-purple', 'Team Purple', {
        lifestyleImages: [{ uri: vorqiLifestyle['tee-team-purple'], label: 'VORQI személyes kép · Team Purple' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('navy', 'Navy', {
        lifestyleImages: [{ uri: vorqiLifestyle['tee-navy'], label: 'VORQI személyes kép · Navy' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
      color('pink', 'Pink', {
        lifestyleImages: [{ uri: vorqiLifestyle['tee-pink'], label: 'VORQI személyes kép · Pink' }],
        variantPrices: priceMap(TSHIRT_COLOR),
        availableVariantIds: availableIds(TSHIRT_COLOR.map(([label]) => label)),
      }),
    ],
  },
  {
    id: 'vorqi-hoodie',
    printfulProductId: 514622237,
    name: 'VORQI Kapucnis',
    englishName: 'VORQI Hoodie',
    categoryId: 'clothing',
    imageIndex: 18,
    variantLabel: 'EU méret',
    colorListPending: false,
    description: 'Unisex kapucnis · elöl nyomtatott VORQI grafikával',
    priceMinCents: 2550,
    priceMaxCents: 3200,
    variants: pricedVariants(HOODIE_WHITE),
    colorOptions: [
      ['white', 'Fehér', HOODIE_WHITE],
      ['black', 'Fekete', HOODIE_COLOR],
    ].map(([id, label, entries]) => color(id, label, {
      lifestyleImages: [{ uri: vorqiLifestyle[`hoodie-${id}`], label: `VORQI személyes kép · ${label}` }],
      variantPrices: priceMap(entries),
      availableVariantIds: availableIds(entries.map(([size]) => size)),
    })),
  },
  {
    id: 'winged-v-cap',
    printfulProductId: 509923137,
    name: 'VORQYNE Sapka',
    categoryId: 'clothing',
    imageIndex: 3,
    variantLabel: 'Méret',
    colorListPending: false,
    priceMinCents: 1900,
    priceMaxCents: 1900,
    variants: [{ id: 'one-size', label: 'Egy méret', priceCents: 1900 }],
    colorOptions: [
      color('black', 'Fekete', {
        mockupImages: [], // low-res Printful _thumb removed; high-res embedded lifestyle leads
        lifestyleImages: [{ uri: giftLifestyle['cap-black'], label: 'VORQYNE személyes kép · Fekete' }],
      }),
    ],
  },
  shoeProduct({
    id: 'winged-v-athletic-shoes',
    name: 'VORQYNE Sportcipő',
    englishName: 'Athletic',
    priceCents: 5150,
    lifestylePrefix: 'athletic',
  }),
  shoeProduct({
    id: 'winged-v-high-top-shoes',
    name: 'VORQYNE Magas szárú cipő',
    englishName: 'High Top Canvas',
    priceCents: 5250,
    lifestylePrefix: 'high-top',
  }),
  shoeProduct({
    id: 'winged-v-slip-on-shoes',
    name: 'VORQYNE Belebújós cipő',
    englishName: 'Slip-On Canvas',
    priceCents: 5000,
    lifestylePrefix: 'slip-on',
  }),
  shoeProduct({
    id: 'winged-v-lace-up-shoes',
    name: 'VORQYNE Fűzős cipő',
    englishName: 'Lace-Up Canvas',
    priceCents: 5150,
    lifestylePrefix: 'lace-up',
    mockupImagesByColor: {}, // low-res Printful _thumb removed
  }),
  {
    id: 'winged-v-mug',
    printfulProductId: 509919826,
    name: 'VORQYNE Bögre',
    categoryId: 'gifts',
    imageIndex: 4,
    variantLabel: 'Űrtartalom',
    colorListPending: false,
    priceMinCents: 750,
    priceMaxCents: 1300,
    // Printful variant ids/labels stay in oz internally; customers see ml.
    variants: [
      { id: '11-oz', label: '325 ml', displayLabel: '325 ml', printfulLabel: '11 oz', priceCents: 750 },
      { id: '15-oz', label: '443 ml', displayLabel: '443 ml', printfulLabel: '15 oz', priceCents: 1000 },
      { id: '20-oz', label: '591 ml', displayLabel: '591 ml', printfulLabel: '20 oz', priceCents: 1300 },
    ],
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: giftLifestyle['mug-white'], label: 'VORQYNE személyes kép · Fehér' }],
      }),
    ],
  },
  {
    id: 'vorqi-mug',
    printfulProductId: 514628636,
    name: 'VORQI Bögre',
    englishName: 'VORQI Mug',
    categoryId: 'gifts',
    imageIndex: 19,
    variantLabel: 'Űrtartalom',
    colorListPending: false,
    description: 'Fehér kerámia bögre · nyomtatott VORQI grafikával',
    priceMinCents: 750,
    priceMaxCents: 1300,
    // Printful variant ids/labels stay in oz internally; customers see ml.
    variants: [
      { id: '11-oz', label: '325 ml', displayLabel: '325 ml', printfulLabel: '11 oz', priceCents: 750 },
      { id: '15-oz', label: '443 ml', displayLabel: '443 ml', printfulLabel: '15 oz', priceCents: 1000 },
      { id: '20-oz', label: '591 ml', displayLabel: '591 ml', printfulLabel: '20 oz', priceCents: 1300 },
    ],
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: vorqiLifestyle['mug-white'], label: 'VORQI személyes kép · Fehér' }],
      }),
    ],
  },
  {
    id: 'winged-v-iphone-case',
    printfulProductId: 509920923,
    name: 'VORQYNE iPhone tok',
    categoryId: 'gifts',
    imageIndex: 5,
    variantLabel: 'Modell',
    colorListPending: false,
    priceMinCents: 2150,
    priceMaxCents: 2150,
    variants: [{ id: 'model-pending', label: 'Pontos modell később', priceCents: 2150 }],
    modelListPending: true,
    modelCount: 29,
    colorOptions: [
      color('clear', 'Clear', {
        mockupImages: [], // low-res Printful _thumb removed; high-res embedded lifestyle leads
        lifestyleImages: [{ uri: giftLifestyle['iphone-clear'], label: 'VORQYNE személyes kép · Clear' }],
      }),
    ],
  },
  {
    id: 'winged-v-samsung-case',
    printfulProductId: 509921815,
    name: 'VORQYNE Samsung tok',
    categoryId: 'gifts',
    imageIndex: 5,
    variantLabel: 'Modell',
    colorListPending: false,
    priceMinCents: 2150,
    priceMaxCents: 2150,
    variants: [{ id: 'model-pending', label: 'Pontos modell később', priceCents: 2150 }],
    modelListPending: true,
    modelCount: 23,
    colorOptions: [
      color('clear', 'Clear', {
        lifestyleImages: [{ uri: giftLifestyle['samsung-clear'], label: 'VORQYNE személyes kép · Clear' }],
      }),
    ],
  },
  {
    id: 'winged-v-sticker-transparent',
    name: 'VORQYNE Matrica',
    categoryId: 'stickers',
    imageIndex: 6,
    variantLabel: 'Méret',
    colorListPending: false,
    priceMinCents: 300,
    priceMaxCents: 350,
    variants: [
      { id: '4x4', label: '4" × 4"', priceCents: 300 },
      { id: '5-5x5-5', label: '5,5" × 5,5"', priceCents: 350 },
    ],
    colorOptions: [color('transparent', 'Logó háttérszín nélkül')],
  },
  {
    id: 'winged-v-embroidered-cap',
    printfulProductId: 512669259,
    name: 'VORQYNE Hímzett Sapka',
    englishName: 'Embroidered Classic Dad Hat',
    categoryId: 'embroidered',
    imageIndex: 7,
    variantLabel: 'Méret',
    colorListPending: false,
    singleCatalogEntry: true,
    description: 'Yupoong 6245CM · 100% pamut · elöl középen hímzett szárnyas V logó',
    priceMinCents: 2250,
    priceMaxCents: 2250,
    variants: [{ id: 'one-size', label: 'Egy méret', priceCents: 2250 }],
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: embroideredImages['embroidered-cap-white'], label: 'VORQYNE személyes kép · Fehér' }],
      }),
    ],
  },
  {
    id: 'winged-v-embroidered-hoodie',
    printfulProductId: 512670368,
    name: 'VORQYNE Hímzett Kapucnis',
    englishName: 'Embroidered Hoodie',
    categoryId: 'embroidered',
    imageIndex: 8,
    variantLabel: 'EU méret',
    colorListPending: false,
    singleCatalogEntry: true,
    description: 'Bal mellkason hímzett, hátul nagy nyomtatott szárnyas V logó',
    priceMinCents: 3250,
    priceMaxCents: 3400,
    variants: pricedVariants([
      ['S', 3250], ['M', 3250], ['L', 3250], ['XL', 3250], ['2XL', 3400],
    ]),
    colorOptions: [
      color('black', 'Fekete', {
        lifestyleImages: [
          { uri: embroideredImages['embroidered-hoodie-black'], label: 'VORQYNE személyes kép · Fekete' },
          { uri: embroideredImages['embroidered-hoodie-back-black'], label: 'Hátul nyomtatott szárnyas V · Fekete' },
        ],
      }),
    ],
  },
  {
    id: 'winged-v-women-t-shirt', name: 'VORQYNE Női Póló', englishName: "Women's Relaxed T-Shirt",
    categoryId: 'clothing', imageIndex: 9, variantLabel: 'EU méret', colorListPending: false, singleCatalogEntry: true,
    description: 'Bella+Canvas 6400 · fehér · elöl nyomtatott szárnyas V logó',
    priceMinCents: 1950, priceMaxCents: 2150,
    variants: pricedVariants([['S',1950],['M',1950],['L',1950],['XL',1950],['2XL',2150]]),
    colorOptions: [color('white','Fehér',{lifestyleImages:[{uri:newCategoryImages['women-tee'],label:'VORQYNE személyes kép · Fehér'}]})],
  },
  {
    id: 'winged-v-women-crop-hoodie', name: 'VORQYNE Női Crop Kapucnis', englishName: "Women's Cropped Hoodie",
    categoryId: 'clothing', imageIndex: 10, variantLabel: 'EU méret', colorListPending: false, singleCatalogEntry: true,
    description: 'Bella+Canvas 7502 · fekete · elöl nyomtatott szárnyas V logó',
    priceMinCents: 3570, priceMaxCents: 3570,
    variants: pricedVariants([['S',3570],['M',3570],['L',3570],['XL',3570],['2XL',3570]]),
    colorOptions: [color('black','Fekete',{lifestyleImages:[{uri:newCategoryImages['women-crop'],label:'VORQYNE személyes kép · Fekete'}]})],
  },
  {
    id: 'winged-v-cotton-tote', name: 'VORQYNE Pamut Tote Táska', englishName: 'Cotton Tote Bag',
    categoryId: 'bags', imageIndex: 11, variantLabel: 'Méret', colorListPending: false, singleCatalogEntry: true,
    description: 'BagBase W101 · natural pamut · elöl nyomtatott szárnyas V logó',
    priceMinCents: 1200, priceMaxCents: 1200,
    variants: [{id:'one-size',label:'Egy méret',priceCents:1200}],
    colorOptions: [color('natural','Natural',{lifestyleImages:[{uri:newCategoryImages['tote'],label:'VORQYNE személyes kép · Natural'}]})],
  },
  {
    id: 'winged-v-backpack', name: 'VORQYNE Hátizsák', englishName: 'All-Over Print Backpack',
    categoryId: 'bags', imageIndex: 12, variantLabel: 'Méret', colorListPending: false, singleCatalogEntry: true,
    description: 'Fehér · elöl nyomtatott szárnyas V logó',
    priceMinCents: 4350, priceMaxCents: 4350,
    variants: [{id:'one-size',label:'Egy méret',priceCents:4350}],
    colorOptions: [color('white','Fehér',{lifestyleImages:[{uri:newCategoryImages['backpack'],label:'VORQYNE személyes kép · Fehér'}]})],
  },
  {
    id: 'winged-v-blanket', name: 'VORQYNE Takaró', englishName: 'Throw Blanket',
    categoryId: 'gifts', imageIndex: 13, variantLabel: 'Méret', colorListPending: false, singleCatalogEntry: true,
    description: 'Fehér takaró · középen nyomtatott szárnyas V logó',
    priceMinCents: 2850, priceMaxCents: 2950,
    variants: [
      {id:'76x102',label:'76 × 102 cm',displayLabel:'76 × 102 cm',priceCents:2850},
      {id:'127x152',label:'127 × 152 cm',displayLabel:'127 × 152 cm',priceCents:2950},
    ],
    colorOptions: [color('white','Fehér',{lifestyleImages:[{uri:newCategoryImages['blanket'],label:'VORQYNE személyes kép · Fehér'}]})],
  },
  {
    id: 'winged-v-pillow', name: 'VORQYNE Párna', englishName: 'Pillow',
    categoryId: 'gifts', imageIndex: 14, variantLabel: 'Méret', colorListPending: false, singleCatalogEntry: true,
    description: 'Fehér párna · középen nyomtatott szárnyas V logó',
    priceMinCents: 1800, priceMaxCents: 2550,
    variants: [
      {id:'36x36',label:'36 × 36 cm',displayLabel:'36 × 36 cm',priceCents:1800},
      {id:'46x46',label:'46 × 46 cm',displayLabel:'46 × 46 cm',priceCents:2150},
      {id:'56x56',label:'56 × 56 cm',displayLabel:'56 × 56 cm',priceCents:2550},
    ],
    colorOptions: [color('white','Fehér',{lifestyleImages:[{uri:newCategoryImages['pillow'],label:'VORQYNE személyes kép · Fehér'}]})],
  },
  {
    id: 'winged-v-apron', name: 'VORQYNE Bio Pamut Kötény', englishName: 'Organic Cotton Apron',
    categoryId: 'gifts', imageIndex: 15, variantLabel: 'Méret', colorListPending: false, singleCatalogEntry: true,
    description: "SOL'S bio pamut · rope · elöl nyomtatott szárnyas V logó",
    priceMinCents: 2550, priceMaxCents: 2550,
    variants: [{id:'one-size',label:'Egy méret',priceCents:2550}],
    colorOptions: [color('rope','Rope',{lifestyleImages:[{uri:newCategoryImages['apron'],label:'VORQYNE személyes kép · Rope'}]})],
  },
  {
    id: 'winged-v-beach-towel', name: 'VORQYNE Strandtörölköző', englishName: 'Beach Towel',
    categoryId: 'summer', imageIndex: 16, variantLabel: 'Méret', colorListPending: false, singleCatalogEntry: true,
    description: 'Fehér strandtörölköző · nagy nyomtatott szárnyas V logó',
    priceMinCents: 3275, priceMaxCents: 3475,
    variants: [
      {id:'76x152',label:'76 × 152 cm',displayLabel:'76 × 152 cm',priceCents:3275},
      {id:'91x183',label:'91 × 183 cm',displayLabel:'91 × 183 cm',priceCents:3475},
    ],
    colorOptions: [color('white','Fehér',{lifestyleImages:[{uri:newCategoryImages['towel'],label:'VORQYNE személyes kép · Fehér'}]})],
  },
  {
    id: 'vorqi-kids-t-shirt',
    printfulProductId: 514679508,
    name: 'VORQI Gyerek Póló',
    englishName: 'VORQI Kids T-Shirt',
    categoryId: 'kids',
    imageIndex: 20,
    variantLabel: 'Méret',
    colorListPending: false,
    description: 'Gildan 5000B gyerek póló · elöl nyomtatott VORQI grafikával · Gyerek 5–14 év és Ifjúsági 14–16 év méretek EU cm jelöléssel',
    priceMinCents: 1100,
    priceMaxCents: 1200,
    variants: kidsVariants(1100),
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: kidsLifestyle['vorqi-tee-white'], label: 'VORQI személyes kép · Fehér' }],
      }),
      color('black', 'Fekete', {
        lifestyleImages: [{ uri: kidsLifestyle['vorqi-tee-black'], label: 'VORQI személyes kép · Fekete' }],
      }),
      color('navy', 'Navy', {
        lifestyleImages: [{ uri: kidsLifestyle['vorqi-tee-navy'], label: 'VORQI személyes kép · Navy' }],
      }),
      color('azalea', 'Azalea', {
        lifestyleImages: [{ uri: kidsLifestyle['vorqi-tee-azalea'], label: 'VORQI személyes kép · Azalea' }],
        variantPrices: priceMap([['XS', 1100], ['S', 1100], ['M', 1100], ['L', 1200], ['XL', 1100]]),
      }),
    ],
  },
  {
    id: 'vorqi-kids-hoodie',
    printfulProductId: 514693573,
    name: 'VORQI Gyerek Kapucnis',
    englishName: 'VORQI Kids Hoodie',
    categoryId: 'kids',
    imageIndex: 21,
    variantLabel: 'Méret',
    colorListPending: false,
    description: 'Gildan 18500B gyerek kapucnis · elöl nyomtatott VORQI grafikával · Gyerek 5–14 év és Ifjúsági 14–16 év méretek EU cm jelöléssel',
    priceMinCents: 2250,
    priceMaxCents: 2250,
    variants: kidsVariants(2250),
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: kidsLifestyle['vorqi-hoodie-white'], label: 'VORQI személyes kép · Fehér' }],
      }),
      color('black', 'Fekete', {
        lifestyleImages: [{ uri: kidsLifestyle['vorqi-hoodie-black'], label: 'VORQI személyes kép · Fekete' }],
      }),
    ],
  },
  {
    id: 'winged-v-kids-t-shirt',
    printfulProductId: 514695683,
    name: 'VORQYNE Gyerek Póló',
    englishName: 'VORQYNE Kids T-Shirt',
    categoryId: 'kids',
    imageIndex: 22,
    variantLabel: 'Méret',
    colorListPending: false,
    description: 'Gildan 5000B gyerek póló · elöl nyomtatott szárnyas V logóval · Gyerek 5–14 év és Ifjúsági 14–16 év méretek EU cm jelöléssel',
    priceMinCents: 1100,
    priceMaxCents: 1200,
    variants: kidsVariants(1100),
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: kidsLifestyle['winged-tee-white'], label: 'VORQYNE személyes kép · Fehér' }],
      }),
      color('black', 'Fekete', {
        lifestyleImages: [{ uri: kidsLifestyle['winged-tee-black'], label: 'VORQYNE személyes kép · Fekete' }],
      }),
      color('navy', 'Navy', {
        lifestyleImages: [{ uri: kidsLifestyle['winged-tee-navy'], label: 'VORQYNE személyes kép · Navy' }],
      }),
      color('azalea', 'Azalea', {
        lifestyleImages: [{ uri: kidsLifestyle['winged-tee-azalea'], label: 'VORQYNE személyes kép · Azalea' }],
        variantPrices: priceMap([['XS', 1100], ['S', 1100], ['M', 1100], ['L', 1200], ['XL', 1100]]),
      }),
    ],
  },
  {
    id: 'winged-v-kids-hoodie',
    printfulProductId: 514697415,
    name: 'VORQYNE Gyerek Kapucnis',
    englishName: 'VORQYNE Kids Hoodie',
    categoryId: 'kids',
    imageIndex: 23,
    variantLabel: 'Méret',
    colorListPending: false,
    description: 'Gildan 18500B gyerek kapucnis · elöl nyomtatott szárnyas V logóval · Gyerek 5–14 év és Ifjúsági 14–16 év méretek EU cm jelöléssel',
    priceMinCents: 2250,
    priceMaxCents: 2250,
    variants: kidsVariants(2250),
    colorOptions: [
      color('white', 'Fehér', {
        lifestyleImages: [{ uri: kidsLifestyle['winged-hoodie-white'], label: 'VORQYNE személyes kép · Fehér' }],
      }),
      color('black', 'Fekete', {
        lifestyleImages: [{ uri: kidsLifestyle['winged-hoodie-black'], label: 'VORQYNE személyes kép · Fekete' }],
      }),
    ],
  },

];

// Backwards-compatible export: shoes are now real catalogue products above.
const SHOP_SHOE_TYPES = SHOP_PRODUCTS.filter((product) => product.categoryId === 'shoes');

function expandedCatalogEntries(categoryId) {
  const entries = [];
  for (const product of SHOP_PRODUCTS.filter((item) => item.categoryId === categoryId)) {
    const colors = (product.colorOptions || []).filter((colorOption) => colorOption.confirmed);
    if (product.singleCatalogEntry) {
      const colorOption = colors[0] || product.colorOptions?.[0];
      entries.push({
        id: product.id,
        product,
        colorId: colorOption?.id || '',
        variantId: firstAvailableVariant(product, colorOption?.id || '')?.id || product.variants[0]?.id || '',
        title: product.name,
        subtitle: colorOption?.label || '',
        priceMinCents: product.priceMinCents,
        priceMaxCents: product.priceMaxCents,
      });
    } else if (colors.length > 1) {
      for (const colorOption of colors) {
        const prices = product.variants
          .filter((variant) => isVariantAvailable(product, colorOption.id, variant.id))
          .map((variant) => variantPriceCents(product, colorOption.id, variant.id))
          .filter((price) => Number.isFinite(price));
        entries.push({
          id: `${product.id}-${colorOption.id}`,
          product,
          colorId: colorOption.id,
          variantId: firstAvailableVariant(product, colorOption.id)?.id || '',
          title: product.name,
          subtitle: colorOption.label,
          priceMinCents: prices.length ? Math.min(...prices) : product.priceMinCents,
          priceMaxCents: prices.length ? Math.max(...prices) : product.priceMaxCents,
        });
      }
    } else if (product.variants.length > 1 && !product.modelListPending) {
      const colorOption = colors[0] || product.colorOptions?.[0];
      for (const variant of product.variants) {
        if (!isVariantAvailable(product, colorOption?.id || '', variant.id)) continue;
        const price = variantPriceCents(product, colorOption?.id || '', variant.id);
        entries.push({
          id: `${product.id}-${variant.id}`,
          product,
          colorId: colorOption?.id || '',
          variantId: variant.id,
          title: product.name,
          subtitle: variant.displayLabel || variant.label,
          priceMinCents: price,
          priceMaxCents: price,
        });
      }
    } else {
      const colorOption = colors[0] || product.colorOptions?.[0];
      entries.push({
        id: product.id,
        product,
        colorId: colorOption?.id || '',
        variantId: firstAvailableVariant(product, colorOption?.id || '')?.id || product.variants[0]?.id || '',
        title: product.name,
        subtitle: colorOption?.label || '',
        priceMinCents: product.priceMinCents,
        priceMaxCents: product.priceMaxCents,
      });
    }
  }
  return entries;
}

function findProduct(productId) {
  return SHOP_PRODUCTS.find((product) => product.id === productId) || null;
}

function findVariant(product, variantId) {
  if (!product) return null;
  return product.variants.find((variant) => variant.id === variantId) || null;
}

function findColor(product, colorId) {
  if (!product || !Array.isArray(product.colorOptions)) return null;
  return product.colorOptions.find((colorOption) => colorOption.id === colorId) || product.colorOptions[0] || null;
}

function isVariantAvailable(product, colorId, variantId) {
  const colorOption = findColor(product, colorId);
  const variant = findVariant(product, variantId);
  if (!product || !colorOption || !variant) return false;
  if (Array.isArray(colorOption.availableVariantIds) && !colorOption.availableVariantIds.includes(variantId)) {
    return false;
  }
  if ((colorOption.unavailableVariantIds || []).includes(variantId)) return false;
  return true;
}

function firstAvailableVariant(product, colorId) {
  if (!product) return null;
  return product.variants.find((variant) => isVariantAvailable(product, colorId, variant.id)) || null;
}

function variantPriceCents(product, colorId, variantId) {
  const colorOption = findColor(product, colorId);
  const variant = findVariant(product, variantId);
  if (!product || !variant) return null;
  if (colorOption?.variantPrices && Number.isFinite(colorOption.variantPrices[variantId])) {
    return colorOption.variantPrices[variantId];
  }
  return Number.isFinite(variant.priceCents) ? variant.priceCents : product.priceMinCents;
}

function normalizeMediaImages(images, kind) {
  if (!Array.isArray(images)) return [];
  const seen = new Set();
  const normalized = [];
  for (const image of images) {
    const uri = typeof image === 'string' ? image : image?.uri;
    if (!uri || typeof uri !== 'string' || seen.has(uri)) continue;
    seen.add(uri);
    normalized.push({
      uri,
      label: typeof image === 'object' && image.label ? String(image.label) : kind,
      kind,
    });
  }
  return normalized;
}

function colorMedia(product, colorId) {
  const colorOption = findColor(product, colorId);
  return {
    color: colorOption,
    mockupImages: normalizeMediaImages(colorOption?.mockupImages, 'Printful mockup'),
    threeDImages: normalizeMediaImages(colorOption?.threeDImages, '3D nézet'),
    lifestyleImages: normalizeMediaImages(colorOption?.lifestyleImages, 'VORQYNE személyes kép'),
  };
}

function colorGalleryImages(product, colorId) {
  const media = colorMedia(product, colorId);
  // Lead with high-quality lifestyle artwork; low-resolution Printful
  // thumbnails stay available later in the gallery, never as the card image.
  return [
    ...media.lifestyleImages,
    ...media.threeDImages,
    ...media.mockupImages,
  ];
}

function formatEuro(cents) {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`;
}

function formatPriceRange(product) {
  if (product.priceMinCents === product.priceMaxCents) {
    return formatEuro(product.priceMinCents);
  }
  return `${formatEuro(product.priceMinCents)}–${formatEuro(product.priceMaxCents)}`;
}

function sanitizeCart(value) {
  if (!Array.isArray(value)) return [];
  const merged = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const product = findProduct(String(raw.productId || ''));
    const variant = findVariant(product, String(raw.variantId || ''));
    const requestedColorId = String(raw.colorId || '');
    const colorOption = requestedColorId
      ? product?.colorOptions?.find((option) => option.id === requestedColorId) || null
      : product?.colorOptions?.[0] || null;
    const quantity = Math.floor(Number(raw.quantity));
    if (!product || !variant || !colorOption || !Number.isFinite(quantity) || quantity < 1) continue;
    if (!isVariantAvailable(product, colorOption.id, variant.id)) continue;
    const existing = merged.find(
      (item) => item.productId === product.id && item.variantId === variant.id && item.colorId === colorOption.id,
    );
    if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
    else {
      merged.push({
        productId: product.id,
        variantId: variant.id,
        colorId: colorOption.id,
        quantity: Math.min(99, quantity),
      });
    }
  }
  return merged;
}

function addToCart(cart, productId, variantId, quantity = 1, colorId = '') {
  return sanitizeCart([
    ...sanitizeCart(cart),
    { productId, variantId, colorId, quantity },
  ]);
}

function updateCartQuantity(cart, productId, variantId, quantity, colorId = '') {
  const colorOption = findColor(findProduct(productId), colorId);
  return sanitizeCart(cart).map((item) =>
    item.productId === productId && item.variantId === variantId && item.colorId === colorOption?.id
      ? { ...item, quantity: Math.max(1, Math.min(99, Math.floor(quantity) || 1)) }
      : item,
  );
}

function removeFromCart(cart, productId, variantId, colorId = '') {
  const colorOption = findColor(findProduct(productId), colorId);
  return sanitizeCart(cart).filter(
    (item) => !(item.productId === productId && item.variantId === variantId && item.colorId === colorOption?.id),
  );
}

function cartCount(cart) {
  return sanitizeCart(cart).reduce((sum, item) => sum + item.quantity, 0);
}

function cartSubtotalCents(cart) {
  return sanitizeCart(cart).reduce((sum, item) => {
    const product = findProduct(item.productId);
    const price = variantPriceCents(product, item.colorId, item.variantId);
    return sum + (price ? price * item.quantity : 0);
  }, 0);
}

function cartLineDetails(cart) {
  return sanitizeCart(cart).map((item) => {
    const product = findProduct(item.productId);
    const variant = findVariant(product, item.variantId);
    const colorOption = findColor(product, item.colorId);
    const priceCents = variantPriceCents(product, item.colorId, item.variantId);
    return { ...item, product, variant, color: colorOption, priceCents };
  });
}

module.exports = {
  SHOP_CATEGORIES,
  SHOP_PRODUCTS,
  SHOP_SHOE_TYPES,
  addToCart,
  cartCount,
  cartLineDetails,
  cartSubtotalCents,
  colorGalleryImages,
  colorMedia,
  expandedCatalogEntries,
  findColor,
  findProduct,
  findVariant,
  firstAvailableVariant,
  formatEuro,
  formatPriceRange,
  isVariantAvailable,
  removeFromCart,
  sanitizeCart,
  updateCartQuantity,
  variantPriceCents,
};
