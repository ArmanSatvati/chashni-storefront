"use server";

import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getCommerce, storeProfile } from "@/lib/commerce";
import { latinDigits } from "@/lib/order-rules";
import { validateProfile } from "@/lib/shop-profile";
import type { ShopProfile } from "@/lib/shop-profile";

export async function saveShopProfile(_: {error?: string}, data: FormData): Promise<{error?: string}> {
  if (!(await isAdmin())) redirect("/admin");
  const values = Object.fromEntries(Object.keys(storeProfile()).map((key) => {
    const value = data.get(key);
    return [key, typeof value === "string" ? value.trim() : ""];
  })) as ShopProfile;
  for (const key of ["tehranRate","postRate","courierDays","postDays","phone","minimumOrder"] as const) {
    values[key] = latinDigits(values[key]).replace(/[٬,]/g, "").replace(/[–−]/g, "-");
  }
  const error = validateProfile(values);
  if (error) return { error };
  getCommerce().saveSettings(JSON.stringify(values));
  redirect("/admin/settings?saved=1");
}
