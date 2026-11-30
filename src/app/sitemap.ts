import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { grantPath } from "@/lib/grants";
import { absoluteUrl } from "@/lib/site";

function isoDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const metaDate = isoDate(config.meta.lastVerified);

  return [
    {
      url: absoluteUrl("/"),
      lastModified: metaDate,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: absoluteUrl("/check"),
      lastModified: metaDate,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/grants"),
      lastModified: metaDate,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...config.grants.map((entry) => ({
      url: absoluteUrl(grantPath(entry.id)),
      lastModified: isoDate(entry.lastVerified),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: absoluteUrl("/privacy"),
      lastModified: metaDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified: metaDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/disclaimer"),
      lastModified: metaDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
