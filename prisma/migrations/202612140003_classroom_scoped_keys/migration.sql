-- NB1 and NB2 of the 2026-12-13 audit: a row that names a classroom points only at items of that classroom.

-- NB1. Material and file already had single-column RESTRICT keys; the composite ones add the classroom.
ALTER TABLE foxy_publications
  ADD CONSTRAINT foxy_publications_material_classroom_fkey FOREIGN KEY (material_id, classroom_id)
    REFERENCES materials(id, classroom_id) ON DELETE RESTRICT ON UPDATE NO ACTION NOT VALID,
  ADD CONSTRAINT foxy_publications_file_classroom_fkey FOREIGN KEY (file_id, classroom_id)
    REFERENCES files(id, classroom_id) ON DELETE RESTRICT ON UPDATE NO ACTION NOT VALID;
ALTER TABLE foxy_publications VALIDATE CONSTRAINT foxy_publications_material_classroom_fkey;
ALTER TABLE foxy_publications VALIDATE CONSTRAINT foxy_publications_file_classroom_fkey;

-- NB1. Unit and topic stay soft references on purpose: a publication must not keep an otherwise unused topic or unit
-- from being removed (foxy-publication-repository.test.mjs). So instead of a key, the classroom is checked when the
-- reference is written; a later removal still leaves the reference behind, as before.
CREATE FUNCTION guard_foxy_publication_plan_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.unit_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM units WHERE id=NEW.unit_id AND classroom_id=NEW.classroom_id) THEN
    RAISE EXCEPTION 'publication unit outside its classroom' USING ERRCODE='23503';
  END IF;
  IF NEW.topic_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM topics WHERE id=NEW.topic_id AND unit_id=NEW.unit_id AND classroom_id=NEW.classroom_id) THEN
    RAISE EXCEPTION 'publication topic outside its unit or classroom' USING ERRCODE='23503';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER foxy_publication_plan_scope BEFORE INSERT OR UPDATE OF unit_id, topic_id, classroom_id ON foxy_publications
  FOR EACH ROW EXECUTE FUNCTION guard_foxy_publication_plan_scope();

-- NB2. Analysis reports: the enrollment and, for teacher writing, the membership period belong to the report's classroom.
CREATE UNIQUE INDEX membership_periods_id_enrollment_classroom_key ON membership_periods(id, enrollment_id, classroom_id);
ALTER TABLE student_ai_reports ADD CONSTRAINT student_ai_reports_enrollment_classroom_fkey FOREIGN KEY (enrollment_id, classroom_id)
  REFERENCES enrollments(id, classroom_id) ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID;
ALTER TABLE teacher_writing_reports
  ADD CONSTRAINT teacher_writing_reports_enrollment_classroom_fkey FOREIGN KEY (enrollment_id, classroom_id)
    REFERENCES enrollments(id, classroom_id) ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID,
  ADD CONSTRAINT teacher_writing_reports_period_classroom_fkey FOREIGN KEY (membership_period_id, enrollment_id, classroom_id)
    REFERENCES membership_periods(id, enrollment_id, classroom_id) ON DELETE NO ACTION ON UPDATE NO ACTION NOT VALID;
ALTER TABLE student_ai_reports VALIDATE CONSTRAINT student_ai_reports_enrollment_classroom_fkey;
ALTER TABLE teacher_writing_reports VALIDATE CONSTRAINT teacher_writing_reports_enrollment_classroom_fkey;
ALTER TABLE teacher_writing_reports VALIDATE CONSTRAINT teacher_writing_reports_period_classroom_fkey;
