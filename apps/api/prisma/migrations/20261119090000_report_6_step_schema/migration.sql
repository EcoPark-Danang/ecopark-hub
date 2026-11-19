-- Báo cáo 6 bước: tiến trình từng bước (lưu nháp), gộp các bảng lựa chọn nhiều
-- thành cột TEXT[] (mã; ô "Khác" lưu dạng 'other:<nội dung>'), bổ sung cột theo UI.
--
-- Phần do Prisma sinh ra đã được sửa tay để không mất dữ liệu:
--   * RENAME COLUMN thay cho DROP + ADD (monitoring_interval_months, fuel_name).
--   * reuse_purpose TEXT -> TEXT[] bằng USING thay cho DROP + ADD.
--   * Dữ liệu của 5 bảng bị xoá được gom vào cột mảng trước khi DROP TABLE.
-- CHECK constraint của report_step_progress không do Prisma quản lý.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

CREATE TYPE "report_step_key" AS ENUM ('general_production', 'environment_eco_industrial', 'wastewater_reuse', 'solid_waste', 'byproduct_exchange', 'emissions');

CREATE TYPE "report_step_status" AS ENUM ('draft', 'completed');

-- ---------------------------------------------------------------------------
-- Bước 1: fuel_usage — fuel_type -> fuel_name, bỏ coal_type
-- fuel_name lưu ô nhiên liệu của UI: 'coal:<loại than>' (hoặc 'coal'),
-- 'biomass', 'lpg', 'diesel', 'other:<tên nhiên liệu>'.
-- ---------------------------------------------------------------------------

ALTER TABLE "fuel_usage" RENAME COLUMN "fuel_type" TO "fuel_name";

-- Giá trị cũ có thể là mã hoặc nhãn seed fuel_type cũ (Than / Sinh khối /
-- Gas-LPG / Dầu DO-FO / Khác). Biểu thức đọc giá trị cũ của dòng.
UPDATE "fuel_usage"
SET "fuel_name" = LEFT(
  CASE
    WHEN "fuel_name" IN ('coal', 'Than') THEN
      CASE WHEN NULLIF(TRIM("coal_type"), '') IS NULL THEN 'coal'
           ELSE 'coal:' || TRIM("coal_type") END
    WHEN "fuel_name" IN ('biomass', 'Sinh khối') THEN 'biomass'
    WHEN "fuel_name" IN ('lpg', 'Gas-LPG') THEN 'lpg'
    WHEN "fuel_name" IN ('diesel', 'Dầu DO-FO') THEN 'diesel'
    WHEN "fuel_name" LIKE 'other:%' THEN "fuel_name"
    ELSE 'other:' || "fuel_name"
  END,
  100
);

ALTER TABLE "fuel_usage" DROP COLUMN "coal_type";

-- ---------------------------------------------------------------------------
-- Bước 2: tần suất quan trắc — số lần/tháng -> số tháng/lần
-- ---------------------------------------------------------------------------

ALTER TABLE "environmental_compliance"
  RENAME COLUMN "monitoring_frequency_per_month" TO "monitoring_interval_months";

-- Nghĩa cũ (số lần mỗi tháng) không quy đổi được sang số tháng mỗi lần.
UPDATE "environmental_compliance" SET "monitoring_interval_months" = NULL;

-- ---------------------------------------------------------------------------
-- Bước 3: nước thải
-- ---------------------------------------------------------------------------

ALTER TABLE "wastewater" ADD COLUMN "has_reuse_demand" BOOLEAN;

ALTER TABLE "wastewater_parameters" ADD COLUMN "note" VARCHAR(500);

ALTER TABLE "wastewater_reuse"
  ALTER COLUMN "reuse_purpose" TYPE TEXT[]
    USING CASE WHEN "reuse_purpose" IS NULL THEN ARRAY[]::TEXT[] ELSE ARRAY["reuse_purpose"] END,
  ALTER COLUMN "reuse_purpose" SET DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "barrier_codes" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "wastewater_reuse" w
SET "barrier_codes" = src.codes
FROM (
  SELECT b."report_id",
         array_agg(
           CASE o."value"
             WHEN 'Chi phí' THEN 'investment_cost'
             WHEN 'Chất lượng nước' THEN 'quality_stability'
             WHEN 'Công nghệ' THEN 'technology'
             WHEN 'Khác' THEN 'other'
             ELSE 'other:' || o."value"
           END ORDER BY o."sort_order"
         ) AS codes
  FROM "wastewater_reuse_barriers" b
  JOIN "option_lists" o ON o."id" = b."barrier_id"
  GROUP BY b."report_id"
) src
WHERE w."report_id" = src."report_id";

CREATE TABLE "wastewater_treatment_systems" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "system_name" VARCHAR(255) NOT NULL,
    "capacity_m3_per_day" DECIMAL(18,4),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wastewater_treatment_systems_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "wastewater_treatment_systems_report_id_idx" ON "wastewater_treatment_systems"("report_id");

ALTER TABLE "wastewater_treatment_systems" ADD CONSTRAINT "wastewater_treatment_systems_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Bước 4: chất thải rắn
-- ---------------------------------------------------------------------------

ALTER TABLE "waste_storage_equipment" ADD COLUMN "note" VARCHAR(500);

ALTER TABLE "waste_collection" ALTER COLUMN "frequency_period" SET DATA TYPE VARCHAR(255);

-- ---------------------------------------------------------------------------
-- Bước 5: trao đổi phụ phẩm (lưu trên solid_waste)
-- ---------------------------------------------------------------------------

ALTER TABLE "solid_waste"
  ADD COLUMN "exchange_barrier_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "barrier_proposal" TEXT,
  ADD COLUMN "network_feature_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "share_public_data" BOOLEAN;

INSERT INTO "solid_waste" ("report_id", "exchange_barrier_codes", "barrier_proposal", "updated_at")
SELECT b."report_id",
       array_agg(
         CASE o."value"
           WHEN 'Pháp lý' THEN 'legal'
           WHEN 'Kỹ thuật' THEN 'quality'
           WHEN 'Chi phí' THEN 'logistics'
           WHEN 'Thiếu thông tin' THEN 'data'
           WHEN 'Khác' THEN 'other'
           ELSE 'other:' || o."value"
         END ORDER BY o."sort_order"
       ),
       NULLIF(string_agg(DISTINCT b."clarification_note", E'\n'), ''),
       CURRENT_TIMESTAMP
FROM "exchange_barriers" b
JOIN "option_lists" o ON o."id" = b."barrier_id"
GROUP BY b."report_id"
ON CONFLICT ("report_id") DO UPDATE
SET "exchange_barrier_codes" = EXCLUDED."exchange_barrier_codes",
    "barrier_proposal" = EXCLUDED."barrier_proposal";

-- Seed network_feature cũ không khớp mã UI: giữ nguyên nhãn dưới dạng 'other:<nhãn>'.
INSERT INTO "solid_waste" ("report_id", "network_feature_codes", "updated_at")
SELECT f."report_id",
       array_agg('other:' || o."value" ORDER BY o."sort_order"),
       CURRENT_TIMESTAMP
FROM "desired_network_features" f
JOIN "option_lists" o ON o."id" = f."feature_id"
GROUP BY f."report_id"
ON CONFLICT ("report_id") DO UPDATE
SET "network_feature_codes" = EXCLUDED."network_feature_codes";

-- ---------------------------------------------------------------------------
-- Bước 6: khí thải
-- ---------------------------------------------------------------------------

ALTER TABLE "air_emissions"
  ADD COLUMN "source_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "measure_codes" TEXT[] DEFAULT ARRAY[]::TEXT[];

INSERT INTO "air_emissions" ("report_id", "source_codes", "updated_at")
SELECT s."report_id",
       array_agg(
         CASE o."value"
           WHEN 'Lò hơi' THEN 'boiler'
           WHEN 'Đốt nhiên liệu' THEN 'fuel_combustion'
           WHEN 'Sơn' THEN 'coating'
           WHEN 'Hóa chất' THEN 'chemical'
           WHEN 'Khác' THEN 'other'
           ELSE 'other:' || o."value"
         END ORDER BY o."sort_order"
       ),
       CURRENT_TIMESTAMP
FROM "air_emission_sources" s
JOIN "option_lists" o ON o."id" = s."source_id"
GROUP BY s."report_id"
ON CONFLICT ("report_id") DO UPDATE
SET "source_codes" = EXCLUDED."source_codes";

INSERT INTO "air_emissions" ("report_id", "measure_codes", "updated_at")
SELECT m."report_id",
       array_agg(
         CASE o."value"
           WHEN 'Tiết kiệm năng lượng' THEN 'energy_saving'
           WHEN 'Tái sử dụng nhiệt' THEN 'heat_reuse'
           WHEN 'Năng lượng tái tạo' THEN 'renewable_energy'
           WHEN 'Thu hồi khí' THEN 'gas_recovery'
           WHEN 'Khác' THEN 'other'
           ELSE 'other:' || o."value"
         END ORDER BY o."sort_order"
       ),
       CURRENT_TIMESTAMP
FROM "emission_reduction_measures" m
JOIN "option_lists" o ON o."id" = m."measure_id"
GROUP BY m."report_id"
ON CONFLICT ("report_id") DO UPDATE
SET "measure_codes" = EXCLUDED."measure_codes";

-- ---------------------------------------------------------------------------
-- Xoá các bảng lựa chọn nhiều đã gộp vào TEXT[]
-- ---------------------------------------------------------------------------

DROP TABLE "wastewater_reuse_barriers";
DROP TABLE "exchange_barriers";
DROP TABLE "desired_network_features";
DROP TABLE "air_emission_sources";
DROP TABLE "emission_reduction_measures";

-- Các nhóm option_lists không còn bảng nào tham chiếu.
DELETE FROM "option_lists"
WHERE "option_group" IN (
  'fuel_type',
  'wastewater_reuse_barrier',
  'exchange_barrier',
  'network_feature',
  'air_emission_source',
  'emission_reduction_measure'
);

-- ---------------------------------------------------------------------------
-- Tiến trình từng bước báo cáo
-- ---------------------------------------------------------------------------

CREATE TABLE "report_step_progress" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "step_key" "report_step_key" NOT NULL,
    "status" "report_step_status" NOT NULL,
    "draft_data" JSONB,
    "completed_at" TIMESTAMPTZ(3),
    "completed_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "report_step_progress_pkey" PRIMARY KEY ("id"),
    -- draft: có draft_data. completed: không còn draft_data, đã có completed_at.
    CONSTRAINT "report_step_progress_state_chk" CHECK (
      ("status" = 'draft' AND "draft_data" IS NOT NULL)
      OR ("status" = 'completed' AND "draft_data" IS NULL AND "completed_at" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "report_step_progress_report_id_step_key_key" ON "report_step_progress"("report_id", "step_key");

CREATE INDEX "report_step_progress_completed_by_id_idx" ON "report_step_progress"("completed_by_id");

ALTER TABLE "report_step_progress" ADD CONSTRAINT "report_step_progress_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "report_step_progress" ADD CONSTRAINT "report_step_progress_completed_by_id_fkey" FOREIGN KEY ("completed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
