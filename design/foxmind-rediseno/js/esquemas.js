/* Esquemas que dibuja FoxMind a partir de una estructura (partes, relaciones, criterios), como en el
   producto: la IA no escribe HTML. Cada tipo tiene su dibujo y su manera de recorrerse.
   El dibujo es una función pura de (tipo, tema, estado): por eso una copia («Ver en grande», «Presentar»,
   la hoja PDF) vuelve a funcionar sola. */
(() => {
  const { icon, esc, $ } = FM;
  FM.ESQUEMAS = { mapa: 'Mapa conceptual', arbol: 'Árbol desplegable', proceso: 'Proceso o ciclo', tiempo: 'Línea de tiempo', cuadro: 'Cuadro comparativo', causa: 'Causa y consecuencia' };
  const F = '«03 - Ecuaciones de primer grado», sección 2';
  const P = (l, exp, ej, f = F, extra = {}) => ({ l, exp, ej, f, ...extra });

  const E = {
    mapa: { ayuda: 'Tocá una idea para ver con qué se relaciona, o una relación para leerla completa.',
      partes: [P('', 'Una igualdad con una incógnita donde un número multiplica a todo un paréntesis.', '3 (x + 2) = 21'),
        P('Incógnita', 'El valor que todavía no conocemos. Se escribe con una letra.', 'En 3 (x + 2) = 21 es la x.'),
        P('Propiedad distributiva', 'El número de afuera multiplica a cada término del paréntesis, no sólo al primero.', '3 (x + 2) = 3x + 6'),
        P('Miembros', 'Lo que queda a cada lado del signo igual. Los dos valen lo mismo.', 'Primer miembro: 3 (x + 2). Segundo miembro: 21.'),
        P('Propiedad uniforme', 'Si hacés la misma operación en los dos miembros, la igualdad se mantiene.', 'Restar 6 a los dos: 3x + 6 − 6 = 21 − 6.'),
        P('Verificación', 'Reemplazar el valor encontrado y comparar los dos miembros.', '3 (5 + 2) = 3 · 7 = 21.')],
      pos: [[50, 46], [17, 19], [83, 19], [83, 80], [17, 80], [50, 88]],
      rel: [[0, 1, 'tiene una', 'Toda ecuación busca un valor desconocido: resolverla es encontrarlo.'], [0, 2, 'se abre con la', 'Para sacar el paréntesis sin cambiar el valor de la expresión.'], [0, 3, 'tiene dos', 'El signo igual separa la ecuación en dos miembros que valen lo mismo.'],
        [0, 4, 'se resuelve con la', 'Cada paso de la resolución es una operación hecha en los dos miembros.'], [0, 5, 'se comprueba con la', 'El resultado no se da por bueno hasta reemplazarlo en la ecuación original.'],
        [4, 1, 'permite despejar la', 'Operando igual de los dos lados, la incógnita termina sola en un miembro.'], [2, 3, 'actúa sobre un', 'Se distribuye dentro del miembro que tiene el paréntesis; el otro no cambia.']],
      huecos: [1, 2, 3, 4, 5] },
    arbol: { ayuda: 'Tocá una rama para abrirla o cerrarla. Cada parte tiene su explicación.',
      partes: [P('', 'Tres momentos que se repiten en cualquier ecuación con paréntesis.', null),
        P('Quitar el paréntesis', 'Hay dos caminos. Los dos llegan al mismo resultado.', null),
        P('Despejar la incógnita', 'Dejar la x sola en un miembro, operando igual de los dos lados.', null),
        P('Comprobar', 'Asegurarse de que el valor encontrado cumple la igualdad.', null),
        P('Distribuir', 'Multiplicar el número de afuera por cada término de adentro.', '3 (x + 2) = 21 pasa a 3x + 6 = 21.'),
        P('Dividir primero', 'Dividir los dos miembros por el número de afuera. Conviene si la división es exacta.', '3 (x + 2) = 21 pasa a x + 2 = 7.'),
        P('Agrupar', 'Llevar los números a un miembro y dejar las x en el otro.', '3x + 6 = 21 pasa a 3x = 15.'),
        P('Dividir por el coeficiente', 'El número que multiplica a la x divide a los dos miembros.', '3x = 15 pasa a x = 5.'),
        P('Reemplazar', 'Poner el valor encontrado en la ecuación original.', '3 (5 + 2)'),
        P('Comparar', 'Si los dos miembros dan lo mismo, el resultado es correcto.', '21 = 21')],
      ramas: [[1, [4, 5]], [2, [6, 7]], [3, [8, 9]]], huecos: [4, 5, 6, 7] },
    proceso: { ayuda: 'Avanzá paso por paso. Cada uno muestra qué se hace y cómo queda la ecuación.',
      partes: [P('Distribuir', 'El número de afuera multiplica a cada término del paréntesis.', '3 (x + 2) = 21 pasa a ser 3x + 6 = 21.'),
        P('Agrupar', 'Incógnitas de un lado, números del otro.', 'Restás 6 a los dos miembros: 3x = 15.'),
        P('Despejar', 'Se dividen los dos miembros por el coeficiente.', 'Dividís por 3: x = 5.'),
        P('Verificar', 'Se reemplaza el valor y se comparan los miembros.', '3 (5 + 2) = 21. Da lo mismo de los dos lados.')],
      vuelta: 'Si al verificar no coincide, se vuelve al paso 1', huecos: [0, 1, 2, 3] },
    tiempo: { ayuda: 'Recorré los hitos de izquierda a derecha. Tocá uno para ver qué cambió.',
      partes: [P('Problemas en tablillas', 'En Babilonia se resolvían problemas con una cantidad desconocida, escritos en palabras y sin símbolos.', 'Repartos de tierras y de cosechas.', null, { cuando: 'c. 1800 a. C.' }),
        P('La Aritmética de Diofanto', 'Aparecen las primeras abreviaturas para la incógnita y sus potencias.', null, null, { cuando: 'siglo III' }),
        P('El «al-jabr» de Al-Juarismi', 'Un método ordenado para resolver ecuaciones pasando términos de un miembro al otro. De ahí viene la palabra álgebra.', null, null, { cuando: 'c. 820' }),
        P('Letras para todo', 'Viète usa letras para las incógnitas y también para los datos: una ecuación ya sirve para muchos problemas.', null, null, { cuando: '1591' }),
        P('La x de hoy', 'Descartes escribe las incógnitas con las últimas letras del abecedario: x, y, z.', 'Es la notación que usamos en 3 (x + 2) = 21.', null, { cuando: '1637' })],
      huecos: [0, 1, 2, 3, 4] },
    cuadro: { ayuda: 'Tocá un camino o un criterio para resaltarlo. «Resaltar diferencias» marca en qué se distinguen.',
      partes: [P('Distribuir primero', 'Sirve siempre, con cualquier número.', '3 (x + 2) = 21 → 3x + 6 = 21 → 3x = 15 → x = 5'),
        P('Dividir primero', 'Es más corto, pero sólo conviene si la división es exacta.', '3 (x + 2) = 21 → x + 2 = 7 → x = 5'),
        P('Primer paso', 'Lo primero que se hace con el paréntesis.', null), P('Cuándo conviene', 'Depende de los números de la ecuación.', null),
        P('Error típico', 'El descuido más frecuente en cada camino.', null), P('Resultado', 'Los dos caminos son equivalentes: llegan al mismo valor.', null)],
      cols: [0, 1], filas: [[2, ['Multiplicar el 3 por cada término', 'Dividir los dos miembros por 3']], [3, ['Siempre', 'Si el otro miembro es múltiplo del número']], [4, ['Olvidar el segundo término: 3x + 2', 'Dividir un solo miembro']], [5, ['x = 5', 'x = 5']]],
      huecos: [2, 3, 4, 5] },
    causa: { ayuda: 'Tocá cualquier parte para seguir su cadena de punta a punta.', cab: ['Lo que hacés', 'Qué provoca', 'Cómo termina'],
      partes: [P('Multiplico sólo el primer término', 'Es el descuido más común al distribuir.', '3 (x + 2) escrito como 3x + 2.'), P('La ecuación ya es otra', 'Dejó de ser equivalente a la original: cambió el valor de un miembro.', '3x + 2 = 21 no dice lo mismo que 3x + 6 = 21.'), P('El resultado no verifica', 'Al reemplazar, los dos miembros dan distinto.', 'Con x = 19/3, 3 (x + 2) da 25 y no 21.'),
        P('Hago lo mismo en los dos miembros', 'Sumar, restar, multiplicar o dividir de los dos lados.', 'Restar 6 en 3x + 6 = 21.'), P('La igualdad se mantiene', 'La ecuación nueva es equivalente a la anterior.', '3x = 15 tiene la misma solución.'), P('Llego a la solución', 'La incógnita queda sola y el valor verifica.', 'x = 5 y 3 (5 + 2) = 21.'),
        P('Opero en un solo miembro', 'Pasa cuando se «pasa» un término sin pensar qué operación se hace.', 'Dividir por 3 sólo el primer miembro.'), P('La balanza se desequilibra', 'Un miembro cambia de valor y el otro no.', 'x + 2 = 21 en lugar de x + 2 = 7.'), P('El valor encontrado es falso', 'Se llega a un número, pero no es solución.', 'x = 19 no verifica.')],
      huecos: [1, 4, 7] },
  };
  FM.esqDatos = (tipo) => E[tipo];
  const rot0 = (tipo, tema, i) => ((tipo === 'mapa' || tipo === 'arbol') && i === 0 ? tema : E[tipo].partes[i].l);
  const mezcla = (n, s) => { const a = Array.from({ length: n }, (_, i) => (i + s) % n); return s % 2 ? a.reverse() : a; };

  /* ---------- Dibujo ---------- */
  const dibujar = (tipo, tema, s, est) => { const d = E[tipo], pr = s.modo === 'prueba', L = (i) => esc(rot0(tipo, tema, i));
    const hueco = (i) => { const h = d.huecos.indexOf(i), v = s.puesto[h];
      return `<button class="esq-hueco ${s.hecho ? (v === h ? 'bien' : 'mal') : ''}" data-h="${h}" aria-pressed="${s.hsel === h}" aria-label="Casillero ${h + 1}${v != null ? `: ${L(d.huecos[v])}` : ', vacío'}" ${s.hecho ? 'disabled' : ''}>${v != null ? L(d.huecos[v]) : '¿?'}</button>`; };
    /* Un nodo: botón al explorar, casillero al ponerse a prueba, caja numerada en la hoja. */
    const nd = (i, { cls = '', vivo = true, on = false, sub = '', pre = '', attr = '' } = {}) => {
      const dentro = `${pre}${est ? `<b class="en-n">${i + 1}</b>` : ''}<span class="en-t"><strong>${L(i)}</strong>${sub ? `<small>${sub}</small>` : ''}</span>`;
      if (est) return `<div class="en ${cls}">${dentro}</div>`;
      if (pr) return d.huecos.includes(i) ? `<div class="en ${cls} con-hueco">${pre}<span class="en-t">${hueco(i)}${sub ? `<small>${sub}</small>` : ''}</span></div>` : `<div class="en ${cls}">${dentro}</div>`;
      return `<button class="en ${cls}${on ? ' on' : ''}${vivo ? '' : ' lejos'}" data-i="${i}" aria-pressed="${on}" ${attr}>${dentro}</button>`; };
    const libre = est || pr;

    if (tipo === 'mapa') { const rs = d.rel, sel = libre ? -1 : s.sel, rel = libre ? -1 : s.rel;
      const vec = new Set(sel >= 0 ? [sel, ...rs.filter((r) => r[0] === sel || r[1] === sel).map((r) => (r[0] === sel ? r[1] : r[0]))] : rel >= 0 ? [rs[rel][0], rs[rel][1]] : []);
      const nada = sel < 0 && rel < 0, rv = (r, j) => nada || j === rel || (sel >= 0 && (r[0] === sel || r[1] === sel));
      return `<div class="em"><svg class="em-l" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${rs.map((r, j) => `<line class="${rv(r, j) ? (nada ? '' : 'on') : 'lejos'}" x1="${d.pos[r[0]][0]}" y1="${d.pos[r[0]][1]}" x2="${d.pos[r[1]][0]}" y2="${d.pos[r[1]][1]}"/>`).join('')}</svg>
        ${rs.map((r, j) => { const k = r[0] === 0 ? .62 : r[1] === 0 ? .38 : .5, x = d.pos[r[0]][0] + (d.pos[r[1]][0] - d.pos[r[0]][0]) * k, y = d.pos[r[0]][1] + (d.pos[r[1]][1] - d.pos[r[0]][1]) * k, st = `style="left:${x}%;top:${y}%"`;
          return libre ? `<span class="em-r" ${st}>${est ? `<b>${String.fromCharCode(97 + j)}</b>` : ''}${esc(r[2])}</span>` : `<button class="em-r${j === rel ? ' on' : ''}${rv(r, j) ? '' : ' lejos'}" ${st} data-r="${j}" aria-pressed="${j === rel}" aria-label="Relación: ${L(r[0])} ${esc(r[2])} ${L(r[1])}">${esc(r[2])}</button>`; }).join('')}
        ${d.partes.map((_, i) => `<div class="em-n${i ? '' : ' centro'}" style="left:${d.pos[i][0]}%;top:${d.pos[i][1]}%">${nd(i, { cls: i ? '' : 'centro', on: sel === i, vivo: nada || vec.has(i) })}</div>`).join('')}</div>`; }

    if (tipo === 'arbol') { const ab = (r) => libre || s.abiertas.includes(r);
      return `<div class="ea"><div class="ea-raiz">${nd(0, { cls: 'centro', on: !libre && s.sel === 0 })}</div><ul class="ea-ramas">${d.ramas.map(([r, hs]) => `<li class="${ab(r) ? 'abierta' : ''}"><div class="ea-r">${nd(r, { cls: 'rama', on: !libre && s.sel === r, pre: libre ? '' : `<i class="ea-fl">${icon(ab(r) ? 'chevD' : 'chevR', 's')}</i>`, sub: ab(r) || libre ? '' : `${hs.length} partes adentro`, attr: `data-rama="${r}" aria-expanded="${ab(r)}"` })}</div>${ab(r) ? `<ul class="ea-hojas">${hs.map((h) => `<li>${nd(h, { cls: 'hj', on: !libre && s.sel === h })}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></div>`; }

    if (tipo === 'proceso') { const n = d.partes.length;
      return `<div class="ep"><ol class="ep-l">${d.partes.map((p, i) => { const visto = libre || i <= s.paso;
        return `<li class="${visto ? '' : 'luego'}${!libre && i === s.paso ? ' ahora' : ''}">${nd(i, { on: !libre && i === s.paso, vivo: visto, pre: `<b class="ep-n">${i + 1}</b>`, sub: visto ? esc(p.exp) : 'Todavía no llegaste' })}</li>`; }).join('')}</ol>
        <p class="ep-vuelta"><i>${icon('refresh', 's')}</i>${esc(d.vuelta)}</p></div>`; }

    if (tipo === 'tiempo') return `<div class="et"><ol class="et-l" style="--n:${d.partes.length}">${d.partes.map((p, i) => `<li class="${i % 2 ? 'aba' : 'arr'}"><span class="et-c">${esc(p.cuando)}</span>${nd(i, { on: !libre && s.sel === i, vivo: libre || s.sel < 0 || s.sel === i })}</li>`).join('')}</ol></div>`;

    if (tipo === 'cuadro') { const sel = libre ? -1 : s.sel, col = d.cols.indexOf(sel), fil = d.filas.findIndex((f) => f[0] === sel), nada = sel < 0;
      return `<div class="eq" style="--n:${d.cols.length}"><div class="eq-f cab"><span class="eq-esq">Criterio</span>${d.cols.map((c, j) => nd(c, { cls: 'col', on: col === j, vivo: nada || col === j || fil >= 0 })).join('')}</div>
        ${d.filas.map(([fi, vs], r) => { const igual = vs.every((v) => v === vs[0]), dif = !libre && s.dif;
          return `<div class="eq-f${fil === r ? ' on' : ''}${dif ? (igual ? ' igual' : ' distinta') : ''}">${nd(fi, { cls: 'fil', on: fil === r, vivo: nada || fil === r || col >= 0 })}${vs.map((v, j) => `<span class="eq-c${col === j || fil === r ? ' on' : ''}${nada || col === j || fil === r ? '' : ' lejos'}">${esc(v)}</span>`).join('')}${dif ? `<em class="eq-m">${igual ? 'Igual en los dos' : 'Acá se distinguen'}</em>` : ''}</div>`; }).join('')}</div>`; }

    /* causa */ const cad = libre || s.sel < 0 ? -1 : Math.floor(s.sel / 3);
    return `<div class="ec"><div class="ec-f cab">${d.cab.map((c) => `<span>${c}</span>`).join('<i></i>')}</div>${[0, 1, 2].map((c) => `<div class="ec-f${cad === c ? ' on' : ''}">${[0, 1, 2].map((k) => { const i = c * 3 + k;
      return nd(i, { cls: ['causa', 'efecto', 'final'][k], on: s.sel === i && !libre, vivo: cad < 0 || cad === c }); }).join(`<i class="ec-fl${cad >= 0 && cad !== c ? ' lejos' : ''}">${icon('arrowR')}</i>`)}</div>`).join('')}</div>`;
  };

  /* ---------- Detalle de lo elegido ---------- */
  const ficha = (n, t, p, extra = '') => `<div class="esq-det" role="status"><b class="esq-det-n">${n}</b><div><strong>${t}</strong><p>${esc(p.exp)}</p>${p.ej ? `<p class="esq-ej"><b>Ejemplo</b>${esc(p.ej)}</p>` : ''}${extra}${p.f ? `<p class="esq-f">${icon('file', 's')}<span>${esc(p.f)}</span></p>` : ''}</div></div>`;
  const detalle = (tipo, tema, s) => { const d = E[tipo], L = (i) => esc(rot0(tipo, tema, i));
    if (tipo === 'mapa' && s.rel >= 0) { const r = d.rel[s.rel]; return `<div class="esq-det" role="status"><b class="esq-det-n">${icon('link', 's')}</b><div><strong>${L(r[0])} <em>${esc(r[2])}</em> ${L(r[1])}</strong><p>${esc(r[3])}</p></div></div>`; }
    const i = tipo === 'proceso' ? s.paso : s.sel; if (i < 0) return `<p class="tenue esq-ayuda">${icon('hand', 's')}${d.ayuda}</p>`;
    let extra = '';
    if (tipo === 'mapa') { const rs = d.rel.filter((r) => r[0] === i || r[1] === i); extra = `<p class="esq-rel"><b>Se relaciona con</b>${rs.map((r) => `<span>${L(r[0] === i ? r[1] : r[0])}</span>`).join('')}</p>`; }
    if (tipo === 'causa') { const c = Math.floor(i / 3) * 3; extra = `<p class="esq-rel"><b>La cadena completa</b>${[0, 1, 2].map((k) => `<span>${L(c + k)}</span>`).join(icon('arrowR', 's'))}</p>`; }
    if (tipo === 'cuadro') { const f = d.filas.find((x) => x[0] === i); if (f) extra = `<p class="esq-rel"><b>En cada camino</b>${f[1].map((v, j) => `<span>${L(d.cols[j])}: ${esc(v)}</span>`).join('')}</p>`; }
    if (tipo === 'arbol') { const r = d.ramas.find((x) => x[0] === i); if (r) extra = `<p class="esq-rel"><b>Adentro</b>${r[1].map((h) => `<span>${L(h)}</span>`).join('')}</p>`; }
    return ficha(tipo === 'tiempo' ? esc(d.partes[i].cuando) : tipo === 'proceso' ? i + 1 : icon('bulb', 's'), L(i), d.partes[i], extra); };

  const estado = (tipo) => ({ modo: 'ver', sel: -1, rel: -1, paso: 0, dif: false, abiertas: tipo === 'arbol' ? [E.arbol.ramas[0][0]] : [], puesto: [], hsel: -1, banco: [], hecho: false, ronda: 0 });
  const html = (tipo, tema, s) => { const d = E[tipo], pr = s.modo === 'prueba', n = d.huecos.length, L = (i) => esc(rot0(tipo, tema, i));
    const llenos = s.puesto.filter((v) => v != null).length, bien = s.puesto.filter((v, i) => v === i).length;
    const barra = pr ? '' : tipo === 'proceso' ? `<div class="esq-nav"><button class="btn ch igual" data-paso="-1" ${s.paso ? '' : 'disabled'}>${icon('arrowL', 's')}Anterior</button><span class="num" aria-live="polite">Paso ${s.paso + 1} de ${d.partes.length}</span><button class="btn ch primario igual" data-paso="1" ${s.paso < d.partes.length - 1 ? '' : 'disabled'}>Siguiente${icon('arrowR', 's')}</button></div>`
      : tipo === 'tiempo' ? `<div class="esq-nav"><button class="btn ch igual" data-hito="-1" ${s.sel > 0 ? '' : 'disabled'}>${icon('arrowL', 's')}Anterior</button><span class="num" aria-live="polite">${s.sel < 0 ? `${d.partes.length} hitos` : `Hito ${s.sel + 1} de ${d.partes.length}`}</span><button class="btn ch primario igual" data-hito="1" ${s.sel < d.partes.length - 1 ? '' : 'disabled'}>${s.sel < 0 ? 'Empezar' : 'Siguiente'}${icon('arrowR', 's')}</button></div>`
      : tipo === 'arbol' ? `<div class="esq-nav"><button class="btn ch igual" data-todo="1" ${s.abiertas.length === d.ramas.length ? 'disabled' : ''}>${icon('chevD', 's')}Abrir todo</button><button class="btn ch igual" data-todo="0" ${s.abiertas.length ? '' : 'disabled'}>${icon('chevU', 's')}Cerrar todo</button></div>`
      : tipo === 'cuadro' ? `<div class="esq-nav"><button class="btn ch" data-dif aria-pressed="${s.dif}">${icon(s.dif ? 'check' : 'filter', 's')}Resaltar diferencias</button></div>` : '';
    const abajo = pr ? `<div class="esq-banco" role="group" aria-label="Opciones para ubicar">${s.banco.map((j) => `<button data-b="${j}" ${s.puesto.includes(j) || s.hecho ? 'disabled' : ''}>${L(d.huecos[j])}</button>`).join('')}</div>
        <div class="esq-pie">${s.hecho ? `<strong class="esq-res" role="status">Acertaste ${bien} de ${n}</strong><span class="crece"></span><button class="btn ch igual" data-ronda>${icon('refresh', 's')}Otra ronda</button>` : `<span class="tenue">Tocá un casillero y después la opción que va ahí.</span><span class="crece"></span><button class="btn ch primario igual" data-comprobar ${llenos === n ? '' : 'disabled'}>Comprobar</button>`}</div>`
      : detalle(tipo, tema, s);
    return `<div class="esq-arriba"><div class="seg esq-modo" role="tablist" aria-label="Modo del esquema"><button role="tab" aria-selected="${!pr}" data-modo="ver">${icon('eye', 's')}Explorar</button><button role="tab" aria-selected="${pr}" data-modo="prueba">${icon('target', 's')}Ponete a prueba</button></div>${barra}</div>
      <div class="esq-lienzo" tabindex="-1"><div class="esq-dib">${dibujar(tipo, tema, s, false)}</div></div>${abajo}`; };

  FM.esquemaHtml = (tipo, tema) => `<div class="esq" data-tipo="${tipo}" data-tema="${esc(tema)}">${html(tipo, tema, estado(tipo))}</div>`;
  /* Para la hoja: todo abierto, numerado y sin nada que tocar; la leyenda dice lo que en pantalla se ve al tocar. */
  FM.esquemaEstatico = (tipo, tema) => `<div class="esq est" data-tipo="${tipo}"><div class="esq-lienzo"><div class="esq-dib">${dibujar(tipo, tema, estado(tipo), true)}</div></div></div>`;
  FM.esquemaLeyenda = (tipo, tema) => { const d = E[tipo];
    return { partes: d.partes.map((p, i) => ({ n: i + 1, l: rot0(tipo, tema, i), cuando: p.cuando, exp: p.exp, ej: p.ej, f: p.f })),
      rel: (d.rel || []).map((r, j) => ({ n: String.fromCharCode(97 + j), de: rot0(tipo, tema, r[0]), l: r[2], a: rot0(tipo, tema, r[1]), exp: r[3] })) }; };

  const mover = (el, fn) => { const s = (el._s ||= estado(el.dataset.tipo)), tipo = el.dataset.tipo; const foco = fn(s, E[tipo], tipo); if (foco === false) return;
    el.innerHTML = html(tipo, el.dataset.tema, s); if (foco) $(foco, el)?.focus(); };
  document.addEventListener('click', (e) => { const el = e.target.closest('.esq:not(.est)'), b = e.target.closest('button'); if (!el || !b || !el.contains(b)) return;
    mover(el, (s, d, tipo) => { const n = d.huecos.length, ronda = () => { s.puesto = Array(n).fill(null); s.hsel = 0; s.hecho = false; s.ronda++; s.banco = mezcla(n, s.ronda); };
      if (b.dataset.modo) { s.modo = b.dataset.modo; s.sel = -1; s.rel = -1; if (s.modo === 'prueba') ronda(); return `[data-modo="${s.modo}"]`; }
      if (b.dataset.rama) { const r = Number(b.dataset.rama), ya = s.abiertas.includes(r); s.abiertas = ya ? s.abiertas.filter((x) => x !== r) : [...s.abiertas, r]; s.sel = r; return `[data-i="${r}"]`; }
      if (b.dataset.i) { const i = Number(b.dataset.i); if (tipo === 'proceso') s.paso = i; else s.sel = s.sel === i ? -1 : i; s.rel = -1; return `[data-i="${i}"]`; }
      if (b.dataset.r) { const j = Number(b.dataset.r); s.rel = s.rel === j ? -1 : j; s.sel = -1; return `[data-r="${j}"]`; }
      if (b.dataset.paso) { s.paso = Math.max(0, Math.min(d.partes.length - 1, s.paso + Number(b.dataset.paso))); return `[data-paso="${b.dataset.paso}"]:not(:disabled), [data-paso]:not(:disabled)`; }
      if (b.dataset.hito) { s.sel = Math.max(0, Math.min(d.partes.length - 1, s.sel + Number(b.dataset.hito))); return `[data-hito="${b.dataset.hito}"]:not(:disabled), [data-hito]:not(:disabled)`; }
      if (b.dataset.todo) { s.abiertas = b.dataset.todo === '1' ? d.ramas.map((r) => r[0]) : []; return '[data-todo]:not(:disabled)'; }
      if (b.hasAttribute('data-dif')) { s.dif = !s.dif; return '[data-dif]'; }
      if (b.dataset.h) { const i = Number(b.dataset.h); if (s.puesto[i] != null) s.puesto[i] = null; s.hsel = i; return `[data-h="${i}"]`; }
      if (b.dataset.b) { const i = s.hsel >= 0 && s.puesto[s.hsel] == null ? s.hsel : s.puesto.indexOf(null); if (i < 0) return false; s.puesto[i] = Number(b.dataset.b); s.hsel = s.puesto.indexOf(null); return s.hsel >= 0 ? `[data-h="${s.hsel}"]` : '[data-comprobar]'; }
      if (b.hasAttribute('data-comprobar')) { s.hecho = true; s.hsel = -1; return '[data-ronda]'; }
      if (b.hasAttribute('data-ronda')) { ronda(); return '[data-h="0"]'; }
      return false; }); });
  /* Con el teclado: las flechas avanzan un proceso o una línea de tiempo. */
  document.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const el = e.target.closest?.('.esq:not(.est)'); if (!el || !/proceso|tiempo/.test(el.dataset.tipo)) return;
    const dlt = e.key === 'ArrowRight' ? 1 : -1; e.preventDefault();
    mover(el, (s, d, tipo) => { if (s.modo === 'prueba') return false; const k = tipo === 'proceso' ? 'paso' : 'sel', v = Math.max(0, Math.min(d.partes.length - 1, s[k] + dlt)); if (v === s[k]) return false; s[k] = v; return `[data-i="${v}"]`; }); });
})();
