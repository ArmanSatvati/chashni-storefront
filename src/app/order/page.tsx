import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { trackOrder } from "./actions";

export const metadata: Metadata = { title: "پیگیری سفارش", robots: { index: false, follow: false } };
export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const { invalid } = await searchParams;
  return (
    <main id="main-content" className="container content-page">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "پیگیری سفارش" }]} />
      <section className="commerce-panel commerce-narrow">
        <h1>پیگیری سفارش</h1>
        <p>کدی را وارد کن که بعد از ثبت سفارش دریافت کردی.</p>
        <form className="commerce-fields" action={trackOrder}>
          <label className="commerce-fields__wide">کد سفارش<input name="code" dir="ltr" required minLength={20} maxLength={20} spellCheck={false} autoCapitalize="characters" /></label>
          {invalid && <p className="commerce-error commerce-fields__wide" role="alert">کد سفارش باید ۲۰ رقم یا حرف انگلیسی داشته باشد.</p>}
          <button type="submit" className="button button--primary commerce-fields__wide">دیدن وضعیت سفارش</button>
        </form>
      </section>
    </main>
  );
}
