import { isAdmin } from "@/lib/admin-auth";
import { getCommerce } from "@/lib/commerce";
import { orderExportLimit, orderListFilters, orderSummaryCsv } from "@/lib/order-list";

export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  const search = new URL(request.url).searchParams;
  const filters = orderListFilters({ status: search.get("status") ?? undefined, code: search.get("code") ?? undefined });
  const csv = orderSummaryCsv(getCommerce().listOrders(orderExportLimit, 0, filters));
  return new Response(csv, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="chashni-orders.csv"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
