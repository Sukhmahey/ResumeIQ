ALTER TABLE "Theme"
ADD COLUMN "blockEntryIds" JSONB NOT NULL DEFAULT '{}'::jsonb;
