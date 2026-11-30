-- CreateTable
CREATE TABLE "WeeklyPlanAdd" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "mealKeys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyPlanAdd_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WeeklyPlanAdd_topicId_weekStart_userId_idx" ON "WeeklyPlanAdd"("topicId", "weekStart", "userId");

-- AddForeignKey
ALTER TABLE "WeeklyPlanAdd" ADD CONSTRAINT "WeeklyPlanAdd_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WeeklyPlanTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanAdd" ADD CONSTRAINT "WeeklyPlanAdd_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
