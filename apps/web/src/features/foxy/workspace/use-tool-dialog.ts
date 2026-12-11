import { useState } from 'react';
import type { FoxyCreation } from '../api/foxy-client';
import type { ToolMode } from '../tools/foxy-tool-options.ts';

/** La ventana de herramienta: cuál, si es el quiz y desde qué pedido arranca («Volver a preparar»). */
export function useToolDialog() {
  const [repeatSelection, setRepeatSelection] = useState<FoxyCreation['selection']>();
  const [initialToolBrief, setInitialToolBrief] = useState('');
  const [toolDialog, setToolDialog] = useState<ToolMode | null>(null);
  const [toolQuiz, setToolQuiz] = useState(false);
  return {
    repeatSelection,
    setRepeatSelection,
    initialToolBrief,
    setInitialToolBrief,
    toolDialog,
    setToolDialog,
    toolQuiz,
    setToolQuiz,
  };
}
