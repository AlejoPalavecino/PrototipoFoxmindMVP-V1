-- Corte 12, parte 12b (AG-1): siete tipos de evento. Sólo amplía la lista; no reescribe filas.
-- ACTIVITY conserva su valor y pasa a llamarse «Tarea» en la presentación.
ALTER TABLE agenda_events DROP CONSTRAINT agenda_events_category_check;
ALTER TABLE agenda_events ADD CONSTRAINT agenda_events_category_check CHECK
  (category IN ('CLASS','MEETING','ACTIVITY','EVALUATION','STUDY','REMINDER','OTHER')) NOT VALID;
ALTER TABLE agenda_events VALIDATE CONSTRAINT agenda_events_category_check;
