-- CreateTable
CREATE TABLE "WeeklyPlanTopic" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "group" TEXT,
    "hint" TEXT,
    "sharing" TEXT NOT NULL DEFAULT 'each',
    "kind" TEXT NOT NULL DEFAULT 'notes',
    "reviewPlan" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" TIMESTAMP(3),
    "templateKey" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyPlanTopic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyPlanTopicPerson" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyPlanTopicPerson_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanTopic_templateKey_key" ON "WeeklyPlanTopic"("templateKey");

-- CreateIndex
CREATE INDEX "WeeklyPlanTopic_area_sortOrder_idx" ON "WeeklyPlanTopic"("area", "sortOrder");

-- CreateIndex
CREATE INDEX "WeeklyPlanTopic_archivedAt_idx" ON "WeeklyPlanTopic"("archivedAt");

-- CreateIndex
CREATE INDEX "WeeklyPlanTopicPerson_userId_idx" ON "WeeklyPlanTopicPerson"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanTopicPerson_topicId_userId_key" ON "WeeklyPlanTopicPerson"("topicId", "userId");

-- AddForeignKey
ALTER TABLE "WeeklyPlanTopic" ADD CONSTRAINT "WeeklyPlanTopic_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanTopicPerson" ADD CONSTRAINT "WeeklyPlanTopicPerson_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WeeklyPlanTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanTopicPerson" ADD CONSTRAINT "WeeklyPlanTopicPerson_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
