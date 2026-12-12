-- Corte 5 del rediseño, parte 5e.2: una respuesta del muro puede contestar a otra respuesta del mismo hilo.
-- Aditiva: la columna nace vacía y nada de lo existente cambia. La clave foránea compuesta (respuesta, publicación)
-- impide apuntar a una respuesta de otro hilo aunque se escriba directo en la base.
CREATE UNIQUE INDEX "wall_replies_id_post_id_key" ON "wall_replies"("id", "post_id");
ALTER TABLE "wall_replies" ADD COLUMN "reply_to_id" uuid;
CREATE INDEX "wall_replies_reply_to_id_post_id_idx" ON "wall_replies"("reply_to_id", "post_id");
ALTER TABLE "wall_replies" ADD CONSTRAINT "wall_replies_reply_to_id_post_id_fkey" FOREIGN KEY ("reply_to_id", "post_id")
  REFERENCES "wall_replies"("id", "post_id") ON DELETE RESTRICT ON UPDATE NO ACTION;
