import assert from "node:assert/strict";
import { test } from "node:test";
import { changeCartQuantity, removeCartItem } from "../src/lib/cart-store.ts";
import { createCommerce } from "../src/lib/commerce-db.ts";
import { orderListFilters, orderListUrl, orderSummaryCsv } from "../src/lib/order-list.ts";
import { maxCartLines } from "../src/lib/order-rules.ts";

test("the cart enforces both the stock limit and maximum number of items while keeping old lines removable", (t) => {
  const previous = globalThis.window;
  const browser = new EventTarget();
  const storage = new Map();
  browser.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  globalThis.window = browser;
  t.after(() => { globalThis.window = previous; });

  const read = () => JSON.parse(storage.get("chashni.demo-cart.v1"));
  changeCartQuantity("constructor", 1, 2);
  changeCartQuantity("constructor", 2, 2);
  assert.equal(read().constructor, 2);
  changeCartQuantity("constructor", 1, 1);
  assert.equal(read().constructor, 2);
  for (let index = 1; index < maxCartLines; index++) changeCartQuantity("item-" + index, 1);
  changeCartQuantity("extra", 1);
  assert.equal(Object.keys(read()).length, maxCartLines);
  assert.ok(!Object.hasOwn(read(), "extra"));
  removeCartItem("constructor");
  changeCartQuantity("extra", 1);
  assert.equal(read().extra, 1);
  assert.ok(!Object.hasOwn(read(), "constructor"));
});

test("admin filters compose and export only payment and shipping summaries", (t) => {
  const now = Date.parse("2026-12-01T10:00:00Z");
  const db = createCommerce(":memory:", [{ slug: "sample", title: "Test", price: 180000, stock: 5 }], () => now);
  t.after(() => db.close());
  const input = {
    customer: { name: "Synthetic name", phone: "09120000000", city: "Tehran", address: "Synthetic street", postalCode: "1234567890" },
    lines: [{ slug: "sample", quantity: 1 }],
    shippingCost: 65000,
    shippingLabel: "Courier",
    expectedTotal: 245000,
    paymentMode: "cash-on-delivery",
  };
  const first = db.placeOrder({ ...input, key: "first" });
  const second = db.placeOrder({ ...input, key: "second" });
  assert.equal(db.updateOrder(first, "packing"), true);
  const filters = orderListFilters({ status: "packing", code: first.toLowerCase() });
  assert.deepEqual(db.listOrders(20, 0, filters).map((order) => order.code), [first]);
  assert.equal(db.listOrders(20, 0, { status: "packing", code: second }).length, 0);
  assert.equal(orderListFilters({ status: "constructor" }).status, undefined);
  assert.equal(orderListUrl("/admin", filters, 2), "/admin?status=packing&code=" + first + "&page=2");
  const csv = orderSummaryCsv(db.listOrders(20, 0, filters));
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.match(csv, /2026-12-01T10:00:00.000Z/);
  assert.match(csv, /245000,65000/);
  assert.ok(csv.includes(first));
  for (const privateValue of [second, "Synthetic name", "09120000000", "Synthetic street", "1234567890"]) {
    assert.ok(!csv.includes(privateValue));
  }
});

test("minimum order checks the item subtotal, and a delivery note is persisted once", (t) => {
  const db = createCommerce(":memory:", [{ slug: "sample", title: "Test", price: 180000, stock: 5 }]);
  t.after(() => db.close());
  const input = {
    key: "checkout",
    customer: { name: "Synthetic name", phone: "09120000000", city: "Tehran", address: "Synthetic street", postalCode: "1234567890" },
    lines: [{ slug: "sample", quantity: 1 }],
    shippingCost: 65000,
    shippingLabel: "Courier",
    expectedTotal: 245000,
    paymentMode: "cash-on-delivery",
    deliveryNote: "Ring once\nLeave with reception",
  };
  db.saveSettings(JSON.stringify({ minimumOrder: "200000" }));
  assert.throws(() => db.placeOrder(input), { code: "CHASHNI_ORDER_VALIDATION" });
  assert.equal(db.inventoryList()[0].stock, 5);
  db.saveSettings(JSON.stringify({ minimumOrder: "180000" }));
  assert.throws(() => db.placeOrder({ ...input, deliveryNote: "x".repeat(401) }), { code: "CHASHNI_ORDER_VALIDATION" });
  const code = db.placeOrder(input);
  db.saveSettings(JSON.stringify({ minimumOrder: "200000" }));
  assert.equal(db.placeOrder(input), code);
  assert.throws(() => db.placeOrder({ ...input, deliveryNote: "New note" }), { code: "CHASHNI_ORDER_VALIDATION" });
  assert.equal(db.getOrder(code).deliveryNote, input.deliveryNote);
  assert.equal(db.inventoryList()[0].stock, 4);
  assert.doesNotMatch(orderSummaryCsv(db.listOrders(20, 0)), /Leave with reception/);
});
