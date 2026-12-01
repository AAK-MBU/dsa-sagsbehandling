// The small display helpers: CPR and date formatting, status badges, HTML
// escaping, comment ownership and the browser tab title.
import { describe, expect, it } from "vitest";

import { esc, escapeHtml } from "./html";
import { erEgenKommentar } from "./kommentarEjer";
import { sidetitel } from "./sidetitel";
import { formatCpr, formatDanishDate, getStatusBadgeClass, statusBadgeClasses } from "./tableColumnConfig";

describe("formatCpr", () => {
  it("puts the dash in a ten-digit CPR number", () => {
    expect(formatCpr("0101181234")).toBe("010118-1234");
    expect(formatCpr("010118-1234")).toBe("010118-1234");
  });

  it("leaves anything else as it is", () => {
    expect(formatCpr("12345")).toBe("12345");
    expect(formatCpr(null)).toBe("—");
  });
});

describe("formatDanishDate", () => {
  it("turns an ISO date around", () => {
    expect(formatDanishDate("2026-10-02")).toBe("02-10-2026");
    expect(formatDanishDate("i går")).toBe("i går");
    expect(formatDanishDate(null)).toBe("—");
  });
});

describe("getStatusBadgeClass", () => {
  it("looks the status up case-insensitively, with a default", () => {
    expect(getStatusBadgeClass("Sendt til PPR")).toBe(statusBadgeClasses["sendt til ppr"]);
    expect(getStatusBadgeClass("ukendt")).toBe(statusBadgeClasses.default);
    expect(getStatusBadgeClass(null)).toBe(statusBadgeClasses.default);
  });
});

describe("HTML escaping", () => {
  it("escapes the characters that could open markup", () => {
    expect(escapeHtml(`<b class="x">Tom & Jerry</b>`)).toBe("&lt;b class=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/b&gt;");
  });

  it("esc takes any value and renders null as nothing", () => {
    expect(esc(null)).toBe("");
    expect(esc(undefined)).toBe("");
    expect(esc(42)).toBe("42");
    expect(esc("<script>")).toBe("&lt;script&gt;");
  });
});

describe("erEgenKommentar", () => {
  it("matches names trimmed and case-folded", () => {
    expect(erEgenKommentar(" Anna Jensen ", "anna jensen")).toBe(true);
    expect(erEgenKommentar("Anna Jensen", "Bo Hansen")).toBe(false);
  });

  it("blank and System are nobody's own", () => {
    expect(erEgenKommentar("", "")).toBe(false);
    expect(erEgenKommentar(null, "Anna")).toBe(false);
    expect(erEgenKommentar("System", "system")).toBe(false);
  });
});

describe("sidetitel", () => {
  it("names fixed pages", () => {
    expect(sidetitel("/skolebegynder")).toBe("Skolebegynderscreeninger – DSA");
  });

  it("names a student page after the child, the tab first", () => {
    expect(sidetitel("/elev/[cpr]", { navn: "Anna Jensen" })).toBe("Anna Jensen – DSA");
    expect(sidetitel("/elev/[cpr]/familie-og-myndighed", { navn: "Anna Jensen" })).toBe(
      "Familie og myndighed – Anna Jensen – DSA"
    );
  });

  it("falls back to the CPR, then to Sag, then to DSA", () => {
    expect(sidetitel("/elev/[cpr]", { navn: " ", cpr: "0101181234" })).toBe("0101181234 – DSA");
    expect(sidetitel("/elev/[cpr]", {})).toBe("Sag – DSA");
    expect(sidetitel("/ukendt")).toBe("DSA");
    expect(sidetitel(null)).toBe("DSA");
  });
});
