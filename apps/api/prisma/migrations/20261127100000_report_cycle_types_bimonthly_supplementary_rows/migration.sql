-- Data migration: the cycle rows behind the enum values added in
-- 20261127090000. It is a separate migration because PostgreSQL cannot use a
-- new enum value in the transaction that added it. Idempotent over databases
-- that already received these rows from the seed script.
INSERT INTO "report_cycle_types" ("code", "name", "month_count", "created_at", "updated_at")
VALUES
  ('bimonthly', '2 tháng/lần', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('supplementary', 'Bổ sung', NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
