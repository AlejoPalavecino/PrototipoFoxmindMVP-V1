-- Mi estudio usa un modelo para el chat y otro para las creaciones. `study_chat` es una entrada opcional de la política:
-- sin ella, el chat usa el perfil `study`, como hasta ahora. Las políticas y los trabajos guardados siguen siendo válidos.
CREATE OR REPLACE FUNCTION foxmind_valid_ai_profiles(p jsonb) RETURNS boolean LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE task text;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'object' OR p - ARRAY['curriculum','activities','analysis','grading','foxy','study','study_chat'] <> '{}'::jsonb THEN RETURN false; END IF;
  FOREACH task IN ARRAY ARRAY['curriculum','activities','analysis','grading','foxy','study'] LOOP
    IF NOT foxmind_valid_ai_execution(p->task,task) THEN RETURN false; END IF;
  END LOOP;
  IF p ? 'study_chat' AND NOT foxmind_valid_ai_execution(p->'study_chat','study') THEN RETURN false; END IF;
  RETURN true;
END $$;

-- Igual que la versión de 202611160001, salvo que un trabajo de Mi estudio puede llevar también el perfil del chat.
CREATE OR REPLACE FUNCTION foxmind_ai_job_profile_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE policy ai_execution_policy;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.execution_profile IS DISTINCT FROM NEW.execution_profile THEN
      RAISE EXCEPTION 'AI_EXECUTION_PROFILE_IMMUTABLE' USING ERRCODE='23514';
    END IF;
    IF NEW.execution_profile IS NOT NULL AND current_setting('application_name',true) IS DISTINCT FROM 'foxmind-api-ai-execution-v1' THEN
      RAISE EXCEPTION 'AI_EXECUTOR_VERSION_REQUIRED' USING ERRCODE='23514';
    END IF;
    IF NEW.execution_profile IS NULL AND NEW.state IN ('QUEUED','RUNNING') AND OLD.state NOT IN ('QUEUED','RUNNING') THEN
      PERFORM pg_advisory_xact_lock(78123003);
      IF EXISTS(SELECT 1 FROM ai_execution_policy WHERE singleton) THEN
        RAISE EXCEPTION 'AI_LEGACY_PENDING' USING ERRCODE='23514';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  PERFORM pg_advisory_xact_lock(78123003);
  SELECT * INTO policy FROM ai_execution_policy WHERE singleton;
  IF FOUND THEN
    IF NEW.execution_profile IS NULL THEN
      RAISE EXCEPTION 'AI_LEGACY_PENDING' USING ERRCODE='23514';
    ELSE
      IF current_setting('application_name',true) IS DISTINCT FROM 'foxmind-api-ai-execution-v1' THEN
        RAISE EXCEPTION 'AI_EXECUTOR_VERSION_REQUIRED' USING ERRCODE='23514';
      END IF;
      IF NEW.execution_profile IS DISTINCT FROM policy.active_profiles->TG_ARGV[0]
        AND NOT (TG_ARGV[0] = 'study' AND policy.active_profiles ? 'study_chat'
          AND NEW.execution_profile IS NOT DISTINCT FROM policy.active_profiles->'study_chat') THEN
        RAISE EXCEPTION 'AI_EXECUTION_PROFILE_CONFLICT' USING ERRCODE='23514';
      END IF;
      IF NEW.execution_profile IS DISTINCT FROM policy.baseline_profiles->TG_ARGV[0] AND foxmind_ai_legacy_pending() THEN
        RAISE EXCEPTION 'AI_LEGACY_PENDING' USING ERRCODE='23514';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
