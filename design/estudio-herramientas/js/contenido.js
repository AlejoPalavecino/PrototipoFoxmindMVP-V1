/* El contenido de ejemplo. La forma sale de lo que se eligió en la ventana; el texto es siempre sobre ecuaciones con paréntesis.
   Las preguntas cerradas salen del generador de la maqueta docente (FH.preguntas). */
(() => {
  const FH = window.FH, FM = window.FM;
  const p = (s) => `<p>${s}</p>`, ol = (xs) => `<ol>${xs.map((x) => `<li>${x}</li>`).join('')}</ol>`, ul = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  /* Una ecuación no se corta al final del renglón. */
  const junta = (FH.junta = (s) => s.replace(/ ([+−=]) /g, '\u00a0$1\u00a0').replace(/(\d) \(/g, '$1\u00a0('));
  const b = (t, html, src) => ({ t, html: junta(html), src });
  FH.TIPOS = { unica: 'Opción única', multiple: 'Selección múltiple', vf: 'Verdadero o falso', corto: 'Desarrollo corto', largo: 'Desarrollo extenso' };
  FH.DIF = { adaptativa: 'Según cómo te va', inicial: 'Inicial', intermedia: 'Intermedia', desafiante: 'Desafiante' };
  FH.ESQ = { auto: 'Que elija Foxy', mapa: 'Mapa conceptual', arbol: 'Árbol desplegable', proceso: 'Proceso o ciclo', tiempo: 'Línea de tiempo', cuadro: 'Cuadro comparativo', causa: 'Causa y consecuencia' };

  /* ---------- Explicación y apunte ---------- */
  const explicar = {
    ejemplo: () => [
      b('Tres amigos en el kiosco', p('Vas al kiosco con dos amigos. Cada uno compra un alfajor y una gaseosa de $\u00a01.500. Entre los tres pagan $\u00a013.500. ¿Cuánto cuesta el alfajor?') + `<figure class="fig">${FH.figura.ejemplo}</figure>`, 'm2'),
      b('Por qué el 3 va para los dos', p('Cada uno gastó x + 1500. Los tres juntos gastaron tres veces eso: <strong>3 (x + 1500) = 13500</strong>.') + p('El 3 multiplica toda la compra: tres alfajores <em>y</em> tres gaseosas. Por eso queda 3x + 4500 = 13500.'), 'm3'),
      b('Cómo sigue', ol(['Restás 4500 en los dos lados: 3x = 9000.', 'Dividís los dos lados por 3: x = 3000.']) + p('El alfajor cuesta $\u00a03.000. Para comprobarlo: 3 por 4500 da 13500.'), 'p1'),
    ],
    pasos: () => [
      b('Qué dice el paréntesis', p('Un número pegado a un paréntesis multiplica a <strong>todo</strong> lo que está adentro. En 3 (x + 1500) = 13500, el 3 multiplica a la x y también al 1500.'), 'm3'),
      b('Paso a paso', ol(['<strong>Distribuí.</strong> 3 por x y 3 por 1500: queda 3x + 4500 = 13500.', '<strong>Restá 4500</strong> en los dos lados: 3x = 9000.', '<strong>Dividí por 3</strong> los dos lados: x = 3000.', '<strong>Comprobá.</strong> Poné 3000 en lugar de x: 3 por 4500 da 13500. Los dos lados son iguales.']), 'm3'),
      b('Hay un camino más corto', p('También podés dividir por 3 al principio: x + 1500 = 4500. Restás 1500 y llegás al mismo resultado con una cuenta menos.'), 'p1'),
    ],
    analogia: () => [
      b('Pensá en una balanza', p('De un lado hay tres bolsas iguales. En cada una hay una caja, que es la x, y dos pesas. Del otro lado hay 21 pesas. La balanza está en equilibrio.') + `<figure class="fig">${FH.balanza()}</figure>`, 'foxy'),
      b('Abrí las bolsas', p('Si vaciás las tres, quedan tres cajas y <strong>seis</strong> pesas, no dos. Eso es distribuir: 3 (x + 2) pasa a ser 3x + 6.'), 'm3'),
      b('Sacá lo mismo de cada lado', p('Quitás seis pesas de cada plato: tres cajas pesan 15. Entonces cada caja pesa 5, y x = 5.') + p('Lo que le hacés a un lado se lo hacés al otro. Por eso la balanza no se mueve.'), 'p1'),
    ],
  };
  const comun = b('El error más común', p('Multiplicar sólo el primero: escribir 3x + 1500 en lugar de 3x + 4500. En el kiosco sería pagar tres alfajores y una sola gaseosa.'), 'm3');
  const armar = {
    entender: (v) => [
      ...(v.venis === 'nuevo' ? [b('Antes de empezar', p('Una ecuación es una igualdad con un número que falta. Resolverla es encontrar ese número. Con eso te alcanza para seguir.'), 'm1')] : []),
      ...explicar[v.como](),
      comun,
      ...(v.venis === 'hondo' ? [b('Un caso más difícil', p('Con paréntesis de los dos lados se distribuye en los dos: 2 (x + 5) = 3 (x − 1) pasa a ser 2x + 10 = 3x − 3. Juntás las x de un lado y queda x = 13.'), 'foxy')] : []),
    ],
    apunte: (v) => { const t = (k) => v.trae.includes(k), dos = v.extension === '2';
      return [
        b('La idea', p('Un número delante de un paréntesis multiplica a todos los términos que están adentro.'), 'm3'),
        b('Dos formas de resolver', ol(['<strong>Distribuir:</strong> 3 (x + 1500) = 13500 pasa a ser 3x + 4500 = 13500.', '<strong>Dividir primero:</strong> los dos lados por 3, y queda x + 1500 = 4500.']) + p('Por los dos caminos, x = 3000.'), 'm3'),
        ...(dos ? [b('Cuál conviene', p('Si el número de afuera divide justo al otro lado, dividir ahorra cuentas. Si no, conviene distribuir.'), 'foxy')] : []),
        ...(t('ejemplo') ? [b('Un ejemplo resuelto', p('4 (x − 2) = 20. Dividís por 4: x − 2 = 5. Sumás 2: x = 7. Comprobás: 4 por 5 es 20.'), 'm2')] : []),
        ...(t('errores') ? [b('Cuidado con esto', p('3 (x + 1500) no es 3x + 1500. El 3 también multiplica al 1500.'), 'm3')] : []),
        ...(dos ? [b('Cuando hay dos paréntesis', p('En 2 (x + 5) = 3 (x − 1) distribuís en los dos lados: 2x + 10 = 3x − 3. Queda x = 13.'), 'foxy')] : []),
        ...(t('glosario') ? [b('Palabras para tener a mano', ul(['<strong>Distribuir:</strong> multiplicar cada término del paréntesis.', '<strong>Miembro:</strong> cada lado del signo igual.', '<strong>Incógnita:</strong> el número que falta, casi siempre x.']), 'm1')] : []),
        ...(t('preguntas') ? [b('Comprobá si lo sabés', ol(['¿A qué números multiplica el 5 en 5 (x − 3)?', 'Resolvé 5 (x − 3) = 10.']), 'foxy')] : []),
      ]; },
  };
  FH.bloques = (id, v) => { const usadas = v.fuentes; return armar[id](v).map((x) => ({ ...x, src: x.src === 'foxy' || usadas.includes(x.src) ? x.src : usadas[0] || 'foxy' })); };
  /* La pregunta que cierra una explicación. */
  FH.prueba = { q: 'Ahora vos: en 5 (x + 2) = 40, ¿qué queda si distribuís?', o: [['5x + 2 = 40', 0, 'Ese es el error de recién: el 5 también multiplica al 2.'], ['5x + 10 = 40', 1, 'Bien: el 5 llegó a los dos. Y de ahí, x = 6.'], ['x + 10 = 40', 0, 'Falta el 5 que multiplica a la x.']] };

  /* ---------- Preguntas de práctica ---------- */
  const largos = [
    ['Cuatro amigas compran una remera y una gorra de $\u00a02.000 cada una. Entre todas gastan $\u00a028.000. Planteá la ecuación, resolvela y contá qué significa cada parte.', 'Plantea 4 (x + 2000) = 28000, llega a x = 5000 y dice que x es el precio de una remera.'],
    ['Alguien resolvió así: 5 (x + 2) = 30, entonces 5x + 2 = 30. Explicá qué error hay y resolvela bien.', 'Dice que el 5 también multiplica al 2, corrige a 5x + 10 = 30 y llega a x = 4.'],
    ['Inventá una situación que se resuelva con 2 (x + 100) = 900 y resolvela.', 'La situación repite dos veces lo mismo y la respuesta es x = 350.'],
    ['Resolvé 4 (x − 2) = 20 por dos caminos distintos y decí cuál te resultó más corto.', 'Distribuye en uno, divide primero en el otro, y en los dos llega a x = 7.'],
  ];
  const cerrado = { unica: 'unica', multiple: 'multiple', vf: 'vf', corto: 'desarrollo', largo: 'desarrollo' };
  const niveles = { adaptativa: ['facil', 'medio'], inicial: ['facil', 'medio'], intermedia: ['medio', 'alto'], desafiante: ['alto', 'medio'] };
  FH.armarPreguntas = (v) => {
    const [d1, d2] = niveles[v.dif], n = v.cantidad, temas = FH.nombresTemas(v), tanda = (dif, k) => FH.preguntas({ cantidad: k, tipos: v.tipos.map((t) => cerrado[t]), dificultad: dif });
    return [...tanda(d1, Math.min(10, n)), ...(n > 10 ? tanda(d2, n - 10) : [])].map((q, i) => {
      const tipo = v.tipos[(i % 10) % v.tipos.length], x = { ...q, tipo, tema: temas[i % temas.length] };
      if (tipo === 'largo') { const [t, c] = largos[Math.floor(i / v.tipos.length) % largos.length]; Object.assign(x, { q: t, criterio: c }); }
      x.q = junta(x.q); x.criterio = x.criterio && junta(x.criterio); x.o = x.o.map(([t, ok, d]) => [junta(t), ok, junta(d)]);
      return x;
    });
  };
  /* Cómo salió una respuesta. En la maqueta, un desarrollo se valora por lo que se escribió: en la aplicación lo hace Foxy. */
  FH.corregir = (q, r) => {
    if (q.o.length) { const si = q.o.map((o, i) => [o[1], r.includes(i)]), mal = si.some(([ok, e]) => e && !ok), falta = si.some(([ok, e]) => ok && !e); return mal ? 'mal' : falta ? (q.tipo === 'multiple' ? 'parcial' : 'mal') : 'bien'; }
    const n = String(r || '').trim().length; return n > 60 ? 'bien' : n > 20 ? 'parcial' : 'mal';
  };
  /* El tipo de error sólo lo dice Foxy, al leer un desarrollo (developmentErrorLabels de la aplicación). */
  FH.error = (q, r) => q.o.length ? '' : FH.corregir(q, r) === 'mal' ? 'Quedó incompleta' : 'Faltó explicar el procedimiento';
  /* Los umbrales son los del Mapa de temas: 80 % con tres preguntas para «Lo tenés», menos de 50 % para «Te está costando». */
  FH.estadoNuevo = (antes, promedio, n) => promedio >= .8 && n >= 3 ? (antes === 'cuesta' ? 'camino' : 'firme') : promedio < .5 && antes === 'cuesta' ? 'cuesta' : 'camino';

  /* ---------- Plan de repaso ---------- */
  const HORA = { manana: ['A la mañana', '9:00'], tarde: ['A la tarde', '17:00'], noche: ['A la noche', '20:00'] };
  FH.HORA = HORA;
  FH.sesiones = (v) => {
    const dias = Math.max(1, Math.round((FH.dia(v.hasta) - FH.dia(v.desde)) / 864e5) - 1), n = Math.min(v.ses, dias + 1), temas = FH.nombresTemas(v);
    return Array.from({ length: n }, (_, i) => { const ult = i === n - 1, t = temas[i % temas.length] || 'Tus temas';
      return { dia: FH.en(n > 1 ? Math.round(i * dias / (n - 1)) : 0, v.desde), hora: HORA[v.hora][1], min: v.min, tema: ult ? 'Todo junto' : t, que: ult ? 'Un simulacro corto, para llegar con confianza.' : i % 2 ? 'Practicar y ver la devolución de cada una.' : 'Repasar la idea y hacer un esquema.' }; });
  };

  /* ---------- Esquemas ---------- */
  Object.keys(FM.ESQUEMAS).forEach((t) => FM.esqDatos(t).partes.forEach((x) => { if (x.f) x.f = 'Ecuaciones con paréntesis, paso a paso, diapositiva 5'; if (x.ej) x.ej = x.ej.replace(/ → /g, ', después ').replace(/ · /g, ' por '); }));

  /* ---------- Chat ---------- */
  FH.preguntas3 = ['¿Me explicás el tema con un ejemplo?', '¿Qué me conviene repasar primero?', '¿Por qué el 3 multiplica a los dos?'];
  FH.respuestas = {
    [FH.preguntas3[0]]: { fuentes: ['m2', 'm3'], xs: ['Imaginate tres amigos en el kiosco. Cada uno compra un alfajor y una gaseosa de $\u00a01.500, y entre los tres pagan $\u00a013.500.', 'Si el alfajor cuesta x, cada uno gastó x + 1500. Los tres juntos: 3 (x + 1500) = 13500.', 'El 3 multiplica toda la compra, no sólo el alfajor. Queda 3x + 4500 = 13500, y de ahí sale que cada alfajor cuesta $\u00a03.000.'] },
    [FH.preguntas3[1]]: { fuentes: ['p1'], herr: 'practicar', xs: ['Por lo que practicaste hasta ahora, te conviene este orden:', ['Ecuaciones con paréntesis. Es el que más te está costando y lo necesitás para lo que sigue.', 'Solución y verificación. Lo tenías, pero hace casi un mes que no lo repasás.', 'Procedimiento de resolución. Vas en camino: con una práctica más queda firme.'], 'Con dos sesiones de 25 minutos por semana llegás bien.'] },
    [FH.preguntas3[2]]: { fuentes: ['m3'], xs: ['Porque el paréntesis junta a los dos en un solo paquete, y el 3 dice cuántos paquetes hay.', 'Tres paquetes de «x más 2» son tres x y tres veces 2: 3x + 6.', 'Si el 3 multiplicara sólo a la x, estarías contando tres paquetes con el 2 en uno solo.'] },
  };
  FH.respuesta0 = { fuentes: [], xs: ['Esto es una maqueta y no usa IA, así que no puedo contestar justo eso.', 'En la aplicación, la respuesta aparece acá de esta misma manera, a medida que llega.', 'Para ver un ejemplo, probá con una de las preguntas de la bienvenida.'] };
})();
