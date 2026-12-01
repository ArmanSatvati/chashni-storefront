import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { CatalogForm } from "@/components/admin/catalog-form";
import { isAdmin } from "@/lib/admin-auth";
import { getAdminProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "ویرایش کاتالوگ" };

export default async function CatalogEditor({ searchParams }: { searchParams: Promise<{ slug?: string }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const query = await searchParams;
  const product = query.slug ? getAdminProducts().find((item) => item.slug === query.slug) : undefined;
  if (query.slug && !product) notFound();
  return (
    <main id="main-content" className="container content-page">
      <section className="commerce-panel commerce-narrow">
        <div className="receipt-header"><h1>{product ? "ویرایش کالا" : "افزودن کالا"}</h1><Link className="text-link" href="/admin#inventory">بازگشت به مدیریت</Link></div>
        <CatalogForm product={product} />
      </section>
    </main>
  );
}
