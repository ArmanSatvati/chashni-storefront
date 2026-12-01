"use server";

import { redirect } from "next/navigation";
import { isAdmin, logInAdmin, logOutAdmin } from "@/lib/admin-auth";
import { getCommerce } from "@/lib/commerce";
import { checkOnlinePayment } from "@/lib/order-payment";
import { validOrderCode } from "@/lib/zarinpal";
import type { OrderStatus } from "@/lib/order-rules";

type FormState = { error?: string };

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const password = data.get("password");
  if (typeof password !== "string" || !(await logInAdmin(password))) return { error: "رمز مدیریت درست نیست." };
  redirect("/admin");
}

export async function logout() {
  await logOutAdmin();
  redirect("/admin");
}

export async function updateInventory(data: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const slug = data.get("slug");
  const price = data.get("price");
  const stock = data.get("stock");
  const previousPrice = data.get("previousPrice");
  const previousStock = data.get("previousStock");
  const valid = typeof previousPrice === "string" && typeof previousStock === "string" &&
    /^\d+$/.test(previousPrice) && /^\d+$/.test(previousStock) && typeof slug === "string" && typeof price === "string" && typeof stock === "string" &&
    /^\d{1,9}$/.test(price) && /^\d{1,7}$/.test(stock);
  const updated = valid && getCommerce().updateInventory(slug, Number(price), Number(stock), Number(previousPrice), Number(previousStock));
  redirect("/admin?inventory=" + (updated ? "saved" : "invalid") + "#inventory");
}

export async function changeOrderStatus(data: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const code = data.get("code");
  const status = data.get("status");
  const tracking = data.get("tracking");
  if (typeof code !== "string" || !/^[0-9A-F]{20}$/.test(code) || typeof status !== "string") redirect("/admin");
  const updated = getCommerce().updateOrder(code, status as OrderStatus, typeof tracking === "string" ? tracking : undefined);
  redirect("/admin/order/" + code + "?status=" + (updated ? "saved" : "invalid"));
}

export async function inspectOrderPayment(data: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const code = data.get("code");
  if (typeof code !== "string" || !validOrderCode(code)) redirect("/admin");
  const paid = await checkOnlinePayment(code);
  redirect("/admin/order/" + code + "?status=" + (paid ? "paid" : "pending"));
}
