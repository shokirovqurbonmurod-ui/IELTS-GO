-- CreateEnum
CREATE TYPE "LearningGoal" AS ENUM ('IELTS', 'GENERAL', 'CEFR_EXAM', 'CAMBRIDGE', 'STUDY_WORK');

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "learning_goal" "LearningGoal",
ADD COLUMN     "onboarded_at" TIMESTAMPTZ(6);
