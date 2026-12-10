import { useState } from 'react';
import { Boton, Dialogo, TarjetasOpcion } from '../../../../../shared-ui/rediseno/index.ts';

// «Crear una actividad» (corte 9, FX-2): la actividad se crea en Actividades del aula, con «Crear con Foxy».
// Foxy sólo pide el aula; las reglas de la actividad (temas, objetivo, cómo se corrige) son las de Actividades.

type Aula = { id: string; name: string; division?: string; archived?: boolean };

export function FoxyElegirAula({ aulas, actual, onIr, onClose }: {
  /** Las aulas del docente; las archivadas no admiten actividades nuevas y no se ofrecen. */
  aulas: readonly Aula[];
  /** El aula de la conversación, si tiene una: queda elegida. */
  actual?: string;
  onIr: (classroomId: string) => void;
  onClose: () => void;
}) {
  const activas = aulas.filter(aula => !aula.archived);
  const [elegida, setElegida] = useState(() => activas.find(aula => aula.id === actual)?.id ?? (activas.length === 1 ? activas[0].id : ''));
  const [falta, setFalta] = useState(false);
  return (
    <Dialogo
      titulo="Crear una actividad"
      sub="La armás con Foxy en Actividades del aula, donde elegís los temas, el objetivo y cómo se corrige."
      onClose={onClose}
      pie={
        activas.length ? (
          <>
            <Boton variante="plano" onClick={onClose}>Cancelar</Boton>
            <Boton
              variante="primario"
              onClick={() => {
                if (!elegida) return setFalta(true);
                onIr(elegida);
              }}
            >
              Ir a Actividades
            </Boton>
          </>
        ) : (
          <Boton variante="primario" onClick={onClose}>Entendido</Boton>
        )
      }
    >
      {activas.length ? (
        <>
        <TarjetasOpcion
          name="foxy-aula-actividad"
          label="¿En qué aula va la actividad?"
          options={activas.map(aula => ({ value: aula.id, titulo: aula.name, desc: aula.division }))}
          value={elegida}
          onChange={valor => {
            setElegida(valor);
            setFalta(false);
          }}
        />
        {falta && <p className="fmr-falla" role="alert">Elegí un aula para seguir.</p>}
        </>
      ) : (
        <p>Para crear una actividad necesitás un aula activa. Creá una desde Mis aulas.</p>
      )}
    </Dialogo>
  );
}
