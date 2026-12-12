-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "BookCategory" ADD VALUE 'STUDENT_BOOK_ANSWERS';
ALTER TYPE "BookCategory" ADD VALUE 'WORKBOOK_ANSWERS';

-- AlterTable
ALTER TABLE "books" ADD COLUMN     "page_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "book_pages" (
    "book_id" UUID NOT NULL,
    "page_number" INTEGER NOT NULL,
    "mime" VARCHAR(20) NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "bytes" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "book_pages_pkey" PRIMARY KEY ("book_id","page_number")
);

-- AddForeignKey
ALTER TABLE "book_pages" ADD CONSTRAINT "book_pages_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;
