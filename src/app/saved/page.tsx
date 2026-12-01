import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SavedProductList } from "@/components/product/saved-product-list";
import { getProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "محصولات ذخیره‌شده", robots: { index: false, follow: false } };

export default function SavedPage() {
  const products = getProducts().map(({ slug, title, size, price, image, soldOut }) => ({ slug, title, size, price, image, soldOut }));
  return (
    <main id="main-content" className="container content-page">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "محصولات ذخیره‌شده" }]} />
      <div className="catalog-heading">
        <h1>محصولات ذخیره‌شده</h1>
        <p>این فهرست در همین مرورگر نگهداری می‌شود.</p>
      </div>
      <SavedProductList products={products} />
    </main>
  );
}
