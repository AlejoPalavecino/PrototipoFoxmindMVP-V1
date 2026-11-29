-- S8, second slice (2026-11-29 audit follow-up): the idempotency records of curriculum extractions and activity
-- generations get a creation time so retention can drop them after 90 days, like Foxy's. now() is stable, so
-- PostgreSQL stores it as the column default without rewriting the table. Existing rows take the migration time.
ALTER TABLE classroom_ai_requests ADD COLUMN created_at timestamptz(6) NOT NULL DEFAULT now();
ALTER TABLE activity_ai_requests ADD COLUMN created_at timestamptz(6) NOT NULL DEFAULT now();
