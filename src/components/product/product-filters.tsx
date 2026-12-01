import Link from "next/link";

type FilterValues = {
  category?: string; availability: string; sort: string; q: string; onSale: boolean;
  minPrice?: number; maxPrice?: number;
};

export function ProductFilters({ values }: { values: FilterValues }) {
  const active = Boolean(values.category || values.q || values.availability !== "all" ||
    values.sort !== "newest" || values.onSale || values.minPrice !== undefined || values.maxPrice !== undefined);
  const priceActive = values.minPrice !== undefined || values.maxPrice !== undefined;
  return (
    <form className="filters catalog-filters" action="/products" method="get" aria-label="فیلتر محصولات">
      {values.category && <input type="hidden" name="category" value={values.category} />}
      <div className="filters__field filters__field--search">
        <label htmlFor="f-q">جست‌وجو در نتایج</label>
        <input key={values.q} id="f-q" type="search" name="q" defaultValue={values.q} placeholder="نام، برند یا طعم محصول" />
      </div>
      <div className="filters__field">
        <label htmlFor="f-sort">مرتب‌سازی</label>
        <select key={values.sort} id="f-sort" name="sort" defaultValue={values.sort}>
          <option value="newest">پیش‌فرض</option><option value="price-asc">ارزان‌ترین</option><option value="price-desc">گران‌ترین</option>
        </select>
      </div>
      <label className="filters__checkbox"><input key={values.availability} name="availability" type="checkbox" value="in-stock" defaultChecked={values.availability === "in-stock"} /> فقط موجود</label>
      <label className="filters__checkbox"><input key={String(values.onSale)} name="onSale" type="checkbox" value="1" defaultChecked={values.onSale} /> تخفیف‌دارها</label>
      <div className="filters__actions">
        <button type="submit" className="button button--primary">اعمال</button>
        {active && <Link href="/products" className="text-link">پاک‌کردن</Link>}
      </div>
      <details className="price-filters" open={priceActive || undefined}>
        <summary>بازهٔ قیمت</summary>
        <div className="price-filters__fields">
          <div className="filters__field"><label htmlFor="f-min">از (تومان)</label><input id="f-min" key={values.minPrice} name="min" dir="ltr" inputMode="numeric" maxLength={14} defaultValue={values.minPrice} /></div>
          <div className="filters__field"><label htmlFor="f-max">تا (تومان)</label><input id="f-max" key={values.maxPrice} name="max" dir="ltr" inputMode="numeric" maxLength={14} defaultValue={values.maxPrice} /></div>
        </div>
      </details>
    </form>
  );
}
