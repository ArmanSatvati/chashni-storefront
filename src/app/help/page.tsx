import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { paymentMode, shippingRates, storeProfile } from "@/lib/commerce";
import { formatPrice } from "@/lib/format-price";
import { minimumOrderToman, validSupportEmail, validSupportPhone } from "@/lib/shop-profile";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "راهنمای خرید و ارسال" };

export default function HelpPage() {
  const rates = shippingRates();
  const mode = paymentMode();
  const profile = storeProfile();
  const minimum = minimumOrderToman(profile);
  const validEmail = validSupportEmail(profile.email) ? profile.email : undefined;
  const validPhone = validSupportPhone(profile.phone) ? profile.phone : undefined;
  return <main id="main-content" className="container content-page">
    <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "راهنمای خرید" }]} />
    <div className="catalog-heading"><h1>راهنمای خرید و ارسال</h1></div>
    <div className="support-grid">
      <section id="delivery" className="commerce-panel">
        <h2>هزینه و روش ارسال</h2>
        {mode && rates ? <>
          {mode === "demo" && <p className="commerce-hint">تعرفه و زمان در این نسخه آزمایشی‌اند.</p>}
          <dl className="receipt-totals">
            <div><dt>پیک شهر تهران{rates.courierDays ? " · " + rates.courierDays + " روز کاری" : ""}</dt><dd>{formatPrice(rates.tehran)} تومان</dd></div>
            <div><dt>ارسال پستی{rates.postDays ? " · " + rates.postDays + " روز کاری" : ""}</dt><dd>{formatPrice(rates.other)} تومان</dd></div>
          </dl>
        </> : <p>در حال حاضر ثبت سفارش فعال نیست.</p>}
        <p>روش‌های قابل انتخاب و مبلغ نهایی را بعد از وارد کردن مقصد می‌بینی.</p>
      </section>
      <section className="commerce-panel">
        <h2>ثبت و پیگیری سفارش</h2>
        {minimum > 0 && <p>حداقل جمع کالاها پیش از هزینهٔ ارسال {formatPrice(minimum)} تومان است.</p>}
        <p>برای ثبت سفارش، اطلاعات تحویل را وارد و قیمت نهایی را بازبینی کن. بعد از ثبت، کد سفارش در رسید نمایش داده می‌شود.</p>
        <Link className="text-link" href="/order">پیگیری با کد سفارش</Link>
      </section>
      {(profile.returns || profile.terms) && <section className="commerce-panel"><h2>شرایط خرید</h2><Link className="text-link" href="/policies">مشاهدهٔ شرایط خرید و بازگشت کالا</Link></section>}
      <section id="support" className="commerce-panel">
        <h2>پشتیبانی</h2>
        {profile.seller && <p>{profile.seller}</p>}
        {profile.address && <p className="preserve-lines">{profile.address}</p>}
        {validEmail && <p>ایمیل <a className="text-link" href={"mailto:" + validEmail}><bdi>{validEmail}</bdi></a></p>}
        {validPhone && <p>تماس <a className="text-link" href={"tel:" + validPhone}><bdi>{validPhone}</bdi></a></p>}
        {validPhone || validEmail ? <p>برای پیگیری، کد سفارش را آماده داشته باش.</p> : <p>وضعیت سفارش و اطلاعات ارسال در صفحهٔ پیگیری در دسترس است.</p>}
        <Link className="text-link" href="/order">دیدن وضعیت سفارش</Link>
      </section>
    </div>
  </main>;
}
