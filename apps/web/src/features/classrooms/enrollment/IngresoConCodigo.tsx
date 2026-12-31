import type { ClassroomCodePreview } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, Campo, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { agruparCodigo } from './codigo-ingreso.ts';
import { VistaPrevia } from './InvitacionesEnLinea.tsx';

/**
 * Ingresar a un aula con código (corte 5, parte 5b.1). Conserva los dos pasos de la especificación: primero se ve el
 * aula y después se confirma. El campo agrupa lo escrito, pero quien decide si el código vale es la API; un error
 * conserva lo escrito.
 */
export function IngresoConCodigo({ code, onCode, preview, error, busy, onSubmit, onClose }: {
  code: string; onCode: (value: string) => void; preview: ClassroomCodePreview | null; error: string; busy: boolean;
  onSubmit: () => void; onClose: () => void;
}) {
  const formulario = 'ingreso-codigo';
  return <Dialogo titulo="Ingresar a un aula" sub={preview ? 'Revisá el grupo antes de sumarte.' : 'Tu docente te pasa el código. Tiene 8 caracteres.'}
    onClose={() => { if (!busy) onClose(); }}
    pie={<>
      <Boton variante="plano" disabled={busy} onClick={onClose}>{preview ? 'Ahora no' : 'Cancelar'}</Boton>
      <Boton variante="primario" type="submit" form={formulario} ocupado={busy}>{preview ? 'Sumarme a esta aula' : 'Buscar aula'}</Boton>
    </>}>
    <form id={formulario} className="fmr-ingreso" onSubmit={event => { event.preventDefault(); if (!busy) onSubmit(); }}>
      {preview ? <>
        <VistaPrevia aula={preview.classroom} />
        {error ? <p className="fmr-invitacion-error" role="alert">{error}</p> : null}
      </> : <Campo id="codigo-aula" label="Código del aula" required autoFocus placeholder="XXXX-XXXX" value={code} maxLength={9}
        autoCapitalize="characters" autoCorrect="off" spellCheck={false} autoComplete="off" error={error || undefined} anunciar
        ayuda="Los códigos anteriores de 6 dígitos también funcionan." onChange={event => onCode(agruparCodigo(event.target.value))} />}
    </form>
  </Dialogo>;
}
