import { describe, expect, it } from "vitest";
import { config } from "@/lib/config";
import { grantPath } from "@/lib/grants";
import { absoluteUrl } from "@/lib/site";
import sitemap from "./sitemap";

describe("sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((entry) => entry.url);

  it("lists every public page exactly once", () => {
    const publicPaths = [
      "/",
      "/check",
      "/grants",
      "/privacy",
      "/terms",
      "/disclaimer",
      ...config.grants.map((entry) => grantPath(entry.id)),
    ];

    for (const path of publicPaths) {
      expect(urls.filter((url) => url === absoluteUrl(path))).toHaveLength(1);
    }
    expect(urls).toHaveLength(publicPaths.length);
  });

  it("does not list noindex routes", () => {
    for (const path of ["/admin", "/verify", "/check/result"]) {
      const prefix = `${absoluteUrl(path)}/`;
      expect(
        urls.some((url) => url === absoluteUrl(path) || url.startsWith(prefix)),
      ).toBe(false);
    }
  });

  it("uses each grant's checked date", () => {
    const grant = config.grants.find(
      (entry) => entry.id === "attic_insulation",
    );
    if (!grant) throw new Error("attic_insulation must exist");

    const entry = entries.find(
      (item) => item.url === absoluteUrl(grantPath(grant.id)),
    );
    const lastModified = entry?.lastModified;

    expect(lastModified).toBeInstanceOf(Date);
    if (!(lastModified instanceof Date)) {
      throw new Error("The grant sitemap entry must have a date");
    }
    expect(lastModified.toISOString().slice(0, 10)).toBe(grant.lastVerified);
  });
});
