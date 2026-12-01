"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { formatPrice } from "@/lib/format-price";
import { useSavedProducts } from "@/lib/saved-products";
import type { Product } from "@/types/catalog";
import { SaveProduct } from "./save-product";

export type SavedProductSummary = Pick<Product, "slug" | "title" | "size" | "price" | "image" | "soldOut">;

export function SavedProductList({ products }: { products: SavedProductSummary[] }) {
  const saved = useSavedProducts();
  const catalog = new Map(products.map((product) => [product.slug, product]));
  if (!saved.length) {
    return (
      <section className="empty-panel">
        <Heart size={30} aria-hidden="true" />
        <h2>هنوز محصولی ذخیره نشده است.</h2>
        <Link className="button button--primary" href="/products">مرور محصولات</Link>
      </section>
    );
  }
  return (
    <ul className="cart-lines saved-product-list" aria-label="محصولات ذخیره‌شده">
      {saved.map((slug) => {
        const product = catalog.get(slug);
        if (!product) {
          return <li key={slug} className="cart-line--removed">
            <span>یک محصول دیگر در فروشگاه عرضه نمی‌شود.</span>
            <SaveProduct slug={slug} title="محصول خارج از فروشگاه" />
          </li>;
        }
        const href = "/products/" + slug;
        return <li key={slug} className="cart-line">
          <Link className="cart-line__photo" href={href} aria-label={"مشاهدهٔ " + product.title}>
            <Image src={product.image} alt="" fill sizes="100px" />
          </Link>
          <div className="cart-line__product">
            <Link href={href}><strong>{product.title}</strong></Link>
            <small>{product.size}{product.soldOut ? " · ناموجود" : ""}</small>
            <span>{formatPrice(product.price)} تومان</span>
          </div>
          <SaveProduct slug={slug} title={product.title} />
        </li>;
      })}
    </ul>
  );
}
