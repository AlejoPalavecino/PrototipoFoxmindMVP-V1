-- Corte 12, parte 12d (AG-3): de lunes a viernes, el enésimo día de la semana de cada mes y días a elección.
-- Sólo amplía las listas y agrega una columna vacía; no reescribe filas ni cambia fechas de las series existentes.
-- Los topes de la base son de respaldo: el dominio limita cada serie a 53 fechas que empiezan en el inicio.
ALTER TABLE agenda_events ADD COLUMN repeat_weekdays smallint[];
ALTER TABLE agenda_events DROP CONSTRAINT agenda_events_repeat_kind_check;
ALTER TABLE agenda_events ADD CONSTRAINT agenda_events_repeat_kind_check
  CHECK (repeat_kind IN ('NONE', 'DAILY', 'WEEKLY', 'MONTHLY', 'WEEKDAYS', 'MONTHLY_WEEKDAY', 'CUSTOM')) NOT VALID;
ALTER TABLE agenda_events VALIDATE CONSTRAINT agenda_events_repeat_kind_check;
ALTER TABLE agenda_events DROP CONSTRAINT agenda_event_repeat;
ALTER TABLE agenda_events ADD CONSTRAINT agenda_event_repeat CHECK (
  ((repeat_kind = 'CUSTOM') = (repeat_weekdays IS NOT NULL))
  AND (repeat_weekdays IS NULL OR (cardinality(repeat_weekdays) BETWEEN 1 AND 7
    AND repeat_weekdays <@ ARRAY[1,2,3,4,5,6,7]::smallint[]))
  AND ((repeat_kind = 'NONE' AND repeat_until IS NULL)
  OR (repeat_kind = 'DAILY' AND repeat_until IS NOT NULL
    AND repeat_until >= start_date AND repeat_until - start_date < 53)
  OR (repeat_kind = 'WEEKLY' AND repeat_until IS NOT NULL
    AND repeat_until >= start_date AND repeat_until - start_date < 371)
  OR (repeat_kind = 'MONTHLY' AND repeat_until IS NOT NULL
    AND repeat_until >= start_date AND repeat_until < start_date + INTERVAL '8 years')
  OR (repeat_kind = 'WEEKDAYS' AND repeat_until IS NOT NULL
    AND repeat_until >= start_date AND repeat_until - start_date < 77)
  OR (repeat_kind = 'MONTHLY_WEEKDAY' AND repeat_until IS NOT NULL
    AND repeat_until >= start_date AND repeat_until < start_date + INTERVAL '5 years')
  OR (repeat_kind = 'CUSTOM' AND repeat_until IS NOT NULL
    AND repeat_until >= start_date AND repeat_until - start_date < 371))
) NOT VALID;
ALTER TABLE agenda_events VALIDATE CONSTRAINT agenda_event_repeat;
