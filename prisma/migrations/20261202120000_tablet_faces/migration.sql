-- AlterTable
ALTER TABLE "TabletSettings" ADD COLUMN     "hiddenFaceIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
