import { createHash } from "node:crypto";

type Fetcher = typeof fetch;
export type GatewayConfig = { merchant: string; origin: string; sandbox: boolean };

export function gatewaySettings(env: NodeJS.ProcessEnv = process.env): GatewayConfig | null {
  const merchant = env.CHASHNI_ZARINPAL_MERCHANT_ID ?? "";
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(merchant)) return null;
  try {
    const url = new URL(env.CHASHNI_SITE_URL ?? "");
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return { merchant, origin: url.origin, sandbox: env.CHASHNI_ZARINPAL_SANDBOX === "1" };
  } catch {
    return null;
  }
}

export function gatewayKey(config: GatewayConfig) {
  return createHash("sha256").update([config.sandbox ? "sandbox" : "live", config.merchant].join(":")).digest("hex");
}

export const validAuthority = (value: string) => /^[AS][a-z0-9]{35}$/i.test(value);
export const validOrderCode = (value: string) => /^[0-9A-F]{20}$/.test(value);

function amountInRial(tomans: number) {
  const amount = tomans * 10;
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Invalid payment amount");
  return amount;
}

async function api(config: GatewayConfig, endpoint: "request" | "verify" | "inquiry", data: Record<string, string | number>, fetcher: Fetcher) {
  const host = config.sandbox ? "sandbox.zarinpal.com" : "api.zarinpal.com";
  const result = await fetcher("https://" + host + "/pg/v4/payment/" + endpoint + ".json", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8500),
    body: JSON.stringify({ merchant_id: config.merchant, ...data }),
  });
  const json = await result.json() as { data?: { code?: number; authority?: unknown; ref_id?: unknown; status?: unknown } };
  return result.ok && json?.data ? json.data : {};
}

export async function requestPayment(config: GatewayConfig, code: string, amount: number, fetcher: Fetcher = fetch) {
  if (!validOrderCode(code)) throw new Error("Invalid payment order");
  const data = await api(config, "request", {
    amount: amountInRial(amount), currency: "IRR",
    callback_url: config.origin + "/order/" + code + "/callback",
    description: "Chashni " + code,
  }, fetcher);
  if (data.code !== 100 || typeof data.authority !== "string" || !validAuthority(data.authority)) return null;
  return data.authority;
}

export function checkoutUrl(config: GatewayConfig, authority: string) {
  if (!validAuthority(authority)) throw new Error("Invalid payment authority");
  return (config.sandbox ? "https://sandbox.zarinpal.com" : "https://www.zarinpal.com") + "/pg/StartPay/" + authority;
}

export async function verifyPayment(config: GatewayConfig, authority: string, amount: number, fetcher: Fetcher = fetch) {
  if (!validAuthority(authority)) return null;
  const data = await api(config, "verify", { amount: amountInRial(amount), authority }, fetcher);
  const reference = typeof data.ref_id === "number" && Number.isSafeInteger(data.ref_id) ? String(data.ref_id) : data.ref_id;
  if ((data.code !== 100 && data.code !== 101) || typeof reference !== "string" || !/^[1-9]\d{0,30}$/.test(reference)) return null;
  return reference;
}

export async function paymentDisposition(config: GatewayConfig, authority: string, fetcher: Fetcher = fetch) {
  if (!validAuthority(authority)) return null;
  const data = await api(config, "inquiry", { authority }, fetcher);
  return data.code === 100 && typeof data.status === "string" ? data.status : null;
}
