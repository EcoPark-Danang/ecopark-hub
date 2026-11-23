BEGIN;

-- Step 3 "Chi phí vận hành trung bình" is free text with its money and time
-- units, for example "2.000.000 VND/tháng" (contract open decision 11.2).
ALTER TABLE "wastewater" DROP CONSTRAINT "wastewater_non_negative_check";

-- Keep legacy numbers with the unit the previous contract default implied.
ALTER TABLE "wastewater"
  ALTER COLUMN "operating_cost" TYPE VARCHAR(255)
  USING trim_scale("operating_cost")::TEXT || ' VND/tháng';

ALTER TABLE "wastewater"
  ADD CONSTRAINT "wastewater_non_negative_check" CHECK (
    "flow_rate" >= 0
    AND "wwtp_capacity" >= 0
  );

COMMIT;
