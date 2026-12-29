-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT false;

-- Portfolios that already have a public URL stay public, so shared links keep working.
UPDATE "User" SET "isPublic" = true WHERE "publicSlug" IS NOT NULL;
