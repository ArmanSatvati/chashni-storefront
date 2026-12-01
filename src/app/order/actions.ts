"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCommerce } from "@/lib/commerce";
import { checkOnlinePayment } from "@/lib/order-payment";
import { checkoutUrl, gatewayKey, gatewaySettings, requestPayment, validOrderCode } from "@/lib/zarinpal";

const checkoutCookie = async () => (await cookies()).get("chashni_checkout")?.value;

export async function demoPayment(data: FormData) {
  const code = data.get("code");
  const decision = data.get("decision");
  if (typeof code !== "string" || !validOrderCode(code) ||
      (decision !== "approve" && decision !== "decline")) redirect("/order");
  const key = await checkoutCookie();
  if (key) getCommerce().finishDemo(code, decision === "approve", key);
  redirect("/order/" + code);
}

export async function startOnlinePayment(data: FormData) {
  const code = data.get("code");
  if (typeof code !== "string" || !validOrderCode(code)) redirect("/order");
  const key = await checkoutCookie();
  const config = gatewaySettings();
  const path = "/order/" + code;
  if (!key || !config) redirect(path + "?payment=unavailable");
  const store = getCommerce();
  const attempt = store.claimOnlinePayment(code, key, gatewayKey(config));
  if (!attempt) redirect(path + "?payment=unavailable");
  if (attempt.authority) redirect(checkoutUrl(config, attempt.authority));
  if (!attempt.lease) redirect(path + "?payment=unavailable");
  let authority: string | null = null;
  try {
    const issued = await requestPayment(config, code, attempt.amount);
    if (issued && store.storeOnlineAuthority(attempt.orderId, attempt.lease, issued)) authority = issued;
  } catch { /* An unknown issuance was never sent to the buyer. */ }
  if (authority) redirect(checkoutUrl(config, authority));
  store.abandonOnlineLease(attempt.orderId, attempt.lease);
  redirect(path + "?payment=unavailable");
}

export async function recheckPayment(data: FormData) {
  const code = data.get("code");
  if (typeof code !== "string" || !validOrderCode(code)) redirect("/order");
  const order = getCommerce().getOrder(code);
  const owner = order?.checkout_key === await checkoutCookie();
  const paid = owner && await checkOnlinePayment(code);
  redirect("/order/" + code + (paid ? "" : "?payment=pending"));
}

export async function trackOrder(data: FormData) {
  const value = data.get("code");
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  redirect(validOrderCode(code) ? "/order/" + code : "/order?invalid=1");
}
