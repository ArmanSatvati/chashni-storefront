const DEFAULT_PAGE_SIZE = 8;

/** @param {string} text */
function normalizeSearch(text) {
  return text.toLowerCase().normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[ـ\u064b-\u065f]/g, "")
    .replace(/[\s\u200c\u200d-]+/g, " ")
    .trim();
}

/**
 * @typedef {{ categoryId: string, price: number, brand?: string, soldOut?: boolean, oldPrice?: number, title: string, englishTitle: string, tastingNote?: string, category?: string, size?: string }} SearchableProduct
 * @template {SearchableProduct} T
 * @param {T[]} items
 * @param {{ category?: string, availability?: "all" | "in-stock", onSale?: boolean, q?: string, minPrice?: number, maxPrice?: number }} query
 */
export function filterProducts(items, query = {}) {
  let result = items;
  if (query.category) result = result.filter((item) => item.categoryId === query.category);
  if (query.availability === "in-stock") result = result.filter((item) => !item.soldOut);
  if (query.onSale) result = result.filter((item) => Boolean(item.oldPrice));

  if (query.minPrice !== undefined) result = result.filter((item) => item.price >= /** @type {number} */ (query.minPrice));
  if (query.maxPrice !== undefined) result = result.filter((item) => item.price <= /** @type {number} */ (query.maxPrice));

  const term = normalizeSearch(query.q ?? "");
  if (!term) return result;
  const terms = term.split(" ");
  return result.filter((item) => {
    const searchable = normalizeSearch([item.title, item.englishTitle, item.brand, item.tastingNote, item.category, item.size].join(" "));
    return terms.every((part) => searchable.includes(part));
  });
}

/**
 * @template {{ price: number }} T
 * @param {T[]} items
 * @param {"newest" | "price-asc" | "price-desc"} sort
 */
export function sortProducts(items, sort = "newest") {
  const result = [...items];
  if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
  return result;
}

/**
 * @template T
 * @param {T[]} items
 * @param {number} page
 * @param {number} [pageSize]
 */
export function paginate(items, page = 1, pageSize = DEFAULT_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page || 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), currentPage, totalPages, totalItems: items.length };
}
