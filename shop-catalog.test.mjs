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
  cartLineDetails,
  cartSubtotalCents,
  colorGalleryImages,
  colorMedia,
  expandedCatalogEntries,
  findProduct,
  formatPriceRange,
  isVariantAvailable,
  removeFromCart,
  sanitizeCart,
  updateCartQuantity,
  variantPriceCents,
} = catalog;

test("shop catalogue has one transparent sticker and exact shoe types", () => {
  assert.equal(SHOP_PRODUCTS.length, 28);
  assert.deepEqual(
    SHOP_CATEGORIES.map((category) => category.name),
    ["Ruházat", "Hímzett", "Cipő", "Ajándéktárgyak", "Matrica", "Táskák", "Nyári", "Gyerek"],
  );
  const stickers = SHOP_PRODUCTS.filter((product) => product.categoryId === "stickers");
  assert.equal(stickers.length, 1);
  assert.equal(stickers[0].id, "winged-v-sticker-transparent");
  assert.equal(stickers[0].colorOptions.length, 1);
  assert.equal(stickers[0].colorOptions[0].id, "transparent");
  assert.equal(stickers[0].colorOptions[0].label, "Logó háttérszín nélkül");
  assert.deepEqual(stickers[0].variants.map((v) => [v.label, v.priceCents]), [['4" × 4"', 300], ['5,5" × 5,5"', 350]]);
  assert.deepEqual(
    SHOP_SHOE_TYPES.map((shoe) => [shoe.englishName, shoe.priceMinCents]),
    [["Athletic", 5150], ["High Top Canvas", 5250], ["Slip-On Canvas", 5000], ["Lace-Up Canvas", 5150]],
  );
  for (const shoe of SHOP_SHOE_TYPES) {
    assert.equal(shoe.purchasable, true);
    assert.equal(shoe.variants.length, 17);
    assert.equal(shoe.variants[0].label, "EU 37,5");
    assert.equal(shoe.variants[0].id, "us-5");
    assert.equal(shoe.variants[0].printfulLabel, "US 5");
    assert.equal(shoe.variants[16].label, "EU 47,5");
    assert.deepEqual(shoe.colorOptions.map((c) => c.id), ["black", "white"]);
    assert.ok(shoe.colorOptions.every((c) => c.lifestyleImages.length === 1));
  }
});

test("exact Printful colours, sizes, prices and availability", () => {
  const tee = findProduct("winged-v-t-shirt");
  assert.equal(tee.printfulProductId, 509979821);
  assert.deepEqual(tee.colorOptions.map((c) => c.id), ["white", "black-heather", "black", "team-purple", "navy", "pink"]);
  assert.equal(isVariantAvailable(tee, "white", "xs"), false);
  assert.equal(isVariantAvailable(tee, "white", "4xl"), true);
  assert.equal(isVariantAvailable(tee, "black", "3xl"), false);
  assert.equal(variantPriceCents(tee, "white", "4xl"), 1900);
  assert.equal(variantPriceCents(tee, "pink", "2xl"), 1550);
  assert.deepEqual(tee.colorOptions.find((c) => c.id === "white").mockupImages, []);
  assert.deepEqual(tee.colorOptions.find((c) => c.id === "black").mockupImages, []);
  assert.ok(tee.colorOptions.every((c) => c.lifestyleImages.length === 1));

  const hoodie = findProduct("winged-v-hoodie");
  assert.deepEqual(hoodie.colorOptions.map((c) => c.id),
    ["white", "black", "navy", "purple", "royal", "heliconia", "light-pink"]);
  assert.equal(variantPriceCents(hoodie, "white", "5xl"), 3200);
  assert.equal(isVariantAvailable(hoodie, "royal", "3xl"), false);
  assert.ok(hoodie.colorOptions.every((c) => c.lifestyleImages.length === 1));
  assert.deepEqual(hoodie.colorOptions.find((c) => c.id === "black").mockupImages, []);
  assert.deepEqual(findProduct("winged-v-cap").colorOptions[0].mockupImages, []);
  assert.deepEqual(findProduct("winged-v-lace-up-shoes").colorOptions.find((c) => c.id === "white").mockupImages, []);
  assert.deepEqual(findProduct("winged-v-mug").colorOptions[0].mockupImages, []);

  assert.deepEqual(findProduct("winged-v-cap").colorOptions.map((c) => c.id), ["black"]);
  assert.deepEqual(findProduct("winged-v-mug").colorOptions.map((c) => c.id), ["white"]);
  assert.deepEqual(findProduct("winged-v-mug").variants.map((v) => v.priceCents), [750, 1000, 1300]);
  assert.deepEqual(
    findProduct("winged-v-mug").variants.map((v) => [v.id, v.displayLabel, v.printfulLabel]),
    [["11-oz", "325 ml", "11 oz"], ["15-oz", "443 ml", "15 oz"], ["20-oz", "591 ml", "20 oz"]],
  );
  assert.deepEqual(
    expandedCatalogEntries("gifts").filter((entry) => entry.product.id === "winged-v-mug").map((entry) => entry.subtitle),
    ["325 ml", "443 ml", "591 ml"],
  );
  assert.equal(
    cartLineDetails([{ productId: "winged-v-mug", variantId: "15-oz", colorId: "white", quantity: 1 }])[0].variant.displayLabel,
    "443 ml",
  );
  for (const id of ["winged-v-iphone-case", "winged-v-samsung-case"]) {
    assert.deepEqual(findProduct(id).colorOptions.map((c) => c.id), ["clear"]);
    assert.equal(findProduct(id).modelListPending, true);
    assert.equal(findProduct(id).colorOptions[0].lifestyleImages.length, 1);
  }
  assert.equal(findProduct("winged-v-iphone-case").modelCount, 29);
  assert.equal(findProduct("winged-v-samsung-case").modelCount, 23);
});

test("price ranges use exact Printful prices", () => {
  assert.equal(formatPriceRange(findProduct("winged-v-t-shirt")), "14,00 €–19,00 €");
  assert.equal(formatPriceRange(findProduct("winged-v-hoodie")), "25,50 €–32,00 €");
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
  assert.equal(cartSubtotalCents(addToCart([], "winged-v-hoodie", "5xl", 1, "white")), 3200);
  assert.deepEqual(addToCart([], "winged-v-t-shirt", "xs", 1, "white"), []);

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
      { productId: "winged-v-cap", variantId: "one-size", colorId: "invented", quantity: 1 },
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
  assert.match(source, /hamarosan indul/);
  assert.doesNotMatch(source, /Gewerbe|ELSTER/);
  assert.doesNotMatch(source, /alert\(/);
  assert.doesNotMatch(source, /4\.99|4,99/);
  assert.match(source, /design háttérszín nélkül, csak a szárnyas V logóval/);
  assert.match(source, /fizikai matricaalapja fehér/);
  assert.match(source, /selected\.modelListPending/);
  assert.match(source, /Minden cipőtípuson ugyanaz a szárnyas V logó szerepel/);
  assert.match(source, /isVariantAvailable\(selected, colorId, variant\.id\)/);
  assert.match(source, /elfogyott/);
  assert.doesNotMatch(source, /Hamarosan|Színek és méretek ellenőrzése folyamatban/);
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
    ["VORQYNE személyes kép", "3D elöl", "Printful mockup"],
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
  assert.match(source, /backgroundColor: C.bg/);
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

test("clothing sizes display EU labels while Printful variant ids stay stable", () => {
  const tee = findProduct("winged-v-t-shirt");
  assert.deepEqual(tee.variants.map((v) => [v.id, v.displayLabel]), [
    ["xs", "EU 44 (XS)"], ["s", "EU 46 (S)"], ["m", "EU 48 (M)"], ["l", "EU 50 (L)"],
    ["xl", "EU 52 (XL)"], ["2xl", "EU 54 (2XL)"], ["3xl", "EU 56 (3XL)"], ["4xl", "EU 58 (4XL)"],
  ]);
  assert.equal(findProduct("winged-v-hoodie").variants.at(-1).displayLabel, "EU 60 (5XL)");
  const source = readFileSync(new URL("./shop.tsx", import.meta.url), "utf8");
  assert.match(source, /displayLabel \|\| line\.variant\.label/);
  assert.match(source, /displayLabel \|\| variant\.label/);
  assert.doesNotMatch(source, /sweepX|backgroundColor: '#7C3AED',\n              opacity: glowOpacity/);
});

test("expanded catalogue stays inside each category with real variants", () => {
  assert.equal(expandedCatalogEntries("clothing").length, 24);
  assert.equal(expandedCatalogEntries("embroidered").length, 2);
  assert.equal(expandedCatalogEntries("shoes").length, 8);
  assert.equal(expandedCatalogEntries("gifts").length, 11);
  assert.equal(expandedCatalogEntries("stickers").length, 2);
  assert.equal(expandedCatalogEntries("bags").length, 2);
  assert.equal(expandedCatalogEntries("summer").length, 1);
  assert.equal(expandedCatalogEntries("kids").length, 12);
  for (const category of SHOP_CATEGORIES) {
    for (const entry of expandedCatalogEntries(category.id)) {
      assert.equal(entry.product.categoryId, category.id);
      assert.ok(entry.priceMinCents > 0);
      assert.ok(entry.priceMaxCents >= entry.priceMinCents);
    }
  }
  const pinkShirt = expandedCatalogEntries("clothing").find((entry) => entry.id === "winged-v-t-shirt-pink");
  assert.equal(pinkShirt.colorId, "pink");
  assert.equal(pinkShirt.subtitle, "Pink");
});

test("product galleries never contain another product image", () => {
  const source = readFileSync(new URL("./shop.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /relatedImages|categoryId === product\.categoryId/);
  assert.match(source, /only this product in the selected colour/);
  const owners = new Map();
  for (const product of SHOP_PRODUCTS) {
    for (const color of product.colorOptions) {
      for (const image of colorGalleryImages(product, color.id)) {
        const previous = owners.get(image.uri);
        assert.ok(!previous || previous === product.id, `${product.id} reuses ${previous} image`);
        owners.set(image.uri, product.id);
      }
    }
  }
  const hoodieWhite = colorGalleryImages(findProduct("winged-v-hoodie"), "white");
  const shirtWhite = colorGalleryImages(findProduct("winged-v-t-shirt"), "white");
  assert.equal(hoodieWhite.length, 1);
  assert.notEqual(hoodieWhite[0].uri, shirtWhite[0].uri);
});

test("full category audit: products, expanded entries and images never mix", () => {
  const expected = {
    clothing: ["winged-v-t-shirt", "winged-v-hoodie", "vorqi-t-shirt", "vorqi-hoodie", "winged-v-cap", "winged-v-women-t-shirt", "winged-v-women-crop-hoodie"],
    embroidered: ["winged-v-embroidered-cap", "winged-v-embroidered-hoodie"],
    shoes: [
      "winged-v-athletic-shoes",
      "winged-v-high-top-shoes",
      "winged-v-slip-on-shoes",
      "winged-v-lace-up-shoes",
    ],
    gifts: ["winged-v-mug", "vorqi-mug", "winged-v-iphone-case", "winged-v-samsung-case", "winged-v-blanket", "winged-v-pillow", "winged-v-apron"],
    stickers: ["winged-v-sticker-transparent"],
    bags: ["winged-v-cotton-tote", "winged-v-backpack"],
    summer: ["winged-v-beach-towel"],
    kids: ["vorqi-kids-t-shirt", "vorqi-kids-hoodie", "winged-v-kids-t-shirt", "winged-v-kids-hoodie"],
  };
  const imageOwners = new Map();
  for (const [categoryId, productIds] of Object.entries(expected)) {
    assert.deepEqual(
      SHOP_PRODUCTS.filter((product) => product.categoryId === categoryId).map((product) => product.id),
      productIds,
    );
    for (const entry of expandedCatalogEntries(categoryId)) {
      assert.equal(entry.product.categoryId, categoryId, entry.id);
      assert.ok(productIds.includes(entry.product.id), entry.id);
      assert.ok(entry.product.colorOptions.some((color) => color.id === entry.colorId), entry.id);
      const gallery = colorGalleryImages(entry.product, entry.colorId);
      if (entry.product.id === "winged-v-sticker-transparent") {
        assert.equal(gallery.length, 0, "sticker gallery is the dedicated car image in shop.tsx");
      } else {
        const expectedGallery = entry.product.id === "winged-v-embroidered-hoodie" ? 2 : 1;
        assert.equal(gallery.length, expectedGallery, `${entry.id} must have exactly its own colour image(s)`);
        const owner = `${entry.product.id}/${entry.colorId}`;
        for (const image of gallery) {
          assert.ok(!imageOwners.has(image.uri) || imageOwners.get(image.uri) === owner, `${owner} reuses ${imageOwners.get(image.uri)}`);
          imageOwners.set(image.uri, owner);
        }
      }
    }
  }
  assert.equal(imageOwners.size, 57);

  // Each shoe type is isolated: black/white only, one own image per colour,
  // and no image is shared with another shoe type.
  const shoeImages = new Set();
  for (const shoe of SHOP_SHOE_TYPES) {
    assert.deepEqual(shoe.colorOptions.map((color) => color.id), ["black", "white"]);
    for (const color of shoe.colorOptions) {
      const gallery = colorGalleryImages(shoe, color.id);
      assert.equal(gallery.length, 1, `${shoe.id}/${color.id}`);
      assert.ok(!shoeImages.has(gallery[0].uri), `${shoe.id}/${color.id} shares another shoe image`);
      shoeImages.add(gallery[0].uri);
    }
  }
  assert.equal(shoeImages.size, 8);

  const source = readFileSync(new URL("./shop.tsx", import.meta.url), "utf8");
  // Cards/search use the entry product+colour; cart keeps its exact colour.
  assert.match(source, /productCardImage\(product, entry\.colorId\)/);
  assert.match(source, /productCardImage\(line\.product, line\.colorId\)/);
  // Detail gallery is exact product+colour, with only cap-back/car own extras.
  assert.match(source, /colorGalleryImages\(product, selectedColorId\)/);
  assert.match(source, /product\.id === 'winged-v-cap'[\s\S]*shopCapBack/);
  assert.match(source, /product\.id === 'winged-v-sticker-transparent'[\s\S]*shopCarSticker/);
  // Category chips and banners are explicitly category-specific.
  assert.match(source, /clothing: \['winged-v-t-shirt', 'black'\]/);
  assert.match(source, /embroidered: \['winged-v-embroidered-hoodie', 'black'\]/);
  assert.match(source, /selectedCategory === 'embroidered'[\s\S]*shopEmbroideredBanner/);
  assert.match(source, /shoes: \['winged-v-athletic-shoes', 'white'\]/);
  assert.match(source, /gifts: \['winged-v-mug', 'white'\]/);
  assert.match(source, /stickers: \['winged-v-sticker-transparent', 'transparent'\]/);
  assert.match(source, /selectedCategory === 'gifts'[\s\S]*shopCoupleBanner/);
  assert.match(source, /selectedCategory === 'shoes'[\s\S]*winged-v-athletic-shoes'\), 'white'\)/);
  assert.match(source, /selectedCategory === 'stickers'[\s\S]*shopCarSticker/);
  assert.match(source, /kids: \['vorqi-kids-t-shirt', 'white'\]/);
  assert.match(source, /selectedCategory === 'kids'[\s\S]*vorqi-kids-hoodie'\), 'white'\)/);
  assert.match(source, /winged-v-hoodie'\), 'black'\)/);
  // Cross-category search results must not show a category banner underneath.
  assert.match(source, /\{!query && \(\s*<View style=\{\{marginTop: 3, height: 210/);
  // Missing-image fallback never borrows the sticker/car image.
  assert.match(source, /product\.id === 'winged-v-sticker-transparent' \? shopCarSticker : productLogo/);
});

test("embroidered products appear exactly once, without duplication", () => {
  const ids = SHOP_PRODUCTS.map((product) => product.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate product id");
  const printfulIds = SHOP_PRODUCTS.map((product) => product.printfulProductId).filter(Boolean);
  assert.equal(new Set(printfulIds).size, printfulIds.length, "duplicate Printful id");
  const names = SHOP_PRODUCTS.map((product) => product.name);
  assert.equal(new Set(names).size, names.length, "duplicate product name");
  for (const category of SHOP_CATEGORIES) {
    const entries = expandedCatalogEntries(category.id);
    assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length, `${category.id} duplicate entry`);
  }
  const embroidered = SHOP_PRODUCTS.filter((product) => product.categoryId === "embroidered");
  assert.deepEqual(embroidered.map((product) => product.id),
    ["winged-v-embroidered-cap", "winged-v-embroidered-hoodie"]);
  // Expanded catalogue must not duplicate them per size.
  assert.deepEqual(expandedCatalogEntries("embroidered").map((entry) => entry.product.id),
    ["winged-v-embroidered-cap", "winged-v-embroidered-hoodie"]);
  const cap = findProduct("winged-v-embroidered-cap");
  assert.equal(cap.printfulProductId, 512669259);
  assert.deepEqual(cap.colorOptions.map((c) => c.id), ["white"]);
  assert.deepEqual(cap.variants.map((v) => [v.label, v.priceCents]), [["Egy méret", 2250]]);
  const hoodie = findProduct("winged-v-embroidered-hoodie");
  assert.equal(hoodie.printfulProductId, 512670368);
  assert.deepEqual(hoodie.colorOptions.map((c) => c.id), ["black"]);
  assert.deepEqual(hoodie.variants.map((v) => [v.displayLabel, v.priceCents]),
    [["EU 46 (S)", 3250], ["EU 48 (M)", 3250], ["EU 50 (L)", 3250], ["EU 52 (XL)", 3250], ["EU 54 (2XL)", 3400]]);
  assert.equal(formatPriceRange(cap), "22,50 €");
  assert.equal(formatPriceRange(hoodie), "32,50 €–34,00 €");
  assert.match(hoodie.description, /hátul nagy nyomtatott szárnyas V/);
  const hoodieImages = hoodie.colorOptions[0].lifestyleImages;
  assert.equal(hoodieImages.length, 2);
  assert.match(hoodieImages[1].label, /Hátul nyomtatott/);
  assert.ok(hoodieImages[1].uri.startsWith("data:image/webp;base64,"));
});

test("new categories appear exactly once, without duplication", () => {
  const expected = {
    bags: ["winged-v-cotton-tote", "winged-v-backpack"],
    summer: ["winged-v-beach-towel"],
  };
  for (const [categoryId, ids] of Object.entries(expected)) {
    for (const id of ids) assert.ok(SHOP_PRODUCTS.some((p) => p.id === id && p.categoryId === categoryId), id);
    assert.equal(expandedCatalogEntries(categoryId).filter((e) => ids.includes(e.product.id)).length, ids.length);
    for (const id of ids) {
      const product = findProduct(id);
      assert.equal(product.singleCatalogEntry, true, id);
      assert.equal(product.colorOptions.length, 1, id);
      assert.equal(colorGalleryImages(product, product.colorOptions[0].id).length, 1, id);
    }
  }
  assert.deepEqual(findProduct("winged-v-women-t-shirt").variants.map((v) => v.displayLabel),
    ["EU 46 (S)", "EU 48 (M)", "EU 50 (L)", "EU 52 (XL)", "EU 54 (2XL)"]);
  assert.equal(formatPriceRange(findProduct("winged-v-women-t-shirt")), "19,50 €–21,50 €");
  assert.equal(formatPriceRange(findProduct("winged-v-beach-towel")), "32,75 €–34,75 €");
  const source = readFileSync(new URL("./shop.tsx", import.meta.url), "utf8");
  assert.ok(!SHOP_CATEGORIES.some((c) => c.id === "women" || c.id === "home"));
  assert.match(source, /banner-\$\{selectedCategory\}/);
});

test("kids products live in their own Gyerek category with EU cm sizes", () => {
  const kids = SHOP_PRODUCTS.filter((product) => product.categoryId === "kids");
  assert.deepEqual(kids.map((product) => product.id), [
    "vorqi-kids-t-shirt",
    "vorqi-kids-hoodie",
    "winged-v-kids-t-shirt",
    "winged-v-kids-hoodie",
  ]);
  assert.deepEqual(kids.map((product) => product.printfulProductId), [
    514679508, 514693573, 514695683, 514697415,
  ]);
  // Kids products must not leak into the adult clothing category.
  assert.ok(!expandedCatalogEntries("clothing").some((entry) => entry.product.categoryId === "kids"));

  const expectedSizeLabels = [
    "Gyerek 110 cm (XS)",
    "Gyerek 116 cm (S)",
    "Gyerek 122–128 cm (M)",
    "Gyerek 134–152 cm (L)",
    "Ifjúsági 158–176 cm (XL)",
  ];
  for (const product of kids) {
    assert.deepEqual(product.variants.map((variant) => variant.id), ["xs", "s", "m", "l", "xl"]);
    assert.deepEqual(product.variants.map((variant) => variant.displayLabel), expectedSizeLabels);
    for (const color of product.colorOptions) {
      assert.equal(colorGalleryImages(product, color.id).length, 1, `${product.id}/${color.id}`);
      for (const variant of product.variants) {
        assert.equal(isVariantAvailable(product, color.id, variant.id), true, `${product.id}/${color.id}/${variant.id}`);
      }
    }
  }

  const vorqiTee = findProduct("vorqi-kids-t-shirt");
  assert.deepEqual(vorqiTee.colorOptions.map((color) => color.id), ["white", "black", "navy", "azalea"]);
  assert.equal(variantPriceCents(vorqiTee, "white", "l"), 1100);
  assert.equal(variantPriceCents(vorqiTee, "azalea", "l"), 1200);
  assert.equal(variantPriceCents(vorqiTee, "azalea", "m"), 1100);
  assert.equal(formatPriceRange(vorqiTee), "11,00 €–12,00 €");

  const wingedTee = findProduct("winged-v-kids-t-shirt");
  assert.deepEqual(wingedTee.colorOptions.map((color) => color.id), ["white", "black", "navy", "azalea"]);
  assert.equal(variantPriceCents(wingedTee, "azalea", "l"), 1200);
  assert.equal(formatPriceRange(wingedTee), "11,00 €–12,00 €");

  for (const hoodieId of ["vorqi-kids-hoodie", "winged-v-kids-hoodie"]) {
    const hoodie = findProduct(hoodieId);
    assert.deepEqual(hoodie.colorOptions.map((color) => color.id), ["white", "black"]);
    assert.equal(variantPriceCents(hoodie, "black", "xl"), 2250);
    assert.equal(formatPriceRange(hoodie), "22,50 €");
  }

  // Server mirror carries the same kids products and Printful sync ids.
  const shared = readFileSync(
    new URL("./supabase/functions/_shared/shopCatalog.ts", import.meta.url),
    "utf8",
  );
  for (const [id, syncId] of [
    ["vorqi-kids-t-shirt", 514679508],
    ["vorqi-kids-hoodie", 514693573],
    ["winged-v-kids-t-shirt", 514695683],
    ["winged-v-kids-hoodie", 514697415],
  ]) {
    assert.match(shared, new RegExp(`id: "${id}",\\s*printfulProductId: ${syncId}`));
  }
});
