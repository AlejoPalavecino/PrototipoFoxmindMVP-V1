import { useState } from 'react';
import type { FoxyCreation } from '../api/foxy-client';
import type { FoxyVentanaId } from '../tools/foxy-ventanas.ts';

/** La ventana de herramienta: cuál y desde qué pedido arranca («Volver a preparar»). */
export function useToolDialog() {
  const [repeatSelection, setRepeatSelection] = useState<FoxyCreation['selection']>();
  const [initialToolBrief, setInitialToolBrief] = useState('');
  const [toolDialog, setToolDialog] = useState<FoxyVentanaId | null>(null);
  return {
    repeatSelection,
    setRepeatSelection,
    initialToolBrief,
    setInitialToolBrief,
    toolDialog,
    setToolDialog,
  };
}
