-- CreateEnum
CREATE TYPE "LeagueTier" AS ENUM ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND');

-- CreateEnum
CREATE TYPE "CoinReason" AS ENUM ('DAILY_MISSION', 'WEEKLY_CHALLENGE', 'ACHIEVEMENT', 'LEAGUE_REWARD', 'STREAK_FREEZE_PURCHASE', 'ADMIN_ADJUSTMENT');

-- AlterTable
ALTER TABLE "achievements" ADD COLUMN     "coin_reward" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sort_order" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "league_tier" "LeagueTier" NOT NULL DEFAULT 'BRONZE',
ADD COLUMN     "streak_freezes" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "coin_transactions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" "CoinReason" NOT NULL,
    "source_key" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coin_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "streak_freeze_uses" (
    "user_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "streak_freeze_uses_pkey" PRIMARY KEY ("user_id","date")
);

-- CreateTable
CREATE TABLE "league_groups" (
    "id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "tier" "LeagueTier" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "league_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "league_members" (
    "group_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "week_start" DATE NOT NULL,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "final_rank" INTEGER,
    "final_xp" INTEGER,
    "new_tier" "LeagueTier",
    "settled_at" TIMESTAMPTZ(6),

    CONSTRAINT "league_members_pkey" PRIMARY KEY ("group_id","user_id")
);

-- CreateIndex
CREATE INDEX "coin_transactions_user_id_created_at_idx" ON "coin_transactions"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "coin_transactions_user_id_source_key_key" ON "coin_transactions"("user_id", "source_key");

-- CreateIndex
CREATE INDEX "league_groups_week_start_tier_idx" ON "league_groups"("week_start", "tier");

-- CreateIndex
CREATE UNIQUE INDEX "league_members_user_id_week_start_key" ON "league_members"("user_id", "week_start");

-- AddForeignKey
ALTER TABLE "coin_transactions" ADD CONSTRAINT "coin_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "streak_freeze_uses" ADD CONSTRAINT "streak_freeze_uses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "league_members" ADD CONSTRAINT "league_members_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "league_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "league_members" ADD CONSTRAINT "league_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
