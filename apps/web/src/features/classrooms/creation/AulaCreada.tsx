import { Boton, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { CodigoAula } from '../members/CodigoAula.tsx';

export type DatosAulaCreada = { id: string; nombre: string; unidades: number; codigo: string | null };

/** El aula recién creada, con su código para compartir. Las dos salidas llevan al aula; una abre además las invitaciones. */
export function AulaCreada({ aula, onDespues, onInvitar }: { aula: DatosAulaCreada; onDespues: () => void; onInvitar: () => void }) {
  return <Dialogo alerta="exito" titulo="Tu aula ya existe" cerrarAfuera={false} onClose={onDespues} pie={<>
    <Boton onClick={onDespues}>Lo hago después</Boton>
    <Boton variante="primario" onClick={onInvitar}>Invitar por correo</Boton>
  </>}>
    <p>«{aula.nombre}» quedó lista con {aula.unidades} {aula.unidades === 1 ? 'unidad' : 'unidades'}.
      {aula.codigo ? ' Compartí este código con tu grupo para que entren.' : ' El código para tu grupo está en Ajustes.'}</p>
    {aula.codigo ? <CodigoAula codigo={aula.codigo} /> : null}
  </Dialogo>;
}
