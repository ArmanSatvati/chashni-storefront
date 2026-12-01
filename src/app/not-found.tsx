import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" className="container empty-page">
      <p className="eyebrow">۴۰۴</p>
      <h1>این صفحه پیدا نشد.</h1>
      <Link className="button button--primary" href="/products">برگشت به فروشگاه</Link>
    </main>
  );
}
