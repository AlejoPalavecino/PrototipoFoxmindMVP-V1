import type { DeadlineResolution } from '../../../../../../src/core/contracts/activities.ts';
import type { AttemptHistoryRow } from '../../../../../../src/core/contracts/participation.ts';
import { Boton, CampoPlazo, Dialogo, Nota, OcurrenciaPlazo } from '../../../../../shared-ui/rediseno/index.ts';

/** Habilitar otro intento a un estudiante, con un plazo propio si hace falta. El estado vive en la vista de la actividad. */
export function dialogoReapertura({ intento, zone, local, resolucion, ocurrencia, ocupado, listo, error, onLocal, onOcurrencia, onVerificar, onCerrar, onConfirmar }: {
  intento: AttemptHistoryRow; zone: string; local: string; resolucion: DeadlineResolution | null; ocurrencia: number | null; ocupado: boolean; listo: boolean; error: string;
  onLocal: (valor: string) => void; onOcurrencia: (valor: number | null) => void; onVerificar: () => void; onCerrar: () => void; onConfirmar: () => void;
}) {
  return <Dialogo titulo="Confirmar nuevo intento" sub={`${intento.firstName} ${intento.lastName}`} onClose={() => { if (!ocupado) onCerrar(); }} pie={<>
    <Boton disabled={ocupado} onClick={onCerrar}>Cancelar nuevo intento</Boton>
    <Boton variante="primario" disabled={ocupado || !listo} onClick={onConfirmar}>Confirmar nuevo intento</Boton>
  </>}>
    <p>Va a recibir un borrador nuevo con las respuestas o los archivos de su última entrega. La entrega original y su nota se conservan.
      Para seguir, tiene que activar la edición y confirmar la entrega nueva.</p>
    <CampoPlazo claseCampo="fmr-cor-campo" etiqueta={<>Plazo individual opcional · {zone}</>} aria="Plazo individual de reentrega" valor={local} onCambio={onLocal} />
    <p className="fmr-ayuda">Sin plazo individual rige el plazo general. Si la recepción ya cerró, indicá un plazo individual futuro.</p>
    <Boton variante="plano" tamano="ch" disabled={ocupado || !local} onClick={onVerificar}>Verificar plazo de reentrega</Boton>
    <OcurrenciaPlazo claseCampo="fmr-cor-campo" resolucion={resolucion} etiqueta="Ocurrencia del plazo de reentrega" aria="Ocurrencia del plazo de reentrega"
      elegida={ocurrencia} onElegir={onOcurrencia} />
    {error ? <Nota tono="error">{error}</Nota> : null}
  </Dialogo>;
}
