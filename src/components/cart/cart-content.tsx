"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/format-price";
import { changeCartQuantity, removeCartItem, useCart } from "@/lib/cart-store";
import { maxCartLines, maxQuantity } from "@/lib/order-rules";
import type { ShippingRates } from "@/lib/order-rules";
import type { Product } from "@/types/catalog";

export function CartContent({ products, rates, demo, minimum }: { products: Product[]; rates: ShippingRates | null; demo: boolean; minimum: number }) {
  const cart = useCart();
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  const lines = Object.entries(cart).flatMap(([slug, quantity]) => {
    const product = bySlug.get(slug);
    return product ? [{ product, quantity, max: Math.min(maxQuantity, product.stock ?? 0) }] : [];
  });
  const removed = Object.keys(cart).filter((slug) => !bySlug.has(slug));
  const tooManyLines = Object.keys(cart).length > maxCartLines;
  const unavailable = Boolean(removed.length) || lines.some(({ quantity, max }) => quantity > max);
  const total = lines.reduce((amount, { product, quantity }) => amount + product.price * quantity, 0);
  const belowMinimum = total < minimum;

  if (!lines.length && !removed.length) {
    return (
      <section className="empty-panel">
        <ShoppingBag size={32} aria-hidden="true" />
        <h2>سبد خریدت خالی است.</h2>
        <Link href="/products" className="button button--primary">دیدن فروشگاه</Link>
      </section>
    );
  }
  return (
    <div className="cart-layout">
      <ul className="cart-lines" aria-label="کالاهای سبد">
        {removed.map((slug) => <li className="cart-line--removed" key={slug}><span>یک کالا دیگر در فروشگاه عرضه نمی‌شود.</span><button type="button" className="button button--outline" onClick={() => removeCartItem(slug)}>حذف از سبد</button></li>)}
        {lines.map(({ product, quantity, max }) => (
          <li key={product.slug} className="cart-line">
            <Link href={"/products/" + product.slug} className="cart-line__photo" aria-label={"مشاهدهٔ " + product.title}>
              <Image src={product.image} alt="" fill sizes="100px" />
            </Link>
            <div className="cart-line__product">
              <Link href={"/products/" + product.slug}><strong>{product.title}</strong></Link>
              <small>{product.size}</small>
              <strong>{formatPrice(product.price * quantity)} <small>تومان</small></strong>
              {quantity > max && <p className="commerce-error">{max ? "فقط " + formatPrice(max) + " عدد موجود است." : "ناموجود شده است."}</p>}
            </div>
            <div className="cart-line__actions">
              <div className="stepper" role="group" aria-label={"تعداد " + product.title}>
                <button type="button" disabled={quantity <= 1} aria-label="کاهش تعداد" onClick={() => changeCartQuantity(product.slug, -1)}><Minus size={16} aria-hidden="true" /></button>
                <span>{formatPrice(quantity)}</span>
                <button type="button" disabled={quantity >= max} aria-label="افزایش تعداد" onClick={() => changeCartQuantity(product.slug, 1, max)}><Plus size={16} aria-hidden="true" /></button>
              </div>
              <button type="button" className="icon-quiet" aria-label={"حذف " + product.title} onClick={() => removeCartItem(product.slug)}><Trash2 size={17} aria-hidden="true" /></button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="cart-summary" aria-labelledby="cart-total-heading">
        <h2 id="cart-total-heading">خلاصهٔ سبد</h2>
        <div><span>جمع کالاها</span><strong aria-live="polite">{formatPrice(total)} تومان</strong></div>
        {rates && <dl className="receipt-totals">
          <div><dt>پیک شهر تهران</dt><dd>{rates.tehran ? formatPrice(rates.tehran) + " تومان" : "رایگان"}</dd></div>
          <div><dt>ارسال پستی</dt><dd>{rates.other ? formatPrice(rates.other) + " تومان" : "رایگان"}</dd></div>
        </dl>}
        <p>{demo && "تعرفه‌ها آزمایشی‌اند. "}{rates && "گزینه‌های مقصد و زمان تحویل در مرحلهٔ ارسال مشخص می‌شوند. "}<Link className="text-link" href="/help#delivery">تعرفه و روش ارسال</Link></p>
        {unavailable && <p className="commerce-error" role="alert">تعداد کالاهای ناموجود را اصلاح یا آن‌ها را حذف کن.</p>}
        {tooManyLines && <p className="commerce-error" role="alert">هر سفارش حداکثر {formatPrice(maxCartLines)} کالای متفاوت می‌پذیرد. بعضی اقلام را از سبد حذف کن.</p>}
        {rates && belowMinimum && <p className="commerce-error" role="alert">حداقل خرید {formatPrice(minimum)} تومان است. {formatPrice(minimum - total)} تومان تا حداقل خرید مانده است.</p>}
        {rates && !unavailable && !tooManyLines && !belowMinimum ? <Link className="button button--primary" href="/checkout">ادامه به ثبت سفارش</Link>
          : !rates && <p>ثبت سفارش فعلاً در دسترس نیست.</p>}
        <Link className="text-link" href="/products">ادامهٔ مرور محصولات</Link>
      </aside>
    </div>
  );
}
