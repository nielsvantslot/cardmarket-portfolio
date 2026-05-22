-- DropIndex
DROP INDEX "PortfolioSnapshot_userId_createdAt_desc_idx";

-- AlterTable
ALTER TABLE "PortfolioCard" ADD COLUMN     "gradingCompany" TEXT,
ADD COLUMN     "gradingGrade" TEXT;
