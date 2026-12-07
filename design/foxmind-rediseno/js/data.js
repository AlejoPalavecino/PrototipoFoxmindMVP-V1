/* Datos ficticios de la maqueta. Ninguna persona, nota ni archivo es real. */
(() => {
  const U = (nombre, temas) => ({ nombre, temas });
  const planMat = [
    U('Fundamentos de las ecuaciones', ['Igualdades, identidades y ecuaciones', 'Miembros, términos, incógnita, coeficiente y grado', 'Solución y conjunto solución. Verificación por sustitución', 'Ecuaciones equivalentes y propiedades uniformes', 'Lenguaje coloquial y lenguaje simbólico']),
    U('Ecuaciones de primer grado', ['Forma general y procedimiento de resolución', 'Ecuaciones con paréntesis y denominadores numéricos', 'Ecuaciones sin solución y con infinitas soluciones', 'Despeje de fórmulas', 'Problemas de planteo y relación con la función lineal']),
    U('Sistemas de ecuaciones lineales', ['Ecuación lineal con dos incógnitas', 'Métodos de sustitución, igualación y reducción', 'Método gráfico', 'Clasificación de sistemas y posición de dos rectas', 'Problemas con dos incógnitas']),
    U('Ecuaciones de segundo grado', ['Ecuaciones incompletas', 'Factorización y completamiento de cuadrados', 'Fórmula resolvente y discriminante', 'Suma y producto de las raíces', 'Relación con la parábola', 'Problemas de áreas, números y movimiento']),
    U('Otros tipos de ecuaciones', ['Ecuaciones racionales y condiciones de existencia', 'Ecuaciones con radicales', 'Ecuaciones con valor absoluto', 'Ecuaciones exponenciales y logarítmicas sencillas', 'Trabajo integrador de resolución de problemas']),
  ];
  const planFoto = [
    U('La luz', ['Exposición', 'Contraste', 'Luz natural y luz artificial']),
    U('La cámara', ['Diafragma y profundidad de campo', 'Velocidad de obturación', 'Sensibilidad ISO']),
    U('Composición', ['Regla de los tercios', 'Líneas y puntos de fuga', 'Encuadre y ángulo']),
  ];

  const planEsc = [
    U('El texto narrativo', ['Narrador y punto de vista', 'Tiempo y espacio del relato', 'El conflicto']),
    U('El texto argumentativo', ['Tesis y argumentos', 'Conectores', 'La conclusión']),
  ];

  /* Estudiantes de 3.°A. estado: aldia | atencion | prioridad | sinEvidencia */
  const E = (id, nombre, estado, motivo, prom, aTermino, notas, temas) => ({ id, nombre, estado, motivo, prom, aTermino, notas, temas });
  const estudiantes = [
    E('e1', 'Marina Demo', 'atencion', 'Bajó en las dos últimas notas', 6.4, [1, 1, 0, 1], [8, 7.5, 6, 5.5], { fuertes: ['Lenguaje coloquial y simbólico', 'Verificación por sustitución'], reforzar: ['Ecuaciones con denominadores', 'Despeje de fórmulas'] }),
    E('e2', 'Tomás Ejemplo', 'prioridad', '2 entregas sin presentar', 4.8, [1, 0, 0, 1], [6, 5, 4, 4.5], { fuertes: ['Igualdades e identidades'], reforzar: ['Procedimiento de resolución', 'Problemas de planteo', 'Ecuaciones con paréntesis'] }),
    E('e3', 'Abril Prueba', 'aldia', '', 8.9, [1, 1, 1, 1], [8.5, 9, 9, 9], { fuertes: ['Problemas de planteo', 'Despeje de fórmulas'], reforzar: [] }),
    E('e4', 'Joaquín Muestra', 'aldia', '', 7.6, [1, 1, 1, 0], [7, 7.5, 8, 8], { fuertes: ['Procedimiento de resolución'], reforzar: ['Ecuaciones sin solución'] }),
    E('e5', 'Lola Ficticia', 'prioridad', 'Promedio por debajo de 5', 4.2, [1, 1, 0, 0], [5, 4.5, 4, 3.5], { fuertes: [], reforzar: ['Miembros y términos', 'Propiedades uniformes', 'Lenguaje simbólico'] }),
    E('e6', 'Bruno Modelo', 'atencion', '1 entrega fuera de plazo', 6.9, [1, 0, 1, 1], [7, 6.5, 7, 7], { fuertes: ['Verificación por sustitución'], reforzar: ['Problemas de planteo'] }),
    E('e7', 'Camila Ensayo', 'aldia', '', 9.2, [1, 1, 1, 1], [9, 9, 9.5, 9.5], { fuertes: ['Despeje de fórmulas', 'Problemas de planteo'], reforzar: [] }),
    E('e8', 'Santino Borrador', 'sinEvidencia', 'Se sumó hace 4 días', null, [], [], { fuertes: [], reforzar: [] }),
  ];
  const semaforo = { aldia: 15, atencion: 4, prioridad: 3, sinEvidencia: 2 };

  const consignaTP = {
    objetivo: 'Explicar y modelar con ecuaciones situaciones de todos los días, justificando cada paso.',
    intro: 'Resolvé cada consigna de forma clara y ordenada. En todas, decí qué representa la incógnita y justificá los pasos que das.',
    items: [
      { t: 'Del problema a la ecuación', d: 'Planteá una situación cotidiana en la que haya que averiguar el precio de varios artículos iguales más un costo fijo (como entradas y un envío). Indicá qué representa la incógnita, con su unidad, y cuáles son el primer y el segundo miembro.', pide: ['Incógnita con unidad', 'Miembros y términos'] },
      { t: 'Identidad o ecuación', d: 'Explicá con tus palabras la diferencia entre una identidad y una ecuación. Proponé un ejemplo de cada una y justificá por qué una vale para cualquier valor y la otra no.', pide: ['Un ejemplo de cada una', 'Justificación'] },
      { t: 'Del lenguaje coloquial al simbólico', d: 'Redactá un problema breve sobre gastos, edades o distancias. Traducilo a una ecuación lineal y explicá qué significa cada término en el contexto que elegiste.', pide: ['Enunciado propio', 'Ecuación', 'Significado de cada término'] },
      { t: 'Verificá tu solución', d: 'Resolvé la ecuación del punto anterior y comprobá el resultado por sustitución. Contá si la respuesta tiene sentido en la situación.', pide: ['Resolución paso a paso', 'Verificación'] },
    ],
    rubrica: [
      { c: 'Modelización de la situación', p: 34, e: 'Propone situaciones coherentes, define la incógnita con su unidad y traduce bien del lenguaje coloquial al simbólico.' },
      { c: 'Justificación conceptual', p: 33, e: 'Explica con claridad la diferencia entre ecuación e identidad y fundamenta los pasos con las propiedades uniformes.' },
      { c: 'Resolución y verificación', p: 33, e: 'Resuelve sin errores de procedimiento y comprueba el resultado por sustitución.' },
    ],
  };

  const preguntas = [
    { q: 'En la ecuación 3x + 5 = 20, el número 5 es un término independiente.', r: 'V' },
    { q: 'Una identidad es una igualdad que se cumple sólo para algunos valores de la incógnita.', r: 'F' },
    { q: 'Si a los dos miembros de una ecuación les sumo el mismo número, obtengo una ecuación equivalente.', r: 'V' },
    { q: 'x = 4 es solución de 2x − 3 = 7.', r: 'F' },
    { q: '«El doble de un número aumentado en tres» se escribe 2x + 3.', r: 'V' },
    { q: 'El coeficiente de la incógnita en 7x − 1 = 0 es −1.', r: 'F' },
  ];

  window.FM_DATA = {
    docente: { nombre: 'Lucía Demo', pila: 'Lucía', ini: 'LD', rol: 'Docente', correo: 'lucia@example.test' },
    estudiante: { nombre: 'Marina Demo', pila: 'Marina', ini: 'MD', rol: 'Estudiante', correo: 'marina@example.test' },
    aulas: {
      mat: { id: 'mat', nombre: 'Matemática: Ecuaciones', materia: 'Matemática', grupo: '3.°A', anio: 2026, portada: 'math-640.webp', color: '#FF782D', estudiantes: 24, plan: planMat, dados: 9, codigo: 'K7M2-QX4D', docente: 'Lucía Demo' },
      foto: { id: 'foto', nombre: 'Fotografía y luz', materia: 'Arte', grupo: 'Taller A', anio: 2026, portada: 'creative-640.webp', color: '#5A9FE0', estudiantes: 18, plan: planFoto, dados: 4, codigo: 'P3RT-9HWA', docente: 'Lucía Demo' },
    },
    /* Aula de otra docente: Marina entra cuando acepta la invitación o usa el código. */
    invitacion: { id: 'esc', nombre: 'Taller de escritura', materia: 'Lengua', grupo: '3.°A', anio: 2026, portada: 'literature-640.webp', color: '#1D6B57', estudiantes: 22, plan: planEsc, dados: 2, codigo: 'W8RT-3ESC', docente: 'Ana Ensayo', ajena: true },
    estudiantes, semaforo, consignaTP, preguntas,
    estados: { aldia: ['Al día', 'ok'], atencion: ['Para mirar', 'aviso'], prioridad: ['Prioridad', 'error'], sinEvidencia: ['Sin evidencia todavía', ''] },
    actividades: [
      { id: 'tp1', aula: 'mat', tipo: 'Trabajo práctico', titulo: 'De la vida cotidiana a la ecuación', estado: 'Publicada', vence: 'Vie 11 dic · 16:15', venceCorto: '11 dic', unidad: 0, temas: [0, 4], entregas: 17, sinCorregir: 5, entrega: 'archivo' },
      { id: 'q1', aula: 'mat', tipo: 'Cuestionario', titulo: 'Verdadero o falso: las partes de una ecuación', estado: 'Publicada', vence: 'Mar 15 dic · 23:59', venceCorto: '15 dic', unidad: 0, temas: [1, 2, 3], entregas: 21, sinCorregir: 0, entrega: 'preguntas' },
      { id: 'ev1', aula: 'mat', tipo: 'Evaluación', titulo: 'Ecuaciones de primer grado', estado: 'Borrador', vence: 'Sin fecha', venceCorto: '—', unidad: 1, temas: [0, 1], entregas: 0, sinCorregir: 0, entrega: 'preguntas' },
    ],
    entregas: [
      { est: 'e3', act: 'tp1', cuando: 'Hace 3 días', archivo: 'TP1 - Abril Prueba.pdf', aTiempo: true },
      { est: 'e5', act: 'tp1', cuando: 'Hace 2 días', archivo: 'TP1 - Lola Ficticia.docx', aTiempo: true },
      { est: 'e4', act: 'tp1', cuando: 'Ayer', archivo: 'TP ecuaciones Joaquin.pdf', aTiempo: true },
      { est: 'e6', act: 'tp1', cuando: 'Ayer', archivo: 'bruno_tp1.pdf', aTiempo: false },
      { est: 'e7', act: 'tp1', cuando: 'Hoy, 9:12', archivo: 'Camila - TP1.pdf', aTiempo: true },
    ],
    materiales: [
      { id: 'm1', aula: 'mat', nombre: '02 - Fundamentos de ecuaciones.pdf', peso: '50 kB', unidad: 0, tema: null, fecha: '28 nov' },
      { id: 'm2', aula: 'mat', nombre: '03 - Ecuaciones de primer grado.docx', peso: '212 kB', unidad: 1, tema: 0, fecha: '2 dic' },
      { id: 'm3', aula: 'mat', nombre: '07 - Guía de problemas y ejercitación.docx', peso: '96 kB', unidad: 1, tema: 4, fecha: '3 dic' },
      { id: 'm4', aula: 'mat', nombre: 'Esquema - Partes de una ecuación.png', peso: '340 kB', unidad: 0, tema: 1, fecha: '4 dic' },
    ],
    consultas: [
      { est: 'e2', aula: 'mat', txt: '¿En el punto 3 puedo usar un problema de edades?', cuando: 'Hace 1 h' },
      { est: 'e6', aula: 'mat', txt: 'No me deja subir el archivo, pesa 24 MB.', cuando: 'Ayer' },
    ],
    agenda: [
      { dia: 5, h: '08:00', fin: '09:20', t: 'Clase con 3.°A', d: 'Ecuaciones con paréntesis', tipo: 'clase', aula: 'mat' },
      { dia: 5, h: '11:00', fin: '11:40', t: 'Reunión de área', d: 'Sala de docentes', desc: 'Llevar la planificación de la unidad 2 y las notas del primer trabajo práctico.', tipo: 'propio', cat: 'reunion', mio: true, de: 'docente', aviso: '30', rep: { tipo: 'semana', dias: [], hasta: null } },
      { dia: 7, h: '18:00', fin: '18:30', t: 'Repasar ecuaciones', d: 'Media hora de práctica', desc: 'Una práctica corta en la carpeta de Matemática antes de la evaluación del 17.', tipo: 'propio', cat: 'estudio', mio: true, de: 'estudiante', aviso: '30', rep: { tipo: 'custom', dias: [0, 2, 4], hasta: 16 } },
      { dia: 5, h: '18:00', fin: '', t: 'Corregir TP de 3.°A', d: '5 entregas esperan', tipo: 'recordatorio', aula: 'mat', cuenta: true },
      { dia: 9, h: '10:10', fin: '11:30', t: 'Taller A · Fotografía', d: 'Salida al patio: luz natural', tipo: 'clase', aula: 'foto' },
      { dia: 11, h: '16:15', fin: '', t: 'Cierra «De la vida cotidiana a la ecuación»', d: 'Trabajo práctico · 3.°A', tipo: 'plazo', aula: 'mat', act: 'tp1' },
      { dia: 15, h: '23:59', fin: '', t: 'Cierra el cuestionario de verdadero o falso', d: 'Cuestionario · 3.°A', tipo: 'plazo', aula: 'mat', act: 'q1' },
      { dia: 17, h: '08:00', fin: '09:20', t: 'Evaluación: primer grado', d: '3.°A', tipo: 'clase', cat: 'examen', aula: 'mat' },
    ],
    notis: {
      docente: [
        { id: 'dn1', t: '5 entregas nuevas en «De la vida cotidiana a la ecuación»', d: '3.°A · la más antigua espera hace 3 días', cuando: 'Hoy, 9:12', ir: '#/actividad/tp1/entregas', icon: 'file', nueva: true },
        { id: 'dn2', t: 'Tomás Ejemplo hizo una consulta', d: '«¿En el punto 3 puedo usar un problema de edades?»', cuando: 'Hace 1 h', ir: '#/aula/mat/muro', icon: 'chat', nueva: true },
        { id: 'dn3', t: 'Marina Demo compartió su estudio con vos', d: 'Carpeta «Matemática: Ecuaciones»', cuando: 'Ayer', ir: '#/aula/mat/estudiantes', icon: 'share', nueva: false },
        { id: 'dn4', t: 'Tu material «Guía de problemas» ya está publicado', d: 'Biblioteca de 3.°A', cuando: '3 dic', ir: '#/aula/mat/biblioteca', icon: 'book', nueva: false },
      ],
      estudiante: [
        { id: 'n1', t: 'Tenés un cuestionario nuevo', d: 'Verdadero o falso: las partes de una ecuación · cierra el 15 de diciembre', cuando: 'Hoy, 10:40', ir: '#/actividad/q1', icon: 'quiz', nueva: true },
        { id: 'n2', t: 'Te invitaron a «Taller de escritura»', d: 'Invitación de Prof. Ana Ensayo', cuando: 'Ayer', ir: '#/aulas', icon: 'mail', nueva: true },
        { id: 'n3', t: 'Mañana toca repasar', d: 'Ecuaciones con paréntesis · 20 min', cuando: 'Ayer', ir: '#/carpeta/mat', icon: 'calendar', nueva: false },
      ],
    },
    cuota: {
      docente: { usado: 18, renueva: '1 de enero', usos: [['Actividades con Foxy', '6 pedidos', 7], ['Chat de Foxy', '14 mensajes', 5], ['Planes de clase', '3 pedidos', 4], ['Análisis de planes de aula', '2 archivos', 2]] },
      estudiante: { usado: 31, renueva: '1 de enero', usos: [['Explicaciones', '19 pedidos', 12], ['Práctica con devolución', '8 sesiones', 10], ['Esquemas e imágenes', '4 pedidos', 6], ['Planes de repaso', '2 pedidos', 3]] },
    },
    carpetas: [
      { id: 'mat', nombre: 'Matemática: Ecuaciones', materia: 'Matemática', portada: 'math-640.webp', aula: 'mat', practicados: 7, total: 26, compartida: true, ultimo: 'Ayer' },
      { id: 'bio', nombre: 'Biología: la célula', materia: 'Biología', portada: 'biology-640.webp', aula: null, practicados: 3, total: 12, compartida: false, ultimo: 'Hace 5 días' },
    ],
    /* Dominio por tema en la carpeta de Marina: 0 sin practicar, 1 en camino, 2 firme */
    dominio: { '0-0': 2, '0-1': 2, '0-2': 1, '0-3': 1, '0-4': 2, '1-0': 1, '1-1': 0, '1-2': 0 },
  };
})();
