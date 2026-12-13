-- DropForeignKey
ALTER TABLE "Analysis" DROP CONSTRAINT "Analysis_userId_fkey";

-- DropForeignKey
ALTER TABLE "SavedJob" DROP CONSTRAINT "SavedJob_userId_fkey";

-- DropTable
DROP TABLE "Analysis";

-- DropTable
DROP TABLE "SavedJob";

-- DropTable
DROP TABLE "JobSearchCache";
