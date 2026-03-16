-- CreateEnum
CREATE TYPE "CategoryType" AS ENUM ('IMAGES', 'VIDEOS', 'IMAGE_CLASSIFICATION');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO');

-- AlterTable
ALTER TABLE "apps" ADD COLUMN     "about" TEXT,
ADD COLUMN     "android_share_link" TEXT,
ADD COLUMN     "contact_email" VARCHAR(255),
ADD COLUMN     "iphone_share_link" TEXT,
ADD COLUMN     "privacy_policy" TEXT,
ADD COLUMN     "terms_of_use" TEXT;

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "type" "CategoryType" NOT NULL DEFAULT 'IMAGES';

-- AlterTable
ALTER TABLE "uploaded_images" ADD COLUMN     "classification_id" UUID,
ADD COLUMN     "media_type" "MediaType" NOT NULL DEFAULT 'IMAGE';

-- CreateTable
CREATE TABLE "classifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) NOT NULL,
    "thumbnail_url" TEXT NOT NULL,
    "category_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "classifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "classifications_category_id_idx" ON "classifications"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "classifications_name_category_id_key" ON "classifications"("name", "category_id");

-- CreateIndex
CREATE INDEX "uploaded_images_classification_id_idx" ON "uploaded_images"("classification_id");

-- AddForeignKey
ALTER TABLE "uploaded_images" ADD CONSTRAINT "uploaded_images_classification_id_fkey" FOREIGN KEY ("classification_id") REFERENCES "classifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classifications" ADD CONSTRAINT "classifications_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
