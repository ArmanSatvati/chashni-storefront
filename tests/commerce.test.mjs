import assert from "node:assert/strict";
import { mkdtempSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createCommerce, OrderError } from "../src/lib/commerce-db.ts";
import { latinDigits, shippingOptions } from "../src/lib/order-rules.ts";

const item = { slug: "cocoa", title: "شکلات", price: 180_000, stock: 2 };
const customer = {
  name: "خریدار نمونه", phone: "09120000000", city: "تهران",
  address: "نشانی نمونهٔ تست، پلاک ۱", postalCode: "1234567890",
};
const input = (changes = {}) => ({
  key: "checkout-1", customer, lines: [{ slug: item.slug, quantity: 1 }],
  shippingCost: 65_000, shippingLabel: "پیک تهران", expectedTotal: 245_000,
  paymentMode: "demo", ...changes,
});

function setup(t, clock = Date.now, stock = item.stock) {
  const store = createCommerce(":memory:", [{ ...item, stock }], clock);
  t.after(() => store.close());
  return store;
}

test("shipping fee and Persian/Arabic digits", () => {
  assert.equal(latinDigits("۰۹۱۲٣٤٥۶۷۸۹"), "09123456789");
  assert.deepEqual(shippingOptions("تهران", " تهران ", { tehran: 65, other: 95 }).map(({cost}) => cost), [65,95]);
  assert.equal(shippingOptions("فارس", "شیراز", { tehran: 65, other: 95 })[0].cost, 95);
  assert.equal(shippingOptions("تهران", "ری", { tehran: 65, other: 95 })[0].id, "post");
});

test("checkout persists one order for duplicate submissions and reserves only once", (t) => {
  const store = setup(t);
  const code = store.placeOrder(input());
  assert.match(code, /^[0-9A-F]{20}$/);
  assert.equal(store.placeOrder(input()), code);
  assert.equal(store.inventoryList()[0].stock, 1);
  assert.equal(store.getOrder(code).total, 245_000);
  assert.equal(store.listOrders(10, 0).length, 1);
  assert.throws(() => store.placeOrder(input({ customer: { ...customer, city: "شیراز" } })), OrderError);
});

test("server reprices checkout and rejects duplicates and overselling", (t) => {
  const store = setup(t, Date.now, 1);
  assert.throws(() => store.placeOrder(input({ expectedTotal: 1 })), /قیمت/);
  assert.throws(() => store.placeOrder(input({ lines: [{ slug: "cocoa", quantity: 1 }, { slug: "cocoa", quantity: 1 }] })), OrderError);
  const code = store.placeOrder(input());
  assert.throws(() => store.placeOrder(input({ key: "checkout-2" })), /موجودی/);
  assert.equal(store.getOrder(code).status, "awaiting_payment");
  assert.equal(store.inventoryList()[0].stock, 0);
});

test("failed, unknown-session and duplicate demo payment handling", (t) => {
  const store = setup(t);
  const code = store.placeOrder(input());
  assert.equal(store.finishDemo(code, true, "unknown"), false);
  assert.equal(store.getOrder(code).status, "awaiting_payment");
  assert.equal(store.finishDemo(code, false, "checkout-1"), true);
  assert.equal(store.finishDemo(code, true, "checkout-1"), true);
  assert.equal(store.getOrder(code).status, "cancelled");
  assert.equal(store.inventoryList()[0].stock, 2);
});

test("an expired reservation frees stock and cannot be reactivated", (t) => {
  let now = 100_000;
  const store = setup(t, () => now);
  const code = store.placeOrder(input());
  now += 20 * 60 * 1000;
  assert.equal(store.inventoryList()[0].stock, 2);
  store.finishDemo(code, true, "checkout-1");
  assert.equal(store.getOrder(code).status, "cancelled");
});

test("payment, preparation, shipping, tracking and delivery form an ordered lifecycle", (t) => {
  const store = setup(t);
  const code = store.placeOrder(input());
  assert.equal(store.updateOrder(code, "shipped", "TRACK-1"), false);
  assert.equal(store.finishDemo(code, true, "checkout-1"), true);
  assert.equal(store.updateOrder(code, "packing"), true);
  assert.equal(store.updateOrder(code, "shipped"), false);
  assert.equal(store.updateOrder(code, "shipped", "TRACK-1"), true);
  assert.equal(store.getOrder(code).shipment_code, "TRACK-1");
  assert.equal(store.updateOrder(code, "delivered"), true);
  assert.equal(store.updateOrder(code, "cancelled"), false);
  assert.equal(store.inventoryList()[0].stock, 1);
});

test("cash orders skip demo payment and cancellation releases stock", (t) => {
  const store = setup(t);
  const code = store.placeOrder(input({ paymentMode: "cash-on-delivery" }));
  assert.equal(store.getOrder(code).status, "placed");
  assert.equal(store.finishDemo(code, false, "checkout-1"), false);
  assert.equal(store.updateOrder(code, "packing"), true);
  assert.equal(store.updateOrder(code, "cancelled"), true);
  assert.equal(store.inventoryList()[0].stock, 2);
});

test("inventory updates cannot overwrite a reservation made after the admin loaded the form", (t) => {
  const store = setup(t);
  store.placeOrder(input());
  assert.equal(store.updateInventory("cocoa", 200_000, 2, 180_000, 2), false);
  assert.equal(store.updateInventory("cocoa", 200_000, 1, 180_000, 1), true);
  assert.equal(store.inventoryList()[0].stock, 1);
  assert.equal(store.inventoryList()[0].price, 200_000);
});

test("file-backed inventory and orders survive reopening and share the reservation", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "chashni-test-"));
  const file = join(dir, "test.sqlite");
  const first = createCommerce(file, [{ ...item, stock: 1 }]);
  const second = createCommerce(file, [item]);
  t.after(() => { second.close(); first.close(); for (const suffix of ["", "-wal", "-shm"]) rmSync(file + suffix, { force: true }); rmdirSync(dir); });
  const code = first.placeOrder(input());
  assert.throws(() => second.placeOrder(input({ key: "second" })), /موجودی/);
  assert.equal(second.getOrder(code).lines[0].price, 180_000);
  assert.equal(second.inventoryList()[0].stock, 0);
});
