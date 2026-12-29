/* Datos ficticios. Ninguna aula, persona ni archivo es real. */
window.FH = window.FH || {};
(() => {
  const FH = window.FH;
  FH.icon = window.FM.icon;
  FH.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  FH.$ = (s, r = document) => r.querySelector(s);
  FH.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  FH.IMG = '../foxmind-rediseno/assets/img/';

  /* Un plan es una lista de unidades. El id de un tema es «unidad.tema». */
  const plan3 = [
    ['Fundamentos de las ecuaciones', ['Igualdades, identidades y ecuaciones', 'Miembros, términos e incógnita', 'Solución y verificación', 'Ecuaciones equivalentes']],
    ['Ecuaciones de primer grado', ['Procedimiento de resolución', 'Ecuaciones con paréntesis', 'Ecuaciones con denominadores', 'Ecuaciones sin solución', 'Problemas de planteo']],
    ['Sistemas de ecuaciones', ['Ecuación con dos incógnitas', 'Sustitución e igualación', 'Método gráfico', 'Problemas con dos incógnitas']],
  ];
  const planTaller = [
    ['Números enteros', ['Suma y resta', 'Multiplicación y regla de signos', 'Operaciones combinadas']],
    ['Lenguaje algebraico', ['Del enunciado a la expresión', 'Propiedad distributiva', 'Valor numérico']],
  ];
  const aula = (id, nombre, grupo, alumnos, portada, color, plan, actual, materiales, actividades = []) => ({ id, nombre, grupo: grupo.replace('.°', '.\u2060°'), alumnos, portada, color, plan, actual, materiales, actividades });
  const mat = (id, nombre, tipo, largo, temas, cita, ilegible) => ({ id, nombre, tipo, largo, temas, cita, ilegible });

  FH.aulas = [
    aula('a3a', 'Matemática', '3.°\u00a0A', 24, 'math-640.webp', '#8CC2F0', plan3, '1.1', [
      mat('m2', 'Guía de problemas de la unidad 2', 'PDF', '6 hojas', ['1.0', '1.1', '1.4'], 'Tres amigos compran una entrada y un combo cada uno. En total pagan $\u00a013.500.'),
      mat('m3', 'Ecuaciones con paréntesis, paso a paso', 'Presentación', '14 diapositivas', ['1.1'], 'El número que está afuera multiplica a todos los términos del paréntesis.'),
      mat('m5', 'Errores frecuentes del diagnóstico', 'Word', '3 hojas', ['1.1', '1.2'], 'Once de veinticuatro multiplicaron sólo el primer término.'),
      mat('m4', 'Foto del pizarrón', 'PDF escaneado', '1 hoja', ['1.1'], '', 'Foxy no pudo leer el texto de esta foto.'),
      mat('m1', 'Fundamentos de ecuaciones', 'PDF', '12 hojas', ['0.0', '0.1', '0.3'], 'Dos ecuaciones son equivalentes cuando tienen la misma solución.'),
      mat('m6', 'Sistemas: primeras ideas', 'PDF', '8 hojas', ['2.0'], 'Un sistema reúne dos condiciones que se cumplen a la vez.'),
    ], [['tp1', 'Trabajo práctico: ecuaciones de todos los días'], ['tp2', 'Guía de problemas de planteo']]),
    aula('a3b', 'Matemática', '3.°\u00a0B', 22, 'science-640.webp', '#D9A66B', plan3, '1.0', [], [['tp1', 'Trabajo práctico: ecuaciones de todos los días'], ['tp3', 'Presentación oral de un problema']]),
    aula('a3c', 'Matemática', '3.°\u00a0C', 26, 'creative-640.webp', '#FFC94D', plan3, '1.1', []),
    aula('t2a', 'Taller de Matemática', '2.°\u00a0A', 18, 'general-640.webp', '#8FCBB8', planTaller, '1.1', []),
  ];
  FH.aula = (id) => FH.aulas.find((a) => a.id === id);
  FH.tema = (a, id) => { const [u, t] = id.split('.').map(Number); return a.plan[u]?.[1][t]; };
  FH.nombreAula = (a) => `${a.nombre} ${a.grupo}`;
  FH.idsTemas = (a) => a.plan.flatMap(([, ts], u) => ts.map((_, t) => `${u}.${t}`));
  FH.estadoTema = (a, id) => { const ids = FH.idsTemas(a), i = ids.indexOf(id), k = ids.indexOf(a.actual); return i < k ? 'dado' : i === k ? 'actual' : 'proximo'; };
  /* Los temas de otra aula se proponen sólo si se llaman igual. */
  FH.coincide = (a, nombres) => FH.idsTemas(a).find((id) => nombres.includes(FH.tema(a, id))) || null;
  FH.lista = (xs) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
  FH.plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
})();
