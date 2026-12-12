-- Corte 5 del rediseño, parte 5d.1 (AU-5): un material se relaciona con otros temas del plan, además de su tema de origen.
-- Aditiva: la tabla nace vacía y nada de lo existente cambia. El tema de origen sigue en materials.topic_id; esta tabla
-- guarda sólo los temas relacionados, de cualquier unidad del aula. Las claves compuestas impiden relacionar un material
-- con un tema de otra aula.
CREATE TABLE material_topics (
  material_id uuid NOT NULL,
  topic_id uuid NOT NULL,
  unit_id uuid NOT NULL,
  classroom_id uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  PRIMARY KEY (material_id, topic_id),
  FOREIGN KEY (material_id, classroom_id) REFERENCES materials(id, classroom_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  FOREIGN KEY (topic_id, unit_id, classroom_id) REFERENCES topics(id, unit_id, classroom_id) ON DELETE RESTRICT ON UPDATE NO ACTION
);
CREATE INDEX material_topics_topic_id_idx ON material_topics(topic_id);
CREATE INDEX material_topics_classroom_id_idx ON material_topics(classroom_id);
