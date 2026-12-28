# ADR 0018: Western Union is withdrawn

- **Status:** accepted (owner, 2026-12-28)
- **Date:** 2026-12-28
- **Supersedes:** the Western Union part of ADR 0008

## Context
Western Union was offered for CHF→EUR only, from a rate read by hand in its calculator on
2026-11-13 (bank transfer in through WU Pay, bank account out). At the re-check on 2026-12-12 the
calculator offered only card and Google Pay, so that price could not be read again. After 30 days it
left the ranking, and the daily check failed every day because of it.

## Decision
- Western Union is taken off the site with a withdrawal entry (ADR 0009). The providers are **Wise,
  Yuh, Revolut and PostFinance**, all in both directions.
- The texts, README and plan no longer list it as a provider.

## Alternatives considered
- **Keep it, listed as "not re-checked":** shows readers an old price and keeps the daily check red.
- **Price it for card payments:** the site compares bank transfers only (Project Plan §2).

## Consequences
- Its November price, its entry in `providers.json` and its chart colour stay: stored history is
  never deleted, and the seed refuses files that lack it. None of it is shown to readers.
- The maximum amount per transfer (ADR 0015) stays in the fee model, because the stored price uses
  it; no provider shown today has one.
- A newer priced entry would bring it back.
