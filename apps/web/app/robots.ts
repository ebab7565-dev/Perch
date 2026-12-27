import type { MetadataRoute } from "next";

/**
 * Crawlers are blocked everywhere except explicit production mode.
 * Staging previews (PERCH_STAGING=1) and local/dev runs are never
 * indexable; the X-Robots-Tag header in next.config.mjs says the same.
 */
export default function robots(): MetadataRoute.Robots {
  if (process.env.PERCH_PRODUCTION_MODE === "1" && process.env.PERCH_STAGING !== "1")
    return { rules: { userAgent: "*", allow: "/" } };
  return { rules: { userAgent: "*", disallow: "/" } };
}
