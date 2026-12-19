import { DetalleSaldoIA, fechaRenovacion, nivelSaldo, porcentajeUsado, type EstadoSaldo } from '../../../../../shared-ui/rediseno/index';

/**
 * Saldo de IA de Mi perfil (D-P7): el mismo dato que sigue el menú, con la consulta vigente de cuota.
 * Sólo lo muestra; el tope y su cálculo no cambian acá (AR-7 es el corte 15).
 * Con `onVerDetalle` (dentro del armazón) es un resumen, como la maqueta: el porcentaje, la barra y la renovación, y
 * «Ver en qué lo usé» abre el panel del menú. Sin él, muestra el detalle completo en la página.
 */
export function SaldoPerfil({ estado, nombreHerramienta, onVerDetalle }: {
  estado: EstadoSaldo | null; nombreHerramienta: (capacidad: string) => string; onVerDetalle?: () => void;
}) {
  const s = estado?.snapshot, p = s ? porcentajeUsado(s) : 0, nivel = nivelSaldo(p);
  return <section className="fmr-pf-tarjeta fmr-pf-saldo" aria-labelledby="profile-ai-heading">
    <div className="fmr-pf-saldo-cab">
      <h2 id="profile-ai-heading">Saldo de IA</h2>
      {s && onVerDetalle ? <button type="button" className="fmr-enlace" aria-haspopup="dialog" onClick={onVerDetalle}>Ver en qué lo usé</button> : null}
    </div>
    {s ? onVerDetalle ? <>
      <div className="fmr-saldo-gr"><b>{`${p} %`}</b><span>usado este mes</span></div>
      <div className={`fmr-saldo-barra fmr-saldo-barra-gruesa${nivel ? ` fmr-saldo-${nivel}` : ''}`} role="progressbar" aria-label="Saldo de IA usado"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}><i style={{ width: `${p}%` }} /></div>
      <p className="fmr-pf-tenue">{`Se renueva el ${fechaRenovacion(s)}, a medianoche de Buenos Aires.`}</p>
    </> : <>
      <p className="fmr-pf-tenue">{`Se renueva el ${fechaRenovacion(s)}, a medianoche de Buenos Aires.`}</p>
      <DetalleSaldoIA s={s} nombre={nombreHerramienta} />
    </> : <p className="fmr-pf-tenue" role="status">{estado?.unavailable ? 'No pudimos consultar tu saldo. Probá de nuevo en un rato.' : 'Estamos actualizando tu saldo.'}</p>}
  </section>;
}
