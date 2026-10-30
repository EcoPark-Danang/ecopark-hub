CREATE TYPE "email_outbox_status" AS ENUM ('pending', 'processing', 'sent', 'failed');

CREATE TABLE "email_outbox" (
    "id" SERIAL NOT NULL,
    "idempotency_key" VARCHAR(255) NOT NULL,
    "recipient" VARCHAR(255) NOT NULL,
    "sender" VARCHAR(255) NOT NULL,
    "subject" VARCHAR(500) NOT NULL,
    "text_body" TEXT NOT NULL,
    "html_body" TEXT NOT NULL,
    "status" "email_outbox_status" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "available_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provider_message_id" VARCHAR(255),
    "last_error" VARCHAR(1000),
    "sent_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "email_outbox_idempotency_key_key"
    ON "email_outbox"("idempotency_key");
CREATE INDEX "email_outbox_status_available_at_idx"
    ON "email_outbox"("status", "available_at");
