import type { ReactNode } from 'react';
import type { ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { plural } from '../../../../../shared-ui/rediseno/index.ts';
import { foxyVentanas, quizFormats, repartoDe, type FoxyVentanaId } from './foxy-ventanas.ts';

// «Así va a quedar»: una hoja en miniatura con la forma de lo que va a armar Foxy. No adelanta contenido: sólo muestra lo elegido.
// Tomado de `mini` en design/foxy-herramientas/js/herramientas.js.

const lista = (v: ValoresHerramienta[string] | undefined) => (Array.isArray(v) ? v : []);
const Rl = ({ ws }: { ws: readonly number[] }) => <>{ws.map((w, i) => <i key={i} className="fmr-foxy-rl" style={{ width: `${w}%` }} />)}</>;
const Glosa = ({ tono, children }: { tono?: 'ojo' | 'palabra'; children: ReactNode }) => <div className="fmr-foxy-glosa" data-tono-glosa={tono}>{children}</div>;
const Consignas = ({ n, guiada, ws = [92, 60] }: { n: number; guiada?: boolean; ws?: readonly number[] }) => <>{Array.from({ length: n }, (_, i) =>
  <div key={i} className="fmr-foxy-pre"><b>{i + 1}</b><span>{guiada && <u />}<Rl ws={ws} /></span></div>)}</>;

const lineasPlan = [[94, 70], [96, 88, 92, 56], [90, 48]];
const momentos = ['Inicio', 'Desarrollo', 'Cierre'];

function QuizMini({ v }: { v: ValoresHerramienta }) {
  const tipos = v.preguntas === 'ALL_FORMATS' ? ['CHOICE', 'MULTIPLE', 'TRUE_FALSE', 'DEVELOPMENT'] : [String(v.preguntas)];
  return <>{Array.from({ length: Number(v.cantidad) }, (_, i) => {
    const tipo = tipos[i % tipos.length];
    return <div key={i} className="fmr-foxy-pre" data-tipo={tipo}><b>{i + 1}</b><span><Rl ws={[tipo === 'DEVELOPMENT' ? 88 : 74]} />
      {tipo === 'CHOICE' && <><s data-redonda="" /><s data-redonda="" data-llena="" /><s data-redonda="" /></>}
      {tipo === 'MULTIPLE' && <><s data-llena="" /><s /><s data-llena="" /></>}
      {tipo === 'TRUE_FALSE' && <><em>V</em><em>F</em></>}{tipo === 'DEVELOPMENT' && <u />}
    </span></div>;
  })}</>;
}

const Mini: Readonly<Record<FoxyVentanaId, (props: { v: ValoresHerramienta }) => ReactNode>> = {
  PLAN: ({ v }) => {
    const t = repartoDe(v), trae = lista(v.incluye);
    return <><div className="fmr-foxy-ruta" style={{ gridTemplateColumns: t.map(x => `minmax(3.6em,${x}fr)`).join(' ') }}>{t.map((m, i) => <span key={i}><b>{m}'</b>{momentos[i]}</span>)}</div>
      {momentos.map((nombre, i) => <div key={nombre}><h5>{nombre}</h5><Rl ws={lineasPlan[i]} /></div>)}
      {trae.includes('puesta') && <Glosa>Preguntas para la puesta en común</Glosa>}{trae.includes('adaptacion') && <Glosa tono="ojo">Apoyo para quien se traba</Glosa>}</>;
  },
  MATERIALS: ({ v }) => {
    const piezas = lista(v.piezas);
    if (piezas.includes('ficha')) return <><h5>Ficha del alumno</h5><Consignas n={4} /></>;
    if (piezas.includes('tarjetas')) return <><h5>Tarjetas para recortar</h5><div className="fmr-foxy-cartas">{Array.from({ length: Number(v.tarjetas) }, (_, i) => <i key={i} />)}</div></>;
    return <><h5>Ticket de salida</h5><Consignas n={2} /></>;
  },
  NOTE: ({ v }) => {
    const trae = lista(v.contenido), formato = String(v.formato);
    return <><h5>{{ apunte: 'La idea principal', 'guia-teorica': 'Sección 1', 'guia-lectura': 'Antes de leer', ficha: 'En una línea' }[formato]}</h5><Rl ws={[96, 90, 62]} />
      {trae.includes('ejemplo') && <Glosa>Ejemplo resuelto<Rl ws={[80, 50]} /></Glosa>}
      {formato !== 'ficha' && <><h5>{formato === 'guia-lectura' ? 'Durante la lectura' : formato === 'guia-teorica' ? 'Sección 2' : 'Cómo se aplica'}</h5><Rl ws={[94, 72]} /></>}
      {trae.includes('errores') && <Glosa tono="ojo">Cuidado con esto</Glosa>}{trae.includes('glosario') && <Glosa tono="palabra">Palabras del tema</Glosa>}
      {trae.includes('preguntas') && <><h5>Comprobá</h5><Rl ws={[66, 58]} /></>}</>;
  },
  ADAPT: ({ v }) => <div className="fmr-foxy-tres">{lista(v.versiones).map(k => <div key={k}><h5>{versionNombre[k]}</h5>
    {k === 'guiada' ? <><u /><u /><u /><u /></> : <Rl ws={k === 'desafio' ? [94, 88, 96, 80, 60] : [90, 74, 84, 50]} />}</div>)}</div>,
  ACTIVITY: ({ v }) => <><h5>Objetivo</h5><Rl ws={[84]} /><h5>Consignas</h5><Consignas n={v.dificultad === 'alto' ? 3 : 4} guiada={v.dificultad === 'facil'}
    ws={[90, v.dificultad === 'alto' ? 82 : 52]} />
    <Glosa>{{ rubrica: 'Se corrige con rúbrica', nota: 'Se corrige con nota de 0 a 10', sin: 'Lleva devolución, sin nota' }[String(v.corr)]}</Glosa></>,
  QUIZ: QuizMini,
  RUBRIC: ({ v }) => {
    const n = Number(v.niveles);
    return <div className="fmr-foxy-grilla" style={{ gridTemplateColumns: `1.5fr repeat(${n},1fr)` }}><b>Criterio</b>{Array.from({ length: n }, (_, i) => <b key={i}>Nivel {i + 1}</b>)}
      {Array.from({ length: Number(v.criterios) }, (_, f) => [<strong key={`c${f}`}><Rl ws={[80, 50]} /></strong>, ...Array.from({ length: n }, (_, i) => <span key={`${f}-${i}`}><Rl
        ws={[86, 60]} /></span>)])}</div>;
  },
};

const versionNombre: Readonly<Record<string, string>> = { guiada: 'Más guiada', estandar: 'Estándar', desafio: 'Con desafío' };
const piezaNombre: Readonly<Record<string, string>> = { ficha: 'Ficha del alumno', ticket: 'Ticket de salida', tarjetas: 'Tarjetas' };
/** Las hojas que se ven detrás de la primera. */
function detras(id: FoxyVentanaId, v: ValoresHerramienta): string[] {
  if (id === 'PLAN') return lista(v.incluye).filter(k => k === 'ficha' || k === 'ticket').map(k => piezaNombre[k]);
  if (id === 'MATERIALS') { const p = lista(v.piezas), primera = ['ficha', 'tarjetas', 'ticket'].find(k => p.includes(k));
    return p.filter(k => k !== primera).map(k => (k === 'tarjetas' ? `${v.tarjetas} tarjetas` : piezaNombre[k])); }
  return id === 'NOTE' ? Array.from({ length: Number(v.extension) - 1 }, (_, i) => `Hoja ${i + 2}`) : [];
}

function resumen(id: FoxyVentanaId, v: ValoresHerramienta): string {
  if (id === 'PLAN') { const t = repartoDe(v); return `${v.dur} minutos: ${t[0]} para empezar, ${t[1]} de desarrollo y ${t[2]} de cierre.`; }
  if (id === 'MATERIALS') { const n = lista(v.piezas).length; return n ? `${plural(n, 'material', 'materiales')} para imprimir, con las respuestas aparte.` : 'Elegí qué materiales necesitás.'; }
  if (id === 'NOTE') return `Alrededor de ${plural(Number(v.extension), 'hoja', 'hojas')} para leer.`;
  if (id === 'ADAPT') { const n = lista(v.versiones).length; return n ? `${plural(n, 'versión', 'versiones')} con el mismo objetivo.` : 'Elegí al menos una versión.'; }
  if (id === 'ACTIVITY') return `Pensada para ${v.minutos} minutos.`;
  if (id === 'RUBRIC') return `${v.criterios} criterios y ${v.niveles} niveles. Los pesos suman 100 %.`;
  const formato = quizFormats.find(([f]) => f === v.preguntas);
  return `${plural(Number(v.cantidad), 'pregunta', 'preguntas')}: ${(formato?.[0] === 'ALL_FORMATS' ? 'una mezcla de los cuatro tipos' : formato?.[1] ?? '').toLocaleLowerCase('es')}.`;
}

/** La hoja sola: también la usa la espera, mientras Foxy trabaja. */
export function HojaPrevia({ id, valores, titulo }: { id: FoxyVentanaId; valores: ValoresHerramienta; titulo: string }) {
  const Cuerpo = Mini[id];
  return <div className="fmr-foxy-papel"><div className="fmr-foxy-franja"><span>FoxMind</span><span>{foxyVentanas[id].corto}</span></div><h4>{titulo || 'Tu tema'}</h4><Cuerpo v={valores} /></div>;
}

export function FoxyPrevia({ id, valores, titulo, apoyo }: { id: FoxyVentanaId; valores: ValoresHerramienta; titulo: string; apoyo: string }) {
  const atras = detras(id, valores).slice(0, 2), clave = JSON.stringify(valores, (k, v) => (k === 'nota' ? undefined : v));
  return <div className="fmr-foxy-previa">
    <div key={clave} className="fmr-foxy-hojas" data-atras={atras.length} aria-hidden="true">
      {atras.map((nombre, i) => <div key={nombre} className="fmr-foxy-detras" data-i={i + 1}><span>{nombre}</span></div>).reverse()}
      <HojaPrevia id={id} valores={valores} titulo={titulo} />
    </div>
    <div className="fmr-foxy-mesa-pie" aria-live="polite"><p><b>{resumen(id, valores)}</b></p><p>{apoyo}</p>
      {typeof valores.grupo === 'string' && <p>{{ cuesta: 'Con más pasos y apoyo.', bien: 'Al ritmo habitual del grupo.', adelante: 'Con menos ayuda y más desafío.' }[valores.grupo]}</p>}</div>
  </div>;
}
