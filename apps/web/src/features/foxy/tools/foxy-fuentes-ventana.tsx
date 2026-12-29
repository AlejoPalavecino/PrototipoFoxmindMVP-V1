import { useEffect, useEffectEvent, useId, useState } from 'react';
import { FoxmindIcon, type IconKey } from '../../../../../shared-ui/index.ts';
import { Boton, EstadoCarga, Nota, ZonaSubida, plural } from '../../../../../shared-ui/rediseno/index.ts';
import type { FoxySource } from '../api/foxy-client';
import type { FoxyContextPreview } from '../context/foxy-context-picker';
import { CampoCaja, OpcionDibujada } from './foxy-campos';

/** Los topes vigentes de un pedido: 20 fuentes y 6 documentos, contando los archivos del chat. */
export const MAX_FUENTES = 20, MAX_DOCUMENTOS = 6;
export const SUBIDA = { accept: '.pdf,.doc,.docx,.ppt,.pptx', maxBytes: 20_000_000 };

export type MaterialVentana = { id: string; titulo: string; detalle: string; temas: readonly string[]; disponible: boolean; documentos: number };
export type FuentesVentana = {
  /** Hay un aula: se puede leer entera o elegir materiales. */
  conAula: boolean; materiales: readonly MaterialVentana[];
  /** Los archivos privados del chat: Foxy siempre los lee. */
  adjuntos: readonly { id: string; titulo: string }[];
  /** Quedan materiales por traer. */
  hayMas?: boolean; onCargar?: () => Promise<unknown> | void; onSubir?: (id: string, archivo: File) => Promise<void>;
};

export const materialesDe = (items: readonly FoxySource[]): MaterialVentana[] => items.map(item => ({ id: item.sourceId, titulo: item.title, temas: item.topicIds ?? [],
  detalle: item.available ? [item.extension?.replace('.', '').toUpperCase(), item.documentCount > 1 && plural(item.documentCount, 'documento', 'documentos')].filter(Boolean).join(', ')
    || 'Material del aula'
    : 'Foxy no puede leerlo', disponible: item.available, documentos: item.documentCount }));
/** Los del borrador de una conversación: el aula ya los listó, todavía sin temas. */
export const materialesDeBorrador = (items: FoxyContextPreview['materials']): MaterialVentana[] =>
  items.map(item => ({ id: `material:${item.id}`, titulo: item.title, detalle: item.kind ?? 'Material del aula', temas: [], disponible: true, documentos: 1 }));

const icono = (detalle: string): IconKey => (/PPT/u.test(detalle) ? 'presentation' : 'file');

function Tarjeta({ item, tipo, name, elegida, frenada, onChange }: { item: MaterialVentana; tipo: 'radio' | 'checkbox'; name: string; elegida: boolean; frenada: boolean; onChange: () => void }) {
  return <label className="fmr-foxy-fuente" data-no={item.disponible && !frenada ? undefined : ''}>
    <input type={tipo} name={name} value={item.id} checked={elegida} disabled={!item.disponible || frenada} onChange={onChange} />
    <i className="fmr-foxy-tapa" aria-hidden="true"><FoxmindIcon name={icono(item.detalle)} /></i>
    <span><b>{item.titulo}</b><small>{item.detalle}</small></span>
    <em aria-hidden="true"><FoxmindIcon name="check" /></em>
  </label>;
}

/** La parte «Fuentes» de una herramienta: toda el aula o los materiales que se elijan, más los archivos de este chat. */
export function FoxyFuentesVentana({ conAula, materiales, adjuntos, hayMas, onCargar, onSubir, unica = false, name, temas, elegidas, falta, onElegir }: FuentesVentana & {
  /** La herramienta parte de un solo material. */
  unica?: boolean; name: string; temas: readonly string[]; elegidas: readonly string[] | null; falta?: string; onElegir: (ids: string[] | null) => void;
}) {
  const id = useId(), [subiendo, setSubiendo] = useState(false),
    [cargando, setCargando] = useState(() => conAula && !materiales.length && !!onCargar && (unica || elegidas !== null)), [falla, setFalla] = useState('');
  const elige = unica || (conAula && elegidas !== null), tipo = unica ? 'radio' as const : 'checkbox' as const;
  const documentos = adjuntos.length + materiales.filter(item => elegidas?.includes(item.id)).reduce((total, item) => total + item.documentos, 0);
  const cargar = async () => { setCargando(true); try { await onCargar?.(); } finally { setCargando(false); } };
  // Los materiales se piden recién cuando hacen falta: al abrir si ya se están eligiendo, o al tocar «Elijo yo».
  const faltan = conAula && !materiales.length && !!onCargar;
  const primera = useEffectEvent(() => { if (elige && faltan) void Promise.resolve(onCargar()).finally(() => setCargando(false)); });
  useEffect(() => { primera(); }, []);
  async function subir(archivo: File) {
    const nuevo = crypto.randomUUID();
    setSubiendo(true); setFalla('');
    try { await onSubir!(nuevo, archivo); if (unica) onElegir([nuevo]); }
    catch (failure) { setFalla(failure instanceof Error ? failure.message : 'No pudimos sumar el archivo. Volvé a intentar.'); }
    finally { setSubiendo(false); }
  }
  const alternar = (valor: string) => onElegir(unica ? [valor] : elegidas?.includes(valor) ? elegidas.filter(item => item !== valor) : [...elegidas ?? [], valor]);
  const cerca = materiales.filter(item => item.temas.some(tema => temas.includes(tema))), resto = materiales.filter(item => !cerca.includes(item));
  const grupo = (titulo: string, items: readonly MaterialVentana[]) => items.length > 0 && <>
    <p className="fmr-foxy-sub">{titulo}</p>
    <div className="fmr-foxy-fuentes-v">{items.map(item => <Tarjeta key={item.id} item={item} tipo={tipo} name={`${name}-fuente`} elegida={!!elegidas?.includes(item.id)}
      frenada={!unica && !elegidas?.includes(item.id) && ((elegidas?.length ?? 0) >= MAX_FUENTES || documentos + item.documentos > MAX_DOCUMENTOS)} onChange={() => alternar(item.id)} />)}</div>
  </>;
  const propios = adjuntos.map(item => ({ id: item.id, titulo: item.titulo, detalle: 'Sólo de este chat', temas: [], disponible: true, documentos: 1 }));
  return <>
    <CampoCaja k="fuentes" rotulo={unica ? 'Qué material querés adaptar' : 'Qué lee Foxy'} falta={falta}>
      {conAula && !unica && <div className="fmr-foxy-ops" data-n={2} data-desc="">
        <OpcionDibujada tipo="radio" name={`${name}-lee`} campo="lee" valor="aula" label="Toda el aula" desc="El plan, los materiales y las actividades" elegida={!elige}
          onChange={() => onElegir(null)} />
        <OpcionDibujada tipo="radio" name={`${name}-lee`} campo="lee" valor="elijo" label="Elijo yo" desc="Sólo los materiales que marques" elegida={elige}
          onChange={() => { onElegir([]); if (faltan) void cargar(); }} />
      </div>}
      {elige && conAula && <div className="fmr-foxy-elige">
        {cerca.length ? <>{grupo('De los temas que elegiste', cerca)}{grupo('Del resto del aula', resto)}</> : grupo('Los materiales del aula', resto)}
        {cargando ? <EstadoCarga texto="Buscando los materiales del aula" />
          : !materiales.length && <p className="fmr-foxy-vacio">El aula todavía no tiene materiales. Podés sumar un archivo acá abajo.</p>}
        {hayMas && !cargando && <div className="fmr-acc"><Boton tamano="ch" onClick={() => void cargar()}>Ver más materiales</Boton></div>}
        {!unica && <p className="fmr-foxy-ayuda">{`Llevás ${documentos} de ${MAX_DOCUMENTOS} documentos posibles por pedido.`}</p>}
      </div>}
      {!conAula && !adjuntos.length && <p className="fmr-foxy-vacio">{unica ? 'Sin un aula elegida, sumá acá el archivo que querés adaptar.'
        : 'Sin un aula elegida, Foxy usa lo que sabe y los archivos que sumes acá.'}</p>}
      {unica && adjuntos.length > 0 && grupo('Los archivos de este chat', propios)}
    </CampoCaja>
    <CampoCaja k="archivos" rotulo="Archivos sólo para este chat" opcional={!unica}>
      {!unica && adjuntos.length > 0 && <ul className="fmr-foxy-fuentes-v">{adjuntos.map(item => <li key={item.id} className="fmr-foxy-fuente" data-fija="">
        <i className="fmr-foxy-tapa" aria-hidden="true"><FoxmindIcon name="file" /></i><span><b>{item.titulo}</b><small>Foxy también lo lee</small></span></li>)}</ul>}
      {subiendo ? <EstadoCarga texto="Subiendo y comprobando el archivo" />
        : onSubir && <ZonaSubida id={`${id}-subida`} titulo="Sumá un archivo" ayuda="PDF, Word o PowerPoint, hasta 20 MB" {...SUBIDA} disabled={adjuntos.length >= MAX_DOCUMENTOS}
          onArchivos={([archivo]) => void subir(archivo)} onRechazo={() => setFalla('Elegí un PDF, Word o PowerPoint de hasta 20 MB.')} />}
      {falla && <Nota tono="error" rol="alert">{falla}</Nota>}
    </CampoCaja>
    {conAula && <p className="fmr-foxy-ayuda">Foxy trabaja sólo con lo que lee acá. Si no alcanza, te dice qué le falta.</p>}
  </>;
}
