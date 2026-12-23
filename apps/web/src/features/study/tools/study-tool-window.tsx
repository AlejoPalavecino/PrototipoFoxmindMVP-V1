'use client';
import { VentanaHerramienta, type CampoHerramienta, type EtapaHerramienta, type OpcionCampo, type SaldoVentana, type ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { diagramRequestHints, diagramRequestLabels } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import { opcionesCarpeta } from './temas-carpeta.ts';
import type { StudyTopic, StudyUnit } from '../model/study-contracts.ts';
import { studyCorrectionModeOptions, studyDifficultyOptions, studyEffectiveCorrectionMode, studyQuestionCounts, studyQuestionTypeOptions,
  type StudyPracticeChoice } from '../model/study-practice-options.ts';
import { studyQuestionTools, studyTool, studyToolExample } from './study-tool-catalog.ts';

// 11i: las herramientas de Mi estudio en la ventana común del corte 8, con los campos de design/foxmind-rediseno/js/estudio.js.
// La ventana sólo junta los valores; la pantalla los convierte en el GENERATE de siempre con generacionDesdeVentana.

const subtitulos: Record<string, string> = {
  EXPLANATION: 'Foxy te lo explica y te deja una pregunta para comprobar.',
  QUIZ: 'Preguntas sobre tus temas, con devolución.',
  MOCK_EXAM: 'Un simulacro sin nota académica: se corrige al final.',
  NOTE: 'Lo esencial del tema, para leer y editar con tus palabras.',
  OUTLINE: 'Un esquema para explorar y para ponerte a prueba.',
  EXERCISE: 'Para aplicar lo aprendido, con devolución.',
  IMAGE: 'Una ilustración para recordar un concepto.',
};
const descDificultad: Record<string, string> = { EASY: 'Para arrancar', MEDIUM: 'Como en clase', HARD: 'Un paso más', ADAPTIVE: 'Según cómo te va' };
const tiposIniciales: Record<string, string[]> = {
  QUIZ: ['SINGLE', 'TRUE_FALSE', 'MULTIPLE'], MOCK_EXAM: ['SINGLE', 'MULTIPLE', 'TRUE_FALSE', 'DEVELOPMENT_SHORT'],
  EXERCISE: ['DEVELOPMENT_SHORT', 'DEVELOPMENT_LONG'],
};
/** ES-9: «Cómo te lo explico». */
export const estilosExplicacion: OpcionCampo[] = [
  { valor: 'EXAMPLE', label: 'Con un ejemplo', desc: 'De todos los días' },
  { valor: 'STEPS', label: 'Paso a paso', desc: 'Cada movimiento, en orden' },
  { valor: 'ANALOGY', label: 'Con una analogía', desc: 'Una imagen para recordarlo' },
];

const temas = (rotulo: string, opcional = false, uno = false): CampoHerramienta => ({ k: 'temas', tipo: 'temas', rotulo, opcional, vacio: opcional ? 'Ninguno.' : undefined, uno });
const nota: CampoHerramienta = { k: 'nota', tipo: 'texto', ancho: true, opcional: true, rotulo: 'Algo que quieras que tenga', ejemplo: 'Ej.: un ejemplo con plata' };

function camposDe(kind: string, cantidades: number[]): CampoHerramienta[] {
  const cantidad: CampoHerramienta = { k: 'cantidad', tipo: 'op', ancho: true, rotulo: 'Cantidad de preguntas', opciones: cantidades.map(n => ({ valor: String(n), label: String(n) })) };
  const dificultad: CampoHerramienta = { k: 'dificultad', tipo: 'op', ancho: true, rotulo: 'Dificultad',
    opciones: studyDifficultyOptions.map(opcion => ({ valor: opcion.value, label: opcion.label, desc: descDificultad[opcion.value] })) };
  const tipos: CampoHerramienta = { k: 'tipos', tipo: 'multi', ancho: true, rotulo: 'Tipos de pregunta',
    opciones: studyQuestionTypeOptions.map(opcion => ({ valor: opcion.value, label: opcion.label })) };
  const correccion: CampoHerramienta = { k: 'correccion', tipo: 'op', ancho: true, rotulo: 'Corrección',
    opciones: studyCorrectionModeOptions.map(opcion => ({ valor: opcion.value, label: opcion.label })) };
  switch (kind) {
    case 'EXPLANATION': return [temas('Qué tema'), { k: 'como', tipo: 'op', ancho: true, rotulo: 'Cómo te lo explico', opciones: estilosExplicacion }, nota];
    case 'OUTLINE': return [temas('Qué tema'), { k: 'esquema', tipo: 'op', ancho: true, rotulo: 'Tipo de esquema',
      opciones: Object.entries(diagramRequestLabels).map(([valor, label]) => ({ valor, label, desc: diagramRequestHints[valor as keyof typeof diagramRequestHints] })) }, nota];
    case 'IMAGE': return [{ k: 'desc', tipo: 'texto', ancho: true, rotulo: 'Describí la imagen', ejemplo: 'Ej.: una balanza con la ecuación en los platillos' },
      temas('Tema al que pertenece', true, true)];
    case 'QUIZ': case 'EXERCISE': return [temas('Temas'), cantidad, correccion, dificultad, tipos, nota];
    case 'MOCK_EXAM': return [temas('Temas'), cantidad, dificultad, tipos, nota];
    default: return [temas('Qué tema'), nota];
  }
}

export type VentanaEstudio = { nombre: string; sub: string; ok: string; etapas: EtapaHerramienta[]; inicial: ValoresHerramienta };

/**
 * Qué muestra la ventana de una herramienta y con qué valores empieza: los temas con que trabaja Foxy, lo último que se
 * eligió en una práctica y, al volver a preparar, el pedido anterior.
 */
export function ventanaEstudio(kind: string, { temasElegidos, hayTemas, cantidad, eleccion, nota: texto }: {
  temasElegidos: string[]; hayTemas: boolean; cantidad: number; eleccion: StudyPracticeChoice & { explanationStyle?: string; imageTopicId?: string }; nota: string;
}): VentanaEstudio {
  const herramienta = studyTool(kind), cantidades = studyQuestionCounts.includes(cantidad) ? studyQuestionCounts : [...studyQuestionCounts, cantidad].sort((a, b) => a - b);
  const campos = camposDe(kind, cantidades).filter(campo => hayTemas || campo.tipo !== 'temas');
  const imagen = kind === 'IMAGE';
  const inicial: ValoresHerramienta = {
    temas: imagen ? (eleccion.imageTopicId ? [eleccion.imageTopicId] : []) : temasElegidos,
    ...(imagen ? { desc: texto } : { nota: texto }),
    cantidad: String(cantidad),
    dificultad: eleccion.difficulty === 'ADAPTIVE' && !studyQuestionTools.includes(kind) ? 'MEDIUM' : eleccion.difficulty,
    tipos: eleccion.questionTypes?.length ? eleccion.questionTypes : tiposIniciales[kind] ?? [],
    correccion: studyEffectiveCorrectionMode(kind, eleccion.correctionMode),
    esquema: eleccion.diagramType ?? 'AUTO',
    como: eleccion.explanationStyle ?? 'EXAMPLE',
  };
  return { nombre: herramienta.title, sub: subtitulos[kind] ?? herramienta.hint, ok: herramienta.action, etapas: [{ titulo: herramienta.title, campos }], inicial };
}

const lista = (valor: unknown): string[] => (Array.isArray(valor) ? valor.filter((item): item is string => typeof item === 'string') : []);
const texto = (valor: unknown) => (typeof valor === 'string' ? valor.trim() : '');

/** Los valores de la ventana como los argumentos de studyGenerationData. Sin indicación propia, va la idea de siempre. */
export function generacionDesdeVentana(kind: string, valores: ValoresHerramienta, temasCarpeta: readonly StudyTopic[]) {
  const elegidos = lista(valores.temas).filter(id => temasCarpeta.some(topic => topic.id === id));
  const imagen = kind === 'IMAGE', primero = temasCarpeta.find(topic => topic.id === elegidos[0])?.title;
  const message = imagen ? texto(valores.desc) : texto(valores.nota) || studyToolExample(kind, primero);
  const practica = studyQuestionTools.includes(kind);
  return {
    message, topicIds: imagen ? [] : elegidos,
    count: practica ? Number(valores.cantidad) || 5 : 5,
    difficulty: practica ? texto(valores.dificultad) || 'MEDIUM' : 'MEDIUM',
    practice: {
      ...(practica ? { questionTypes: lista(valores.tipos) } : {}),
      ...(practica && kind !== 'MOCK_EXAM' ? { correctionMode: texto(valores.correccion) } : {}),
      ...(kind === 'OUTLINE' ? { diagramType: texto(valores.esquema) || 'AUTO' } : {}),
      ...(kind === 'EXPLANATION' && texto(valores.como) ? { explanationStyle: texto(valores.como) } : {}),
      ...(imagen && elegidos[0] ? { imageTopicId: elegidos[0] } : {}),
    },
  };
}

/** Reglas propias de cada herramienta, además de los campos obligatorios. */
export function validaEstudio(kind: string, sinMateriales: boolean) {
  return (valores: ValoresHerramienta) => {
    if (sinMateriales) return 'Foxy necesita al menos un material de la carpeta para esta herramienta. Sumalo desde Fuentes.';
    if (kind === 'IMAGE' && lista(valores.temas).length > 1) return 'Elegí un solo tema para la imagen.';
    return null;
  };
}

export function StudyToolWindow({ kind, ventana, unidades, contexto, sinMateriales, ocupado, error, saldo, onEnviar, onClose }: {
  saldo?: SaldoVentana | null;
  kind: string; ventana: VentanaEstudio; unidades: readonly StudyUnit[]; contexto: string; sinMateriales: boolean;
  ocupado: boolean; error?: string | null; onEnviar: (valores: ValoresHerramienta) => void; onClose: () => void;
}) {
  return <VentanaHerramienta key={kind} nombre={ventana.nombre} sub={ventana.sub} ok={ventana.ok} etapas={ventana.etapas} inicial={ventana.inicial}
    contexto={contexto} temas={opcionesCarpeta(unidades)} valida={validaEstudio(kind, sinMateriales)}
    ocupado={ocupado} error={error} saldo={saldo} onEnviar={onEnviar} onClose={onClose} />;
}
