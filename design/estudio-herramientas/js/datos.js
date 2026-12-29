/* Datos ficticios. Ninguna persona, aula ni archivo es real. */
window.FH = window.FH || {};
(() => {
  const FH = window.FH, FM = window.FM;
  FH.icon = FM.icon;
  FH.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  FH.$ = (s, r = document) => r.querySelector(s);
  FH.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  FH.IMG = '../foxmind-rediseno/assets/img/';
  /* esquemas.js, de la maqueta del rediseño, usa estos tres. */
  Object.assign(FM, { esc: FH.esc, $: FH.$, $$: FH.$$ });
  FH.lista = (xs) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
  FH.plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  FH.mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* Los cinco estados del Mapa de temas (src/core/domain/study/topic-map.ts). */
  FH.ESTADOS = { nada: 'Sin practicar', camino: 'En camino', firme: 'Lo tenés', repasar: 'Para repasar', cuesta: 'Te está costando' };
  FH.flojo = (e) => e === 'cuesta' || e === 'repasar';

  /* Un plan es una lista de unidades. El id de un tema es «unidad.tema». */
  const mat = (id, nombre, tipo, largo, temas, x = {}) => ({ id, nombre, tipo, largo, temas, ...x });
  FH.C = {
    nombre: 'Matemática: Ecuaciones', aula: 'Matemática 3.\u2060°\u00a0A', docente: 'Lucía Demo', compartida: true,
    plan: [
      ['Fundamentos de las ecuaciones', ['Igualdades, identidades y ecuaciones', 'Miembros, términos e incógnita', 'Solución y verificación', 'Ecuaciones equivalentes']],
      ['Ecuaciones de primer grado', ['Procedimiento de resolución', 'Ecuaciones con paréntesis', 'Ecuaciones con denominadores', 'Ecuaciones sin solución', 'Problemas de planteo']],
      ['Sistemas de ecuaciones', ['Ecuación con dos incógnitas', 'Sustitución e igualación', 'Método gráfico', 'Problemas con dos incógnitas']],
    ],
    estado: { '0.0': 'firme', '0.1': 'firme', '0.2': 'repasar', '0.3': 'firme', '1.0': 'camino', '1.1': 'cuesta' },
    materiales: [
      mat('m3', 'Ecuaciones con paréntesis, paso a paso', 'Presentación', '14 diapositivas', ['1.1'], { cita: 'El número que está afuera multiplica a todos los términos del paréntesis.', lugar: 'Diapositiva 5' }),
      mat('m2', 'Guía de problemas de la unidad 2', 'PDF', '6 hojas', ['1.0', '1.1', '1.4'], { cita: 'Tres amigos compran una entrada y un combo cada uno. En total pagan $\u00a013.500.', lugar: 'Hoja 2' }),
      mat('p1', 'Mis apuntes del lunes', 'Word', '2 hojas', ['1.0', '1.1'], { cita: 'Comprobar siempre: poner el número en la ecuación del principio.', lugar: 'Hoja 1', propio: true }),
      mat('p2', 'Foto del pizarrón', 'Imagen', '1 foto', ['1.1'], { propio: true, ilegible: 'Foxy no pudo leer el texto de esta foto.' }),
      mat('m1', 'Fundamentos de ecuaciones', 'PDF', '12 hojas', ['0.0', '0.1', '0.3'], { cita: 'Dos ecuaciones son equivalentes cuando tienen la misma solución.', lugar: 'Hoja 7' }),
    ],
  };
  FH.sugerido = '1.1';
  FH.ids = FH.C.plan.flatMap(([, ts], u) => ts.map((_, t) => `${u}.${t}`));
  FH.tema = (id) => { const [u, t] = id.split('.').map(Number); return FH.C.plan[u]?.[1][t]; };
  FH.estado = (id) => FH.C.estado[id] || 'nada';
  FH.practicados = () => FH.ids.filter((id) => FH.estado(id) !== 'nada').length;

  /* Las fechas se cuentan desde hoy, para que el calendario siempre tenga sentido. */
  FH.iso = (x) => new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  FH.dia = (s) => new Date(`${s}T12:00`);
  FH.en = (d, desde) => { const x = desde ? FH.dia(desde) : new Date(); x.setDate(x.getDate() + d); return FH.iso(x); };
  FH.habil = (s) => { const d = FH.dia(s).getDay(); return d === 6 ? FH.en(2, s) : d ? s : FH.en(1, s); };
  FH.larga = (s) => FH.dia(s).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  FH.corta = (s) => FH.dia(s).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '');
  FH.renueva = () => { const x = new Date(); return new Date(x.getFullYear(), x.getMonth() + 1, 1).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' }).replace(/^1 /, '1.\u2060° '); };
})();
