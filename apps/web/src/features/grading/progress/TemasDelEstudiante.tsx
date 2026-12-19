'use client';
import type { TopicResult } from '../../../../../../src/core/contracts/grading.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

/**
 * AU-14: de sus notas publicadas, los temas que conviene reforzar y los que mejor le salen. Sólo nombres, como en la
 * maqueta: la nota de cada actividad se sigue viendo en su devolución. Son dos tarjetas apiladas al costado de las notas.
 */
export function TemasDelEstudiante({ temas }: { temas: { best: TopicResult[]; reinforce: TopicResult[] } }) {
  const lista = (items: TopicResult[], vacio: string, reforzar: boolean) => items.length
    ? <ul className="fmr-prog-puntos" data-reforzar={reforzar ? '' : undefined}>{items.map(item => <li key={item.topicId}>{item.name}</li>)}</ul>
    : <p className="fmr-prog-tenue">{vacio}</p>;
  return <div className="fmr-prog-temas">
    <section aria-labelledby="temas-reforzar">
      <h3 id="temas-reforzar">Para reforzar</h3>
      {lista(temas.reinforce, 'Nada urgente por ahora.', true)}
      {temas.reinforce.length ? <a className={`button ${claseBoton({ tamano: 'ch' })}`} href="/carpetas-de-estudio">Practicarlos en Mi estudio</a> : null}
    </section>
    <section aria-labelledby="temas-mejor">
      <h3 id="temas-mejor">Lo que mejor te sale</h3>
      {lista(temas.best, 'Todavía no se destaca un tema.', false)}
    </section>
    <p className="fmr-prog-aclara">Sale de las notas que tu docente ya publicó, tema por tema.</p>
  </div>;
}
