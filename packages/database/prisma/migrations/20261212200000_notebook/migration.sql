-- CreateTable
CREATE TABLE "notebook_entries" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "term" VARCHAR(120) NOT NULL,
    "term_key" VARCHAR(120) NOT NULL,
    "meaning" VARCHAR(500) NOT NULL,
    "example" VARCHAR(500),
    "note" VARCHAR(1000),
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "word_id" UUID,
    "status" "StudentWordStatus" NOT NULL DEFAULT 'NEW',
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "interval_days" INTEGER NOT NULL DEFAULT 0,
    "ease_factor" DECIMAL(4,2) NOT NULL DEFAULT 2.5,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "last_reviewed_at" TIMESTAMPTZ(6),
    "next_review_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "notebook_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notebook_entries_user_id_next_review_at_idx" ON "notebook_entries"("user_id", "next_review_at");

-- CreateIndex
CREATE INDEX "notebook_entries_user_id_created_at_idx" ON "notebook_entries"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "notebook_entries_tags_idx" ON "notebook_entries" USING GIN ("tags");

-- CreateIndex
CREATE UNIQUE INDEX "notebook_entries_user_id_term_key_key" ON "notebook_entries"("user_id", "term_key");

-- AddForeignKey
ALTER TABLE "notebook_entries" ADD CONSTRAINT "notebook_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_entries" ADD CONSTRAINT "notebook_entries_word_id_fkey" FOREIGN KEY ("word_id") REFERENCES "vocabulary_words"("id") ON DELETE SET NULL ON UPDATE CASCADE;

