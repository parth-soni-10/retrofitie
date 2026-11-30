import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { questions, steps } from "../src/lib/questionnaire/questions";

const DRAFT_KEY = "retrofitie.questionnaire.v1";
const REVIEW_STEP = steps.length;

const ANSWERS = {
  homeType: "semi_detached",
  buildYear: "1940_1970",
  wallType: "cavity",
  atticInsulation: "none",
  wallInsulation: "none",
  fabricRating: "both_good",
  windowType: "single",
  heatingFuel: "oil",
  heatLossIndicator: "not_assessed",
  berRating: "d",
  berImprovement: "not_assessed",
  intendedWorks: ["attic", "heat_pump"],
  previousGrants: ["none"],
  propertyUse: "owner_occupier",
  welfarePayment: "none",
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

async function seedDraft(page: Page, answers: unknown, step: number) {
  await page.evaluate(
    ({ key, answers, step }) => {
      window.localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          answers,
          step,
          savedAt: new Date().toISOString(),
        }),
      );
    },
    { key: DRAFT_KEY, answers, step },
  );
  await page.reload();
}

/** A complete draft on the review screen, then a reload to load it. */
async function seedReviewDraft(page: Page) {
  await seedDraft(page, ANSWERS, REVIEW_STEP);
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
  await choose(page, "No wall insulation");
  await choose(page, "Both are Good or Very Good");
  await choose(page, "Single glazed");
  await page.getByRole("button", { name: "Continue" }).click();

  await choose(page, "Oil");
  await choose(page, "No assessment yet");
  await choose(page, "D");
  await choose(page, "Not assessed yet");
  await page.getByRole("button", { name: "Continue" }).click();

  await choose(page, "Attic insulation");
  await choose(page, "A heat pump");
  await choose(page, "No, none");
  await page.getByRole("button", { name: "Continue" }).click();

  await choose(page, "I own it and live there");
  await choose(page, "No, none of these apply");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(
    page.getByRole("heading", {
      name: new RegExp(`${questions.length} answers`),
    }),
  ).toBeVisible();
  // The client-side navigation detaches the submit button before Playwright
  // can finish its post-click checks. The URL and heading below still verify
  // that the navigation completed.
  await page.getByRole("button", { name: "Finish" }).click({ force: true });

  await expect(page).toHaveURL(/\/check\/result$/);
  await expect(
    page.getByRole("heading", { name: "The bottom line" }),
  ).toBeVisible();
  await expect(page.getByText(/SEAI median €/).first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Request quotes" }),
  ).toHaveCount(0);
});

test("a seeded draft finishes on the result page", async ({ page }) => {
  await seedReviewDraft(page);

  await expect(
    page.getByRole("heading", {
      name: new RegExp(`${questions.length} answers`),
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Finish" }).click();

  await expect(page).toHaveURL(/\/check\/result$/);
  await expect(
    page.getByRole("heading", { name: "The bottom line" }),
  ).toBeVisible();
});

test("an old draft resumes at the fabric rating question", async ({ page }) => {
  const oldAnswers: Record<string, unknown> = { ...ANSWERS };
  delete oldAnswers.fabricRating;

  await seedDraft(page, oldAnswers, REVIEW_STEP);

  await expect(
    page.getByText(/What does your BER Advisory Report say/),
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
    await seedReviewDraft(page);
    await expect(
      page.getByRole("heading", { name: "The bottom line" }),
    ).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});
