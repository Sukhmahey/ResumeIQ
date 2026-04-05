-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "bullets" TEXT[],
ALTER COLUMN "description" DROP NOT NULL;
