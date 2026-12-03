-- F2 / D5 of docs/product/foxy-estudio-herramientas-propuesta.md: the student's consent to share the state of the
-- study folder's topics with the teacher of the linked classroom. One row per folder while the consent stands.
-- The shared data itself is never copied: the teacher's reader computes it from the folder at read time and only
-- while this row, the folder link and the membership period are current. Withdrawing deletes the row.
CREATE TABLE study_progress_shares (
  folder_id uuid PRIMARY KEY REFERENCES study_folders(id) ON DELETE RESTRICT,
  classroom_id uuid NOT NULL REFERENCES classrooms(id) ON DELETE RESTRICT,
  membership_period_id uuid NOT NULL REFERENCES membership_periods(id) ON DELETE RESTRICT,
  -- D5.2a: «Tengo 13 años o más», declared by the student, stored with the consent version and the date.
  age_confirmed boolean NOT NULL CHECK (age_confirmed),
  consent_version text NOT NULL CHECK (consent_version ~ '^study-sharing-v[0-9]+$'),
  consented_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX study_progress_shares_by_audience ON study_progress_shares(classroom_id, membership_period_id);
CREATE INDEX study_progress_shares_by_period ON study_progress_shares(membership_period_id);

CREATE FUNCTION verify_study_progress_share_audience() RETURNS trigger LANGUAGE plpgsql AS $$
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
    RAISE EXCEPTION 'Study progress share audience is not current' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER study_progress_share_current_audience
  BEFORE INSERT OR UPDATE ON study_progress_shares
  FOR EACH ROW EXECUTE FUNCTION verify_study_progress_share_audience();

-- The consent ends with the folder link, with the folder leaving ACTIVE, with the classroom archive and with the
-- membership period: the proposal asks to delete what is shared when permission is withdrawn or the student leaves.
CREATE FUNCTION revoke_study_progress_share_on_folder_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM study_progress_shares WHERE folder_id=NEW.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER study_progress_share_folder_change
  AFTER UPDATE OF state,status ON study_folders
  FOR EACH ROW WHEN (
    (OLD.status='ACTIVE' AND NEW.status<>'ACTIVE')
    OR OLD.linked_classroom_id IS DISTINCT FROM NEW.linked_classroom_id
  )
  EXECUTE FUNCTION revoke_study_progress_share_on_folder_change();

CREATE FUNCTION revoke_study_progress_shares_on_classroom_archive() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM study_progress_shares WHERE classroom_id=NEW.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER study_progress_share_classroom_archive
  AFTER UPDATE OF archived_at ON classrooms
  FOR EACH ROW WHEN (OLD.archived_at IS NULL AND NEW.archived_at IS NOT NULL)
  EXECUTE FUNCTION revoke_study_progress_shares_on_classroom_archive();

CREATE FUNCTION revoke_study_progress_shares_on_membership_end() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM study_progress_shares WHERE membership_period_id=NEW.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER study_progress_share_membership_end
  AFTER UPDATE OF ended_at ON membership_periods
  FOR EACH ROW WHEN (OLD.ended_at IS NULL AND NEW.ended_at IS NOT NULL)
  EXECUTE FUNCTION revoke_study_progress_shares_on_membership_end();
