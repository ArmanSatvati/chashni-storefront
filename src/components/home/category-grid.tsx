import Image from "next/image";
import Link from "next/link";
import { categories, products } from "@/data/mock-catalog";
import { categoryPhotos } from "@/data/storefront";

export function CategoryGrid() {
  return (
    <section className="container section category-section" aria-labelledby="category-title">
      <div className="section-heading">
        <div><h2 id="category-title">چیزی که هوسش کردی</h2></div>
        <Link className="text-link" href="/products">همهٔ دسته‌ها</Link>
      </div>
      <div className="category-grid">
        {categories.filter((category) => category.id !== "imported").map((category) => {
          const photo = products.find((product) => product.slug === categoryPhotos[category.id])?.image;
          return (
            <Link href={"/products?category=" + category.id} className="category-card" key={category.id}>
              <span className="category-card__image" style={{ backgroundColor: category.tone }}>
                {photo && <Image src={photo} alt="" fill sizes="(max-width: 570px) 33vw, 170px" />}
              </span>
              <strong>{category.title}</strong>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
