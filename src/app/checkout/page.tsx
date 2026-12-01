import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { getProducts } from "@/lib/catalog";
import { paymentMode, shippingRates, storeProfile } from "@/lib/commerce";
import { minimumOrderToman } from "@/lib/shop-profile";

export const metadata: Metadata = { title: "ثبت سفارش", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  const mode = paymentMode();
  const rates = shippingRates();
  return (
    <main id="main-content" className="container content-page">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "سبد خرید", href: "/cart" }, { label: "ثبت سفارش" }]} />
      <div className="catalog-heading"><h1>ثبت سفارش</h1></div>
      {mode && rates ? (
        <CheckoutForm
          items={getProducts().map(({ slug, title, size, price, stock }) => ({ slug, title, size, price, stock: stock ?? 0 }))}
          checkoutKey={randomUUID()} mode={mode} rates={rates} minimum={minimumOrderToman(storeProfile())}
        />
      ) : (
        <section className="empty-panel">
          <h2>ثبت سفارش فعلاً در دسترس نیست.</h2>
          <Link className="button button--outline" href="/cart">بازگشت به سبد</Link>
        </section>
      )}
    </main>
  );
}
