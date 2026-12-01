"use client";

import { useMemo, useSyncExternalStore } from "react";

import { maxCartLines, maxQuantity } from "./order-rules.ts";
import type { CartLine } from "./order-rules.ts";

type Cart = Record<string, number>;
const key = "chashni.demo-cart.v1";
const changed = "chashni:cart-changed";
let memory = "{}";
let storageAvailable = true;

function getServerSnapshot() {
  return "{}";
}

function getSnapshot() {
  if (storageAvailable) {
    try {
      memory = window.localStorage.getItem(key) ?? "{}";
      return memory;
    } catch {
      storageAvailable = false;
    }
  }
  return memory;
}

function readCart(value: string): Cart {
  try {
    const data: unknown = JSON.parse(value);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(
      ([slug, count]) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
        Number.isSafeInteger(count) && count > 0 && count <= maxQuantity,
    ));
  } catch {
    return {};
  }
}

function subscribe(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(changed, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changed, onChange);
  };
}

export function changeCartQuantity(slug: string, amount: number, stock = maxQuantity) {
  const cart = readCart(getSnapshot());
  const current = Object.hasOwn(cart, slug) ? cart[slug] : 0;
  if (amount > 0 && !current && Object.keys(cart).length >= maxCartLines) return;
  const maximum = amount > 0 ? Math.max(current, Math.min(stock, maxQuantity)) : maxQuantity;
  const quantity = Math.min(maximum, Math.max(0, current + amount));
  if (quantity === current) return;
  if (quantity) cart[slug] = quantity;
  else delete cart[slug];
  writeCart(cart);
}

function writeCart(cart: Cart) {
  memory = JSON.stringify(cart);
  if (storageAvailable) {
    try {
      window.localStorage.setItem(key, memory);
    } catch {
      storageAvailable = false;
    }
  }
  window.dispatchEvent(new Event(changed));
}

export function removeCartItem(slug: string) {
  changeCartQuantity(slug, -maxQuantity);
}

export function consumeCart(lines: CartLine[]) {
  const cart = readCart(getSnapshot());
  for (const { slug, quantity } of lines) {
    const remaining = (cart[slug] ?? 0) - quantity;
    if (remaining > 0) cart[slug] = remaining;
    else delete cart[slug];
  }
  writeCart(cart);
}

export function useCart() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => readCart(snapshot), [snapshot]);
}
