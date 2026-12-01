import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import type { CartLine, OrderStatus, PaymentMode } from "./order-rules.ts";
import { availableTransitions, maxCartLines, maxDeliveryNoteLength, maxQuantity, storeDate } from "./order-rules.ts";
import type { OrderListFilters } from "./order-list.ts";
import { minimumOrderToman, profileFrom } from "./shop-profile.ts";

type Seed = { slug: string; title: string; price: number; stock: number };
type Customer = { name: string; phone: string; city: string; address: string; postalCode: string };
export type CatalogImage = { id: string; bytes: Uint8Array };
type CheckoutInput = {
  key: string;
  customer: Customer;
  lines: (CartLine & { expectedPrice?: number })[];
  shippingCost: number;
  shippingLabel: string;
  expectedTotal: number;
  paymentMode: PaymentMode;
  deliveryNote?: string;
};

export type Inventory = { slug: string; title: string; price: number; stock: number };
type OrderRow = {
  id: number;
  code: string;
  checkout_key: string;
  fingerprint: string;
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  postal_code: string;
  shipping_cost: number;
  shipping_label: string;
  total: number;
  payment_mode: PaymentMode;
  status: OrderStatus;
  created_at: number;
  expires_at: number | null;
  shipment_code: string | null;
};
type LineRow = { slug: string; title: string; quantity: number; price: number };
type OnlinePayment = { order_id: number; gateway_key: string; authority: string | null; reference: string | null; lease: string | null; lease_until: number | null };


const reservationMs = 20 * 60 * 1000;
const fingerprint = (input: CheckoutInput) => createHash("sha256").update(JSON.stringify([
  input.customer, [...input.lines].sort((a, b) => a.slug.localeCompare(b.slug)),
  input.shippingCost, input.shippingLabel, input.expectedTotal, input.paymentMode,
  ...(input.deliveryNote ? [input.deliveryNote] : []),
])).digest("hex");

export class OrderError extends Error {
  readonly code = "CHASHNI_ORDER_VALIDATION";
}

export function isOrderError(error: unknown): error is OrderError {
  return error instanceof Error && "code" in error && error.code === "CHASHNI_ORDER_VALIDATION";
}

function createOrdersTable(name: "orders" | "orders_v2") {
  return `
    CREATE TABLE IF NOT EXISTS ${name} (
      id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, checkout_key TEXT NOT NULL UNIQUE,
      fingerprint TEXT NOT NULL, customer_name TEXT NOT NULL, phone TEXT NOT NULL,
      city TEXT NOT NULL, address TEXT NOT NULL, postal_code TEXT NOT NULL,
      shipping_cost INTEGER NOT NULL CHECK (shipping_cost >= 0), shipping_label TEXT NOT NULL,
      total INTEGER NOT NULL CHECK (total > 0),
      payment_mode TEXT NOT NULL CHECK (payment_mode IN ('demo', 'cash-on-delivery', 'zarinpal')),
      status TEXT NOT NULL CHECK (status IN ('awaiting_payment','placed','packing','shipped','delivered','cancelled')),
      created_at INTEGER NOT NULL, expires_at INTEGER, shipment_code TEXT
    ) STRICT;
  `;
}

export function createCommerce(path: string, seeds: readonly Seed[], clock = Date.now) {
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS inventory (
      slug TEXT PRIMARY KEY, title TEXT NOT NULL, price INTEGER NOT NULL CHECK (price > 0),
      stock INTEGER NOT NULL CHECK (stock >= 0)
    ) STRICT;
    ${createOrdersTable("orders")}
    CREATE TABLE IF NOT EXISTS order_lines (
      order_id INTEGER NOT NULL REFERENCES orders(id), slug TEXT NOT NULL REFERENCES inventory(slug),
      title TEXT NOT NULL, quantity INTEGER NOT NULL CHECK (quantity > 0),
      price INTEGER NOT NULL CHECK (price > 0), PRIMARY KEY (order_id, slug)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS orders_expiry ON orders(status, expires_at);
    CREATE TABLE IF NOT EXISTS online_payments (
      order_id INTEGER PRIMARY KEY REFERENCES orders(id), gateway_key TEXT NOT NULL,
      authority TEXT UNIQUE, reference TEXT UNIQUE, lease TEXT, lease_until INTEGER
    ) STRICT;
    CREATE TABLE IF NOT EXISTS order_events (
      id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
      status TEXT NOT NULL, recorded_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS order_events_by_order ON order_events(order_id, id);
    CREATE TABLE IF NOT EXISTS order_delivery_notes (
      order_id INTEGER PRIMARY KEY REFERENCES orders(id), note TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1), content TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS catalog_images (
      id TEXT PRIMARY KEY, bytes BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS product_records (
      slug TEXT PRIMARY KEY REFERENCES inventory(slug), details TEXT NOT NULL, published INTEGER NOT NULL CHECK (published IN (0,1))
    ) STRICT;
  `);

  function transaction<T>(work: () => T): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = work();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  const existingOrders = db.prepare("SELECT sql FROM sqlite_master WHERE name = 'orders'").get();
  if (!String(existingOrders?.sql).includes("'zarinpal'")) {
    db.exec("PRAGMA foreign_keys = OFF");
    try {
      transaction(() => {
        const current = db.prepare("SELECT sql FROM sqlite_master WHERE name = 'orders'").get();
        if (String(current?.sql).includes("'zarinpal'")) return;
        db.exec(createOrdersTable("orders_v2"));
        db.exec("INSERT INTO orders_v2 SELECT * FROM orders; DROP TABLE orders; ALTER TABLE orders_v2 RENAME TO orders; CREATE INDEX orders_expiry ON orders(status, expires_at);");
        if (db.prepare("PRAGMA foreign_key_check").get()) throw new Error("Order database migration failed integrity validation.");
      });
    } finally { db.exec("PRAGMA foreign_keys = ON"); }
  }

  transaction(() => {
    const insert = db.prepare("INSERT OR IGNORE INTO inventory (slug, title, price, stock) VALUES (?, ?, ?, ?)");
    for (const item of seeds) insert.run(item.slug, item.title, item.price, item.stock);
  });

  function orderByCode(code: string) {
    return db.prepare("SELECT * FROM orders WHERE code = ?").get(code) as OrderRow | undefined;
  }

  function orderLines(order: number) {
    return db.prepare("SELECT slug, title, quantity, price FROM order_lines WHERE order_id = ? ORDER BY slug").all(order) as LineRow[];
  }

  function recordEvent(order: number | bigint, status: OrderStatus) {
    db.prepare("INSERT INTO order_events (order_id, status, recorded_at) VALUES (?, ?, ?)").run(order, status, clock());
  }

  function cancel(order: number) {
    const release = db.prepare("UPDATE inventory SET stock = stock + ? WHERE slug = ?");
    for (const line of orderLines(order)) release.run(line.quantity, line.slug);
    db.prepare("UPDATE orders SET status = 'cancelled', expires_at = NULL WHERE id = ?").run(order);
    recordEvent(order, "cancelled");
  }

  function expire() {
    const now = clock();
    const expired = db.prepare(`SELECT orders.id FROM orders LEFT JOIN online_payments ON online_payments.order_id = orders.id
      WHERE orders.status = 'awaiting_payment' AND orders.expires_at <= ? AND (online_payments.lease_until IS NULL OR online_payments.lease_until <= ?)`).all(now, now) as { id: number }[];
    for (const order of expired) cancel(order.id);
  }

  function refreshExpiry() {
    const expired = db.prepare("SELECT 1 FROM orders WHERE status = 'awaiting_payment' AND expires_at <= ? LIMIT 1").get(clock());
    if (expired) transaction(expire);
  }

  function inventoryList() {
    refreshExpiry();
    return db.prepare("SELECT slug, title, price, stock FROM inventory").all() as Inventory[];
  }

  function placeOrder(input: CheckoutInput) {
    if (input.deliveryNote && input.deliveryNote.length > maxDeliveryNoteLength) {
      throw new OrderError("یادداشت تحویل بیش از حد طولانی است.");
    }
    if (!input.lines.length || input.lines.length > maxCartLines ||
        new Set(input.lines.map((line) => line.slug)).size !== input.lines.length ||
        input.lines.some((line) => !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > maxQuantity) ||
        !Number.isSafeInteger(input.shippingCost) || input.shippingCost < 0 ||
        !Number.isSafeInteger(input.expectedTotal) || input.expectedTotal <= 0) {
      throw new OrderError("اطلاعات سبد خرید معتبر نیست.");
    }

    return transaction(() => {
      expire();
      const requestHash = fingerprint(input);
      const existing = db.prepare("SELECT code, fingerprint FROM orders WHERE checkout_key = ?").get(input.key);
      if (existing) {
        if (existing.fingerprint !== requestHash) throw new OrderError("صفحه را تازه کن و دوباره سفارش بده.");
        return String(existing.code);
      }
      const find = db.prepare("SELECT slug, title, price, stock FROM inventory WHERE slug = ?");
      const blocked = db.prepare("SELECT 1 FROM product_records WHERE slug = ? AND (published = 0 OR NULLIF(json_extract(details, '$.expiry'), '') < ?)");
      const today = storeDate(clock());
      const lines = input.lines.map(({ slug, quantity, expectedPrice }) => {
        const item = find.get(slug) as Inventory | undefined;
        if (blocked.get(slug, today)) {
          throw new OrderError("یکی از کالاها دیگر قابل خرید نیست. سبد را بازبینی کن.");
        }
        if (!item || item.stock < quantity) throw new OrderError("موجودی یکی از کالاها تغییر کرده است. سبد را بازبینی کن.");
        if (expectedPrice !== undefined && expectedPrice !== item.price) throw new OrderError("قیمت سفارش تغییر کرده است. صفحه را تازه کن و مبلغ را دوباره بررسی کن.");
        return { ...item, quantity };
      });
      const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
      const minimum = minimumOrderToman(profileFrom(settings()));
      if (subtotal < minimum) throw new OrderError("جمع کالاها باید دست‌کم " + minimum.toLocaleString("fa-IR") + " تومان باشد.");
      const total = subtotal + input.shippingCost;
      if (total !== input.expectedTotal) throw new OrderError("قیمت سفارش تغییر کرده است. صفحه را تازه کن و مبلغ را دوباره بررسی کن.");

      const code = randomBytes(10).toString("hex").toUpperCase();
      const now = clock();
      const awaiting = input.paymentMode !== "cash-on-delivery";
      const { name, phone, city, address, postalCode } = input.customer;
      const created = db.prepare(`
        INSERT INTO orders (code, checkout_key, fingerprint, customer_name, phone, city, address, postal_code,
          shipping_cost, shipping_label, total, payment_mode, status, created_at, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(code, input.key, requestHash, name, phone, city, address, postalCode, input.shippingCost,
        input.shippingLabel, total, input.paymentMode, awaiting ? "awaiting_payment" : "placed", now,
        awaiting ? now + reservationMs : null);

      if (input.deliveryNote) {
        db.prepare("INSERT INTO order_delivery_notes (order_id, note) VALUES (?, ?)").run(created.lastInsertRowid, input.deliveryNote);
      }

      const insert = db.prepare("INSERT INTO order_lines (order_id, slug, title, quantity, price) VALUES (?, ?, ?, ?, ?)");
      const reserve = db.prepare("UPDATE inventory SET stock = stock - ? WHERE slug = ? AND stock >= ?");
      for (const line of lines) {
        if (!reserve.run(line.quantity, line.slug, line.quantity).changes) throw new OrderError("موجودی کالا تغییر کرده است.");
        insert.run(created.lastInsertRowid, line.slug, line.title, line.quantity, line.price);
      }
      recordEvent(created.lastInsertRowid, awaiting ? "awaiting_payment" : "placed");
      return code;
    });
  }

  function getOrder(code: string) {
    refreshExpiry();
    const order = orderByCode(code);
    return order && {
      ...order, lines: orderLines(order.id),
      deliveryNote: db.prepare("SELECT note FROM order_delivery_notes WHERE order_id = ?").get(order.id)?.note as string | undefined,
      events: db.prepare("SELECT status, recorded_at FROM order_events WHERE order_id = ? ORDER BY id").all(order.id) as {status: OrderStatus; recorded_at: number}[],
    };
  }

  function finishDemo(code: string, approved: boolean, checkoutKey: string) {
    return transaction(() => {
      expire();
      const order = orderByCode(code);
      if (!order || order.checkout_key !== checkoutKey || order.payment_mode !== "demo") return false;
      if (order.status === "awaiting_payment") {
        if (approved) {
          db.prepare("UPDATE orders SET status = 'placed', expires_at = NULL WHERE id = ?").run(order.id);
          recordEvent(order.id, "placed");
        } else cancel(order.id);
      }
      return true;
    });
  }

  function updateOrder(code: string, next: OrderStatus, shipmentCode?: string) {
    return transaction(() => {
      const order = orderByCode(code);
      if (!order || !availableTransitions(order.status, order.payment_mode).includes(next)) return false;
      if (next === "cancelled") cancel(order.id);
      else {
        const tracking = shipmentCode?.trim();
        if (next === "shipped" && (!tracking || tracking.length < 4 || tracking.length > 64)) return false;
        db.prepare("UPDATE orders SET status = ?, shipment_code = COALESCE(?, shipment_code) WHERE id = ?")
          .run(next, next === "shipped" ? tracking! : null, order.id);
        recordEvent(order.id, next);
      }
      return true;
    });
  }

  function updateInventory(slug: string, price: number, stock: number, previousPrice: number, previousStock: number) {
    if (!Number.isSafeInteger(price) || price < 1 || price > 100_000_000 ||
        !Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000) return false;
    return Boolean(db.prepare("UPDATE inventory SET price = ?, stock = ? WHERE slug = ? AND price = ? AND stock = ?").run(price, stock, slug, previousPrice, previousStock).changes);
  }

  function paymentByOrder(orderId: number) {
    return db.prepare("SELECT * FROM online_payments WHERE order_id = ?").get(orderId) as OnlinePayment | undefined;
  }

  function paymentInfo(code: string) {
    const order = orderByCode(code);
    return order && paymentByOrder(order.id);
  }

  function claimOnlinePayment(code: string, key: string, gatewayKey: string) {
    return transaction(() => {
      expire();
      const order = orderByCode(code);
      if (!order || order.checkout_key !== key || order.payment_mode !== "zarinpal" || order.status !== "awaiting_payment") return null;
      const payment = paymentByOrder(order.id);
      if (payment && payment.gateway_key !== gatewayKey) return null;
      if (payment?.authority) return { orderId: order.id, amount: order.total, authority: payment.authority, lease: null };
      const now = clock();
      if (payment?.lease_until && payment.lease_until > now) return null;
      const lease = randomBytes(16).toString("hex");
      db.prepare(`INSERT INTO online_payments (order_id, gateway_key, lease, lease_until) VALUES (?, ?, ?, ?)
        ON CONFLICT (order_id) DO UPDATE SET lease = excluded.lease, lease_until = excluded.lease_until`)
        .run(order.id, gatewayKey, lease, now + 30_000);
      return { orderId: order.id, amount: order.total, authority: null, lease };
    });
  }

  function storeOnlineAuthority(orderId: number, lease: string, authority: string) {
    return transaction(() => {
      const updated = db.prepare(`UPDATE online_payments SET authority = ?, lease = NULL, lease_until = NULL
        WHERE order_id = ? AND lease = ? AND lease_until > ? AND authority IS NULL`)
        .run(authority, orderId, lease, clock());
      if (!updated.changes) return false;
      db.prepare("UPDATE orders SET expires_at = NULL WHERE id = ?").run(orderId);
      return true;
    });
  }

  function abandonOnlineLease(orderId: number, lease: string) {
    db.prepare("DELETE FROM online_payments WHERE order_id = ? AND lease = ? AND authority IS NULL").run(orderId, lease);
  }

  function recordVerifiedPayment(code: string, gatewayKey: string, authority: string, reference: string) {
    return transaction(() => {
      const order = orderByCode(code);
      if (!order || order.payment_mode !== "zarinpal") return false;
      const payment = paymentByOrder(order.id);
      if (!payment || payment.gateway_key !== gatewayKey || payment.authority !== authority) return false;
      if (payment.reference) return payment.reference === reference;
      if (order.status !== "awaiting_payment") return false;
      db.prepare("UPDATE online_payments SET reference = ? WHERE order_id = ?").run(reference, order.id);
      db.prepare("UPDATE orders SET status = 'placed', expires_at = NULL WHERE id = ?").run(order.id);
      recordEvent(order.id, "placed");
      return true;
    });
  }

  function releaseReversedPayment(code: string, gatewayKey: string, authority: string) {
    return transaction(() => {
      const order = orderByCode(code);
      if (!order || order.payment_mode !== "zarinpal" || order.status !== "awaiting_payment") return false;
      const payment = paymentByOrder(order.id);
      if (!payment || payment.gateway_key !== gatewayKey || payment.authority !== authority || payment.reference) return false;
      cancel(order.id);
      return true;
    });
  }

  function productRecords() {
    return db.prepare("SELECT slug, details, published FROM product_records").all() as {slug: string; details: string; published: number}[];
  }

  function saveProduct(slug: string, title: string, details: string, publish: boolean, createPrice?: number, image?: CatalogImage) {
    return transaction(() => {
      if (createPrice !== undefined) {
        const created = db.prepare("INSERT OR IGNORE INTO inventory (slug, title, price, stock) VALUES (?, ?, ?, 0)").run(slug, title, createPrice);
        if (!created.changes) return false;
      } else if (!db.prepare("UPDATE inventory SET title = ? WHERE slug = ?").run(title, slug).changes) return false;
      if (image) db.prepare("INSERT OR IGNORE INTO catalog_images (id, bytes) VALUES (?, ?)").run(image.id, image.bytes);
      db.prepare(`INSERT INTO product_records (slug, details, published) VALUES (?, ?, ?)
        ON CONFLICT (slug) DO UPDATE SET details = excluded.details, published = excluded.published`)
        .run(slug, details, Number(publish));
      return true;
    });
  }
  function catalogImage(id: string, publishedOnly = true) {
    if (publishedOnly && !db.prepare("SELECT 1 FROM product_records WHERE published = 1 AND json_extract(details, '$.image') = ?").get("/catalog-media/" + id)) return undefined;
    return db.prepare("SELECT bytes FROM catalog_images WHERE id = ?").get(id)?.bytes as Uint8Array | undefined;
  }

  function saveSettings(content: string) {
    db.prepare(`INSERT INTO store_settings (id, content) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET content = excluded.content`).run(content);
  }

  function settings() {
    return db.prepare("SELECT content FROM store_settings WHERE id = 1").get()?.content as string | undefined;
  }

  function listOrders(limit: number, offset: number, { status, code }: OrderListFilters = {}) {
    refreshExpiry();
    const conditions: string[] = [];
    const values: string[] = [];
    if (status) { conditions.push("status = ?"); values.push(status); }
    if (code) { conditions.push("code = ?"); values.push(code); }
    const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
    return db.prepare("SELECT * FROM orders" + where + " ORDER BY id DESC LIMIT ? OFFSET ?")
      .all(...values, limit, offset) as OrderRow[];
  }

  return { inventoryList, placeOrder, getOrder, finishDemo, updateOrder, updateInventory, listOrders, paymentInfo, claimOnlinePayment, storeOnlineAuthority, abandonOnlineLease, recordVerifiedPayment, releaseReversedPayment, productRecords, saveProduct, catalogImage, saveSettings, settings, close: () => db.close() };
}
