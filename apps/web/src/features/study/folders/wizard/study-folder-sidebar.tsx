import { RielAsistente, type TextosRiel } from '../../../../../../shared-ui/rediseno/index.ts';
import { steps } from './study-folder-steps.ts';

const TEXTOS: TextosRiel = {
  titulo: 'Crear una carpeta',
  pasos: 'Pasos de creación de la carpeta',
  previa: 'Así se va a ver tu carpeta',
  nombre: 'Tu próxima carpeta',
  grupo: 'Un lugar para tus temas',
};

/** El riel del asistente de aulas, con los textos de la carpeta. Se vuelve sólo a pasos ya hechos, como antes. */
export function renderStudyFolderSidebar({ step, disabled, banner, name, subject, goTo }: {
  step: number;
  disabled: boolean;
  banner: string;
  name: string;
  subject: string;
  goTo: (step: number) => void;
}) {
  return <RielAsistente pasos={steps} paso={step} alcanzado={step} bloqueado={disabled} puedeIr={() => true} onIr={goTo}
    portada={banner} nombre={name} grupo={subject} textos={TEXTOS} />;
}
