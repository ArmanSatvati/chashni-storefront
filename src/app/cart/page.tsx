import type { Metadata } from "next";
import { CartContent } from "@/components/cart/cart-content";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { getProducts } from "@/lib/catalog";
import { paymentMode, shippingRates, storeProfile } from "@/lib/commerce";
import { minimumOrderToman } from "@/lib/shop-profile";

export const metadata: Metadata = { title: "سبد خرید", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function CartPage() {
  const mode = paymentMode();
  const rates = mode ? shippingRates() : null;
  return (
    <main id="main-content" className="container content-page cart-page">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "سبد خرید" }]} />
      <div className="catalog-heading"><h1>سبد خرید</h1></div>
      <CartContent products={getProducts()} rates={rates} demo={mode === "demo"} minimum={minimumOrderToman(storeProfile())} />
    </main>
  );
}
