/**
 * Server-side VORQYNE shop catalogue.
 *
 * IMPORTANT: exactPriceCents and printfulSyncVariantId are intentionally null
 * until the Printful catalogue has been synchronised. Checkout refuses to run
 * while any ordered variant is missing either value, so starting prices from
 * the app can never accidentally become live checkout prices.
 *
 * Colour rule from Ákos:
 * - stickers have no background colour, only the winged V logo;
 * - clothing and gift items should have multiple base colours.
 * Only confirmed colours are marked confirmed. Shoe types are prepared only
 * and are not purchasable until Printful availability is verified.
 */
export type ShopColor = {
  id: string;
  label: string;
  confirmed: boolean;
};

export type ShopVariant = {
  id: string;
  label: string;
  exactPriceCents: number | null;
  printfulSyncVariantId: number | null;
};

export type ShopProduct = {
  id: string;
  printfulProductId?: number;
  name: string;
  colorOptions: ShopColor[];
  colorListPending: boolean;
  variants: ShopVariant[];
};

function variants(labels: string[]): ShopVariant[] {
  return labels.map((label) => ({
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    label,
    exactPriceCents: null,
    printfulSyncVariantId: null,
  }));
}

function confirmedColor(id: string, label: string): ShopColor[] {
  return [{ id, label, confirmed: true }];
}

function pendingColors(): ShopColor[] {
  return [{
    id: "color-pending",
    label: "Alapszínek szinkronizálása folyamatban",
    confirmed: false,
  }];
}

export const SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: "winged-v-t-shirt",
    name: "VORQYNE Póló",
    colorOptions: confirmedColor("white", "Fehér"),
    colorListPending: true,
    variants: variants(["S", "M", "L", "XL", "2XL", "3XL"]),
  },
  {
    id: "winged-v-hoodie",
    name: "VORQYNE Kapucnis",
    colorOptions: confirmedColor("white", "Fehér"),
    colorListPending: true,
    variants: variants(["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"]),
  },
  {
    id: "winged-v-cap",
    name: "VORQYNE Sapka",
    colorOptions: confirmedColor("black", "Fekete"),
    colorListPending: true,
    variants: [{
      id: "one-size",
      label: "Egy méret",
      exactPriceCents: null,
      printfulSyncVariantId: null,
    }],
  },
  {
    id: "winged-v-mug",
    name: "VORQYNE Bögre",
    colorOptions: confirmedColor("white", "Fehér"),
    colorListPending: true,
    variants: variants(["11 oz", "15 oz", "20 oz"]),
  },
  {
    id: "vorqi-t-shirt",
    printfulProductId: 514620602,
    name: "VORQI Póló",
    colorOptions: [
      { id: "white", label: "Fehér", confirmed: true },
      { id: "black-heather", label: "Black Heather", confirmed: true },
      { id: "black", label: "Fekete", confirmed: true },
      { id: "team-purple", label: "Team Purple", confirmed: true },
      { id: "navy", label: "Navy", confirmed: true },
      { id: "pink", label: "Pink", confirmed: true },
    ],
    colorListPending: false,
    variants: variants(["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"]),
  },
  {
    id: "vorqi-hoodie",
    printfulProductId: 514622237,
    name: "VORQI Kapucnis",
    colorOptions: [
      { id: "white", label: "Fehér", confirmed: true },
      { id: "black", label: "Fekete", confirmed: true },
    ],
    colorListPending: false,
    variants: variants(["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"]),
  },
  {
    id: "vorqi-mug",
    printfulProductId: 514628636,
    name: "VORQI Bögre",
    colorOptions: confirmedColor("white", "Fehér"),
    colorListPending: false,
    variants: variants(["11 oz", "15 oz", "20 oz"]),
  },
  {
    id: "winged-v-iphone-case",
    name: "VORQYNE iPhone tok",
    colorOptions: pendingColors(),
    colorListPending: true,
    variants: [{
      id: "model-pending",
      label: "Pontos modell később",
      exactPriceCents: null,
      printfulSyncVariantId: null,
    }],
  },
  {
    id: "winged-v-samsung-case",
    name: "VORQYNE Samsung tok",
    colorOptions: pendingColors(),
    colorListPending: true,
    variants: [{
      id: "model-pending",
      label: "Pontos modell később",
      exactPriceCents: null,
      printfulSyncVariantId: null,
    }],
  },
  {
    id: "winged-v-sticker-transparent",
    name: "VORQYNE Matrica",
    colorOptions: [{ id: "transparent", label: "Átlátszó háttér", confirmed: true }],
    colorListPending: false,
    variants: [
      {
        id: "4x4",
        label: '4" × 4"',
        exactPriceCents: null,
        printfulSyncVariantId: null,
      },
      {
        id: "5-5x5-5",
        label: '5,5" × 5,5"',
        exactPriceCents: null,
        printfulSyncVariantId: null,
      },
    ],
  },
  {
    id: "vorqi-kids-t-shirt",
    printfulProductId: 514679508,
    name: "VORQI Gyerek Póló",
    colorOptions: [
      { id: "white", label: "Fehér", confirmed: true },
      { id: "black", label: "Fekete", confirmed: true },
      { id: "navy", label: "Navy", confirmed: true },
      { id: "azalea", label: "Azalea", confirmed: true },
    ],
    colorListPending: false,
    variants: variants(["XS", "S", "M", "L", "XL"]),
  },
  {
    id: "vorqi-kids-hoodie",
    printfulProductId: 514693573,
    name: "VORQI Gyerek Kapucnis",
    colorOptions: [
      { id: "white", label: "Fehér", confirmed: true },
      { id: "black", label: "Fekete", confirmed: true },
    ],
    colorListPending: false,
    variants: variants(["XS", "S", "M", "L", "XL"]),
  },
  {
    id: "winged-v-kids-t-shirt",
    printfulProductId: 514695683,
    name: "VORQYNE Gyerek Póló",
    colorOptions: [
      { id: "white", label: "Fehér", confirmed: true },
      { id: "black", label: "Fekete", confirmed: true },
      { id: "navy", label: "Navy", confirmed: true },
      { id: "azalea", label: "Azalea", confirmed: true },
    ],
    colorListPending: false,
    variants: variants(["XS", "S", "M", "L", "XL"]),
  },
  {
    id: "winged-v-kids-hoodie",
    printfulProductId: 514697415,
    name: "VORQYNE Gyerek Kapucnis",
    colorOptions: [
      { id: "white", label: "Fehér", confirmed: true },
      { id: "black", label: "Fekete", confirmed: true },
    ],
    colorListPending: false,
    variants: variants(["XS", "S", "M", "L", "XL"]),
  },
];

export const SHOP_SHOE_TYPES = [
  { id: "low-top", name: "Alacsony szárú cipő", englishName: "Low-top" },
  { id: "high-top", name: "Magas szárú cipő", englishName: "High-top" },
  { id: "slip-on", name: "Belebújós cipő", englishName: "Slip-on" },
  { id: "athletic", name: "Sportcipő", englishName: "Athletic" },
].map((shoe) => ({
  ...shoe,
  purchasable: false,
  availabilityPending: true,
  colorOptions: pendingColors(),
  colorListPending: true,
  sizeOptions: [] as string[],
  sizeListPending: true,
}));

export function findShopVariant(
  productId: string,
  variantId: string,
  colorId = "",
) {
  const product = SHOP_PRODUCTS.find((item) => item.id === productId) || null;
  const variant = product?.variants.find((item) => item.id === variantId) || null;
  const color = product?.colorOptions.find((item) => item.id === colorId) ||
    product?.colorOptions[0] || null;
  return { product, variant, color };
}

export const SHOP_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info, stripe-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: SHOP_CORS_HEADERS,
  });
}

export function commerceEnabled() {
  return Deno.env.get("COMMERCE_ENABLED") === "true";
}
