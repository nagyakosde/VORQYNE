import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import catalog from "./lib/shopCatalog.js";

const {
  SHOP_CATEGORIES,
  SHOP_PRODUCTS,
  SHOP_SHOE_TYPES,
  addToCart,
  cartCount,
  cartSubtotalCents,
  colorGalleryImages,
  colorMedia,
  findProduct,
  formatPriceRange,
  removeFromCart,
  sanitizeCart,
  updateCartQuantity,
} = catalog;

test("shop catalogue has one transparent sticker and prepared shoe types", () => {
  assert.equal(SHOP_PRODUCTS.length, 7);
  assert.deepEqual(
    SHOP_CATEGORIES.map((category) => category.name),
    ["Ruházat", "Cipő", "Ajándéktárgyak", "Matrica"],
  );
  const stickers = SHOP_PRODUCTS.filter((product) => product.categoryId === "stickers");
  assert.equal(stickers.length, 1);
  assert.equal(stickers[0].id, "winged-v-sticker-transparent");
  assert.equal(stickers[0].colorOptions.length, 1);
  assert.equal(stickers[0].colorOptions[0].id, "transparent");
  assert.equal(stickers[0].colorOptions[0].label, "Átlátszó háttér");
  assert.equal(stickers[0].colorOptions[0].confirmed, true);
  assert.deepEqual(stickers[0].colorOptions[0].mockupImages, []);
  assert.deepEqual(stickers[0].colorOptions[0].threeDImages, []);
  assert.deepEqual(stickers[0].colorOptions[0].lifestyleImages, []);
  assert.deepEqual(
    SHOP_SHOE_TYPES.map((shoe) => shoe.id),
    ["low-top", "high-top", "slip-on", "athletic"],
  );
  assert.ok(SHOP_SHOE_TYPES.every((shoe) => shoe.purchasable === false));
  assert.ok(SHOP_SHOE_TYPES.every((shoe) => shoe.priceMinCents === null));
  assert.ok(SHOP_SHOE_TYPES.every((shoe) => shoe.sizeListPending === true));
});

test("known variants are exact and colours/models are not invented", () => {
  assert.deepEqual(
    findProduct("winged-v-t-shirt").variants.map((variant) => variant.label),
    ["S", "M", "L", "XL", "2XL", "3XL"],
  );
  assert.deepEqual(
    findProduct("winged-v-hoodie").variants.map((variant) => variant.label),
    ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
  );
  assert.deepEqual(
    findProduct("winged-v-mug").variants.map((variant) => variant.label),
    ["11 oz", "15 oz", "20 oz"],
  );
  assert.deepEqual(
    findProduct("winged-v-sticker-transparent").variants.map((variant) => variant.label),
    ['4" × 4"', '5,5" × 5,5"'],
  );
  for (const id of [
    "winged-v-t-shirt",
    "winged-v-hoodie",
    "winged-v-cap",
    "winged-v-mug",
    "winged-v-iphone-case",
    "winged-v-samsung-case",
  ]) {
    assert.equal(findProduct(id).colorListPending, true, id);
    assert.ok(Array.isArray(findProduct(id).colorOptions), id);
  }
  assert.equal(findProduct("winged-v-iphone-case").modelListPending, true);
  assert.equal(findProduct("winged-v-samsung-case").modelListPending, true);
});

test("price ranges use known starting and maximum prices only", () => {
  assert.equal(formatPriceRange(findProduct("winged-v-t-shirt")), "14,00 €–24,00 €");
  assert.equal(formatPriceRange(findProduct("winged-v-cap")), "19,00 €");
  assert.equal(formatPriceRange(findProduct("winged-v-sticker-transparent")), "3,00 €–3,50 €");
});

test("cart merges duplicates, counts quantity and calculates subtotal", () => {
  let cart = [];
  cart = addToCart(cart, "winged-v-t-shirt", "m", 2);
  cart = addToCart(cart, "winged-v-t-shirt", "m", 1);
  cart = addToCart(cart, "winged-v-mug", "11-oz", 2);

  assert.equal(cart.length, 2);
  assert.equal(cartCount(cart), 5);
  assert.equal(cartSubtotalCents(cart), 3 * 1400 + 2 * 750);

  cart = updateCartQuantity(cart, "winged-v-mug", "11-oz", 1);
  assert.equal(cartCount(cart), 4);
  cart = removeFromCart(cart, "winged-v-t-shirt", "m");
  assert.deepEqual(cart, [
    { productId: "winged-v-mug", variantId: "11-oz", colorId: "white", quantity: 1 },
  ]);
});

test("persisted cart sanitisation drops unknown products and variants", () => {
  assert.deepEqual(
    sanitizeCart([
      { productId: "winged-v-cap", variantId: "one-size", quantity: 2 },
      { productId: "invented", variantId: "x", quantity: 1 },
      { productId: "winged-v-cap", variantId: "invented", quantity: 1 },
      { productId: "winged-v-cap", variantId: "one-size", quantity: 0 },
    ]),
    [{ productId: "winged-v-cap", variantId: "one-size", colorId: "black", quantity: 2 }],
  );
});

test("shop UI persists cart, uses VORQYNE dialog and has no fake shipping total", () => {
  const source = readFileSync(new URL("./shop.tsx", import.meta.url), "utf8");
  assert.match(source, /@vorqyne\/shop-cart-v1/);
  assert.match(source, /AsyncStorage\.setItem/);
  assert.match(source, /<VorqyneDialog/);
  assert.match(source, /Gewerbe-bejelentés/);
  assert.match(source, /ELSTER adóügyi regisztráció/);
  assert.doesNotMatch(source, /alert\(/);
  assert.doesNotMatch(source, /4\.99|4,99/);
  assert.match(source, /Háttérszín nélkül, csak a szárnyas V logóval/);
  assert.match(source, /visibleShoes\.map/);
  assert.match(source, /source=\{productLogo\} style=\{\{width:76,height:56\}\}/);
  assert.match(source, /Minden cipőtípuson ugyanaz a szárnyas V logó szerepel/);
});

test("backend commerce is disabled by default and refuses unsynced catalogue", () => {
  const checkout = readFileSync(
    new URL("./supabase/functions/shop-create-checkout/index.ts", import.meta.url),
    "utf8",
  );
  const webhook = readFileSync(
    new URL("./supabase/functions/shop-stripe-webhook/index.ts", import.meta.url),
    "utf8",
  );
  const shared = readFileSync(
    new URL("./supabase/functions/_shared/shopCatalog.ts", import.meta.url),
    "utf8",
  );

  assert.match(shared, /COMMERCE_ENABLED.*=== "true"/s);
  assert.match(checkout, /COMMERCE_DISABLED/);
  assert.match(checkout, /CATALOG_NOT_SYNCED/);
  assert.match(checkout, /exactPriceCents === null/);
  assert.match(webhook, /verifyStripeSignature/);
  assert.match(webhook, /blocked_disabled/);
  assert.doesNotMatch(checkout + webhook + shared, /sk_live_|sk_test_/);
});


test("colour media plumbing accepts verified mockup, 3D and lifestyle images per colour", () => {
  const product = {
    colorOptions: [
      {
        id: "white",
        label: "Fehér",
        confirmed: true,
        mockupImages: ["https://example.invalid/mockup.jpg", "https://example.invalid/mockup.jpg"],
        threeDImages: [{ uri: "https://example.invalid/3d.jpg", label: "3D elöl" }],
        lifestyleImages: ["https://example.invalid/person.jpg"],
      },
    ],
  };
  assert.deepEqual(colorMedia(product, "white").mockupImages, [
    { uri: "https://example.invalid/mockup.jpg", label: "Printful mockup", kind: "Printful mockup" },
  ]);
  assert.deepEqual(
    colorGalleryImages(product, "white").map((image) => image.label),
    ["Printful mockup", "3D elöl", "VORQYNE személyes kép"],
  );
  for (const item of SHOP_PRODUCTS) {
    for (const color of item.colorOptions) {
      assert.ok(Array.isArray(color.mockupImages), item.id);
      assert.ok(Array.isArray(color.threeDImages), item.id);
      assert.ok(Array.isArray(color.lifestyleImages), item.id);
    }
  }
});

test("approved black animated webshop design is present without concept prices", () => {
  const source = readFileSync(new URL("./shop.tsx", import.meta.url), "utf8");
  assert.match(source, /backgroundColor: '#000000'/);
  assert.match(source, /Animated\.loop/);
  assert.match(source, /YOUR WORLD\./);
  assert.match(source, /YOUR /);
  assert.match(source, /STAGE\./);
  assert.match(source, /selectedCategory/);
  assert.match(source, /colorGalleryImages\(product, selectedColorId\)/);
  assert.match(source, /Fedezd fel/);
  assert.match(source, /@vorqyne\/shop-favorites-v1/);
  assert.doesNotMatch(source, /\bFt\b|3 990|8 990|14 990/);
});
