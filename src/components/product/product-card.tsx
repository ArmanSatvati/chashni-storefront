import Image from "next/image";
import Link from "next/link";
import { AddToCart } from "@/components/cart/add-to-cart";
import { SaveProduct } from "@/components/product/save-product";
import type { Product } from "@/types/catalog";
import { formatPrice } from "@/lib/format-price";

export function ProductCard({ product }: { product: Product }) {
  const href = "/products/" + product.slug;
  const discount = product.oldPrice ? Math.floor(100 * (product.oldPrice - product.price) / product.oldPrice) : 0;
  return (
    <article className="product-card">
      <div className="product-card__visual">
        <Link href={href} className="product-card__image" aria-label={"مشاهدهٔ " + product.title}>
          <Image src={product.image} alt={product.title} fill sizes="(max-width: 760px) 48vw, 280px" />
          {product.soldOut ? <span className="product-card__badge product-card__badge--muted">ناموجود</span>
            : product.oldPrice ? <span className="product-card__badge">{discount > 0 ? formatPrice(discount) + "٪ تخفیف" : "تخفیف"}</span> : null}
        </Link>
        <SaveProduct slug={product.slug} title={product.title} compact />
      </div>
      <div className="product-card__body">
        <p className="product-card__meta">{product.brand || product.category} <span>·</span> {product.size}</p>
        <h3><Link href={href}>{product.title}</Link></h3>
        <div className="product-card__footer">
          <div className="price">
            {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
            <strong>{formatPrice(product.price)} <small>تومان</small></strong>
          </div>
          <AddToCart product={product} compact />
        </div>
      </div>
    </article>
  );
}
