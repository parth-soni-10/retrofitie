import { describe, expect, it } from "vitest";
import { answers } from "../engine/__fixtures";
import { completeDraftAnswers, draftAnswersSchema } from "./schema";

describe("welfare payment draft migration", () => {
  it("does not treat an old generic yes as a qualifying payment", () => {
    expect(
      draftAnswersSchema.parse({ welfarePayment: "yes" }).welfarePayment,
    ).toBe("not_sure");
  });

  it("maps an old no to none", () => {
    expect(
      draftAnswersSchema.parse({ welfarePayment: "no" }).welfarePayment,
    ).toBe("none");
  });

});

describe("completing a saved draft", () => {
  it("fills a question that was added after the draft was saved", () => {
    const old = answers();
    delete old.fabricRating;

    expect(completeDraftAnswers(old)).toMatchObject({
      fabricRating: "not_sure",
    });
  });

  it("applies the older draft migrations as well", () => {
    const old = {
      ...answers(),
      heatingFuel: "electric",
      welfarePayment: "yes",
    };
    delete old.fabricRating;

    expect(completeDraftAnswers(old)).toMatchObject({
      heatingFuel: "not_sure",
      welfarePayment: "not_sure",
      fabricRating: "not_sure",
    });
  });

  it("still rejects a draft with an older answer missing", () => {
    const old = answers();
    delete old.fabricRating;
    delete old.wallType;

    expect(completeDraftAnswers(old)).toBeNull();
  });
});

describe("heating fuel draft migration", () => {
  it("does not treat an old generic electric answer as storage", () => {
    expect(
      draftAnswersSchema.parse({ heatingFuel: "electric" }).heatingFuel,
    ).toBe("not_sure");
  });

  it("keeps precise electric answers unchanged", () => {
    expect(
      draftAnswersSchema.parse({ heatingFuel: "electric_storage" }).heatingFuel,
    ).toBe("electric_storage");
    expect(
      draftAnswersSchema.parse({ heatingFuel: "electric_panel" }).heatingFuel,
    ).toBe("electric_panel");
  });
});
