-- CreateEnum
CREATE TYPE "FileDeletionProvider" AS ENUM ('R2', 'LOCAL');

-- CreateEnum
CREATE TYPE "FileDeletionStatus" AS ENUM ('PENDING', 'DONE', 'FAILED');

-- AlterTable
ALTER TABLE "audit_logs" ADD COLUMN     "metadata" JSONB;

-- CreateTable
CREATE TABLE "pending_file_deletions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "storage_key" TEXT NOT NULL,
    "provider" "FileDeletionProvider" NOT NULL,
    "source_media_id" UUID NOT NULL,
    "status" "FileDeletionStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pending_file_deletions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pending_file_deletions_status_created_at_idx" ON "pending_file_deletions"("status", "created_at");

-- CreateIndex
CREATE INDEX "image_assignments_categoryId_assignedAt_id_idx" ON "image_assignments"("categoryId", "assignedAt" DESC, "id");

-- CreateIndex
CREATE INDEX "uploaded_images_categoryId_createdAt_id_idx" ON "uploaded_images"("categoryId", "createdAt" DESC, "id");

-- CreateIndex
CREATE INDEX "uploaded_images_categoryId_classification_id_createdAt_id_idx" ON "uploaded_images"("categoryId", "classification_id", "createdAt" DESC, "id");
