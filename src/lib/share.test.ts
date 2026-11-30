import { describe, expect, it } from "vitest";
import { answers } from "./engine/__fixtures";
import { decodeAnswers, encodeAnswers, readShareHash, shareHash } from "./share";

describe("share links", () => {
  it("round trips the answers through the fragment", () => {
    const draft = answers();

    expect(decodeAnswers(encodeAnswers(draft))).toEqual(draft);
    expect(readShareHash(`#${shareHash(draft)}`)).toEqual(draft);
  });

  it("accepts a share link saved before the fabric rating question", () => {
    const old = answers();
    delete old.fabricRating;

    expect(decodeAnswers(encodeAnswers(old))).toEqual(old);
  });

  it("rejects a value that is not a share payload", () => {
    expect(decodeAnswers("not-a-link")).toBeNull();
    expect(decodeAnswers("v1.not-base64!!")).toBeNull();
    expect(readShareHash("#plan=wrong")).toBeNull();
    expect(readShareHash("")).toBeNull();
  });

  it("rejects decoded JSON that does not match the answers schema", () => {
    const forged = `v1.${btoa(JSON.stringify({ homeType: "castle" }))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "")}`;

    expect(decodeAnswers(forged)).toBeNull();
  });
});
