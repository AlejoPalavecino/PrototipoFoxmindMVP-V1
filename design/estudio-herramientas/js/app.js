/* La carpeta de estudio: la pantalla, la conversación con sus animaciones, las direcciones y los eventos.
   #/ , #/ventana/<herramienta>/<parte>, #/creacion/<herramienta>, #/resolver/<herramienta>, #/informe/<herramienta> y #/guia */
(() => {
  const FH = window.FH; const { icon, esc, $, $$, IMG } = FH;
  const S = { vuelta: 0, ocupado: false, titulo: '', sug: true };
  FH.usado = 31; FH.fallar = false; FH.enChat = [];
  FH.anima = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  FH.espera = (ms) => FH.anima() ? ms : Math.min(ms, 350);
  FH.crecer = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + (t.name === 'msj' ? 0 : 4)}px`; };
  FH.aviso = (t) => { const d = document.createElement('div'); d.className = 'aviso'; d.setAttribute('role', 'status'); d.innerHTML = `${icon('info')}<span>${esc(t)}</span>`; ($$('dialog[open]').at(-1) || document.body).append(d); setTimeout(() => d.remove(), 5200); };
  const decir = (FH.decir = (t) => { $('#avisos').textContent = t; });
  const LLEGA = 'cubic-bezier(.2,.8,.2,1)', pausa = (ms) => new Promise((ok) => setTimeout(ok, FH.espera(ms)));
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const usarFallo = () => { FH.fallar = false; pieMaqueta(); }, ocupada = () => FH.aviso('Foxy está terminando el pedido anterior.');

  /* ---------- Pantalla ---------- */
  const lado = () => `<button type="button" data-p="guia">Qué cambia</button><button type="button" data-acc="fallar" aria-pressed="${FH.fallar}">${FH.fallar ? 'El próximo pedido va a fallar' : 'Simular un fallo'}</button><button type="button" data-acc="vaciar" aria-pressed="${FH.sinMateriales}">Carpeta sin materiales</button>`;
  const pieMaqueta = () => $$('[data-maq]').forEach((x) => { x.innerHTML = lado(); });
  const nav = () => `<nav class="nav" aria-label="FoxMind"><div class="logo"><img src="${IMG}foxy-mark-128.webp" alt=""><img src="${IMG}wordmark-crema.svg" alt="FoxMind"></div>
    ${[['search', 'Buscar'], ['home', 'Inicio'], ['layers', 'Mis aulas'], ['calendar', 'Agenda'], ['', 'Mi estudio'], ['bell', 'Notificaciones']].map(([i, t]) => `<span class="nav-i${i ? '' : ' aca'}">${i ? icon(i) : `<i><img src="${IMG}foxy-mark-128.webp" alt=""></i>`}${t}</span>`).join('')}
    <h2>Tus aulas</h2>${[['Matemática', '3.\u2060°\u00a0A', '#FFC94D'], ['Biología', '3.\u2060°\u00a0A', '#7CC4AC'], ['Lengua y Literatura', '3.\u2060°\u00a0A', '#FFAA78']].map(([n, g, c]) => `<span class="nav-a" style="--c:${c}"><span>${n}<small>${g}</small></span></span>`).join('')}
    <div class="maq-lat"><b>Maqueta</b><span data-maq></span></div><div class="nav-s"><span>Saldo de IA</span><span data-usado></span><span class="barra"><i data-ancho></i></span></div><div class="nav-u"><i>MD</i><span>Marina Demo<small>Estudiante</small></span></div></nav>`;
  const armazon = () => { $('#raiz').innerHTML = `<div class="app">${nav()}<main class="foxy"><header class="cab est"><div class="cab-a"><button type="button" class="volver" data-acc="simulado" data-t="En la aplicación, acá volvés a Mi estudio con todas tus carpetas." aria-label="Volver a Mi estudio">${icon('arrowL')}</button><div><h1>${FH.C.nombre}</h1><div class="ctxs" data-ctxs></div></div></div>
      <div class="cab-b"><button type="button" class="b chico" data-acc="menu" aria-expanded="false" aria-controls="menu">${icon('sliders')}Herramientas${icon('chevD')}</button><button type="button" class="b chico" data-p="historial">${icon('clock')}Historial</button><button type="button" class="b chico" data-acc="nueva" aria-label="Nueva conversación">${icon('plus')}Nueva<span class="largo"> conversación</span></button><button type="button" class="b chico solo" data-p="opciones" aria-label="Opciones de la carpeta">${icon('more')}</button></div></header>
    <div id="menu" class="menu" hidden></div><div class="hilo"><div class="hilo-in"></div></div>
    <form class="redactor" data-redactor><div class="caja"><textarea name="msj" rows="1" aria-label="Mensaje para Foxy" placeholder="Preguntale a Foxy o elegí una herramienta"></textarea><div class="fila"><button type="button" class="b" data-p="materiales">${icon('book')}Materiales <b class="n" data-nf></b></button><button type="button" class="saldo" data-p="saldo"><span>Saldo de IA</span><span class="barra" aria-hidden="true"><i data-ancho></i></span><b data-usado></b></button><button class="enviar" aria-label="Enviar mensaje" disabled>${icon('arrowR')}</button></div></div><p class="nota">Foxy puede equivocarse. Compará lo importante con tus materiales.</p><div class="maq-pie" data-maq></div></form></main></div>`;
    pieMaqueta(); saldo(0); FH.elegir([]); new ResizeObserver(medir).observe($('.hilo')); };
  const medir = () => { const h = $('.hilo'), c = getComputedStyle(h); h.style.setProperty('--alto', `${h.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)}px`); };
  FH.cabecera = () => { const n = FH.elegidos.length; const t = !n ? 'Toda la carpeta' : n === 1 ? FH.tema(FH.elegidos[0]) : `${n} temas`; $('[data-ctxs]').innerHTML = `<button type="button" class="ctx" data-p="temas" aria-label="Temas: ${t}"><span>Temas</span><b>${t}</b>${icon('chevD')}</button><button type="button" class="ctx quien" data-p="compartida">${icon(FH.C.compartida ? 'users' : 'lock')}<b>${FH.C.compartida ? 'Compartida' : 'Sólo vos'}</b></button>`; };
  /* Los temas de la conversación también arrancan elegidos en las herramientas. */
  FH.elegidos = [];
  FH.elegir = (xs) => { FH.elegidos = xs; FH.olvidar(); const base = xs.length ? xs : [FH.sugerido]; FH.enChat = FH.materiales().filter((m) => !m.ilegible && !m.subiendo && m.temas.some((t) => base.includes(t))).map((m) => m.id); FH.cabecera(); cuantos(); };
  const cuantos = () => { const n = $('[data-nf]'); n.textContent = FH.enChat.length; n.hidden = !FH.enChat.length; };
  function saldo(mas) { FH.usado += mas; $$('[data-ancho]').forEach((x) => { x.style.width = `${FH.usado}%`; }); $$('[data-usado]').forEach((x) => { x.textContent = x.closest('.nav') ? `${FH.usado} % usado` : `${FH.usado} %`; }); $('.saldo').setAttribute('aria-label', `Saldo de IA: ${FH.usado} % usado`); if (mas && FH.anima()) { const m = el(`<em class="mas" aria-hidden="true">+${mas} %</em>`); $('.saldo').append(m); setTimeout(() => m.remove(), 1600); } }
  FH.gastar = saldo;

  const herr = (id, i) => { const h = FH.H[id]; return `<button type="button" class="herr tono-${h.tono}" style="--i:${i}" data-abrir="${id}"><span class="lam">${FH.dib('h', id)}</span><span><b>${h.nombre}</b><small>${h.sub}</small></span></button>`; };
  const sugerencia = () => { const t = FH.sugerido, e = FH.estado(t); return S.sug && FH.flojo(e) ? `<section class="sugiere" style="--i:1" aria-label="Sugerencia de Foxy"><p><b>${FH.tema(t)}</b><span>${e === 'cuesta' ? 'La última vez te costó. ¿Lo vemos de nuevo, despacio?' : 'Hace un tiempo que no lo practicás. ¿Lo repasamos?'}</span></p><div><button type="button" class="b fuerte" data-abrir="${e === 'cuesta' ? 'entender' : 'practicar'}">Ver este tema</button><button type="button" class="b chico" data-acc="ahora-no">Ahora no</button></div></section>` : ''; };
  const bienvenida = () => { let i = 1; return `<div class="bienv entra"><div class="saludo"><img src="${IMG}foxy-libros.webp" alt=""><div><h2>¿Qué hacemos hoy, Marina?</h2><p>Practicaste ${FH.practicados()} de ${FH.ids.length} temas. Elegí una herramienta o preguntame algo.</p></div></div>${sugerencia()}
    ${FH.grupos.map(([t, ids], g) => `<section class="grupo" style="--i:${g + 1}"><h3>${t}</h3><div class="herrs">${ids.map((id) => herr(id, i++)).join('')}</div></section>`).join('')}
    <div class="sug" style="--i:4"><span>O preguntá:</span>${FH.preguntas3.map((q) => `<button type="button" class="b chico" data-pregunta="${q}">${q}</button>`).join('')}</div>
    <section class="grupo" style="--i:5"><h3>Retomá</h3><div class="retoma">${FH.historial.filter((x) => x.id).slice(0, 3).map(FH.renglon).join('')}</div></section></div>`; };
  const inicio = () => { S.vuelta++; S.titulo = ''; ocupar(false); $('.hilo-in').innerHTML = bienvenida(); $('.hilo').scrollTop = 0; };
  const ocupar = (si) => { S.ocupado = si; const t = $('[name="msj"]'); $('.enviar').disabled = si || !t.value.trim(); };

  /* ---------- Un turno nuevo sube desde el redactor y queda arriba ---------- */
  function turno(yo, origen) {
    const hilo = $('.hilo'), dentro = $('.hilo-in'), vieja = $('.bienv', dentro), antes = dentro.getBoundingClientRect().top;
    if (vieja) { if (FH.anima()) { const c = vieja.cloneNode(true), q = vieja.getBoundingClientRect(), h = hilo.getBoundingClientRect(); c.classList.remove('entra'); c.inert = true; Object.assign(c.style, { position: 'absolute', left: `${q.left - h.left}px`, top: `${q.top - h.top + hilo.scrollTop}px`, width: `${q.width}px`, zIndex: 0, pointerEvents: 'none' }); hilo.append(c); c.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-34px) scale(.985)' }], { duration: 240, fill: 'forwards' }).onfinish = () => c.remove(); } vieja.remove(); hilo.scrollTop = 0; }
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

  /* ---------- Preguntas ---------- */
  async function escribir(caja, bloques, yo) {
    for (const b of bloques) for (const item of Array.isArray(b) ? b : [b]) {
      let p; if (Array.isArray(b)) { const ul = item === b[0] ? caja.appendChild(document.createElement('ul')) : caja.lastElementChild; p = ul.appendChild(document.createElement('li')); } else p = caja.appendChild(document.createElement('p'));
      if (!FH.anima()) { p.textContent = item; continue; }
      const w = item.split(/(?<= )/); for (let i = 0; i < w.length; i += 2) { if (yo !== S.vuelta) return false; const s = document.createElement('span'); s.className = 'pal'; s.textContent = w.slice(i, i + 2).join(''); p.append(s); await pausa(46); }
      await pausa(90);
    }
    $$('p, li', caja).forEach((p) => { p.textContent = p.textContent; }); return true;
  }
  const seApoya = (ids) => { const ms = ids.map((id) => FH.materiales().find((m) => m.id === id)).filter(Boolean); return ms.length ? `<div class="apoya"><p>Se apoyó en</p>${ms.map((m) => `<div><button type="button" class="marca" data-cita aria-expanded="false">${icon('file', 's')}${esc(m.nombre)}</button><div class="cita" hidden><p>«${esc(m.cita)}»</p><small>${m.lugar}</small></div></div>`).join('')}</div>` : ''; };
  const acciones = (q, h = 'entender') => `<div class="acc"><button type="button" class="b" style="--i:0" data-acc="copiar">${icon('copy')}Copiar</button><button type="button" class="b" style="--i:1" data-otra-version="${esc(q)}">${icon('refresh')}Otra versión</button><small style="--i:1">usa saldo</small><button type="button" class="b chico" style="--i:2" data-abrir="${h}">${icon(FH.H[h].ic)}${FH.H[h].nombre}</button></div>`;
  async function preguntar(q, origen) {
    const yo = ++S.vuelta, r = FH.respuestas[q] || FH.respuesta0; if (!S.titulo) { S.titulo = q; FH.historial.unshift({ n: Date.now(), dia: 'Hoy', t: q }); }
    ocupar(true); const t = turno(`<p class="yo">${esc(q)}</p>`, origen); await pausa(330); if (yo !== S.vuelta) return;
    const m = foxy(piensa('Pedido en espera'), 'piensa'); t.append(m); await pausa(650); if (yo !== S.vuelta) return;
    pasoE(m, 'Foxy está preparando la respuesta'); await pausa(1100); if (yo !== S.vuelta) return;
    const c = $('.cuerpo', m); if (FH.fallar) { usarFallo(); m.className = 'msj'; c.innerHTML = `<div class="fallo"><p><b>Foxy no pudo responder.</b> Tu pregunta sigue acá.</p><div class="dos-b"><button type="button" class="b fuerte" data-pregunta="${esc(q)}">Volver a intentar</button></div></div>`; ocupar(false); return decir('Foxy no pudo responder.'); }
    c.innerHTML = '<span class="sr">Foxy:</span><div class="texto-foxy" aria-busy="true"></div>'; const caja = $('.texto-foxy', c);
    if (!await escribir(caja, r.xs, yo)) return; caja.removeAttribute('aria-busy'); m.className = 'msj listo'; c.insertAdjacentHTML('beforeend', seApoya(r.fuentes.filter((f) => FH.enChat.includes(f))) + acciones(q, r.herr)); saldo(1); ocupar(false); decir('Foxy respondió.');
  }

  /* ---------- Herramientas ---------- */
  const globo = (id, t) => `<p class="yo una"><b>${icon(FH.H[id].ic)}${FH.H[id].nombre}</b><span>${esc(t)}</span></p>`;
  /* La hoja vuela: de la ventana al chat para que Foxy la escriba, y de la práctica al chat con el informe. */
  function volar(papel, desde, destino) {
    if (!papel || !desde || !FH.anima()) return; const b = destino.getBoundingClientRect(); if (!b.width) return;
    const w = el(`<div class="vuela tono-${FH.H[papel.id].tono}" style="left:${desde.left}px;top:${desde.top}px;width:${desde.width}px;height:${desde.height}px"></div>`); w.append(papel.nodo); document.body.append(w); destino.style.opacity = 0;
    const s = b.width / desde.width, x = b.left - desde.left, y = b.top - desde.top;
    w.animate([{ transform: 'none' }, { transform: `translate(${x * .45}px, ${y * .45 - 70}px) scale(${(1 + s) / 2}) rotate(-7deg)`, offset: .5 }, { transform: `translate(${x}px, ${y}px) scale(${s})` }], { duration: 720, easing: 'cubic-bezier(.45,.05,.25,1)' }).onfinish = () => { w.remove(); destino.style.opacity = ''; };
  }
  const aparece = (k, mas = []) => { if (FH.anima()) [...$$('.hoja-cab, .bloques > section, .esq-caja, .imagen, .empezar > *, .inf-cab, .inf-hoja, .inf-s, .ses > li, .prueba, .hoja-pie', k), ...mas].slice(0, 16).forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 140 + i * 60, easing: LLEGA, fill: 'backwards' })); };
  async function generar(id, v, texto, papel, desde) {
    const yo = ++S.vuelta, h = FH.H[id], copia = structuredClone(v), titulo = FH.tituloDe(id, copia), n = copia.fuentes.length, usa = h.partes.some(([, cs]) => cs.some((c) => c.k === 'fuentes')); if (!S.titulo) S.titulo = titulo;
    ocupar(true); const t = turno(globo(id, texto || `${titulo}. ${FH.partes(id, copia).at(-1)[1]}`));
    const m = foxy(`<div class="trabajo tono-${h.tono}"><div class="mesa-hojas hojita" aria-hidden="true" style="margin:0;padding:0">${FH.papel(id, copia)}</div><div><h3>${h.corto}</h3><ol role="status"><li data-paso-e>Pedido en espera</li></ol><p>${usa ? `Con ${FH.plural(n, 'material', 'materiales')}.` : id === 'repaso' ? 'Con tus fechas y tus temas.' : 'Con lo que escribiste.'}</p><button type="button" class="b chico" data-acc="detener" style="margin-top:12px">Detener</button></div></div>`, 'piensa'); t.append(m);
    volar(papel, desde, $('.papel', m));
    await pausa(1100); if (yo !== S.vuelta) return; const ol = $('ol', m); ol.firstElementChild.removeAttribute('data-paso-e'); ol.firstElementChild.innerHTML = `${icon('check', 's')}Pedido recibido`; ol.append(el('<li class="cambia"><span class="puntos" aria-hidden="true"><i></i><i></i><i></i></span><b>Foxy está preparándolo</b></li>'));
    await pausa(2300); if (yo !== S.vuelta) return; const c = $('.cuerpo', m); ocupar(false);
    if (FH.fallar) { usarFallo(); m.className = 'msj'; c.innerHTML = `<div class="fallo"><p><b>Foxy no pudo terminar.</b> Tu pedido quedó guardado tal como lo armaste.</p><div class="dos-b"><button type="button" class="b chico" data-abrir="${id}">Revisar el pedido</button><button type="button" class="b fuerte" data-otra="${id}">Volver a intentar</button></div></div>`; return decir('Foxy no pudo terminar.'); }
    const hoja = $('.trabajo', c).getBoundingClientRect(), r = FH.crear(id, copia); c.innerHTML = `<span class="sr">Foxy:</span>${FH.creacion(r)}`; m.className = 'msj listo'; FH.historial.unshift({ n: Date.now(), dia: 'Hoy', t: r.titulo, id, res: r.n }); saldo(2); decir(`${h.corto}: ya está listo.`);
    const k = $('.creacion', c); if (FH.anima()) { const q = k.getBoundingClientRect(); k.animate([{ clipPath: `inset(0 ${Math.max(0, q.width - hoja.width)}px ${Math.max(0, q.height - hoja.height)}px 0 round 22px)` }, { clipPath: 'inset(0 0 0 0 round 20px)' }], { duration: 620, easing: LLEGA }); aparece(k, $$('.ajustes', c)); }
  }
  /* La práctica terminada vuelve al chat: la tarjeta pasa a ser el informe. */
  FH.informar = (r, papel, desde) => {
    let k = FH.repintarCreacion(r); if (!k) { mostrar(r); k = $('.creacion'); } S.sug = FH.sugerido in r.fin.despues ? FH.flojo(FH.estado(FH.sugerido)) : S.sug;
    const x = FH.historial.find((y) => y.res === r.n); if (x) x.e = r.fin.es.every((e) => e === 'bien') ? 'firme' : 'cuesta'; k.closest('.msj').className = 'msj listo';
    $('.hilo').scrollTop = k.closest('.msj').offsetTop + k.closest('.turno').offsetTop - 12; volar(papel, desde, $('.inf-hoja', k)); aparece(k); $('h2', k).tabIndex = -1; $('h2', k).focus({ preventScroll: true });
    if (FH.anima()) $$('.cambios .etq:last-child', k).forEach((e, i) => e.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 900 + i * 120, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }));
  };
  const mostrar = (r) => { medir(); S.titulo = r.titulo; $('.hilo-in').innerHTML = `<section class="turno">${globo(r.id, r.titulo)}</section>`; const m = foxy(FH.creacion(r)); $('.turno').append(m); $('.hilo').scrollTop = 0; };
  /* Respuestas de ejemplo, para mirar un informe sin resolver: acierta casi todo y deja algo para repasar. */
  const responder = (r) => { r.it = { i: 0, porque: {}, duda: new Set([1]), ok: new Set(), r: r.qs.map((q, i) => q.o.length ? (i % 4 === 1 ? [q.o.findIndex((o) => !o[1])] : q.o.map((o, j) => o[1] ? j : -1).filter((j) => j >= 0)) : i % 3 ? 'Reparto el número de afuera, resto en los dos lados y divido. Al final reemplazo x para comprobar.' : 'Divido los dos lados y resto.') }; if (r.qs[0].tipo === 'vf') r.it.porque[0] = 'Porque hago lo mismo de los dos lados.'; };

  /* La conversación se guarda en Historial, a la vista. */
  async function nueva() {
    const d = $('.hilo-in'), b = $('[data-p="historial"]'); if ($('.turno', d) && FH.anima()) { S.vuelta++; const x = $('.hilo').getBoundingClientRect(), q = b.getBoundingClientRect(), r = d.getBoundingClientRect(); d.style.transformOrigin = `50% ${x.top - r.top}px`; const an = d.animate([{ opacity: 1 }, { opacity: 0, transform: `translate(${q.left + q.width / 2 - (r.left + r.width / 2)}px, ${q.top - x.top}px) scale(.08)` }], { duration: 380, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }); await an.finished; an.cancel(); b.animate([{ transform: 'none' }, { transform: 'scale(1.13)', background: '#FFE9DA' }, { transform: 'none' }], 380); }
    inicio();
  }

  /* ---------- Ventana ---------- */
  let desdeId = null;
  FH.cerrar = () => { const v = $('#ventana'); if (v.open) v.close(); };
  const abrir = (id, parte = 0) => { desdeId = document.activeElement?.closest('.menu') ? 'menu' : document.activeElement?.dataset?.abrir; FH.menu(false); FH.cerrarPanel(); const v = $('#ventana'); v.innerHTML = FH.ventana(id); if (!v.open) v.showModal(); if (parte) FH.irParte($('form', v), parte); $$('textarea', v).forEach(FH.crecer); const t = $('#v-titulo', v); t.tabIndex = -1; t.focus({ preventScroll: true }); };
  $('#ventana').addEventListener('close', () => {
    if ($('#ventana').open) return;
    if (/#\/(ventana|resolver)/.test(location.hash)) history.replaceState(null, '', '#/');
    const f = $('#ventana .resolver'); if (f) { const n = +f.dataset.n, r = FH.res[n]; if (r && !r.fin) { FH.repintarCreacion(r); if (r.it && !r.leyendo && FH.respondidas(r)) FH.aviso('Guardamos lo que respondiste. Seguís cuando quieras.'); } $('#ventana').innerHTML = ''; return $(`[data-resolver="${n}"]`)?.focus({ preventScroll: true }); }
    const x = desdeId === 'menu' ? $('[data-acc="menu"]') : desdeId && $(`.foxy [data-abrir="${desdeId}"]`); (x || $('[name="msj"]')).focus({ preventScroll: true }); desdeId = null;
  });
  const conTemas = (id, temas) => { const v = FH.valores(id); v.temas = [...temas]; v.unidad = temas[0].split('.')[0]; v.quitadas = []; FH.recalcular(v); return v; };

  function ruta() {
    const [, r, id, n] = location.hash.split('/'), h = FH.H[id]; FH.cerrarPanel();
    if (r === 'ventana' && h) { if (!$('.hilo-in').firstChild) inicio(); return abrir(id, Math.min(h.partes.length - 1, Math.max(0, (+n || 1) - 1))); }
    if (/^(creacion|resolver|informe)$/.test(r) && h) {
      FH.cerrar(); S.vuelta++; ocupar(false); const x = FH.crear(id, structuredClone(FH.valores(id)));
      if (r === 'informe' && h.resuelve) { responder(x); mostrar(x); return FH.finDeEjemplo(x); }
      mostrar(x); if (r === 'resolver' && h.resuelve) FH.resolver(x); return;
    }
    FH.cerrar(); if (r === 'guia') { if (!$('.hilo-in').firstChild) inicio(); return FH.panel('guia'); } inicio();
  }
  const ir = (h) => { FH.cerrarPanel(); FH.menu(false); if (location.hash === h) ruta(); else location.hash = h; };
  const subir = (listo) => {
    const k = FH.propios.length, m = { id: `n${k + 1}-${Date.now()}`, nombre: ['Apunte de Tomás', 'Guía del año pasado', 'Resumen de la carpeta'][k], tipo: ['Imagen', 'PDF', 'Word'][k], largo: ['2 fotos', '4 hojas', '3 hojas'][k], temas: [], suelto: true, cita: '', propio: true, subiendo: true };
    FH.propios.push(m); listo(m, false); setTimeout(() => { m.subiendo = false; listo(m, true); }, FH.espera(1400));
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, f = b.closest('form.v'), r = FH.res[d.n];
    if (f?.classList.contains('resolver')) { if (d.acc === 'cerrar') return FH.cerrar(); return FH.practica.clic(b); }
    if (d.ir) return ir(d.ir);
    if (d.abrir) return abrir(d.abrir);
    if (d.p) return d.p === 'cerrar' ? FH.cerrarPanel() : FH.panel(d.p);
    if (d.pregunta || d.charla || d.otraVersion) { const q = d.pregunta || d.charla || d.otraVersion, o = d.pregunta ? b.getBoundingClientRect() : null; if (d.charla) { FH.cerrarPanel(); inicio(); S.titulo = q; } if (S.ocupado) return ocupada(); return preguntar(q, o); }
    if (d.abreH || d.h === 'otra') { const x = FH.historial.find((y) => y.n === +(d.abreH || d.n)); FH.cerrarPanel(); if (d.h === 'otra') return abrir(x.id); FH.cerrar(); S.vuelta++; ocupar(false); const y = FH.res[x.res] || FH.crear(x.id, structuredClone(FH.valores(x.id))); x.res = y.n; if (x.e && !y.fin) { responder(y); mostrar(y); return FH.finDeEjemplo(y); } return mostrar(y); }
    if (d.cita !== undefined) { const c = b.nextElementSibling; c.hidden = !c.hidden; return b.setAttribute('aria-expanded', !c.hidden); }
    if (d.resolver) { if (S.ocupado) return ocupada(); return FH.resolver(FH.res[d.resolver]); }
    if (d.prueba) { r.prueba = +d.prueba; FH.pintarPrueba(r); return $(`[data-prueba="${d.prueba}"][data-n="${r.n}"]`).focus(); }
    if (d.ver) { r.fin.ver = d.ver; const a = b.closest('.creacion'); $$('[data-ver]', a).forEach((x) => x.setAttribute('aria-pressed', x === b)); $('[data-lista-inf]', a).innerHTML = FH.listaInforme(r); return; }
    if (d.seguirCon) { conTemas(d.seguirCon, d.temas.split(',')); if (d.seguirCon === 'practicar' && r.qs) Object.assign(FH.valores('practicar'), { cantidad: r.v.cantidad, tipos: [...r.v.tipos], dif: r.v.dif }); return abrir(d.seguirCon); }
    if (d.apunte) { const x = FH.res[d.apunte]; x.guardado = true; b.disabled = true; b.innerHTML = `${icon('check')}Guardado como apunte`; FH.historial.unshift({ n: Date.now(), dia: 'Hoy', t: x.titulo, id: 'apunte' }); return FH.aviso('Lo guardamos como apunte. No usó saldo.'); }
    if (d.agenda) { const x = FH.res[d.agenda]; x.agenda = true; FH.repintarCreacion(x); $(`.creacion[data-n="${x.n}"] .hoja-pie .b`).focus({ preventScroll: true }); return decir('Las sesiones ya están en tu agenda.'); }
    if (d.volverA) { const x = FH.res[d.volverA]; Object.assign(FH.valores(x.id), structuredClone(x.v)); return abrir(x.id); }
    if (d.ajuste || d.otra) { if (S.ocupado) return ocupada(); if (d.otra) return generar(d.otra, FH.valores(d.otra)); const [t, c] = FH.ajustesDe(r)[+d.ajuste]; return generar(r.id, { ...structuredClone(r.v), ...c }, t); }
    if (d.toda !== undefined) { FH.elegir([]); return FH.repintarPanel('[data-toda]'); }
    if (d.acc === 'cerrar') return FH.cerrar();
    if (d.acc === 'sumar-archivo' && !f) return subir((m, ya) => { if (ya) FH.enChat.push(m.id); cuantos(); if ($('[data-panel="materiales"]')) FH.repintarPanel('.sumar'); });
    if (f) {
      const v = FH.valores(f.dataset.id), aca = +$('[data-parte][aria-current]', f)?.dataset.parte;
      if (d.parte) return FH.irParte(f, +d.parte); if (d.seguir !== undefined) return FH.irParte(f, aca + 1, true); if (d.atras !== undefined && !d.acc) return FH.irParte(f, aca - 1, true);
      if (d.unidad) { v.unidad = d.unidad; FH.repintar(f, ['temas']); if (FH.anima()) $$('.parada', f).forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 35, easing: LLEGA, fill: 'backwards' })); return; }
      if (d.paso) { const x = $(`[name="${d.paso}"]`, f); x.value = +x.value + +d.d; FH.cambio(f, x); x.value = v[x.name]; return; }
      if (d.idea) { const x = $('textarea[name="nota"]', f); x.value = d.idea; FH.crecer(x); return FH.cambio(f, x); }
      if (d.fija) { v.fija = d.fija; v.mes = v[d.fija].slice(0, 7); return FH.repintar(f, []); }
      if (d.dia) return FH.elegirDia(f, d.dia);
      if (d.mes) { const [y, m] = v.mes.split('-').map(Number); v.mes = FH.iso(new Date(y, m - 1 + +d.mes, 1, 12)).slice(0, 7); return FH.repintar(f, []); }
      if (d.acc === 'flojos') { v.temas = FH.ids.filter((t) => FH.flojo(FH.estado(t))); v.unidad = v.temas[0].split('.')[0]; FH.recalcular(v); return FH.repintar(f, ['temas', 'fuentes']); }
      if (d.acc === 'sumar-archivo') return subir((m, ya) => { if (ya) v.sumadas.push(m.id); FH.recalcular(v); if (f.isConnected) { if (ya) $('[data-campo="fuentes"] .falta', f).hidden = true; FH.repintar(f, ['fuentes']); } });
    }
    if (d.acc === 'menu') return FH.menu($('#menu').hidden);
    if (d.acc === 'nueva') { if (location.hash.length > 2) history.replaceState(null, '', '#/'); return nueva(); }
    if (d.acc === 'ahora-no') { S.sug = false; b.closest('.sugiere').remove(); $('.herr').focus({ preventScroll: true }); return decir('Listo, no te lo sugiero más por ahora.'); }
    if (d.acc === 'detener') { S.vuelta++; const m = b.closest('.msj'); m.className = 'msj'; $('.cuerpo', m).innerHTML = '<div class="texto-foxy"><p>Detuviste a Foxy. Podés pedir otra cosa cuando quieras.</p></div>'; ocupar(false); $('[name="msj"]').focus(); return decir('Detenido.'); }
    if (d.acc === 'copiar') { const listo = () => { b.classList.add('ok'); b.innerHTML = `${icon('check')}Copiado`; setTimeout(() => { b.classList.remove('ok'); b.innerHTML = `${icon('copy')}Copiar`; }, 1800); }; return navigator.clipboard.writeText($('.texto-foxy', b.closest('.cuerpo')).innerText).then(listo, () => FH.aviso('El navegador no dejó copiar el texto.')); }
    if (d.acc === 'simulado') return FH.aviso(d.t);
    if (d.acc === 'fallar' || d.acc === 'vaciar') { const p = b.closest('[data-maq]'); if (d.acc === 'fallar') FH.fallar = !FH.fallar; else { FH.sinMateriales = !FH.sinMateriales; FH.elegir(FH.elegidos); } pieMaqueta(); $(`[data-acc="${d.acc}"]`, p).focus(); }
  });
  document.addEventListener('change', (e) => {
    const x = e.target, f = x.closest('form.v');
    if (x.name === 'ctx') { FH.elegir(FH.ids.filter((t) => t === x.value ? x.checked : FH.elegidos.includes(t))); return FH.repintarPanel(`[name="ctx"][value="${x.value}"]`); }
    if (x.name === 'ses') { const r = FH.res[x.dataset.n]; r.van[x.checked ? 'add' : 'delete'](+x.value); FH.repintarCreacion(r); return $(`.creacion[data-n="${r.n}"] [name="ses"][value="${x.value}"]`).focus({ preventScroll: true }); }
    if (x.name === 'fuente' && x.closest('#panel')) { FH.enChat = $$('#panel [name="fuente"]:checked').map((y) => y.value); return cuantos(); }
    if (f?.classList.contains('resolver')) return x.tagName === 'TEXTAREA' ? null : FH.practica.cambio(x);
    if (f && x.tagName !== 'TEXTAREA') { FH.cambio(f, x); if (x.type === 'number') x.value = FH.valores(f.dataset.id)[x.name]; }
  });
  document.addEventListener('input', (e) => {
    const x = e.target, f = x.closest('form.v'); if (x.tagName === 'TEXTAREA') FH.crecer(x); if (x.name === 'msj') return ocupar(S.ocupado);
    if (f?.classList.contains('resolver')) return x.tagName === 'TEXTAREA' ? FH.practica.cambio(x) : null;
    if (f && (x.tagName === 'TEXTAREA' || x.classList.contains('linea'))) FH.cambio(f, x);
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target;
    if (f.dataset.redactor !== undefined) { const t = f.msj.value.trim(); if (!t || S.ocupado) return; const o = f.msj.getBoundingClientRect(); f.msj.value = ''; FH.crecer(f.msj); const b = $('.enviar'); b.classList.remove('sale'); void b.offsetWidth; b.classList.add('sale'); return preguntar(t, o); }
    if (f.classList.contains('resolver')) return FH.practica.enviar();
    if (!FH.revisar(f)) return; if (S.ocupado) return ocupada();
    const { id } = f.dataset, p = $('.mesa .papel:not(.detras)', f), q = p.getBoundingClientRect(), nodo = p.cloneNode(true); nodo.style.fontSize = getComputedStyle($('.mesa-hojas', f)).fontSize; FH.cerrar(); generar(id, FH.valores(id), '', { id, nodo }, q);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.name === 'msj' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); return e.target.form.requestSubmit(); }
    const x = e.target.closest?.('[data-dia]'), k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!x || !k) return; e.preventDefault();
    const f = x.closest('form'), s = FH.en(k, x.dataset.dia), v = FH.valores(f.dataset.id); if (s.slice(0, 7) !== v.mes) { v.mes = s.slice(0, 7); FH.repintar(f, []); } $(`[data-dia="${s}"]:not(:disabled)`, f)?.focus();
  });
  window.addEventListener('hashchange', ruta);
  armazon(); ruta();
})();
