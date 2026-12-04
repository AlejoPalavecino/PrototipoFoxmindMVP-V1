/* Datos ficticios de la maqueta. Ninguna persona, aula ni respuesta es real. */
window.FM_DATA = (() => {
  const img = (n) => `assets/img/${n}`;

  const users = {
    docente: { name: 'Lucía Demo', first: 'Lucía', initials: 'LD', role: 'Docente', email: 'lucia.demo@ejemplo.edu', quota: { limit: 5, used: 0.9, reserved: 0.0 } },
    estudiante: { name: 'Marina Demo', first: 'Marina', initials: 'MD', role: 'Estudiante', email: 'marina.demo@ejemplo.edu', quota: { limit: 3, used: 0.54, reserved: 0.06 } },
  };

  const rooms = [
    {
      id: 'bio', name: 'Biología 3.° B', subject: 'Biología', group: '3.° B', year: 2026, students: 24, color: '#e8702a',
      cover: img('biology-640.webp'), code: 'BQ7K-2MXA', pending: 5,
      units: [
        { name: 'La célula', topics: [
          { name: 'Qué es una célula', done: true, materials: [{ t: 'Apunte: la célula en tu cocina', k: 'DOCX', s: '1,8 MB' }], activities: ['Cuestionario: partes de la célula'] },
          { name: 'Partes de la célula', done: true, materials: [{ t: 'Esquema: organelas y funciones', k: 'MAPA', s: 'Interactivo' }], activities: ['Cuestionario: partes de la célula'] },
          { name: 'Célula animal y vegetal', done: false, materials: [], activities: [] },
          { name: 'Microscopio y observación', done: false, materials: [{ t: 'Guía de laboratorio', k: 'PDF', s: '640 kB' }], activities: ['TP: observación de hojas'] },
        ] },
        { name: 'Nutrición de las plantas', topics: [
          { name: 'Fotosíntesis', done: false, materials: [{ t: 'Material teórico: fotosíntesis', k: 'DOC', s: 'Formato FoxMind' }], activities: [] },
          { name: 'Respiración celular', done: false, materials: [], activities: [] },
          { name: 'Transporte de nutrientes', done: false, materials: [], activities: [] },
        ] },
      ],
    },
    {
      id: 'foto', name: 'Fotografía y luz', subject: 'Fotografía', group: '5.° A', year: 2026, students: 18, color: '#3ea372',
      cover: img('creative-640.webp'), code: 'FT4L-9QWE', pending: 3,
      units: [
        { name: 'La luz', topics: [
          { name: 'Exposición', done: true, materials: [{ t: 'Apunte: triángulo de exposición', k: 'PDF', s: '1,1 MB' }], activities: ['Informe: la luz en la fotografía'] },
          { name: 'Contraste', done: true, materials: [], activities: ['Informe: la luz en la fotografía'] },
          { name: 'Luz natural y artificial', done: false, materials: [], activities: [] },
        ] },
        { name: 'Composición', topics: [
          { name: 'Regla de tercios', done: false, materials: [], activities: [] },
          { name: 'Encuadre y punto de vista', done: false, materials: [], activities: [] },
        ] },
      ],
    },
    {
      id: 'lit', name: 'Literatura 5.° A', subject: 'Literatura', group: '5.° A', year: 2026, students: 27, color: '#4a7fb5',
      cover: img('literature-640.webp'), code: 'LT8R-3ZPA', pending: 0,
      units: [
        { name: 'Cuento latinoamericano', topics: [
          { name: 'Horacio Quiroga', done: true, materials: [{ t: '«El almohadón de plumas»', k: 'PDF', s: '320 kB' }], activities: ['Lectura: «El almohadón de plumas»'] },
          { name: 'Lo fantástico', done: false, materials: [], activities: [] },
          { name: 'Narrador y punto de vista', done: false, materials: [], activities: [] },
        ] },
      ],
    },
  ];

  const archivedRooms = [{ id: 'quim', name: 'Química 2025', subject: 'Química', students: 21, cover: img('science-640.webp') }];

  const activities = [
    { id: 'quiz-celula', room: 'bio', type: 'Cuestionario', title: 'Cuestionario: partes de la célula', due: '24 nov, 23:01', delivered: 3, total: 24, corrected: 1, status: 'Publicada', studentState: 'Por empezar', cover: img('biology-640.webp'), questions: 10 },
    { id: 'informe-luz', room: 'foto', type: 'Trabajo práctico', title: 'Informe: la luz en la fotografía', due: '28 nov, 18:00', delivered: 5, total: 18, corrected: 2, status: 'Publicada', studentState: 'Entregado', cover: img('creative-640.webp') },
    { id: 'lectura-quiroga', room: 'lit', type: 'Trabajo práctico', title: 'Lectura: «El almohadón de plumas»', due: '27 nov, 17:01', delivered: 0, total: 27, corrected: 0, status: 'Publicada', studentState: 'Borrador guardado', cover: img('literature-640.webp') },
    { id: 'tp-hojas', room: 'bio', type: 'Trabajo práctico', title: 'TP: observación de hojas', due: '2 dic, 12:00', delivered: 0, total: 24, corrected: 0, status: 'Borrador', studentState: null, cover: img('biology-640.webp') },
  ];

  const submissions = [
    { id: 's1', student: 'Agustina Ríos', initials: 'AR', when: '23 nov, 10:59', state: 'Devolución guardada · privada', activity: 'informe-luz', text: 'Para la foto de la ventana usé una apertura grande (f/2.8) y velocidad de 1/250. La luz entra de costado y genera mucho contraste entre la cara y el fondo, por eso la sombra se ve tan marcada. Si hubiera cerrado el diafragma, el fondo se vería más nítido pero la foto más oscura.' },
    { id: 's2', student: 'Bruno Sosa', initials: 'BS', when: '23 nov, 14:20', state: 'Sin corregir', activity: 'informe-luz', text: 'La exposición es la cantidad de luz que llega al sensor. En mi foto de la plaza bajé el ISO para que no haya ruido y compensé con más tiempo de exposición.' },
    { id: 's3', student: 'Carla Méndez', initials: 'CM', when: '24 nov, 08:02', state: 'Sin corregir', activity: 'informe-luz', text: 'Usé luz artificial de una lámpara cálida. El contraste es bajo porque la luz es difusa.' },
  ];

  const semaforo = [
    { student: 'Tomás Herrera', initials: 'TH', room: 'Biología 3.° B', level: 'red', reason: 'No entregó las dos últimas actividades', evidence: '0 de 2 entregas · último ingreso hace 9 días' },
    { student: 'Julieta Paz', initials: 'JP', room: 'Fotografía y luz', level: 'amber', reason: 'Bajó el rendimiento en Exposición', evidence: 'Cuestionario 4/10 · antes 8/10' },
    { student: 'Mateo Giménez', initials: 'MG', room: 'Biología 3.° B', level: 'amber', reason: 'Entrega fuera de término', evidence: 'Informe entregado 2 días tarde' },
    { student: 'Agustina Ríos', initials: 'AR', room: 'Fotografía y luz', level: 'green', reason: 'Al día y con buen avance', evidence: '5 de 5 entregas · promedio 9' },
  ];

  const students = [
    ['Agustina Ríos', 'AR', 9.0, '5/5', 'green'], ['Bruno Sosa', 'BS', 7.5, '4/5', 'green'], ['Carla Méndez', 'CM', 8.0, '5/5', 'green'],
    ['Julieta Paz', 'JP', 5.5, '4/5', 'amber'], ['Mateo Giménez', 'MG', 6.0, '3/5', 'amber'], ['Tomás Herrera', 'TH', null, '1/5', 'red'],
    ['Valentina Ruiz', 'VR', 8.5, '5/5', 'green'], ['Lautaro Díaz', 'LD', 7.0, '4/5', 'green'],
  ].map(([name, initials, avg, done, level]) => ({ name, initials, avg, done, level }));

  const wall = [
    { author: 'Lucía Demo', initials: 'LD', role: 'Docente', when: 'Hoy, 09:12', text: '¡Buen día! Mañana llevamos las hojas que juntaron para observar en el microscopio. Si alguien no tiene, traigo de más 🌿', pinned: true, replies: [{ author: 'Marina Demo', initials: 'MD', text: '¿Sirven hojas de malvón?' }, { author: 'Lucía Demo', initials: 'LD', text: 'Sí, son ideales porque tienen estomas bien visibles.' }] },
    { author: 'Bruno Sosa', initials: 'BS', role: 'Estudiante', when: 'Ayer, 18:40', text: '¿El cuestionario de la célula cuenta para la nota del trimestre?', replies: [{ author: 'Lucía Demo', initials: 'LD', text: 'Cuenta como práctica: lo que importa es que lo hagan y vean la devolución.' }] },
  ];

  const library = [
    { t: 'Apunte: la célula en tu cocina', k: 'DOCX', kind: 'doc', s: '1,8 MB', topic: 'Qué es una célula', linked: 'Cuestionario: partes de la célula' },
    { t: 'Esquema: organelas y funciones', k: 'MAPA', kind: 'map', s: 'Esquema interactivo', topic: 'Partes de la célula', linked: null },
    { t: 'Guía de laboratorio', k: 'PDF', kind: 'pdf', s: '640 kB', topic: 'Microscopio y observación', linked: 'TP: observación de hojas' },
    { t: 'Material teórico: fotosíntesis', k: 'FOX', kind: 'doc', s: 'Formato FoxMind', topic: 'Fotosíntesis', linked: null },
  ];

  const events = [
    { day: 24, start: '10:00', end: '11:30', title: 'Clase: Biología 3.° B', kind: 'class', label: 'Clase personal', note: 'Observación de hojas al microscopio.', roles: ['docente'] },
    { day: 24, start: '15:00', end: '16:00', title: 'Reunión de departamento', kind: 'personal', label: 'Actividad personal', roles: ['docente'] },
    { day: 24, start: '19:01', end: '19:30', title: 'Repaso: la célula', kind: 'study', label: 'Repaso de Mi estudio', roles: ['estudiante'] },
    { day: 24, start: '23:01', end: '', title: 'Cierra: Cuestionario partes de la célula', kind: 'deadline', label: 'Plazo', roles: ['estudiante'] },
    { day: 25, start: '13:00', end: '14:00', title: 'Clase: Fotografía y luz', kind: 'class', label: 'Clase personal', roles: ['docente', 'estudiante'] },
    { day: 26, start: '09:00', end: '10:00', title: 'Evaluación de Literatura', kind: 'deadline', label: 'Evaluación', roles: ['docente', 'estudiante'] },
    { day: 27, start: '17:01', end: '', title: 'Cierra: Lectura de Quiroga', kind: 'deadline', label: 'Plazo', roles: ['estudiante'] },
    { day: 28, start: '18:00', end: '', title: 'Informe: la luz en la fotografía', kind: 'deadline', label: 'Plazo', roles: ['docente', 'estudiante'] },
    { day: 30, start: '18:30', end: '19:00', title: 'Repaso espaciado: Contraste', kind: 'study', label: 'Repaso de Mi estudio', roles: ['estudiante'] },
  ];

  const notifications = {
    docente: [
      { icon: 'file', title: 'Agustina Ríos entregó «Informe: la luz en la fotografía»', when: 'Hace 12 min', unread: true, to: '#/correccion/informe-luz' },
      { icon: 'chat', title: 'Nueva consulta de Bruno Sosa en el muro de Biología 3.° B', when: 'Hace 1 h', unread: true, to: '#/aula/bio/muro' },
      { icon: 'spark', title: 'Foxy terminó tu cuestionario «Partes de la célula»', when: 'Ayer', unread: false, to: '#/foxy' },
      { icon: 'users', title: '3 estudiantes se unieron a Fotografía y luz con el código', when: 'Lun 23', unread: false, to: '#/aula/foto/estudiantes' },
    ],
    estudiante: [
      { icon: 'check', title: 'Lucía Demo publicó tu devolución de «Informe: la luz en la fotografía»', when: 'Hace 20 min', unread: true, to: '#/actividad/informe-luz' },
      { icon: 'calendar', title: 'Recordatorio: Repaso de la célula hoy a las 19:01', when: 'Hace 2 h', unread: true, to: '#/agenda' },
      { icon: 'users', title: 'Te invitaron a «Química orgánica 5.° A»', when: 'Ayer', unread: false, invite: true },
      { icon: 'book', title: 'Nuevo material en Biología 3.° B: Esquema de organelas', when: 'Lun 23', unread: false, to: '#/aula/bio/biblioteca' },
    ],
  };

  const folders = [
    { id: 'foto', name: 'Fotografía y luz', subject: 'Fotografía', year: 2026, linked: 'Fotografía y luz', cover: img('creative-640.webp'), weak: 'Exposición', shareWithTeacher: true,
      topics: [ { name: 'Exposición', state: 'cuesta', level: 1 }, { name: 'Contraste', state: 'camino', level: 2 }, { name: 'Luz natural y artificial', state: 'sin', level: 0 }, { name: 'Regla de tercios', state: 'lo', level: 3 } ],
      materials: [{ t: 'Apunte: triángulo de exposición', k: 'PDF' }, { t: 'Mis fotos de práctica', k: 'ZIP' }] },
    { id: 'bio', name: 'Biología: la célula', subject: 'Biología', year: 2026, linked: 'Biología 3.° B', cover: img('biology-640.webp'), weak: 'Célula animal y vegetal', shareWithTeacher: false,
      topics: [ { name: 'Qué es una célula', state: 'lo', level: 3 }, { name: 'Partes de la célula', state: 'repasar', level: 2 }, { name: 'Célula animal y vegetal', state: 'camino', level: 1 }, { name: 'Microscopio y observación', state: 'sin', level: 0 } ],
      materials: [{ t: 'Apunte: la célula en tu cocina', k: 'DOCX' }] },
    { id: 'hist', name: 'Historia: Revolución de Mayo', subject: 'Historia', year: 2026, linked: null, cover: img('society-640.webp'), weak: null, shareWithTeacher: false,
      topics: [ { name: 'Antecedentes', state: 'lo', level: 3 }, { name: 'Semana de Mayo', state: 'camino', level: 2 }, { name: 'Primera Junta', state: 'sin', level: 0 } ],
      materials: [] },
  ];

  const stateLabel = { sin: 'Sin practicar', camino: 'En camino', lo: 'Lo tenés', repasar: 'Para repasar', cuesta: 'Te está costando' };

  const chatHistory = {
    docente: [
      { title: 'Cuestionario: partes de la célula', ctx: 'Biología 3.° B', when: 'Ayer' },
      { title: 'Rúbrica para el informe de luz', ctx: 'Fotografía y luz', when: 'Lun 23' },
      { title: 'Ideas para lo fantástico en Quiroga', ctx: 'Ideas generales', when: 'Vie 20' },
    ],
    estudiante: [
      { title: 'Práctica de exposición', ctx: 'Fotografía y luz', when: 'Hoy' },
      { title: '¿Qué diferencia hay entre ISO y apertura?', ctx: 'Fotografía y luz', when: 'Ayer' },
      { title: 'Repaso de organelas', ctx: 'Biología: la célula', when: 'Dom 22' },
    ],
  };

  return { users, rooms, archivedRooms, activities, submissions, semaforo, students, wall, library, events, notifications, folders, stateLabel, chatHistory, img };
})();
