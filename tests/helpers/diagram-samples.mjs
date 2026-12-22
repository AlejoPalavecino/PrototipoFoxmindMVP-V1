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

const nodos = (...labels) => labels.map((label, index) => node(`n${index}`, label));
/** Los mismos tipos cerca de sus límites: muchas partes, niveles, flechas que se abren, se juntan o saltean pasos. */
export const largeDiagramSamples = {
  MAPA_12: base('CONCEPT_MAP', 'La célula', nodos('Célula', 'Membrana plasmática', 'Citoplasma', 'Núcleo', 'ADN', 'Mitocondrias', 'Energía', 'Ribosomas', 'Proteínas', 'Cloroplastos', 'Fotosíntesis', 'Tejidos'),
    [[0, 1, 'está rodeada por'], [0, 2, 'contiene'], [0, 3, 'está dirigida por'], [3, 4, 'guarda'], [2, 5, 'aloja'], [5, 6, 'liberan'], [2, 7, 'aloja'], [7, 8, 'fabrican'], [0, 9, 'puede tener'], [9, 10, 'hacen'], [0, 11, 'forma']].map(([a, b, l]) => edge(`n${a}`, `n${b}`, l))),
  MAPA_7: base('CONCEPT_MAP', 'Ecuaciones con paréntesis', nodos('Ecuación con paréntesis', 'Propiedad distributiva', 'Término', 'Coeficiente', 'Incógnita', 'Comprobación', 'Igualdad'),
    [[0, 1, 'se resuelve con'], [1, 2, 'afecta a cada'], [2, 3, 'lleva un'], [0, 4, 'busca una'], [0, 5, 'termina con'], [0, 6, 'es una'], [5, 6, 'verifica la']].map(([a, b, l]) => edge(`n${a}`, `n${b}`, l))),
  ARBOL_4: base('TREE', 'Clasificación de los seres vivos', nodos('Seres vivos', 'Animales', 'Plantas', 'Vertebrados', 'Invertebrados', 'Mamíferos', 'Aves', 'Artrópodos', 'Con flor', 'Sin flor'),
    [[0, 1], [0, 2], [1, 3], [1, 4], [3, 5], [3, 6], [4, 7], [2, 8], [2, 9]].map(([a, b]) => edge(`n${a}`, `n${b}`, 'incluye'))),
  PROCESO_7: base('PROCESS', 'Método científico', nodos('Observación', 'Pregunta', 'Hipótesis', 'Diseño del experimento', 'Experimentación', 'Análisis de los datos', 'Conclusión'),
    Array.from({ length: 6 }, (_, i) => edge(`n${i}`, `n${i + 1}`, 'lleva a'))),
  TIEMPO_8: base('TIMELINE', 'Historia argentina', nodos('Revolución de Mayo', 'Asamblea del Año XIII', 'Declaración de la Independencia', 'Constitución Nacional', 'Ley Sáenz Peña', 'Voto femenino', 'Vuelta de la democracia', 'Reforma constitucional')
    .map((item, index) => ({ ...item, when: ['25 de mayo de 1810', '1813', '9 de julio de 1816', '1853', '1912', '1947', '1983', '1994'][index] })), []),
  CUADRO_4: base('COMPARISON', 'Estados de la materia', nodos('Sólido', 'Líquido', 'Gaseoso', 'Plasma'), [], { criteria: [
    { label: 'Forma', values: ['Propia', 'La del recipiente', 'Sin forma', 'Sin forma'] }, { label: 'Volumen', values: ['Fijo', 'Fijo', 'Variable', 'Variable'] },
    { label: 'Tiene masa', values: ['Sí', 'Sí', 'Sí', 'Sí'] }, { label: 'Partículas', values: ['Ordenadas y juntas', 'Juntas y móviles', 'Separadas', 'Con carga eléctrica'] }] }),
  CADENAS: base('CAUSE_EFFECT', 'Revolución Industrial', nodos('Máquina de vapor', 'Fábricas grandes', 'Trabajo asalariado', 'Cercamiento de campos', 'Éxodo a las ciudades', 'Barrios obreros', 'Más carbón', 'Humo y hollín', 'Aire contaminado'),
    [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8]].map(([a, b]) => edge(`n${a}`, `n${b}`, 'provoca'))),
  CAUSAS_CRUZADAS: base('CAUSE_EFFECT', 'Cambio climático', nodos('Quema de combustibles', 'Deforestación', 'Ganadería intensiva', 'Más gases de efecto invernadero', 'Aumento de la temperatura', 'Derretimiento de glaciares', 'Sequías', 'Suba del nivel del mar', 'Pérdida de cosechas'),
    [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [4, 6], [5, 7], [6, 8], [1, 6]].map(([a, b]) => edge(`n${a}`, `n${b}`, 'provoca'))),
};
