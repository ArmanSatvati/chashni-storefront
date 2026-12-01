import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { BadgeCheck, CircleX, Clock3, PackageCheck } from "lucide-react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { CompleteCart } from "@/components/checkout/complete-cart";
import { CopyOrderCode } from "@/components/checkout/copy-order-code";
import { getCommerce } from "@/lib/commerce";
import { formatPrice } from "@/lib/format-price";
import { statusLabels } from "@/lib/order-rules";
import type { OrderStatus } from "@/lib/order-rules";
import { validOrderCode } from "@/lib/zarinpal";
import { demoPayment, recheckPayment, startOnlinePayment } from "../actions";

export const metadata: Metadata = { title: "پیگیری سفارش", referrer: "no-referrer", robots: { index: false, follow: false } };
const timeline: OrderStatus[] = ["placed", "packing", "shipped", "delivered"];
const moment = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" });

const paymentNotices: Record<string, string> = {
  pending: "پرداخت هنوز از درگاه تأیید نشده است. اگر مبلغ کسر شده، دوباره وضعیت را بررسی کن.",
  interrupted: "پرداخت در بازگشت از درگاه تکمیل نشد. اگر مبلغ کسر شده، ابتدا وضعیت تراکنش را بررسی کن.",
  unavailable: "درگاه در حال حاضر در دسترس نیست. سفارش را می‌توانی از همین صفحه دوباره بررسی کنی.",
};

export default async function OrderPage({ params, searchParams }: {
  params: Promise<{ code: string }>; searchParams: Promise<{ payment?: string }>;
}) {
  const { code } = await params;
  if (!validOrderCode(code)) notFound();
  const store = getCommerce();
  const order = store.getOrder(code);
  if (!order) notFound();
  const owner = (await cookies()).get("chashni_checkout")?.value === order.checkout_key;
  const pending = order.status === "awaiting_payment";
  const cancelled = order.status === "cancelled";
  const online = order.payment_mode === "zarinpal" ? store.paymentInfo(code) : undefined;
  const query = await searchParams;
  const notice = pending && typeof query.payment === "string" && Object.hasOwn(paymentNotices, query.payment)
    ? paymentNotices[query.payment] : undefined;
  const position = timeline.indexOf(order.status);
  const recorded = new Map(order.events.map(({status, recorded_at}) => [status, recorded_at]));
  const Icon = cancelled ? CircleX : pending ? Clock3 : BadgeCheck;

  return (
    <main id="main-content" className="container content-page">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "پیگیری سفارش", href: "/order" }, { label: "وضعیت سفارش" }]} />
      {owner && !pending && !cancelled && <CompleteCart checkoutKey={order.checkout_key} lines={order.lines.map(({ slug, quantity }) => ({ slug, quantity }))} />}
      <section className="order-heading commerce-panel">
        <Icon size={34} aria-hidden="true" />
        <div><h1>{pending ? "در انتظار پرداخت" : cancelled ? "سفارش لغو شد" : "سفارش ثبت شد"}</h1>
          <p>{pending ? "کد سفارش را برای پیگیری نگه دار." : cancelled ? "می‌توانی از سبد خرید دوباره سفارش بدهی." : "آخرین وضعیت سفارش در همین صفحه در دسترس است."}</p></div>
        <CopyOrderCode code={code} />
      </section>

      <div className="commerce-grid receipt-grid">
        <section className="commerce-panel" aria-labelledby="status-heading">
          <h2 id="status-heading">وضعیت و ارسال</h2>
          {order.payment_mode === "demo" && <p className="commerce-hint">سفارش آزمایشی</p>}
          {notice && <p className="commerce-error" role="status">{notice}</p>}
          {pending && owner && order.payment_mode === "demo" && (
            <form action={demoPayment} className="receipt-actions">
              <input type="hidden" name="code" value={code} />
              <button type="submit" name="decision" value="approve" className="button button--primary">تأیید پرداخت آزمایشی</button>
              <button type="submit" name="decision" value="decline" className="button button--outline">شبیه‌سازی پرداخت ناموفق</button>
            </form>
          )}
          {pending && owner && order.payment_mode === "zarinpal" && (
            <div className="receipt-actions">
              <form action={startOnlinePayment}><input type="hidden" name="code" value={code} /><button type="submit" className="button button--primary">{online?.authority ? "بازگشت به درگاه" : "رفتن به درگاه پرداخت"}</button></form>
              {online?.authority && <form action={recheckPayment}><input type="hidden" name="code" value={code} /><button type="submit" className="button button--outline">بررسی وضعیت پرداخت</button></form>}
            </div>
          )}
          {pending && !owner && <p>برای ادامهٔ پرداخت، صفحه را در همان مرورگری باز کن که سفارش را ثبت کردی.</p>}
          {cancelled && <Link className="button button--outline" href="/cart">بازگشت به سبد خرید</Link>}
          {position >= 0 && (
            <ol className="order-timeline" aria-label="پیشرفت سفارش">
              {timeline.map((step, index) => <li key={step} data-complete={index <= position} aria-current={index === position ? "step" : undefined}>
                <span aria-hidden="true" /><strong>{statusLabels[step]}</strong>{recorded.has(step) && <small>{moment.format(recorded.get(step)!)}</small>}
              </li>)}
            </ol>
          )}
          {order.shipment_code && <div className="shipment-tracking"><PackageCheck size={19} aria-hidden="true" /><span>کد رهگیری ارسال</span><bdi>{order.shipment_code}</bdi></div>}
          {owner && !cancelled && <details className="product-details"><summary>نشانی و اطلاعات گیرنده</summary><p>{order.customer_name} · {order.city}، {order.address}</p><p><bdi>{order.phone}</bdi> · <bdi>{order.postal_code}</bdi></p>{order.deliveryNote && <p className="preserve-lines"><strong>یادداشت تحویل</strong> {order.deliveryNote}</p>}</details>}
          <Link className="text-link" href="/help#support">راهنمای خرید و پشتیبانی</Link>
        </section>

        <section className="commerce-panel" aria-labelledby="receipt-heading">
          <h2 id="receipt-heading">خلاصهٔ سفارش</h2>
          <ul className="receipt-lines">
            {order.lines.map((line) => <li key={line.slug}><span>{line.title} × {formatPrice(line.quantity)}</span><strong>{formatPrice(line.price * line.quantity)} تومان</strong></li>)}
          </ul>
          <dl className="receipt-totals">
            <div><dt>{order.shipping_label}</dt><dd>{formatPrice(order.shipping_cost)} تومان</dd></div>
            <div className="checkout-total"><dt>مبلغ نهایی</dt><dd>{formatPrice(order.total)} تومان</dd></div>
            {owner && online?.reference && <div><dt>مرجع پرداخت</dt><dd><bdi>{online.reference}</bdi></dd></div>}
          </dl>
          {!pending && !cancelled && order.payment_mode === "cash-on-delivery" && <p className="commerce-hint">پرداخت هنگام تحویل</p>}
          <Link className="text-link" href="/products">ادامهٔ مرور فروشگاه</Link>
        </section>
      </div>
    </main>
  );
}
