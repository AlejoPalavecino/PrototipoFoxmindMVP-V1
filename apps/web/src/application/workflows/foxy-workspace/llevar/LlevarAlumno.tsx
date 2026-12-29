import type { ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../../shared-ui/index.ts';
import { contrastRatio, coverSubjectColor } from '../../../../../../shared-ui/subject-color.ts';
import { plural, Segmentado } from '../../../../../../shared-ui/rediseno/index.ts';
import type { Classroom } from '../../../../features/foxy/index.ts';
import { fechaDe, fechaLarga, textoDe, type Creacion, type Llevar } from './llevar-modelo.ts';

const noche = '#202C3D';
/** Lo que van a ver los alumnos, en un celular. Tocar una parte lleva al campo que la cambia. */
export function LlevarAlumno({ l, creacion, aulas, onMirar, onIr }: { l: Llevar; creacion: Creacion; aulas: readonly Classroom[]; onMirar: (id: string) => void; onIr: (parte: number,
  campo: string) => void }) {
  const elegidas = aulas.filter(aula => l.aulas.includes(aula.id)), aula = elegidas.find(item => item.id === l.mira) ?? elegidas[0], act = l.destino === 'act', texto = textoDe(l);
  const color = coverSubjectColor(aula?.coverKey), fecha = aula ? fechaDe(l, aula.id) : l.fecha, titulo = act ? texto.titulo : l.tituloMaterial;
  const va = (campo: string, children: ReactNode, clase = '', parte = 2) =>
    <button key={campo} type="button" className={`fmr-foxy-c-va ${clase}`.trim()} tabIndex={-1} onClick={() => onIr(parte, campo)}>{children}</button>;
  const renglones = <span className="fmr-foxy-c-hueso" aria-hidden="true"><i /><i /></span>;
  return <>
    {elegidas.length > 1 && <Segmentado clase="fmr-foxy-mira" etiqueta="Aula que estás viendo" valor={aula?.id ?? ''} onElegir={onMirar}
      opciones={elegidas.map(item => ({ valor: item.id, contenido: item.name }))} />}
    <div className="fmr-foxy-celu" key={aula?.id ?? 'sin'}>
      <div className="fmr-foxy-c-cab" style={{ background: color, color: contrastRatio(noche, color) >= 4.5 ? noche : '#fff' }}><small>{aula?.name ?? 'Tu aula'}</small><b>{titulo || 'Sin título'}
        </b></div>
      <div className="fmr-foxy-c-cuerpo">{act ? <>
        {va('fecha', <><FoxmindIcon name="calendar" />{fecha ? `Entregá hasta el ${fechaLarga(fecha)}` : 'Entregá cuando la termines'}</>, 'fmr-foxy-c-fecha', 1)}
        <h4>Qué vas a aprender</h4>{va('objetivo', texto.objetivo || renglones)}
        <h4>Qué tenés que hacer</h4>{texto.intro && va('consignas', texto.intro)}
        {creacion.quiz ? <p>{plural(creacion.quiz.questions.length, 'pregunta', 'preguntas')} para responder.</p>
          : texto.items.length ? texto.items.map((item, i) => va(`d-${i}`, <><i>{i + 1}</i><span>{item.t && <b>{item.t}</b>}{item.d || 'Consigna vacía'}</span></>, 'fmr-foxy-c-item')) : renglones}
        {creacion.quiz ? null : l.corr === 'rubrica' ? <><h4>Cómo se corrige</h4>{l.criterios.map((c, i) => <p key={i} className="fmr-foxy-c-crit"><span>{c.name || 'Sin nombre'}</span>
          <b>{c.weight}&nbsp;%</b></p>)}</>
          : <p className="fmr-foxy-c-nota">{l.corr === 'nota' ? 'Lleva nota de 0 a 10.' : 'Lleva devolución, sin nota.'}</p>}
        <span className="fmr-foxy-c-boton" aria-hidden="true">Empezar</span>
      </> : <>
        <div className="fmr-foxy-c-doc" aria-hidden="true"><div className="fmr-foxy-papel"><div className="fmr-foxy-franja"><span>FoxMind</span></div><h4>{titulo}</h4>
          {Array.from({ length: 8 }, (_, i) => <i key={i} className="fmr-foxy-rl" style={{ width: i % 2 ? '78%' : '92%' }} />)}</div></div>
        <span className="fmr-foxy-c-boton" aria-hidden="true">Leer</span><span className="fmr-foxy-c-boton" data-claro="" aria-hidden="true">Descargar PDF</span>
      </>}</div>
    </div>
  </>;
}
