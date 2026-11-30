import { describe, expect, it } from "vitest";
import { answers } from "@/lib/engine/__fixtures";
import { answersSchema } from "@/lib/questionnaire/schema";
import { COUNTIES, COUNTY_OPTIONS } from "./counties";
import { leadEmailSubject, leadEmailText } from "./email-text";
import { QUOTE_CONSENT_TEXT, quoteContactSchema } from "./schema";
import { buildLeadSnapshot } from "./snapshot";
import type { LeadInput } from "./types";

const validContact = {
  name: "  Jane Doe  ",
  email: "  JANE@Example.COM ",
  phone: "087 123 4567",
  county: "dublin",
  consent: true,
};

function makeLead(): LeadInput {
  const parsedAnswers = answersSchema.parse(answers());
  const plan = buildLeadSnapshot(parsedAnswers);

  return {
    name: "Jane Doe",
    email: "jane@example.com",
    phone: null,
    county: "dublin",
    answers: parsedAnswers,
    plan,
    configVersion: plan.configVersion,
    consentText: QUOTE_CONSENT_TEXT,
  };
}

describe("quoteContactSchema", () => {
  it("normalizes a valid contact and keeps consent", () => {
    const result = quoteContactSchema.parse(validContact);

    expect(result.name).toBe("Jane Doe");
    expect(result.email).toBe("jane@example.com");
    expect(result.county).toBe("dublin");
    expect(result.consent).toBe(true);
    expect(QUOTE_CONSENT_TEXT).not.toContain("registered");
  });

  it("rejects a missing consent", () => {
    const result = quoteContactSchema.safeParse({
      ...validContact,
      consent: false,
    });

    expect(result.success).toBe(false);
  });

  it("rejects an unknown county and a bad email", () => {
    expect(
      quoteContactSchema.safeParse({ ...validContact, county: "galway-city" })
        .success,
    ).toBe(false);
    expect(
      quoteContactSchema.safeParse({ ...validContact, email: "not-an-email" })
        .success,
    ).toBe(false);
  });

  it("covers the 26 counties once each", () => {
    expect(COUNTIES).toHaveLength(26);
    expect(new Set(COUNTIES).size).toBe(COUNTIES.length);
    expect(COUNTY_OPTIONS.map((option) => option.value)).toEqual([...COUNTIES]);
  });
});

describe("buildLeadSnapshot", () => {
  it("stores the plan the household saw without contact details", () => {
    const lead = makeLead();

    expect(lead.plan.configVersion).toBeTruthy();
    expect(lead.plan.plan.length).toBeGreaterThan(0);
    expect(lead.plan.plan[0]).toHaveProperty("grantId");
    expect(lead.plan.plan[0]).not.toHaveProperty("email");
    expect(lead.plan.summary.amountsConfirmed).toBeGreaterThanOrEqual(0);
  });
});

describe("lead notification text", () => {
  it("names the county, the selected works and the consent", () => {
    const lead = makeLead();
    const subject = leadEmailSubject(lead);
    const body = leadEmailText(lead);

    expect(subject).toBe("New quote request: Dublin");
    expect(body).toContain("jane@example.com");
    expect(body).toContain("Attic insulation");
    expect(body).toContain("A heat pump");
    expect(body).toContain("Dublin");
    expect(body).toContain(QUOTE_CONSENT_TEXT);
  });
});
