import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { readChangelog } from "./changelog";
import { saveEntry } from "./workbench";

/**
 * Saves are exercised against a copy of the real config in the system temp
 * folder, so the suite can prove the write path without ever editing the
 * repository's own figures.
 */

let dir: string;

beforeEach(async () => {
  dir = path.join(await mkdtemp(path.join(tmpdir(), "retrofitie-")), "config");
  await cp(path.join(process.cwd(), "config"), dir, { recursive: true });
});

afterEach(async () => {
  await rm(path.dirname(dir), { recursive: true, force: true });
});

async function readConfig<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(path.join(dir, file), "utf8")) as T;
}

type Grant = {
  id: string;
  amountEur: number | null;
  amountType: string | null;
  status: string;
  sourceQuote: string | null;
  lastVerified: string;
};

describe("saveEntry", () => {
  it("verifies a grant once its amount is set and keeps the quote", async () => {
    const form = new FormData();
    form.set("amount", "1,700");
    form.set("amountType", "fixed");
    form.set("unit", "per home");

    await saveEntry(
      "grant",
      "attic_insulation",
      form,
      "The attic insulation grant is €1,700.",
      dir,
    );

    const grants = await readConfig<Grant[]>("grants.json");
    const attic = grants.find((entry) => entry.id === "attic_insulation");

    expect(attic?.amountEur).toBe(1700);
    expect(attic?.status).toBe("VERIFIED");
    expect(attic?.sourceQuote).toContain("€1,700");
    expect(attic?.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("appends a changelog line with the diff and the quote", async () => {
    const form = new FormData();
    form.set("amount", "1,700");
    form.set("amountType", "fixed");

    await saveEntry("grant", "attic_insulation", form, "Quoted wording.", dir);

    const [change] = await readChangelog(dir);

    expect(change.entry).toBe("grant:attic_insulation");
    expect(change.status).toBe("VERIFIED");
    expect(change.quote).toBe("Quoted wording.");
    expect(change.changes).toContainEqual({
      field: "amountEur",
      from: "null",
      to: "1700",
    });
  });

  it("saves a quote but stays unverified while the amount is blank", async () => {
    const form = new FormData();
    form.set("amount", "");

    await saveEntry(
      "grant",
      "wall_insulation_internal_external",
      form,
      "Amount not published on this page.",
      dir,
    );

    const grants = await readConfig<Grant[]>("grants.json");
    const wall = grants.find(
      (entry) => entry.id === "wall_insulation_internal_external",
    );

    expect(wall?.amountEur).toBeNull();
    expect(wall?.status).toBe("NEEDS_VERIFICATION");
  });

  it("coerces rule values by type and verifies a complete rule set", async () => {
    const form = new FormData();
    form.set("rule:built_before", "1950");
    form.set("rule:property_use", "owner_occupier, landlord");
    form.set("rule:no_previous_attic_grant", "attic");

    await saveEntry(
      "eligibility",
      "attic_insulation",
      form,
      "Homes built before 1950, owner occupied or let.",
      dir,
    );

    const sets = await readConfig<
      { ruleSetId: string; status: string; rules: { id: string; value: unknown }[] }[]
    >("eligibility.json");
    const attic = sets.find((entry) => entry.ruleSetId === "attic_insulation");
    const values = new Map(attic?.rules.map((rule) => [rule.id, rule.value]));

    expect(values.get("built_before")).toBe(1950);
    expect(values.get("property_use")).toEqual(["owner_occupier", "landlord"]);
    expect(values.get("no_previous_attic_grant")).toEqual(["attic"]);
    expect(attic?.status).toBe("VERIFIED");
  });

  it("refuses a verified amount with no amount type", async () => {
    const form = new FormData();
    form.set("amount", "1700");
    form.set("amountType", "");

    await expect(
      saveEntry("grant", "attic_insulation", form, "Quoted wording.", dir),
    ).rejects.toThrow("Choose what the amount is");
  });

  it("prices one house type without claiming the entry is verified", async () => {
    const form = new FormData();
    form.set("cost:semi_detached:low", "1200");
    form.set("cost:semi_detached:high", "2400");

    await saveEntry("cost", "attic_insulation", form, "Typical range.", dir);

    const costs = await readConfig<
      {
        id: string;
        status: string;
        costRangeEur: Record<string, [number | null, number | null]>;
      }[]
    >("costs.json");
    const attic = costs.find((entry) => entry.id === "attic_insulation");

    expect(attic?.costRangeEur.semi_detached).toEqual([1200, 2400]);
    expect(attic?.status).toBe("NEEDS_VERIFICATION");

    // The writer keeps pairs on one line, as the hand-written files do.
    const raw = await readFile(path.join(dir, "costs.json"), "utf8");
    expect(raw).toContain('"semi_detached": [1200, 2400]');
  });

  it("refuses a range whose low end is above its high end", async () => {
    const form = new FormData();
    form.set("cost:semi_detached:low", "2400");
    form.set("cost:semi_detached:high", "1200");

    await expect(
      saveEntry("cost", "attic_insulation", form, "Typical range.", dir),
    ).rejects.toThrow("The low end is above the high end");

    const costs = await readConfig<
      { costRangeEur: Record<string, [number | null, number | null]> }[]
    >("costs.json");

    expect(costs[0].costRangeEur.semi_detached).toEqual([null, null]);
  });
});
