-- Corte 14 del rediseño, parte 14b (D-C1, AT-13): Foxy propone un nivel por criterio de la rúbrica.
-- Aditiva: cada pedido congela la rúbrica por criterios de una actividad «con rúbrica», igual que ya congela
-- rubric_snapshot. Los trabajos anteriores y los de actividades sin rúbrica conservan NULL, y su instantánea
-- y su huella no cambian.
ALTER TABLE grading_ai_jobs ADD COLUMN criteria_snapshot jsonb;
