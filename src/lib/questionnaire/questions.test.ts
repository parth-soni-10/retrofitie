import { describe, expect, it } from "vitest";
import { questions } from "./questions";

const welfare = questions.find((question) => question.id === "welfarePayment");
const fabric = questions.find((question) => question.id === "fabricRating");
const heating = questions.find((question) => question.id === "heatingFuel");

describe("Warmer Homes payment question", () => {
  it("names the duration and child conditions in the answer itself", () => {
    const labels = welfare?.options.map((option) => option.label).join(" ");

    expect(labels).toContain(
      "Jobseeker's Allowance for over 6 months, with a child under 7",
    );
    expect(labels).toContain(
      "Disability Allowance for over 6 months, with a child under 7",
    );
    expect(labels).toContain(
      "Carer's Allowance while living with the person I care for",
    );
  });

  it("does not offer a bare yes or no that could hide a missing condition", () => {
    const values = welfare?.options.map((option) => option.value);

    expect(values).not.toContain("yes");
    expect(values).not.toContain("no");
    expect(values).toContain("none");
  });
});

describe("windows fabric question", () => {
  it("asks for the advisory rating of both the attic and the walls", () => {
    const labels = fabric?.options.map((option) => option.label).join(" ");

    expect(fabric?.prompt).toContain("BER Advisory Report");
    expect(labels).toContain("Both are Good or Very Good");
    expect(labels).toContain("One or both need improvement");
  });
});

describe("Boiler scrappage heating question", () => {
  it("does not let a generic electric answer hide the storage condition", () => {
    const values = heating?.options.map((option) => option.value);
    const labels = heating?.options.map((option) => option.label).join(" ");

    expect(values).toContain("electric_storage");
    expect(values).toContain("electric_panel");
    expect(values).not.toContain("electric");
    expect(labels).toContain("Electric storage heating");
    expect(labels).toContain("Electric panel or other electric heating");
  });
});
