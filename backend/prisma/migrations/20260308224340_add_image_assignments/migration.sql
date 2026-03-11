-- CreateTable
CREATE TABLE "apps" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "apps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "appId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "image_assignments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "unsplashId" VARCHAR(50) NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "thumbUrl" TEXT NOT NULL,
    "photographerName" VARCHAR(200) NOT NULL,
    "photographerUrl" TEXT NOT NULL,
    "description" VARCHAR(1000),
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "isTopRated" BOOLEAN NOT NULL DEFAULT false,
    "categoryId" UUID NOT NULL,
    "assignedById" UUID NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "image_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "apps_name_idx" ON "apps"("name");

-- CreateIndex
CREATE INDEX "categories_appId_idx" ON "categories"("appId");

-- CreateIndex
CREATE INDEX "image_assignments_categoryId_idx" ON "image_assignments"("categoryId");

-- CreateIndex
CREATE INDEX "image_assignments_isTopRated_idx" ON "image_assignments"("isTopRated");

-- CreateIndex
CREATE INDEX "image_assignments_assignedAt_idx" ON "image_assignments"("assignedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "image_assignments_unsplashId_categoryId_key" ON "image_assignments"("unsplashId", "categoryId");

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_appId_fkey" FOREIGN KEY ("appId") REFERENCES "apps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_assignments" ADD CONSTRAINT "image_assignments_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_assignments" ADD CONSTRAINT "image_assignments_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
