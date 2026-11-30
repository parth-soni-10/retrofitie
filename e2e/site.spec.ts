import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const routes = [
  { path: "/grants", heading: /Every support/ },
  { path: "/grants/attic_insulation", heading: /Attic/ },
  { path: "/privacy", heading: /Privacy notice/ },
  { path: "/terms", heading: /Terms of use/ },
  { path: "/disclaimer", heading: /Disclaimer/ },
] as const;

test.describe("public pages", () => {
  for (const route of routes) {
    test(`${route.path} has no serious accessibility violations`, async ({
      page,
    }) => {
      await page.goto(route.path);

      await expect(
        page.getByRole("heading", { level: 1, name: route.heading }),
      ).toBeVisible();

      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (violation) =>
          violation.impact === "serious" || violation.impact === "critical",
      );

      expect(serious).toEqual([]);
    });
  }

  test("the sitemap and robots file list the public pages", async ({
    request,
  }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBeTruthy();

    const xml = await sitemap.text();
    expect(xml).toContain("/grants");
    expect(xml).toContain("/grants/attic_insulation");
    expect(xml).toContain("/privacy");
    expect(xml).toContain("/terms");
    expect(xml).toContain("/disclaimer");

    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBeTruthy();

    const text = await robots.text();
    expect(text).toContain("Sitemap:");
    expect(text).not.toContain("/admin");
  });

  test("the header shows when SEAI data was last checked", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText(/SEAI data checked/)).toBeVisible();
    await expect(page.locator("header time")).toHaveAttribute(
      "datetime",
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });

  test("a grant page exposes breadcrumb and FAQ structured data", async ({
    page,
  }) => {
    await page.goto("/grants/attic_insulation");

    const scripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();

    const payloads = scripts.map((script) => JSON.parse(script) as unknown);
    const serialised = payloads.map((payload) => JSON.stringify(payload));

    expect(serialised.some((payload) => payload.includes("BreadcrumbList"))).toBe(
      true,
    );
    expect(serialised.some((payload) => payload.includes("FAQPage"))).toBe(true);
  });
});
