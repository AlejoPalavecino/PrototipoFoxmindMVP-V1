import { CampoCaja, SubidaFuente, TarjetaFuente } from '../../../../../shared-ui/rediseno/herramientas/index.ts';
import { plural } from '../../../../../shared-ui/rediseno/index.ts';
import { esDelTema, maximoFuentes, type FuenteEstudio } from './study-fuentes.ts';

/** La parte «Materiales»: qué lee Foxy para este pedido. Entran los de los temas elegidos y se cambian a mano. */
export function FuentesVentanaEstudio({ fuentes, temas, elegidas, falta, name, disabled, onElegir, onSubir }: {
  fuentes: readonly FuenteEstudio[]; temas: readonly string[]; elegidas: readonly string[]; falta?: string; name: string; disabled?: boolean;
  onElegir: (id: string, elegida: boolean) => void; onSubir: (id: string, archivo: File) => Promise<void>;
}) {
  const cerca = fuentes.filter(fuente => esDelTema(fuente, temas)), resto = fuentes.filter(fuente => !cerca.includes(fuente)), lleno = elegidas.length >= maximoFuentes;
  const grupo = (titulo: string, items: readonly FuenteEstudio[]) => items.length > 0 && <>
    <p className="fmr-foxy-sub">{titulo}</p>
    <ul className="fmr-foxy-fuentes-v">{items.map(fuente => {
      const elegida = elegidas.includes(fuente.id);
      return <li key={fuente.id}><TarjetaFuente id={fuente.id} titulo={fuente.titulo} detalle={fuente.detalle} name={`${name}-fuentes`} elegida={elegida}
        frenada={fuente.ilegible || (lleno && !elegida)} onChange={() => onElegir(fuente.id, !elegida)} /></li>;
    })}</ul>
  </>;
  return <CampoCaja k="fuentes" rotulo="Qué lee Foxy" falta={falta}>
    {!fuentes.length ? <p className="fmr-foxy-vacio">Esta carpeta todavía no tiene materiales. Foxy se apoya en ellos para no inventar: sumá un apunte o una guía y seguí.</p>
      : !cerca.length && <p className="fmr-foxy-vacio">No hay materiales de estos temas. Podés usar otros de la carpeta o sumar un archivo.</p>}
    {grupo('De los temas que elegiste', cerca)}
    {grupo('Del resto de la carpeta', resto)}
    <SubidaFuente onSubir={onSubir} onListo={id => onElegir(id, true)} titulo="Sumar un archivo" ayuda="PDF, Word o PowerPoint, hasta 20 MB. Queda en tu carpeta." disabled={disabled} />
    <p className="fmr-foxy-ayuda">{lleno ? `Foxy lee hasta ${maximoFuentes} materiales por pedido.`
      : elegidas.length ? `Foxy va a leer ${plural(elegidas.length, 'material', 'materiales')} y te va a decir de dónde sacó cada parte.` : 'Todavía no elegiste ningún material.'}</p>
  </CampoCaja>;
}
