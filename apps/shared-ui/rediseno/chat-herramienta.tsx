'use client';
import { useId, useRef, useState, type ReactNode } from 'react';
import { FoxmindIcon } from '../FoxmindIcon';
import { Dialogo } from './capas';
import { ListaTemas } from './lista-temas';
import { Nota } from './Nota';
import { Boton, Campo, TarjetasOpcion } from './formulario';
import { porcentajeUsado, type EstadoSaldo } from './saldo';
import { diaRenovacion } from './texto';

// Ventana de una herramienta del chat común (corte 8, parte 8b), tomada de FM.herramienta en design/foxmind-rediseno/js/chat.js.
// La pantalla define las etapas y los campos; la ventana valida y devuelve los valores. No llama a la IA.

export type ValorCampo = string | number | readonly string[];
export type ValoresHerramienta = Readonly<Record<string, ValorCampo>>;
export type OpcionCampo = { valor: string; label: string; desc?: string; /** La unidad de un tema: la lista los agrupa. */ grupo?: string };
type Base = { k: string; rotulo: string; opcional?: boolean; ancho?: boolean; /** El campo se muestra sólo si devuelve verdadero. */ si?: (valores: ValoresHerramienta) => boolean };
export type CampoHerramienta = Base & (
  | { tipo: 'temas'; vacio?: string; /** Se elige uno solo. */ uno?: boolean }
  | { tipo: 'op'; opciones: readonly OpcionCampo[] }
  | { tipo: 'multi'; opciones: readonly OpcionCampo[] }
  | { tipo: 'num'; min: number; max: number; ayuda?: string }
  | { tipo: 'fecha' }
  | { tipo: 'texto'; ejemplo?: string }
);
export type SaldoVentana = { estado: EstadoSaldo; ver: () => void };
export type EtapaHerramienta = { titulo: string; campos: readonly CampoHerramienta[] };

export const camposVisibles = (etapa: EtapaHerramienta, valores: ValoresHerramienta) => etapa.campos.filter(campo => !campo.si || campo.si(valores));
const lista = (valor: ValorCampo | undefined): readonly string[] => (Array.isArray(valor) ? valor : []);
const texto = (valor: ValorCampo | undefined) => (typeof valor === 'string' ? valor : valor === undefined ? '' : String(valor));

/**
 * Qué falta para avanzar en la etapa, o `null` si está completa. Con plan, los temas se eligen de la lista; sin plan, se escriben.
 * `valida` agrega las reglas propias de la herramienta y se consulta al final, como en la maqueta.
 */
export function faltaEnEtapa(etapa: EtapaHerramienta, valores: ValoresHerramienta, conPlan: boolean, valida?: (valores: ValoresHerramienta, etapa: number) => string | null, indice = 0) {
  for (const campo of camposVisibles(etapa, valores)) {
    if (campo.opcional) continue;
    if (campo.tipo === 'temas' && !(conPlan ? lista(valores[campo.k]).length : texto(valores[campo.k]).trim())) {
      return { k: campo.k, mensaje: conPlan ? 'Elegí al menos un tema' : 'Contale a Foxy sobre qué tema' };
    }
    if ((campo.tipo === 'texto' || campo.tipo === 'fecha') && !texto(valores[campo.k]).trim()) return { k: campo.k, mensaje: `Completá «${campo.rotulo}»` };
    if (campo.tipo === 'op' && !texto(valores[campo.k])) return { k: campo.k, mensaje: `Elegí una opción en «${campo.rotulo}»` };
  }
  const propia = valida?.(valores, indice);
  return propia ? { k: null, mensaje: propia } : null;
}

/** Marca o desmarca una opción. Devuelve `null` si quedaría vacía: siempre queda al menos una. */
export function alternarOpcion(actual: readonly string[], valor: string): string[] | null {
  if (!actual.includes(valor)) return [...actual, valor];
  return actual.length === 1 ? null : actual.filter(item => item !== valor);
}

/** Suma o resta sin salir del rango del campo. */
export const ajustarNumero = (actual: number, paso: number, min: number, max: number) => Math.max(min, Math.min(max, actual + paso));

/**
 * Ventana de una herramienta: etapas numeradas, campos tipados, validación al avanzar y un pie con el contexto.
 * El error se muestra en el campo y queda anunciado; el último paso entrega los valores con `onEnviar`.
 */
export function VentanaHerramienta({ nombre, sub, etapas, inicial, contexto, ok, temas, saldo, valida, ocupado = false, error, onEnviar, onClose }: {
  nombre: string; sub?: string; etapas: readonly EtapaHerramienta[]; inicial: ValoresHerramienta; contexto: string; ok: string;
  /** Temas del plan del aula o la carpeta. Sin plan, el tema se escribe. */
  temas?: readonly OpcionCampo[];
  /** El saldo de IA que ya escucha el menú: agotado, se avisa acá antes de enviar. Sin dato, decide el servidor. */
  saldo?: SaldoVentana | null;
  valida?: (valores: ValoresHerramienta, etapa: number) => string | null; onEnviar: (valores: ValoresHerramienta) => void; onClose: () => void;
  /** Mientras la pantalla envía: el pie no se repite ni se cierra. `error` es la falla del envío, con los valores intactos. */
  ocupado?: boolean; error?: string | null;
}) {
  const [valores, setValores] = useState<ValoresHerramienta>(inicial), [etapa, setEtapa] = useState(0);
  const [falla, setFalla] = useState<{ k: string | null; mensaje: string } | null>(null), [aviso, setAviso] = useState('');
  const s = saldo?.estado.snapshot, sinSaldo = !!s && porcentajeUsado(s) >= 100, [avisoSaldo, setAvisoSaldo] = useState(false);
  const id = useId(), cuerpo = useRef<HTMLDivElement>(null);
  const ultima = etapa === etapas.length - 1, conPlan = Boolean(temas?.length);
  const poner = (k: string, valor: ValorCampo) => { setValores(actual => ({ ...actual, [k]: valor })); setFalla(null); setAviso(''); };
  const enfocarCampos = () => requestAnimationFrame(() => cuerpo.current?.querySelector<HTMLElement>('input, textarea, button')?.focus());
  function avanzar() {
    const falta = faltaEnEtapa(etapas[etapa], valores, conPlan, valida, etapa);
    if (falta) {
      setFalla(falta);
      requestAnimationFrame(() => cuerpo.current?.querySelector<HTMLElement>(falta.k ? `[data-campo="${falta.k}"] :is(input, textarea, button)` : 'input, textarea, button')?.focus());
      return;
    }
    if (!ultima) { setEtapa(etapa + 1); enfocarCampos(); return; }
    if (sinSaldo) return setAvisoSaldo(true);
    if (!ocupado) onEnviar(valores);
  }
  function retroceder() {
    if (!etapa) return onClose();
    setEtapa(etapa - 1); setFalla(null); enfocarCampos();
  }
  const pie = <>
    <span className="fmr-hz-ctx"><FoxmindIcon name="book" /><span>{contexto}</span></span>
    <Boton onClick={retroceder} disabled={ocupado}>{etapa ? 'Atrás' : 'Cancelar'}</Boton>
    <Boton variante="primario" ocupado={ocupado} onClick={avanzar}>{ultima ? ok : 'Siguiente'}<FoxmindIcon name="arrow-right" /></Boton>
  </>;
  return <Dialogo ancho titulo={nombre} sub={sub} pie={pie} onClose={() => { if (!ocupado) onClose(); }}>
    {etapas.length > 1 && <ol className="fmr-hz-etapas" aria-label="Etapas">
      {etapas.map((item, indice) => <li key={item.titulo} data-estado={indice < etapa ? 'hecha' : indice === etapa ? 'ahora' : 'falta'} aria-current={indice === etapa ? 'step' : undefined}>
        <b aria-hidden="true">{indice < etapa ? <FoxmindIcon name="check" /> : indice + 1}</b><span>{item.titulo}</span>
      </li>)}
    </ol>}
    <div ref={cuerpo} className="fmr-hz-campos">
      {camposVisibles(etapas[etapa], valores).map(campo => <CampoVentana key={campo.k} id={`${id}-${campo.k}`} campo={campo} valor={valores[campo.k]} temas={temas}
        error={falla?.k === campo.k ? falla.mensaje : undefined} onCambio={valor => poner(campo.k, valor)} onAviso={setAviso} />)}
    </div>
    {falla && falla.k === null && <p className="fmr-falla" role="alert">{falla.mensaje}</p>}
    {error && !falla && <p className="fmr-falla" role="alert">{error}</p>}
    {avisoSaldo && sinSaldo && <Nota tono="aviso" rol="alert" como="div" titulo="Usaste todo tu saldo de IA de este mes">
      <p>{`Foxy vuelve a responder el ${diaRenovacion(s.renewsAt)}. Lo que elegiste queda en su lugar.`}</p>
      <Boton tamano="ch" onClick={() => saldo!.ver()}>Ver en qué lo usé</Boton>
    </Nota>}
    <p className="fmr-solo-lector" role="status">{falla?.k ? falla.mensaje : aviso}</p>
  </Dialogo>;
}

function CampoVentana({ id, campo, valor, temas, error, onCambio, onAviso }: {
  id: string; campo: CampoHerramienta; valor: ValorCampo | undefined; temas?: readonly OpcionCampo[]; error?: string;
  onCambio: (valor: ValorCampo) => void; onAviso: (texto: string) => void;
}) {
  const rotulo = campo.opcional ? `${campo.rotulo} (opcional)` : campo.rotulo, clase = campo.ancho || campo.tipo === 'temas' ? 'fmr-hz-campo fmr-hz-ancho' : 'fmr-hz-campo';
  const falla = error && <p className="fmr-falla" id={`${id}-error`}>{error}</p>;
  if (campo.tipo === 'temas' && !temas?.length) {
    return <div className={clase} data-campo={campo.k}>
      <Campo id={id} label={rotulo} value={texto(valor)} placeholder="Ej.: ecuaciones con paréntesis" error={error} onChange={event => onCambio(event.target.value)} />
    </div>;
  }
  if (campo.tipo === 'temas') return <CampoTemas id={id} rotulo={rotulo} campo={campo} temas={temas!} elegidas={lista(valor)} falla={falla}
    describe={error ? `${id}-error` : undefined} onCambio={onCambio} />;
  if (campo.tipo === 'multi') {
    const elegidas = lista(valor);
    return <fieldset className={`${clase} fmr-tarjetas`} data-campo={campo.k} aria-describedby={error ? `${id}-error` : undefined}>
      <legend>{rotulo}</legend>
      <div>{campo.opciones.map(opcion => <label key={opcion.valor} className="fmr-opcion fmr-hz-multi">
        <input type="checkbox" name={id} value={opcion.valor} aria-label={opcion.label} checked={elegidas.includes(opcion.valor)} onChange={() => {
          const nuevas = alternarOpcion(elegidas, opcion.valor);
          if (nuevas) onCambio(nuevas); else onAviso('Dejá al menos una opción marcada');
        }} />
        <span className="fmr-hz-tilde" aria-hidden="true"><FoxmindIcon name="check" /></span>
        <span><strong>{opcion.label}</strong>{opcion.desc && <small>{opcion.desc}</small>}</span>
      </label>)}</div>
      {falla}
    </fieldset>;
  }
  if (campo.tipo === 'op') {
    return <div className={clase} data-campo={campo.k}>
      <TarjetasOpcion id={id} name={id} label={rotulo} options={campo.opciones.map(opcion => ({ value: opcion.valor, titulo: opcion.label, desc: opcion.desc }))}
        value={texto(valor)} onChange={onCambio} ayuda={error} />
    </div>;
  }
  if (campo.tipo === 'num') {
    const n = typeof valor === 'number' ? valor : campo.min;
    return <div className={clase} data-campo={campo.k}>
      <span className="fmr-hz-rotulo" id={`${id}-rotulo`}>{rotulo}</span>
      <div className="fmr-hz-num" role="group" aria-labelledby={`${id}-rotulo`}>
        <Boton tamano="ch" aria-label="Una menos" disabled={n <= campo.min} onClick={() => onCambio(ajustarNumero(n, -1, campo.min, campo.max))}>−</Boton>
        <output aria-live="polite">{n}</output>
        <Boton tamano="ch" aria-label="Una más" disabled={n >= campo.max} onClick={() => onCambio(ajustarNumero(n, 1, campo.min, campo.max))}>+</Boton>
        {campo.ayuda && <span className="fmr-ayuda">{campo.ayuda}</span>}
      </div>
    </div>;
  }
  if (campo.tipo === 'texto') return <div className={`${clase} fmr-campo`} data-campo={campo.k}>
    <label htmlFor={id}>{rotulo}</label>
    {/* Crece con lo escrito. El pedido viaja en renglones propios: un salto de línea se guarda como espacio. */}
    <textarea id={id} className="fmr-entrada" rows={1} value={texto(valor)} placeholder={campo.ejemplo} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
      onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} onChange={event => onCambio(event.target.value.replace(/\s*\n\s*/gu, ' '))} />
    {falla}
  </div>;
  return <div className={clase} data-campo={campo.k}>
    <Campo id={id} label={rotulo} type="date" value={texto(valor)} error={error} onChange={event => onCambio(event.target.value)} />
  </div>;
}

const FICHAS = 4;

/** Los temas elegidos como fichas; «Cambiar» abre la lista del plan, por unidad. Sin ninguno elegido, la lista ya está a la vista. */
function CampoTemas({ id, rotulo, campo, temas, elegidas, falla, describe, onCambio }: {
  id: string; rotulo: string; campo: CampoHerramienta & { tipo: 'temas' }; temas: readonly OpcionCampo[]; elegidas: readonly string[]; falla: ReactNode; describe?: string;
  onCambio: (valor: ValorCampo) => void;
}) {
  const [abierta, setAbierta] = useState(!campo.opcional && !elegidas.length), marcadas = temas.filter(tema => elegidas.includes(tema.valor));
  return <fieldset className="fmr-hz-campo fmr-hz-ancho" data-campo={campo.k} aria-describedby={describe}>
    <legend>{rotulo}</legend>
    <div className="fmr-hz-temas">
      {marcadas.length === 0 && <span className="fmr-ayuda">{campo.vacio ?? 'Todavía no elegiste ninguno.'}</span>}
      {marcadas.slice(0, FICHAS).map(tema => <span key={tema.valor} className="fmr-hz-ficha">{tema.label}</span>)}
      {marcadas.length > FICHAS && <span className="fmr-hz-ficha">{`y ${marcadas.length - FICHAS} más`}</span>}
      <Boton tamano="ch" aria-expanded={abierta} aria-controls={`${id}-lista`} onClick={() => setAbierta(!abierta)}>
        <FoxmindIcon name="list-checks" />{abierta ? 'Listo' : marcadas.length ? 'Cambiar' : 'Elegir temas'}
      </Boton>
    </div>
    <div id={`${id}-lista`} className="fmr-hz-lista" hidden={!abierta}>
      {abierta && <ListaTemas nombre={rotulo} temas={temas} elegidos={elegidas} uno={campo.uno} onCambio={onCambio} />}
    </div>
    {falla}
  </fieldset>;
}
