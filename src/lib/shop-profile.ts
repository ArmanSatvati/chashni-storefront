export type ShopProfile = {
  seller: string;
  phone: string;
  email: string;
  address: string;
  returns: string;
  terms: string;
  privacy: string;
  tehranRate: string;
  postRate: string;
  courierDays: string;
  postDays: string;
  minimumOrder: string;
};

const envKeys: Record<keyof ShopProfile, string> = {
  seller: "CHASHNI_SELLER_NAME", phone: "CHASHNI_SUPPORT_PHONE", email: "CHASHNI_SUPPORT_EMAIL",
  address: "CHASHNI_SUPPORT_ADDRESS", returns: "CHASHNI_RETURNS_POLICY",
  terms: "CHASHNI_TERMS", privacy: "CHASHNI_PRIVACY_POLICY",
  tehranRate: "CHASHNI_TEHRAN_SHIPPING_TOMAN", postRate: "CHASHNI_POST_SHIPPING_TOMAN",
  courierDays: "CHASHNI_TEHRAN_DELIVERY_DAYS", postDays: "CHASHNI_POST_DELIVERY_DAYS",
  minimumOrder: "CHASHNI_MINIMUM_ORDER_TOMAN",
};

export function profileFrom(source: string | undefined, env: NodeJS.ProcessEnv = process.env): ShopProfile {
  let saved: Record<string, unknown> = {};
  try {
    const data: unknown = source ? JSON.parse(source) : {};
    if (data && typeof data === "object" && !Array.isArray(data)) saved = data as Record<string, unknown>;
  } catch { /* Environment defaults are still valid. */ }

  return Object.fromEntries(Object.entries(envKeys).map(([field, envKey]) => [
    field, typeof saved[field] === "string" ? saved[field] : env[envKey]?.trim() ?? "",
  ])) as ShopProfile;
}

export const validSupportEmail = (value: string) => /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(value);
export const validSupportPhone = (value: string) => /^\+?\d{6,15}$/.test(value);

export function daysRange(value: string) {
  if (!/^\d{1,2}(?:-\d{1,2})?$/.test(value)) return undefined;
  const [min, max = min] = value.split("-").map(Number);
  return min >= 1 && max >= min && max <= 30 ? value : undefined;
}

export function feeInTomans(value: string) {
  return /^\d{1,8}$/.test(value) ? Number(value) : null;
}

export function minimumOrderToman(profile: ShopProfile) {
  return feeInTomans(profile.minimumOrder) ?? 0;
}

export function validateProfile(profile: ShopProfile) {
  if (profile.email && !validSupportEmail(profile.email)) return "ایمیل پشتیبانی معتبر نیست.";
  if (profile.phone && !validSupportPhone(profile.phone)) return "شماره تلفن پشتیبانی معتبر نیست.";
  if ([profile.seller, profile.phone, profile.email].some((value) => value.length > 120) || profile.address.length > 400) {
    return "مشخصات فروشگاه بیش از حد طولانی است.";
  }
  if ([profile.returns, profile.terms, profile.privacy].some((value) => value.length > 5000)) return "متن هر سیاست می‌تواند تا ۵۰۰۰ نویسه باشد.";
  if ([profile.tehranRate, profile.postRate].some((value) => value && feeInTomans(value) === null)) return "هزینهٔ ارسال را به تومان و بدون اعشار وارد کن.";
  if (profile.minimumOrder && feeInTomans(profile.minimumOrder) === null) return "حداقل مبلغ خرید را به تومان و بدون اعشار وارد کن.";
  if ([profile.courierDays, profile.postDays].some((value) => value && !daysRange(value))) return "زمان تحویل را به شکل عدد یا بازه‌ای مانند ۲-۵ روز وارد کن.";
  return undefined;
}
