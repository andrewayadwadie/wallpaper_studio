-- Rename Cloudinary-specific columns to storage-agnostic names
ALTER TABLE "generated_images" RENAME COLUMN "cloudinaryUrl" TO "storage_url";
ALTER TABLE "generated_images" RENAME COLUMN "cloudinaryId" TO "storage_id";
