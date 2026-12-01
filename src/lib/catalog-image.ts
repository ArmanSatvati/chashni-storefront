import { createHash } from "node:crypto";
import sharp from "sharp";
import type { CatalogImage } from "./commerce-db.ts";

import { maxProductImageBytes } from "./catalog-limits.ts";
export const mediaPath = /^\/catalog-media\/([a-f0-9]{64})$/;

export async function makeCatalogImage(file: File): Promise<CatalogImage | undefined> {
  if (!file.size || file.size > maxProductImageBytes) return undefined;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const image = sharp(input, { limitInputPixels: 16_777_216, failOn: "error", animated: false });
    const details = await image.metadata();
    if (details.format !== "jpeg" && details.format !== "png" && details.format !== "webp") return undefined;
    if (!details.width || !details.height || (details.pages ?? 1) !== 1) return undefined;
    const bytes = await image.rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 87 }).toBuffer();
    if (!bytes.length || bytes.length > maxProductImageBytes) return undefined;
    return { id: createHash("sha256").update(bytes).digest("hex"), bytes };
  } catch {
    return undefined;
  }
}
