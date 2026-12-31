import { useState } from 'react';
import { FoxmindIcon, type IconKey } from '../../../../../../shared-ui/index.ts';
import { learningCover } from '../../../../../../shared-ui/covers.ts';
import { Nota, plural, Segmentado } from '../../../../../../shared-ui/rediseno/index.ts';
import { CampoCaja } from '../../../../../../shared-ui/rediseno/herramientas/index.ts';
import type { Classroom } from '../../../../features/foxy/index.ts';
import { fechaCorta, fechaDe, fechaLarga, isoEn, mesDe, otroMes, temasDelAula, type AulaCargada, type Falta, type Llevar } from './llevar-modelo.ts';

type Ayuda = { l: Llevar; cambiar: (cambio: Partial<Llevar>) => void };
const semana = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

/** Lo que se abre en un renglón queda entero a la vista. */
const alaVista = (caja: HTMLElement | null) => { caja?.scrollIntoView({ block: 'nearest' }); };

/** Un calendario chico: marca los días en que las aulas ya tienen otra entrega. */
function Calendario({ elegida, ocupados, onElegir }: { elegida: string; ocupados: readonly string[]; onElegir: (iso: string) => void }) {
  const hoy = isoEn(0), [mes, setMes] = useState((elegida || isoEn(7)).slice(0, 7)), { hueco, dias, nombre } = mesDe(mes);
  const mover = (event: React.KeyboardEvent<HTMLButtonElement>, iso: string) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!paso) return;
    event.preventDefault();
    const destino = dias[dias.indexOf(iso) + paso];
    event.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-dia="${destino}"]:not(:disabled)`)?.focus();
  };
  return <div className="fmr-foxy-cal">
    <div className="fmr-foxy-cal-cab">
      <button type="button" aria-label="Mes anterior" disabled={mes <= hoy.slice(0, 7)} onClick={() => setMes(otroMes(mes, -1))}><FoxmindIcon name="chevron-left" /></button>
      <b>{nombre}</b>
      <button type="button" aria-label="Mes siguiente" onClick={() => setMes(otroMes(mes, 1))}><FoxmindIcon name="chevron-right" /></button>
    </div>
    <div className="fmr-foxy-cal-dias">
      {semana.map(corto => <span key={corto} aria-hidden="true">{corto}</span>)}
      {dias.map((iso, i) => <button key={iso} type="button" data-dia={iso} aria-pressed={iso === elegida} disabled={iso < hoy} style={i ? undefined : { gridColumnStart: hueco + 1 }}
        aria-label={`${fechaLarga(iso)}${ocupados.includes(iso) ? ', ya hay otra entrega' : ''}`} onKeyDown={event => mover(event, iso)} onClick={() => onElegir(iso)}>
        {i + 1}{ocupados.includes(iso) && <i />}
      </button>)}
    </div>
    <p className="fmr-foxy-cal-pie"><i aria-hidden="true" />Ese día ya tienen otra entrega</p>
  </div>;
}

/** El plan del aula: se toca una unidad y se eligen sus temas. */
function ElegirTema({ aula, carga, elegidos, onCambio }: { aula: string; carga: AulaCargada; elegidos: readonly string[]; onCambio: (ids: string[]) => void }) {
  const temas = temasDelAula(carga.detalle), unidades = carga.detalle.units.filter(unidad => unidad.topics.length);
  const [abierta, setAbierta] = useState(() => temas.find(tema => tema.id === elegidos[0])?.unitId ?? unidades[0]?.id);
  if (!unidades.length) return <p className="fmr-foxy-vacio">Esta aula todavía no tiene temas en su plan. Agregalos en el aula para poder llevarle algo.</p>;
  return <>
    <Segmentado clase="fmr-foxy-unidades" etiqueta={`Unidades de ${aula}`} valor={abierta ?? ''} onElegir={setAbierta}
      opciones={unidades.map((unidad, i) => ({ valor: unidad.id ?? '', contenido: <><small>Unidad {i + 1}</small><b>{unidad.name}</b></> }))} />
    <div className="fmr-foxy-chips">
      {temas.filter(tema => tema.unitId === abierta).map(tema => <label key={tema.id} className="fmr-foxy-chip">
        <input type="checkbox" checked={elegidos.includes(tema.id)} onChange={() => {
          const delaUnidad = elegidos.filter(id => temas.find(item => item.id === id)?.unitId === tema.unitId);
          onCambio(delaUnidad.includes(tema.id) ? delaUnidad.filter(id => id !== tema.id) : [...delaUnidad, tema.id]);
        }} /><span>{tema.name}</span></label>)}
    </div>
  </>;
}

function Dato({ icono, rotulo, valor, falta, abierto, onClick }: { icono: IconKey; rotulo: string; valor: string; falta?: boolean; abierto: boolean; onClick: () => void }) {
  return <button type="button" className="fmr-foxy-dato" data-falta={falta ? '' : undefined} aria-expanded={abierto} onClick={onClick}>
    <FoxmindIcon name={icono} /><span><small>{rotulo}</small><b>{valor}</b></span></button>;
}

/** Segunda parte de «Llevar al aula»: las aulas, el tema de cada una y la fecha de entrega. */
export function LlevarAulas({ l, cambiar, aulas, cargadas, errores, onAula, falta }: Ayuda & {
  aulas: readonly Classroom[]; cargadas: Readonly<Record<string, AulaCargada>>; errores: Readonly<Record<string, string>>;
  onAula: (id: string) => void; falta: Falta | null;
}) {
  const act = l.destino === 'act', varias = l.aulas.length > 1;
  /** Con una sola aula, su fecha y la general son la misma. */
  const ponerFecha = (iso: string, modo: Llevar['modo'], aula?: string) => {
    if (!aula || !varias) return cambiar({ fecha: iso, modo, fechas: {} });
    const { [aula]: _, ...resto } = l.fechas;
    cambiar({ fechas: iso === l.fecha ? resto : { ...resto, [aula]: iso }, mira: aula });
  };
  const alternar = (id: string, que: 'tema' | 'fecha') => cambiar({ abre: l.abre?.id === id && l.abre.que === que ? null : { id, que }, mira: id });
  const fila = (aula: Classroom) => {
    const si = l.aulas.includes(aula.id), carga = cargadas[aula.id], abre = si && l.abre?.id === aula.id ? l.abre.que : null, fecha = fechaDe(l, aula.id);
    const elegidos = l.temas[aula.id] ?? [], nombres = carga ? temasDelAula(carga.detalle).filter(tema => elegidos.includes(tema.id)).map(tema => tema.name) : [];
    const choque = act && si && fecha ? carga?.entregas.find(item => item.fecha === fecha) : undefined;
    return <div key={aula.id} className="fmr-foxy-fila" data-si={si ? '' : undefined} data-campo={`tema-${aula.id}`}>
      <label className="fmr-foxy-fila-c"><input type="checkbox" checked={si} onChange={() => onAula(aula.id)} /><img src={learningCover(aula.coverKey)} alt="" />
        <span><b>{aula.name}</b><small>{[aula.division, aula.subject !== aula.name ? aula.subject : ''].filter(Boolean).join(', ')}</small></span><em aria-hidden="true">
          <FoxmindIcon name="check" /></em></label>
      {si && !carga && (errores[aula.id] ? <Nota tono="error" rol="alert">{errores[aula.id]}</Nota> : <p className="fmr-foxy-ayuda" role="status">Buscando los temas del aula…</p>)}
      {si && carga && <div className="fmr-foxy-datos" data-uno={act ? undefined : ''}>
        <Dato icono="book" rotulo="Tema" valor={nombres.length > 2 ? plural(nombres.length, 'tema', 'temas') : nombres.join(', ') || (act ? 'Elegí dónde va' : 'Sin tema: material adicional')}
          falta={act && !nombres.length} abierto={abre === 'tema'} onClick={() => alternar(aula.id, 'tema')} />
        {act && <Dato icono="calendar" rotulo="Entregan" valor={fechaCorta(fecha)} abierto={abre === 'fecha'} onClick={() => alternar(aula.id, 'fecha')} />}
      </div>}
      {choque && <p className="fmr-foxy-choque"><FoxmindIcon name="help" />Ese día ya entregan «{choque.titulo}».</p>}
      {abre && carga && <div key={abre} ref={alaVista} className="fmr-foxy-abre">{abre === 'tema'
        ? <ElegirTema aula={aula.name} carga={carga} elegidos={elegidos} onCambio={ids => cambiar({ temas: { ...l.temas, [aula.id]: ids }, mira: aula.id })} />
        : <Calendario elegida={fecha} ocupados={carga.entregas.map(item => item.fecha)} onElegir={iso => ponerFecha(iso, 'otro', aula.id)} />}</div>}
      {falta?.campo === `tema-${aula.id}` && <p className="fmr-foxy-falta" role="alert">{falta.texto}</p>}
    </div>;
  };
  const atajos: [Llevar['modo'], string][] = [['7', 'Una semana'], ['14', 'Dos semanas'], ['otro', 'Otro día'], ['sin', 'Sin fecha']];
  return <>
    <CampoCaja k="aulas" rotulo="A qué aulas" falta={falta?.campo === 'aulas' ? falta.texto : undefined}><div className="fmr-foxy-filas">{aulas.map(fila)}</div></CampoCaja>
    {act && <CampoCaja k="fecha" rotulo={varias ? 'Hasta cuándo entregan todas' : 'Hasta cuándo entregan'}>
      <Segmentado clase="fmr-foxy-atajos" etiqueta="Plazo de entrega" valor={l.modo} opciones={atajos.map(([modo, texto]) => ({ valor: modo, contenido: <b>{texto}</b> }))}
        onElegir={modo => ponerFecha(modo === 'sin' ? '' : modo === 'otro' ? l.fecha || isoEn(7) : isoEn(Number(modo)), modo)} />
      {l.modo === 'otro' && <Calendario elegida={l.fecha} ocupados={l.aulas.flatMap(id => cargadas[id]?.entregas.map(item => item.fecha) ?? [])} onElegir={iso => ponerFecha(iso, 'otro')} />}
      <p className="fmr-foxy-ayuda">{varias ? 'Si un aula necesita otra fecha, cambiala en su renglón.'
        : l.fecha ? `Cierra el ${fechaLarga(l.fecha)} a las 23:59.` : 'La pueden entregar cuando quieran.'}</p>
    </CampoCaja>}
  </>;
}
