"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCommerce, paymentMode, shippingRates } from "@/lib/commerce";
import { isOrderError } from "@/lib/commerce-db";
import { validateContact, shippingOptions, maxCartLines, maxDeliveryNoteLength, maxQuantity } from "@/lib/order-rules";
import type { CartLine, ContactErrors } from "@/lib/order-rules";

type State = { error?: string; fields?: ContactErrors };

function field(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

type CheckoutLine = CartLine & { expectedPrice: number };

function readLines(raw: string): CheckoutLine[] {
  try {
    if (raw.length > 4000) return [];
    const items: unknown = JSON.parse(raw);
    if (!Array.isArray(items) || items.length > maxCartLines || !items.every(
      (line) => line && typeof line.slug === "string" && /^[a-z0-9-]{1,100}$/.test(line.slug) &&
        Number.isInteger(line.quantity) && line.quantity >= 1 && line.quantity <= maxQuantity &&
        Number.isSafeInteger(line.expectedPrice) && line.expectedPrice > 0,
    )) return [];
    return items;
  } catch {
    return [];
  }
}

export async function beginCheckout(_: State, data: FormData): Promise<State> {
  const mode = paymentMode();
  const rates = shippingRates();
  if (!mode || !rates) return { error: "ثبت سفارش در حال حاضر فعال نیست." };
  const key = field(data, "checkoutKey");
  const expectedTotal = Number(field(data, "total"));
  const lines = readLines(field(data, "lines"));
  const deliveryNote = field(data, "deliveryNote");
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(key) || !lines.length) return { error: "سبد خرید را بازبینی کن." };
  if (deliveryNote.length > maxDeliveryNoteLength) return { error: "یادداشت تحویل بیش از حد طولانی است." };
  const { clean: contact, errors } = validateContact({
    name: field(data, "name"), phone: field(data, "phone"),
    province: field(data, "province"), city: field(data, "city"),
    address: field(data, "address"), postalCode: field(data, "postalCode"),
  });
  if (Object.keys(errors).length) return { error: "اطلاعات تحویل نیاز به اصلاح دارد.", fields: errors };
  const shipping = shippingOptions(contact.province, contact.city, rates).find((option) => option.id === field(data, "shippingMethod"));
  if (!shipping) return { error: "روش ارسال را با توجه به مقصد دوباره انتخاب کن." };
  if (field(data, "shippingQuote") !== JSON.stringify([shipping.cost, shipping.days ?? ""])) {
    return { error: "هزینه یا زمان ارسال تغییر کرده است. دوباره سفارش را بازبینی کن." };
  }

  let code: string;
  try {
    code = getCommerce().placeOrder({
      key, expectedTotal, lines,
      customer: { ...contact, city: contact.province === contact.city ? contact.city : contact.province + "، " + contact.city },
      shippingCost: shipping.cost, shippingLabel: shipping.label + (shipping.days ? " · " + shipping.days + " روز کاری" : ""), paymentMode: mode, deliveryNote,
    });
  } catch (error) {
    if (isOrderError(error)) return { error: error.message };
    console.error("checkout persistence error", error instanceof Error ? error.name : "unknown");
    return { error: "ثبت سفارش موقتاً ممکن نیست. دوباره تلاش کن." };
  }

  (await cookies()).set("chashni_checkout", key, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60, path: "/order/" + code,
  });
  redirect("/order/" + code);
}
