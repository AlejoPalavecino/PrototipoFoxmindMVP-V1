import { FoxmindIcon, type IconKey } from '../../../../../../shared-ui/index.ts';
import { Boton, plural, rediseñoFoxy } from '../../../../../../shared-ui/rediseno/index.ts';
import { CampoCaja, OpcionDibujada } from '../../../../../../shared-ui/rediseno/herramientas/index.ts';
import { repartirIgual } from '../../../../features/foxy/index.ts';
import { consignaNueva, pesoTotal, textoDe, type ConsignaEditable, type Correccion, type Creacion, type Falta, type Llevar, type Texto } from './llevar-modelo.ts';

const formas: [Correccion, string, string][] = [['rubrica', 'Con rúbrica', 'Criterios y pesos'], ['nota', 'Con nota', 'De 0 a 10'], ['sin', 'Sin nota', 'Sólo devolución']];
type Accion = 'subir' | 'bajar' | 'quitar';

function UnaConsigna({ item, i, n, onCambio, onAccion }: { item: ConsignaEditable; i: number; n: number; onCambio: (cambio: Partial<ConsignaEditable>) => void; onAccion: (accion: Accion) => void }) {
  const botones: [Accion, IconKey, string, boolean][] = [['subir', 'chevron-up', 'Subir', i === 0], ['bajar', 'chevron-down', 'Bajar', i === n - 1], ['quitar', 'trash', 'Quitar', n === 1]];
  return <div className="fmr-foxy-cons" data-campo={`d-${i}`}>
    <b className="fmr-foxy-num" aria-hidden="true">{i + 1}</b>
    <div>
      <input value={item.t} maxLength={120} placeholder="Título, si querés" aria-label={`Título de la consigna ${i + 1}`} onChange={event => onCambio({ t: event.target.value })} />
      <textarea rows={1} value={item.d} aria-label={`Consigna ${i + 1}`} onChange={event => onCambio({ d: event.target.value })} />
    </div>
    <div className="fmr-foxy-cons-b">{botones.map(([accion, icono, texto, no]) => <button key={accion} type="button" aria-label={`${texto} la consigna ${i + 1}`} disabled={no}
      onClick={() => onAccion(accion)}>
      <FoxmindIcon name={icono} /></button>)}</div>
  </div>;
}

function Pesos({ l, cambiar }: { l: Llevar; cambiar: (cambio: Partial<Llevar>) => void }) {
  const total = pesoTotal(l), poner = (i: number, cambio: Partial<Llevar['criterios'][number]>) => cambiar({ criterios: l.criterios.map((c, k) => (k === i ? { ...c, ...cambio } : c)) });
  return <div className="fmr-foxy-pesos" data-campo="criterios">
    <div className="fmr-foxy-pila" aria-hidden="true">{l.criterios.map((c, i) => <i key={i} data-p={i % 4} style={{ flexGrow: c.weight }}>{c.weight || ''}</i>)}</div>
    {l.criterios.map((c, i) => <div key={i} className="fmr-foxy-peso">
      <i data-p={i % 4} aria-hidden="true" />
      <input value={c.name} maxLength={120} aria-label={`Criterio ${i + 1}`} onChange={event => poner(i, { name: event.target.value })} />
      <div className="fmr-foxy-mm">
        <button type="button" aria-label={`Bajar el peso de ${c.name}`} disabled={c.weight <= 5} onClick={() => poner(i, { weight: Math.max(5, c.weight - 5) })}>−</button><b>{c.weight} %</b>
        <button type="button" aria-label={`Subir el peso de ${c.name}`} disabled={c.weight >= 95} onClick={() => poner(i, { weight: Math.min(95, c.weight + 5) })}>+</button>
      </div>
      <button type="button" className="fmr-foxy-peso-q" aria-label={`Quitar el criterio ${c.name}`} disabled={l.criterios.length === 1}
        onClick={() => cambiar({ criterios: repartirIgual(l.criterios.filter((_, k) => k !== i)) })}>
        <FoxmindIcon name="trash" /></button>
    </div>)}
    <div className="fmr-foxy-suma" data-mal={total === 100 ? undefined : ''}>
      <p>{total === 100 ? 'Los pesos suman 100 %.' : `Los pesos suman ${total} %. Tienen que sumar 100 %.`}</p>
      <Boton tamano="ch" onClick={() => cambiar({ criterios: repartirIgual(l.criterios) })}>Repartir igual</Boton>
      <Boton tamano="ch" disabled={l.criterios.length >= 12} onClick={() => cambiar({ criterios: repartirIgual([...l.criterios, { name: '', description: '', weight: 0 }]) })}>Sumar un criterio</Boton>
    </div>
  </div>;
}

/** Tercera parte de «Llevar al aula»: la consigna que van a leer, en renglones que se ordenan, y cómo se corrige. */
export function LlevarConsigna({ l, cambiar, creacion, falta, onPedir }: { l: Llevar; cambiar: (cambio: Partial<Llevar>) => void; creacion: Creacion; falta: Falta | null; onPedir?: () => void }) {
  const texto = textoDe(l);
  const poner = (cambio: Partial<Texto>) => cambiar({ textos: { ...l.textos, [l.pieza]: { ...texto, ...cambio } } });
  const aviso = (campo: string) => falta?.campo === campo && <p className="fmr-foxy-falta" role="alert">{falta.texto}</p>;
  if (l.destino === 'mat') return <>
    <div className="fmr-foxy-txt" data-campo="titulo"><label htmlFor="ll-titulo">Título</label>
      <input id="ll-titulo" className="fmr-entrada" maxLength={200} value={l.tituloMaterial} onChange={event => cambiar({ tituloMaterial: event.target.value })} />{aviso('titulo')}</div>
    <div className="fmr-foxy-aviso"><b>Va en PDF, con la hoja FoxMind</b><p>Tus alumnos lo pueden leer en FoxMind o descargar. Antes de publicarlo te mostramos cómo quedó.</p></div>
  </>;
  if (!texto.escrito) return <div className="fmr-foxy-escribe" data-campo="escribe">
    <img src={rediseñoFoxy.pizarron.src} width={rediseñoFoxy.pizarron.width} height={rediseñoFoxy.pizarron.height} alt="" />
    <div><h3>¿Quién escribe la consigna?</h3><p>Lo que preparaste no trae consignas para tus alumnos. Podés escribirlas acá o pedirle a Foxy una actividad que parta de lo que ya hiciste.</p>
      <div className="fmr-foxy-dos">
        <Boton onClick={() => poner({ escrito: true, items: [consignaNueva()] })}>La escribo yo</Boton>
        {onPedir && <Boton variante="primario" onClick={onPedir}>Pedírsela a Foxy</Boton>}
      </div></div>
  </div>;
  const mover = (i: number, accion: Accion) => {
    const items = [...texto.items];
    if (accion === 'quitar') items.splice(i, 1);
    else { const j = i + (accion === 'subir' ? -1 : 1); [items[i], items[j]] = [items[j]!, items[i]!]; }
    poner({ items });
  };
  return <>
    <div className="fmr-foxy-txt" data-campo="titulo"><label htmlFor="ll-titulo">Título</label>
      <input id="ll-titulo" className="fmr-entrada" maxLength={200} value={texto.titulo} onChange={event => poner({ titulo: event.target.value })} />{aviso('titulo')}</div>
    <div className="fmr-foxy-txt" data-campo="objetivo"><label htmlFor="ll-objetivo">Qué van a aprender</label>
      <textarea id="ll-objetivo" className="fmr-entrada" rows={1} maxLength={1400} value={texto.objetivo} onChange={event => poner({ objetivo: event.target.value })} />{aviso('objetivo')}</div>
    {creacion.quiz ? <div className="fmr-foxy-aviso"><b>{plural(creacion.quiz.questions.length, 'pregunta', 'preguntas')} con su respuesta</b>
      <p>Para cambiar una pregunta, volvé a Foxy y tocá «Cambiar el pedido».</p></div>
      : <CampoCaja k="consignas" rotulo="Qué tienen que hacer">
        <textarea className="fmr-entrada" rows={1} aria-label="Indicación general" placeholder="Una indicación general, si hace falta" value={texto.intro}
          onChange={event => poner({ intro: event.target.value })} />
        <div className="fmr-foxy-consignas">{texto.items.map((item, i) => <div key={item.id}>
          <UnaConsigna item={item} i={i} n={texto.items.length} onAccion={accion => mover(i, accion)}
            onCambio={cambio => poner({ items: texto.items.map(otro => (otro.id === item.id ? { ...otro, ...cambio } : otro)) })} />{aviso(`d-${i}`)}</div>)}</div>
        <button type="button" className="fmr-foxy-sumar" onClick={() => poner({ items: [...texto.items, consignaNueva()] })}><FoxmindIcon name="plus" />Agregar una consigna</button>
      </CampoCaja>}
    <CampoCaja k="corr" rotulo="Cómo se corrige">
      {creacion.quiz ? <p className="fmr-foxy-ayuda">Las de opciones se corrigen solas, con los puntos de cada pregunta. La nota se publica cuando vos lo decidas.</p> : <>
        <div className="fmr-foxy-ops" data-n={3} data-desc="">{formas.map(([valor, nombre, desc]) => <OpcionDibujada key={valor} tipo="radio" name="ll-corr" campo="corr" valor={valor}
          label={nombre} desc={desc}
          elegida={l.corr === valor} onChange={() => cambiar({ corr: valor })} />)}</div>
        {l.corr === 'rubrica' && <Pesos l={l} cambiar={cambiar} />}{aviso('criterios')}
      </>}
    </CampoCaja>
  </>;
}
