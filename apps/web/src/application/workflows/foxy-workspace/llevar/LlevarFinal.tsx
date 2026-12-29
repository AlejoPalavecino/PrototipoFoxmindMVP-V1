import { useEffect, useRef } from 'react';
import { FoxmindIcon } from '../../../../../../shared-ui/index.ts';
import { learningCover } from '../../../../../../shared-ui/covers.ts';
import { Boton, rediseñoFoxy } from '../../../../../../shared-ui/rediseno/index.ts';
import type { Classroom } from '../../../../features/foxy/index.ts';

export type Llegada = { aula: Classroom; estado: 'bien' | 'mal' | 'yendo' | 'espera'; texto: string; error?: string | null };

/** El cierre de «Llevar al aula»: qué pasó en cada aula, y sólo lo que falta para terminar. */
export function LlevarFinal({ llegadas, enviando, que, borrador, onReintentar, onVer, onClose }: {
  llegadas: readonly Llegada[]; enviando: boolean; que: 'act' | 'mat'; borrador: boolean; onReintentar: () => void; onVer: () => void; onClose: () => void;
}) {
  const titulo = useRef<HTMLHeadingElement>(null), mal = llegadas.filter(item => item.estado === 'mal');
  const foto = enviando ? rediseñoFoxy.pizarron : mal.length ? rediseñoFoxy.pensando : rediseñoFoxy.exito;
  useEffect(() => titulo.current?.focus({ preventScroll: true }), [enviando]);
  const cabeza = enviando ? 'Llevando a tus aulas' : mal.length === 1 ? `Falta ${mal[0]!.aula.name}` : mal.length ? `Faltan ${mal.length} aulas` : borrador ? 'Quedó guardado'
    : que === 'act' ? 'Tus alumnos ya la tienen' : 'Ya está en la biblioteca';
  const bajada = enviando ? 'Voy aula por aula. Tarda unos segundos.'
    : mal.length ? mal.length < llegadas.length ? 'En las demás salió bien. Podés reintentar sólo lo que falta.' : 'Lo que preparaste sigue acá.'
    : borrador ? 'Lo podés terminar y asignar cuando quieras, desde Actividades.' : que === 'act' ? 'Las entregas te van a llegar a Inicio.' : 'Lo pueden leer y descargar.';
  return <div className="fmr-foxy-final">
    <img src={foto.src} width={foto.width} height={foto.height} alt="" />
    <h3 ref={titulo} tabIndex={-1}>{cabeza}</h3><p role="status">{bajada}</p>
    <ul className="fmr-foxy-llegadas">{llegadas.map(({ aula, estado, texto, error }, i) => <li key={aula.id} data-estado={estado} style={{ animationDelay: `${i * 90}ms` }}>
      <span className="fmr-foxy-buzon"><img src={learningCover(aula.coverKey)} alt="" /><em aria-hidden="true"><FoxmindIcon
        name={estado === 'mal' ? 'warning' : estado === 'bien' ? 'check' : 'more'} /></em>
        {estado === 'yendo' && <span className="fmr-foxy-sobre" aria-hidden="true"><i /><i /><i /><i /></span>}</span>
      <b>{aula.name}</b><small>{texto}</small>{error && <p>{error}</p>}</li>)}</ul>
    {!enviando && <div className="fmr-foxy-dos">
      <Boton onClick={onClose}>Volver a Foxy</Boton>
      {mal.length ? <Boton variante="primario" onClick={onReintentar}>{mal.length === 1 ? `Reintentar en ${mal[0]!.aula.name}` : 'Reintentar las que faltan'}</Boton>
        : <Boton variante="primario" onClick={onVer}>{`Ver en ${que === 'act' ? 'Actividades' : 'Biblioteca'}`}</Boton>}
    </div>}
  </div>;
}
