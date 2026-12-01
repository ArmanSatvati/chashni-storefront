import { NextResponse } from "next/server";
import { checkOnlinePayment } from "@/lib/order-payment";
import { gatewaySettings, validAuthority, validOrderCode } from "@/lib/zarinpal";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!validOrderCode(code)) return new Response("Not found", { status: 404 });
  const config = gatewaySettings();
  if (!config) return new Response("Payment gateway unavailable", { status: 503 });
  const target = new URL("/order/" + code, config.origin);
  const query = new URL(request.url).searchParams;
  const authority = query.get("Authority");
  if (query.get("Status") !== "OK" || !authority || !validAuthority(authority)) target.searchParams.set("payment", "interrupted");
  else if (!(await checkOnlinePayment(code, authority))) target.searchParams.set("payment", "pending");
  return NextResponse.redirect(target, { status: 303, headers: { "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}
