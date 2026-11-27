-- AlterEnum
ALTER TYPE "report_cycle_code" ADD VALUE 'bimonthly';
ALTER TYPE "report_cycle_code" ADD VALUE 'supplementary';

-- AlterTable
ALTER TABLE "report_cycle_types" ALTER COLUMN "month_count" DROP NOT NULL;

-- Data integrity: supplementary cycles have no fixed month count
ALTER TABLE "report_cycle_types" DROP CONSTRAINT "report_cycle_types_month_count_check";
ALTER TABLE "report_cycle_types" ADD CONSTRAINT "report_cycle_types_month_count_check" CHECK ("month_count" IS NULL OR "month_count" IN (1, 2, 3, 4, 6, 12));
