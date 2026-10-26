-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('admin', 'officer', 'viewer', 'business');

-- CreateEnum
CREATE TYPE "operating_status" AS ENUM ('active', 'temporarily_closed', 'closed');

-- CreateEnum
CREATE TYPE "report_status" AS ENUM ('draft', 'submitted', 'approved', 'rejected', 'overdue');

-- CreateEnum
CREATE TYPE "report_cycle_code" AS ENUM ('monthly', 'quarterly', 'every_4_months', 'semi_annual', 'annual');

-- CreateEnum
CREATE TYPE "waste_category" AS ENUM ('ordinary', 'hazardous');

-- CreateTable
CREATE TABLE "industrial_zones" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(300) NOT NULL,
    "address" VARCHAR(300),
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "industrial_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "businesses" (
    "id" SERIAL NOT NULL,
    "zone_id" INTEGER NOT NULL,
    "name" VARCHAR(300) NOT NULL,
    "tax_code" VARCHAR(20) NOT NULL,
    "address" VARCHAR(500),
    "phone" VARCHAR(30),
    "email" VARCHAR(255),
    "operating_status" "operating_status" NOT NULL,
    "is_fdi" BOOLEAN NOT NULL DEFAULT false,
    "report_cycle_type_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(200) NOT NULL,
    "role" "user_role" NOT NULL,
    "business_id" INTEGER,
    "phone" VARCHAR(30),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_cycle_types" (
    "id" SERIAL NOT NULL,
    "code" "report_cycle_code" NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "month_count" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "report_cycle_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_periods" (
    "id" SERIAL NOT NULL,
    "cycle_type_id" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "report_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "option_lists" (
    "id" SERIAL NOT NULL,
    "option_group" VARCHAR(60) NOT NULL,
    "value" VARCHAR(255) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "option_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "officer_zone_assignments" (
    "id" SERIAL NOT NULL,
    "officer_id" INTEGER NOT NULL,
    "zone_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "officer_zone_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" SERIAL NOT NULL,
    "business_id" INTEGER NOT NULL,
    "period_id" INTEGER NOT NULL,
    "submitted_by" INTEGER,
    "status" "report_status" NOT NULL DEFAULT 'draft',
    "submitted_at" TIMESTAMPTZ(3),
    "reviewed_by" INTEGER,
    "reviewed_at" TIMESTAMPTZ(3),
    "review_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "production_info" (
    "report_id" INTEGER NOT NULL,
    "total_employees" INTEGER,
    "full_time_workers" INTEGER,
    "seasonal_workers" INTEGER,
    "other_workers" INTEGER,
    "business_sector" VARCHAR(500),
    "total_materials_per_month" DECIMAL(18,4),
    "materials_unit" VARCHAR(100),
    "plant_capacity" DECIMAL(18,4),
    "plant_capacity_unit" VARCHAR(100),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "production_info_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "resource_cost" (
    "report_id" INTEGER NOT NULL,
    "clean_water_m3" DECIMAL(18,4),
    "water_source" VARCHAR(255),
    "electricity_kwh" DECIMAL(18,4),
    "renewable_energy_kw" DECIMAL(18,4),
    "boiler_capacity_ton_per_hour" DECIMAL(18,4),
    "energy_cost_electricity_vnd" DECIMAL(18,2),
    "energy_cost_fuel_vnd" DECIMAL(18,2),
    "recycling_revenue_vnd" DECIMAL(18,2),
    "environmental_damage_cost" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "resource_cost_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "environmental_compliance" (
    "report_id" INTEGER NOT NULL,
    "has_eia" BOOLEAN,
    "has_env_permit" BOOLEAN,
    "has_iso14001" BOOLEAN,
    "has_cp_recp" BOOLEAN,
    "has_periodic_monitoring" BOOLEAN,
    "monitoring_frequency_per_month" INTEGER,
    "monitoring_parameters" TEXT,
    "monitoring_connected_to_zone" BOOLEAN,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "environmental_compliance_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "eco_readiness" (
    "report_id" INTEGER NOT NULL,
    "has_eco_zone_awareness" BOOLEAN,
    "interest_level" VARCHAR(100),
    "willing_to_join" BOOLEAN,
    "reason_not_willing" TEXT,
    "needs_financial_support" BOOLEAN,
    "needs_tech_support" BOOLEAN,
    "needs_policy_support" BOOLEAN,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "eco_readiness_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "wastewater_reuse" (
    "report_id" INTEGER NOT NULL,
    "desired_reuse_volume_m3_per_day" DECIMAL(18,4),
    "reuse_purpose" TEXT,
    "reuse_quality_type" VARCHAR(100),
    "reuse_quality_tss_max" DECIMAL(18,4),
    "reuse_quality_bod_max" DECIMAL(18,4),
    "reuse_quality_cod_max" DECIMAL(18,4),
    "reuse_quality_other_params" TEXT,
    "max_acceptable_cost_vnd_per_m3" DECIMAL(18,2),
    "pilot_readiness_level" VARCHAR(100),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wastewater_reuse_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "report_status_history" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "from_status" "report_status",
    "to_status" "report_status" NOT NULL,
    "changed_by" INTEGER,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fuel_usage" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "fuel_type" VARCHAR(100) NOT NULL,
    "coal_type" VARCHAR(100),
    "quantity" DECIMAL(18,4),
    "unit" VARCHAR(50),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "fuel_usage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wastewater" (
    "report_id" INTEGER NOT NULL,
    "flow_rate" DECIMAL(18,4),
    "wwtp_capacity" DECIMAL(18,4),
    "operating_cost" DECIMAL(18,2),
    "connection_status" VARCHAR(100),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wastewater_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "wastewater_stage_allocation" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "stage_name" VARCHAR(255) NOT NULL,
    "percentage" DECIMAL(5,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wastewater_stage_allocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wastewater_parameters" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "parameter_name" VARCHAR(100) NOT NULL,
    "unit" VARCHAR(50),
    "input_value" DECIMAL(18,4),
    "output_value" DECIMAL(18,4),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wastewater_parameters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wastewater_reuse_barriers" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "barrier_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wastewater_reuse_barriers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solid_waste" (
    "report_id" INTEGER NOT NULL,
    "ordinary_waste_tons" DECIMAL(18,4),
    "hazardous_waste_tons" DECIMAL(18,4),
    "other_waste_tons" DECIMAL(18,4),
    "storage_area" DECIMAL(18,2),
    "has_exchanged_byproducts" BOOLEAN,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "solid_waste_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "solid_waste_details" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "waste_group" VARCHAR(100) NOT NULL,
    "waste_type" VARCHAR(255) NOT NULL,
    "quantity_kg_per_month" DECIMAL(18,4),
    "treatment_method" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "solid_waste_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hazardous_waste_recyclables" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "waste_type" VARCHAR(255) NOT NULL,
    "quantity" DECIMAL(18,4),
    "treatment_method" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "hazardous_waste_recyclables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waste_collection" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "waste_category" "waste_category" NOT NULL,
    "is_collected" BOOLEAN,
    "collector_name" VARCHAR(300),
    "frequency_count" INTEGER,
    "frequency_period" VARCHAR(50),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "waste_collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waste_storage_equipment" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "bin_type" VARCHAR(100) NOT NULL,
    "ordinary_bin_count" INTEGER NOT NULL DEFAULT 0,
    "hazardous_bin_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "waste_storage_equipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "byproduct_exchanges" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "partner_business_name" VARCHAR(300) NOT NULL,
    "partner_production_type" VARCHAR(300),
    "quantity" DECIMAL(18,4),
    "frequency" VARCHAR(100),
    "exchange_type_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "byproduct_exchanges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "secondary_material_needs" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "byproduct_type" VARCHAR(255) NOT NULL,
    "purpose" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "secondary_material_needs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange_barriers" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "barrier_id" INTEGER NOT NULL,
    "clarification_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "exchange_barriers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "desired_network_features" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "feature_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "desired_network_features_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "air_emissions" (
    "report_id" INTEGER NOT NULL,
    "has_emission" BOOLEAN,
    "flow_rate" DECIMAL(18,4),
    "has_treatment_system" BOOLEAN,
    "treatment_technology" VARCHAR(300),
    "treatment_efficiency_percent" DECIMAL(5,2),
    "operating_cost_million_vnd_per_month" DECIMAL(18,2),
    "has_ghg_calculation" BOOLEAN,
    "co2_emission" DECIMAL(18,4),
    "reduction_potential_percent" DECIMAL(5,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "air_emissions_pkey" PRIMARY KEY ("report_id")
);

-- CreateTable
CREATE TABLE "air_emission_sources" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "source_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "air_emission_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "air_emission_parameters" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "parameter_name" VARCHAR(100) NOT NULL,
    "value" DECIMAL(18,4),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "air_emission_parameters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emission_reduction_measures" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "measure_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "emission_reduction_measures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_files" (
    "id" SERIAL NOT NULL,
    "report_id" INTEGER NOT NULL,
    "uploaded_by" INTEGER,
    "document_type_id" INTEGER,
    "file_name" VARCHAR(500) NOT NULL,
    "storage_key" VARCHAR(1000) NOT NULL,
    "bucket" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "checksum" VARCHAR(128),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "industrial_zones_code_key" ON "industrial_zones"("code");

-- CreateIndex
CREATE INDEX "industrial_zones_is_active_idx" ON "industrial_zones"("is_active");

-- CreateIndex
CREATE INDEX "industrial_zones_deleted_at_idx" ON "industrial_zones"("deleted_at");

-- CreateIndex
CREATE INDEX "businesses_zone_id_idx" ON "businesses"("zone_id");

-- CreateIndex
CREATE INDEX "businesses_report_cycle_type_id_idx" ON "businesses"("report_cycle_type_id");

-- CreateIndex
CREATE INDEX "businesses_operating_status_idx" ON "businesses"("operating_status");

-- CreateIndex
CREATE INDEX "businesses_deleted_at_idx" ON "businesses"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "users_business_id_key" ON "users"("business_id");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_deleted_at_idx" ON "users"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "report_cycle_types_code_key" ON "report_cycle_types"("code");

-- CreateIndex
CREATE INDEX "report_periods_cycle_type_id_idx" ON "report_periods"("cycle_type_id");

-- CreateIndex
CREATE INDEX "report_periods_start_date_end_date_idx" ON "report_periods"("start_date", "end_date");

-- CreateIndex
CREATE UNIQUE INDEX "report_periods_cycle_type_id_start_date_key" ON "report_periods"("cycle_type_id", "start_date");

-- CreateIndex
CREATE INDEX "option_lists_option_group_sort_order_idx" ON "option_lists"("option_group", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "option_lists_option_group_value_key" ON "option_lists"("option_group", "value");

-- CreateIndex
CREATE INDEX "officer_zone_assignments_officer_id_idx" ON "officer_zone_assignments"("officer_id");

-- CreateIndex
CREATE INDEX "officer_zone_assignments_zone_id_idx" ON "officer_zone_assignments"("zone_id");

-- CreateIndex
CREATE UNIQUE INDEX "officer_zone_assignments_officer_id_zone_id_key" ON "officer_zone_assignments"("officer_id", "zone_id");

-- CreateIndex
CREATE INDEX "reports_business_id_idx" ON "reports"("business_id");

-- CreateIndex
CREATE INDEX "reports_period_id_idx" ON "reports"("period_id");

-- CreateIndex
CREATE INDEX "reports_status_idx" ON "reports"("status");

-- CreateIndex
CREATE INDEX "reports_submitted_by_idx" ON "reports"("submitted_by");

-- CreateIndex
CREATE INDEX "reports_reviewed_by_idx" ON "reports"("reviewed_by");

-- CreateIndex
CREATE UNIQUE INDEX "reports_business_id_period_id_key" ON "reports"("business_id", "period_id");

-- CreateIndex
CREATE INDEX "report_status_history_report_id_created_at_idx" ON "report_status_history"("report_id", "created_at");

-- CreateIndex
CREATE INDEX "report_status_history_changed_by_idx" ON "report_status_history"("changed_by");

-- CreateIndex
CREATE INDEX "fuel_usage_report_id_idx" ON "fuel_usage"("report_id");

-- CreateIndex
CREATE INDEX "wastewater_stage_allocation_report_id_idx" ON "wastewater_stage_allocation"("report_id");

-- CreateIndex
CREATE INDEX "wastewater_parameters_report_id_idx" ON "wastewater_parameters"("report_id");

-- CreateIndex
CREATE INDEX "wastewater_reuse_barriers_report_id_idx" ON "wastewater_reuse_barriers"("report_id");

-- CreateIndex
CREATE INDEX "wastewater_reuse_barriers_barrier_id_idx" ON "wastewater_reuse_barriers"("barrier_id");

-- CreateIndex
CREATE INDEX "solid_waste_details_report_id_idx" ON "solid_waste_details"("report_id");

-- CreateIndex
CREATE INDEX "hazardous_waste_recyclables_report_id_idx" ON "hazardous_waste_recyclables"("report_id");

-- CreateIndex
CREATE INDEX "waste_collection_report_id_idx" ON "waste_collection"("report_id");

-- CreateIndex
CREATE UNIQUE INDEX "waste_collection_report_id_waste_category_key" ON "waste_collection"("report_id", "waste_category");

-- CreateIndex
CREATE INDEX "waste_storage_equipment_report_id_idx" ON "waste_storage_equipment"("report_id");

-- CreateIndex
CREATE INDEX "byproduct_exchanges_report_id_idx" ON "byproduct_exchanges"("report_id");

-- CreateIndex
CREATE INDEX "byproduct_exchanges_exchange_type_id_idx" ON "byproduct_exchanges"("exchange_type_id");

-- CreateIndex
CREATE INDEX "secondary_material_needs_report_id_idx" ON "secondary_material_needs"("report_id");

-- CreateIndex
CREATE INDEX "exchange_barriers_report_id_idx" ON "exchange_barriers"("report_id");

-- CreateIndex
CREATE INDEX "exchange_barriers_barrier_id_idx" ON "exchange_barriers"("barrier_id");

-- CreateIndex
CREATE INDEX "desired_network_features_report_id_idx" ON "desired_network_features"("report_id");

-- CreateIndex
CREATE INDEX "desired_network_features_feature_id_idx" ON "desired_network_features"("feature_id");

-- CreateIndex
CREATE INDEX "air_emission_sources_report_id_idx" ON "air_emission_sources"("report_id");

-- CreateIndex
CREATE INDEX "air_emission_sources_source_id_idx" ON "air_emission_sources"("source_id");

-- CreateIndex
CREATE INDEX "air_emission_parameters_report_id_idx" ON "air_emission_parameters"("report_id");

-- CreateIndex
CREATE INDEX "emission_reduction_measures_report_id_idx" ON "emission_reduction_measures"("report_id");

-- CreateIndex
CREATE INDEX "emission_reduction_measures_measure_id_idx" ON "emission_reduction_measures"("measure_id");

-- CreateIndex
CREATE INDEX "report_files_report_id_idx" ON "report_files"("report_id");

-- CreateIndex
CREATE INDEX "report_files_uploaded_by_idx" ON "report_files"("uploaded_by");

-- CreateIndex
CREATE INDEX "report_files_document_type_id_idx" ON "report_files"("document_type_id");

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "industrial_zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_report_cycle_type_id_fkey" FOREIGN KEY ("report_cycle_type_id") REFERENCES "report_cycle_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_periods" ADD CONSTRAINT "report_periods_cycle_type_id_fkey" FOREIGN KEY ("cycle_type_id") REFERENCES "report_cycle_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "officer_zone_assignments" ADD CONSTRAINT "officer_zone_assignments_officer_id_fkey" FOREIGN KEY ("officer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "officer_zone_assignments" ADD CONSTRAINT "officer_zone_assignments_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "industrial_zones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "report_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "production_info" ADD CONSTRAINT "production_info_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_cost" ADD CONSTRAINT "resource_cost_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "environmental_compliance" ADD CONSTRAINT "environmental_compliance_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eco_readiness" ADD CONSTRAINT "eco_readiness_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wastewater_reuse" ADD CONSTRAINT "wastewater_reuse_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_status_history" ADD CONSTRAINT "report_status_history_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_status_history" ADD CONSTRAINT "report_status_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_usage" ADD CONSTRAINT "fuel_usage_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wastewater" ADD CONSTRAINT "wastewater_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wastewater_stage_allocation" ADD CONSTRAINT "wastewater_stage_allocation_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wastewater_parameters" ADD CONSTRAINT "wastewater_parameters_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wastewater_reuse_barriers" ADD CONSTRAINT "wastewater_reuse_barriers_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wastewater_reuse_barriers" ADD CONSTRAINT "wastewater_reuse_barriers_barrier_id_fkey" FOREIGN KEY ("barrier_id") REFERENCES "option_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solid_waste" ADD CONSTRAINT "solid_waste_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solid_waste_details" ADD CONSTRAINT "solid_waste_details_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hazardous_waste_recyclables" ADD CONSTRAINT "hazardous_waste_recyclables_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_collection" ADD CONSTRAINT "waste_collection_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_storage_equipment" ADD CONSTRAINT "waste_storage_equipment_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "byproduct_exchanges" ADD CONSTRAINT "byproduct_exchanges_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "byproduct_exchanges" ADD CONSTRAINT "byproduct_exchanges_exchange_type_id_fkey" FOREIGN KEY ("exchange_type_id") REFERENCES "option_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "secondary_material_needs" ADD CONSTRAINT "secondary_material_needs_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exchange_barriers" ADD CONSTRAINT "exchange_barriers_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exchange_barriers" ADD CONSTRAINT "exchange_barriers_barrier_id_fkey" FOREIGN KEY ("barrier_id") REFERENCES "option_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "desired_network_features" ADD CONSTRAINT "desired_network_features_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "desired_network_features" ADD CONSTRAINT "desired_network_features_feature_id_fkey" FOREIGN KEY ("feature_id") REFERENCES "option_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "air_emissions" ADD CONSTRAINT "air_emissions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "air_emission_sources" ADD CONSTRAINT "air_emission_sources_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "air_emission_sources" ADD CONSTRAINT "air_emission_sources_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "option_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "air_emission_parameters" ADD CONSTRAINT "air_emission_parameters_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emission_reduction_measures" ADD CONSTRAINT "emission_reduction_measures_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emission_reduction_measures" ADD CONSTRAINT "emission_reduction_measures_measure_id_fkey" FOREIGN KEY ("measure_id") REFERENCES "option_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_files" ADD CONSTRAINT "report_files_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_files" ADD CONSTRAINT "report_files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_files" ADD CONSTRAINT "report_files_document_type_id_fkey" FOREIGN KEY ("document_type_id") REFERENCES "option_lists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Data integrity: reporting periods and cycle metadata
ALTER TABLE "report_periods" ADD CONSTRAINT "report_periods_date_range_check" CHECK ("start_date" < "end_date");
ALTER TABLE "report_cycle_types" ADD CONSTRAINT "report_cycle_types_month_count_check" CHECK ("month_count" IN (1, 3, 4, 6, 12));

-- Data integrity: non-negative quantities, costs, and counts
ALTER TABLE "production_info" ADD CONSTRAINT "production_info_non_negative_check" CHECK (
    "total_employees" >= 0
    AND "full_time_workers" >= 0
    AND "seasonal_workers" >= 0
    AND "other_workers" >= 0
    AND "total_materials_per_month" >= 0
    AND "plant_capacity" >= 0
);
ALTER TABLE "resource_cost" ADD CONSTRAINT "resource_cost_non_negative_check" CHECK (
    "clean_water_m3" >= 0
    AND "electricity_kwh" >= 0
    AND "renewable_energy_kw" >= 0
    AND "boiler_capacity_ton_per_hour" >= 0
    AND "energy_cost_electricity_vnd" >= 0
    AND "energy_cost_fuel_vnd" >= 0
    AND "recycling_revenue_vnd" >= 0
);
ALTER TABLE "environmental_compliance" ADD CONSTRAINT "environmental_compliance_non_negative_check" CHECK ("monitoring_frequency_per_month" >= 0);
ALTER TABLE "wastewater_reuse" ADD CONSTRAINT "wastewater_reuse_non_negative_check" CHECK (
    "desired_reuse_volume_m3_per_day" >= 0
    AND "reuse_quality_tss_max" >= 0
    AND "reuse_quality_bod_max" >= 0
    AND "reuse_quality_cod_max" >= 0
    AND "max_acceptable_cost_vnd_per_m3" >= 0
);
ALTER TABLE "fuel_usage" ADD CONSTRAINT "fuel_usage_quantity_check" CHECK ("quantity" >= 0);
ALTER TABLE "wastewater" ADD CONSTRAINT "wastewater_non_negative_check" CHECK (
    "flow_rate" >= 0
    AND "wwtp_capacity" >= 0
    AND "operating_cost" >= 0
);
ALTER TABLE "wastewater_stage_allocation" ADD CONSTRAINT "wastewater_stage_allocation_percentage_check" CHECK ("percentage" BETWEEN 0 AND 100);
ALTER TABLE "wastewater_parameters" ADD CONSTRAINT "wastewater_parameters_non_negative_check" CHECK (
    "input_value" >= 0
    AND "output_value" >= 0
);
ALTER TABLE "solid_waste" ADD CONSTRAINT "solid_waste_non_negative_check" CHECK (
    "ordinary_waste_tons" >= 0
    AND "hazardous_waste_tons" >= 0
    AND "other_waste_tons" >= 0
    AND "storage_area" >= 0
);
ALTER TABLE "solid_waste_details" ADD CONSTRAINT "solid_waste_details_quantity_check" CHECK ("quantity_kg_per_month" >= 0);
ALTER TABLE "hazardous_waste_recyclables" ADD CONSTRAINT "hazardous_waste_recyclables_quantity_check" CHECK ("quantity" >= 0);
ALTER TABLE "waste_collection" ADD CONSTRAINT "waste_collection_frequency_check" CHECK ("frequency_count" >= 0);
ALTER TABLE "waste_storage_equipment" ADD CONSTRAINT "waste_storage_equipment_bin_count_check" CHECK (
    "ordinary_bin_count" >= 0
    AND "hazardous_bin_count" >= 0
);
ALTER TABLE "byproduct_exchanges" ADD CONSTRAINT "byproduct_exchanges_quantity_check" CHECK ("quantity" >= 0);
ALTER TABLE "air_emissions" ADD CONSTRAINT "air_emissions_non_negative_check" CHECK (
    "flow_rate" >= 0
    AND "operating_cost_million_vnd_per_month" >= 0
    AND "co2_emission" >= 0
);
ALTER TABLE "air_emissions" ADD CONSTRAINT "air_emissions_percentage_check" CHECK (
    "treatment_efficiency_percent" BETWEEN 0 AND 100
    AND "reduction_potential_percent" BETWEEN 0 AND 100
);
ALTER TABLE "air_emission_parameters" ADD CONSTRAINT "air_emission_parameters_value_check" CHECK ("value" >= 0);
ALTER TABLE "report_files" ADD CONSTRAINT "report_files_size_bytes_check" CHECK ("size_bytes" >= 0);

-- Soft delete: allow reusing an email or tax code after a record is soft-deleted
CREATE UNIQUE INDEX "users_email_active_key" ON "users" (lower("email")) WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "businesses_tax_code_active_key" ON "businesses" (lower("tax_code")) WHERE "deleted_at" IS NULL;
