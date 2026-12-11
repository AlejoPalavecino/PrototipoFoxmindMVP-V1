import { RielAsistente, type TextosRiel } from '../../../../../../shared-ui/rediseno/index.ts';
import { steps } from './study-folder-steps.ts';

const TEXTOS: TextosRiel = {
  titulo: 'Crear una carpeta',
  pasos: 'Pasos de creación de la carpeta',
  previa: 'Así se va a ver tu carpeta',
  nombre: 'Tu próxima carpeta',
  grupo: 'Un lugar para tus temas',
};

/** El riel del asistente de aulas, con los textos de la carpeta. Deja ir a los pasos ya alcanzados que sigan siendo válidos. */
export function renderStudyFolderSidebar({ step, alcanzado, puedeIr, disabled, banner, name, subject, goTo }: {
  step: number;
  alcanzado: number;
  puedeIr: (destino: number) => boolean;
  disabled: boolean;
  banner: string;
  name: string;
  subject: string;
  goTo: (step: number) => void;
}) {
  return <RielAsistente pasos={steps} paso={step} alcanzado={alcanzado} bloqueado={disabled} puedeIr={puedeIr} onIr={goTo}
    portada={banner} nombre={name} grupo={subject} textos={TEXTOS} />;
}
