import type { HomeActivityType, HomeResponse, PendingItem } from '../../../../../../src/core/domain/home/home.ts';
import { homeGreetingDate } from '../model/home-presentation.ts';
import type { AccionBanda, BandaDocente } from './banda-docente.ts';
import { plural } from '../../../../../shared-ui/rediseno/texto.ts';

const QUE: Record<HomeActivityType, string> = { ASSIGNMENT: 'el trabajo práctico', QUESTIONNAIRE: 'el cuestionario', EVALUATION: 'la evaluación' };
const miEstudio = (primaria = false): AccionBanda => ({ id: 'mi-estudio', label: 'Repasar en Mi estudio', primaria, href: '/carpetas-de-estudio' });
const unirse = (primaria = false): AccionBanda => ({ id: 'unirse', label: 'Ingresar con un código', primaria });

/** La actividad abierta va a responder; con el plazo cerrado, sólo a consultar. */
export function destinoPendiente(item: PendingItem) {
  return item.reception === 'open' && item.target.kind === 'activity' ? { ...item.target, mode: 'respond' as const } : item.target;
}

function cierre(item: PendingItem, timeZone: string) {
  if (!item.deadlineAt) return null;
  const fecha = new Date(item.deadlineAt);
  const dia = new Intl.DateTimeFormat('es-AR', { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(fecha).replace(',', '');
  const hora = new Intl.DateTimeFormat('es-AR', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(fecha);
  return `${dia} a las ${hora}`;
}

/**
 * Banda de bienvenida del Inicio del estudiante (corte 4, parte 4d.1). Como la del docente, sale sólo del contrato
 * de Inicio y nunca anuncia «al día» si los pendientes fallaron o no traen el total. La primera vez ofrece entrar con
 * código; una carpeta propia en Mi estudio ya cuenta como haber empezado.
 */
export function bandaEstudiante(data: HomeResponse, nombre: string): BandaDocente {
  const pila = nombre.trim().split(/\s+/)[0] ?? '';
  const base = { sobre: homeGreetingDate(data.generatedAt, data.timeZone), escena: 'inicioEstudiante' as const };
  const { study, archived } = data.memberships;
  const carpetas = data.modules.study.status === 'ready' && data.modules.study.items.length > 0;
  if (data.participation === 'none' && !study) {
    if (data.setup.invitations) return { ...base, titulo: `Hola, ${pila}`, foxy: 'warm',
      texto: { fuerte: `Tenés ${plural(data.setup.invitations, 'invitación', 'invitaciones')}`, resto: ' para sumarte a un aula. Revisalas en Mis aulas.' },
      acciones: [{ id: 'invitaciones', label: 'Ver invitaciones', primaria: true }, unirse()] };
    if (archived) return { ...base, titulo: `Hola, ${pila}`, foxy: 'warm',
      texto: { resto: 'Tus aulas anteriores siguen disponibles para consultar el recorrido y los materiales.' },
      acciones: [{ id: 'mis-aulas', label: 'Ver mis aulas', primaria: true }, unirse()] };
    if (!carpetas) return { ...base, titulo: `Te damos la bienvenida, ${pila}`, foxy: 'warm',
      texto: { resto: 'Tu cuenta ya está lista. Si tu docente te pasó un código, usalo para entrar a su aula. También podés empezar por tu cuenta con una carpeta de estudio.' },
      acciones: [unirse(true), { id: 'crear-carpeta', label: 'Crear una carpeta de estudio', primaria: false, href: '/carpetas-de-estudio?crear=1' }],
      pasos: [['Entrá a tu aula', 'Con el código que te da tu docente.'], ['Mirá qué tenés que entregar', 'Tus actividades aparecen acá, ordenadas por fecha de cierre.'],
        ['Estudiá con Foxy', 'Armá una carpeta y practicá los temas a tu ritmo.']] };
    return { ...base, titulo: `Hola, ${pila}`, foxy: 'exito', texto: { resto: 'Seguí con tu estudio o entrá al aula de tu docente con su código.' },
      acciones: [miEstudio(true), unirse()] };
  }
  const titulo = `Hola, ${pila}`, pending = data.modules.pending;
  const total = pending.status === 'ready' ? pending.totalItems : null;
  if (pending.status !== 'ready' || total === null)
    return { ...base, titulo, foxy: 'libros', texto: { resto: 'Un espacio para aprender a tu ritmo.' }, acciones: [miEstudio(true)] };
  const primera = pending.items.find(item => item.reception === 'open') ?? pending.items[0];
  // «Entregaste todo» sólo con una entrega o una devolución a la vista: un aula sin actividades todavía no tiene nada entregado.
  const entrego = [data.modules.submitted, data.modules.feedback].some(modulo => modulo.status === 'ready' && modulo.items.length > 0);
  if ((!total || !primera) && !entrego)
    return { ...base, titulo, foxy: 'libros', texto: { resto: 'Por ahora no tenés actividades para entregar. Buen momento para repasar a tu ritmo.' },
      acciones: [miEstudio(true)] };
  if (!total || !primera)
    return { ...base, titulo, foxy: 'exito', texto: { fuerte: 'Estás al día:', resto: ' entregaste todo lo que tenías abierto. Buen momento para repasar a tu ritmo.' },
      acciones: [miEstudio(true)] };
  const fecha = cierre(primera, data.timeZone);
  const cual = total === 1 ? `Es «${primera.title}»` : `La que cierra primero es «${primera.title}»`;
  const seguir: AccionBanda = { id: 'seguir', label: primera.reception === 'open' ? `Seguir con ${QUE[primera.activityType]}` : 'Consultar la actividad',
    primaria: true, target: destinoPendiente(primera) };
  return { ...base, titulo, foxy: 'libros',
    texto: { fuerte: plural(total, 'actividad abierta', 'actividades abiertas'), resto: `. ${cual}${fecha ? `: vence el ${fecha}` : ', sin fecha de cierre'}.` },
    acciones: [seguir, miEstudio()] };
}
