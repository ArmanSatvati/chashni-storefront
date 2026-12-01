import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/login-form";
import { adminConfigured, isAdmin } from "@/lib/admin-auth";
import { getCommerce } from "@/lib/commerce";
import { formatPrice } from "@/lib/format-price";
import { statusLabels } from "@/lib/order-rules";
import { orderExportLimit, orderListFilters, orderListUrl } from "@/lib/order-list";
import { logout, updateInventory } from "./actions";

export const metadata: Metadata = { title: "مدیریت فروشگاه", robots: { index: false, follow: false } };
const size = 20;
const formatter = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" });

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ page?: string; inventory?: string; status?: string; code?: string }> }) {
  if (!(await isAdmin())) {
    return (
      <main id="main-content" className="container content-page">
        <section className="commerce-panel commerce-narrow">
          <h1>مدیریت فروشگاه</h1>
          {adminConfigured() ? <LoginForm /> : <p>رمز مدیریت هنوز تنظیم نشده است.</p>}
        </section>
      </main>
    );
  }
  const query = await searchParams;
  const page = Math.max(1, Math.min(1_000_000, Number.parseInt(query.page ?? "1", 10) || 1));
  const store = getCommerce();
  const filters = orderListFilters({
    status: typeof query.status === "string" ? query.status : undefined,
    code: typeof query.code === "string" ? query.code : undefined,
  });
  const orders = store.listOrders(size + 1, (page - 1) * size, filters);
  const inventory = store.inventoryList();
  const lowStock = inventory.filter(({ stock }) => stock > 0 && stock <= 3).length;
  return (
    <main id="main-content" className="container content-page admin-page">
      <div className="receipt-header catalog-heading">
        <h1>مدیریت فروشگاه</h1>
        <div className="receipt-actions"><Link href="/admin/settings" className="button button--outline">تنظیمات فروشگاه</Link><form action={logout}><button type="submit" className="button button--outline">خروج</button></form></div>
      </div>
      <section className="commerce-panel">
        <h2>سفارش‌ها</h2>
        <form className="filters" action="/admin" method="get" aria-label="فیلتر سفارش‌ها">
          <div className="filters__field filters__field--search">
            <label htmlFor="order-code-filter">کد کامل سفارش</label>
            <input id="order-code-filter" name="code" type="search" dir="ltr" maxLength={40} key={filters.code} defaultValue={filters.code} />
          </div>
          <div className="filters__field">
            <label htmlFor="order-status-filter">وضعیت</label>
            <select id="order-status-filter" name="status" key={filters.status} defaultValue={filters.status ?? ""}>
              <option value="">همهٔ وضعیت‌ها</option>
              {Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </div>
          <div className="filters__actions">
            <button type="submit" className="button button--primary">جست‌وجو</button>
            {(filters.status || filters.code) && <Link className="text-link" href="/admin">پاک‌کردن</Link>}
          </div>
        </form>
        {orders.length ? (
          <ul className="admin-orders">
            {orders.slice(0, size).map((order) => (
              <li key={order.code}>
                <Link className="text-link" href={"/admin/order/" + order.code}><bdi>{order.code}</bdi></Link>
                <span>{formatter.format(order.created_at)}</span>
                <span className="stock-pill">{statusLabels[order.status]}</span>
                <span>{formatPrice(order.total)} تومان</span>
                {order.payment_mode === "demo" && <small>آزمایشی</small>}
              </li>
            ))}
          </ul>
        ) : <p>{filters.status || filters.code ? "سفارشی با این فیلترها پیدا نشد." : "سفارشی در این صفحه نیست."}</p>}
        <div className="receipt-actions">
          {page > 1 && <Link className="text-link" href={orderListUrl("/admin", filters, page - 1)}>سفارش‌های جدیدتر</Link>}
          {orders.length > size && <Link className="text-link" href={orderListUrl("/admin", filters, page + 1)}>سفارش‌های قدیمی‌تر</Link>}
          {orders.length > 0 && <a className="text-link" href={orderListUrl("/admin/orders/export", filters)}>خروجی CSV از جدیدترین {formatPrice(orderExportLimit)} سفارش این فیلتر</a>}
        </div>
      </section>
      <section id="inventory" className="commerce-panel">
        <div className="receipt-header"><h2>قیمت و موجودی قابل فروش</h2><Link className="button button--primary" href="/admin/product">افزودن کالا</Link></div>
        {lowStock > 0 && <p className="commerce-hint">{formatPrice(lowStock)} کالا موجودی یک تا سه عدد دارد.</p>}
        {query.inventory === "saved" && <p role="status">تغییر ذخیره شد.</p>}
        {query.inventory === "invalid" && <p className="commerce-error" role="alert">اطلاعات واردشده معتبر نیست یا قیمت و موجودی تغییر کرده‌اند. داده‌ها را دوباره بررسی کن.</p>}
        <div className="inventory-list">
          {inventory.map((item) => (
            <form key={item.slug} className="inventory-row" action={updateInventory}>
              <input type="hidden" name="slug" value={item.slug} />
              <input type="hidden" name="previousPrice" value={item.price} />
              <input type="hidden" name="previousStock" value={item.stock} />
              <div><strong><Link href={"/admin/product?slug=" + item.slug} className="text-link">{item.title}</Link></strong>
                {item.stock <= 3 && <p className="commerce-hint">{item.stock ? "موجودی کم" : "موجودی صفر"}</p>}
              </div>
              <label>قیمت به تومان<input name="price" type="number" dir="ltr" min={1} max={100000000} defaultValue={item.price} required /></label>
              <label>تعداد قابل فروش<input name="stock" type="number" dir="ltr" min={0} max={1000000} defaultValue={item.stock} required /></label>
              <button type="submit" className="button button--outline">ذخیره</button>
            </form>
          ))}
        </div>
      </section>
    </main>
  );
}
