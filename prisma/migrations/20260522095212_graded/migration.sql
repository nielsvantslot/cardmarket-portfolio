/*
  Warnings:

  - A unique constraint covering the columns `[userId,cardId,gradingKey]` on the table `PortfolioCard` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "PortfolioCard_userId_cardId_key";

-- AlterTable
ALTER TABLE "PortfolioCard" ADD COLUMN     "gradingKey" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "manualPriceOverride" DOUBLE PRECISION;

-- CreateIndex
CREATE UNIQUE INDEX "PortfolioCard_userId_cardId_gradingKey_key" ON "PortfolioCard"("userId", "cardId", "gradingKey");
