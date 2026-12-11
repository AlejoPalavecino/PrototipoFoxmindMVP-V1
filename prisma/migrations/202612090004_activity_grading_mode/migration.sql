-- Corte 7 del rediseño, parte 7a.1: «Cómo se corrige» (AT-12), con rúbrica, con nota o sin nota.
-- Aditiva: la columna nace con nota y las actividades que ya tienen rúbrica pasan a «con rúbrica».
-- Desde la primera entrega queda fijo: el disparador lo impide aunque se escriba directo en la base.
-- Sólo rechaza cambiar el modo; nunca rechaza borrados, así que no interfiere con la retención ni con el borrado de cuenta.
CREATE TYPE "GradingMode" AS ENUM ('RUBRIC', 'GRADE', 'UNGRADED');
ALTER TABLE "activities" ADD COLUMN "grading_mode" "GradingMode" NOT NULL DEFAULT 'GRADE';
UPDATE "activities" SET "grading_mode" = 'RUBRIC' WHERE jsonb_array_length("evaluation_rubric") > 0;

CREATE FUNCTION preserve_grading_mode_after_submission() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM attempts WHERE activity_id = NEW.id AND status = 'SUBMITTED') THEN
    RAISE EXCEPTION 'grading mode is fixed after the first submission' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER preserve_grading_mode_after_submission BEFORE UPDATE OF grading_mode ON activities
  FOR EACH ROW WHEN (OLD.grading_mode IS DISTINCT FROM NEW.grading_mode) EXECUTE FUNCTION preserve_grading_mode_after_submission();
