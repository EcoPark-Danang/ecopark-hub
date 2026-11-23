BEGIN;

-- Step 1 "Vật liệu chính" is the full text the user typed, for example
-- "Thép cán nóng (350 tấn/tháng)" (contract open decision 11.1).
ALTER TABLE "production_info"
  DROP CONSTRAINT "production_info_non_negative_check";

ALTER TABLE "production_info"
  RENAME COLUMN "total_materials_per_month" TO "materials_description";

-- Keep legacy values: join the number and its unit into one text value.
ALTER TABLE "production_info"
  ALTER COLUMN "materials_description" TYPE VARCHAR(255)
  USING NULLIF(
    BTRIM(CONCAT_WS(' ', trim_scale("materials_description")::TEXT, "materials_unit")),
    ''
  );

ALTER TABLE "production_info" DROP COLUMN "materials_unit";

ALTER TABLE "production_info"
  ADD CONSTRAINT "production_info_non_negative_check" CHECK (
    "total_employees" >= 0
    AND "full_time_workers" >= 0
    AND "seasonal_workers" >= 0
    AND "other_workers" >= 0
    AND "plant_capacity" >= 0
  );

COMMIT;
