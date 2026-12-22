import { Boton, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';

/** Shown above the composer before the student writes anything: without readable material Foxy cannot answer yet. */
export function StudyMaterialAlert({ disabled, onAdd }: { disabled: boolean; onAdd: (launcher: HTMLButtonElement) => void }) {
  return (
    <Nota tono="aviso" como="div" rol="status" titulo="Foxy necesita algo para leer.">
      <p>
        Responde a partir de tus materiales y esta carpeta todavía no tiene uno legible. Sumá un apunte o el programa para empezar.
      </p>
      <Boton tamano="ch" disabled={disabled} onClick={(event) => onAdd(event.currentTarget)}>
        <FoxmindIcon name="plus" />
        Agregar material
      </Boton>
    </Nota>
  );
}
