BEGIN;

-- An enum label rename also updates both status columns in report history.
ALTER TYPE "report_status" RENAME VALUE 'submitted' TO 'under_review';

ALTER TABLE "report_periods"
  ADD COLUMN "submission_deadline" TIMESTAMPTZ(3),
  ADD COLUMN "archived_at" TIMESTAMPTZ(3),
  ADD COLUMN "archived_by_id" INTEGER,
  ADD CONSTRAINT "report_periods_archived_by_id_fkey"
    FOREIGN KEY ("archived_by_id") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "reports" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "report_step_progress"
  DROP CONSTRAINT "report_step_progress_state_chk";

-- Prisma reads JSON null and SQL NULL as JS null. Canonicalize legacy empty drafts.
UPDATE "report_step_progress"
SET "draft_data" = NULL
WHERE "status" = 'draft' AND "draft_data" = 'null'::JSONB;

ALTER TABLE "report_step_progress"
  ADD CONSTRAINT "report_step_progress_state_chk" CHECK (
    ("status" = 'draft' AND "draft_data" IS DISTINCT FROM 'null'::JSONB)
    OR ("status" = 'completed' AND "draft_data" IS NULL AND "completed_at" IS NOT NULL)
  );

-- Keep existing saved drafts and completions. Supply updated_at for raw inserts.
INSERT INTO "report_step_progress" ("report_id", "step_key", "status", "draft_data", "updated_at")
SELECT report."id", step."key", 'draft', NULL, CURRENT_TIMESTAMP
FROM "reports" AS report
CROSS JOIN unnest(enum_range(NULL::"report_step_key")) AS step("key")
ON CONFLICT ("report_id", "step_key") DO NOTHING;

COMMIT;
