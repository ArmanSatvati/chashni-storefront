"use client";

import { useActionState, useState } from "react";
import { saveCatalogProduct } from "@/app/admin/product/actions";
import { categories } from "@/data/mock-catalog";
import { maxProductImageBytes } from "@/lib/catalog-limits";
import type { Product } from "@/types/catalog";

export function CatalogForm({ product }: { product?: Product & { published: boolean } }) {
  const [state, action, pending] = useActionState(saveCatalogProduct, {});
  const [values, setValues] = useState({
    slug: "", price: "", oldPrice: product?.oldPrice?.toString() ?? "",
    category: product?.categoryId ?? "", title: product?.title ?? "", englishTitle: product?.englishTitle ?? "",
    size: product?.size ?? "", brand: product?.brand ?? "", origin: product?.origin ?? "",
    tastingNote: product?.tastingNote ?? "", expiry: product?.expiry ?? "", image: product?.image ?? "",
    description: product?.description ?? "", ingredients: product?.ingredients ?? "", allergens: product?.allergens ?? "",
  });
  const [uploadError, setUploadError] = useState("");
  const [published, setPublished] = useState(product?.published ?? false);
  const props = (name: keyof typeof values) => ({
    name, value: values[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setValues((current) => ({...current, [name]:event.target.value})),
  });

  return (
    <form className="commerce-fields" action={action}>
      {product && <input type="hidden" name="editing" value={product.slug} />}
      {!product && <label>شناسهٔ انگلیسی<input {...props("slug")} required dir="ltr" maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>}
      <label>نام کالا<input {...props("title")} required minLength={3} maxLength={120} /></label>
      <label>نام انگلیسی<input {...props("englishTitle")} dir="ltr" maxLength={120} /></label>
      <label>دسته<select {...props("category")} required><option value="">انتخاب دسته</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.title}</option>)}</select></label>
      <label>وزن یا حجم<input {...props("size")} required maxLength={60} /></label>
      <label>برند<input {...props("brand")} maxLength={120} /></label>
      <label>کشور تولید<input {...props("origin")} maxLength={120} /></label>
      <label>طعم<input {...props("tastingNote")} maxLength={120} /></label>
      {!product && <label>قیمت به تومان<input {...props("price")} type="number" dir="ltr" min={1} max={100000000} required /></label>}
      <label>قیمت پیش از تخفیف<input {...props("oldPrice")} type="number" dir="ltr" min={1} max={100000000} /></label>
      <label>تاریخ انقضای محموله<input {...props("expiry")} type="date" dir="ltr" /></label>
      <label className="commerce-fields__wide">بارگذاری تصویر<input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" aria-invalid={Boolean(uploadError)} aria-describedby="image-limit" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        const message = file && file.size > maxProductImageBytes ? "حجم تصویر باید حداکثر ۸۵۰ کیلوبایت باشد." : "";
        event.currentTarget.setCustomValidity(message);
        setUploadError(message);
      }} />
        <small id="image-limit" className={uploadError ? "commerce-error" : undefined}>{uploadError || "JPG، PNG یا WebP تا ۸۵۰ کیلوبایت. برای تغییر عکس فعلی، فایل تازه انتخاب کن."}</small>
      </label>
      <label className="commerce-fields__wide">یا مسیر تصویر موجود<input {...props("image")} dir="ltr" placeholder="/images/products/..." /></label>
      <label className="commerce-fields__wide">توضیحات<textarea {...props("description")} rows={3} maxLength={1200} /></label>
      <label className="commerce-fields__wide">ترکیبات روی بسته<textarea {...props("ingredients")} rows={2} maxLength={1200} /></label>
      <label className="commerce-fields__wide">آلرژن‌های درج‌شده روی بسته<textarea {...props("allergens")} rows={2} maxLength={1200} /></label>
      <label className="catalog-publish commerce-fields__wide"><input name="published" type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> نمایش در فروشگاه</label>
      {state.error && <p className="commerce-error commerce-fields__wide" role="alert">{state.error}</p>}
      <button type="submit" className="button button--primary commerce-fields__wide" disabled={pending}>{pending ? "در حال ذخیره…" : "ذخیرهٔ کالا"}</button>
    </form>
  );
}
