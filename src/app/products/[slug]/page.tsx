import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Package, Truck } from "lucide-react";
import { AddToCart } from "@/components/cart/add-to-cart";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductCard } from "@/components/product/product-card";
import { SaveProduct } from "@/components/product/save-product";
import { formatPrice } from "@/lib/format-price";
import { indexingEnabled, siteOrigin } from "@/lib/store-metadata";
import { paymentMode } from "@/lib/commerce";
import { categories } from "@/data/mock-catalog";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProductBySlug((await params).slug);
  if (!product) return { title: "محصول پیدا نشد", robots: { index: false, follow: false } };
  const canonical = "/products/" + product.slug;
  const origin = siteOrigin();
  return {
    title: product.title,
    description: product.description,
    alternates: origin ? { canonical } : undefined,
    openGraph: origin ? {
      title: product.title,
      description: product.description,
      url: origin + canonical,
      siteName: "چاشنی",
      locale: "fa_IR",
      images: [{ url: origin + product.image, alt: product.title }],
    } : undefined,
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();

  const category = categories.find((item) => item.id === product.categoryId);
  const related = getRelatedProducts(product);
  const demo = paymentMode() === "demo";
  const expiry = product.expiry ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(product.expiry + "T00:00:00Z")) : undefined;
  const schema = indexingEnabled() ? {
    "@context": "https://schema.org", "@type": "Product", name: product.title,
    image: siteOrigin() + product.image, description: product.description,
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    offers: { "@type": "Offer", price: product.price * 10, priceCurrency: "IRR", url: siteOrigin() + "/products/" + product.slug,
      availability: "https://schema.org/" + (product.soldOut ? "OutOfStock" : "InStock") },
  } : null;
  return (
    <main id="main-content" className="container content-page">
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} /> }
      <Breadcrumbs items={[
        { label: "خانه", href: "/" },
        { label: "محصولات", href: "/products" },
        ...(category ? [{ label: category.title, href: "/products?category=" + category.id }] : []),
        { label: product.title },
      ]} />
      <div className="product-detail">
        <figure className="product-detail__figure">
          <div className="product-detail__photo">
            <Image src={product.image} alt={product.title} fill preload sizes="(max-width: 760px) 100vw, 52vw" />
          </div>
          {demo && <figcaption>تصویر نمونهٔ بسته‌بندی</figcaption>}
        </figure>
        <section className="product-detail__info" aria-labelledby="product-title">
          <p className="eyebrow">{product.category}</p>
          <h1 id="product-title">{product.title}</h1>
          <p className="detail-english" lang="en" dir="ltr">{product.englishTitle}</p>
          <p className="detail-description">{product.description}</p>
          <dl className="product-specs">
            <div><dt>اندازه</dt><dd>{product.size}</dd></div>
            {product.tastingNote && <div><dt>طعم</dt><dd>{product.tastingNote}</dd></div>}
            {product.brand && <div><dt>برند</dt><dd>{product.brand}</dd></div>}
            {product.origin && <div><dt>کشور تولید</dt><dd>{product.origin}</dd></div>}
            {expiry && <div><dt>تاریخ انقضای محموله</dt><dd>{expiry}</dd></div>}
          </dl>
          <div className="buy-section">
            <div className="buy-section__top">
              <div className="price price--detail">
                {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
                <strong>{formatPrice(product.price)} <small>تومان</small></strong>
              </div>
              <span className={product.soldOut ? "stock-pill stock-pill--out" : "stock-pill"}>
                {product.soldOut ? "ناموجود" : "موجود"}
              </span>
            </div>
            <AddToCart product={product} />
            <div className="receipt-actions"><SaveProduct slug={product.slug} title={product.title} /></div>
            <p className="purchase-note"><Truck size={16} aria-hidden="true" /> <Link className="text-link" href="/help#delivery">تعرفه و روش ارسال</Link></p>
          </div>
          {(product.ingredients || product.allergens) && <details className="product-details" open={Boolean(product.allergens)}><summary><Package size={18} aria-hidden="true" /> ترکیبات و آلرژن‌ها</summary>
            {product.ingredients && <p className="preserve-lines">{product.ingredients}</p>}
            {product.allergens && <p className="preserve-lines"><strong>آلرژن‌ها</strong> {product.allergens}</p>}
          </details>}
          {product.highlights && (
            <details className="product-details">
              <summary><Package size={18} aria-hidden="true" /> ویژگی‌های محصول</summary>
              <ul>{product.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
            </details>
          )}
        </section>
      </div>
      {related.length > 0 && (
        <section className="related section" aria-labelledby="related-title">
          <div className="section-heading">
            <div><h2 id="related-title">طعم‌های نزدیک</h2></div>
            <Link href={"/products?category=" + product.categoryId} className="text-link">دیدن دسته</Link>
          </div>
          <div className="product-grid">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}
    </main>
  );
}
