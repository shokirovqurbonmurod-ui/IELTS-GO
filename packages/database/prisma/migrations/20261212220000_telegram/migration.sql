-- CreateEnum
CREATE TYPE "TelegramCodeKind" AS ENUM ('USER', 'CLASS');

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "telegram_sent_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "telegram_links" (
    "user_id" UUID NOT NULL,
    "chat_id" BIGINT NOT NULL,
    "username" VARCHAR(64),
    "first_name" VARCHAR(128),
    "notify" BOOLEAN NOT NULL DEFAULT true,
    "linked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "telegram_links_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "telegram_codes" (
    "code" VARCHAR(32) NOT NULL,
    "kind" "TelegramCodeKind" NOT NULL,
    "user_id" UUID NOT NULL,
    "class_id" UUID,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "telegram_codes_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "class_telegram" (
    "class_id" UUID NOT NULL,
    "chat_id" BIGINT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "linked_by_id" UUID,
    "linked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_telegram_pkey" PRIMARY KEY ("class_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "telegram_links_chat_id_key" ON "telegram_links"("chat_id");

-- CreateIndex
CREATE INDEX "telegram_codes_user_id_idx" ON "telegram_codes"("user_id");

-- CreateIndex
CREATE INDEX "class_telegram_chat_id_idx" ON "class_telegram"("chat_id");

-- CreateIndex
CREATE INDEX "notifications_telegram_sent_at_created_at_idx" ON "notifications"("telegram_sent_at", "created_at");

-- AddForeignKey
ALTER TABLE "telegram_links" ADD CONSTRAINT "telegram_links_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_codes" ADD CONSTRAINT "telegram_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_telegram" ADD CONSTRAINT "class_telegram_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

