import type { IconKey } from '../../../../../shared-ui/index.ts';

/** Las secciones del aula por rol (AU-6), en orden. Las usan las pestañas del rediseño (`PestanasAula`) y las pruebas de destino. */
export const classroomSections = (teacher: boolean): {key:string;label:string;icon:IconKey;group:'learning'|'management'}[] => [
  {key:'plan',label:'Plan',icon:'list',group:'learning'},
  {key:'wall',label:'Muro',icon:'chat-square',group:'learning'},
  {key:'library',label:'Biblioteca',icon:'folder',group:'learning'},
  {key:'activities',label:'Actividades',icon:'pencil',group:'learning'},
  {key:'progress',label:teacher?'Progreso':'Mi progreso',icon:'progress',group:'learning'},
  {key:'members',label:teacher?'Estudiantes':'Compañeros',icon:'users',group:teacher?'management':'learning'},
  ...(teacher ? [
    {key:'history',label:'Historial',icon:'clock' as const,group:'management' as const},
    {key:'settings',label:'Ajustes',icon:'sliders-horizontal' as const,group:'management' as const},
  ] : []),
];

