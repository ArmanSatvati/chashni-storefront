import { getCommerce } from "@/lib/commerce";

export const dynamic = "force-dynamic";
export function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    getCommerce().settings();
    return Response.json({ status: "ok" }, { headers });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  }
}
