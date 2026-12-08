import type { HomeResponse, HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import type { RediseñoFoxyKey } from '../../../../../shared-ui/rediseno/index.ts';
import { homeAgendaTime, homeGreetingDate } from '../model/home-presentation.ts';

// Las acciones con `href` son enlaces a otra pantalla; las demás las resuelve quien monta la banda.
export type AccionBanda = {
  id: 'corregir' | 'crear-actividad' | 'crear-aula' | 'mis-aulas' | 'foxy' | 'seguir' | 'mi-estudio' | 'unirse' | 'invitaciones' | 'crear-carpeta';
  label: string; primaria: boolean; target?: HomeTarget; href?: string;
};
export type BandaDocente = {
  sobre: string; titulo: string; texto: { fuerte?: string; resto: string };
  acciones: AccionBanda[]; foxy: RediseñoFoxyKey; pasos?: [string, string][];
  escena?: 'inicioDocente' | 'inicioEstudiante';
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const accion = (id: AccionBanda['id'], label: string, primaria = false, target?: HomeTarget): AccionBanda =>
  target ? { id, label, primaria, target } : { id, label, primaria };

function diaLocal(instante: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(instante));
}

/** «Hoy tenés … a las …» sólo con una clase que empieza hoy. La agenda de Inicio trae lo que todavía no pasó. */
function claseDeHoy(data: HomeResponse) {
  const agenda = data.modules.agenda;
  if (agenda.status !== 'ready') return '';
  const hoy = diaLocal(data.generatedAt, data.timeZone);
  const clase = agenda.items.find(item => item.category === 'CLASS' && !item.allDay && item.startAt && diaLocal(item.startAt, data.timeZone) === hoy);
  return clase ? ` Hoy tenés «${clase.title}» a las ${homeAgendaTime(clase, data.timeZone)}.` : '';
}

/**
 * Banda de bienvenida del Inicio docente (corte 4, parte 4c.1). El texto sale sólo del contrato de Inicio: nunca
 * anuncia «al día» ni un cero si Entregas falló o no trae el total. El grupo se nombra sólo si todas las entregas
 * visibles son de la misma aula y no hay más páginas.
 */
export function bandaDocente(data: HomeResponse, nombre: string): BandaDocente {
  const pila = nombre.trim().split(/\s+/)[0] ?? '';
  const sobre = homeGreetingDate(data.generatedAt, data.timeZone);
  const { teach, archived } = data.memberships;
  const foxy = accion('foxy', 'Preparar con Foxy');
  if (data.participation === 'none') {
    if (archived) return { sobre, titulo: `Hola, ${pila}`, foxy: 'warm',
      texto: { resto: 'Tus aulas anteriores siguen disponibles para consultar el recorrido y los materiales.' },
      acciones: [accion('mis-aulas', 'Ver mis aulas', true), accion('crear-aula', 'Crear aula')] };
    return { sobre, titulo: `Te damos la bienvenida, ${pila}`, foxy: 'warm',
      texto: { resto: 'Tu cuenta ya está lista. El primer paso es crear un aula: Foxy te ayuda a armar el recorrido a partir de tu programa.' },
      acciones: [accion('crear-aula', 'Crear mi primera aula', true), accion('foxy', 'Conocer a Foxy')],
      pasos: [['Creá tu aula', 'Nombre, grupo y programa.'], ['Invitá a tu grupo', 'Con un código o por correo.'],
        ['Publicá tu primera actividad', 'A mano o con una propuesta de Foxy que vos revisás.']] };
  }
  const crear = teach ? accion('crear-actividad', 'Crear actividad') : accion('crear-aula', 'Crear aula');
  const titulo = `Hola, ${pila}`, hoy = claseDeHoy(data), review = data.modules.review;
  const total = review.status === 'ready' ? review.totals?.needsReview ?? review.totalItems : null;
  if (review.status !== 'ready' || total === null)
    return { sobre, titulo, foxy: 'sillon', texto: { resto: `Un espacio para tus ideas y tus próximos pasos.${hoy}` }, acciones: [{ ...crear, primaria: true }, foxy] };
  const primera = review.items[0];
  if (!total || !primera)
    return { sobre, titulo, foxy: 'exito', texto: { fuerte: 'Estás al día:', resto: ` no hay entregas esperando tu devolución.${hoy}` }, acciones: [{ ...crear, primaria: true }, foxy] };
  const grupos = new Set(review.items.map(item => item.classroom.division || item.classroom.name));
  const grupo = grupos.size === 1 && !review.nextCursor ? ` de ${[...grupos][0]}` : '';
  const antigua = review.items.reduce((min, item) => item.oldestSubmittedAt < min ? item.oldestSubmittedAt : min, primera.oldestSubmittedAt);
  const fecha = new Intl.DateTimeFormat('es-AR', { timeZone: data.timeZone, day: 'numeric', month: 'long' }).format(new Date(antigua));
  return { sobre, titulo, foxy: 'sillon',
    texto: { fuerte: `${plural(total, 'entrega', 'entregas')}${grupo}`, resto: ` ${total === 1 ? 'espera' : 'esperan'} tu devolución; la más antigua llegó el ${fecha}.${hoy}` },
    acciones: [accion('corregir', 'Corregir entregas', true, primera.target), crear, foxy] };
}
