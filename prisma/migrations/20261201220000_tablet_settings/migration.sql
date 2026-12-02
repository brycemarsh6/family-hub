-- CreateTable
CREATE TABLE "TabletSettings" (
    "id" TEXT NOT NULL DEFAULT 'household',
    "customizeNeedsPin" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "TabletSettings_pkey" PRIMARY KEY ("id")
);
