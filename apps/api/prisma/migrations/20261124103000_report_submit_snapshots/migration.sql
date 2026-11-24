BEGIN;

ALTER TABLE "reports"
  ADD COLUMN "business_snapshot" JSONB,
  ADD COLUMN "period_snapshot" JSONB;

COMMIT;
