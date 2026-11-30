-- Quick Lists L1: two new tables, QuickList and QuickListItem. Additive only:
-- nothing here alters or drops an existing table.

-- CreateTable
CREATE TABLE "QuickList" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuickList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuickListItem" (
    "id" TEXT NOT NULL,
    "listId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "note" TEXT,
    "checkedAt" TIMESTAMP(3),
    "checkedById" TEXT,
    "sortOrder" INTEGER NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuickListItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuickList_createdById_idx" ON "QuickList"("createdById");

-- CreateIndex
CREATE INDEX "QuickListItem_listId_idx" ON "QuickListItem"("listId");

-- AddForeignKey
ALTER TABLE "QuickList" ADD CONSTRAINT "QuickList_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuickListItem" ADD CONSTRAINT "QuickListItem_listId_fkey" FOREIGN KEY ("listId") REFERENCES "QuickList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuickListItem" ADD CONSTRAINT "QuickListItem_checkedById_fkey" FOREIGN KEY ("checkedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuickListItem" ADD CONSTRAINT "QuickListItem_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

