-- AlterTable: add name field to users
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "name" VARCHAR(200) NOT NULL DEFAULT '';
