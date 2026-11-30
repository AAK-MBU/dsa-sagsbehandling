import { afterEach, describe, expect, it, vi } from "vitest";

import { fromstored, isactive, keyprefix, readfilters, tostored, writefilters, type FilterColumn } from "./tablefilters";

const kolonner: FilterColumn[] = [
  { key: "navn", filterType: "text" },
  { key: "status", filterType: "select" },
  { key: "skole", filterType: "select", multiSelect: true },
  { key: "intern", filterable: false },
];

const muligheder = (c: FilterColumn) =>
  c.key === "status" ? ["Ny", "Afsluttet"] : c.key === "skole" ? ["Hasle Skole", "Højvangskolen"] : [];

describe("isactive", () => {
  it("an empty string or empty list is not a filter", () => {
    expect(isactive("")).toBe(false);
    expect(isactive([])).toBe(false);
    expect(isactive(undefined)).toBe(false);
    expect(isactive("a")).toBe(true);
    expect(isactive(["a"])).toBe(true);
  });
});

describe("tostored", () => {
  it("keeps active filters only", () => {
    expect(tostored({ navn: "anna", status: "", skole: [] })).toEqual({ navn: "anna" });
  });

  it("never stores text that looks like a CPR number", () => {
    expect(tostored({ navn: "010118-1234" })).toEqual({});
    expect(tostored({ navn: "0101181234" })).toEqual({});
  });
});

describe("fromstored", () => {
  it("restores what the table can still offer", () => {
    const stored = { navn: "anna", status: "Ny", skole: ["Hasle Skole", "Lukket Skole"], intern: "x", ukendt: "y" };
    expect(fromstored(stored, kolonner, muligheder)).toEqual({ navn: "anna", status: "Ny", skole: ["Hasle Skole"] });
  });

  it("drops a choice the list no longer offers", () => {
    expect(fromstored({ status: "Slettet status" }, kolonner, muligheder)).toEqual({});
    expect(fromstored({ skole: ["Lukket Skole"] }, kolonner, muligheder)).toEqual({});
  });

  it("drops values of the wrong shape and CPR-like text", () => {
    expect(fromstored({ navn: ["a"], status: ["Ny"], skole: "Hasle Skole" }, kolonner, muligheder)).toEqual({});
    expect(fromstored({ navn: "010118-1234" }, kolonner, muligheder)).toEqual({});
  });

  it("returns nothing for stored junk", () => {
    expect(fromstored(null, kolonner, muligheder)).toEqual({});
    expect(fromstored("tekst", kolonner, muligheder)).toEqual({});
    expect(fromstored(["a"], kolonner, muligheder)).toEqual({});
  });
});

describe("readfilters and writefilters", () => {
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

  it("round-trips filters under the versioned key", () => {
    const ls = lager();
    vi.stubGlobal("localStorage", ls);
    writefilters("skolebegynder.overblik.2027", { navn: "anna", status: "Ny" });
    expect(ls.data.has(`${keyprefix}skolebegynder.overblik.2027`)).toBe(true);
    expect(readfilters("skolebegynder.overblik.2027", kolonner, muligheder)).toEqual({ navn: "anna", status: "Ny" });
  });

  it("removes the entry when no filter is active", () => {
    const ls = lager();
    vi.stubGlobal("localStorage", ls);
    writefilters("t", { navn: "anna" });
    writefilters("t", { navn: "" });
    expect(ls.data.size).toBe(0);
  });

  it("never throws when storage is missing or holds broken JSON", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(readfilters("t", kolonner, muligheder)).toEqual({});
    expect(() => writefilters("t", { navn: "anna" })).not.toThrow();

    const ls = lager();
    ls.data.set(`${keyprefix}t`, "{ikke json");
    vi.stubGlobal("localStorage", ls);
    expect(readfilters("t", kolonner, muligheder)).toEqual({});
  });
});
