import { describe, expect, it } from "vitest";

import { faneFraQuery, iFane, sagHref, type SkoleskifterRow } from "./skoleskifter";

const row = (over: Partial<SkoleskifterRow>) => ({ status_tekst: "Ny", variant: "Skoleskift internt", ...over }) as SkoleskifterRow;

describe("iFane", () => {
  it("splits open cases by flow: intern, and ekstern with the tilflyttere (Q89)", () => {
    expect(iFane(row({}), "skoleskiftere")).toBe(true);
    expect(iFane(row({ variant: "Skoleskift eksternt" }), "skoleskiftere")).toBe(false);
    expect(iFane(row({ variant: "Skoleskift eksternt" }), "tilflyttere")).toBe(true);
    expect(iFane(row({ variant: "Tilflytter" }), "skoleskiftere")).toBe(false);
    expect(iFane(row({ variant: "Tilflytter" }), "tilflyttere")).toBe(true);
  });

  it("Hos PPR holds open cases sent to PPR", () => {
    expect(iFane(row({ status_tekst: "Sendt til PPR" }), "hos-ppr")).toBe(true);
    expect(iFane(row({}), "hos-ppr")).toBe(false);
  });

  it("a closed case is only under Afsluttede", () => {
    const lukket = row({ status_tekst: "Afsluttet", variant: "Tilflytter" });
    expect(iFane(lukket, "afsluttede")).toBe(true);
    expect(iFane(lukket, "tilflyttere")).toBe(false);
    expect(iFane(lukket, "skoleskiftere")).toBe(false);
  });
});

describe("faneFraQuery", () => {
  it("falls back to Skoleskiftere", () => {
    expect(faneFraQuery("hos-ppr")).toBe("hos-ppr");
    expect(faneFraQuery("x")).toBe("skoleskiftere");
  });
});

describe("sagHref", () => {
  it("opens an open case on Aktiv sag and a closed one on its afgørelse", () => {
    expect(sagHref({ skoleskifter_id: 3, cpr: "0101151234", status_tekst: "Ny" })).toBe("/elev/0101151234");
    expect(sagHref({ skoleskifter_id: 3, cpr: "0101151234", status_tekst: "Afsluttet" })).toBe(
      "/elev/0101151234/afgoerelser/skoleskifter/3"
    );
  });
});
