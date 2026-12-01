"use client";

import { Heart } from "lucide-react";
import { toggleSavedProduct, useSavedProducts } from "@/lib/saved-products";

export function SaveProduct({ slug, title, compact = false }: { slug: string; title: string; compact?: boolean }) {
  const saved = useSavedProducts().includes(slug);
  return (
    <button type="button" className={compact ? "save-product save-product--compact" : "button button--outline save-product"}
      aria-pressed={saved} aria-label={"ذخیرهٔ " + title} title={saved ? "حذف از ذخیره‌شده‌ها" : "ذخیره برای بعد"}
      onClick={() => toggleSavedProduct(slug)}>
      <Heart size={20} aria-hidden="true" fill={saved ? "currentColor" : "none"} />
      {!compact && <span>{saved ? "ذخیره شد" : "ذخیره برای بعد"}</span>}
    </button>
  );
}
