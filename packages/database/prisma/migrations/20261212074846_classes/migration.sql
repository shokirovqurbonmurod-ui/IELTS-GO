-- AlterTable
ALTER TABLE "assignment_submissions" ADD COLUMN     "answer" TEXT,
ADD COLUMN     "reviewed_at" TIMESTAMPTZ(6),
ADD COLUMN     "submitted_at" TIMESTAMPTZ(6);

-- AlterTable
ALTER TABLE "classes" ADD COLUMN     "description" VARCHAR(500),
ADD COLUMN     "duration_min" INTEGER NOT NULL DEFAULT 90,
ADD COLUMN     "meeting_url" VARCHAR(300),
ADD COLUMN     "schedule_days" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "schedule_time" VARCHAR(5);
