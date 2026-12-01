"use server";

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { redirect } from "next/navigation";
import { categories } from "@/data/mock-catalog";
import { isAdmin } from "@/lib/admin-auth";
import { getAdminProducts } from "@/lib/catalog";
import { getCommerce } from "@/lib/commerce";
import { makeCatalogImage, mediaPath } from "@/lib/catalog-image";
import { maxProductImageBytes } from "@/lib/catalog-limits";
import { latinDigits } from "@/lib/order-rules";

type State = { error?: string };

export async function saveCatalogProduct(_: State, data: FormData): Promise<State> {
  if (!(await isAdmin())) redirect("/admin");
  function field(key: string) {
    const value = data.get(key);
    return typeof value === "string" ? value.trim() : "";
  }
  const editing = field("editing");
  const slug = editing || field("slug");
  const current = editing ? getAdminProducts().find((item) => item.slug === editing) : undefined;
  const category = categories.find((item) => item.id === field("category"));
  const title = field("title");
  const size = field("size");
  let image = field("image");
  const upload = data.get("imageFile");
  const expiry = field("expiry");
  const price = Number(latinDigits(field("price")));
  const listPrice = field("oldPrice");
  const oldPrice = listPrice ? Number(latinDigits(listPrice)) : undefined;
  const description = field("description");
  const brand = field("brand");
  const origin = field("origin");
  const ingredients = field("ingredients");
  const allergens = field("allergens");
  const englishTitle = field("englishTitle");
  const tastingNote = field("tastingNote");
  const publish = field("published") === "on";

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80 || (editing && !current)) return { error: "شناسهٔ محصول معتبر نیست." };
  if (!category || title.length < 3 || title.length > 120 || size.length < 1 || size.length > 60) return { error: "نام، دسته و اندازهٔ کالا را بررسی کن." };
  if (!editing && (!Number.isSafeInteger(price) || price < 1 || price > 100_000_000)) return { error: "قیمت معتبر نیست." };
  if (oldPrice !== undefined && (!Number.isSafeInteger(oldPrice) || oldPrice < 1 || oldPrice > 100_000_000)) return { error: "قیمت پیش از تخفیف معتبر نیست." };
  if (expiry) {
    const parsed = new Date(expiry + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== expiry) {
      return { error: "تاریخ انقضا را با تاریخ معتبر وارد کن." };
    }
  }
  if ([description, ingredients, allergens].some((value) => value.length > 1200) ||
      [brand, origin, englishTitle, tastingNote].some((value) => value.length > 120)) return { error: "طول یکی از فیلدها بیش از حد مجاز است." };

  const store = getCommerce();
  const file = upload instanceof File && upload.size ? upload : undefined;
  if (file && file.size > maxProductImageBytes) return { error: "حجم تصویر باید حداکثر ۸۵۰ کیلوبایت باشد." };
  const prepared = file ? await makeCatalogImage(file) : undefined;
  if (file && !prepared) return { error: "تصویر معتبر JPG، PNG یا WebP انتخاب کن." };
  if (prepared) image = "/catalog-media/" + prepared.id;
  else {
    const stored = image.match(mediaPath)?.[1];
    const local = /^\/images\/products\/[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(?:webp|jpg|jpeg|png)$/i.test(image) && existsSync(resolve("public", "." + image));
    if (!local && (!stored || !store.catalogImage(stored, false))) return { error: "تصویر کالا را بارگذاری کن یا مسیر تصویر موجود را مشخص کن." };
  }

  const details = JSON.stringify({
    id: current?.id ?? slug, slug, title, size, category: category.title, categoryId: category.id, image,
    englishTitle, description, brand, origin, tastingNote, ingredients, allergens, expiry, oldPrice, highlights: current?.highlights,
  });
  const result = store.saveProduct(slug, title, details, publish, editing ? undefined : price, prepared);
  if (!result) return { error: "شناسه قبلاً ثبت شده یا کالا در دسترس نیست." };
  redirect("/admin#inventory");
}
