"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { changeCartQuantity, useCart } from "@/lib/cart-store";
import { maxCartLines, maxQuantity } from "@/lib/order-rules";
import { formatPrice } from "@/lib/format-price";
import type { Product } from "@/types/catalog";

export function AddToCart({ product, compact = false }: { product: Product; compact?: boolean }) {
  const cart = useCart();
  const count = Object.hasOwn(cart, product.slug) ? cart[product.slug] : 0;
  const [quantity, setQuantity] = useState(1);
  const remaining = Math.max(0, Math.min(product.stock ?? maxQuantity, maxQuantity) - count);
  const selected = Math.min(quantity, Math.max(remaining, 1));
  const full = count === 0 && Object.keys(cart).length >= maxCartLines;
  const unavailable = product.soldOut || remaining === 0 || full;
  const reason = product.soldOut ? "فعلاً ناموجود" : full ? "سبد به سقف اقلام متفاوت رسیده" : "حداکثر تعداد در سبد";
  const label = unavailable ? product.title + "، " + reason : "افزودن " + product.title + " به سبد خرید";

  function add() {
    changeCartQuantity(product.slug, compact ? 1 : selected, product.stock);
    setQuantity(1);
  }

  if (compact) {
    return (
      <button type="button" className="add-icon" onClick={add} aria-label={label} title={label} disabled={unavailable} data-has-count={count > 0}>
        {count > 0 ? <><Check size={16} aria-hidden="true" /><small>{formatPrice(count)}</small></> : <Plus size={19} aria-hidden="true" />}
      </button>
    );
  }
  return (
    <>
      <div className="add-detail">
        <div className="stepper" role="group" aria-label="تعداد برای افزودن به سبد">
          <button type="button" aria-label="کاهش تعداد" disabled={unavailable || selected <= 1} onClick={() => setQuantity(selected - 1)}><Minus size={16} aria-hidden="true" /></button>
          <span>{formatPrice(selected)}</span>
          <button type="button" aria-label="افزایش تعداد" disabled={unavailable || selected >= remaining} onClick={() => setQuantity(selected + 1)}><Plus size={16} aria-hidden="true" /></button>
        </div>
        <button type="button" className="button button--primary" disabled={unavailable} onClick={add}>
          {unavailable ? reason : "افزودن به سبد خرید"}
        </button>
      </div>
      {count > 0 && <div className="product-cart-confirm"><p className="in-cart-count" role="status">{formatPrice(count)} عدد در سبد خرید</p><Link className="text-link" href="/cart">دیدن سبد</Link></div>}
    </>
  );
}
