import type { RediseñoFoxyKey } from '../../../../shared-ui/rediseno/index.ts';

/** Una decisión del aula que espera confirmación (archivar, código nuevo, revocar, dar de baja o salir). */
export type ConfirmacionAula = {
  title: string; text: string; run: () => Promise<void>;
  /** Sección donde se muestran el progreso y el error; por defecto, la pestaña actual. */
  scope?: string;
  /** Texto de la acción; por defecto, «Confirmar». */
  confirmLabel?: string;
  /** Escena de Foxy del diálogo; por defecto, Foxy pensando. */
  foxy?: RediseñoFoxyKey;
} | null;
