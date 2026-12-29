import assert from 'node:assert/strict';
import test from 'node:test';
import { readTeacherLessonPhase, readTeacherRubric, teacherTextSections, writeTeacherRubric } from './teacher-planning-model.ts';
import { consignaDelPlan, esPlanDeClase, objetivoDelRecurso } from './plan-para-alumnos.ts';

test('the rubric editor retains the objective, weights, levels and edited evidence', () => {
  const generated = [
    '## Objetivo', 'Distinguir metafase y anafase.', '',
    '## Representación (60 %)', '- **Logrado:** Dibuja ambas fases.', '- **En proceso**: Confunde las fases.', '', '---', '',
    '## Argumentación (40 %)', '- **Logrado**: Explica los dos dibujos.', '- **En proceso:** Describe un dibujo.',
  ].join('\n');
  const parsed = readTeacherRubric(generated);
  assert.equal(parsed.introduction, '## Objetivo\n\nDistinguir metafase y anafase.');
  assert.equal(parsed.criteria[0].title, 'Representación (60 %)');
  assert.equal(parsed.criteria[1].levels[1].label, 'En proceso');
  parsed.criteria[1].levels[1].description = 'Describe sólo el dibujo de metafase.';
  assert.deepEqual(readTeacherRubric(writeTeacherRubric(parsed)), parsed);
});

test('lesson minutes remain visible for headings with a phase subtitle', () => {
  assert.deepEqual(readTeacherLessonPhase('Inicio · 5 minutos'), { title: 'Inicio', minutes: '5 minutos' });
  assert.deepEqual(readTeacherLessonPhase('Desarrollo (18 minutos): Modelado y práctica'), { title: 'Desarrollo · Modelado y práctica', minutes: '18 minutos' });
  assert.equal(readTeacherLessonPhase('Materiales necesarios'), undefined);
});

test('free-form resources use the editor fallback rather than dropping unmatched content', () => {
  assert.equal(readTeacherRubric('## Criterio\n- Logrado: correcto\nNota libre'), undefined);
  assert.deepEqual(teacherTextSections('Objetivo\n\n## Inicio · 5 minutos\nPreguntá por las fases.\n\n## Cierre · 3 minutos\nEntregan una respuesta.').map(section => section.heading),
    ['', 'Inicio · 5 minutos', 'Cierre · 3 minutos']);
});

// La consigna que ve el alumno sale sólo de lo rotulado para el grupo. Los rótulos son los de planes reales, con textos sintéticos.
const plan = [
  '### Objetivo de aprendizaje', 'Diferenciar **población** y comunidad.', '',
  '### Conocimientos previos', 'Noción de ser vivo.', '', '### Materiales necesarios', '- Ficha impresa.', '', '---', '',
  '### Inicio · 15 minutos', '',
  '- **Qué hace el grupo:** Observa la lista y la clasifica en el cuaderno.',
  '- **Cómo interviene el docente:** Presenta la laguna. Pregunta: *¿qué tiene vida?*', '', '---', '',
  '### Desarrollo · 50 minutos', '',
  '- **Explicación y modelado (15 minutos):** ', '  El docente define los componentes:', '  1. *Individuo:* una única tararira.', '',
  '- **Trabajo individual del estudiante (25 minutos):** ', '  Recibe una ficha. ', '  Las consignas son:', '  1. Listar tres componentes.', '  2. Justificar el nivel.', '',
  '- **Comprobación formativa y monitoreo:** ', '  El docente circula por los bancos.', '',
  '- **Dificultad prevista y ajuste (10 minutos):**', '  - *Ajuste:* misma especie = población.', '',
  '* **Trabajo en parejas (15 minutos):**', '  * **Qué hace el grupo:** Ordenan las tarjetas.', '  * **Intervención docente:** Verifica el vocabulario.', '',
  '### Cierre · 15 minutos', '',
  '* **Qué hace el grupo:** Completa el **ticket de salida**:', '  1. Identificar la fase del esquema (célula con cromátidas hacia los polos: Anafase) y resolver 3 (x + 2) = 15.',
  '  Respuesta esperada: tres.',
  '* **Intervención docente:** Recoge los tickets.', '',
  '### Comprobación y ajuste pedagógico', '* **Comprobación:** Revisión de los tickets.',
].join('\n');

test('la consigna del alumno trae sólo lo que hace el grupo, sin notas, tiempos ni respuestas', () => {
  assert.equal(consignaDelPlan(plan), [
    'Inicio', 'Observa la lista y la clasifica en el cuaderno.', '',
    'Desarrollo', 'Recibe una ficha.', 'Las consignas son:', '1. Listar tres componentes.', '2. Justificar el nivel.', 'Ordenan las tarjetas.', '',
    'Cierre', 'Completa el ticket de salida:', '1. Identificar la fase del esquema y resolver 3 (x + 2) = 15.',
  ].join('\n'));
});

test('si el plan no rotula qué hace el grupo, no se copia nada', () => {
  assert.equal(consignaDelPlan('## Inicio · 5 minutos\nPreguntá por las fases. La respuesta es anafase.\n\n## Cierre · 3 minutos\nEntregan una respuesta.'), '');
  assert.equal(consignaDelPlan('## Inicio · 5 minutos\n- **Qué hace el docente con el grupo:** Explica.\n- **Respuestas del trabajo en parejas:** 4.'), '');
});

test('un plan se reconoce por su propósito o por sus momentos con minutos', () => {
  assert.equal(esPlanDeClase(plan), true);
  assert.equal(esPlanDeClase('## Idea\nTexto.'), false);
  assert.equal(esPlanDeClase('## Idea\nTexto.', 'PLAN'), true);
});

test('el objetivo sale de su sección, en texto simple y dentro del límite', () => {
  assert.equal(objetivoDelRecurso(plan), 'Diferenciar población y comunidad.');
  assert.equal(objetivoDelRecurso('**Objetivo:** Comparar dos fases.\n\n## Inicio · 5 minutos\nA'), 'Comparar dos fases.');
  assert.equal(objetivoDelRecurso('## Idea\nTexto.'), '');
  assert.equal(objetivoDelRecurso(`## Objetivos\n${'á'.repeat(1500)}`), '');
});
