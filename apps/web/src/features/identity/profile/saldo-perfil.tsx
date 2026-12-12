import { DetalleSaldoIA, fechaRenovacion, type EstadoSaldo } from '../../../../../shared-ui/rediseno/index';

/**
 * Saldo de IA de Mi perfil (D-P7): el mismo dato que sigue el menú, con la consulta vigente de cuota.
 * Sólo lo muestra; el tope y su cálculo no cambian acá (AR-7 es el corte 15).
 */
export function SaldoPerfil({ estado, nombreHerramienta }: { estado: EstadoSaldo | null; nombreHerramienta: (capacidad: string) => string }) {
  const s = estado?.snapshot;
  return <section className="fmr-pf-tarjeta fmr-pf-saldo" aria-labelledby="profile-ai-heading">
    <h2 id="profile-ai-heading">Saldo de IA</h2>
    {s ? <>
      <p className="fmr-pf-tenue">{`Se renueva el ${fechaRenovacion(s)}, a medianoche de Buenos Aires.`}</p>
      <DetalleSaldoIA s={s} nombre={nombreHerramienta} />
    </> : <p className="fmr-pf-tenue" role="status">{estado?.unavailable ? 'No pudimos consultar tu saldo. Probá de nuevo en un rato.' : 'Estamos actualizando tu saldo.'}</p>}
  </section>;
}
