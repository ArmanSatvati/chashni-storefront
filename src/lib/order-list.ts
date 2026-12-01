import { latinDigits, statusLabels } from "./order-rules.ts";
import type { OrderStatus, PaymentMode } from "./order-rules.ts";

type Search = { status?: string; code?: string };
export type OrderListFilters = { status?: OrderStatus; code?: string };

export function orderListFilters({ status, code }: Search) {
  const search = latinDigits((code ?? "").trim()).toUpperCase().slice(0, 40);
  return {
    status: status && Object.hasOwn(statusLabels, status) ? status as OrderStatus : undefined,
    code: search || undefined,
  };
}

export function orderListUrl(path: string, filters: OrderListFilters, page = 1) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.code) params.set("code", filters.code);
  if (page > 1) params.set("page", String(page));
  return params.size ? path + "?" + params : path;
}

const payments: Record<PaymentMode, string> = {
  demo: "آزمایشی", "cash-on-delivery": "هنگام تحویل", zarinpal: "زرین‌پال",
};

type Summary = {
  code: string; created_at: number; status: OrderStatus;
  payment_mode: PaymentMode; total: number; shipping_cost: number;
};

export const orderExportLimit = 5_000;

export function orderSummaryCsv(orders: readonly Summary[]) {
  const header = "کد سفارش,زمان ثبت (UTC),وضعیت,پرداخت,مبلغ کل (تومان),هزینهٔ ارسال (تومان)";
  const rows = orders.map((order) => [
    order.code,
    new Date(order.created_at).toISOString(),
    statusLabels[order.status],
    payments[order.payment_mode],
    order.total,
    order.shipping_cost,
  ].join(","));
  return "\ufeff" + [header, ...rows].join("\r\n") + "\r\n";
}
