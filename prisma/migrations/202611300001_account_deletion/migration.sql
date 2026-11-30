-- Account deletion (S8 of the 2026-11-26 audit, C), approved 2026-11-30 and kept behind a disabled flag.
-- A request sets deletion_requested_at and starts 14 days of grace; the purge sets deleted_at once it anonymized the
-- account. The cancel link is an account token of its own purpose. Additive only: existing rows keep NULL.
ALTER TYPE "TokenPurpose" ADD VALUE IF NOT EXISTS 'ACCOUNT_DELETION_CANCEL';
ALTER TABLE users ADD COLUMN deletion_requested_at timestamptz(6), ADD COLUMN deleted_at timestamptz(6);
-- NOT VALID then VALIDATE: the rule for new CHECKs (B10), even though every existing row trivially passes.
ALTER TABLE users ADD CONSTRAINT users_deletion_order_check
  CHECK (deleted_at IS NULL OR (deletion_requested_at IS NOT NULL AND deleted_at >= deletion_requested_at)) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT users_deletion_order_check;
CREATE INDEX users_deletion_due_idx ON users(deletion_requested_at) WHERE deletion_requested_at IS NOT NULL AND deleted_at IS NULL;
