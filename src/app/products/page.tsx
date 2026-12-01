import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductCard } from "@/components/product/product-card";
import { ProductFilters } from "@/components/product/product-filters";
import { PaginationNav } from "@/components/product/pagination-nav";
import { categories } from "@/data/mock-catalog";
import { getProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format-price";
import { latinDigits } from "@/lib/order-rules";
import { filterProducts, paginate, sortProducts } from "@/lib/product-query";

type RawSearchParams = { [key: string]: string | string[] | undefined };

type Filters = {
  category?: string;
  availability: "all" | "in-stock";
  sort: "newest" | "price-asc" | "price-desc";
  q: string;
  onSale: boolean;
  minPrice?: number;
  maxPrice?: number;
};

export const metadata: Metadata = {
  title: "فروشگاه",
  description: "فروشگاه چاشنی با شکلات، قهوه، نوشیدنی، تنقلات و جعبه‌های هدیه.",
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function readPrice(value: string | undefined) {
  const digits = latinDigits((value ?? "").trim()).replace(/[,٬]/g, "");
  return /^\d{1,9}$/.test(digits) ? Number(digits) : undefined;
}

function categoryHref(filters: Filters, category = filters.category, page = 1) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (filters.availability !== "all") params.set("availability", filters.availability);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.q) params.set("q", filters.q);
  if (filters.onSale) params.set("onSale", "1");
  if (filters.minPrice !== undefined) params.set("min", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("max", String(filters.maxPrice));
  if (page !== 1) params.set("page", String(page));
  return params.size ? "/products?" + params : "/products";
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const raw = await searchParams;
  const sort = first(raw.sort);
  const activeCategory = categories.find((category) => category.id === first(raw.category));
  const filters: Filters = {
    category: activeCategory?.id,
    availability: first(raw.availability) === "in-stock" ? "in-stock" : "all",
    sort: sort === "price-asc" || sort === "price-desc" ? sort : "newest",
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    onSale: first(raw.onSale) === "1",
    minPrice: readPrice(first(raw.min)),
    maxPrice: readPrice(first(raw.max)),
  };
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    [filters.minPrice, filters.maxPrice] = [filters.maxPrice, filters.minPrice];
  }
  const page = Number.parseInt(first(raw.page) ?? "1", 10) || 1;
  const { items, currentPage, totalPages, totalItems } = paginate(
    sortProducts(filterProducts(getProducts(), filters), filters.sort), page,
  );

  return (
    <main id="main-content" className="container content-page catalog">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: activeCategory?.title ?? "فروشگاه" }]} />
      <div className="catalog-heading">
        <h1>{activeCategory?.title ?? (filters.onSale ? "پیشنهادهای فروشگاه" : "همهٔ محصولات")}</h1>
        {filters.q && <p>نتایج جست‌وجو برای «{filters.q}»</p>}
        {!filters.q && activeCategory && <p>{activeCategory.subtitle}</p>}
      </div>
      <nav className="filter-chips" aria-label="انتخاب دسته">
        <Link aria-current={!activeCategory ? "page" : undefined} href={categoryHref(filters, "")}>همه</Link>
        {categories.map((category) => (
          <Link key={category.id} aria-current={activeCategory?.id === category.id ? "page" : undefined} href={categoryHref(filters, category.id)}>{category.title}</Link>
        ))}
      </nav>
      <ProductFilters values={filters} />
      <p className="result-count">{formatPrice(totalItems)} محصول</p>
      {items.length > 0 ? (
        <div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      ) : (
        <section className="empty-panel">
          <h2>محصولی پیدا نشد.</h2>
          <p>نام کوتاه‌تری وارد کن یا فیلترها را بردار.</p>
          <Link href="/products" className="button button--outline">دیدن همهٔ محصولات</Link>
        </section>
      )}
      <PaginationNav currentPage={currentPage} totalPages={totalPages} buildHref={(number) => categoryHref(filters, filters.category, number)} />
    </main>
  );
}
