/* «Llevar al aula»: qué llevás, a qué aulas y con qué fecha, y la consigna. La vista del alumno acompaña siempre.
   Foxy escribe la consigna mientras el docente elige las aulas. */
(() => {
  const FH = window.FH; const { icon, esc, $, $$ } = FH;
  let L = null;
  const LLEGA = 'cubic-bezier(.2,.8,.2,1)';
  const isoDe = (x) => new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const isoEn = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return isoDe(x); };
  const dia = (s) => new Date(`${s}T12:00`);
  const fechaLarga = (s) => dia(s).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fechaCorta = (s) => s ? dia(s).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '') : 'Sin fecha';
  /* Entregas que cada aula ya tiene. En la aplicación salen de Actividades. */
  const entregas = { a3a: [[isoEn(9), 'Guía de problemas de planteo']], a3b: [[isoEn(14), 'Presentación oral de un problema']] };

  const partes = (r) => r.id === 'plan' ? [['clase', 'El trabajo de la clase', 'Foxy lo escribe para ellos'], ...(r.v.trae.includes('ficha') ? [['ficha', 'La ficha del alumno', 'Cuatro consignas']] : []), ...(r.v.trae.includes('ticket') ? [['ticket', 'El ticket de salida', 'Dos preguntas']] : [])]
    : r.id === 'materiales' ? r.v.piezas.filter((k) => k !== 'tarjetas').map((k) => [k, FH.piezas[k][0], k === 'ficha' ? 'Cuatro consignas' : 'Dos preguntas'])
      : r.id === 'adaptar' ? r.v.versiones.map((k) => [k, FH.versiones[k][0], { guiada: 'Con pasos para completar', estandar: 'Como tu material', desafio: 'Con un salto más' }[k]]) : [];
  /* Qué puede ser cada creación. `no` explica por qué una opción no corresponde. */
  const destinos = (r) => {
    const sinHojas = { act: null, mat: null };
    if (r.id === 'quiz') sinHojas.mat = 'Un quiz lleva las respuestas correctas. En la biblioteca quedarían a la vista.';
    if (r.id === 'plan' && !r.v.trae.includes('ficha')) sinHojas.mat = 'El plan es una guía para vos. Pedile a Foxy la ficha del alumno para compartirla.';
    if (r.id === 'materiales' && !partes(r).length) sinHojas.act = 'Las tarjetas son para usar en papel. No se pueden entregar.';
    return sinHojas;
  };
  const viaje = (r, d) => ({
    plan: d === 'act' ? [['Las consignas, escritas para tus alumnos', 'El objetivo'], ['Lo que decís y preguntás', 'Los tiempos', 'Las respuestas y el error más probable']] : [['La ficha del alumno, en PDF'], ['El plan completo', 'El ticket de salida']],
    materiales: [[d === 'act' ? 'Las consignas que elijas' : 'Los materiales, en PDF'], ['Las respuestas']],
    apunte: d === 'act' ? [['Consignas para trabajar con el apunte', 'El objetivo'], ['Las marcas de fuentes']] : [['El apunte completo, en PDF'], ['Las marcas de fuentes']],
    adaptar: [['La versión que elijas'], ['El nombre de la versión: tus alumnos no ven «Más guiada»']],
    actividad: [['Las consignas y el objetivo', 'Cómo se corrige'], ['Lo que le contaste a Foxy']],
    quiz: [['Las preguntas y sus opciones'], ['Cuál es la correcta, hasta que publiques la devolución']],
    rubrica: d === 'act' ? [['Los criterios y sus pesos, ya cargados', 'Una consigna para empezar'], ['Tus notas para Foxy']] : [['La rúbrica completa, en PDF'], ['Tus notas para Foxy']],
  })[r.id];
  const conIa = (r) => L.destino === 'act' && (['apunte', 'rubrica'].includes(r.id) || (r.id === 'plan' && L.parte === 'clase'));

  /* ---------- Estado ---------- */
  const act = () => L.destino === 'act';
  const fechaDe = (id) => id in L.fechas ? L.fechas[id] : L.fecha;
  /* Cada cosa que se puede llevar guarda su propio texto: cambiar de idea no borra lo escrito. */
  const T = () => (L.textos[`${L.destino}/${act() ? L.parte : ''}`] ||= conIa(L.r) ? { estado: 'no', titulo: L.r.titulo, objetivo: '', intro: '', items: [] } : escrito());
  function escrito() {
    const c = FH.paraAlumnos(L.r, !act() && L.r.id === 'plan' ? 'ficha' : L.parte), mat = L.r.id === 'plan' ? `Ficha: ${L.r.titulo}` : `${FH.H[L.r.id].corto}: ${L.r.titulo}`;
    return { estado: 'listo', titulo: act() ? c.titulo : mat, objetivo: c.objetivo, intro: c.intro, items: c.xs.map(([t, d]) => ({ t, d })) };
  }
  const total = () => L.criterios.reduce((s, c) => s + c.peso, 0);
  const nombres = () => FH.lista(L.aulas.map((x) => FH.nombreAula(FH.aula(x))));

  FH.abrirLlevar = (r, parte) => {
    const ps = partes(r), dest = destinos(r);
    L = { r, sec: parte ?? (r.id === 'actividad' ? 1 : 0), destino: dest.act ? 'mat' : 'act', parte: ps[0]?.[0] || '', aulas: r.aula ? [r.aula] : [], lugar: {}, unidad: {}, abre: null, fecha: isoEn(7), modo: '7', fechas: {}, mes: {}, corr: r.id === 'rubrica' ? 'rubrica' : r.v.corr || 'nota', textos: {}, mira: r.aula || '', confirma: false, final: false };
    FH.aulas.forEach((a) => { L.lugar[a.id] = (r.aula === a.id ? r.v.temas[0] : FH.coincide(a, r.nombres)) || ''; });
    L.criterios = FH.criterios(r.id === 'rubrica' ? r.v.criterios : 3).map(({ nombre, peso }) => ({ nombre, peso }));
    if (L.sec === 2 && T().estado === 'no') Object.assign(T(), escrito());
    const v = $('#ventana');
    v.innerHTML = `<form class="v tono-lago llevar" novalidate><header class="v-cab"><i class="sello">${icon('share', 'l')}</i><div><h2 id="v-titulo" tabindex="-1">Llevar al aula</h2><p>${esc(FH.H[r.id].corto)}: ${esc(r.titulo)}</p></div><button type="button" class="cerrar" data-acc="cerrar" aria-label="Cerrar">${icon('close')}</button></header>
      <div class="v-cuerpo"><div class="lado"><div class="partes" role="group" aria-label="Partes"></div><div class="pedido"><section data-sec="0"></section><section data-sec="1"></section><section data-sec="2"></section></div></div>
      <aside class="mesa"><h3>Así lo ven tus alumnos</h3><div class="mira" role="group" aria-label="Aula que estás viendo"></div><div data-zona="alumno"></div></aside></div><footer class="v-pie"></footer><p class="sr" role="status" data-estado></p></form>`;
    if (!v.open) v.showModal();
    pintar(); $('#v-titulo').focus({ preventScroll: true });
  };

  /* ---------- 1. Qué llevás ---------- */
  const op = (tipo, n, k, t, d, on, no) => `<label class="op con-dib${no ? ' no' : ''}"><input type="${tipo}" name="${n}" value="${k}"${on ? ' checked' : ''}${no ? ' disabled' : ''}><i class="lam">${FH.dib(n, k)}</i><span><b>${t}</b><small>${no || d}</small></span><em aria-hidden="true">${icon('check', 's')}</em></label>`;
  function sec0() {
    const d = destinos(L.r), ps = act() ? partes(L.r) : [], [va, queda] = viaje(L.r, L.destino), li = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    return `<fieldset class="campo"><legend>Qué va a ser en el aula</legend><div class="ops n2 grandes">${op('radio', 'destino', 'act', 'Actividad para entregar', 'La resuelven, la entregan y la corregís', act(), d.act)}${op('radio', 'destino', 'mat', 'Material de estudio', 'Queda en la biblioteca para leer y descargar', !act(), d.mat)}</div></fieldset>
      ${ps.length > 1 ? `<fieldset class="campo"><legend>Qué parte llevás</legend><div class="ops n${ps.length}">${ps.map(([k, t, s]) => op('radio', 'parte', k, t, s, L.parte === k)).join('')}</div></fieldset>` : ''}
      <div class="viaje"><div class="va"><h3>${icon('share')}Va al aula</h3>${li(va)}</div><div class="queda"><h3>${icon('lock')}Queda sólo para vos</h3>${li(queda)}</div></div>`;
  }

  /* ---------- 2. Aulas y fecha ---------- */
  function calendario(id) {
    const elegida = id ? fechaDe(id) : L.fecha, mes = (L.mes[id || 'todas'] ||= (elegida || isoEn(7)).slice(0, 7)), [y, m] = mes.split('-').map(Number), n = new Date(y, m, 0).getDate(), hueco = (new Date(y, m - 1, 1).getDay() + 6) % 7, min = isoEn(1), de = id ? [id] : L.aulas;
    const celdas = Array.from({ length: n }, (_, i) => { const s = `${mes}-${String(i + 1).padStart(2, '0')}`, ya = de.flatMap((x) => (entregas[x] || []).filter(([f]) => f === s)); return `<button type="button" data-dia="${s}" data-de="${id || ''}" aria-pressed="${s === elegida}" aria-label="${fechaLarga(s)}${ya.length ? ', ya hay otra entrega' : ''}"${s < min ? ' disabled' : ''}${i || !hueco ? '' : ` style="grid-column-start:${hueco + 1}"`}>${i + 1}${ya.length ? '<i></i>' : ''}</button>`; }).join('');
    return `<div class="cal"><div class="cal-cab"><button type="button" data-mes="-1" data-de="${id || ''}" aria-label="Mes anterior"${mes <= min.slice(0, 7) ? ' disabled' : ''}>${icon('chevL')}</button><b>${new Date(y, m - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}</b><button type="button" data-mes="1" data-de="${id || ''}" aria-label="Mes siguiente">${icon('chevR')}</button></div><div class="cal-dias"><span>lun</span><span>mar</span><span>mié</span><span>jue</span><span>vie</span><span>sáb</span><span>dom</span>${celdas}</div><p class="cal-pie"><i></i>Ese día ya tienen otra entrega</p></div>`;
  }
  const choque = (id) => (entregas[id] || []).find(([f]) => f === fechaDe(id));
  function panelTema(a) {
    const t = L.lugar[a.id], u = L.unidad[a.id] ?? (t ? +t.split('.')[0] : 0);
    return `<div class="unidades" role="group" aria-label="Unidades de ${FH.nombreAula(a)}">${a.plan.map(([n], i) => `<button type="button" data-lu="${i}" data-id="${a.id}" aria-pressed="${i === u}"><small>Unidad ${i + 1}</small><b>${n}</b></button>`).join('')}</div><div class="chips">${a.plan[u][1].map((n, i) => `<label class="chip"><input type="radio" name="lugar-${a.id}" value="${u}.${i}"${t === `${u}.${i}` ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div>`;
  }
  function fila(a) {
    const on = L.aulas.includes(a.id), t = L.lugar[a.id], ab = L.abre?.id === a.id ? L.abre.que : '', ch = act() && on && choque(a.id);
    const dato = (que, ic, rot, val, falta) => `<button type="button" class="dato${falta ? ' falto' : ''}" data-abre="${que}" data-id="${a.id}" aria-expanded="${ab === que}">${icon(ic)}<span><small>${rot}</small><b>${val}</b></span></button>`;
    return `<div class="fila-a${on ? ' si' : ''}" data-fila="${a.id}"><label class="fila-c"><input type="checkbox" name="aula" value="${a.id}"${on ? ' checked' : ''}><img src="${FH.IMG}${a.portada}" alt=""><span><b>${a.nombre}</b><small>${a.grupo}, ${a.alumnos} estudiantes</small></span><em aria-hidden="true">${icon('check', 's')}</em></label>
      ${on ? `<div class="datos${act() ? '' : ' uno'}">${dato('tema', 'book', 'Tema', t ? FH.tema(a, t) : 'Elegí dónde va', !t)}${act() ? dato('fecha', 'calendar', 'Entregan', fechaCorta(fechaDe(a.id))) : ''}</div>${ch ? `<p class="choque">${icon('info', 's')}Ese día ya entregan «${esc(ch[1])}».</p>` : ''}${ab ? `<div class="abre">${ab === 'tema' ? panelTema(a) : calendario(a.id)}</div>` : ''}` : ''}</div>`;
  }
  const sec1 = () => `<fieldset class="campo" data-campo="aulas"><legend>A qué aulas</legend><div class="filas-a">${FH.aulas.map(fila).join('')}</div><p class="falta" hidden></p></fieldset>
    ${act() ? `<fieldset class="campo"><legend>${L.aulas.length > 1 ? 'Hasta cuándo entregan todas' : 'Hasta cuándo entregan'}</legend><div class="ops n4 bajas">${[['7', 'Una semana'], ['14', 'Dos semanas'], ['otro', 'Otro día'], ['sin', 'Sin fecha']].map(([k, t]) => `<label class="op atajo"><input type="radio" name="cuando" value="${k}"${L.modo === k ? ' checked' : ''}><span><b>${t}</b></span></label>`).join('')}</div>${L.modo === 'otro' ? calendario('') : ''}<p class="ayuda">${L.aulas.length > 1 ? 'Si un aula necesita otra fecha, cambiala en su renglón.' : L.fecha ? `Cierra el ${fechaLarga(L.fecha)} a las 23:59.` : 'La pueden entregar cuando quieran.'}</p></fieldset>` : ''}`;

  /* ---------- 3. La consigna ---------- */
  const consigna = (x, i, n) => `<div class="cons" data-i="${i}"><b class="num">${i + 1}</b><div><input name="it-${i}" value="${esc(x.t)}" placeholder="Título, si querés" aria-label="Título de la consigna ${i + 1}" maxlength="120"><textarea name="id-${i}" rows="1" aria-label="Consigna ${i + 1}">${esc(x.d)}</textarea></div><div class="cons-b">${[['sube', 'chevU', 'Subir', i === 0], ['baja', 'chevD', 'Bajar', i === n - 1], ['quita', 'trash', 'Quitar', n === 1]].map(([k, ic, t, no]) => `<button type="button" data-cons="${k}" data-i="${i}" aria-label="${t} la consigna ${i + 1}"${no ? ' disabled' : ''}>${icon(ic, 's')}</button>`).join('')}</div></div>`;
  const pesos = () => `<div class="pesos"><div class="pila" aria-hidden="true">${L.criterios.map((c, i) => `<i style="flex-grow:${c.peso}" class="p${i % 4}">${c.peso ? `${c.peso}` : ''}</i>`).join('')}</div>${L.criterios.map((c, i) => `<div class="peso"><i class="p${i % 4}" aria-hidden="true"></i><input name="cn-${i}" value="${esc(c.nombre)}" aria-label="Criterio ${i + 1}"><div class="mm"><button type="button" data-peso="-5" data-i="${i}" aria-label="Bajar el peso de ${esc(c.nombre)}"${c.peso <= 5 ? ' disabled' : ''}>−</button><b>${c.peso} %</b><button type="button" data-peso="5" data-i="${i}" aria-label="Subir el peso de ${esc(c.nombre)}"${c.peso >= 95 ? ' disabled' : ''}>+</button></div></div>`).join('')}<div class="suma${total() === 100 ? '' : ' mal'}"><p>${total() === 100 ? 'Los pesos suman 100 %.' : `Los pesos suman ${total()} %. Tienen que sumar 100 %.`}</p><button type="button" class="b chico" data-acc="ll-igual">Repartir igual</button></div></div>`;
  function sec2() {
    const t = T(), c = FH.H[L.r.id].corto.toLowerCase();
    if (t.estado === 'no') return `<div class="escribe"><img src="${FH.IMG}foxy-pizarron.webp" alt=""><div><h3>¿Quién escribe la consigna?</h3><p>Foxy puede armarla a partir de tu ${c}. Después la cambiás como quieras.</p><div class="dos-b"><button type="button" class="b chico" data-acc="ll-amano">La escribo yo</button><button type="button" class="b fuerte" data-acc="ll-foxy">Que la escriba Foxy</button></div></div></div>`;
    if (t.estado === 'fallo') return `<div class="escribe mal"><img src="${FH.IMG}foxy-pensando.webp" alt=""><div><h3>No pudimos escribir la consigna</h3><p>Tus aulas y fechas siguen como las dejaste.</p><div class="dos-b"><button type="button" class="b chico" data-acc="ll-amano">La escribo yo</button><button type="button" class="b fuerte" data-acc="ll-foxy">Volver a intentar</button></div></div></div>`;
    if (t.estado === 'escribiendo') return `<div class="escribe"><img src="${FH.IMG}foxy-pizarron.webp" alt=""><div><h3>Foxy está escribiendo la consigna</h3><p>Toma tu ${c} y deja afuera lo que es sólo para vos. Mientras tanto podés revisar las aulas.</p></div></div>${'<div class="cons hueso"><b class="num"></b><div><i class="rl" style="width:44%"></i><i class="rl"></i><i class="rl" style="width:76%"></i></div></div>'.repeat(3)}`;
    const tit = `<label class="txt" data-campo="titulo"><span>Título</span><input name="titulo" maxlength="160" value="${esc(t.titulo)}"></label>`;
    if (!act()) return `${tit}<div class="aviso-caja"><b>${L.r.id === 'plan' ? 'Va la ficha, no el plan' : 'Va en PDF, con la hoja FoxMind'}</b><p>${L.r.id === 'plan' ? 'Tus alumnos no ven lo que preparaste para vos.' : 'Tus alumnos lo pueden leer en FoxMind o descargar.'}</p></div><p class="falta" data-error hidden></p>`;
    return `${tit}<label class="txt"><span>Qué van a aprender</span><textarea name="objetivo" rows="1">${esc(t.objetivo)}</textarea></label>
      ${L.r.id === 'quiz' ? `<div class="aviso-caja"><b>${FH.plural(L.r.v.cantidad, 'pregunta', 'preguntas')} con su respuesta</b><p>Para cambiar una pregunta, volvé a Foxy y tocá «Cambiar el pedido».</p></div>` : `<div class="campo"><h4 class="rot">Qué tienen que hacer</h4><textarea name="intro" rows="1" aria-label="Indicación general" placeholder="Una indicación general, si hace falta">${esc(t.intro)}</textarea><div class="consignas">${t.items.map((x, i) => consigna(x, i, t.items.length)).join('')}</div><button type="button" class="sumar" data-acc="ll-sumar">${icon('plus')}<span><b>Agregar una consigna</b></span></button></div>`}
      <fieldset class="campo"><legend>Cómo se corrige</legend><div class="ops n3">${[['rubrica', 'Con rúbrica', 'Criterios y niveles'], ['nota', 'Con nota', 'De 0 a 10'], ['sin', 'Sin nota', 'Sólo devolución']].map(([k, x, d]) => op('radio', 'corr', k, x, d, L.corr === k)).join('')}</div>${L.corr === 'rubrica' ? pesos() : ''}</fieldset><p class="falta" data-error hidden></p>`;
  }

  /* ---------- Lo que ve el alumno ---------- */
  function alumno() {
    const a = FH.aula(L.mira) || FH.aula(L.aulas[0]) || FH.aulas[0], t = T(), f = fechaDe(a.id), hueso = '<i class="rl"></i><i class="rl" style="width:72%"></i>';
    const listo = t.estado === 'listo', items = listo ? t.items.map((x, i) => `<div class="c-item" data-va="id-${i}"><i>${i + 1}</i><div>${x.t ? `<b>${esc(x.t)}</b>` : ''}<p>${esc(x.d) || 'Consigna vacía'}</p></div></div>`).join('') : `<div class="c-hueso${t.estado === 'escribiendo' ? ' vive' : ''}">${hueso.repeat(3)}</div>`;
    return `<div class="celu"><div class="c-cab" style="background:${a.color}" data-va="titulo"><small>${FH.nombreAula(a)}</small><b>${esc(t.titulo) || 'Sin título'}</b></div><div class="c-cuerpo">${act() ? `<p class="c-fecha" data-va="fecha">${icon('calendar', 's')}${f ? `Entregá hasta el ${fechaLarga(f)}` : 'Entregá cuando la termines'}</p><h5>Qué vas a aprender</h5>${listo ? `<p data-va="objetivo">${esc(t.objetivo)}</p>` : `<div class="c-hueso">${hueso}</div>`}<h5>Qué tenés que hacer</h5>${listo && t.intro ? `<p data-va="intro">${esc(t.intro)}</p>` : ''}${items}${L.corr === 'rubrica' ? `<h5>Cómo se corrige</h5>${L.criterios.map((c) => `<p class="c-crit"><span>${esc(c.nombre)}</span><b>${c.peso} %</b></p>`).join('')}` : `<p class="c-nota">${L.corr === 'nota' ? 'Lleva nota de 0 a 10.' : 'Lleva devolución, sin nota.'}</p>`}<span class="c-boton">Empezar</span>` : `<div class="c-doc"><div class="papel"><div class="franja"><span>FoxMind</span></div><h4>${esc(t.titulo)}</h4>${'<i class="rl" style="width:92%"></i><i class="rl" style="width:78%"></i>'.repeat(4)}</div></div><span class="c-boton">Leer</span><span class="c-boton claro">Descargar PDF</span>`}</div></div>`;
  }

  /* ---------- Pintar por zonas: el foco y el desplazamiento no se pierden ---------- */
  function resumen() {
    const t = T(), fs = new Set(L.aulas.map(fechaDe)), sin = L.aulas.some((x) => !L.lugar[x]), n = FH.plural(L.aulas.length, 'aula', 'aulas');
    const tercero = !act() ? ['El material', 'En PDF'] : L.r.id === 'quiz' ? ['El quiz', FH.plural(L.r.v.cantidad, 'pregunta', 'preguntas')] : ['La consigna', { no: 'Falta escribirla', escribiendo: 'Foxy la está escribiendo', fallo: 'No se pudo escribir', listo: FH.plural(t.items.length, 'consigna', 'consignas') }[t.estado]];
    return [['Qué llevás', act() ? partes(L.r).find(([k]) => k === L.parte)?.[1] || 'Actividad' : 'Material de estudio'], [act() ? 'Aulas y fecha' : 'Aulas', !L.aulas.length ? 'Falta elegirlas' : sin ? 'Falta un tema' : !act() ? n : `${n}, ${fs.size > 1 ? 'con fechas distintas' : fechaCorta([...fs][0]).toLowerCase()}`], tercero];
  }
  function pie() {
    const n = FH.plural(L.aulas.length, 'aula', 'aulas'), verbo = act() ? 'Asignar' : 'Publicar', t = T(), b = (cls, attr, x) => `<button type="button" class="b ${cls}" ${attr}>${x}</button>`;
    if (L.confirma) { const al = L.aulas.reduce((s, x) => s + FH.aula(x).alumnos, 0); return `<p class="conf"><b>${al} estudiantes ${act() ? 'la' : 'lo'} van a ver ahora.</b> ${nombres()}.</p>${b('chico', 'data-acc="ll-revisar"', 'Seguir revisando')}${b('fuerte', 'data-acc="ll-si"', `Sí, ${verbo.toLowerCase()}`)}`; }
    if (L.sec === 0) return t.estado === 'no' || t.estado === 'fallo' ? `<p>Foxy la escribe mientras elegís las aulas. Usa saldo de IA.</p>${b('chico', 'data-acc="ll-amano" data-sigue', 'La escribo yo')}${b('fuerte', 'data-acc="ll-foxy" data-sigue', 'Que la escriba Foxy')}` : `<p>Nada llega a tus alumnos hasta que lo confirmes.</p>${b('chico', 'data-acc="cerrar"', 'Cancelar')}${b('fuerte', 'data-ir-parte="1"', 'Seguir')}`;
    if (L.sec === 1) return `<p>${t.estado === 'escribiendo' ? '<span class="puntos" aria-hidden="true"><i></i><i></i><i></i></span> Foxy está escribiendo la consigna.' : 'Nada llega a tus alumnos hasta que lo confirmes.'}</p>${b('chico', 'data-ir-parte="0"', 'Volver')}${b('fuerte', 'data-ir-parte="2"', 'Seguir')}`;
    return `${b('chico atras', 'data-ir-parte="1"', 'Volver')}${b('chico', `data-acc="ll-guardar"${t.estado === 'listo' ? '' : ' disabled'}`, 'Guardar borrador')}<button class="b fuerte"${t.estado === 'listo' ? '' : ' disabled'}>${verbo} en ${n}</button>`;
  }
  function vista() {
    if (!L.aulas.includes(L.mira)) L.mira = L.aulas[0] || '';
    const m = $('.mira'), y = $('.mesa').scrollTop; m.hidden = L.aulas.length < 2; m.innerHTML = L.aulas.length < 2 ? '' : L.aulas.map((x) => { const a = FH.aula(x); return `<button type="button" data-mira="${x}" aria-pressed="${x === L.mira}">${a.nombre === 'Matemática' ? a.grupo : `${a.nombre.split(' ')[0]} ${a.grupo}`}</button>`; }).join('');
    $('[data-zona="alumno"]').innerHTML = alumno(); $('.mesa').scrollTop = y;
  }
  const chrome = () => {
    const f = $('form.llevar'), p = $('.partes', f), act2 = document.activeElement?.dataset.parte;
    p.innerHTML = resumen().map(([t, x], i) => `<button type="button" data-parte="${i}"${i === L.sec ? ' aria-current="step"' : ''}><i>${i + 1}</i><span><b>${t}</b><small>${esc(x)}</small></span></button>`).join(''); if (act2) $(`[data-parte="${act2}"]`, f).focus({ preventScroll: true });
    const q = $('.v-pie', f), h = pie(); if (q.dataset.ult !== h) { q.dataset.ult = h; q.innerHTML = h; } q.classList.toggle('confirma', L.confirma); q.classList.toggle('tres-b', L.sec === 2 && !L.confirma);
    f.dataset.en = L.sec;
  };
  /* `foco` es un selector: lo que se tocó puede haberse redibujado. */
  function pintar(foco, sec = L.sec) {
    const f = $('form.llevar'), c = $('.pedido', f), y = c.scrollTop, y2 = $('.v-cuerpo', f).scrollTop;
    $$('[data-sec]', f).forEach((x, i) => { x.hidden = i !== L.sec; if (i === sec) x.innerHTML = [sec0, sec1, sec2][i](); });
    chrome(); vista(); $$('textarea', f).forEach(FH.crecer); c.scrollTop = y; $('.v-cuerpo', f).scrollTop = y2;
    if (foco) $(foco, f)?.focus({ preventScroll: true });
  }
  function ir(n) {
    const antes = L.sec; if (n === antes || n > 2) return; L.sec = n; L.confirma = false; L.abre = null; if (n === 1) { const x = L.aulas.find((y) => !L.lugar[y]); if (x) L.abre = { id: x, que: 'tema' }; }
    pintar(); $('.pedido').scrollTop = 0; $('.v-cuerpo').scrollTop = 0; $(`[data-parte="${n}"]`).focus({ preventScroll: true });
    if (FH.anima()) $$(`[data-sec="${n}"] > *`).forEach((x, i) => x.animate([{ opacity: 0, transform: `translateX(${n > antes ? 34 : -34}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: LLEGA, fill: 'backwards' }));
  }
  const decir = (t) => { const p = $('[data-estado]'); if (p) p.textContent = t; };

  /* Foxy escribe sin bloquear la ventana. */
  function escribir() {
    const t = T(), yo = L; t.estado = 'escribiendo'; decir('Foxy está escribiendo la consigna.');
    setTimeout(() => {
      const vive = L === yo && $('#ventana').open && $('form.llevar'), clave = Object.keys(yo.textos).find((k) => yo.textos[k] === t), antes = [yo.destino, yo.parte];
      if (!vive) return; if (FH.fallar) { FH.usarFallo(); t.estado = 'fallo'; } else { [yo.destino, yo.parte] = clave.split('/'); Object.assign(t, escrito()); [yo.destino, yo.parte] = antes; FH.gastar(1); }
      if (T() !== t) return; if (L.sec === 2) pintar(); else { chrome(); vista(); } decir(t.estado === 'listo' ? 'La consigna está lista.' : 'No pudimos escribir la consigna.');
      if (FH.anima() && t.estado === 'listo') { $$('.celu .c-item, .celu [data-va="intro"], .celu [data-va="objetivo"]').forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: i * 110, easing: LLEGA, fill: 'backwards' })); $('[data-parte="2"] i').animate([{ transform: 'none' }, { transform: 'scale(1.5)', background: '#1D6B57', color: '#fff' }, { transform: 'none' }], 620); }
    }, FH.espera(3200));
  }

  /* ---------- Salida ---------- */
  const error = (t, sel) => { const p = $('[data-error]'); p.textContent = t; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); $(sel)?.focus(); return false; };
  function revisar() {
    const t = T(), sin = L.aulas.find((x) => !L.lugar[x]);
    if (!L.aulas.length || sin) { ir(1); if (sin) L.abre = { id: sin, que: 'tema' }; pintar(); const p = $('[data-campo="aulas"] .falta'); p.textContent = sin ? `Elegí en qué tema va en ${FH.nombreAula(FH.aula(sin))}.` : 'Elegí al menos un aula.'; p.hidden = false; $(sin ? `[data-fila="${sin}"] .abre button` : '[name="aula"]').focus(); return false; }
    if (!t.titulo.trim()) return error('Falta el título.', '[name="titulo"]');
    if (!act()) return true;
    if (!t.objetivo.trim()) return error('Falta decir qué van a aprender.', '[name="objetivo"]');
    const v = t.items.findIndex((x) => !x.d.trim()); if (v >= 0) return error(`La consigna ${v + 1} está vacía.`, `[name="id-${v}"]`);
    if (L.corr === 'rubrica' && L.criterios.some((c) => !c.nombre.trim())) return error('Hay un criterio sin nombre.', '.peso input');
    if (L.corr === 'rubrica' && total() !== 100) return error(`Los pesos suman ${total()} %. Tienen que sumar 100 %.`, '[data-acc="ll-igual"]');
    return true;
  }
  function terminar(borrador, sólo) {
    const desde = $('.celu')?.getBoundingClientRect(); L.borrador = borrador; L.fallo = !sólo && !borrador && FH.fallar && L.aulas.length > 1 ? L.aulas.at(-1) : null; if (L.fallo) FH.usarFallo(); L.final = true; L.confirma = false;
    const mal = L.fallo, verbo = borrador ? 'Borrador' : act() ? 'Asignada' : 'Publicado', f = $('form.llevar');
    $$('.v-cuerpo, .v-pie, .v-centro', f).forEach((x) => x.remove());
    $('.v-cab', f).insertAdjacentHTML('afterend', `<div class="v-centro"><img src="${FH.IMG}${mal ? 'foxy-sorpresa' : 'foxy-exito'}.webp" alt=""><h3 tabindex="-1">${mal ? `Falta ${FH.nombreAula(FH.aula(mal))}` : borrador ? 'Quedó guardado' : act() ? 'Tus alumnos ya la tienen' : 'Ya está en la biblioteca'}</h3><p>${mal ? 'En las demás aulas salió bien. Podés reintentar sólo la que falta.' : borrador ? 'Lo podés terminar y asignar cuando quieras.' : act() ? 'Las entregas te van a llegar a Inicio.' : 'Lo pueden leer y descargar.'}</p>
      <ul class="llegadas">${L.aulas.map((x) => { const a = FH.aula(x), m = x === mal; return `<li class="${m ? 'mal' : ''}"><span class="buzon"><img src="${FH.IMG}${a.portada}" alt=""><em>${icon(m ? 'warning' : 'check')}</em></span><b>${FH.nombreAula(a)}</b><small>${m ? 'No se pudo' : verbo}${!m && act() && fechaDe(x) ? `, ${fechaCorta(fechaDe(x)).toLowerCase()}` : ''}</small></li>`; }).join('')}</ul>
      <div class="dos-b"><button type="button" class="b chico" data-acc="cerrar">Volver a Foxy</button>${mal ? `<button type="button" class="b fuerte" data-acc="ll-reintentar">Reintentar en ${FH.aula(mal).grupo}</button>` : `<button type="button" class="b fuerte" data-acc="ll-ver">Ver en ${act() ? 'Actividades' : 'Biblioteca'}</button>`}</div></div>`);
    $('.v-centro h3', f).focus({ preventScroll: true }); if (!borrador) FH.llevado(L.r, { lote: L, que: act() ? 'Actividad' : 'Material', aulas: L.aulas.filter((x) => x !== mal).map((x) => [FH.nombreAula(FH.aula(x)), act() ? fechaDe(x) && fechaCorta(fechaDe(x)).toLowerCase() : '']) });
    if (!FH.anima() || !desde?.width) return;
    $$('.llegadas li', f).forEach((li, i) => {
      const b = $('.buzon', li).getBoundingClientRect(), w = document.createElement('div'), x0 = desde.left + desde.width / 2 - 38, y0 = Math.min(innerHeight - 180, Math.max(90, desde.top + 60)), falla = li.classList.contains('mal'); w.className = 'sobre'; w.innerHTML = '<i></i><i></i><i></i><i></i>'; w.style.cssText = `left:${x0}px;top:${y0}px`; $('#ventana').append(w);
      const x = b.left + b.width / 2 - 38 - x0, y = b.top + b.height / 2 - 50 - y0, d = 130 + i * 170;
      w.animate([{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: `translate(${x * .4}px, ${y * .4 - 80}px) scale(1.25) rotate(-10deg)`, offset: .45 }, { opacity: 1, transform: `translate(${x}px, ${y - 12}px) scale(.8)`, offset: .85 }, falla ? { opacity: 0, transform: `translate(${x + 40}px, ${y + 70}px) scale(.7) rotate(24deg)` } : { opacity: 0, transform: `translate(${x}px, ${y + 16}px) scale(.35)` }], { duration: 820, delay: d, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' }).onfinish = () => w.remove();
      $('.buzon', li).animate([{ transform: 'none' }, { transform: 'scale(1.07) rotate(-1.5deg)' }, { transform: 'none' }], { duration: 340, delay: d + 740, easing: 'cubic-bezier(.3,1.5,.5,1)' }); $('em', li).animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 320, delay: d + 780, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' });
    });
  }

  /* Con una sola aula, su fecha y la general son la misma. */
  const unaSola = () => { const [x] = L.aulas; if (L.aulas.length !== 1 || !(x in L.fechas)) return; L.fecha = L.fechas[x]; L.fechas = {}; L.mes = {}; L.modo = L.fecha === isoEn(7) ? '7' : L.fecha === isoEn(14) ? '14' : 'otro'; };
  const ponerFecha = (id, s) => { if (id && L.aulas.length > 1) { if (s === L.fecha) delete L.fechas[id]; else L.fechas[id] = s; } else { L.fecha = s; L.fechas = {}; if (id) { L.fechas[id] = s; unaSola(); } } };
  FH.llevar = {
    enviar() { if (!L.final && L.sec < 2 && !L.confirma) return ir(L.sec + 1); if (!L.final && !L.confirma && T().estado === 'listo' && revisar()) { L.confirma = true; chrome(); $('[data-acc="ll-si"]').focus(); decir(`${$('.conf').textContent}`); } },
    cambio(el) {
      const n = el.name, yo = `[name="${n}"][value="${CSS.escape(el.value)}"]`; if (L.final) return; L.confirma = false;
      if (n === 'destino' || n === 'parte' || n === 'corr') { L[n] = el.value; return pintar(yo); }
      if (n === 'aula') { L.aulas = FH.aulas.map((a) => a.id).filter((x) => $(`[name="aula"][value="${x}"]`).checked); L.abre = el.checked && !L.lugar[el.value] ? { id: el.value, que: 'tema' } : L.abre?.id === el.value ? null : L.abre; unaSola(); if (el.checked) L.mira = el.value; pintar(yo); if (FH.anima() && el.checked) { $(`[data-fila="${el.value}"]`).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); $(`[data-fila="${el.value}"] .datos`).animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: LLEGA }); } return; }
      if (n.startsWith('lugar-')) { L.lugar[n.slice(6)] = el.value; L.mira = n.slice(6); return pintar(yo); }
      if (n === 'cuando') { L.modo = el.value; if (el.value === 'sin') ponerFecha('', ''); else if (el.value !== 'otro') ponerFecha('', isoEn(+el.value)); else ponerFecha('', L.fecha || isoEn(7)); L.mes = {}; return pintar(yo); }
    },
    escribir(el) {
      const n = el.name, t = T(), m = /^(it|id|cn)-(\d+)$/.exec(n);
      if (m) { if (m[1] === 'cn') L.criterios[+m[2]].nombre = el.value; else t.items[+m[2]][m[1] === 'it' ? 't' : 'd'] = el.value; } else if (['titulo', 'objetivo', 'intro'].includes(n)) t[n] = el.value; else return;
      if (L.confirma) L.confirma = false; $('[data-error]').hidden = true; chrome(); vista();
    },
    clic(b) {
      const { acc, id, i } = b.dataset, t = T(), d = b.dataset;
      if (L.confirma && !['ll-si', 'll-revisar'].includes(acc) && !d.mira) { L.confirma = false; chrome(); }
      if (d.parte || d.irParte) return ir(+(d.parte || d.irParte));
      if (d.mira) { L.mira = d.mira; vista(); $(`[data-mira="${d.mira}"]`).focus(); if (FH.anima()) $('.celu').animate([{ opacity: .3, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: LLEGA }); return; }
      if (d.abre) { L.abre = L.abre?.id === id && L.abre.que === d.abre ? null : { id, que: d.abre }; L.mira = id; delete L.mes[id]; pintar(`[data-abre="${d.abre}"][data-id="${id}"]`); return $(`[data-fila="${id}"]`).scrollIntoView({ block: 'nearest', behavior: FH.anima() ? 'smooth' : 'auto' }); }
      if (d.lu) { L.unidad[id] = +d.lu; return pintar(`[data-lu="${d.lu}"][data-id="${id}"]`); }
      if (d.mes) { const k = d.de || 'todas', [y, m] = L.mes[k].split('-').map(Number); L.mes[k] = isoDe(new Date(y, m - 1 + +d.mes, 1, 12)).slice(0, 7); pintar(`[data-mes="${d.mes}"][data-de="${d.de}"]`); if (!document.activeElement.dataset.mes) $(`[data-mes="1"][data-de="${d.de}"]`).focus(); return; }
      if (d.dia) { ponerFecha(d.de, d.dia); if (d.de) L.mira = d.de; return pintar(`[data-dia="${d.dia}"][data-de="${d.de}"]`); }
      if (d.cons) { const k = +i, s = d.cons === 'sube' ? -1 : 1, y = $(`.cons[data-i="${k}"]`).getBoundingClientRect().top; if (d.cons === 'quita') { t.items.splice(k, 1); pintar(`[name="id-${Math.min(k, t.items.length - 1)}"]`); return; } [t.items[k], t.items[k + s]] = [t.items[k + s], t.items[k]]; pintar(`[data-cons="${d.cons}"][data-i="${k + s}"]`); if (document.activeElement.dataset.cons !== d.cons) $(`[data-cons="${s < 0 ? 'baja' : 'sube'}"][data-i="${k + s}"]`).focus(); if (FH.anima()) { const a = $(`.cons[data-i="${k + s}"]`), o = $(`.cons[data-i="${k}"]`), dy = y - a.getBoundingClientRect().top; a.style.zIndex = 2; a.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 280, easing: LLEGA }); o.animate([{ transform: `translateY(${-dy}px)` }, { transform: 'none' }], { duration: 280, easing: LLEGA }); } return; }
      if (d.peso) { const c = L.criterios[+i]; c.peso = Math.min(95, Math.max(5, c.peso + +d.peso)); return pintar(`[data-peso="${d.peso}"][data-i="${i}"]`); }
      if (acc === 'll-igual') { const n = L.criterios.length, q = Math.floor(100 / n); L.criterios.forEach((c, k) => { c.peso = q + (k < 100 - q * n ? 1 : 0); }); return pintar('[data-acc="ll-igual"]'); }
      if (acc === 'll-sumar') { t.items.push({ t: '', d: '' }); return pintar(`[name="id-${t.items.length - 1}"]`); }
      if (acc === 'll-foxy' || acc === 'll-amano') { if (acc === 'll-foxy') escribir(); else Object.assign(t, { estado: 'listo', objetivo: escrito().objetivo, items: [{ t: '', d: '' }] }); if (L.sec === 0) return ir(1); return pintar(acc === 'll-amano' ? '[name="id-0"]' : '[data-parte="2"]'); }
      if (acc === 'll-revisar') { L.confirma = false; chrome(); return $('.v-pie .fuerte').focus(); }
      if (acc === 'll-si') { if (revisar()) terminar(false); return; }
      if (acc === 'll-guardar') return revisarBorrador() && terminar(true);
      if (acc === 'll-reintentar') return terminar(false, true);
      if (acc === 'll-ver') { FH.cerrar(); FH.aviso('En la aplicación, acá se abre el aula. La maqueta termina en este punto.'); }
    },
  };
  /* Un borrador puede estar incompleto, pero necesita nombre y aula. */
  const revisarBorrador = () => { if (!T().titulo.trim()) return error('Ponele un título para guardarlo.', '[name="titulo"]'); return L.aulas.length && L.aulas.every((x) => L.lugar[x]) ? true : revisar(); };

  /* Tocar una parte de la vista del alumno lleva al campo que la cambia. */
  document.addEventListener('click', (e) => { const x = e.target.closest('.celu [data-va]'); if (!x || !L || L.final) return; const k = x.dataset.va; if (k === 'fecha') { ir(1); return $('[name="cuando"]:checked').focus(); } if (T().estado !== 'listo') return; ir(2); const c = $(`[data-sec="2"] [name="${k}"]`); if (c) { c.focus(); c.scrollIntoView({ block: 'center' }); } });
  document.addEventListener('keydown', (e) => { const x = e.target.closest?.('[data-dia]'), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!x || !d) return; e.preventDefault(); const s = dia(x.dataset.dia); s.setDate(s.getDate() + d); $(`[data-dia="${isoDe(s)}"][data-de="${x.dataset.de}"]:not(:disabled)`)?.focus(); });
})();
