import type { MetadataRoute } from "next";
import { siteUrl } from "./lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/tutorials/", disallow: ["/api/", "/settings", "/bookmarked", "/progress-tracker"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
