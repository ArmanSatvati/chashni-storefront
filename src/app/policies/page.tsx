import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { storeProfile } from "@/lib/commerce";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "شرایط خرید و حریم خصوصی" };

export default function PoliciesPage() {
  const profile = storeProfile();
  return <main className="container content-page" id="main-content">
    <Breadcrumbs items={[{label:"خانه",href:"/"},{label:"شرایط خرید و حریم خصوصی"}]} />
    <div className="catalog-heading"><h1>شرایط خرید و حریم خصوصی</h1></div>
    <div className="support-grid">
      {profile.terms && <section id="terms" className="commerce-panel"><h2>شرایط خرید</h2><p className="preserve-lines">{profile.terms}</p></section>}
      {profile.returns && <section id="returns" className="commerce-panel"><h2>شرایط بازگشت کالا</h2><p className="preserve-lines">{profile.returns}</p></section>}
      <section id="privacy" className="commerce-panel">
        <h2>اطلاعات سفارش</h2>
        <p>نام، موبایل و نشانی برای ثبت و تحویل سفارش ذخیره می‌شوند. نشانی و موبایل در صفحهٔ عمومی رهگیری نمایش داده نمی‌شوند.</p>
        <p>سبد خرید در مرورگر نگهداری می‌شود. در پرداخت آنلاین، اطلاعات کارت در صفحهٔ درگاه وارد می‌شوند.</p>
        {profile.privacy && <p className="preserve-lines">{profile.privacy}</p>}
      </section>
      <section className="commerce-panel"><h2>پرسش دربارهٔ سفارش</h2><p>برای مشاهدهٔ وضعیت، از کد روی رسید استفاده کن.</p><Link className="text-link" href="/help#support">راهنما و پشتیبانی</Link></section>
    </div>
  </main>;
}
