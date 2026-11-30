-- CreateTable
CREATE TABLE "WeeklyPlanFeedback" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "authorId" TEXT NOT NULL,
    "aboutId" TEXT NOT NULL,
    "wins" TEXT NOT NULL DEFAULT '[]',
    "improve" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyPlanFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WeeklyPlanFeedback_aboutId_weekStart_idx" ON "WeeklyPlanFeedback"("aboutId", "weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanFeedback_topicId_weekStart_authorId_key" ON "WeeklyPlanFeedback"("topicId", "weekStart", "authorId");

-- AddForeignKey
ALTER TABLE "WeeklyPlanFeedback" ADD CONSTRAINT "WeeklyPlanFeedback_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WeeklyPlanTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanFeedback" ADD CONSTRAINT "WeeklyPlanFeedback_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanFeedback" ADD CONSTRAINT "WeeklyPlanFeedback_aboutId_fkey" FOREIGN KEY ("aboutId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

