import {
  Decimal,
  feeRule,
  type MidRateObservation,
  Money,
  type ProviderOffer,
  Rate,
} from "@freu-transfer/core";
import request from "supertest";
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { type AppDeps, createApp } from "./app.ts";
import { type ComparisonDto, PROBLEM_TYPES } from "./contract.ts";
import { comparisonSchema, healthSchema, historySchema, problemSchema } from "./schemas.ts";

const now = new Date("2026-11-05T18:00:00Z");
const mid: MidRateObservation = {
  rate: Rate.of("CHF", "EUR", "1.0893"),
  source: "ecb",
  asOf: "2026-11-05",
  fetchedAt: now,
};

const yuh: ProviderOffer = {
  providerId: "yuh",
  providerName: "Yuh",
  providerKind: "fintech",
  sourceKind: "rule_based",
  sourceCurrency: "CHF",
  targetCurrency: "EUR",
  fees: { kind: "deducted", rule: feeRule("CHF", {}) },
  pricing: { kind: "markup", markup: new Decimal("0.0095") },
  sourceUrl: "https://www.yuh.com/en/pricing/",
  checkedAt: now,
};

/** In-memory fakes for the core ports: the API is tested without a database. */
const deps = (overrides: Partial<AppDeps> = {}): AppDeps => ({
  offers: { latestOffers: async (s, t) => (s === "CHF" && t === "EUR" ? [yuh] : []) },
  midRates: { latest: async (b, q) => (b === "CHF" && q === "EUR" ? mid : null) },
  history: { between: async () => [] },
  now: () => now,
  ...overrides,
});

describe("GET /health", () => {
  it("returns ok", async () => {
    const res = await request(createApp(deps())).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("does not advertise the framework", async () => {
    const res = await request(createApp(deps())).get("/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});

describe("GET /v1/compare", () => {
  it("gives ranked rows their difference from the cheapest, as strings; stale rows none", async () => {
    // mid 1.0893, 1,000 CHF. yuh 0.95%: 1000 × 1.0893 × 0.9905 = 1078.95165 → 1078.95 EUR,
    //   worth 1078.95 / 1.0893 = 990.5 − 0.00165 / 1.0893 = 990.498485… → cost 9.501515… → 9.50 CHF
    // free (no fee, no markup): 1089.30 EUR, cost 0.00 CHF
    // yuh vs free: 9.50 CHF more, 1089.30 − 1078.95 = 10.35 EUR less, 9.50 × 12 = 114.00 CHF a year
    const free: ProviderOffer = {
      ...yuh,
      providerId: "free",
      pricing: { kind: "markup", markup: new Decimal("0") },
    };
    const stale: ProviderOffer = {
      ...yuh,
      providerId: "old",
      checkedAt: new Date("2026-09-01T00:00:00Z"),
    };
    const app = createApp(deps({ offers: { latestOffers: async () => [yuh, free, stale] } }));
    const res = await request(app).get("/v1/compare?from=CHF&to=EUR&amount=1000");
    expect(
      res.body.results.map((r: { providerId: string; vsCheapest: unknown }) => [
        r.providerId,
        r.vsCheapest,
      ]),
    ).toEqual([
      [
        "free",
        {
          extraCost: { amount: "0.00", currency: "CHF" },
          lessReceived: { amount: "0.00", currency: "EUR" },
          extraCostPerYear: { amount: "0.00", currency: "CHF" },
        },
      ],
      [
        "yuh",
        {
          extraCost: { amount: "9.50", currency: "CHF" },
          lessReceived: { amount: "10.35", currency: "EUR" },
          extraCostPerYear: { amount: "114.00", currency: "CHF" },
        },
      ],
    ]);
    expect(res.body.stale[0].vsCheapest).toBeNull();
  });

  it("sends caveats as codes with their values as strings, never sentences", async () => {
    // Revolut-style allowance (0% up to CHF 1'250 a month) and a Western Union-style limit.
    const revolut: ProviderOffer = {
      ...yuh,
      providerId: "revolut",
      providerName: "Revolut",
      pricing: {
        kind: "markup",
        markup: new Decimal("0"),
        tier: { upTo: Money.of("1250", "CHF"), markupAbove: new Decimal("0.01") },
        weekendMarkup: new Decimal("0.01"),
      },
    };
    const limited: ProviderOffer = {
      ...yuh,
      providerId: "wu",
      providerName: "WU",
      fees: { kind: "deducted", rule: feeRule("CHF", {}), maxAmount: Money.of("4700", "CHF") },
    };
    const app = createApp(deps({ offers: { latestOffers: async () => [yuh, revolut, limited] } }));
    const res = await request(app).get("/v1/compare?from=CHF&to=EUR&amount=1000");
    const caveats = Object.fromEntries(
      res.body.results.map((r: { providerId: string; caveats: unknown }) => [
        r.providerId,
        r.caveats,
      ]),
    );
    expect(caveats).toEqual({
      yuh: [],
      revolut: [
        { code: "monthly_allowance", allowance: { amount: "1250.00", currency: "CHF" } },
        { code: "weekend_markup", percent: "1.00" }, // 0.01 × 100
      ],
      wu: [{ code: "amount_limit", max: { amount: "4700.00", currency: "CHF" } }],
    });
  });

  it("says whether the reference rate is too old, with the limit, and still compares", async () => {
    // The rate is from 2026-11-05 (Thursday). Wednesday 11 Nov 12:00 Zurich (11:00 UTC):
    // 11 − 5 = 6 days > 5 → too old. Tuesday 10 Nov: 10 − 5 = 5 days → not too old.
    const at = (iso: string) => createApp(deps({ now: () => new Date(iso) }));
    const old = await request(at("2026-11-11T11:00:00Z")).get(
      "/v1/compare?from=CHF&to=EUR&amount=1000",
    );
    expect(old.body).toMatchObject({ midRateTooOld: true, midRateMaxAgeDays: 5 });
    expect(old.body.results).toHaveLength(1);

    const fine = await request(at("2026-11-10T11:00:00Z")).get(
      "/v1/compare?from=CHF&to=EUR&amount=1000",
    );
    expect(fine.body).toMatchObject({ midRateTooOld: false, midRateMaxAgeDays: 5 });
  });

  it("returns ranked results with money as strings", async () => {
    const res = await request(createApp(deps())).get("/v1/compare?from=chf&to=EUR&amount=1000");
    expect(res.status).toBe(200);
    expect(res.body.midRate).toEqual({ rate: "1.0893", source: "ecb", asOf: "2026-11-05" });
    expect(res.body.results).toHaveLength(1);
    const [row] = res.body.results;
    // 1000 × 1.0893 × (1 − 0.0095) = 1078.95165 → 1078.95 EUR
    expect(row).toMatchObject({
      rank: 1,
      providerId: "yuh",
      received: { amount: "1078.95", currency: "EUR" },
      visibleFee: { amount: "0.00", currency: "CHF" },
      totalCost: { amount: "9.50", currency: "CHF" },
      fxMarkup: { amount: "9.50", currency: "CHF" },
      // 1078.95 EUR is worth 990.4985 CHF at mid: cost 9.5015 CHF (the payout rounding costs a little)
      totalCostPercent: "0.95",
      approximate: false,
      sourceUrl: "https://www.yuh.com/en/pricing/",
    });
    expect(typeof row.received.amount).toBe("string");
  });

  it("gives every row today's reference rate, and a manual rate its capture time and its own day's rate", async () => {
    // A manual rate read on 4 Nov is compared with the 4 Nov reference rate, not the newest (5 Nov).
    const nov4: MidRateObservation = {
      ...mid,
      rate: Rate.of("CHF", "EUR", "1.0712"),
      asOf: "2026-11-04",
    };
    const manual: ProviderOffer = {
      ...yuh,
      providerId: "postfinance",
      providerName: "PostFinance",
      sourceKind: "manual",
      pricing: {
        kind: "rate",
        rate: Rate.of("CHF", "EUR", "1.0512"),
        capturedAt: new Date("2026-11-04T09:30:00Z"),
      },
    };
    const app = createApp(
      deps({
        offers: { latestOffers: async () => [yuh, manual] },
        midRates: { latest: async (_b, _q, day) => (day === "2026-11-04" ? nov4 : mid) },
      }),
    );
    const res = await request(app).get("/v1/compare?from=CHF&to=EUR&amount=1000");
    const byId = Object.fromEntries(
      res.body.results.map((r: { providerId: string }) => [r.providerId, r]),
    );
    expect(byId.yuh.midRate).toEqual({ rate: "1.0893", source: "ecb", asOf: "2026-11-05" });
    expect(byId.yuh.rateCapturedAt).toBeNull();
    expect(byId.yuh.measuredAgainst).toBeNull();
    // Compared with today's rate like every row; measured against its own day's (ADR 0010):
    //   estimate = 1.0512 × 1.0893 / 1.0712 = 1.068962…; 1000 × 1.068962… = 1068.962… → 1068.96 EUR
    expect(byId.postfinance.midRate).toEqual({ rate: "1.0893", source: "ecb", asOf: "2026-11-05" });
    expect(byId.postfinance.measuredAgainst).toEqual({
      rate: "1.0712",
      source: "ecb",
      asOf: "2026-11-04",
    });
    expect(byId.postfinance.received).toEqual({ amount: "1068.96", currency: "EUR" });
    expect(byId.postfinance.rateCapturedAt).toBe("2026-11-04T09:30:00.000Z");
    expect(res.body.recheckDays).toBe(30);
  });

  it("rounds the cost percentage once, from the exact value (no double rounding)", async () => {
    // Manual rate 1.0, mid 1.009642, pay 1,000 CHF, no fee:
    //   received = 1000.00 EUR, worth 1000 / 1.009642 = 990.45008032… CHF at mid
    //   exact cost = 9.54991967… CHF = 0.954991967…% → "0.95"
    // Rounding the fraction to 6 decimals first (0.009550) and then to 2 would give "0.96".
    const manual: ProviderOffer = {
      ...yuh,
      sourceKind: "manual",
      pricing: { kind: "rate", rate: Rate.of("CHF", "EUR", "1"), capturedAt: now },
    };
    const app = createApp(
      deps({
        offers: { latestOffers: async () => [manual] },
        midRates: { latest: async () => ({ ...mid, rate: Rate.of("CHF", "EUR", "1.009642") }) },
      }),
    );
    const res = await request(app).get("/v1/compare?from=CHF&to=EUR&amount=1000");
    expect(res.body.results[0]).toMatchObject({
      received: { amount: "1000.00", currency: "EUR" },
      totalCost: { amount: "9.55", currency: "CHF" },
      totalCostPercent: "0.95",
    });
  });

  it('sends a cost that rounds to zero as "0.00", never "-0.00"', async () => {
    // Found on the real page (2026-11-09): mid 1.0937, no fee, no markup, pay 1,000.50 CHF:
    //   received = 1000.50 × 1.0937 = 1094.24685 → 1094.25 EUR (payout rounding)
    //   worth 1094.25 / 1.0937 = 1000.50288… CHF → exact cost −0.00288… CHF = −0.000288…%
    //   rounded to 2 decimals that is zero, and must not keep the minus sign.
    const zeroMarkup: ProviderOffer = {
      ...yuh,
      pricing: { kind: "markup", markup: new Decimal("0") },
    };
    const app = createApp(
      deps({
        offers: { latestOffers: async () => [zeroMarkup] },
        midRates: { latest: async () => ({ ...mid, rate: Rate.of("CHF", "EUR", "1.0937") }) },
      }),
    );
    const res = await request(app).get("/v1/compare?from=CHF&to=EUR&amount=1000.50");
    expect(res.body.results[0]).toMatchObject({
      received: { amount: "1094.25", currency: "EUR" },
      totalCost: { amount: "0.00", currency: "CHF" },
      totalCostPercent: "0.00",
    });
  });

  it("lists providers that can't serve the amount with a reason code, not English text", async () => {
    const pricey: ProviderOffer = {
      ...yuh,
      providerId: "pricey",
      providerName: "Pricey",
      fees: { kind: "deducted", rule: feeRule("CHF", { fixed: "15" }) },
    };
    const app = createApp(deps({ offers: { latestOffers: async () => [pricey] } }));
    const res = await request(app).get("/v1/compare?from=CHF&to=EUR&amount=10");
    expect(res.body.unavailable).toEqual([
      { providerId: "pricey", providerName: "Pricey", reason: "amount_not_supported" },
    ]);
  });

  it.each([
    ["missing amount", "/v1/compare?from=CHF&to=EUR"],
    ["zero amount", "/v1/compare?from=CHF&to=EUR&amount=0"],
    ["three decimals", "/v1/compare?from=CHF&to=EUR&amount=10.123"],
    ["negative", "/v1/compare?from=CHF&to=EUR&amount=-5"],
    ["unknown currency", "/v1/compare?from=CHF&to=XYZ&amount=100"],
    // A real currency, but not one of ours: it has no cents, so "100.50" would be impossible.
    ["currency outside the v1 corridors", "/v1/compare?from=JPY&to=EUR&amount=100.50"],
    // Supported until ADR 0008 (v1 = CHF⇄EUR only).
    ["a dropped corridor currency", "/v1/compare?from=CHF&to=GBP&amount=100"],
    ["same currency", "/v1/compare?from=CHF&to=CHF&amount=100"],
    ["a repeated parameter", "/v1/compare?from=CHF&to=EUR&amount=100&amount=200"],
    // The page turns "1'000,50" into "1000.50" before calling; the API takes only that form.
    ["an amount as people type it", "/v1/compare?from=CHF&to=EUR&amount=1'000,50"],
  ])("rejects %s with an RFC 9457 problem", async (_name, url) => {
    const res = await request(createApp(deps())).get(url);
    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/application\/problem\+json/);
    expect(res.body.type).toBe(PROBLEM_TYPES.invalidQuery);
    expect(res.body.title).toBe("Invalid query");
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it("returns 404 when the corridor has no reference rate", async () => {
    const res = await request(createApp(deps())).get("/v1/compare?from=EUR&to=CHF&amount=100");
    expect(res.status).toBe(404);
    expect(res.body.type).toBe(PROBLEM_TYPES.corridorNotAvailable);
    expect(res.body.title).toBe("Corridor not available");
  });

  it("hides internal errors behind a generic 500", async () => {
    const broken = deps({
      midRates: {
        latest: async () => {
          throw new Error("database password is wrong");
        },
      },
    });
    const res = await request(createApp(broken)).get("/v1/compare?from=CHF&to=EUR&amount=100");
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain("password");
  });

  it("answers unknown routes with a problem, not HTML", async () => {
    const res = await request(createApp(deps())).get("/nope");
    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/application\/problem\+json/);
    // "about:blank" means "just the HTTP status", so the title is the status phrase (RFC 9457 §4.2.1).
    expect(res.body).toMatchObject({ type: "about:blank", title: "Not Found" });
  });
});

describe("GET /v1/history", () => {
  // now = 2026-11-05T18:00:00Z (19:00 in Zurich): today is 5 Nov.
  const nov4: MidRateObservation = {
    ...mid,
    rate: Rate.of("CHF", "EUR", "1.0712"),
    asOf: "2026-11-04",
  };

  it("returns the last 90 Zurich days by default, rates as exact strings, oldest first", async () => {
    const asked: unknown[] = [];
    const app = createApp(
      deps({
        history: {
          between: async (...args) => {
            asked.push(args);
            return [nov4, mid];
          },
        },
      }),
    );
    const res = await request(app).get("/v1/history?from=chf&to=eur");
    expect(res.status).toBe(200);
    // 90 days, today included: 5 Nov − 89 days = 8 Aug (Nov 5 → Oct 6 is 30, → Sep 6 is 60,
    // → Aug 7 would be 90, so 89 days back is Aug 8).
    expect(asked).toEqual([["CHF", "EUR", "2026-08-08", "2026-11-05"]]);
    expect(res.body).toEqual({
      from: "CHF",
      to: "EUR",
      days: 90,
      fromDay: "2026-08-08",
      toDay: "2026-11-05",
      rates: [
        { rate: "1.0712", source: "ecb", asOf: "2026-11-04" },
        { rate: "1.0893", source: "ecb", asOf: "2026-11-05" },
      ],
    });
  });

  it("takes days from 1 to 366", async () => {
    const app = createApp(deps());
    const one = await request(app).get("/v1/history?from=EUR&to=CHF&days=1");
    expect([one.status, one.body.fromDay, one.body.toDay]).toEqual([
      200,
      "2026-11-05",
      "2026-11-05",
    ]);
    expect((await request(app).get("/v1/history?from=EUR&to=CHF&days=366")).status).toBe(200);
  });

  it.each([
    ["days=0", "below 1"],
    ["days=367", "above a year"],
    ["days=1.5", "not whole"],
    ["days=-3", "negative"],
    ["days=abc", "not a number"],
  ])("refuses %s (%s) as an invalid query", async (days) => {
    const res = await request(createApp(deps())).get(`/v1/history?from=CHF&to=EUR&${days}`);
    expect(res.status).toBe(400);
    expect(res.body.type).toBe(PROBLEM_TYPES.invalidQuery);
    expect(res.body.errors[0].field).toBe("days");
  });

  it("refuses the same currency twice and an unsupported one", async () => {
    const app = createApp(deps());
    expect((await request(app).get("/v1/history?from=CHF&to=CHF")).status).toBe(400);
    expect((await request(app).get("/v1/history?from=CHF&to=USD")).status).toBe(400);
  });

  it("answers an empty list, not an error, when no rate is stored in the range", async () => {
    const res = await request(createApp(deps())).get("/v1/history?from=EUR&to=CHF");
    expect([res.status, res.body.rates]).toEqual([200, []]);
  });
});

// The documented shapes (schemas.ts, which also make /v1/openapi.json) must be exactly what the
// API sends: each kind of answer, with every optional part present at least once, parses without
// error AND without losing a key (parse drops unknown keys, so an undocumented field fails toEqual).
describe("every answer matches its documented schema", () => {
  const exact = (schema: z.ZodType, body: unknown) => expect(schema.parse(body)).toEqual(body);

  it("a comparison with ranked, manual, stale and unavailable rows and every caveat", async () => {
    const manual: ProviderOffer = {
      ...yuh,
      providerId: "bank",
      sourceKind: "manual",
      pricing: { kind: "rate", rate: Rate.of("CHF", "EUR", "1.07"), capturedAt: now },
    };
    const allowance: ProviderOffer = {
      ...yuh,
      providerId: "allowance",
      pricing: {
        kind: "markup",
        markup: new Decimal("0"),
        tier: { upTo: Money.of("1250", "CHF"), markupAbove: new Decimal("0.01") },
        weekendMarkup: new Decimal("0.01"),
      },
    };
    const limited: ProviderOffer = {
      ...yuh,
      providerId: "limited",
      fees: { kind: "deducted", rule: feeRule("CHF", {}), maxAmount: Money.of("4700", "CHF") },
    };
    const stale: ProviderOffer = {
      ...yuh,
      providerId: "old",
      checkedAt: new Date("2026-09-01T00:00:00Z"),
    };
    const pricey: ProviderOffer = {
      ...yuh,
      providerId: "pricey",
      fees: { kind: "deducted", rule: feeRule("CHF", { fixed: "2000" }) },
    };
    const app = createApp(
      deps({
        offers: { latestOffers: async () => [yuh, manual, allowance, limited, stale, pricey] },
      }),
    );
    const res = await request(app).get("/v1/compare?from=CHF&to=EUR&amount=1000");

    expect(res.status).toBe(200);
    const body = res.body as ComparisonDto;
    // The data really reaches every optional part.
    expect(body.results.some((r) => r.measuredAgainst !== null && r.rateCapturedAt !== null)).toBe(
      true,
    );
    expect(new Set(body.results.flatMap((r) => r.caveats.map((c) => c.code)))).toEqual(
      new Set(["monthly_allowance", "weekend_markup", "amount_limit"]),
    );
    expect(body.stale.map((r) => [r.providerId, r.vsCheapest])).toEqual([["old", null]]);
    expect(body.unavailable.map((u) => u.reason)).toEqual(["amount_not_supported"]);
    exact(comparisonSchema, body);
  });

  it("a history", async () => {
    const app = createApp(deps({ history: { between: async () => [mid] } }));
    const res = await request(app).get("/v1/history?from=CHF&to=EUR");
    expect(res.body.rates).toHaveLength(1);
    exact(historySchema, res.body);
  });

  it.each([
    ["/v1/compare?from=CHF&to=CHF&amount=x", 400, "an invalid query"],
    ["/v1/compare?from=EUR&to=CHF&amount=1", 404, "a direction without a reference rate"],
    ["/v1/nothing", 404, "an unknown route"],
  ])("a problem: %s (%i, %s)", async (path, status) => {
    const res = await request(createApp(deps())).get(path);
    expect(res.status).toBe(status);
    expect(res.headers["content-type"]).toMatch(/^application\/problem\+json/);
    exact(problemSchema, res.body);
  });

  it("a 500 problem", async () => {
    const failing = deps({
      offers: {
        latestOffers: async () => {
          throw new Error("database is down");
        },
      },
    });
    const res = await request(createApp(failing)).get("/v1/compare?from=CHF&to=EUR&amount=1");
    expect(res.status).toBe(500);
    exact(problemSchema, res.body);
  });

  it("the health check", async () => {
    exact(healthSchema, (await request(createApp(deps())).get("/health")).body);
  });
});
