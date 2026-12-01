import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShopProfileForm } from "@/components/admin/shop-profile-form";
import { isAdmin } from "@/lib/admin-auth";
import { paymentMode, shippingRates, storeProfile } from "@/lib/commerce";

export const metadata: Metadata = { title: "تنظیمات فروشگاه", robots: { index: false, follow: false } };

export default async function ShopSettingsPage({ searchParams }: {searchParams: Promise<{saved?: string}>}) {
  if (!(await isAdmin())) redirect("/admin");
  const { saved } = await searchParams;
  const profile = storeProfile();
  const mode = paymentMode();
  const rates = shippingRates();
  return <main id="main-content" className="container content-page">
    <section className="commerce-panel commerce-narrow">
      <div className="receipt-header"><h1>تنظیمات فروشگاه</h1><Link className="text-link" href="/admin">پنل مدیریت</Link></div>
      {paymentMode() === "demo" && <p className="commerce-hint">تنظیمات این صفحه مربوط به دیتابیس نسخهٔ آزمایشی‌اند.</p>}
      {saved === "1" && <p role="status">تنظیمات ذخیره شد.</p>}
      <dl className="receipt-totals">
        <div><dt>حالت فروش</dt><dd>{mode === "demo" ? "آزمایشی" : mode === "cash-on-delivery" ? "پرداخت هنگام تحویل" : mode === "zarinpal" ? "زرین‌پال" : "غیرفعال"}</dd></div>
        <div><dt>تعرفهٔ ارسال</dt><dd>{rates ? "قابل محاسبه" : "در انتظار تنظیم"}</dd></div>
        <div><dt>راه ارتباطی</dt><dd>{profile.email || profile.phone ? "ثبت‌شده" : "در انتظار اطلاعات فروشنده"}</dd></div>
        <div><dt>شرایط خرید و بازگشت</dt><dd>{profile.terms && profile.returns ? "منتشر شده" : "در انتظار متن فروشگاه"}</dd></div>
      </dl>
      <ShopProfileForm key={JSON.stringify(profile)} profile={profile} />
    </section>
  </main>;
}
