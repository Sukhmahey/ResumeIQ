-- AlterTable
ALTER TABLE "Profile" ADD COLUMN "city" TEXT;
ALTER TABLE "Profile" ADD COLUMN "province" TEXT;
ALTER TABLE "Profile" ADD COLUMN "country" TEXT;

-- Migrate existing data
UPDATE "Profile" SET "city" = "location" WHERE "location" IS NOT NULL;

-- Drop old column
ALTER TABLE "Profile" DROP COLUMN "location";
