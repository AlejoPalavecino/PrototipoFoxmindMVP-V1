/* La pantalla de Foxy, la conversación con sus animaciones, las direcciones y los eventos.
   #/ · #/ventana/<herramienta>/<parte 1 a 3> · #/creacion/<herramienta> · #/llevar/<herramienta>/<paso 1 a 3> · #/guia */
(() => {
  const FH = window.FH; const { icon, esc, $, $$, IMG } = FH;
  const S = { ctx: 'a3a', res: {}, n: 0, vuelta: 0, ocupado: false, titulo: '' };
  FH.ctx = () => S.ctx; FH.usado = 38; FH.enChat = ['m2', 'm3']; FH.fallar = false;
  FH.anima = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  FH.usarFallo = () => { FH.fallar = false; pieMaqueta(); };
  FH.espera = (ms) => FH.anima() ? ms : Math.min(ms, 350);
  FH.crecer = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + (t.name === 'msj' ? 0 : 4)}px`; };
  FH.aviso = (t) => { const d = document.createElement('div'); d.className = 'aviso'; d.innerHTML = `${icon('info')}<span>${esc(t)}</span>`; ($$('dialog[open]').at(-1) || document.body).append(d); setTimeout(() => d.remove(), 5200); };
  const LLEGA = 'cubic-bezier(.2,.8,.2,1)', pausa = (ms) => new Promise((ok) => setTimeout(ok, FH.espera(ms))), decir = (t) => { $('#avisos').textContent = t; };
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const aula = () => FH.aula(S.ctx);

  /* ---------- Pantalla ---------- */
  const lado = (fila) => `<button type="button" data-p="guia">Qué cambia</button><button type="button" data-acc="fallar" aria-pressed="${FH.fallar}">${FH.fallar ? 'El próximo pedido va a fallar' : 'Simular un fallo'}</button>`;
  const nav = () => `<nav class="nav" aria-label="FoxMind"><div class="logo"><img src="${IMG}foxy-mark-128.webp" alt=""><img src="${IMG}wordmark-crema.svg" alt="FoxMind"></div>
    ${[['search', 'Buscar'], ['home', 'Inicio'], ['layers', 'Mis aulas'], ['calendar', 'Agenda'], ['', 'Foxy AI'], ['bell', 'Notificaciones']].map(([i, t]) => `<span class="nav-i${i ? '' : ' aca'}">${i ? icon(i) : `<i><img src="${IMG}foxy-mark-128.webp" alt=""></i>`}${t}</span>`).join('')}
    <h2>Tus aulas</h2>${FH.aulas.map((a) => `<span class="nav-a" style="--c:${a.color}"><span>${a.nombre}<small>${a.grupo}</small></span></span>`).join('')}
    <div class="maq-lat"><b>Maqueta</b><span data-maq></span></div><div class="nav-s"><span>Saldo de IA</span><span data-usado></span><span class="barra"><i data-ancho></i></span></div><div class="nav-u"><i>LD</i><span>Lucía Demo<small>Docente</small></span></div></nav>`;
  const armazon = () => { $('#raiz').innerHTML = `<div class="app">${nav()}<main class="foxy"><header class="cab"><div class="cab-a"><img src="${IMG}foxy-mark-128.webp" alt=""><div><h1>Foxy AI</h1><button type="button" class="ctx" data-p="contexto"><span>Contexto</span><b data-ctx-n></b>${icon('chevD')}</button></div></div>
      <div class="cab-b"><button type="button" class="b chico" data-acc="menu" aria-expanded="false" aria-controls="menu">${icon('sliders')}Herramientas${icon('chevD')}</button><button type="button" class="b chico" data-p="historial">${icon('clock')}Historial</button><button type="button" class="b chico" data-acc="nueva" aria-label="Nueva conversación">${icon('plus')}Nueva<span class="largo"> conversación</span></button></div></header>
    <div id="menu" class="menu" hidden></div><div class="hilo"><div class="hilo-in"></div></div>
    <form class="redactor" data-redactor><div class="caja"><textarea name="msj" rows="1" aria-label="Mensaje para Foxy" placeholder="Escribile a Foxy o elegí una herramienta"></textarea><div class="fila"><button type="button" class="b" data-p="fuentes">${icon('book')}Fuentes <b class="n" data-nf></b></button><button type="button" class="saldo" data-p="saldo"><span>Saldo de IA</span><span class="barra" aria-hidden="true"><i data-ancho></i></span><b data-usado></b></button><button class="enviar" aria-label="Enviar mensaje" disabled>${icon('arrowR')}</button></div></div><p class="nota">Foxy puede equivocarse. Revisá lo que te propone antes de usarlo.</p><div class="maq-pie" data-maq></div></form></main></div>`;
    pieMaqueta(); saldo(0); contexto(); new ResizeObserver(medir).observe($('.hilo')); };
  const pieMaqueta = () => $$('[data-maq]').forEach((x) => { x.innerHTML = lado(); });
  const medir = () => { const h = $('.hilo'), c = getComputedStyle(h); h.style.setProperty('--alto', `${h.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)}px`); };
  const contexto = () => { const a = aula(); $('[data-ctx-n]').textContent = a ? FH.nombreAula(a) : 'Sin aula'; FH.enChat = a ? a.materiales.filter((m) => !m.ilegible && m.temas.includes(a.actual)).map((m) => m.id).slice(0, 2) : []; cuantasFuentes(); };
  const cuantasFuentes = () => { const n = $('[data-nf]'); n.textContent = FH.enChat.length; n.hidden = !FH.enChat.length; };
  /* El saldo avanza a la vista. */
  function saldo(mas) { FH.usado += mas; $$('[data-ancho]').forEach((x) => { x.style.width = `${FH.usado}%`; }); $$('[data-usado]').forEach((x) => { x.textContent = x.closest('.nav') ? `${FH.usado} % usado` : `${FH.usado} %`; }); $('.saldo').setAttribute('aria-label', `Saldo de IA: ${FH.usado} % usado`); if (mas && FH.anima()) { const m = el(`<em class="mas" aria-hidden="true">+${mas} %</em>`); $('.saldo').append(m); setTimeout(() => m.remove(), 1600); } }

  FH.gastar = saldo;
  const herr = (id, i) => { const h = FH.H[id]; return `<button type="button" class="herr tono-${h.tono}" style="--i:${i}" data-abrir="${id}"><span class="lam">${FH.lamina(id)}</span><span><b>${h.nombre}</b><small>${h.sub}</small></span></button>`; };
  const bienvenida = () => { const a = aula(); let i = 1; return `<div class="bienv entra"><div class="saludo"><img src="${IMG}foxy-pizarron.webp" alt=""><div><h2>¿Qué preparamos hoy?</h2><p>${a ? `En ${FH.nombreAula(a)} están con «${FH.tema(a, a.actual).toLowerCase()}».` : 'Elegí una herramienta o escribime.'}</p></div></div>
    ${FH.grupos.map(([t, ids], g) => `<section class="grupo" style="--i:${g + 1}"><h3>${t}</h3><div class="herrs">${ids.map((id) => herr(id, i++)).join('')}${g ? `<button type="button" class="herr tono-corteza" style="--i:${i++}" data-acc="preguntar"><span class="lam">${FH.lamina('chat')}</span><span><b>Preguntarle a Foxy</b><small>Una duda, un ejemplo o una idea</small></span></button>` : ''}</div></section>`).join('')}
    <div class="sug" style="--i:4"><span>O preguntá:</span>${FH.preguntas3.map((q) => `<button type="button" class="b chico" data-pregunta="${q}">${q}</button>`).join('')}</div>
    ${a ? `<section class="grupo" style="--i:5"><h3>Retomá</h3><div class="retoma">${FH.historial.filter((x) => x.id).slice(0, 3).map(FH.renglon).join('')}</div></section>` : ''}</div>`; };
  const inicio = () => { S.vuelta++; S.res = {}; S.titulo = ''; ocupar(false); $('.hilo-in').innerHTML = bienvenida(); $('.hilo').scrollTop = 0; };
  const ocupar = (si) => { S.ocupado = si; const t = $('[name="msj"]'); $('.enviar').disabled = si || !t.value.trim(); };

  /* ---------- Un turno nuevo sube desde el redactor y queda arriba ---------- */
  function turno(yo, origen) {
    const hilo = $('.hilo'), dentro = $('.hilo-in'), vieja = $('.bienv', dentro), antes = dentro.getBoundingClientRect().top;
    if (vieja) { if (FH.anima()) { const c = vieja.cloneNode(true), q = vieja.getBoundingClientRect(); c.classList.remove('entra'); c.inert = true; const h = hilo.getBoundingClientRect(); Object.assign(c.style, { position: 'absolute', left: `${q.left - h.left}px`, top: `${q.top - h.top + hilo.scrollTop}px`, width: `${q.width}px`, zIndex: 0, pointerEvents: 'none' }); hilo.append(c); c.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-34px) scale(.985)' }], { duration: 240, fill: 'forwards' }).onfinish = () => c.remove(); } vieja.remove(); hilo.scrollTop = 0; }
    medir(); const t = el(`<section class="turno">${yo}</section>`); dentro.append(t); hilo.scrollTop = t.offsetTop;
    if (FH.anima()) {
      const sube = vieja ? 0 : antes - dentro.getBoundingClientRect().top, g = $('.yo', t), b = g.getBoundingClientRect(), op = { duration: 460, easing: LLEGA };
      if (sube) dentro.animate([{ transform: `translateY(${sube}px)` }, { transform: 'none' }], op);
      if (origen) g.animate([{ transform: `translate(${origen.right - b.right}px, ${origen.bottom - b.bottom - sube}px) scale(.96)`, background: '#fff', color: '#202C3D', borderRadius: '22px' }, { background: '#1B3A52', color: '#fff', offset: .45 }, { transform: 'none' }], op);
      else g.animate([{ opacity: 0, transform: 'translateY(20px) scale(.94)' }, { opacity: 1, transform: 'none' }], op);
    }
    return t;
  }
  const foxy = (dentro, cls = '') => el(`<div class="msj ${cls}"><span class="avatar"><img src="${IMG}foxy-mark-128.webp" alt=""></span><div class="cuerpo"><span class="sr">Foxy:</span>${dentro}</div></div>`);
  const piensa = (t) => `<div class="estado"><span class="puntos" aria-hidden="true"><i></i><i></i><i></i></span><b data-paso-e>${t}</b><button type="button" class="b chico" data-acc="detener">Detener</button></div>`;
  const pasoE = (m, t) => { const b = $('[data-paso-e]', m); if (b) { b.textContent = t; b.classList.remove('cambia'); void b.offsetWidth; b.classList.add('cambia'); } };
  const detenida = () => '<div class="texto-foxy"><p>Detuviste la respuesta. Podés escribir otra cosa cuando quieras.</p></div>';

  /* ---------- Preguntas ---------- */
  const R = {
    [FH.preguntas3[0]]: ['plan', ['Empezá por una situación y dejá la regla para el final: «Tres amigos compran una entrada y un combo de $\u00a01.500 cada uno. En total pagan $\u00a013.500».', 'Preguntá cuánto paga cada uno. La ecuación aparece sola: 3 (x + 1500) = 13500.', 'Después resolvela por dos caminos, distribuyendo y dividiendo primero, y pediles que digan cuál les resultó más corto.']],
    [FH.preguntas3[1]]: ['actividad', ['«Cuatro amigas compraron una remera y una gorra de $\u00a02.000 cada una. Entre todas gastaron $\u00a028.000. ¿Cuánto costó cada remera?»', 'La ecuación es 4 (x + 2000) = 28000 y la remera cuesta $\u00a05.000.', 'Para hacerlo más difícil, agregá un descuento en la gorra. Para hacerlo más simple, dales la ecuación y pediles que inventen la historia.']],
    [FH.preguntas3[2]]: ['quiz', ['Con este tema se repiten tres:', ['Multiplican sólo el primer término: 3 (x + 2) queda 3x + 2.', 'Pierden el signo cuando hay un menos adelante del paréntesis.', 'Resuelven bien, pero no comprueban el resultado en la ecuación original.'], 'El primero es el más frecuente. Un quiz corto con esa opción entre las respuestas te muestra enseguida quién lo hace.']],
  };
  const resto = ['plan', ['Esto es una maqueta y no usa IA, así que no puedo contestar justo eso.', 'En la aplicación, la respuesta aparece acá de esta misma manera: palabra por palabra, a medida que llega.', 'Para ver un ejemplo real, probá con una de las preguntas de la bienvenida.']];
  async function escribir(caja, bloques, yo) {
    for (const b of bloques) for (const item of Array.isArray(b) ? b : [b]) {
      let p; if (Array.isArray(b)) { const ul = item === b[0] ? caja.appendChild(document.createElement('ul')) : caja.lastElementChild; p = ul.appendChild(document.createElement('li')); } else p = caja.appendChild(document.createElement('p'));
      if (!FH.anima()) { p.textContent = item; continue; }
      const w = item.split(/(?<= )/); for (let i = 0; i < w.length; i += 2) { if (yo !== S.vuelta) return false; const s = document.createElement('span'); s.className = 'pal'; s.textContent = w.slice(i, i + 2).join(''); p.append(s); await pausa(46); }
      await pausa(90);
    }
    $$('p, li', caja).forEach((p) => { p.textContent = p.textContent; }); return true;
  }
  const acciones = (id, q) => `<div class="acc"><button type="button" class="b" style="--i:0" data-acc="copiar">${icon('copy')}Copiar</button><button type="button" class="b" style="--i:1" data-otra-version="${esc(q)}">${icon('refresh')}Otra versión</button><small style="--i:1">usa saldo</small><button type="button" class="b chico" style="--i:2" data-abrir="${id}">${icon(FH.H[id].ic)}${FH.H[id].nombre}</button></div>`;
  async function preguntar(q, origen) {
    const yo = ++S.vuelta, [id, bloques] = R[q] || resto; if (!S.titulo) { S.titulo = q; FH.historial.unshift({ n: Date.now(), dia: 'Hoy', t: q, donde: aula() ? FH.nombreAula(aula()) : 'Sin aula' }); }
    ocupar(true); const t = turno(`<p class="yo">${esc(q)}</p>`, origen); await pausa(330); if (yo !== S.vuelta) return;
    const m = foxy(piensa('Pedido en espera'), 'piensa'); t.append(m); await pausa(650); if (yo !== S.vuelta) return;
    pasoE(m, 'Foxy está preparando la respuesta'); await pausa(1100); if (yo !== S.vuelta) return;
    const c = $('.cuerpo', m); if (FH.fallar) { FH.usarFallo(); m.className = 'msj'; c.innerHTML = `<div class="fallo"><p><b>Foxy no pudo responder.</b> Tu pregunta sigue acá.</p><div class="dos-b"><button type="button" class="b fuerte" data-pregunta="${esc(q)}">Volver a intentar</button></div></div>`; ocupar(false); return decir('Foxy no pudo responder.'); }
    c.innerHTML = '<span class="sr">Foxy:</span><div class="texto-foxy" aria-busy="true"></div>'; const caja = $('.texto-foxy', c);
    if (!await escribir(caja, bloques, yo)) return; caja.removeAttribute('aria-busy'); m.className = 'msj listo'; c.append(el(acciones(id, q))); saldo(1); ocupar(false); decir('Foxy respondió.');
  }

  /* ---------- Herramientas ---------- */
  const crear = (id, v) => { const a = aula(), r = FH.crear(id, v, a); r.titulo = FH.tituloDe(v, a); r.nombres = FH.nombresTemas(v, a); r.n = ++S.n; r.mats = Object.fromEntries(FH.materiales(v, a).map((m) => [m.id, m])); S.res[r.n] = r; return r; };
  const ajustes = {
    plan: (v) => [v.dur > 40 && ['En 40 minutos', { dur: 40, t: null }], !v.trae.includes('adaptacion') && ['Sumá apoyo para quien se traba', { trae: [...v.trae, 'adaptacion'] }], !v.trae.includes('puesta') && ['Sumá la puesta en común', { trae: [...v.trae, 'puesta'] }]],
    materiales: (v) => [v.tarjetas < 16 && ['Con más tarjetas', { tarjetas: 16 }], !v.piezas.includes('ticket') && ['Sumá un ticket de salida', { piezas: [...v.piezas, 'ticket'] }]],
    apunte: (v) => [v.extension !== '1' && ['Más corto', { extension: '1' }], v.extension !== '3' && ['Con casos más difíciles', { extension: '3' }], !v.trae.includes('glosario') && ['Sumá un glosario', { trae: [...v.trae, 'glosario'] }]],
    adaptar: (v) => [v.versiones.length < 3 && ['Sumá las versiones que faltan', { versiones: ['guiada', 'estandar', 'desafio'] }]],
    actividad: (v) => [v.dificultad !== 'facil' && ['Más guiada', { dificultad: 'facil' }], v.dificultad !== 'alto' && ['Más desafiante', { dificultad: 'alto' }]],
    quiz: (v) => [v.dificultad !== 'facil' && ['Más fácil', { dificultad: 'facil' }], v.cantidad < 10 && ['Dos preguntas más', { cantidad: Math.min(10, v.cantidad + 2) }], !v.tipos.includes('desarrollo') && ['Sumá una de desarrollo', { tipos: [...v.tipos, 'desarrollo'] }]],
    rubrica: (v) => [v.criterios > 3 && ['Un criterio menos', { criterios: v.criterios - 1 }], v.criterios < 6 && ['Un criterio más', { criterios: v.criterios + 1 }]],
  };
  const marca = (r, b) => { const m = r.mats[b.src]; return `<button type="button" class="marca${m ? '' : ' de-foxy'}" data-cita aria-expanded="false">${icon(m ? 'file' : 'bulb', 's')}${m ? esc(m.nombre) : 'Lo sumó Foxy'}</button><div class="cita" hidden>${m ? `<p>${m.cita ? `«${esc(m.cita)}»` : 'Foxy usó este archivo que sumaste vos.'}</p><small>${esc(m.tipo)}, ${esc(m.largo)}</small>` : '<p>No está en tus fuentes. Revisalo antes de usarlo.</p>'}</div>`; };
  function creacion(r) {
    const h = FH.H[r.id], deFoxy = r.bloques.filter((b) => b.src === 'foxy').length, t = r.id === 'plan' ? FH.reparto(r.v) : null, usadas = new Set(r.bloques.map((b) => b.src).filter((s) => s !== 'foxy')).size, aj = ajustes[r.id](r.v).filter(Boolean);
    return `<article class="creacion tono-${h.tono}" data-n="${r.n}" aria-label="${h.corto}: ${esc(r.titulo)}"><header class="res-cab"><i class="sello">${icon(h.ic, 'l')}</i><div><small>${h.corto}</small><h2>${esc(r.titulo)}</h2></div></header>
      <div class="hoja-cab"><p>${usadas ? `Se apoya en ${FH.plural(usadas, 'fuente tuya', 'fuentes tuyas')}.` : 'No usó fuentes tuyas.'} ${deFoxy ? `${FH.plural(deFoxy, 'parte la sumó', 'partes las sumó')} Foxy.` : 'Foxy no agregó nada por su cuenta.'}</p></div>
      ${t ? `<div class="ruta grande" style="grid-template-columns:${t.map((x) => `minmax(5.5em,${x}fr)`).join(' ')}">${['Inicio', 'Desarrollo', 'Cierre'].map((n, i) => `<span><b>${t[i]} min</b>${n}</span>`).join('')}</div>` : ''}
      <div class="bloques">${r.bloques.map((b) => `<section><div class="bq"><h3>${b.t}${b.extra ? `<small>${b.extra}</small>` : ''}</h3>${b.html}</div><div class="margen">${marca(r, b)}</div></section>`).join('')}</div>
      <div class="hoja-pie"><button type="button" class="b fuerte" data-llevar="${r.n}">${icon('share')}Llevar al aula</button>${r.id === 'quiz' ? '' : `<button type="button" class="b chico" data-acc="simulado" data-t="En la aplicación, acá se abre la vista previa del PDF.">${icon('eye')}Ver el PDF</button>`}<button type="button" class="b chico" data-volver-a="${r.n}">${icon('sliders')}Cambiar el pedido</button></div></article>
      ${aj.length ? `<div class="ajustes"><p>Pedile un ajuste. Cada uno usa saldo de IA.</p><div>${aj.map(([x], i) => `<button type="button" class="b chico" data-ajuste="${i}" data-n="${r.n}">${x}</button>`).join('')}</div></div>` : ''}`;
  }
  /* Lo que ya está en un aula queda dicho en la creación. */
  const enAula = (xs) => `<div class="en-aula">${icon('check')}<div><b>Ya está en el aula</b>${xs.map((x) => `<p>${x.que} en ${FH.lista(x.aulas.map(([n, f]) => f ? `${n} (${f})` : n))}</p>`).join('')}</div></div>`;
  FH.llevado = (r, x) => { r.aulas = [...(r.aulas || []).filter((y) => y.lote !== x.lote), x]; const a = $(`.creacion[data-n="${r.n}"]`); if (!a) return; $('.en-aula', a)?.remove(); $('.hoja-pie', a).insertAdjacentHTML('beforebegin', enAula(r.aulas)); $('[data-llevar]', a).innerHTML = `${icon('share')}Llevar otra vez`; };
  const globo = (id, t) => `<p class="yo una"><b>${icon(FH.H[id].ic)}${FH.H[id].nombre}</b><span>${esc(t)}</span></p>`;
  /* La hoja de la ventana vuela hasta el lugar donde Foxy la va a escribir. */
  function volar(papel, desde, destino) {
    if (!papel || !FH.anima()) return; const b = destino.getBoundingClientRect(); if (!b.width) return;
    const w = el(`<div class="vuela tono-${FH.H[papel.id].tono}" style="left:${desde.left}px;top:${desde.top}px;width:${desde.width}px;height:${desde.height}px"></div>`); w.append(papel.nodo); document.body.append(w); destino.style.opacity = 0;
    const s = b.width / desde.width, x = b.left - desde.left, y = b.top - desde.top;
    w.animate([{ transform: 'none' }, { transform: `translate(${x * .45}px, ${y * .45 - 70}px) scale(${(1 + s) / 2}) rotate(-7deg)`, offset: .5 }, { transform: `translate(${x}px, ${y}px) scale(${s})` }], { duration: 720, easing: 'cubic-bezier(.45,.05,.25,1)' }).onfinish = () => { w.remove(); destino.style.opacity = ''; };
  }
  async function generar(id, v, texto, papel, desde) {
    const yo = ++S.vuelta, h = FH.H[id], copia = structuredClone(v), a = aula(), titulo = FH.tituloDe(copia, a); if (!S.titulo) S.titulo = titulo;
    ocupar(true); const t = turno(globo(id, texto || `${titulo}. ${FH.partes(id, copia, a)[2][1]}`)), n = copia.fuentes.length;
    const m = foxy(`<div class="trabajo tono-${h.tono}"><div class="mesa-hojas hojita" aria-hidden="true" style="margin:0;padding:0">${$('.papel:not(.detras)', el(`<div>${FH.previa(id, copia, a)}</div>`)).outerHTML}</div><div><h3>${h.corto}</h3><ol role="status"><li data-paso-e>Pedido en espera</li></ol><p>${h.baseUnica ? 'Con el material que elegiste.' : n ? `Con ${FH.plural(n, 'material tuyo', 'materiales tuyos')}.` : 'Sin materiales tuyos.'}</p><button type="button" class="b chico" data-acc="detener" style="margin-top:12px">Detener</button></div></div>`, 'piensa'); t.append(m);
    volar(papel, desde, $('.papel', m));
    await pausa(1100); if (yo !== S.vuelta) return; const ol = $('ol', m); ol.firstElementChild.removeAttribute('data-paso-e'); ol.firstElementChild.innerHTML = `${icon('check', 's')}Pedido recibido`; ol.append(el('<li class="cambia"><span class="puntos" aria-hidden="true"><i></i><i></i><i></i></span><b>Foxy está preparándolo</b></li>'));
    await pausa(2300); if (yo !== S.vuelta) return; const c = $('.cuerpo', m); ocupar(false);
    if (FH.fallar) { FH.usarFallo(); m.className = 'msj'; c.innerHTML = `<div class="fallo"><p><b>Foxy no pudo terminar.</b> Tu pedido quedó guardado tal como lo armaste.</p><div class="dos-b"><button type="button" class="b chico" data-abrir="${id}">Revisar el pedido</button><button type="button" class="b fuerte" data-otra="${id}">Volver a intentar</button></div></div>`; return decir('Foxy no pudo terminar.'); }
    const hoja = $('.trabajo', c).getBoundingClientRect(), r = crear(id, copia); c.innerHTML = creacion(r); m.className = 'msj listo'; FH.historial.unshift({ n: Date.now(), dia: 'Hoy', t: r.titulo, id, donde: a ? FH.nombreAula(a) : 'Sin aula' }); saldo(2); decir(`${h.corto} listo.`);
    if (FH.anima()) { const k = $('.creacion', c), q = k.getBoundingClientRect(); k.animate([{ clipPath: `inset(0 ${Math.max(0, q.width - hoja.width)}px ${Math.max(0, q.height - hoja.height)}px 0 round 22px)` }, { clipPath: 'inset(0 0 0 0 round 20px)' }], { duration: 620, easing: LLEGA });
      [...$$('.hoja-cab, .ruta span, .bloques > section, .hoja-pie', k), ...$$('.ajustes', c)].slice(0, 14).forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 140 + i * 70, easing: LLEGA, fill: 'backwards' })); }
    if (id === 'actividad') { await pausa(900); if (yo === S.vuelta && !$('dialog[open]')) FH.abrirLlevar(r); }
  }

  /* La conversación se guarda en Historial, a la vista. */
  async function nueva() {
    const d = $('.hilo-in'), b = $('[data-p="historial"]'); if ($('.turno', d) && FH.anima()) { S.vuelta++; const x = $('.hilo').getBoundingClientRect(), q = b.getBoundingClientRect(), r = d.getBoundingClientRect(); d.style.transformOrigin = `50% ${x.top - r.top}px`; const an = d.animate([{ opacity: 1 }, { opacity: 0, transform: `translate(${q.left + q.width / 2 - (r.left + r.width / 2)}px, ${q.top - x.top}px) scale(.08)` }], { duration: 380, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }); await an.finished; an.cancel(); b.animate([{ transform: 'none' }, { transform: 'scale(1.13)', background: '#FFE9DA' }, { transform: 'none' }], 380); }
    inicio();
  }

  /* ---------- Ventana ---------- */
  let desdeId = null;
  FH.cerrar = () => { const v = $('#ventana'); if (v.open) v.close(); };
  const abrir = (id, parte = 0) => { desdeId = document.activeElement?.closest('.menu') ? 'menu' : document.activeElement?.dataset?.abrir; FH.menu(false); FH.cerrarPanel(); const v = $('#ventana'); v.innerHTML = FH.ventana(id, S.ctx); if (!v.open) v.showModal(); if (parte) FH.irParte($('form', v), parte); $$('textarea', v).forEach(FH.crecer); const t = $('#v-titulo', v); t.tabIndex = -1; t.focus({ preventScroll: true }); };
  $('#ventana').addEventListener('close', () => { if (/#\/(ventana|llevar)/.test(location.hash)) history.replaceState(null, '', '#/'); const x = desdeId === 'menu' ? $('[data-acc="menu"]') : desdeId && $(`.foxy [data-abrir="${desdeId}"]`); (x || $('[name="msj"]')).focus({ preventScroll: true }); desdeId = null; });

  function ruta() {
    const [, r, id, n] = location.hash.split('/'); FH.cerrarPanel();
    if (r === 'ventana' && FH.H[id]) { if (!$('.hilo-in').firstChild) inicio(); return abrir(id, Math.min(2, Math.max(0, (+n || 1) - 1))); }
    if ((r === 'creacion' || r === 'llevar') && FH.H[id]) {
      FH.cerrar(); S.vuelta++; S.res = {}; ocupar(false); const x = crear(id, FH.valores(id, S.ctx)); S.titulo = x.titulo; medir(); $('.hilo-in').innerHTML = `<section class="turno">${globo(id, x.titulo)}</section>`; $('.turno').append(foxy(creacion(x))); $('.hilo').scrollTop = 0;
      if (r === 'llevar') FH.abrirLlevar(x, Math.min(2, Math.max(0, (+n || 1) - 1))); return;
    }
    FH.cerrar(); if (r === 'guia') { if (!$('.hilo-in').firstChild) inicio(); return FH.panel('guia'); } inicio();
  }
  const ir = (h) => { FH.cerrarPanel(); FH.menu(false); if (location.hash === h) ruta(); else location.hash = h; };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, f = b.closest('form.v');
    if (d.ir) return ir(d.ir);
    if (d.abrir) return abrir(d.abrir);
    if (d.p) return d.p === 'cerrar' ? FH.cerrarPanel() : FH.panel(d.p);
    if (d.pregunta || d.charla || d.otraVersion) { const q = d.pregunta || d.charla || d.otraVersion; if (d.charla) { FH.cerrarPanel(); inicio(); S.titulo = q; } if (S.ocupado) return FH.aviso('Foxy está terminando el pedido anterior.'); return preguntar(q, d.pregunta ? b.getBoundingClientRect() : null); }
    if (d.demo) { FH.cerrarPanel(); return abrir(d.demo); }
    if (d.cita !== undefined) { const c = b.nextElementSibling; c.hidden = !c.hidden; return b.setAttribute('aria-expanded', !c.hidden); }
    if (d.llevar) { desdeId = null; return FH.abrirLlevar(S.res[d.llevar]); }
    if (d.volverA) { const r = S.res[d.volverA]; Object.assign(FH.valores(r.id, S.ctx), structuredClone(r.v)); return abrir(r.id); }
    if (d.ajuste || d.otra) { if (S.ocupado) return FH.aviso('Foxy está terminando el pedido anterior.'); if (d.otra) return generar(d.otra, FH.valores(d.otra, S.ctx)); const r = S.res[d.n], [t, c] = ajustes[r.id](r.v).filter(Boolean)[+d.ajuste]; return generar(r.id, { ...structuredClone(r.v), ...c }, t); }
    if (d.acc === 'cerrar') return FH.cerrar();
    if (f?.classList.contains('llevar')) return FH.llevar.clic(b);
    if (f) {
      const v = FH.valores(f.dataset.id, f.dataset.ctx), a = FH.aula(f.dataset.ctx), aca = +$('[data-parte][aria-current]', f)?.dataset.parte;
      if (d.parte) return FH.irParte(f, +d.parte); if (d.seguir !== undefined) return FH.irParte(f, aca + 1, true); if (d.atras !== undefined) return FH.irParte(f, aca - 1, true);
      if (d.unidad) { v.unidad = d.unidad; FH.repintar(f, ['temas']); if (FH.anima()) $$('.parada', f).forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 35, easing: LLEGA, fill: 'backwards' })); return; }
      if (d.min || d.paso) { const x = $(`[name="${d.de || d.paso}"]`, f); x.value = d.min || +x.value + d.d * (+x.step || 1); FH.cambio(f, x); x.value = v[x.name]; return; }
      if (d.acc === 'sumar-archivo') {
        const m = { id: `p${v.propios.length + 1}-${Date.now()}`, nombre: ['Apunte propio de ecuaciones', 'Evaluación del año pasado', 'Capítulo escaneado'][v.propios.length], tipo: 'PDF', largo: '4 hojas', temas: [], cita: '', propio: true, subiendo: true };
        v.propios.push(m); FH.repintar(f, ['fuentes']);
        return setTimeout(() => { m.subiendo = false; if (FH.H[f.dataset.id].baseUnica) v.base = m.id; else if (v.fuentes.length < 6) v.sumadas.push(m.id); FH.recalcular(v, a); if (f.isConnected) FH.repintar(f, ['fuentes']); }, FH.espera(1300));
      }
    }
    if (d.acc === 'menu') return FH.menu($('#menu').hidden);
    if (d.acc === 'nueva') { if (location.hash.length > 2) history.replaceState(null, '', '#/'); return nueva(); }
    if (d.acc === 'detener') { S.vuelta++; const m = b.closest('.msj'); m.className = 'msj'; $('.cuerpo', m).innerHTML = detenida(); ocupar(false); $('[name="msj"]').focus(); return decir('Respuesta detenida.'); }
    if (d.acc === 'copiar') { const listo = () => { b.classList.add('ok'); b.innerHTML = `${icon('check')}Copiado`; setTimeout(() => { b.classList.remove('ok'); b.innerHTML = `${icon('copy')}Copiar`; }, 1800); }; return navigator.clipboard.writeText($('.texto-foxy', b.closest('.cuerpo')).innerText).then(listo, () => FH.aviso('El navegador no dejó copiar el texto.')); }
    if (d.acc === 'preguntar') { FH.menu(false); return $('[name="msj"]').focus(); }
    if (d.acc === 'simulado') return FH.aviso(d.t);
    if (d.acc === 'fallar') { FH.fallar = !FH.fallar; const p = b.closest('[data-maq]'); pieMaqueta(); $('[data-acc="fallar"]', p).focus(); }
  });
  document.addEventListener('change', (e) => {
    const x = e.target, f = x.closest('form.v');
    if (x.name === 'ctx') { S.ctx = x.value; contexto(); inicio(); if (location.hash.length > 2) history.replaceState(null, '', '#/'); if (FH.anima()) $('.ctx').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], 360); return setTimeout(FH.cerrarPanel, FH.espera(260)); }
    if (x.name === 'fuente' && x.closest('#panel')) { FH.enChat = $$('#panel [name="fuente"]:checked').map((y) => y.value); return cuantasFuentes(); }
    if (f?.classList.contains('llevar')) return FH.llevar.cambio(x);
    if (f) { FH.cambio(f, x); if (x.type === 'number') x.value = FH.valores(f.dataset.id, f.dataset.ctx)[x.name]; }
  });
  document.addEventListener('input', (e) => {
    const x = e.target, f = x.closest('form.v'); if (x.tagName === 'TEXTAREA') FH.crecer(x); if (x.name === 'msj') return ocupar(S.ocupado);
    if (f?.classList.contains('llevar')) return FH.llevar.escribir(x);
    if (f && (x.tagName === 'TEXTAREA' || x.name === 'temaLibre')) FH.cambio(f, x);
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target;
    if (f.dataset.redactor !== undefined) { const t = f.msj.value.trim(); if (!t || S.ocupado) return; const o = f.msj.getBoundingClientRect(); f.msj.value = ''; FH.crecer(f.msj); const b = $('.enviar'); b.classList.remove('sale'); void b.offsetWidth; b.classList.add('sale'); return preguntar(t, o); }
    if (f.classList.contains('llevar')) return FH.llevar.enviar();
    if (!FH.revisar(f)) return; if (S.ocupado) return FH.aviso('Foxy está terminando el pedido anterior.');
    const { id, ctx } = f.dataset, p = $('.mesa .papel:not(.detras)', f), q = p.getBoundingClientRect(), nodo = p.cloneNode(true); nodo.style.fontSize = getComputedStyle($('.mesa-hojas', f)).fontSize; FH.cerrar(); generar(id, FH.valores(id, ctx), '', { id, nodo }, q);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.name === 'msj' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); return e.target.form.requestSubmit(); }
    const x = e.target.closest?.('.tirador'), d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (x && d) { e.preventDefault(); FH.mover(x.closest('form'), +x.dataset.tira, +x.getAttribute('aria-valuenow') + d); }
  });
  document.addEventListener('pointerdown', (e) => { const x = e.target.closest('.tirador'); if (!x) return; x.setPointerCapture(e.pointerId); const f = x.closest('form'), q = x.parentNode.getBoundingClientRect(), dur = FH.valores(f.dataset.id, f.dataset.ctx).dur, m = (v) => FH.mover(f, +x.dataset.tira, (v.clientX - q.left) / q.width * dur); x.addEventListener('pointermove', m); x.addEventListener('lostpointercapture', () => x.removeEventListener('pointermove', m), { once: true }); });
  window.addEventListener('hashchange', ruta);
  armazon(); ruta();
})();
