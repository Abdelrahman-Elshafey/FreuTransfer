-- AlterTable
ALTER TABLE "fee_schedules" ADD COLUMN     "fx_markup_weekend" DECIMAL(20,10);

-- Hand-written: a weekend markup is a real one (more than 0), and only together with fx_markup:
-- so never on a manual or a withdrawn row, which have none (fee_schedules_pricing_check).
ALTER TABLE "fee_schedules" ADD CONSTRAINT "fee_schedules_markup_weekend_check" CHECK (
  "fx_markup_weekend" IS NULL
  OR ("fx_markup" IS NOT NULL AND "fx_markup_weekend" > 0 AND "fx_markup_weekend" < 1)
);
