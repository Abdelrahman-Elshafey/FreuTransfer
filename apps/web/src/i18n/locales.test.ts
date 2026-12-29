import { describe, expect, it } from "vitest";
import type { Messages } from "./en.ts";
import { LOCALE_CODES, localeFromPath, localeInfo, pathIn, pickLocale } from "./locales.ts";

describe("pickLocale", () => {
  it("keeps the reader's earlier choice", () => {
    expect(pickLocale("it", ["de-CH"])).toBe("it");
  });

  it("ignores a saved value that is no longer supported", () => {
    expect(pickLocale("rm", ["fr-CH", "en"])).toBe("fr");
  });

  it("takes the first browser language we have, by its language part", () => {
    expect(pickLocale(null, ["rm-CH", "de-CH", "fr"])).toBe("de");
    expect(pickLocale(null, ["FR-ch"])).toBe("fr");
  });

  it("falls back to English", () => {
    expect(pickLocale(null, ["es-ES"])).toBe("en");
    expect(pickLocale(null, [])).toBe("en");
  });
});

describe("localeFromPath", () => {
  it.each([
    ["/de/", "de"],
    ["/fr/methodology", "fr"],
    ["/it", "it"],
    ["/", null],
    ["", null],
    ["/es/", null], // a language we don't have
    ["/DE/", null], // our addresses are lower case
    ["/dex/", null], // starts with "de", but isn't it
  ])("%j is in %j", (path, locale) => {
    expect(localeFromPath(path)).toBe(locale);
  });
});

describe("pathIn", () => {
  it.each([
    ["fr", "/de/", "/fr/"],
    ["fr", "/de/methodik", "/fr/methodik"],
    ["en", "/it", "/en/"],
    ["de", "/", "/de/"],
    ["de", "", "/de/"],
    ["it", "/es/x", "/it/es/x"], // no language of ours: one is put in front
  ])("%s for %j is %j", (locale, path, expected) => {
    expect(pathIn(locale as "de", path)).toBe(expected);
  });
});

/** Every text in a catalog, with sample values for the functions, keyed by its path. */
function texts(messages: unknown, path = ""): [string, string][] {
  if (typeof messages === "string") return [[path, messages]];
  if (typeof messages === "function") {
    const sample = { from: "CHF", to: "EUR", rate: "1.0893", bank: "ECB", day: "5 Nov 2026" };
    return [[path, String(messages(sample, "x", "y"))]];
  }
  return Object.entries(messages as Record<string, unknown>).flatMap(([key, value]) =>
    texts(value, path ? `${path}.${key}` : key),
  );
}

describe("catalogs", () => {
  // TypeScript already checks that every language has every key; these catch what types can't.
  it.each(LOCALE_CODES)("%s has no empty text", (code) => {
    const empty = texts(localeInfo(code).messages).filter(([, text]) => text.trim() === "");
    expect(empty).toEqual([]);
  });

  it("German uses Swiss spelling (ss, never ß)", () => {
    const withEszett = texts(localeInfo("de").messages as Messages).filter(([, text]) =>
      text.includes("ß"),
    );
    expect(withEszett).toEqual([]);
  });

  it.each(LOCALE_CODES)(
    "%s warns about an old reference rate with its day and the limit",
    (code) => {
      const text = localeInfo(code).messages.results.midRateTooOld({ day: "12.11.2026", days: 5 });
      expect(text).toContain("12.11.2026");
      expect(text).toContain("5");
      expect(text).not.toMatch(/undefined|\[object/);
    },
  );

  it.each(LOCALE_CODES)("%s writes every caveat with its value", (code) => {
    const { caveats } = localeInfo(code).messages;
    for (const [text, value] of [
      [caveats.monthly_allowance("CHF 1'250.00"), "CHF 1'250.00"],
      [caveats.weekend_markup("1.00%"), "1.00%"],
      [caveats.amount_limit("CHF 1'250.00"), "CHF 1'250.00"],
    ] as const) {
      expect(text).toContain(value);
      expect(text).not.toMatch(/undefined|\[object/);
    }
  });

  it("every language formats numbers and dates the Swiss way (ADR 0005)", () => {
    for (const code of LOCALE_CODES) {
      expect(localeInfo(code).format).toBe(`${code}-CH`);
    }
  });
});
