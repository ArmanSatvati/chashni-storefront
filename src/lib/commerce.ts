import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { products } from "@/data/mock-catalog";
import { createCommerce } from "@/lib/commerce-db";
import { gatewaySettings } from "@/lib/zarinpal";
import { daysRange, feeInTomans, profileFrom } from "@/lib/shop-profile";
import type { PaymentMode, ShippingRates } from "@/lib/order-rules";

type Commerce = ReturnType<typeof createCommerce>;
const runtime = globalThis as typeof globalThis & { chashniCommerce?: { path: string; store: Commerce } };

export function paymentMode(): PaymentMode | null {
  const mode = process.env.CHASHNI_PAYMENT_MODE ?? "demo";
  if (mode === "zarinpal") return gatewaySettings() ? mode : null;
  return mode === "demo" || mode === "cash-on-delivery" ? mode : null;
}

export function storeProfile() {
  return profileFrom(getCommerce().settings());
}

export function shippingRates(): ShippingRates | null {
  const profile = storeProfile();
  const demo = paymentMode() === "demo";
  const tehran = feeInTomans(profile.tehranRate) ?? (demo ? 65_000 : null);
  const other = feeInTomans(profile.postRate) ?? (demo ? 95_000 : null);
  return tehran === null || other === null ? null : {
    tehran, other,
    courierDays: daysRange(profile.courierDays) ?? (demo ? "۱–۲" : undefined),
    postDays: daysRange(profile.postDays) ?? (demo ? "۲–۵" : undefined),
  };
}

export function getCommerce() {
  const demo = (process.env.CHASHNI_PAYMENT_MODE ?? "demo") === "demo";
  const defaultFile = demo ? ".data/chashni-demo.sqlite" : ".data/chashni-live.sqlite";
  const path = resolve(process.env.CHASHNI_DB_PATH ?? defaultFile);
  if (runtime.chashniCommerce?.path === path) return runtime.chashniCommerce.store;
  mkdirSync(dirname(path), { recursive: true });
  const seed = products.map(({ slug, title, price, soldOut }) => ({
    slug, title, price, stock: demo && !soldOut ? 12 : 0,
  }));
  runtime.chashniCommerce = { path, store: createCommerce(path, seed) };
  return runtime.chashniCommerce.store;
}
