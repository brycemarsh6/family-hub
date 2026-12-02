-- CreateTable
CREATE TABLE "TabletDashboardLayout" (
    "viewKey" TEXT NOT NULL,
    "personId" TEXT,
    "layout" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TabletDashboardLayout_pkey" PRIMARY KEY ("viewKey")
);

-- CreateIndex
CREATE UNIQUE INDEX "TabletDashboardLayout_personId_key" ON "TabletDashboardLayout"("personId");

-- AddForeignKey
ALTER TABLE "TabletDashboardLayout" ADD CONSTRAINT "TabletDashboardLayout_personId_fkey" FOREIGN KEY ("personId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

