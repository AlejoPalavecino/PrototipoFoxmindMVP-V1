-- Corte 5 del rediseño, parte 5e.1 (AU-7): el docente fija una publicación del muro.
-- Aditiva: la columna nace vacía y nada de lo existente cambia. El índice único parcial asegura una sola publicación
-- fijada por aula aunque se escriba directo en la base; fijar otra primero desfija la anterior.
ALTER TABLE wall_posts ADD COLUMN pinned_at timestamptz(6);
CREATE UNIQUE INDEX wall_posts_one_pinned ON wall_posts(classroom_id) WHERE pinned_at IS NOT NULL;
