-- CreateTable
CREATE TABLE "WeeklyPlanLink" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "linkKey" TEXT NOT NULL,
    "goalId" TEXT,
    "habitId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyPlanLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WeeklyPlanLink_goalId_idx" ON "WeeklyPlanLink"("goalId");

-- CreateIndex
CREATE INDEX "WeeklyPlanLink_habitId_idx" ON "WeeklyPlanLink"("habitId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanLink_topicId_linkKey_goalId_key" ON "WeeklyPlanLink"("topicId", "linkKey", "goalId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanLink_topicId_linkKey_habitId_key" ON "WeeklyPlanLink"("topicId", "linkKey", "habitId");

-- AddForeignKey
ALTER TABLE "WeeklyPlanLink" ADD CONSTRAINT "WeeklyPlanLink_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WeeklyPlanTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanLink" ADD CONSTRAINT "WeeklyPlanLink_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanLink" ADD CONSTRAINT "WeeklyPlanLink_habitId_fkey" FOREIGN KEY ("habitId") REFERENCES "Habit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
