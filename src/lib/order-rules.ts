export const maxQuantity = 20;
export const maxCartLines = 25;
export const maxDeliveryNoteLength = 400;
export type PaymentMode = "demo" | "cash-on-delivery" | "zarinpal";
export type ShippingRates = { tehran: number; other: number; courierDays?: string; postDays?: string };
export type ShippingMethod = "courier" | "post";
export type CartLine = { slug: string; quantity: number };
export type OrderStatus = "awaiting_payment" | "placed" | "packing" | "shipped" | "delivered" | "cancelled";

export const statusLabels: Record<OrderStatus, string> = {
  awaiting_payment: "در انتظار پرداخت",
  placed: "ثبت‌شده",
  packing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
};

export const provinces = [
  "آذربایجان شرقی", "آذربایجان غربی", "اردبیل", "اصفهان", "البرز", "ایلام", "بوشهر",
  "تهران", "چهارمحال و بختیاری", "خراسان جنوبی", "خراسان رضوی", "خراسان شمالی", "خوزستان",
  "زنجان", "سمنان", "سیستان و بلوچستان", "فارس", "قزوین", "قم", "کردستان", "کرمان",
  "کرمانشاه", "کهگیلویه و بویراحمد", "گلستان", "گیلان", "لرستان", "مازندران", "مرکزی",
  "هرمزگان", "همدان", "یزد",
] as const;

export function latinDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) % 16));
}

export function shippingOptions(province: string, city: string, rates: ShippingRates) {
  if (!provinces.some((value) => value === province) || city.trim().length < 2) return [];
  const normalizedCity = city.normalize("NFKC").replace(/[\u200c\u200f]/g, " ").trim();
  const post = { id: "post" as const, label: "ارسال پستی", cost: rates.other, days: rates.postDays };
  if (province !== "تهران" || !/^(?:(?:شهر\s+)?تهران|tehran|teheran)$/i.test(normalizedCity)) return [post];
  return [{ id: "courier" as const, label: "پیک تهران", cost: rates.tehran, days: rates.courierDays }, post];
}

export type Contact = { name: string; phone: string; province: string; city: string; address: string; postalCode: string };
export type ContactField = keyof Contact;
export type ContactErrors = Partial<Record<ContactField, string>>;

export function validateContact(raw: Contact) {
  const clean: Contact = {
    name: raw.name.trim(), province: raw.province.trim(), city: raw.city.trim(),
    address: raw.address.trim(),
    phone: latinDigits(raw.phone).replace(/[\s()-]/g, "").replace(/^(?:\+98|0098)/, "0"),
    postalCode: latinDigits(raw.postalCode).replace(/[\s-]/g, ""),
  };
  const errors: ContactErrors = {};
  if (clean.name.length < 3 || clean.name.length > 90) errors.name = "نام و نام خانوادگی را کامل وارد کن.";
  if (!/^09\d{9}$/.test(clean.phone)) errors.phone = "موبایل را با ۰۹ و ۱۱ رقم وارد کن.";
  if (!provinces.some((province) => province === clean.province)) errors.province = "استان را انتخاب کن.";
  if (clean.city.length < 2 || clean.city.length > 64 || !/[\p{L}]/u.test(clean.city)) errors.city = "نام شهر را به فارسی یا انگلیسی وارد کن.";
  if (clean.address.length < 10 || clean.address.length > 400) errors.address = "نشانی کامل شامل محله، خیابان و پلاک را وارد کن.";
  if (!/^\d{10}$/.test(clean.postalCode)) errors.postalCode = "کد پستی باید ۱۰ رقم باشد.";
  return { clean, errors };
}

export function availableTransitions(status: OrderStatus, mode?: PaymentMode): OrderStatus[] {
  switch (status) {
    case "placed": return mode === "zarinpal" ? ["packing"] : ["packing", "cancelled"];
    case "packing": return mode === "zarinpal" ? ["shipped"] : ["shipped", "cancelled"];
    case "shipped": return ["delivered"];
    default: return [];
  }
}

const dateFormatter = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tehran", dateStyle: "short" });

export function storeDate(now = Date.now()) {
  return dateFormatter.format(now);
}
