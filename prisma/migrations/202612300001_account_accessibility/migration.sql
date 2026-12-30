-- Preferencias de accesibilidad de la cuenta (issue #235, etapa 1). NULL: la persona todavía no eligió, y entonces puede
-- adoptar lo que eligió en el navegador antes de entrar. Con valor, van todas las preferencias del catálogo y ninguna otra.
ALTER TABLE "users" ADD COLUMN "accessibility" JSONB;
ALTER TABLE "users" ADD CONSTRAINT "users_accessibility_check" CHECK ("accessibility" IS NULL OR (
  jsonb_typeof("accessibility") = 'object'
  AND "accessibility" ?& ARRAY['textSize', 'contrast', 'font', 'spacing', 'motion', 'readingSpeed']
  AND "accessibility" - ARRAY['textSize', 'contrast', 'font', 'spacing', 'motion', 'readingSpeed'] = '{}'::jsonb
  AND "accessibility"->'textSize' IN ('"100"', '"115"', '"130"', '"150"')
  AND "accessibility"->'contrast' IN ('"auto"', '"normal"', '"high"')
  AND "accessibility"->'font' IN ('"default"', '"legible"', '"dyslexia"')
  AND "accessibility"->'spacing' IN ('"normal"', '"wide"')
  AND "accessibility"->'motion' IN ('"auto"', '"reduced"')
  AND "accessibility"->'readingSpeed' IN ('"1"', '"0.75"', '"1.25"', '"1.5"')
));
