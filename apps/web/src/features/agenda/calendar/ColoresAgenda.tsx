import { useState } from 'react';
import { EVENT_COLORS } from '../../../../../../src/core/domain/agenda/index.ts';
import { Boton, Dialogo, Nota, useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';
import { eventColorLabel } from '../model/event-colors.ts';
import { TildeColor } from '../event-editor/CamposEvento.tsx';
import { TIPOS_AGENDA, colorCambiado, guardarColoresTipo, type ColoresTipo } from '../../../shared/colores-tipo-agenda.ts';
import { nombreTipo, tonoCategoria, tonoColor } from '../model/modelo.ts';

/**
 * «Tipos y colores» (corte 12, parte 12c, AG-5), como en la maqueta: el color de cada tipo y del cierre de actividad.
 * Cada elección se guarda al momento en el navegador y vale para los eventos sin color propio. «Volver a los colores
 * originales» borra lo elegido y, con el armazón, lo dice en un aviso con «Deshacer» que repone los colores de antes (corte 10
 * de la fidelidad). Si el navegador no guarda, lo elegido dura lo que dura la pestaña y se avisa.
 */
export function ColoresAgenda({ colores, onClose }: { colores: ColoresTipo; onClose: () => void }) {
  const [aviso, setAviso] = useState<{ texto: string; fallo: boolean }>({ texto: '', fallo: false });
  const avisar = useAvisosSiHay();
  const cambios = TIPOS_AGENDA.some(tipo => colorCambiado(colores, tipo));
  const guardar = (proximo: ColoresTipo | null, texto: string) => {
    const guardado = guardarColoresTipo(proximo);
    setAviso(guardado ? { texto, fallo: false } : { texto: 'Este navegador no guardó los colores: valen hasta que cierres la pestaña.', fallo: true });
    return guardado;
  };
  const volver = () => {
    const previos = colores;
    if (!guardar(null, 'Volviste a los colores originales.') || !avisar) return;
    setAviso({ texto: '', fallo: false });
    avisar({ titulo: 'Volviste a los colores originales', accion: { label: 'Deshacer', fn: () => { guardarColoresTipo(previos); } } });
  };

  return <Dialogo titulo="Tipos y colores" sub="El color de cada tipo se usa en todo tu calendario. Un evento con color propio lo conserva."
    onClose={onClose} pie={<>
      <Boton variante="plano" disabled={!cambios} onClick={volver}>Volver a los colores originales</Boton>
      <span className="fmr-ag-crece" />
      <Boton variante="primario" onClick={onClose}>Listo</Boton>
    </>}>
    <div className="fmr-ag-tipos">
      {TIPOS_AGENDA.map(tipo => {
        const nombre = nombreTipo(tipo);
        return <fieldset key={tipo} className="fmr-ag-colores fmr-ag-tipo">
          <legend>
            <i className={`fmr-ag-pt fmr-ag-${tonoCategoria(tipo, colores)}`} aria-hidden="true" />{nombre}
            {colorCambiado(colores, tipo) ? <small>Color cambiado</small> : null}
          </legend>
          <div>
            {EVENT_COLORS.map(color => <label key={color} className={`fmr-ag-color fmr-ag-${tonoColor(color)}`} title={eventColorLabel(color)}>
              <input type="radio" name={`ag-color-${tipo}`} value={color} aria-label={eventColorLabel(color)} checked={colores[tipo] === color}
                onChange={() => guardar({ ...colores, [tipo]: color }, `${nombre}: ${eventColorLabel(color)}.`)} /><TildeColor />
            </label>)}
          </div>
        </fieldset>;
      })}
    </div>
    {aviso.fallo ? <Nota tono="error" rol="status">{aviso.texto}</Nota> : <p className="fmr-solo-lector" role="status">{aviso.texto}</p>}
  </Dialogo>;
}
