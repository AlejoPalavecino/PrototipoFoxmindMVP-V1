-- Corte 12, parte 12c (AG-2): el rojo en la paleta de los eventos. Sólo amplía la lista; no reescribe filas.
ALTER TABLE agenda_events DROP CONSTRAINT agenda_event_color;
ALTER TABLE agenda_events ADD CONSTRAINT agenda_event_color CHECK
  (color IS NULL OR color IN ('BLUE','GREEN','YELLOW','ORANGE','RED','PINK','PURPLE','GRAPHITE')) NOT VALID;
ALTER TABLE agenda_events VALIDATE CONSTRAINT agenda_event_color;
