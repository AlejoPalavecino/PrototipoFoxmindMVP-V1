-- Corte 7 del rediseño, parte 7a.2: una actividad sin nota (AT-12) publica la devolución sin nota.
-- Aditiva: `ungraded` nace en falso y ninguna corrección existente cambia. La regla de publicación sigue exigiendo
-- una nota, salvo en una corrección sin nota, que nunca guarda nota, sugerencia ni nota a mano.
-- Al publicar, `ungraded` tiene que coincidir con «Cómo se corrige» de la actividad, que ya quedó fijo con la entrega.
-- El disparador sólo mira altas y cambios; nunca rechaza borrados (retención y borrado de cuenta).
ALTER TABLE "attempt_grades" ADD COLUMN "ungraded" boolean NOT NULL DEFAULT false;
ALTER TABLE "attempt_grades" DROP CONSTRAINT "grade_publication_check";
ALTER TABLE "attempt_grades" ADD CONSTRAINT "grade_publication_check"
  CHECK (is_published = (published_at IS NOT NULL) AND (NOT is_published OR final_grade IS NOT NULL OR ungraded)) NOT VALID;
ALTER TABLE "attempt_grades" VALIDATE CONSTRAINT "grade_publication_check";
ALTER TABLE "attempt_grades" ADD CONSTRAINT "ungraded_without_grade_check"
  CHECK (NOT ungraded OR (final_grade IS NULL AND final_grade_override IS NULL AND suggested_grade IS NULL)) NOT VALID;
ALTER TABLE "attempt_grades" VALIDATE CONSTRAINT "ungraded_without_grade_check";

CREATE FUNCTION ungraded_matches_activity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.is_published AND NEW.ungraded <> EXISTS (
    SELECT 1 FROM activities WHERE id = NEW.activity_id AND grading_mode = 'UNGRADED') THEN
    RAISE EXCEPTION 'ungraded feedback must match the activity grading mode' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ungraded_matches_activity BEFORE INSERT OR UPDATE OF is_published, ungraded ON attempt_grades
  FOR EACH ROW EXECUTE FUNCTION ungraded_matches_activity();
