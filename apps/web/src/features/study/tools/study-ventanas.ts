import type { CampoFoxy, FaltaCampo, FoxyTono } from '../../../../../shared-ui/rediseno/herramientas/index.ts';
import type { IconKey } from '../../../../../shared-ui/foxmind-assets.ts';
import { plural, type ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { diagramRequestLabels } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import { studyRequest, studyRequestDetails, studyRequestNote, studyStarter, type StudyStarterKind, type StudyToolDetails } from '../../../../../../src/core/domain/study/study-tool-lines.ts';
import type { StudyGenerationInput } from '../model/study-generation.ts';
import { studyGenerationData } from '../model/study-transitions.ts';
import { studyEffectiveCorrectionMode, studyQuestionCounts, type StudyPracticeChoice } from '../model/study-practice-options.ts';

// Las siete ventanas de Mi estudio, tomadas de design/estudio-herramientas/js/herramientas.js: qué pide cada una, en qué partes,
// con qué empieza y cómo sale el pedido. «Organizar mi repaso» conserva su pantalla propia (practice/exam-planning).

export type StudyVentanaId = 'EXPLANATION' | 'NOTE' | 'OUTLINE' | 'IMAGE' | 'QUIZ' | 'EXERCISE' | 'MOCK_EXAM';
export type CampoEstudio = CampoFoxy
  | { tipo: 'temas'; k: 'temas'; rotulo: string; opcional?: boolean; /** Un tema solo. */ uno?: boolean; /** Foxy sugiere los que cuestan. */ sugiere?: boolean }
  | { tipo: 'fuentes'; k: 'fuentes' }
  | { tipo: 'aviso'; k: string; titulo: string; texto: string };
export type VentanaEstudio = {
  nombre: string; /** El tipo de hoja, en la franja. */ corto: string; icono: IconKey; tono: FoxyTono; ok: string;
  partes: readonly (readonly [titulo: string, campos: readonly CampoEstudio[]])[]; inicial: ValoresHerramienta;
};

const temas = (rotulo: string, extra: { opcional?: boolean; uno?: boolean; sugiere?: boolean } = {}): CampoEstudio => ({ tipo: 'temas', k: 'temas', rotulo, ...extra });
const materiales = ['Materiales', [{ tipo: 'fuentes', k: 'fuentes' }]] as const satisfies VentanaEstudio['partes'][number];
const nota = (ejemplo: string): CampoEstudio => ({ tipo: 'nota', k: 'nota', rotulo: '¿Algo más que Foxy tenga que saber?', ejemplo: `Ej.: ${ejemplo}`, opcional: true });
const cantidad = (rotulo: string): CampoEstudio => ({ tipo: 'una', k: 'cantidad', rotulo, ops: studyQuestionCounts.map(n => [String(n), String(n)] as const) });
const tipos: CampoEstudio = { tipo: 'varias', k: 'tipos', rotulo: 'Qué tipos de pregunta', falta: 'Elegí al menos un tipo de pregunta.', ops: [
  ['SINGLE', 'Opción única', 'Una correcta'], ['MULTIPLE', 'Selección múltiple', 'Varias correctas'], ['TRUE_FALSE', 'Verdadero o falso', 'Una de las dos'],
  ['DEVELOPMENT_SHORT', 'Desarrollo corto', 'Un par de líneas'], ['DEVELOPMENT_LONG', 'Desarrollo extenso', 'Con tus pasos']] };
const dificultad: CampoEstudio = { tipo: 'una', k: 'dif', rotulo: 'Dificultad', ops: [
  ['ADAPTIVE', 'Según cómo te va', 'Se ajusta a cada tema'], ['EASY', 'Inicial', 'Para arrancar'], ['MEDIUM', 'Intermedia', 'Como en clase'], ['HARD', 'Desafiante', 'Un paso más']] };
const correccion: CampoEstudio = { tipo: 'una', k: 'corr', rotulo: 'Cuándo ves cómo te fue', ops: [
  ['IMMEDIATE', 'Después de cada una', 'Con el porqué, en el momento'], ['END', 'Al terminar', 'Respondés todo y después ves']] };

export const studyVentanas: Readonly<Record<StudyVentanaId, VentanaEstudio>> = {
  EXPLANATION: { nombre: 'Entender un tema', corto: 'Explicación', icono: 'lightbulb', tono: 'sol', ok: 'Pedir la explicación', inicial: { venis: 'cuesta', como: 'EXAMPLE' },
    partes: [['Tema', [temas('Qué querés entender'), { tipo: 'una', k: 'venis', rotulo: 'Cómo venís con este tema', ops: [
      ['nuevo', 'Es nuevo para mí', 'Arrancamos de cero'], ['cuesta', 'Lo vi y me cuesta', 'Más pasos y despacio'], ['hondo', 'Quiero ir más lejos', 'Con un caso difícil']] }]],
    materiales, ['La explicación', [{ tipo: 'una', k: 'como', rotulo: 'Cómo te lo explico', ops: [
      ['EXAMPLE', 'Con un ejemplo', 'De todos los días'], ['STEPS', 'Paso a paso', 'Cada movimiento, en orden'], ['ANALOGY', 'Con una analogía', 'Una imagen para recordarlo']] },
    nota('no entiendo por qué se multiplica también el segundo')]]] },
  NOTE: { nombre: 'Preparar un apunte', corto: 'Apunte', icono: 'notebook-text', tono: 'cielo', ok: 'Preparar el apunte', inicial: { extension: '1', trae: ['ejemplo', 'errores'] },
    partes: [['Tema', [temas('De qué temas')]], materiales, ['El apunte', [
      { tipo: 'una', k: 'extension', rotulo: 'Qué tan largo', ops: [['1', 'Una hoja', 'Para repasar rápido'], ['2', 'Dos hojas', 'Para estudiar a fondo']] },
      { tipo: 'varias', k: 'trae', rotulo: 'Qué querés que tenga', ops: [['ejemplo', 'Ejemplo resuelto', 'Paso a paso'], ['errores', 'Errores comunes', 'Y cómo evitarlos'],
        ['glosario', 'Palabras del tema', 'Con su significado'], ['preguntas', 'Preguntas', 'Para comprobar si lo sabés']] },
      nota('un ejemplo con plata')]]] },
  OUTLINE: { nombre: 'Conectar ideas', corto: 'Esquema', icono: 'route', tono: 'violeta', ok: 'Preparar el esquema', inicial: { tipo: 'AUTO' },
    partes: [['Tema', [temas('Qué temas querés conectar')]], materiales, ['El esquema', [
      { tipo: 'una', k: 'tipo', rotulo: 'Qué forma tiene', primero: true, ops: [['AUTO', 'Que elija Foxy', 'Usa la forma que mejor le queda al tema'],
        ['CONCEPT_MAP', diagramRequestLabels.CONCEPT_MAP, 'Cómo se relacionan las ideas'], ['TREE', diagramRequestLabels.TREE, 'Del tema al detalle'],
        ['PROCESS', diagramRequestLabels.PROCESS, 'Pasos en orden o que se repiten'], ['TIMELINE', diagramRequestLabels.TIMELINE, 'Hechos y períodos'],
        ['COMPARISON', diagramRequestLabels.COMPARISON, 'En qué se parecen y en qué no'], ['CAUSE_EFFECT', diagramRequestLabels.CAUSE_EFFECT, 'Por qué pasa algo y qué provoca']] },
      nota('que muestre los dos caminos para resolver')]]] },
  IMAGE: { nombre: 'Crear una imagen', corto: 'Imagen', icono: 'image', tono: 'pino', ok: 'Crear la imagen', inicial: { estilo: 'dibujo' },
    partes: [['La imagen', [
      { tipo: 'nota', k: 'nota', rotulo: 'Qué tiene que mostrar', ejemplo: 'Ej.: una balanza con la ecuación en los platos',
        falta: 'Contale a Foxy qué tiene que mostrar la imagen.', maximo: 1300 },
      { tipo: 'una', k: 'estilo', rotulo: 'Cómo se ve', ops: [['dibujo', 'Dibujo', 'Con colores'], ['pizarron', 'En el pizarrón', 'Con tiza'], ['cuaderno', 'En el cuaderno', 'Con lapicera']] }]],
    ['Tema', [temas('A qué tema pertenece', { uno: true, opcional: true })]]] },
  QUIZ: { nombre: 'Practicar', corto: 'Práctica', icono: 'pencil', tono: 'pino', ok: 'Preparar la práctica',
    inicial: { cantidad: '5', tipos: ['SINGLE', 'MULTIPLE', 'TRUE_FALSE'], dif: 'ADAPTIVE' },
    partes: [['Temas', [temas('Qué temas practicás', { sugiere: true })]], materiales,
      ['La práctica', [cantidad('Cuántas preguntas'), tipos, correccion, dificultad, nota('que haya números negativos')]]] },
  EXERCISE: { nombre: 'Crear ejercicios', corto: 'Ejercicios', icono: 'clipboard', tono: 'naranja', ok: 'Crear los ejercicios',
    inicial: { cantidad: '5', tipos: ['DEVELOPMENT_SHORT', 'DEVELOPMENT_LONG'], dif: 'MEDIUM' },
    partes: [['Temas', [temas('Sobre qué temas', { sugiere: true })]], materiales,
      ['Los ejercicios', [cantidad('Cuántos ejercicios'), tipos, correccion, dificultad, nota('problemas con plata')]]] },
  MOCK_EXAM: { nombre: 'Preparar una evaluación', corto: 'Simulacro', icono: 'list-checks', tono: 'corteza', ok: 'Preparar el simulacro',
    inicial: { cantidad: '10', tipos: ['SINGLE', 'MULTIPLE', 'TRUE_FALSE', 'DEVELOPMENT_SHORT'], dif: 'MEDIUM' },
    partes: [['Temas', [temas('Qué temas entran', { sugiere: true })]], materiales, ['El simulacro', [
      { tipo: 'aviso', k: 'aviso', titulo: 'Como el día de la evaluación', texto: 'Respondés todo y al final ves cómo te fue. No lleva nota y tu docente no ve tus respuestas.' },
      cantidad('Cuántas preguntas'), tipos, dificultad, nota('parecida a la guía de la unidad 2')]]] },
};
export const esVentanaEstudio = (kind: string): kind is StudyVentanaId => Object.hasOwn(studyVentanas, kind);
/** Las que se resuelven: preguntas, ejercicios y simulacro. */
export const resuelveEstudio = (id: StudyVentanaId) => ['QUIZ', 'EXERCISE', 'MOCK_EXAM'].includes(id);

export const lista = (valor: unknown): string[] => (Array.isArray(valor) ? valor.filter((item): item is string => typeof item === 'string') : []);
const texto = (valor: unknown) => (typeof valor === 'string' ? valor.trim() : '');
export const listaTexto = (partes: readonly string[]) => (partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0] ?? '');
/** Los primeros tres por su nombre; con más, los dos primeros y cuántos siguen. */
export const listaCorta = (partes: readonly string[]) => listaTexto(partes.length > 3 ? [...partes.slice(0, 2), `${partes.length - 2} más`] : partes);
export const unidadEstudio = (id: StudyVentanaId, n: number) => (id === 'EXERCISE' ? plural(n, 'ejercicio', 'ejercicios') : plural(n, 'pregunta', 'preguntas'));

/** Una cantidad anterior que ya no está en la lista sigue disponible. */
export function camposDe(id: StudyVentanaId, campos: readonly CampoEstudio[], cuantas: number): readonly CampoEstudio[] {
  if (!resuelveEstudio(id) || !cuantas || studyQuestionCounts.includes(cuantas)) return campos;
  return campos.map(campo => (campo.k === 'cantidad' && campo.tipo === 'una'
    ? { ...campo, ops: [...studyQuestionCounts, cuantas].sort((a, b) => a - b).map(n => [String(n), String(n)] as const) } : campo));
}

/** Lo que se eligió en una práctica: del último pedido o de la configuración de una práctica que se repite. */
export type EleccionPractica = Partial<StudyPracticeChoice> & { questionCount?: number };
export const deEleccion = (id: StudyVentanaId, eleccion: EleccionPractica): ValoresHerramienta => (!resuelveEstudio(id) ? {} : {
  ...(eleccion.questionCount ? { cantidad: String(eleccion.questionCount) } : {}), ...(eleccion.difficulty ? { dif: eleccion.difficulty } : {}),
  ...(eleccion.questionTypes?.length ? { tipos: [...eleccion.questionTypes] } : {}),
  ...(eleccion.correctionMode ? { corr: eleccion.correctionMode } : {}),
});

/** Con qué empieza una ventana: lo propio de la herramienta y, encima, lo último que se eligió. */
export const valoresEstudio = (id: StudyVentanaId, eleccion: EleccionPractica = {}): ValoresHerramienta => ({
  nota: '', temas: [], ...studyVentanas[id].inicial, ...(resuelveEstudio(id) ? { corr: studyEffectiveCorrectionMode(id) } : {}), ...deEleccion(id, eleccion),
  ...(id === 'MOCK_EXAM' ? { corr: 'END' } : {}),
});

/** «Volver a preparar» y «Revisar el pedido»: la ventana como quedó aquella vez. Un pedido anterior sin las opciones nuevas usa las de siempre. */
export function valoresDelPedido(id: StudyVentanaId, pedido: Partial<StudyGenerationInput> & { message: string }): ValoresHerramienta {
  const detalles = studyRequestDetails(pedido.message), con = Object.keys(detalles).length > 0;
  const uno = (campo: 'venis' | 'extension' | 'estilo') => (detalles[campo]?.[0] && campo in studyVentanas[id].inicial ? { [campo]: detalles[campo]![0] } : {});
  return { ...valoresEstudio(id, pedido as EleccionPractica), nota: studyRequestNote(id, pedido.message), temas: [...(pedido.topicIds ?? [])],
    ...uno('venis'), ...uno('extension'), ...uno('estilo'), ...(id === 'NOTE' && con ? { trae: [...(detalles.trae ?? [])] } : {}),
    ...(id === 'OUTLINE' ? { tipo: pedido.diagramType ?? 'AUTO' } : {}), ...(id === 'EXPLANATION' && pedido.explanationStyle ? { como: pedido.explanationStyle } : {}) };
}

/** Lo que falta completar, en el orden de las partes. */
export function faltasEstudio(id: StudyVentanaId, valores: ValoresHerramienta, fuentes: { hayTemas: boolean; hayMateriales: boolean; elegidas: number }): FaltaCampo[] {
  return studyVentanas[id].partes.flatMap(([, campos]) => campos).flatMap((campo): FaltaCampo[] => {
    if (campo.tipo === 'temas') return campo.opcional || lista(valores.temas).length ? [] : fuentes.hayTemas ? [{ campo: 'temas', texto: 'Elegí al menos un tema.' }]
      : resuelveEstudio(id) ? [{ campo: 'temas', texto: 'Esta carpeta todavía no tiene temas para practicar.' }] : [];
    if (campo.tipo === 'fuentes') return fuentes.elegidas ? [] : [{ campo: 'fuentes', texto: fuentes.hayMateriales ? 'Elegí al menos un material.' : 'Sumá un archivo para seguir.' }];
    if (campo.tipo === 'varias' && campo.falta) return lista(valores[campo.k]).length ? [] : [{ campo: campo.k, texto: campo.falta }];
    return campo.tipo === 'nota' && campo.falta && !texto(valores[campo.k]) ? [{ campo: campo.k, texto: campo.falta }] : [];
  });
}

/** Los valores como el GENERATE de siempre: lo que el contrato guarda va en su campo y el resto, escrito al final del pedido. */
export function pedidoEstudio(id: StudyVentanaId, valores: ValoresHerramienta, temasCarpeta: readonly { id: string; title: string }[], fuentes: readonly string[] = []): StudyGenerationInput {
  const elegidos = temasCarpeta.filter(tema => lista(valores.temas).includes(tema.id)), nombres = elegidos.map(tema => tema.title);
  const detalles: StudyToolDetails = Object.fromEntries((['venis', 'extension', 'trae', 'estilo'] as const).filter(campo => campo in studyVentanas[id].inicial)
    .map(campo => [campo, Array.isArray(valores[campo]) ? lista(valores[campo]) : [String(valores[campo])]]));
  const sobre = nombres.length > 3 ? 'los temas que elegí' : listaTexto(nombres) || 'el tema que estoy estudiando';
  const brief = texto(valores.nota) || (id === 'IMAGE' ? '' : studyStarter(id as StudyStarterKind, sobre));
  const resuelve = resuelveEstudio(id);
  const datos = studyGenerationData(id, studyRequest(brief, detalles), id === 'IMAGE' ? [] : elegidos.map(tema => tema.id), resuelve ? Number(valores.cantidad) || 5 : 5,
    resuelve ? texto(valores.dif) || 'MEDIUM' : 'MEDIUM', { questionTypes: lista(valores.tipos), correctionMode: texto(valores.corr) || undefined, diagramType: texto(valores.tipo) || 'AUTO',
      explanationStyle: texto(valores.como) || undefined, imageTopicId: elegidos[0]?.id }) as StudyGenerationInput;
  return id === 'IMAGE' || !fuentes.length ? datos : { ...datos, sourceIds: [...fuentes] };
}

const formaImagen: Readonly<Record<string, string>> = { dibujo: 'Dibujo', pizarron: 'En el pizarrón', cuaderno: 'En el cuaderno' };
const formaExplicacion: Readonly<Record<string, string>> = { EXAMPLE: 'Con un ejemplo', STEPS: 'Paso a paso', ANALOGY: 'Con una analogía' };
export const nombreEsquema = (tipo: unknown) => (tipo === 'AUTO' || !tipo ? 'Que elija Foxy' : diagramRequestLabels[tipo as keyof typeof diagramRequestLabels] ?? 'Esquema');

/** Lo elegido en cada parte, en pocas palabras: va debajo de su nombre. */
export function partesEstudio(id: StudyVentanaId, valores: ValoresHerramienta, nombresTemas: readonly string[], fuentes: number) {
  const tema = nombresTemas.length > 1 ? `${nombresTemas.length} temas` : nombresTemas[0];
  const propio = () => {
    if (id === 'EXPLANATION') return formaExplicacion[String(valores.como)] ?? '';
    if (id === 'NOTE') return plural(Number(valores.extension), 'hoja', 'hojas');
    if (id === 'OUTLINE') return nombreEsquema(valores.tipo);
    if (id === 'IMAGE') return texto(valores.nota) ? formaImagen[String(valores.estilo)] ?? '' : 'Falta describirla';
    return lista(valores.tipos).length ? unidadEstudio(id, Number(valores.cantidad)) : 'Falta el tipo';
  };
  return studyVentanas[id].partes.map(([titulo, campos]) => ({ titulo, resumen: campos[0]!.tipo === 'fuentes' ? fuentes ? plural(fuentes, 'material', 'materiales') : 'Falta elegirlos'
    : campos[0]!.tipo === 'temas' ? tema ?? (campos[0]!.opcional ? 'Sin tema' : titulo === 'Temas' ? 'Falta elegirlos' : 'Falta elegirlo') : propio() }));
}
