-- NS2 of the 2026-12-13 audit: expired reservations stay at FoxMind's expense; the daily check records that exposure.
ALTER TABLE ai_monthly_integrity_checks
  ADD COLUMN expired_operations INTEGER NOT NULL DEFAULT 0 CHECK (expired_operations >= 0),
  ADD COLUMN expired_exposure_microusd BIGINT NOT NULL DEFAULT 0 CHECK (expired_exposure_microusd >= 0);
