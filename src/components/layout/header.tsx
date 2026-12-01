import Link from "next/link";
import { Search } from "lucide-react";
import { CartLink } from "@/components/cart/cart-link";
import { navItems } from "@/data/mock-catalog";

export function Header() {
  return (
    <header className="site-header">
      <div className="container header-main">
        <Link href="/" className="wordmark" aria-label="چاشنی، صفحهٔ اصلی">
          <span className="wordmark__symbol" aria-hidden="true">چ</span>
          <span className="wordmark__text">
            <strong>چاشنی<span aria-hidden="true">.</span></strong>
            <small lang="en" dir="ltr">CHASHNI</small>
          </span>
        </Link>
        <form className="site-search" action="/products" method="get" role="search">
          <label className="sr-only" htmlFor="site-search">جست‌وجوی محصولات</label>
          <input id="site-search" type="search" name="q" placeholder="شکلات تلخ، قهوه، هدیه…" />
          <button type="submit" aria-label="جست‌وجو"><Search size={20} aria-hidden="true" /></button>
        </form>
        <CartLink />
      </div>
      <nav className="site-nav" aria-label="دسته‌بندی محصولات">
        <div className="container nav-items">
          {navItems.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          <Link href="/saved">ذخیره‌شده‌ها</Link>
          <Link href="/order">پیگیری سفارش</Link>
          <Link href="/help#support">پشتیبانی</Link>
          <Link className="sale-link" href="/products?onSale=1">تخفیف‌ها</Link>
        </div>
      </nav>
    </header>
  );
}
