export function siteOrigin() {
  try {
    const url = new URL(process.env.CHASHNI_SITE_URL ?? "");
    if (url.protocol === "https:" && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash) return url.origin;
  } catch { /* Local preview has no canonical domain. */ }
  return undefined;
}

export function indexingEnabled() {
  return process.env.CHASHNI_INDEX_STORE === "1" && Boolean(siteOrigin()) && (process.env.CHASHNI_PAYMENT_MODE ?? "demo") !== "demo" && process.env.CHASHNI_ZARINPAL_SANDBOX !== "1";
}
