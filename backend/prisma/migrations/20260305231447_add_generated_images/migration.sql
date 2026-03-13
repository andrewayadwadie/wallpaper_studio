-- CreateEnum
CREATE TYPE "Provider" AS ENUM ('GEMINI', 'NANO_BANANA');

-- CreateTable
CREATE TABLE "generated_images" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL,
    "prompt" VARCHAR(500) NOT NULL,
    "style" VARCHAR(100) NOT NULL,
    "size" VARCHAR(50) NOT NULL,
    "provider" "Provider" NOT NULL,
    "cloudinaryUrl" TEXT NOT NULL,
    "cloudinaryId" TEXT NOT NULL,
    "aspectRatio" VARCHAR(10) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "generated_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "generated_images_userId_idx" ON "generated_images"("userId");

-- CreateIndex
CREATE INDEX "generated_images_createdAt_idx" ON "generated_images"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "generated_images" ADD CONSTRAINT "generated_images_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
