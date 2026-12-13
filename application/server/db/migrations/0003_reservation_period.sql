-- Період резервування: читач бронює книгу на цілі дні «з … по …».
-- Наявним резервуванням (створеним до календаря) період ставимо від дня створення на 14 днів,
-- тому колонки спершу додаються без NOT NULL, заповнюються, і лише потім стають обов'язковими.
ALTER TABLE "reservations" ADD COLUMN "start_date" date;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "end_date" date;--> statement-breakpoint
UPDATE "reservations"
SET "start_date" = ("created_at" AT TIME ZONE 'Europe/Kyiv')::date,
    "end_date" = ("created_at" AT TIME ZONE 'Europe/Kyiv')::date + 13;--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "start_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "end_date" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "reservations_book_period_idx" ON "reservations" USING btree ("book_id","start_date","end_date");--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_period_check" CHECK ("reservations"."end_date" >= "reservations"."start_date");
