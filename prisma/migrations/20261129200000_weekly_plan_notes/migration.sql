-- CreateTable
CREATE TABLE "WeeklyPlanNote" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "noteKey" TEXT NOT NULL,
    "review" TEXT NOT NULL DEFAULT '',
    "plan" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyPlanNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyPlanSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "lastTopicId" TEXT,
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyPlanSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyPlanRecommit" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyPlanRecommit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WeeklyPlanNote_noteKey_weekStart_idx" ON "WeeklyPlanNote"("noteKey", "weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanNote_topicId_weekStart_noteKey_key" ON "WeeklyPlanNote"("topicId", "weekStart", "noteKey");

-- CreateIndex
CREATE INDEX "WeeklyPlanRecommit_userId_weekStart_idx" ON "WeeklyPlanRecommit"("userId", "weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanRecommit_topicId_weekStart_userId_key" ON "WeeklyPlanRecommit"("topicId", "weekStart", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyPlanSession_userId_weekStart_key" ON "WeeklyPlanSession"("userId", "weekStart");

-- AddForeignKey
ALTER TABLE "WeeklyPlanNote" ADD CONSTRAINT "WeeklyPlanNote_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WeeklyPlanTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanSession" ADD CONSTRAINT "WeeklyPlanSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanRecommit" ADD CONSTRAINT "WeeklyPlanRecommit_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WeeklyPlanTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyPlanRecommit" ADD CONSTRAINT "WeeklyPlanRecommit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
