import { afterEach, describe, expect, it, vi } from "vitest";

import { erkommentar, filtrersagsforloeb, gemvalg, laesvalg, noegle, tomtekst } from "./sagsforloeb";

const liste = [
  { aktivitet_id: 1, type_kode: "kommentar", aktivitetstype: "Kommentar" },
  { aktivitet_id: 2, type_kode: "sag_afsluttet", aktivitetstype: "Sag afsluttet" },
  { aktivitet_id: 3, type_kode: null, aktivitetstype: "Kommentar" },
  { aktivitet_id: 4, type_kode: "sag_oprettet", aktivitetstype: "Sag oprettet" },
];

const ider = (l: { aktivitet_id: number }[]) => l.map((a) => a.aktivitet_id);

describe("filtrersagsforloeb", () => {
  it("shows everything for alt, in the original order", () => {
    expect(ider(filtrersagsforloeb(liste, "alt"))).toEqual([1, 2, 3, 4]);
  });

  it("leaves out comments for haendelser", () => {
    expect(ider(filtrersagsforloeb(liste, "haendelser"))).toEqual([2, 4]);
  });

  it("keeps only comments for kommentarer, also without type_kode", () => {
    expect(ider(filtrersagsforloeb(liste, "kommentarer"))).toEqual([1, 3]);
  });
});

describe("erkommentar and tomtekst", () => {
  it("treats a row with neither field as an event", () => {
    expect(erkommentar({})).toBe(false);
  });

  it("says comments when only comments are shown", () => {
    expect(tomtekst("kommentarer")).toBe("Ingen kommentarer endnu.");
    expect(tomtekst("haendelser")).toBe("Ingen hændelser endnu.");
  });
});

describe("laesvalg and gemvalg", () => {
  afterEach(() => vi.unstubAllGlobals());

  const lager = () => {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
  };

  it("round-trips a choice and forgets alt, the default", () => {
    const ls = lager();
    vi.stubGlobal("localStorage", ls);
    gemvalg("kommentarer");
    expect(ls.data.get(noegle)).toBe("kommentarer");
    expect(laesvalg()).toBe("kommentarer");
    gemvalg("alt");
    expect(ls.data.size).toBe(0);
    expect(laesvalg()).toBe("alt");
  });

  it("falls back to alt for a stale value or missing storage", () => {
    const ls = lager();
    ls.data.set(noegle, "noget-gammelt");
    vi.stubGlobal("localStorage", ls);
    expect(laesvalg()).toBe("alt");

    vi.stubGlobal("localStorage", undefined);
    expect(laesvalg()).toBe("alt");
    expect(() => gemvalg("haendelser")).not.toThrow();
  });
});
