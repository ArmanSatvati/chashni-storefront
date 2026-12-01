"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format-price";

export function CartLink() {
  const count = Object.values(useCart()).reduce((total, quantity) => total + quantity, 0);
  return (
    <Link href="/cart" className="cart-link" aria-label={"سبد خرید، " + formatPrice(count) + " کالا"}>
      <ShoppingBag size={21} aria-hidden="true" />
      <span className="cart-link__label">سبد خرید</span>
      <span className="cart-link__count" aria-hidden="true">{formatPrice(count)}</span>
      <span className="sr-only" aria-live="polite">{formatPrice(count)} کالا در سبد خرید</span>
    </Link>
  );
}
