import type { ReactNode } from 'react';
import { dibujoDe, FoxyDibujo, Glosa, PapelFoxy, PreviaFoxy, Rl } from '../../../../../shared-ui/rediseno/herramientas/index.ts';
import { plural, type ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { HojaPreguntas, type TipoPregunta } from './study-hoja-preguntas.tsx';
import { lista, listaTexto, nombreEsquema, resuelveEstudio, studyVentanas, unidadEstudio, type StudyVentanaId } from './study-ventanas.ts';

// «Así va a quedar» de Mi estudio: muestra la forma de lo elegido, sin adelantar contenido.

function Ilustracion({ campo, valor, clase }: { campo: string; valor: unknown; clase?: 'alta' | 'cuadro' }) {
  const dibujo = dibujoDe(campo, String(valor));
  return dibujo ? <div className="fmr-es-ilu" data-clase={clase}><FoxyDibujo id={dibujo} /></div> : null;
}
const Preguntas = ({ v }: { v: ValoresHerramienta }) => {
  const tipos = lista(v.tipos);
  return <HojaPreguntas cuantas={Number(v.cantidad)} tipoDe={n => (tipos.length ? tipos[n % tipos.length] as TipoPregunta : undefined)} />;
};
const Pasos = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <div key={i} className="fmr-foxy-pre"><b>{i + 1}</b><span><Rl ws={[90, 56]} /></span></div>)}</>;

const Mini: Readonly<Record<StudyVentanaId, (props: { v: ValoresHerramienta; tema?: string }) => ReactNode>> = {
  EXPLANATION: ({ v }) => <>
    {v.venis === 'nuevo' && <Glosa tono="palabra">Antes de empezar<Rl ws={[90]} /></Glosa>}
    {v.como === 'STEPS' ? <><h5>Paso a paso</h5><Pasos n={v.venis === 'cuesta' ? 4 : 3} /></>
      : <><h5>{v.como === 'ANALOGY' ? 'Se parece a' : 'Un ejemplo de todos los días'}</h5><Ilustracion campo="como" valor={v.como} /><Rl ws={[94, 70]} /></>}
    <Glosa tono="ojo">El error más común</Glosa>{v.venis === 'hondo' && <Glosa>Un caso más difícil<Rl ws={[76]} /></Glosa>}<h5>Probá vos</h5><Rl ws={[70]} />
  </>,
  NOTE: ({ v }) => {
    const trae = lista(v.trae);
    return <><h5>La idea</h5><Rl ws={[96, 62]} /><h5>Cómo se resuelve</h5><Rl ws={[94, 88, 72]} />
      {trae.includes('ejemplo') && <Glosa>Ejemplo resuelto<Rl ws={[80]} /></Glosa>}{trae.includes('errores') && <Glosa tono="ojo">Cuidado con esto</Glosa>}
      {trae.includes('glosario') && <Glosa tono="palabra">Palabras del tema</Glosa>}{trae.includes('preguntas') && <><h5>Comprobá si lo sabés</h5><Rl ws={[66]} /></>}</>;
  },
  OUTLINE: ({ v }) => <><Ilustracion campo="tipo" valor={v.tipo} clase="alta" />{v.tipo === 'AUTO' && <p className="fmr-es-centro">La forma la elige Foxy</p>}
    <Rl ws={[92, 64]} /><Glosa>Ponete a prueba</Glosa></>,
  IMAGE: ({ v, tema }) => <><Ilustracion campo="estilo" valor={v.estilo} clase="cuadro" />{tema && <Glosa>{tema}</Glosa>}</>,
  QUIZ: Preguntas, EXERCISE: Preguntas,
  MOCK_EXAM: ({ v }) => <><div className="fmr-es-nombre"><span>Nombre</span><u /><span>Fecha</span><u /></div><Preguntas v={v} /></>,
};

const tiposTexto: Readonly<Record<string, string>> = {
  SINGLE: 'opción única', MULTIPLE: 'selección múltiple', TRUE_FALSE: 'verdadero o falso', DEVELOPMENT_SHORT: 'desarrollo corto', DEVELOPMENT_LONG: 'desarrollo extenso',
};
const explicacion: Readonly<Record<string, string>> = { EXAMPLE: 'Con un ejemplo de todos los días', STEPS: 'Paso a paso', ANALOGY: 'Con una imagen para recordarlo' };
const ritmo: Readonly<Record<string, string>> = { nuevo: 'Arranca de cero.', cuesta: 'Despacio y con más pasos.', hondo: 'Suma un caso difícil.' };

export function resumenEstudio(id: StudyVentanaId, v: ValoresHerramienta): string {
  if (id === 'EXPLANATION') return `${explicacion[String(v.como)]}, y una pregunta al final.`;
  if (id === 'NOTE') return `${plural(Number(v.extension), 'hoja', 'hojas')} para leer, editar y descargar.`;
  if (id === 'OUTLINE') return v.tipo === 'AUTO' ? 'Foxy elige la forma que mejor le queda al tema.' : `${nombreEsquema(v.tipo)}, para tocar y explorar.`;
  if (id === 'IMAGE') return String(v.nota ?? '').trim() || 'Contale a Foxy qué tiene que mostrar.';
  const tipos = lista(v.tipos);
  return tipos.length ? `${unidadEstudio(id, Number(v.cantidad))}: ${listaTexto(tipos.slice(0, Number(v.cantidad)).map(tipo => tiposTexto[tipo] ?? tipo))}.` : 'Elegí al menos un tipo de pregunta.';
}
function matiz(id: StudyVentanaId, v: ValoresHerramienta) {
  if (id === 'EXPLANATION') return ritmo[String(v.venis)];
  if (id === 'MOCK_EXAM') return 'Ves cómo te fue al terminar, sin nota.';
  if (id === 'IMAGE') return 'No lee tus materiales.';
  if (id === 'QUIZ' || id === 'EXERCISE') return v.corr === 'IMMEDIATE' ? `Ves cómo te fue después de cada ${id === 'QUIZ' ? 'una' : 'uno'}.` : 'Ves cómo te fue al terminar.';
  return undefined;
}

/** La hoja sola: también la usa la espera, mientras Foxy trabaja. */
export function HojaEstudio({ id, valores, titulo }: { id: StudyVentanaId; valores: ValoresHerramienta; titulo: string }) {
  const Cuerpo = Mini[id];
  return <PapelFoxy tipo={studyVentanas[id].corto} titulo={id === 'IMAGE' ? 'Tu imagen' : titulo}><Cuerpo v={valores} tema={titulo} /></PapelFoxy>;
}

export function PreviaEstudio({ id, valores, titulo, fuentes, sinTema }: { id: StudyVentanaId; valores: ValoresHerramienta; titulo: string; fuentes: number; sinTema?: boolean }) {
  const apoyo = fuentes ? `Se apoya en ${plural(fuentes, 'material', 'materiales')}.` : sinTema ? `Falta elegir ${resuelveEstudio(id) ? 'los temas' : 'el tema'}.` : 'Falta elegir un material.';
  return <PreviaFoxy clave={JSON.stringify(valores, (k, v) => (k === 'nota' ? undefined : v))} atras={id === 'NOTE' && valores.extension === '2' ? ['Hoja 2'] : []}
    hoja={<HojaEstudio id={id} valores={valores} titulo={titulo} />} resumen={resumenEstudio(id, valores)}
    notas={[id !== 'IMAGE' && apoyo, matiz(id, valores)]} />;
}
