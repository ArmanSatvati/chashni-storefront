import type { MetadataRoute } from "next";
import { indexingEnabled, siteOrigin } from "@/lib/store-metadata";

export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  if (!indexingEnabled()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/cart", "/checkout", "/order"] },
    sitemap: siteOrigin() + "/sitemap.xml",
  };
}
