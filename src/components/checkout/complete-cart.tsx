"use client";

import { useEffect } from "react";
import { consumeCart } from "@/lib/cart-store";
import type { CartLine } from "@/lib/order-rules";

export function CompleteCart({ checkoutKey, lines }: { checkoutKey: string; lines: CartLine[] }) {
  useEffect(() => {
    try {
      const storageKey = "chashni-checkout:" + checkoutKey;
      const previous = sessionStorage.getItem("chashni-checkout") === checkoutKey;
      if (sessionStorage.getItem(storageKey) !== "pending" && !previous) return;
      sessionStorage.removeItem(storageKey);
      if (previous) sessionStorage.removeItem("chashni-checkout");
      consumeCart(lines);
    } catch { /* The order is already registered. */ }
  }, [checkoutKey, lines]);
  return null;
}
