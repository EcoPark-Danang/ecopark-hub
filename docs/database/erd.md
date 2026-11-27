```mermaid
erDiagram

        user_role {
            admin admin
officer officer
viewer viewer
data_entry data_entry
business business
        }
    


        user_status {
            invited invited
active active
disabled disabled
        }
    


        account_token_purpose {
            activation activation
password_reset password_reset
        }
    


        operating_status {
            active active
temporarily_closed temporarily_closed
closed closed
        }
    


        report_status {
            draft draft
under_review under_review
approved approved
rejected rejected
overdue overdue
        }
    


        report_cycle_code {
            monthly monthly
bimonthly bimonthly
quarterly quarterly
every_4_months every_4_months
semi_annual semi_annual
annual annual
supplementary supplementary
        }
    


        report_step_key {
            general_production general_production
environment_eco_industrial environment_eco_industrial
wastewater_reuse wastewater_reuse
solid_waste solid_waste
byproduct_exchange byproduct_exchange
emissions emissions
        }
    


        report_step_status {
            draft draft
completed completed
        }
    


        waste_category {
            ordinary ordinary
hazardous hazardous
        }
    


        email_outbox_status {
            pending pending
processing processing
sent sent
failed failed
        }
    
  "industrial_zones" {
    Int id "🗝️"
    String code 
    String name 
    String address "❓"
    String note "❓"
    Boolean is_active 
    DateTime created_at 
    DateTime updated_at 
    DateTime deleted_at "❓"
    }
  

  "businesses" {
    Int id "🗝️"
    Int zone_id 
    String name 
    String tax_code 
    String address "❓"
    String phone "❓"
    String email "❓"
    OperatingStatus operating_status 
    Boolean is_fdi 
    Int report_cycle_type_id "❓"
    Int created_by_id "❓"
    Int updated_by_id "❓"
    DateTime created_at 
    DateTime updated_at 
    DateTime deleted_at "❓"
    }
  

  "users" {
    Int id "🗝️"
    String email 
    String password_hash "❓"
    String full_name 
    UserRole role 
    UserStatus status 
    Int business_id "❓"
    String phone "❓"
    DateTime onboarded_at "❓"
    Int failed_login_count 
    DateTime locked_until "❓"
    DateTime last_login_at "❓"
    DateTime created_at 
    DateTime updated_at 
    DateTime deleted_at "❓"
    }
  

  "account_tokens" {
    Int id "🗝️"
    Int user_id 
    AccountTokenPurpose purpose 
    String token_hash 
    DateTime expires_at 
    DateTime consumed_at "❓"
    DateTime revoked_at "❓"
    DateTime sent_at "❓"
    DateTime delivery_failed_at "❓"
    Int created_by_id "❓"
    DateTime created_at 
    }
  

  "auth_sessions" {
    Int id "🗝️"
    Int user_id 
    String refresh_token_hash 
    DateTime expires_at 
    DateTime revoked_at "❓"
    Int replaced_by_id "❓"
    DateTime created_at 
    String user_agent "❓"
    String ip_hash "❓"
    }
  

  "audit_logs" {
    Int id "🗝️"
    Int actor_id "❓"
    String action 
    String entity_type 
    Int entity_id 
    Json metadata "❓"
    DateTime created_at 
    }
  

  "email_outbox" {
    Int id "🗝️"
    String idempotency_key 
    String recipient 
    String sender 
    String subject 
    String text_body 
    String html_body 
    EmailOutboxStatus status 
    Int attempts 
    DateTime available_at 
    String provider_message_id "❓"
    String last_error "❓"
    DateTime sent_at "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "report_cycle_types" {
    Int id "🗝️"
    ReportCycleCode code 
    String name 
    Int month_count "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "report_periods" {
    Int id "🗝️"
    Int cycle_type_id 
    String name 
    DateTime start_date 
    DateTime end_date 
    DateTime submission_deadline "❓"
    DateTime archived_at "❓"
    Int archived_by_id "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "option_lists" {
    Int id "🗝️"
    String option_group 
    String value 
    Int sort_order 
    Boolean is_active 
    DateTime created_at 
    DateTime updated_at 
    }
  

  "officer_zone_assignments" {
    Int id "🗝️"
    Int officer_id 
    Int zone_id 
    DateTime created_at 
    }
  

  "reports" {
    Int id "🗝️"
    Int business_id 
    Int period_id 
    String reporter_name "❓"
    String reporter_title "❓"
    String reporter_phone "❓"
    Int submitted_by "❓"
    ReportStatus status 
    Int version 
    Json business_snapshot "❓"
    Json period_snapshot "❓"
    DateTime submitted_at "❓"
    Int reviewed_by "❓"
    DateTime reviewed_at "❓"
    String review_note "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "report_step_progress" {
    Int id "🗝️"
    Int report_id 
    ReportStepKey step_key 
    ReportStepStatus status 
    Json draft_data "❓"
    DateTime completed_at "❓"
    Int completed_by_id "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "production_info" {
    Int report_id "🗝️"
    Int total_employees "❓"
    Int full_time_workers "❓"
    Int seasonal_workers "❓"
    Int other_workers "❓"
    String business_sector "❓"
    String materials_description "❓"
    Decimal plant_capacity "❓"
    String plant_capacity_unit "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "resource_cost" {
    Int report_id "🗝️"
    Decimal clean_water_m3 "❓"
    String water_source "❓"
    Decimal electricity_kwh "❓"
    Decimal renewable_energy_kw "❓"
    Decimal boiler_capacity_ton_per_hour "❓"
    Decimal energy_cost_electricity_vnd "❓"
    Decimal energy_cost_fuel_vnd "❓"
    Decimal recycling_revenue_vnd "❓"
    String environmental_damage_cost "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "environmental_compliance" {
    Int report_id "🗝️"
    Boolean has_eia "❓"
    Boolean has_env_permit "❓"
    Boolean has_iso14001 "❓"
    Boolean has_cp_recp "❓"
    Boolean has_periodic_monitoring "❓"
    Int monitoring_interval_months "❓"
    String monitoring_parameters "❓"
    Boolean monitoring_connected_to_zone "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "eco_readiness" {
    Int report_id "🗝️"
    Boolean has_eco_zone_awareness "❓"
    String interest_level "❓"
    Boolean willing_to_join "❓"
    String reason_not_willing "❓"
    Boolean needs_financial_support "❓"
    Boolean needs_tech_support "❓"
    Boolean needs_policy_support "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "wastewater_reuse" {
    Int report_id "🗝️"
    Decimal desired_reuse_volume_m3_per_day "❓"
    String reuse_purpose 
    String reuse_quality_type "❓"
    Decimal reuse_quality_tss_max "❓"
    Decimal reuse_quality_bod_max "❓"
    Decimal reuse_quality_cod_max "❓"
    String reuse_quality_other_params "❓"
    Decimal max_acceptable_cost_vnd_per_m3 "❓"
    String pilot_readiness_level "❓"
    String barrier_codes 
    DateTime created_at 
    DateTime updated_at 
    }
  

  "report_status_history" {
    Int id "🗝️"
    Int report_id 
    ReportStatus from_status "❓"
    ReportStatus to_status 
    Int changed_by "❓"
    String note "❓"
    DateTime created_at 
    }
  

  "fuel_usage" {
    Int id "🗝️"
    Int report_id 
    String fuel_name 
    Decimal quantity "❓"
    String unit "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "wastewater" {
    Int report_id "🗝️"
    Decimal flow_rate "❓"
    Decimal wwtp_capacity "❓"
    String operating_cost "❓"
    String connection_status "❓"
    Boolean has_reuse_demand "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "wastewater_stage_allocation" {
    Int id "🗝️"
    Int report_id 
    String stage_name 
    Decimal percentage 
    DateTime created_at 
    DateTime updated_at 
    }
  

  "wastewater_treatment_systems" {
    Int id "🗝️"
    Int report_id 
    String system_name 
    Decimal capacity_m3_per_day "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "wastewater_parameters" {
    Int id "🗝️"
    Int report_id 
    String parameter_name 
    String unit "❓"
    Decimal input_value "❓"
    Decimal output_value "❓"
    String note "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "solid_waste" {
    Int report_id "🗝️"
    Decimal ordinary_waste_tons "❓"
    Decimal hazardous_waste_tons "❓"
    Decimal other_waste_tons "❓"
    Decimal storage_area "❓"
    Boolean has_exchanged_byproducts "❓"
    String exchange_barrier_codes 
    String barrier_proposal "❓"
    String network_feature_codes 
    Boolean share_public_data "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "solid_waste_details" {
    Int id "🗝️"
    Int report_id 
    String waste_group 
    String waste_type 
    Decimal quantity_kg_per_month "❓"
    String treatment_method "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "hazardous_waste_recyclables" {
    Int id "🗝️"
    Int report_id 
    String waste_type 
    Decimal quantity "❓"
    String treatment_method "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "waste_collection" {
    Int id "🗝️"
    Int report_id 
    WasteCategory waste_category 
    Boolean is_collected "❓"
    String collector_name "❓"
    Int frequency_count "❓"
    String frequency_period "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "waste_storage_equipment" {
    Int id "🗝️"
    Int report_id 
    String bin_type 
    Int ordinary_bin_count 
    Int hazardous_bin_count 
    String note "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "byproduct_exchanges" {
    Int id "🗝️"
    Int report_id 
    String partner_business_name 
    String partner_production_type "❓"
    Decimal quantity "❓"
    String frequency "❓"
    Int exchange_type_id "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "secondary_material_needs" {
    Int id "🗝️"
    Int report_id 
    String byproduct_type 
    String purpose "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "air_emissions" {
    Int report_id "🗝️"
    Boolean has_emission "❓"
    Decimal flow_rate "❓"
    Boolean has_treatment_system "❓"
    String treatment_technology "❓"
    Decimal treatment_efficiency_percent "❓"
    Decimal operating_cost_million_vnd_per_month "❓"
    Boolean has_ghg_calculation "❓"
    Decimal co2_emission "❓"
    Decimal reduction_potential_percent "❓"
    String source_codes 
    String measure_codes 
    DateTime created_at 
    DateTime updated_at 
    }
  

  "air_emission_parameters" {
    Int id "🗝️"
    Int report_id 
    String parameter_name 
    Decimal value "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "report_files" {
    Int id "🗝️"
    Int report_id 
    Int uploaded_by "❓"
    Int document_type_id "❓"
    String file_name 
    String storage_key 
    String bucket 
    String mime_type 
    BigInt size_bytes 
    String checksum "❓"
    DateTime created_at 
    }
  
    "businesses" |o--|| "operating_status" : "enum:operating_status"
    "businesses" }o--|| "industrial_zones" : "zone"
    "businesses" }o--|o "report_cycle_types" : "reportCycleType"
    "businesses" }o--|o "users" : "createdBy"
    "businesses" }o--|o "users" : "updatedBy"
    "users" |o--|| "user_role" : "enum:role"
    "users" |o--|| "user_status" : "enum:status"
    "users" |o--|o "businesses" : "business"
    "account_tokens" |o--|| "account_token_purpose" : "enum:purpose"
    "account_tokens" }o--|| "users" : "user"
    "account_tokens" }o--|o "users" : "createdBy"
    "auth_sessions" }o--|| "users" : "user"
    "auth_sessions" |o--|o "auth_sessions" : "replacedBy"
    "audit_logs" }o--|o "users" : "actor"
    "email_outbox" |o--|| "email_outbox_status" : "enum:status"
    "report_cycle_types" |o--|| "report_cycle_code" : "enum:code"
    "report_periods" }o--|| "report_cycle_types" : "cycleType"
    "report_periods" }o--|o "users" : "archivedBy"
    "officer_zone_assignments" }o--|| "users" : "officer"
    "officer_zone_assignments" }o--|| "industrial_zones" : "zone"
    "reports" |o--|| "report_status" : "enum:status"
    "reports" }o--|| "businesses" : "business"
    "reports" }o--|| "report_periods" : "period"
    "reports" }o--|o "users" : "submittedBy"
    "reports" }o--|o "users" : "reviewedBy"
    "report_step_progress" |o--|| "report_step_key" : "enum:step_key"
    "report_step_progress" |o--|| "report_step_status" : "enum:status"
    "report_step_progress" }o--|| "reports" : "report"
    "report_step_progress" }o--|o "users" : "completedBy"
    "production_info" |o--|| "reports" : "report"
    "resource_cost" |o--|| "reports" : "report"
    "environmental_compliance" |o--|| "reports" : "report"
    "eco_readiness" |o--|| "reports" : "report"
    "wastewater_reuse" |o--|| "reports" : "report"
    "report_status_history" |o--|o "report_status" : "enum:from_status"
    "report_status_history" |o--|| "report_status" : "enum:to_status"
    "report_status_history" }o--|| "reports" : "report"
    "report_status_history" }o--|o "users" : "changedBy"
    "fuel_usage" }o--|| "reports" : "report"
    "wastewater" |o--|| "reports" : "report"
    "wastewater_stage_allocation" }o--|| "reports" : "report"
    "wastewater_treatment_systems" }o--|| "reports" : "report"
    "wastewater_parameters" }o--|| "reports" : "report"
    "solid_waste" |o--|| "reports" : "report"
    "solid_waste_details" }o--|| "reports" : "report"
    "hazardous_waste_recyclables" }o--|| "reports" : "report"
    "waste_collection" |o--|| "waste_category" : "enum:waste_category"
    "waste_collection" }o--|| "reports" : "report"
    "waste_storage_equipment" }o--|| "reports" : "report"
    "byproduct_exchanges" }o--|| "reports" : "report"
    "byproduct_exchanges" }o--|o "option_lists" : "exchangeType"
    "secondary_material_needs" }o--|| "reports" : "report"
    "air_emissions" |o--|| "reports" : "report"
    "air_emission_parameters" }o--|| "reports" : "report"
    "report_files" }o--|| "reports" : "report"
    "report_files" }o--|o "users" : "uploadedBy"
    "report_files" }o--|o "option_lists" : "documentType"
```
