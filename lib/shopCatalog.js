/**
 * VORQYNE webshop catalogue and cart logic.
 *
 * Prices are the known Printful starting prices / ranges in euro cents.
 * Exact per-variant prices and Printful sync variant IDs still have to be
 * synchronised server-side before commerce can be enabled.
 *
 * Colour rule from Ákos:
 * - stickers have no background colour, only the winged V logo;
 * - clothing and gift items should have multiple base colours.
 * Only confirmed base colours are listed until Printful inspection reports the
 * exact available colours. Do not add guessed colours as purchasable options.
 */

const SHOP_CATEGORIES = [
  { id: 'clothing', name: 'Ruházat' },
  { id: 'shoes', name: 'Cipő' },
  { id: 'gifts', name: 'Ajándéktárgyak' },
  { id: 'stickers', name: 'Matrica' },
];

function variants(labels) {
  return labels.map((label) => ({
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    label,
  }));
}

const COLOR_SWATCHES = {
  white: '#FFFFFF',
  black: '#111111',
  transparent: 'transparent',
};

function emptyColorMedia() {
  return {
    // Filled only from verified Printful mockup / 3D exports and the
    // matching VORQYNE lifestyle photos for the same exact colour.
    // Entries may be URL strings or { uri, label } objects.
    mockupImages: [],
    threeDImages: [],
    lifestyleImages: [],
  };
}

function confirmedColor(id, label) {
  return [{
    id,
    label,
    confirmed: true,
    swatch: COLOR_SWATCHES[id] || null,
    ...emptyColorMedia(),
  }];
}

const pendingColors = () => [{
  id: 'color-pending',
  label: 'Alapszínek szinkronizálása folyamatban',
  confirmed: false,
  swatch: null,
  ...emptyColorMedia(),
}];

const SHOP_PRODUCTS = [
  {
    id: 'winged-v-t-shirt',
    name: 'VORQYNE Póló',
    categoryId: 'clothing',
    imageIndex: 1,
    variantLabel: 'Méret',
    colorOptions: confirmedColor('white', 'Fehér'),
    colorListPending: true,
    priceMinCents: 1400,
    priceMaxCents: 2400,
    variants: variants(['S', 'M', 'L', 'XL', '2XL', '3XL']),
  },
  {
    id: 'winged-v-hoodie',
    name: 'VORQYNE Kapucnis',
    categoryId: 'clothing',
    imageIndex: 2,
    variantLabel: 'Méret',
    colorOptions: confirmedColor('white', 'Fehér'),
    colorListPending: true,
    priceMinCents: 2550,
    priceMaxCents: 3200,
    variants: variants(['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL']),
  },
  {
    id: 'winged-v-cap',
    name: 'VORQYNE Sapka',
    categoryId: 'clothing',
    imageIndex: 3,
    variantLabel: 'Méret',
    colorOptions: confirmedColor('black', 'Fekete'),
    colorListPending: true,
    priceMinCents: 1900,
    priceMaxCents: 1900,
    variants: [{ id: 'one-size', label: 'Egy méret' }],
  },
  {
    id: 'winged-v-mug',
    name: 'VORQYNE Bögre',
    categoryId: 'gifts',
    imageIndex: 4,
    variantLabel: 'Méret',
    colorOptions: confirmedColor('white', 'Fehér'),
    colorListPending: true,
    priceMinCents: 750,
    priceMaxCents: 1300,
    variants: variants(['11 oz', '15 oz', '20 oz']),
  },
  {
    id: 'winged-v-iphone-case',
    name: 'VORQYNE iPhone tok',
    categoryId: 'gifts',
    imageIndex: 5,
    variantLabel: 'Modell',
    colorOptions: pendingColors(),
    colorListPending: true,
    priceMinCents: 2150,
    priceMaxCents: 2150,
    // Exact Printful model list is inserted here after catalogue sync.
    variants: [{ id: 'model-pending', label: 'Pontos modell később' }],
    modelListPending: true,
  },
  {
    id: 'winged-v-samsung-case',
    name: 'VORQYNE Samsung tok',
    categoryId: 'gifts',
    imageIndex: 5,
    variantLabel: 'Modell',
    colorOptions: pendingColors(),
    colorListPending: true,
    priceMinCents: 2150,
    priceMaxCents: 2150,
    // Exact Printful model list is inserted here after catalogue sync.
    variants: [{ id: 'model-pending', label: 'Pontos modell később' }],
    modelListPending: true,
  },
  {
    id: 'winged-v-sticker-transparent',
    name: 'VORQYNE Matrica',
    categoryId: 'stickers',
    imageIndex: 6,
    variantLabel: 'Méret',
    colorOptions: confirmedColor('transparent', 'Átlátszó háttér'),
    colorListPending: false,
    priceMinCents: 300,
    priceMaxCents: 350,
    variants: [
      { id: '4x4', label: '4" × 4"' },
      { id: '5-5x5-5', label: '5,5" × 5,5"' },
    ],
  },
];

// Shoe types are prepared for insertion only. They are not purchasable and
// have no invented price, colour or size availability until Printful confirms
// which types, colours and sizes can actually be produced.
const SHOP_SHOE_TYPES = [
  { id: 'low-top', name: 'Alacsony szárú cipő', englishName: 'Low-top', imageIndex: 0 },
  { id: 'high-top', name: 'Magas szárú cipő', englishName: 'High-top', imageIndex: 0 },
  { id: 'slip-on', name: 'Belebújós cipő', englishName: 'Slip-on', imageIndex: 0 },
  { id: 'athletic', name: 'Sportcipő', englishName: 'Athletic', imageIndex: 0 },
].map((shoe) => ({
  ...shoe,
  categoryId: 'shoes',
  purchasable: false,
  availabilityPending: true,
  priceMinCents: null,
  priceMaxCents: null,
  colorOptions: pendingColors(),
  colorListPending: true,
  sizeOptions: [],
  sizeListPending: true,
}));

function findProduct(productId) {
  return SHOP_PRODUCTS.find((product) => product.id === productId) || null;
}

function findVariant(product, variantId) {
  if (!product) return null;
  return product.variants.find((variant) => variant.id === variantId) || null;
}

function findColor(product, colorId) {
  if (!product || !Array.isArray(product.colorOptions)) return null;
  return product.colorOptions.find((color) => color.id === colorId) || product.colorOptions[0] || null;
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
  const color = findColor(product, colorId);
  return {
    color,
    mockupImages: normalizeMediaImages(color?.mockupImages, 'Printful mockup'),
    threeDImages: normalizeMediaImages(color?.threeDImages, '3D nézet'),
    lifestyleImages: normalizeMediaImages(color?.lifestyleImages, 'VORQYNE személyes kép'),
  };
}

function colorGalleryImages(product, colorId) {
  const media = colorMedia(product, colorId);
  return [
    ...media.mockupImages,
    ...media.threeDImages,
    ...media.lifestyleImages,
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
    const color = findColor(product, String(raw.colorId || ''));
    const quantity = Math.floor(Number(raw.quantity));
    if (!product || !variant || !color || !Number.isFinite(quantity) || quantity < 1) continue;
    const existing = merged.find(
      (item) => item.productId === product.id && item.variantId === variant.id && item.colorId === color.id,
    );
    if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
    else {
      merged.push({
        productId: product.id,
        variantId: variant.id,
        colorId: color.id,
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
  const color = findColor(findProduct(productId), colorId);
  return sanitizeCart(cart).map((item) =>
    item.productId === productId && item.variantId === variantId && item.colorId === color?.id
      ? { ...item, quantity: Math.max(1, Math.min(99, Math.floor(quantity) || 1)) }
      : item,
  );
}

function removeFromCart(cart, productId, variantId, colorId = '') {
  const color = findColor(findProduct(productId), colorId);
  return sanitizeCart(cart).filter(
    (item) => !(item.productId === productId && item.variantId === variantId && item.colorId === color?.id),
  );
}

function cartCount(cart) {
  return sanitizeCart(cart).reduce((sum, item) => sum + item.quantity, 0);
}

function cartSubtotalCents(cart) {
  return sanitizeCart(cart).reduce((sum, item) => {
    const product = findProduct(item.productId);
    return sum + (product ? product.priceMinCents * item.quantity : 0);
  }, 0);
}

function cartLineDetails(cart) {
  return sanitizeCart(cart).map((item) => {
    const product = findProduct(item.productId);
    const variant = findVariant(product, item.variantId);
    const color = findColor(product, item.colorId);
    return { ...item, product, variant, color };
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
  findColor,
  findProduct,
  findVariant,
  formatEuro,
  formatPriceRange,
  removeFromCart,
  sanitizeCart,
  updateCartQuantity,
};
