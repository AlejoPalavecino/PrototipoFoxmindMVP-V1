// F4: esquemas v3 sintéticos de cada tipo del catálogo.
const node = (id, label, extra = {}) => ({ id, label, explanation: `${label}: explicación breve.`, ...extra });
const edge = (from, to, label) => ({ from, to, label, explanation: `Por qué ${label}.` });
const base = (type, title, nodes, edges, extra = {}) => ({ schemaVersion: 'foxy-diagram-v3', type, title,
  description: `Esquema de ${title.toLowerCase()}.`, direction: 'TOP_DOWN', nodes, edges, ...extra });

export const diagramSamples = {
  CONCEPT_MAP: base('CONCEPT_MAP', 'La luz', [node('luz', 'Luz', { example: 'La luz del Sol.', source: 'Apunte de óptica' }), node('refl', 'Reflexión'), node('refr', 'Refracción'), node('lente', 'Lentes')],
    [edge('luz', 'refl', 'puede sufrir'), edge('luz', 'refr', 'puede sufrir'), edge('refr', 'lente', 'explica')]),
  TREE: base('TREE', 'Seres vivos', [node('sv', 'Seres vivos'), node('an', 'Animales'), node('pl', 'Plantas'), node('ve', 'Vertebrados'), node('in', 'Invertebrados'), node('fl', 'Con flor')],
    [edge('sv', 'an', 'incluye'), edge('sv', 'pl', 'incluye'), edge('an', 've', 'se dividen en'), edge('an', 'in', 'se dividen en'), edge('pl', 'fl', 'incluye')]),
  PROCESS: base('PROCESS', 'Digestión', [node('boca', 'Boca'), node('esof', 'Esófago'), node('est', 'Estómago'), node('int', 'Intestino')],
    [edge('boca', 'esof', 'pasa al'), edge('esof', 'est', 'llega al'), edge('est', 'int', 'sigue al')], { direction: 'LEFT_RIGHT' }),
  CYCLE: base('CYCLE', 'Ciclo del agua', [node('ev', 'Evaporación'), node('co', 'Condensación'), node('pr', 'Precipitación'), node('es', 'Escurrimiento')],
    [edge('ev', 'co', 'forma nubes'), edge('co', 'pr', 'produce'), edge('pr', 'es', 'alimenta'), edge('es', 'ev', 'vuelve a')]),
  TIMELINE: base('TIMELINE', 'Independencia', [node('r', 'Revolución de Mayo', { when: '1810' }), node('a', 'Asamblea del Año XIII', { when: '1813' }), node('i', 'Declaración de la Independencia', { when: '1816' })], []),
  COMPARISON: base('COMPARISON', 'Células', [node('an', 'Célula animal'), node('ve', 'Célula vegetal')], [],
    { criteria: [{ label: 'Pared celular', values: ['No tiene', 'Tiene, de celulosa'] }, { label: 'Cloroplastos', values: ['No', 'Sí, hace fotosíntesis'], explanation: 'Clave para distinguirlas.' }] }),
  CAUSE_EFFECT: base('CAUSE_EFFECT', 'Erosión', [node('ll', 'Lluvia intensa'), node('de', 'Deforestación'), node('er', 'Erosión del suelo'), node('in', 'Inundaciones')],
    [edge('ll', 'er', 'provoca'), edge('de', 'er', 'agrava'), edge('er', 'in', 'favorece')]),
};
