import Image from "next/image";
import Link from "next/link";
import { Coffee, Gift, Search } from "lucide-react";
import { CategoryGrid } from "@/components/home/category-grid";
import { ProductCard } from "@/components/product/product-card";
import { getProducts } from "@/lib/catalog";
import { storefrontImages } from "@/data/storefront";

const featuredSlugs = new Set([
  "dark-pistachio-chocolate",
  "medium-roast-espresso",
  "milk-chocolate-hazelnut",
  "imported-belgian-wafer",
]);

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <main id="main-content">
      <section className="container hero" aria-labelledby="home-title">
        <div className="hero__copy">
          <p className="eyebrow"><span aria-hidden="true" /> شکلات، قهوه و تنقلات منتخب</p>
          <h1 id="home-title">زندگی کمی <em>چاشنی</em><br />می‌خواهد.</h1>
          <p>از یک تکه شکلات کنار قهوه تا جعبه‌ای برای هدیه، طعم دلخواهت را پیدا کن.</p>
          <div className="hero__actions">
            <Link href="/products" className="button button--primary">دیدن فروشگاه</Link>
            <Link href="/products?category=gift" className="button button--outline">جعبه‌های هدیه</Link>
          </div>
        </div>
        <div className="hero__media">
          <Image
            src={storefrontImages.hero.src}
            alt={storefrontImages.hero.alt}
            fill
            preload
            sizes="(max-width: 760px) 100vw, 58vw"
          />
        </div>
      </section>

      <CategoryGrid />

      <section className="featured section" aria-labelledby="featured-title">
        <div className="container">
          <div className="section-heading">
            <div><h2 id="featured-title">منتخب چاشنی</h2><p>چند طعم برای شروع.</p></div>
            <Link className="text-link" href="/products">همهٔ محصولات</Link>
          </div>
          <div className="product-grid">
            {getProducts().filter((product) => featuredSlugs.has(product.slug)).map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>

      <section className="container gift-section" aria-labelledby="gift-title">
        <div className="gift-section__image">
          <Image src={storefrontImages.gift.src} alt={storefrontImages.gift.alt} fill sizes="(max-width: 760px) 100vw, 56vw" />
        </div>
        <div className="gift-section__copy">
          <p className="eyebrow"><Gift size={18} aria-hidden="true" /> هدیه‌های چاشنی</p>
          <h2 id="gift-title">برای کسی که<br />دوستش داری.</h2>
          <p>جعبه‌ای از طعم‌های مختلف، برای وقتی که یک تکه شکلات کافی نیست.</p>
          <Link className="button button--light" href="/products?category=gift">دیدن جعبهٔ هدیه</Link>
        </div>
      </section>

      <section className="container browse-links" aria-label="راه‌های پیدا کردن محصول">
        <Link href="/products?category=coffee"><Coffee aria-hidden="true" size={23} /><span><strong>قهوه برای هر روز</strong><small>دیدن قهوه‌ها</small></span></Link>
        <Link href="/products?onSale=1"><span className="browse-links__percent" aria-hidden="true">٪</span><span><strong>پیشنهادهای فروشگاه</strong><small>دیدن محصولات تخفیف‌دار</small></span></Link>
        <Link href="/products"><Search aria-hidden="true" size={23} /><span><strong>یک طعم مشخص می‌خواهی؟</strong><small>جست‌وجو در همهٔ محصولات</small></span></Link>
      </section>
    </main>
  );
}
