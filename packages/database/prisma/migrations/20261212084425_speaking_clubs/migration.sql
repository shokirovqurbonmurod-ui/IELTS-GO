-- CreateTable
CREATE TABLE "speaking_clubs" (
    "id" UUID NOT NULL,
    "host_id" UUID NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "topic" VARCHAR(200) NOT NULL,
    "description" VARCHAR(1000),
    "level" "CefrLevel",
    "prompts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "duration_min" INTEGER NOT NULL DEFAULT 60,
    "meeting_url" VARCHAR(300) NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 12,
    "cancelled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "speaking_clubs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "club_rsvps" (
    "club_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "club_rsvps_pkey" PRIMARY KEY ("club_id","user_id")
);

-- CreateIndex
CREATE INDEX "speaking_clubs_starts_at_idx" ON "speaking_clubs"("starts_at");

-- CreateIndex
CREATE INDEX "speaking_clubs_host_id_idx" ON "speaking_clubs"("host_id");

-- CreateIndex
CREATE INDEX "club_rsvps_user_id_idx" ON "club_rsvps"("user_id");

-- AddForeignKey
ALTER TABLE "speaking_clubs" ADD CONSTRAINT "speaking_clubs_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_rsvps" ADD CONSTRAINT "club_rsvps_club_id_fkey" FOREIGN KEY ("club_id") REFERENCES "speaking_clubs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_rsvps" ADD CONSTRAINT "club_rsvps_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
