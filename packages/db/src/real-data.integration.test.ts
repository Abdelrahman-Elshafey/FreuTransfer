// The real files in data/manual/, seeded into a fresh database the way a deploy does it. The
// loader's checks are looser than the database's (a markup of "1.5" passes the loader; the CHECK
// constraint refuses it), so without this test a bad value would pass CI and stop the seed in
// production, after the migrations have already run.
import { fileURLToPath } from "node:url";
import { type CurrencyCode, compareProviders, Money } from "@freu-transfer/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "./client.ts";
import { type FeeScheduleEntry, loadManualData, type ManualData } from "./manual-data.ts";
import { PrismaMidRateRepository, PrismaOfferRepository } from "./repositories.ts";
import { seedManualData } from "./seed.ts";
import { startTestDatabase } from "./test-database.ts";

const repoDataDir = fileURLToPath(new URL("../../../data/manual/", import.meta.url));

let db: PrismaClient;
let stop: () => Promise<void>;
let data: ManualData;

beforeAll(async () => {
  ({ db, stop } = await startTestDatabase());
  data = await loadManualData(repoDataDir);
  await seedManualData(db, data);
}, 180_000);

afterAll(async () => {
  await stop?.();
});

/** Per provider, its newest verified entry for a corridor: what the site shows (or withdraws). */
function newestVerified(corridorId: string): FeeScheduleEntry[] {
  const newest = new Map<string, FeeScheduleEntry>();
  const entries = data.feeSchedules
    .filter((fs) => fs.corridorId === corridorId && fs.status === "verified")
    .sort((a, b) => Date.parse(a.checkedAt) - Date.parse(b.checkedAt));
  for (const fs of entries) newest.set(fs.providerId, fs); // later entries overwrite earlier ones
  return [...newest.values()];
}

const pair = (corridorId: string) => {
  const corridor = data.corridors.find((c) => c.id === corridorId);
  if (!corridor) throw new Error(`No corridor ${corridorId} in corridors.json`);
  return [
    corridor.sourceCurrency as CurrencyCode,
    corridor.targetCurrency as CurrencyCode,
  ] as const;
};

describe("data/manual on a fresh database", () => {
  it("stored every verified entry; a second run stores nothing", async () => {
    const verified = data.feeSchedules.filter((fs) => fs.status === "verified");
    expect(verified.length).toBeGreaterThan(0);
    expect(await db.feeSchedule.count()).toBe(verified.length);
    expect(await db.midMarketRate.count()).toBe(data.midRates.length);
    const second = await seedManualData(db, data);
    expect(second.feeSchedules + second.midRates + second.corridors + second.providers).toBe(0);
  });

  it("offers, per corridor, exactly the providers whose newest verified entry is a price", async () => {
    for (const corridor of data.corridors) {
      const expected = newestVerified(corridor.id)
        .filter((fs) => fs.withdrawn !== true)
        .map((fs) => fs.providerId)
        .sort();
      const offers = await new PrismaOfferRepository(db).latestOffers(...pair(corridor.id));
      expect(offers.map((o) => o.providerId).sort()).toEqual(expected);
    }
  });

  // Stage 5's "done when": no negative hidden costs. Every real offer, at the sample amounts of
  // Project Plan §4, in both directions, costs between 0% and 10% (the sanity guard's range). No
  // provider on the site has a limit below 5,000, so none is left out.
  it.each(
    ["CHF-EUR", "EUR-CHF"].flatMap((corridor) =>
      ["100", "500", "1000", "2500", "5000"].map((amount) => [corridor, amount] as const),
    ),
  )("%s, %s: every offer is plausible (0% to 10%)", async (corridor, amount) => {
    const [source, target] = pair(corridor);
    const result = await compareProviders(
      { offers: new PrismaOfferRepository(db), midRates: new PrismaMidRateRepository(db) },
      { amount: Money.of(amount, source), target, now: new Date() },
    );
    const rows = [...result.ranked, ...result.stale];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.cost.totalCost.isNegative(), row.offer.providerId).toBe(false);
      expect(row.cost.totalCostPct.lte("0.10"), row.offer.providerId).toBe(true);
    }
    expect(result.unavailable).toEqual([]);
  });

  /** The comparison of one amount, through the real repositories (as the API does it). */
  const compare = (corridor: string, amount: string) => {
    const [source, target] = pair(corridor);
    return compareProviders(
      { offers: new PrismaOfferRepository(db), midRates: new PrismaMidRateRepository(db) },
      { amount: Money.of(amount, source), target, now: new Date() },
    );
  };

  // The values in the files, not only the formulas (the golden tests in core): each reading the
  // owner took from a provider's own calculator comes out to the cent from the stored entry.
  // Amounts received depend on the day's reference rate, so only the fee is compared.
  it.each([
    // Wise calculator, 2026-11-05 21:18 and 2026-11-13 08:56–09:22. 1.21 CHF + 0.23% on top:
    //   converted = (total − 1.21) / 1.0023, fee = total − converted
    //     100: 98.79 / 1.0023 = 98.563304…     → fee 1.436696…  → 1.44
    //   1,000: 998.79 / 1.0023 = 996.498054…   → fee 3.501945…  → 3.50
    //   5,000: 4998.79 / 1.0023 = 4987.319166… → fee 12.680834… → 12.68
    ["wise", "CHF-EUR", "100", "1.44 CHF"],
    ["wise", "CHF-EUR", "1000", "3.50 CHF"],
    ["wise", "CHF-EUR", "5000", "12.68 CHF"],
    // Wise calculator, 2026-11-13 08:44–08:55. 1.69 EUR + 0.4301% on top (derived from these
    // three readings; 0.43% would give 23.09 at 5,000):
    //     100: 98.31 / 1.004301 = 97.888979…     → fee 2.111021…  → 2.11
    //   1,000: 998.31 / 1.004301 = 994.034657…   → fee 5.965343…  → 5.97
    //   5,000: 4998.31 / 1.004301 = 4976.904334… → fee 23.095666… → 23.10
    ["wise", "EUR-CHF", "100", "2.11 EUR"],
    ["wise", "EUR-CHF", "1000", "5.97 EUR"],
    ["wise", "EUR-CHF", "5000", "23.10 EUR"],
  ])(
    "%s %s %s: fee %s, as on the provider's calculator",
    async (id, corridor, amount, expected) => {
      // Ranked or past its re-check date: the fee is the same, and the test must not start
      // failing 30 days after the last check (it ran against the clock).
      const { ranked, stale } = await compare(corridor, amount);
      const row = [...ranked, ...stale].find((r) => r.offer.providerId === id);
      expect(row?.quote.visibleFee.toString()).toBe(expected);
    },
  );

  // Withdrawn by the owner (ADR 0018): its stored price must not come back, not even as "stale".
  it.each(["CHF-EUR", "EUR-CHF"])("%s: Western Union is not offered", async (corridor) => {
    const { ranked, stale, unavailable } = await compare(corridor, "1000");
    const ids = [...ranked, ...stale, ...unavailable].map((r) => r.offer.providerId).sort();
    expect(ids).toEqual(["postfinance", "revolut", "wise", "yuh"]);
  });

  // The owner's question of 2026-12-28: 0.00 is Revolut's weekday price only.
  it.each(["CHF-EUR", "EUR-CHF"])(
    "%s: Revolut's row names its 1%% at weekends",
    async (corridor) => {
      const { ranked, stale } = await compare(corridor, "1000");
      const revolut = [...ranked, ...stale].find((r) => r.offer.providerId === "revolut");
      const weekend = revolut?.caveats.find((c) => c.code === "weekend_markup");
      expect(weekend?.markup.toString()).toBe("0.01");
    },
  );
});
