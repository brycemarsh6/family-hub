-- AlterTable
ALTER TABLE "WeeklyPlanTopic" ADD COLUMN     "showGoal" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showLastWeek" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showPlan" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showRecommit" BOOLEAN NOT NULL DEFAULT true;
