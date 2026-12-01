import Link from "next/link";
import { paymentMode } from "@/lib/commerce";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__main">
        <div>
          <Link href="/" className="wordmark wordmark--footer" aria-label="چاشنی، صفحهٔ اصلی">
            <span className="wordmark__symbol" aria-hidden="true">چ</span>
            <span className="wordmark__text"><strong>چاشنی<span aria-hidden="true">.</span></strong><small lang="en" dir="ltr">CHASHNI</small></span>
          </Link>
          <p>شکلات، قهوه و خوراکی‌های خاص برای هدیه یا یک مکث خوش‌طعم.</p>
        </div>
        <nav className="footer__links" aria-label="پیوندهای پایین صفحه">
          <Link href="/products">همهٔ محصولات</Link>
          <Link href="/products?category=gift">جعبهٔ هدیه</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/order">پیگیری سفارش</Link>
          <Link href="/help">راهنمای خرید و ارسال</Link>
          <Link href="/policies">شرایط خرید و حریم خصوصی</Link>
        </nav>
      </div>
      <div className="container footer__base">© چاشنی {paymentMode() === "demo" && <span>نسخهٔ آزمایشی • تصاویر و قیمت‌های نمونه</span>}</div>
    </footer>
  );
}
