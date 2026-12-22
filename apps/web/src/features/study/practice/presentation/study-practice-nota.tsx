import { rediseñoFoxy } from '../../../../../../shared-ui/rediseno/assets';

/** Cuántas salieron bien, en grande, y qué conviene hacer. Es una orientación: nunca una nota académica (D2). */
export function NotaInforme({ bien, total, pendientes, repasar }: { bien: number; total: number; pendientes: number; repasar: number }) {
  const mensaje = pendientes && !repasar ? 'La devolución de tus desarrollos todavía no llegó. Abrí tus respuestas para verla o reintentarla.'
    : !repasar ? 'Todo bien: lo que practicaste queda firme.'
      : bien >= total / 2 ? 'Vas en camino. Con otra práctica queda firme.'
        : 'Todavía cuesta. Conviene repasar el tema antes de volver a practicar.';
  const foxy = !repasar && !pendientes ? rediseñoFoxy.exito : rediseñoFoxy.libros;
  return <div className="fmr-informe-nota">
    <img src={foxy.src} width={foxy.width} height={foxy.height} alt="" aria-hidden="true" />
    <div><p className="fmr-informe-num"><b>{bien}</b> de {total}</p><p>{mensaje}</p></div>
  </div>;
}
