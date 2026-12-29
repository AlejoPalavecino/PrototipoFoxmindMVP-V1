/* El contenido de ejemplo de cada creación. La forma sale de lo que se eligió en la ventana;
   el texto es siempre sobre ecuaciones con paréntesis. */
(() => {
  const FH = window.FH; const { esc } = FH;
  const p = (s) => `<p>${s}</p>`;
  const ol = (xs) => `<ol>${xs.map((x) => `<li>${x}</li>`).join('')}</ol>`;
  const ul = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;

  FH.tiempos = (dur, momento) => {
    const [a, c] = { presentar: [.2, .2], practicar: [.15, .15], repasar: [.25, .25], cerrar: [.15, .3] }[momento];
    const r = (n) => Math.max(5, Math.round(n / 5) * 5);
    const ini = r(dur * a), cie = r(dur * c);
    return [ini, dur - ini - cie, cie];
  };
  const modo = { solo: ['Cada estudiante', 'compara los dos caminos en su carpeta', 'individual'], parejas: ['Cada pareja', 'resuelve un camino por persona y después los comparan', 'en parejas'], grupos: ['Cada grupo de cuatro', 'reparte los dos caminos y arma una explicación en común', 'en grupos'] };

  const ficha = [
    ['Las entradas', 'Tres amigos compran una entrada y un combo cada uno. El combo cuesta $\u00a01.500 y en total pagan $\u00a013.500. Escribí la ecuación y averiguá cuánto cuesta cada entrada.'],
    ['Dos caminos', 'Resolvé 4 (x − 2) = 20 de dos formas: primero distribuyendo y después dividiendo los dos miembros por 4. ¿Llegás al mismo resultado?'],
    ['Encontrá el error', 'Alguien escribió: 5 (x + 2) = 30, entonces 5x + 2 = 30. Marcá el error, explicalo con tus palabras y resolvé bien la ecuación.'],
    ['Inventá un problema', 'Escribí una situación que se resuelva con 2 (x + 100) = 900. Intercambiala con otra persona del curso.'],
  ];
  const ticket = [
    ['Resolvé', 'Averiguá el valor de x en 2 (x + 3) = 14 y comprobá el resultado.'],
    ['Explicá', 'Alguien escribió 2x + 3 = 14 para la misma ecuación. ¿Qué le dirías?'],
  ];
  const guiada = [
    ['Las entradas', 'Tres amigos compran una entrada y un combo cada uno. El combo cuesta $\u00a01.500 y en total pagan $\u00a013.500. Completá: cada uno paga x + ____. Los tres pagan 3 (x + ____) = ____.'],
    ['Primer paso', 'Dividí los dos miembros por 3 y completá: x + 1500 = ____.'],
    ['Segundo paso', 'Restá 1500 en los dos miembros. Entonces x = ____.'],
    ['Comprobá', 'Reemplazá x por tu resultado. ¿Los tres pagan $\u00a013.500?'],
  ];
  const desafio = [
    ['Las entradas, con descuento', 'Tres amigos compran una entrada y un combo de $\u00a01.500 cada uno. Con un descuento total de $\u00a0900, pagan $\u00a012.600. ¿Cuánto cuesta cada entrada?'],
    ['Dos paréntesis', 'Resolvé 2 (x + 5) = 3 (x − 1) y explicá qué hiciste con cada paréntesis.'],
    ['Para siempre', '¿Qué valores de x cumplen 4 (x + 1) = 4x + 4? Justificá tu respuesta.'],
  ];
  FH.versiones = { guiada: ['Más guiada', guiada], estandar: ['Estándar', ficha], desafio: ['Con desafío', desafio] };
  FH.piezas = { ficha: ['Ficha del alumno', ficha], tarjetas: ['Tarjetas para recortar', []], ticket: ['Ticket de salida', ticket] };
  const tarjetas = [['3 (x + 2) = 18', 'x = 4'], ['2 (x − 5) = 6', 'x = 8'], ['5 (x + 1) = 35', 'x = 6'], ['4 (x − 3) = 8', 'x = 5'], ['6 (x + 4) = 30', 'x = 1'], ['3 (x − 1) = 27', 'x = 10'], ['2 (x + 7) = 20', 'x = 3'], ['7 (x − 2) = 0', 'x = 2']];

  const consignas = (xs) => ol(xs.map(([t, d]) => `<strong>${t}.</strong> ${d}`));
  const htmlTarjetas = (n) => `<div class="tarjetas">${tarjetas.slice(0, n / 2).flatMap(([a, b]) => [a, b]).map((t) => `<span>${t}</span>`).join('')}</div>`;

  /* ---------- Quiz: las preguntas se arman con números distintos, sin repetir ---------- */
  const nums = { facil: [[2, 3, 4], [3, 2, 5], [2, 5, 1], [4, 1, 3], [5, 2, 2], [3, 4, 6], [2, 1, 7], [6, 1, 2], [4, 3, 5], [3, 1, 8]], medio: [[3, -2, 7], [4, 5, 3], [2, -6, 9], [5, 3, 4], [3, 8, 2], [6, -1, 5], [4, -3, 8], [2, 9, 6], [7, 2, 3], [5, -4, 6]], alto: [[3, -7, 4], [6, 5, -2], [4, -9, 5], [2, 11, -3], [5, -8, 3], [7, 4, -1], [3, 10, -4], [8, -3, 2], [6, -7, 5], [9, 2, -5]] };
  const n0 = (n) => String(n).replace('-', '−');
  const par = (a, b) => `${a} (x ${b < 0 ? '−' : '+'} ${Math.abs(b)})`;
  const hacer = {
    unica: (a, b, x) => { const c = a * (x + b), malas = [...new Set([x + b, c - b, a * x, x + 1, x - 1])].filter((v) => v !== x).slice(0, 2);
      const por = (v) => v === x + b ? `Dividiste bien, pero falta ${b < 0 ? 'sumar' : 'restar'} ${Math.abs(b)}.` : v === c - b ? 'Falta dividir por el número que está afuera.' : 'Reemplazá x en la ecuación: no se cumple.';
      return { q: `¿Cuál es la solución de ${par(a, b)} = ${n0(c)}?`, o: [[`x = ${n0(malas[0])}`, 0, por(malas[0])], [`x = ${n0(x)}`, 1, `Es correcta: ${a} por ${n0(x + b)} da ${n0(c)}.`], [`x = ${n0(malas[1])}`, 0, por(malas[1])]] }; },
    multiple: (a, b, x) => { const c = a * (x + b), s = (n) => `${n < 0 ? '−' : '+'} ${Math.abs(n)}`;
      return { q: `¿Qué ecuaciones son equivalentes a ${par(a, b)} = ${n0(c)}?`, o: [[`${a}x ${s(a * b)} = ${n0(c)}`, 1, 'Se distribuyó en todo el paréntesis.'], [`${a}x ${s(b)} = ${n0(c)}`, 0, 'Se multiplicó sólo el primer término.'], [`x ${s(b)} = ${n0(c / a)}`, 1, `Se dividieron los dos miembros por ${a}.`]] }; },
    vf: (a, b, x, i) => { const c = a * (x + b), v = i % 2 === 0;
      return { q: v ? `Para resolver ${par(a, b)} = ${n0(c)} se puede empezar dividiendo los dos miembros por ${a}.` : `${par(a, b)} es igual a ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)}.`, o: [['Verdadero', +v, v ? 'Dividir los dos miembros por el mismo número conserva la igualdad.' : 'Falta multiplicar el segundo término.'], ['Falso', +!v, v ? 'Es un paso válido y ahorra cuentas.' : `Lo correcto es ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(a * b)}.`]] }; },
    desarrollo: (a, b, x) => ({ q: `Resolvé ${par(a, b)} = ${n0(a * (x + b))} y explicá por qué cada paso conserva la igualdad.`, o: [], criterio: `Llega a x = ${n0(x)}, justifica cada paso y comprueba el resultado.` }),
  };
  FH.tiposQuiz = { unica: 'Opción única', multiple: 'Selección múltiple', vf: 'Verdadero o falso', desarrollo: 'Desarrollo' };
  FH.preguntas = (v) => Array.from({ length: v.cantidad }, (_, i) => { const k = v.tipos[i % v.tipos.length]; return { k, ...hacer[k](...nums[v.dificultad][i], Math.floor(i / v.tipos.length)) }; }).map((q, i) => q.k === 'vf' || !q.o.length ? q : { ...q, o: q.o.map((_, j) => q.o[(i + j) % q.o.length]) });

  /* ---------- Rúbrica ---------- */
  const criterios = [
    ['Planteo de la ecuación', 'Define la incógnita con su unidad y escribe una ecuación que representa toda la situación.', 'Define la incógnita, pero la ecuación deja afuera un dato.', 'Escribe números y operaciones sin una ecuación que los relacione.'],
    ['Uso del paréntesis', 'Distribuye o divide sin errores y puede explicar por qué eligió ese camino.', 'Resuelve bien algunos paréntesis y en otros multiplica un solo término.', 'Omite el paréntesis o multiplica sólo el primer término.'],
    ['Justificación de los pasos', 'Explica cada paso con una propiedad de la igualdad.', 'Explica algunos pasos o repite la cuenta con palabras.', 'Presenta el resultado sin explicar cómo llegó.'],
    ['Verificación', 'Reemplaza el resultado y decide si tiene sentido en la situación.', 'Reemplaza el resultado, pero no lo interpreta.', 'No comprueba el resultado.'],
    ['Comunicación', 'Presenta el trabajo ordenado y otra persona puede seguirlo.', 'Se entiende, aunque hay que reconstruir algún paso.', 'Los pasos están desordenados o incompletos.'],
    ['Problema propio', 'Inventa una situación creíble que se resuelve con la ecuación pedida.', 'La situación es creíble, pero no coincide del todo con la ecuación.', 'La situación no se relaciona con la ecuación.'],
  ];
  FH.criterios = (n) => { const base = Math.floor(100 / n / 5) * 5; return criterios.slice(0, n).map((c, i) => ({ nombre: c[0], logrado: c[1], proceso: c[2], inicial: c[3], peso: i === 0 ? 100 - base * (n - 1) : base })); };
  FH.niveles = { 3: ['Logrado', 'En proceso', 'Inicial'], 4: ['Destacado', 'Logrado', 'En proceso', 'Inicial'] };

  /* ---------- Creaciones: bloques con su fuente ---------- */
  const bloque = (t, html, src, extra = '') => ({ t, html, src, extra });
  const armar = {
    plan(v) {
      const [a, b, c] = FH.reparto(v), m = modo[v.modo], tiene = (k) => v.trae.includes(k);
      const abre = { presentar: 'Leé el problema en voz alta y pedí una estimación antes de escribir nada.', practicar: 'Retomá un ejercicio de la clase anterior y pedí que alguien cuente cómo lo pensó.', repasar: 'Escribí dos resoluciones, una con el error frecuente, y preguntá cuál está bien.', cerrar: 'Pedí que cada uno anote qué sabe hacer con un paréntesis y qué todavía le cuesta.' }[v.momento];
      const usa = { proyector: 'Proyector, con el problema de las entradas.', celulares: 'Un celular por mesa, para comprobar resultados con la calculadora.', fotocopias: 'Fotocopias de lo que está al final de este plan.', pizarron: 'Pizarrón y dos colores, uno por camino.' };
      return [
        bloque('Objetivo', p('Que puedan plantear y resolver una ecuación con paréntesis por dos caminos, y comprobar el resultado.'), 'm3'),
        bloque('Inicio', p(abre) + p('<strong>Decí:</strong> «Tres amigos compran una entrada y un combo cada uno. El combo cuesta $\u00a01.500 y en total pagan $\u00a013.500. ¿Cuánto cuesta cada entrada?»') + p('<strong>Preguntá:</strong> «¿Cuánto paga cada uno? ¿Cómo lo escribo si todavía no sé el precio?»'), 'm2', `${a} minutos`),
        bloque('Desarrollo', p('Escribí 3 (x + 1500) = 13500 y abrí dos columnas en el pizarrón.') + p(`${m[0]} ${m[1]}: distribuir primero o dividir por 3 primero.`) + (tiene('puesta') ? p('<strong>Para la puesta en común:</strong> «¿Por qué los dos caminos llegan a $\u00a03.000?». Esperá que digan que en cada paso hicieron lo mismo en los dos miembros.') : ''), 'm3', `${b} minutos`),
        bloque('El error más probable', p('Multiplicar sólo el primer término: 3x + 1500 = 13500, que da x = 4000.') + p('<strong>Para detectarlo:</strong> «Si la entrada cuesta $\u00a04.000, ¿cuánto pagan los tres?». Da $\u00a016.500, y el problema dice $\u00a013.500.'), 'm5'),
        ...(tiene('adaptacion') || v.grupo === 'cuesta' ? [bloque('Para quien se traba', p('Dibujá tres bolsas iguales. En cada una hay una entrada y un combo. Pedí que repartan los $\u00a013.500 entre las tres antes de escribir la ecuación.'), 'foxy')] : []),
        ...(v.grupo === 'adelante' ? [bloque('Para quien termina antes', p('Proponé 2 (x + 5) = 3 (x − 1). La solución es x = 13. Pedí que expliquen qué hicieron con cada paréntesis.'), 'foxy')] : []),
        bloque('Cierre', p(tiene('ticket') ? 'Repartí el ticket de salida. Se resuelve en forma individual y lo retirás en la puerta.' : 'Pedí que alguien cuente con sus palabras qué hace el número que está afuera del paréntesis.') + p('Si más de un tercio repite el error, empezá la próxima clase con las tres bolsas.'), 'foxy', `${c} minutos`),
        bloque('Qué necesitás', ul((v.recursos.length ? v.recursos : ['pizarron']).map((r) => usa[r])), 'foxy'),
        ...(tiene('ficha') ? [bloque('Ficha del alumno', consignas(ficha), 'm2', 'Lista para imprimir')] : []),
        ...(tiene('ticket') ? [bloque('Ticket de salida', consignas(ticket), 'foxy', 'Listo para imprimir')] : []),
        ...(tiene('ficha') || tiene('ticket') ? [bloque('Respuestas, sólo para vos', p([tiene('ficha') && 'Ficha: 1, cada entrada cuesta $\u00a03.000; 2, x = 7; 3, x = 4; 4, x = 350.', tiene('ticket') && 'Ticket: x = 4, porque 2 por 7 da 14.'].filter(Boolean).join(' ')), 'foxy')] : []),
      ];
    },
    materiales: (v) => [
      ...(v.piezas.includes('ficha') ? [bloque('Ficha del alumno', consignas(ficha), 'm2')] : []),
      ...(v.piezas.includes('tarjetas') ? [bloque('Tarjetas para recortar', p('Cada ecuación tiene su solución. Recortá y mezclá antes de repartir.') + htmlTarjetas(v.tarjetas), 'foxy')] : []),
      ...(v.piezas.includes('ticket') ? [bloque('Ticket de salida', consignas(ticket), 'foxy')] : []),
      bloque('Respuestas, sólo para vos', p([v.piezas.includes('ficha') && 'Ficha: 1, cada entrada cuesta $\u00a03.000; 2, x = 7; 3, x = 4; 4, x = 350.', v.piezas.includes('tarjetas') && 'Tarjetas: cada ecuación va con la solución que tiene al lado en esta hoja.', v.piezas.includes('ticket') && 'Ticket: x = 4.'].filter(Boolean).join(' ')), 'foxy'),
    ],
    apunte(v) {
      const t = (k) => v.trae.includes(k), largo = v.extension;
      const titulo = { apunte: 'La idea principal', teorica: 'Sección 1: qué dice el paréntesis', lectura: 'Antes de leer', ficha: 'En una línea' }[v.formato];
      return [
        bloque(titulo, (v.formato === 'lectura' ? p('Mirá 3 (x + 1500). ¿Qué cosas se repiten tres veces?') : '') + p('Un número delante de un paréntesis multiplica a todos los términos que están adentro.'), 'm3'),
        bloque(v.formato === 'lectura' ? 'Durante la lectura' : 'Dos formas de resolver', ol(['<strong>Distribuir:</strong> 3 (x + 1500) = 13500 pasa a ser 3x + 4500 = 13500.', '<strong>Dividir:</strong> los dos miembros por 3, y queda x + 1500 = 4500.']) + p('Por los dos caminos, x = 3000.'), 'm3'),
        ...(t('ejemplo') ? [bloque('Ejemplo resuelto', p('4 (x − 2) = 20. Dividimos por 4: x − 2 = 5. Sumamos 2: x = 7. Comprobamos: 4 por 5 es 20.'), 'm2')] : []),
        ...(t('errores') ? [bloque('Cuidado con esto', p('3 (x + 1500) no es 3x + 1500. El 3 también multiplica al 1500.'), 'm5')] : []),
        ...(largo !== '1' ? [bloque('Cómo elegir el camino', p('Si el número de afuera divide justo al otro miembro, dividir ahorra cuentas. Si no, conviene distribuir.'), 'foxy')] : []),
        ...(largo === '3' ? [bloque('Cuando hay dos paréntesis', p('En 2 (x + 5) = 3 (x − 1) se distribuye en los dos miembros: 2x + 10 = 3x − 3. Queda x = 13.'), 'foxy')] : []),
        ...(t('glosario') ? [bloque('Palabras para tener a mano', ul(['<strong>Distribuir:</strong> multiplicar cada término del paréntesis.', '<strong>Miembro:</strong> cada lado del signo igual.']), 'm1')] : []),
        ...(t('preguntas') ? [bloque('Comprobá si lo entendiste', ol(['¿Qué términos multiplica el 5 en 5 (x − 3)?', 'Resolvé 5 (x − 3) = 10.']), 'foxy')] : []),
      ];
    },
    adaptar: (v) => v.versiones.map((k) => bloque(FH.versiones[k][0], consignas(FH.versiones[k][1]), k === 'estandar' ? v.base : 'foxy', { guiada: 'Con pasos para completar', estandar: 'Como tu material', desafio: 'Con un salto más' }[k])),
    actividad: (v) => [bloque('Objetivo', p('Plantear y resolver ecuaciones con paréntesis, y comprobar cada resultado.'), 'm3'), bloque('Consignas', consignas(v.dificultad === 'facil' ? guiada : v.dificultad === 'alto' ? desafio : ficha), 'm2')],
    quiz: (v) => FH.preguntas(v).map((q, i) => bloque(`Pregunta ${i + 1}`, p(q.q) + (q.o.length ? `<ul class="opciones">${q.o.map(([t, ok, d]) => `<li class="${ok ? 'bien' : ''}"><strong>${t}</strong>${ok ? '<em>Correcta</em>' : ''}<span>${d}</span></li>`).join('')}</ul>` : p(`<strong>Qué esperar:</strong> ${q.criterio}`)), i % 3 === 2 ? 'foxy' : i % 2 ? 'm2' : 'm5', FH.tiposQuiz[q.k])),
    rubrica: (v) => { const cs = FH.criterios(v.criterios), ns = FH.niveles[v.niveles];
      return [bloque('Criterios y niveles', `<div class="tabla-rub" tabindex="0" role="region" aria-label="Rúbrica completa"><table><thead><tr><th scope="col">Criterio</th>${ns.map((n) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${cs.map((c) => `<tr><th scope="row">${c.nombre}<b>${c.peso} %</b></th>${(v.niveles === '4' ? ['Además de lograrlo, ayuda a otra persona o propone otro camino.'] : []).concat(c.logrado, c.proceso, c.inicial).map((d) => `<td>${d}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, 'm5')]; },
  };

  FH.crear = (id, v, a) => {
    const conFuentes = v.fuentes;
    const bloques = armar[id](v).map((b) => {
      let src = b.src;
      if (src !== 'foxy' && !conFuentes.includes(src)) src = conFuentes[0] || 'foxy';
      if (src === 'foxy' && v.criterio === 'solo') src = conFuentes[0] || 'foxy';
      return { ...b, src };
    });
    return { id, v: structuredClone(v), aula: a?.id || null, bloques };
  };

  /* ---------- Lo que ve el alumno ---------- */
  FH.paraAlumnos = (r, parte) => {
    const tema = r.titulo, base = { titulo: tema, objetivo: 'Resolver ecuaciones con paréntesis y comprobar los resultados.' };
    if (r.id === 'quiz') return { ...base, titulo: `Cuestionario: ${tema}`, intro: 'Leé cada pregunta con atención. Podés cambiar tus respuestas hasta que entregues.', xs: FH.preguntas(r.v).map((q) => ['', q.q]) };
    if (r.id === 'apunte' ) return { ...base, titulo: `Trabajamos con el apunte: ${tema}`, intro: 'Leé el apunte y resolvé en tu carpeta.', xs: ficha.slice(0, 3) };
    if (r.id === 'rubrica') return { ...base, titulo: `Trabajo práctico: ${tema}`, intro: 'Antes de empezar, leé los criterios: son los que se van a usar para corregirte.', xs: ficha };
    if (r.id === 'actividad') return { ...base, intro: 'Resolvé en tu carpeta y entregá una foto o un archivo.', xs: r.v.dificultad === 'facil' ? guiada : r.v.dificultad === 'alto' ? desafio : ficha };
    if (r.id === 'adaptar') return { ...base, intro: 'Resolvé en tu carpeta. Mostrá todos los pasos.', xs: FH.versiones[parte][1] };
    if (parte === 'ticket') return { ...base, titulo: `Ticket de salida: ${tema}`, intro: 'Dos preguntas para cerrar la clase. Respondé con lo que sabés hoy.', xs: ticket };
    if (parte === 'ficha') return { ...base, titulo: `Ficha: ${tema}`, intro: 'Resolvé en tu carpeta. Mostrá todos los pasos.', xs: ficha };
    return { ...base, intro: `Trabajo ${modo[r.v.modo]?.[2] || 'individual'}. Al final, comparen sus respuestas.`, xs: [ficha[0], ['Los dos caminos', 'Resuelvan la ecuación distribuyendo primero y después dividiendo primero. ¿Qué tienen en común los dos caminos?'], ['Comprueben', 'Reemplacen el precio que encontraron. ¿Los tres amigos pagan $\u00a013.500?']] };
  };
  FH.esc = esc;
})();
