import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const DRAFT_KEY = "retrofitie.questionnaire.v1";

const ANSWERS = {
  homeType: "semi_detached",
  buildYear: "1940_1970",
  wallType: "cavity",
  atticInsulation: "none",
  windowType: "single",
  heatingFuel: "oil",
  berRating: "d",
  hasSolarPv: "no",
  intendedWorks: ["attic", "heat_pump"],
  previousGrants: "none",
  propertyUse: "owner_occupier",
  welfarePayment: "no",
};

async function choose(page: Page, name: string) {
  // The native input is visually hidden; a person clicks the label.
  await page.getByText(name, { exact: true }).click();
}

async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/check");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
});

test("the wizard finishes on the result page", async ({ page }) => {
  await choose(page, "Detached");
  await choose(page, "1940 to 1970");
  await page.getByRole("button", { name: "Continue" }).click();

  await choose(page, "Cavity, hollow block");
  await choose(page, "None that I know of");
  await choose(page, "Single glazed");
  await page.getByRole("button", { name: "Continue" }).click();

  await choose(page, "Oil");
  await choose(page, "D");
  await choose(page, "No");
  await page.getByRole("button", { name: "Continue" }).click();

  await choose(page, "Attic insulation");
  await choose(page, "A heat pump");
  await choose(page, "No, none");
  await page.getByRole("button", { name: "Continue" }).click();

  await choose(page, "I own it and live there");
  await choose(page, "No");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(
    page.getByRole("heading", { name: /Twelve answers/ }),
  ).toBeVisible();
  // The button animates and the page navigates on submit; force avoids
  // Playwright retrying a button that has already done its job.
  await page.getByRole("button", { name: "Finish" }).click({ force: true });

  await expect(page).toHaveURL(/\/check\/result$/);
  await expect(
    page.getByRole("heading", { name: "The bottom line" }),
  ).toBeVisible();
});

test("a seeded draft finishes on the result page", async ({ page }) => {
  await page.evaluate(
    ({ key, answers }) => {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          answers,
          step: 5,
          savedAt: new Date().toISOString(),
        }),
      );
    },
    { key: DRAFT_KEY, answers: ANSWERS },
  );
  await page.reload();

  await expect(
    page.getByRole("heading", { name: /Twelve answers/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Finish" }).click({ force: true });

  await expect(page).toHaveURL(/\/check\/result$/);
  await expect(
    page.getByRole("heading", { name: "The bottom line" }),
  ).toBeVisible();
});

test("the result page works from a shared link", async ({ page }) => {
  const encoded = Buffer.from(JSON.stringify(ANSWERS), "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await page.goto(`/check/result#plan=v1.${encoded}`);
  await expect(
    page.getByRole("heading", { name: "The bottom line" }),
  ).toBeVisible();
});

test.describe("accessibility", () => {
  test("the landing page has no serious violations", async ({ page }) => {
    await page.goto("/");
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("the questionnaire has no serious violations", async ({ page }) => {
    await page.goto("/check");
    expect(await seriousViolations(page)).toEqual([]);
  });

  test("the result page has no serious violations", async ({ page }) => {
    await page.goto("/check/result");
    await page.evaluate(
      ({ key, answers }) => {
        window.localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            answers,
            step: 5,
            savedAt: new Date().toISOString(),
          }),
        );
      },
      { key: DRAFT_KEY, answers: ANSWERS },
    );
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "The bottom line" }),
    ).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});
