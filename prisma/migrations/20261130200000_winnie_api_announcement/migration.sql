-- CreateTable
CREATE TABLE "WinnieApiAnnouncement" (
    "id" TEXT NOT NULL,
    "followsId" TEXT NOT NULL,
    "endpoints" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WinnieApiAnnouncement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WinnieApiAnnouncement_followsId_key" ON "WinnieApiAnnouncement"("followsId");

