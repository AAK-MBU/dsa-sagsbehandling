import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fragemt, gemplads, laesplads, markergendan, noegle, tagplads, tilbagelink, type Plads } from "./tilbage";

const plads: Plads = {
  cpr: "0101201234",
  href: "/skolebegynder?fane=henviste&aar=2027",
  tabel: "skolebegynder.henviste.2027",
  side: 2,
  sidestoerrelse: 100,
  vinduey: 640,
  boksy: 1200,
  boksx: 0,
};

const lager = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};

describe("tilbagelink", () => {
  it("goes back to the overview the child was opened from", () => {
    expect(tilbagelink(plads, plads.cpr, "skoleskifter")).toEqual({ href: plads.href, fraoversigt: true });
  });

  it("falls back to the area's overview for another child (Q91)", () => {
    expect(tilbagelink(plads, "0202201234", "skoleskifter")).toEqual({ href: "/skoleskiftere", fraoversigt: false });
    expect(tilbagelink(null, plads.cpr, "skolebegynder")).toEqual({ href: "/skolebegynder", fraoversigt: false });
  });

  it("has no link for a child without cases", () => {
    expect(tilbagelink(null, plads.cpr, null)).toBeNull();
  });
});

describe("fragemt", () => {
  it("accepts what gemplads writes", () => {
    expect(fragemt(JSON.parse(JSON.stringify(plads)))).toEqual({ ...plads, gendan: false });
  });

  it("refuses an address that is not an overview", () => {
    expect(fragemt({ ...plads, href: "https://example.com/skolebegynder" })).toBeNull();
    expect(fragemt({ ...plads, href: "/elev/0101201234" })).toBeNull();
  });

  it("refuses missing or broken numbers", () => {
    expect(fragemt({ ...plads, vinduey: "640" })).toBeNull();
    expect(fragemt({ ...plads, side: -1 })).toBeNull();
    expect(fragemt(null)).toBeNull();
  });
});

describe("markergendan and tagplads", () => {
  let ls: ReturnType<typeof lager>;
  beforeEach(() => {
    ls = lager();
    vi.stubGlobal("sessionStorage", ls);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("restores nothing until the link is clicked", () => {
    gemplads(plads);
    expect(tagplads(plads.tabel, plads.href)).toBeNull();
  });

  it("restores once, for the same table and address", () => {
    gemplads(plads);
    markergendan();
    expect(tagplads("skolebegynder.overblik.2027", plads.href)).toBeNull();
    expect(tagplads(plads.tabel, "/skolebegynder?fane=overblik&aar=2027")).toBeNull();
    expect(tagplads(plads.tabel, plads.href)?.vinduey).toBe(640);
    expect(tagplads(plads.tabel, plads.href)).toBeNull();
    // The note stays, so the link still knows where the child came from.
    expect(laesplads()?.cpr).toBe(plads.cpr);
  });

  it("never throws without storage or with broken JSON", () => {
    ls.data.set(noegle, "{ikke json");
    expect(laesplads()).toBeNull();
    vi.stubGlobal("sessionStorage", undefined);
    expect(laesplads()).toBeNull();
    expect(() => gemplads(plads)).not.toThrow();
    expect(() => markergendan()).not.toThrow();
  });
});
