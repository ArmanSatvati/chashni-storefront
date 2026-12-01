import type { Product } from "@/types/catalog";
import { products } from "@/data/mock-catalog";
import { getCommerce } from "@/lib/commerce";
import { storeDate } from "@/lib/order-rules";

type RecordFields = Pick<Product, "id" | "slug" | "title" | "englishTitle" | "category" | "categoryId" |
  "size" | "image" | "tastingNote" | "oldPrice" | "description" | "highlights" | "brand" | "origin" | "ingredients" | "allergens" | "expiry">;

function dataFor(slug: string, stored: string | undefined) {
  if (stored) {
    try { return JSON.parse(stored) as RecordFields; } catch { return undefined; }
  }
  return products.find((product) => product.slug === slug);
}

export function getAdminProducts() {
  const store = getCommerce();
  const records = new Map(store.productRecords().map((row) => [row.slug, row]));
  return store.inventoryList().flatMap((item) => {
    const record = records.get(item.slug);
    const data = dataFor(item.slug, record?.details);
    if (!data) return [];
    return [{
      ...data,
      title: item.title,
      price: item.price,
      oldPrice: (data.oldPrice ?? 0) > item.price ? data.oldPrice : undefined,
      stock: item.stock,
      soldOut: item.stock === 0,
      published: !record || record.published === 1,
    }];
  });
}

export function getProducts(): Product[] {
  const today = storeDate();
  return getAdminProducts().filter((product) => product.published).map((product) => {
    if (product.expiry && product.expiry < today) return { ...product, stock: 0, soldOut: true };
    return product;
  });
}

export function getProductBySlug(slug: string): Product | undefined {
  return getProducts().find((product) => product.slug === slug);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  return getProducts()
    .filter((item) => item.categoryId === product.categoryId && item.id !== product.id && !item.soldOut)
    .slice(0, limit);
}
