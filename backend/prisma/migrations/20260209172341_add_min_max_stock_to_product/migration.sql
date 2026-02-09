-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "maxStockLevel" INTEGER,
ADD COLUMN     "minStockLevel" INTEGER NOT NULL DEFAULT 0;
