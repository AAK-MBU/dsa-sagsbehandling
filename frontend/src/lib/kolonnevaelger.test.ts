import { describe, expect, it } from "vitest";

import { flytkolonne, kanflytte, ordnet, skiftkolonne } from "./kolonnevaelger";

const alle = ["navn", "status", "dato", "resultat", "skole"];

describe("ordnet", () => {
  it("puts a list in the page's order and drops unknown keys", () => {
    expect(ordnet(["skole", "navn", "gammel", "status"], alle)).toEqual(["navn", "status", "skole"]);
  });
});

describe("skiftkolonne", () => {
  it("hides a shown column", () => {
    expect(skiftkolonne(["navn", "status", "skole"], "status", alle)).toEqual(["navn", "skole"]);
  });

  it("shows a column where the page defines it", () => {
    expect(skiftkolonne(["navn", "status", "skole"], "dato", alle)).toEqual(["navn", "status", "dato", "skole"]);
  });

  it("shows a column after the others when none comes after it", () => {
    expect(skiftkolonne(["navn", "status"], "skole", alle)).toEqual(["navn", "status", "skole"]);
  });

  it("keeps a reordered list's order and goes before the first column defined after it", () => {
    expect(skiftkolonne(["navn", "skole", "status"], "resultat", alle)).toEqual(["navn", "resultat", "skole", "status"]);
    expect(skiftkolonne(["skole", "navn", "status"], "resultat", alle)).toEqual(["resultat", "skole", "navn", "status"]);
  });
});

describe("flytkolonne", () => {
  const valgte = ["navn", "status", "dato", "skole"];

  it("moves a column one step either way", () => {
    expect(flytkolonne(valgte, "dato", -1)).toEqual(["navn", "dato", "status", "skole"]);
    expect(flytkolonne(valgte, "dato", 1)).toEqual(["navn", "status", "skole", "dato"]);
  });

  it("does not change the list it is given", () => {
    flytkolonne(valgte, "dato", -1);
    expect(valgte).toEqual(["navn", "status", "dato", "skole"]);
  });

  it("changes nothing off either end or for a hidden column", () => {
    expect(flytkolonne(valgte, "skole", 1)).toBe(valgte);
    expect(flytkolonne(valgte, "navn", -1)).toBe(valgte);
    expect(flytkolonne(valgte, "resultat", 1)).toBe(valgte);
  });

  it("neither moves a fixed column nor lets another past it", () => {
    expect(flytkolonne(valgte, "navn", 1, ["navn"])).toBe(valgte);
    expect(flytkolonne(valgte, "status", -1, ["navn"])).toBe(valgte);
    expect(kanflytte(valgte, "status", -1, ["navn"])).toBe(false);
    expect(kanflytte(valgte, "status", 1, ["navn"])).toBe(true);
  });
});
