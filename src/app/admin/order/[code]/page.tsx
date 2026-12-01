import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { changeOrderStatus, inspectOrderPayment } from "@/app/admin/actions";
import { isAdmin } from "@/lib/admin-auth";
import { getCommerce } from "@/lib/commerce";
import { formatPrice } from "@/lib/format-price";
import { availableTransitions, statusLabels } from "@/lib/order-rules";

export const metadata: Metadata = { title: "مدیریت سفارش", referrer: "no-referrer" };

export default async function AdminOrderPage({ params, searchParams }: {
  params: Promise<{ code: string }>; searchParams: Promise<{ status?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin");
  const { code } = await params;
  if (!/^[0-9A-F]{20}$/.test(code)) notFound();
  const order = getCommerce().getOrder(code);
  if (!order) notFound();
  const transitions = availableTransitions(order.status, order.payment_mode);
  const payment = order.payment_mode === "zarinpal" ? getCommerce().paymentInfo(code) : undefined;
  const { status } = await searchParams;
  return (
    <main id="main-content" className="container content-page">
      <div className="section-heading"><h1>مدیریت سفارش</h1><Link className="text-link" href="/admin">همهٔ سفارش‌ها</Link></div>
      <div className="commerce-grid">
        <section className="commerce-panel">
          <div className="receipt-header"><bdi>{order.code}</bdi><span className="stock-pill">{statusLabels[order.status]}</span></div>
          {order.payment_mode === "demo" && <p className="commerce-hint">آزمایشی</p>}
          <h2>اطلاعات تحویل</h2>
          <dl className="receipt-totals">
            <div><dt>گیرنده</dt><dd>{order.customer_name}</dd></div>
            <div><dt>موبایل</dt><dd><bdi>{order.phone}</bdi></dd></div>
            <div><dt>شهر</dt><dd>{order.city}</dd></div>
            <div><dt>نشانی</dt><dd>{order.address}</dd></div>
            <div><dt>کد پستی</dt><dd><bdi>{order.postal_code}</bdi></dd></div>
            {order.deliveryNote && <div><dt>یادداشت تحویل</dt><dd className="preserve-lines">{order.deliveryNote}</dd></div>}
            <div><dt>رهگیری ارسال</dt><dd><bdi>{order.shipment_code ?? "—"}</bdi></dd></div>
          </dl>
          {transitions.length > 0 && (
            <form action={changeOrderStatus} className="commerce-fields">
              <input type="hidden" name="code" value={code} />
              <label>تغییر وضعیت<select name="status" required>{transitions.map((next) => <option key={next} value={next}>{statusLabels[next]}</option>)}</select></label>
              {transitions.includes("shipped") && <label>کد رهگیری برای ارسال<input name="tracking" dir="ltr" maxLength={64} /></label>}
              <button type="submit" className="button button--primary commerce-fields__wide">ذخیرهٔ وضعیت</button>
            </form>
          )}
          {order.status === "awaiting_payment" && payment?.authority && <form action={inspectOrderPayment}><input type="hidden" name="code" value={code} /><button className="button button--outline" type="submit">استعلام از درگاه</button></form>}
          {payment?.reference && <p>مرجع پرداخت <bdi>{payment.reference}</bdi></p>}
          {status === "paid" && <p role="status">پرداخت تأیید شد.</p>}
          {status === "pending" && <p role="status">درگاه هنوز پرداخت را تأیید نکرده است.</p>}
          {status === "saved" && <p role="status">وضعیت ذخیره شد.</p>}
          {status === "invalid" && <p className="commerce-error" role="alert">تغییر وضعیت معتبر نیست. برای ارسال، کد رهگیری وارد کن.</p>}
        </section>
        <section className="commerce-panel">
          <h2>اقلام سفارش</h2>
          <ul className="receipt-lines">
            {order.lines.map((line) => <li key={line.slug}><span>{line.title} × {formatPrice(line.quantity)}</span><strong>{formatPrice(line.quantity * line.price)} تومان</strong></li>)}
          </ul>
          <dl className="receipt-totals">
            <div><dt>{order.shipping_label}</dt><dd>{formatPrice(order.shipping_cost)} تومان</dd></div>
            <div><dt>مبلغ سفارش</dt><dd>{formatPrice(order.total)} تومان</dd></div>
          </dl>
        </section>
      </div>
    </main>
  );
}
