import test from "node:test";
import assert from "node:assert/strict";
import { filterProducts, paginate, sortProducts } from "../src/lib/product-query.js";

const sample = [
  { id: "a", categoryId: "chocolate", title: "شکلات تلخ", englishTitle: "Dark Chocolate", price: 200, oldPrice: 250, soldOut: false },
  { id: "b", categoryId: "coffee", title: "قهوه رست تیره", englishTitle: "Dark Roast Coffee", price: 300, soldOut: true },
  { id: "c", categoryId: "chocolate", title: "شکلات شیری", englishTitle: "Milk Chocolate", price: 100, soldOut: false },
  { id: "d", categoryId: "drinks", title: "نوشیدنی لیمو", englishTitle: "Lemon Drink", price: 50, soldOut: false },
];

test("filterProducts: filters by category", () => {
  const result = filterProducts(sample, { category: "chocolate" });
  assert.equal(result.length, 2);
  assert.ok(result.every((item) => item.categoryId === "chocolate"));
});

test("filterProducts: filters by availability", () => {
  const result = filterProducts(sample, { availability: "in-stock" });
  assert.equal(result.length, 3);
  assert.ok(result.every((item) => !item.soldOut));
});

test("filterProducts: filters by onSale", () => {
  const result = filterProducts(sample, { onSale: true });
  assert.deepEqual(result.map((item) => item.id), ["a"]);
});

test("filterProducts: search matches Persian or English title, case-insensitive", () => {
  const byPersian = filterProducts(sample, { q: "شیری" });
  assert.deepEqual(byPersian.map((item) => item.id), ["c"]);

  const byEnglish = filterProducts(sample, { q: "dark" });
  assert.deepEqual(byEnglish.map((item) => item.id).sort(), ["a", "b"]);
});

test("filterProducts: combines multiple conditions", () => {
  const result = filterProducts(sample, { category: "chocolate", availability: "in-stock" });
  assert.deepEqual(result.map((item) => item.id), ["a", "c"]);
});

test("sortProducts: price-asc and price-desc", () => {
  const asc = sortProducts(sample, "price-asc");
  assert.deepEqual(asc.map((item) => item.id), ["d", "c", "a", "b"]);

  const desc = sortProducts(sample, "price-desc");
  assert.deepEqual(desc.map((item) => item.id), ["b", "a", "c", "d"]);
});

test("sortProducts: newest keeps original order and does not mutate input", () => {
  const before = sample.map((item) => item.id);
  const result = sortProducts(sample, "newest");
  assert.deepEqual(result.map((item) => item.id), before);
  assert.deepEqual(sample.map((item) => item.id), before);
});

test("paginate: slices items and reports page metadata", () => {
  const page1 = paginate(sample, 1, 2);
  assert.deepEqual(page1.items.map((item) => item.id), ["a", "b"]);
  assert.equal(page1.currentPage, 1);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.totalItems, 4);

  const page2 = paginate(sample, 2, 2);
  assert.deepEqual(page2.items.map((item) => item.id), ["c", "d"]);
});

test("paginate: clamps an out-of-range page to the last page", () => {
  const result = paginate(sample, 99, 2);
  assert.equal(result.currentPage, 2);
  assert.deepEqual(result.items.map((item) => item.id), ["c", "d"]);
});

test("filterProducts: normalizes Persian spacing, Arabic letters and digits", () => {
  const product = { id: "chips", categoryId: "snacks", title: "چیپس سیب‌زمینی", englishTitle: "Potato Chips", size: "۱۲۰ گرم" };
  assert.deepEqual(filterProducts([product], { q: "سيب زميني ١٢٠" }), [product]);
  assert.deepEqual(filterProducts(sample, { q: "شكلـات شيری" }).map((item) => item.id), ["c"]);
});

test("catalog price bounds compose with normalized brand search", () => {
  const candidates = [{...sample[0], price: 250, brand: "شکلات نو"},{...sample[1], price: 600, brand: "شکلات نو"}];
  assert.deepEqual(filterProducts(candidates, {q:"شكلـات نو", minPrice:200, maxPrice:300}).map(x=>x.id), ["a"]);
});
