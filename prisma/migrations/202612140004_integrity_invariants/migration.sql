-- NB3 and NB6 of the 2026-12-13 audit.

-- NB3. The Foxy purge deletes resources, conversations and chat attachments. Each delete checks its RESTRICT children,
-- and without an index on the child key that check reads the whole child table.
CREATE INDEX foxy_publications_resource_owner_idx ON foxy_publications(resource_id, owner_id);
CREATE INDEX foxy_resource_requests_resource_owner_idx ON foxy_resource_requests(resource_id, owner_id);
CREATE INDEX foxy_conversation_requests_conversation_owner_idx ON foxy_conversation_requests(conversation_id, owner_id);
CREATE INDEX foxy_visual_assets_conversation_owner_idx ON foxy_visual_assets(conversation_id, owner_id);
CREATE INDEX foxy_chat_attachment_links_attachment_owner_idx ON foxy_chat_attachment_links(attachment_id, owner_id);

-- NB6. Four states the code already avoids; the database now refuses them too.
-- Chosen weekdays are compared as a set; a CHECK cannot hold a subquery, so the count lives in an immutable function.
CREATE FUNCTION foxmind_smallint_array_is_distinct(days smallint[]) RETURNS boolean LANGUAGE sql IMMUTABLE STRICT
  RETURN cardinality(days) = (SELECT count(DISTINCT d) FROM unnest(days) AS d);

ALTER TABLE wall_replies ADD CONSTRAINT wall_replies_not_self CHECK (reply_to_id IS NULL OR reply_to_id <> id) NOT VALID;
ALTER TABLE wall_posts ADD CONSTRAINT wall_posts_pinned_not_removed CHECK (pinned_at IS NULL OR removed_at IS NULL) NOT VALID;
ALTER TABLE agenda_events ADD CONSTRAINT agenda_events_repeat_weekdays_distinct
  CHECK (repeat_weekdays IS NULL OR foxmind_smallint_array_is_distinct(repeat_weekdays)) NOT VALID;
-- A published activity graded with a rubric has one (AT-12); drafts and withdrawn ones follow the authoring rule, as today.
ALTER TABLE activities ADD CONSTRAINT activities_rubric_required
  CHECK (grading_mode <> 'RUBRIC' OR status <> 'PUBLISHED' OR jsonb_array_length(evaluation_rubric) > 0) NOT VALID;

ALTER TABLE wall_replies VALIDATE CONSTRAINT wall_replies_not_self;
ALTER TABLE wall_posts VALIDATE CONSTRAINT wall_posts_pinned_not_removed;
ALTER TABLE agenda_events VALIDATE CONSTRAINT agenda_events_repeat_weekdays_distinct;
ALTER TABLE activities VALIDATE CONSTRAINT activities_rubric_required;
