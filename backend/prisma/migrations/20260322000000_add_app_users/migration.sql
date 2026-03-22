-- CreateEnum
CREATE TYPE "AppUserType" AS ENUM ('GUEST', 'PREMIUM');

-- CreateTable
CREATE TABLE "app_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "app_id" UUID NOT NULL,
    "name" VARCHAR(100),
    "email" VARCHAR(255),
    "device_id" VARCHAR(255) NOT NULL,
    "user_type" "AppUserType" NOT NULL DEFAULT 'GUEST',
    "token_hash" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_users_token_hash_key" ON "app_users"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "app_users_app_id_device_id_key" ON "app_users"("app_id", "device_id");

-- AddForeignKey
ALTER TABLE "app_users" ADD CONSTRAINT "app_users_app_id_fkey" FOREIGN KEY ("app_id") REFERENCES "apps"("id") ON DELETE CASCADE ON UPDATE CASCADE;
