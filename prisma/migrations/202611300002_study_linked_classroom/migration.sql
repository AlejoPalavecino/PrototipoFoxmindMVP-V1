-- B4 of the 2026-11-26 audit: the classroom a study folder is linked to becomes a column with a foreign key.
-- The study domain keeps writing state.fields.linkedClassroomId; a BEFORE trigger derives the column from it in the
-- same statement, so the two cannot drift, and the foreign key makes a link to a missing classroom impossible.
-- SQL readers (strategy sharing, file sources) read the column.
ALTER TABLE study_folders ADD COLUMN linked_classroom_id uuid;

-- Tolerant backfill: a malformed link, or one to a classroom that no longer exists, cannot satisfy the foreign key and
-- would make every later update of its folder fail. Clear it in the document first (the folder simply stops being
-- linked), then copy the remaining, valid links into the column.
UPDATE study_folders f SET state=jsonb_set(f.state,'{fields,linkedClassroomId}','null'::jsonb)
  WHERE jsonb_typeof(f.state #> '{fields,linkedClassroomId}') IS DISTINCT FROM 'null'
    AND f.state #> '{fields,linkedClassroomId}' IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM classrooms c WHERE c.id::text=lower(f.state #>> '{fields,linkedClassroomId}'));
UPDATE study_folders SET linked_classroom_id=(state #>> '{fields,linkedClassroomId}')::uuid
  WHERE jsonb_typeof(state #> '{fields,linkedClassroomId}')='string';

ALTER TABLE study_folders ADD CONSTRAINT study_folders_linked_classroom_fkey
  FOREIGN KEY (linked_classroom_id) REFERENCES classrooms(id) ON DELETE RESTRICT NOT VALID;
ALTER TABLE study_folders VALIDATE CONSTRAINT study_folders_linked_classroom_fkey;
CREATE INDEX IF NOT EXISTS study_folders_linked_classroom_idx ON study_folders(linked_classroom_id);

CREATE OR REPLACE FUNCTION sync_study_folder_linked_classroom() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE linked text := NEW.state #>> '{fields,linkedClassroomId}';
BEGIN
  IF linked IS NULL THEN NEW.linked_classroom_id := NULL;
  ELSIF linked !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'Study folder linked classroom is not a UUID' USING ERRCODE='23514';
  ELSE NEW.linked_classroom_id := linked::uuid;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS study_folder_linked_classroom ON study_folders;
CREATE TRIGGER study_folder_linked_classroom BEFORE INSERT OR UPDATE OF state, linked_classroom_id ON study_folders
  FOR EACH ROW EXECUTE FUNCTION sync_study_folder_linked_classroom();

CREATE OR REPLACE FUNCTION verify_study_strategy_audience() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM study_folders f
    JOIN classrooms c ON c.id=NEW.classroom_id AND c.archived_at IS NULL
    JOIN enrollments e ON e.classroom_id=c.id AND e.student_id=f.owner_id
    JOIN membership_periods p ON p.id=NEW.membership_period_id AND p.enrollment_id=e.id
      AND p.classroom_id=c.id AND p.ended_at IS NULL
    WHERE f.id=NEW.folder_id AND f.status='ACTIVE' AND f.linked_classroom_id=c.id
    FOR SHARE OF f,c,p
  ) THEN
    RAISE EXCEPTION 'Study strategy audience is not current' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS study_strategy_folder_change ON study_folders;
CREATE TRIGGER study_strategy_folder_change
  AFTER UPDATE OF state,status ON study_folders
  FOR EACH ROW WHEN (
    (OLD.status='ACTIVE' AND NEW.status<>'ACTIVE')
    OR OLD.linked_classroom_id IS DISTINCT FROM NEW.linked_classroom_id
  )
  EXECUTE FUNCTION revoke_study_strategy_on_folder_change();
