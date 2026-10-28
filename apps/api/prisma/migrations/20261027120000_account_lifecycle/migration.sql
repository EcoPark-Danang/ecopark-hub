-- Account lifecycle, invitation tokens, refresh sessions, and audit logs.

ALTER TYPE "user_role" ADD VALUE 'data_entry';

CREATE TYPE "user_status" AS ENUM ('invited', 'active', 'disabled');
CREATE TYPE "account_token_purpose" AS ENUM ('activation', 'password_reset');

ALTER TABLE "users"
    ADD COLUMN "status" "user_status" NOT NULL DEFAULT 'active',
    ADD COLUMN "onboarded_at" TIMESTAMPTZ(3),
    ADD COLUMN "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "locked_until" TIMESTAMPTZ(3);

UPDATE "users"
SET "status" = CASE
    WHEN "is_active" THEN 'active'::"user_status"
    ELSE 'disabled'::"user_status"
END;

ALTER TABLE "users"
    ALTER COLUMN "password_hash" DROP NOT NULL,
    DROP COLUMN "is_active",
    ADD CONSTRAINT "users_active_password_hash_check"
      CHECK ("status" <> 'active' OR "password_hash" IS NOT NULL);

DROP INDEX "users_email_active_key";
CREATE UNIQUE INDEX "users_internal_email_active_key"
    ON "users" (lower("email"))
    WHERE "deleted_at" IS NULL AND "role" <> 'business';
CREATE INDEX "users_status_idx" ON "users"("status");

ALTER TABLE "businesses"
    ADD COLUMN "created_by_id" INTEGER,
    ADD COLUMN "updated_by_id" INTEGER;

CREATE INDEX "businesses_created_by_id_idx" ON "businesses"("created_by_id");
CREATE INDEX "businesses_updated_by_id_idx" ON "businesses"("updated_by_id");

CREATE TABLE "account_tokens" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "purpose" "account_token_purpose" NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "revoked_at" TIMESTAMPTZ(3),
    "sent_at" TIMESTAMPTZ(3),
    "delivery_failed_at" TIMESTAMPTZ(3),
    "created_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "account_tokens_token_hash_key" ON "account_tokens"("token_hash");
CREATE INDEX "account_tokens_user_id_idx" ON "account_tokens"("user_id");
CREATE INDEX "account_tokens_expires_at_idx" ON "account_tokens"("expires_at");
CREATE UNIQUE INDEX "account_tokens_open_user_purpose_key"
    ON "account_tokens"("user_id", "purpose")
    WHERE "consumed_at" IS NULL AND "revoked_at" IS NULL;

CREATE TABLE "auth_sessions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "refresh_token_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "replaced_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_agent" VARCHAR(500),
    "ip_hash" CHAR(64),

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "auth_sessions_refresh_token_hash_key"
    ON "auth_sessions"("refresh_token_hash");
CREATE UNIQUE INDEX "auth_sessions_replaced_by_id_key"
    ON "auth_sessions"("replaced_by_id");
CREATE INDEX "auth_sessions_user_id_idx" ON "auth_sessions"("user_id");
CREATE INDEX "auth_sessions_expires_at_idx" ON "auth_sessions"("expires_at");

CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "actor_id" INTEGER,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" INTEGER NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_logs_entity_type_entity_id_idx"
    ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs"("actor_id");

ALTER TABLE "businesses"
    ADD CONSTRAINT "businesses_created_by_id_fkey"
      FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT "businesses_updated_by_id_fkey"
      FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "account_tokens"
    ADD CONSTRAINT "account_tokens_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "account_tokens_created_by_id_fkey"
      FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "auth_sessions"
    ADD CONSTRAINT "auth_sessions_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "auth_sessions_replaced_by_id_fkey"
      FOREIGN KEY ("replaced_by_id") REFERENCES "auth_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "audit_logs"
    ADD CONSTRAINT "audit_logs_actor_id_fkey"
      FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
