/* Estado, router por hash, navegación, barra de la maqueta, buscador y cuota. */
(() => {
  const { icon, esc, $, $$ } = FM; const D = window.FM_DATA;
  const guardado = (() => { try { return JSON.parse(localStorage.getItem('fm-rediseno') || '{}'); } catch { return {}; } })();
  const S = (FM.S = { rol: guardado.rol || 'docente', estrecha: false, titulos: guardado.titulos || 'nunito', leidas: new Set(), aulasNuevas: [], carpetasNuevas: [], primeraVez: false, evColores: guardado.evColores || { docente: {}, estudiante: {} } });
  const persistir = () => { try { localStorage.setItem('fm-rediseno', JSON.stringify({ rol: S.rol, titulos: S.titulos, evColores: S.evColores })); } catch { /* sin almacenamiento */ } };
  /* Con una cuenta recién creada, la persona es quien se registró, no el personaje de ejemplo. */
  FM.yo = () => (S.cuenta ? { ...D[S.rol], ...S.cuenta } : D[S.rol]);
  /* Personajes de ejemplo: las aulas armadas. Cuenta recién creada (S.cuenta): sólo las que creó o a las que se sumó. */
  FM.aulasMias = () => Object.values(D.aulas).filter((a) => (S.rol === 'docente' ? (S.cuenta ? a.deCuenta : !a.ajena && !a.deCuenta) : !S.cuenta || a.sumada));
  /* Un evento de agenda se ve si es propio de quien mira o si su actividad sigue publicada en una de sus aulas. */
  /* Diciembre de 2026 empieza un martes: 0 es lunes. Un evento puede repetirse (rep) y entonces ocurre en varios días. */
  FM.dow = (d) => ((d % 7) + 7) % 7;
  /* Tipos de evento y colores: cada tipo trae un color, la persona lo puede cambiar, y un evento puede llevar el suyo. */
  FM.EV_COLORES = [['azul', 'Azul'], ['verde', 'Verde'], ['naranja', 'Naranja'], ['ambar', 'Ámbar'], ['rojo', 'Rojo'], ['rosa', 'Rosa'], ['violeta', 'Violeta'], ['gris', 'Gris']];
  FM.EV_TIPOS = { clase: ['Clase', 'azul'], reunion: ['Reunión', 'violeta'], tarea: ['Tarea', 'verde'], examen: ['Evaluación', 'rojo'], estudio: ['Estudio', 'rosa'], recordatorio: ['Recordatorio', 'ambar'], plazo: ['Cierre de actividad', 'naranja'], otro: ['Otro', 'gris'] };
  FM.evCat = (a) => a.cat || (FM.EV_TIPOS[a.tipo] ? a.tipo : 'otro');
  FM.colorTipo = (c) => S.evColores[S.rol][c] || FM.EV_TIPOS[c][1];
  FM.evCls = (a) => `c-${a.color || FM.colorTipo(FM.evCat(a))}`;
  FM.guardarColores = () => persistir();
  FM.ocurre = (a, d) => { const r = a.rep; if (!r) return a.dia === d; if (d < a.dia || (r.hasta && d > r.hasta)) return false;
    return r.tipo === 'dia' ? true : r.tipo === 'habiles' ? FM.dow(d) < 5 : r.tipo === 'semana' ? FM.dow(d) === FM.dow(a.dia) : r.tipo === 'custom' ? r.dias.includes(FM.dow(d)) : d === a.dia; };
  const orden = (a, b) => (b.todoDia ? 1 : 0) - (a.todoDia ? 1 : 0) || a.h.localeCompare(b.h);
  FM.agendaDia = (d) => D.agenda.filter((a) => FM.evVisible(a) && FM.ocurre(a, d)).sort(orden);
  FM.agendaProx = (desde, n, filtro = () => true) => { const xs = []; for (let d = desde; d <= 31 && xs.length < n; d++) FM.agendaDia(d).filter(filtro).forEach((a) => xs.length < n && xs.push({ ...a, dia: d })); return xs; };
  FM.evVisible = (a) => { if (a.mio) return (a.de || S.rol) === S.rol && !!a.deCuenta === !!S.cuenta; if (S.cuenta) return false; if (a.act && D.actividades.find((y) => y.id === a.act)?.estado !== 'Publicada') return false; return S.rol === 'docente' ? true : a.tipo === 'plazo'; };
  /* Volver: un botón con flecha y destino escrito, en lugar de una ruta que hay que saber leer. */
  FM.volver = (href, a) => `<a class="btn ch volver" href="${href}">${FM.icon('arrowL', 's')}Volver a ${a}</a>`;
  FM.carpetasMias = () => (S.cuenta ? D.carpetas.filter((c) => c.nueva) : D.carpetas);
  /* Navega en el acto: lo que se abra después (un aviso, una ventana) no lo cierra el cambio de ruta. */
  let yaPintada = '';
  FM.go = (h) => { if (location.hash !== h) { FM.cerrarTodo(); yaPintada = h; location.hash = h; } render(); };

  const rutas = [];
  FM.ruta = (patron, fn, rol) => rutas.push({ re: new RegExp(`^${patron}$`), fn, rol });

  /* ---------- Cuota de IA: un solo límite, mensual, en porcentaje ---------- */
  FM.cuotaClase = (p) => (p >= 100 ? 'tope' : p >= 80 ? 'alta' : '');
  FM.actions.cuota = () => {
    const c = D.cuota[S.rol], queda = 100 - c.usado;
    FM.panel({
      title: 'Tu saldo de IA', sub: `Se renueva el ${c.renueva}. No hay tope por día: usalo cuando lo necesites.`,
      body: `<div><div class="cuota-gr"><b class="num">${c.usado} %</b><span class="sub">usado este mes</span></div>
          <div class="barra gruesa cuota ${FM.cuotaClase(c.usado)}" style="margin-top:12px" role="progressbar" aria-valuenow="${c.usado}" aria-valuemin="0" aria-valuemax="100" aria-label="Saldo de IA usado"><i style="width:${c.usado}%"></i></div>
          <p class="tenue" style="margin-top:8px">${queda <= 0 ? 'No te queda saldo este mes. Foxy vuelve a responder cuando se renueve.' : queda <= 20 ? `Te queda el ${queda} %. Conviene guardarlo para lo más importante.` : `Te queda el ${queda} %. A este ritmo te alcanza para todo el mes.`}</p></div>
        <section><h3 style="margin-bottom:6px">En qué lo usaste</h3>
          ${c.usos.map(([n, d, p]) => `<div class="uso"><div><strong>${esc(n)}</strong><small>${esc(d)}</small></div><div class="barra"><i style="width:${(p / c.usado) * 100}%"></i></div><b class="num">${p} %</b></div>`).join('')}</section>
        <div class="pozo"><h4>Qué pasa si llegás al 100 %</h4><p class="tenue" style="margin-top:4px">Foxy deja de responder hasta la renovación. Tus aulas, materiales y actividades siguen funcionando igual. Te avisamos al llegar al 80 %.</p></div>
        <div class="fila envuelve"><span class="tenue">Probar el aviso:</span><button class="btn ch" data-act="demo-cuota" data-p="82">Al 82 %</button><button class="btn ch" data-act="demo-cuota" data-p="100">Al 100 %</button><button class="btn ch plano" data-act="demo-cuota" data-p="${S.rol === 'docente' ? 18 : 31}">Restablecer</button></div>`,
    });
  };
  FM.actions['demo-cuota'] = (b) => {
    const p = Number(b.dataset.p); D.cuota[S.rol].usado = p; FM.cerrarCapa(); render();
    if (p >= 100) FM.alerta({ img: 'unavailable-320.webp', title: 'Usaste todo tu saldo de IA de este mes', text: `Foxy vuelve a responder el ${D.cuota[S.rol].renueva}. Mientras tanto podés seguir con tus aulas, materiales y actividades.`, actions: [{ label: 'Entendido', primary: true }, { label: 'Ver en qué lo usé', fn: FM.actions.cuota }] });
    else if (p >= 80) FM.toast({ type: 'info', title: `Ya usaste el ${p} % de tu saldo de IA`, text: `Se renueva el ${D.cuota[S.rol].renueva}.`, action: { label: 'Ver detalle', fn: FM.actions.cuota } });
  };

  /* ---------- Buscador global ---------- */
  const indice = () => {
    const r = [];
    FM.aulasMias().forEach((a) => {
      r.push({ g: 'Aulas', t: a.nombre, s: a.grupo, i: 'layers', h: `#/aula/${a.id}/plan` });
      a.plan.forEach((u, ui) => u.temas.forEach((t, ti) => r.push({ g: 'Temas', t, s: `${a.nombre} · Unidad ${ui + 1}`, i: 'book', h: `#/aula/${a.id}/plan/${ui}-${ti}` })));
    });
    D.actividades.filter((x) => S.rol === 'docente' || x.estado === 'Publicada').forEach((x) => r.push({ g: 'Actividades', t: x.titulo, s: `${x.tipo} · ${D.aulas[x.aula].grupo}`, i: 'edit', h: `#/actividad/${x.id}` }));
    D.materiales.forEach((m) => r.push({ g: 'Materiales', t: m.nombre, s: D.aulas[m.aula].nombre, i: 'file', h: `#/aula/${m.aula}/biblioteca` }));
    if (S.rol === 'docente') D.estudiantes.forEach((e) => r.push({ g: 'Estudiantes', t: e.nombre, s: '3.°A', i: 'user', h: `#/aula/mat/estudiantes/${e.id}` }));
    else FM.carpetasMias().forEach((c) => r.push({ g: 'Carpetas de estudio', t: c.nombre, s: c.materia, i: 'folder', h: `#/carpeta/${c.id}` }));
    return r;
  };
  const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  FM.actions.buscar = () => {
    if ($('.paleta')) return;
    const todo = indice();
    const capa = FM.cruda(`<div class="paleta"><div class="caja">${icon('search')}<input type="text" placeholder="Buscá un aula, tema, material o actividad" aria-label="Buscar en FoxMind" autofocus><kbd>Esc</kbd></div><div class="res" role="listbox"></div>
      <div class="pie"><span><kbd>↑</kbd> <kbd>↓</kbd> para moverte</span><span><kbd>Enter</kbd> para abrir</span></div></div>`);
    const inp = $('input', capa.caja), res = $('.res', capa.caja); let act = 0, vis = [];
    const pinta = () => {
      const q = sinTildes(inp.value.trim());
      vis = q ? todo.filter((x) => sinTildes(x.t + ' ' + x.s).includes(q)).slice(0, 24) : todo.filter((x) => x.g !== 'Temas').slice(0, 9);
      act = Math.min(act, Math.max(vis.length - 1, 0));
      if (!vis.length) { res.innerHTML = `<div class="vacio" style="padding:18px"><img src="${FM.img('empty-320.webp')}" alt="" aria-hidden="true"><div><h3>No encontramos «${esc(inp.value)}»</h3><p>Probá con otra palabra o con menos letras. Buscamos en tus aulas, temas, materiales y actividades.</p></div></div>`; return; }
      let g = ''; const marca = (t) => { if (!q) return esc(t); const i = sinTildes(t).indexOf(q); return i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; };
      res.innerHTML = (q ? '' : '<div class="grupo">Para ir rápido</div>') + vis.map((x, i) => `${q && x.g !== g ? `<div class="grupo">${(g = x.g)}</div>` : ''}<button class="op ${i === act ? 'activa' : ''}" role="option" data-i="${i}">${icon(x.i)}<span class="corta">${marca(x.t)}</span><small>${esc(q ? x.s : `${x.g} · ${x.s}`)}</small></button>`).join('');
      $('.op.activa', res)?.scrollIntoView({ block: 'nearest' });
    };
    const abrir = (i) => { const x = vis[i]; if (!x) return; capa.close(); FM.go(x.h); };
    inp.addEventListener('input', () => { act = 0; pinta(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); act = Math.min(act + 1, vis.length - 1); pinta(); } else if (e.key === 'ArrowUp') { e.preventDefault(); act = Math.max(act - 1, 0); pinta(); } else if (e.key === 'Enter') abrir(act); });
    res.addEventListener('click', (e) => { const o = e.target.closest('.op'); if (o) abrir(Number(o.dataset.i)); });
    res.addEventListener('mousemove', (e) => { const o = e.target.closest('.op'); if (o && Number(o.dataset.i) !== act) { act = Number(o.dataset.i); $$('.op', res).forEach((x, i) => x.classList.toggle('activa', i === act)); } });
    pinta();
  };

  /* ---------- Navegación ---------- */
  const items = () => S.rol === 'docente'
    ? [['inicio', 'Inicio', 'home'], ['aulas', 'Mis aulas', 'layers'], ['agenda', 'Agenda', 'calendar'], ['foxy', 'Foxy AI', 'foxy'], ['notificaciones', 'Notificaciones', 'bell']]
    : [['inicio', 'Inicio', 'home'], ['aulas', 'Mis aulas', 'layers'], ['estudio', 'Mi estudio', 'folder'], ['agenda', 'Agenda', 'calendar'], ['notificaciones', 'Notificaciones', 'bell']];
  /* Una cuenta recién creada no hereda los avisos de la persona de ejemplo */
  const BIENVENIDA = { id: 'bienvenida', t: 'Tu cuenta ya está lista', d: 'Acá vas a ver las entregas, las devoluciones y las invitaciones nuevas.', cuando: 'Recién', nueva: true, icon: 'check', ir: '#/inicio' };
  FM.notisMias = () => (S.cuenta ? [BIENVENIDA] : D.notis[S.rol]);
  const sinLeer = () => FM.notisMias().filter((n) => n.nueva && !S.leidas.has(n.id)).length;
  function nav(activo, aulaAct) {
    const yo = FM.yo(), c = D.cuota[S.rol], n = sinLeer();
    return `<nav class="nav" aria-label="Principal">
      <div class="nav-marca"><img class="cara" src="${FM.img('foxy-mark-128.webp')}" alt=""><img class="wm" src="${FM.img('wordmark-crema.svg')}" alt="FoxMind">
        <button class="plegar" data-act="plegar" aria-label="${S.estrecha ? 'Expandir menú' : 'Contraer menú'}">${icon(S.estrecha ? 'chevR' : 'chevL', 's')}</button></div>
      <button class="nav-buscar" data-act="buscar">${icon('search', 's')}<span class="txt">Buscar</span><kbd>Ctrl K</kbd></button>
      <ul>${items().map(([id, l, ic]) => `<li><a class="nav-item" href="#/${id}" ${activo === id ? 'aria-current="page"' : ''} title="${l}">
        <span class="parada">${ic === 'foxy' ? `<img src="${FM.img('foxy-mark-128.webp')}" alt="">` : icon(ic)}</span><span class="txt">${l}</span>${id === 'notificaciones' && n ? `<span class="cuenta" aria-label="${n} sin leer">${n}</span>` : ''}</a></li>`).join('')}</ul>
      <p class="nav-tit">Tus aulas</p>
      <ul style="margin-top:0">${FM.aulasMias().map((a) => `<li><a class="nav-aula" href="#/aula/${a.id}/plan" ${aulaAct === a.id ? 'aria-current="page"' : ''} title="${esc(a.nombre)}"><i style="background:${a.color}"></i><span>${esc(a.nombre)}<br><small style="opacity:.7;font-weight:700">${esc(a.grupo)}</small></span></a></li>`).join('')}</ul>
      <div class="nav-pie">
        <button class="nav-cuota" data-act="cuota" title="Saldo de IA: ${c.usado} % usado"><span class="fila sep txt"><span>Saldo de IA</span><span class="num">${c.usado} % usado</span></span>
          <div class="barra cuota ${FM.cuotaClase(c.usado)}"><i style="width:${c.usado}%"></i></div></button>
        <a class="nav-yo" href="#/perfil" title="Tu perfil"><span class="av">${yo.ini}</span><span class="txt">${esc(yo.nombre)}<small>${yo.rol}</small></span></a>
      </div></nav>`;
  }
  FM.actions.plegar = () => { S.estrecha = !S.estrecha; render(); };
  FM.actions['abrir-nav'] = () => $('.app').classList.toggle('nav-abierta');

  /* ---------- Barra de la maqueta ---------- */
  function barra() {
    let b = $('.maq'); if (!b) { b = document.createElement('div'); b.className = 'maq'; b.setAttribute('aria-label', 'Controles de la maqueta'); document.body.appendChild(b); }
    const enAcceso = /^#\/(acceso|registro|verificar|bienvenida)/.test(location.hash);
    b.innerHTML = `<span class="rot">Vista ilustrativa · datos ficticios</span>
      <button data-act="rol" data-rol="docente" aria-pressed="${!enAcceso && S.rol === 'docente'}">Docente</button>
      <button data-act="rol" data-rol="estudiante" aria-pressed="${!enAcceso && S.rol === 'estudiante'}">Estudiante</button>
      <button data-act="ir" data-h="#/acceso" aria-pressed="${enAcceso}">Acceso</button><i class="div"></i>
      <button data-act="ir" data-h="#/guia" aria-pressed="${location.hash === '#/guia'}">Guía de cambios</button>
      <button data-act="ir" data-h="#/documentos" aria-pressed="${/^#\/(documentos|hoja)/.test(location.hash)}">Documentos PDF</button>
      <button data-act="titulos" aria-pressed="${S.titulos === 'bricolage'}" title="Propuesta a validar: la guía de marca hoy pide sólo Nunito dentro de la app">Títulos en Bricolage</button>`;
  }
  FM.actions.rol = (b) => { S.rol = b.dataset.rol; S.primeraVez = false; S.cuenta = null; persistir(); FM.cerrarTodo(); FM.go('#/inicio'); };
  FM.actions.ir = (b) => { FM.cerrarTodo(); FM.go(b.dataset.h); };
  FM.actions.titulos = () => { S.titulos = S.titulos === 'bricolage' ? 'nunito' : 'bricolage'; persistir(); document.documentElement.dataset.titulos = S.titulos; barra(); };

  /* ---------- Render ---------- */
  function render() {
    const h = (location.hash || '#/inicio').slice(1);
    let hit = null, m = null;
    for (const r of rutas) { if (r.rol && r.rol !== S.rol) continue; m = h.match(r.re); if (m) { hit = r; break; } }
    const raiz = $('#raiz'); $('.menu')?.remove();
    const v = hit ? hit.fn(...m.slice(1)) : { nav: '', html: `<div class="pagina angosta"><div class="tarjeta"><div class="vacio"><img src="${FM.img('unavailable-320.webp')}" alt="" aria-hidden="true"><div><h3>Esta pantalla no está en tu rol</h3><p>Cambiá de rol desde la barra de la maqueta o volvé al inicio.</p><a class="btn primario" href="#/inicio">Ir al inicio</a></div></div></div></div>` };
    document.documentElement.dataset.titulos = S.titulos;
    const y = h === render.ultima ? scrollY : 0; render.ultima = h;
    if (v.sinShell) raiz.innerHTML = v.html;
    else raiz.innerHTML = `<div class="app ${S.estrecha || v.estrecha ? 'estrecha' : ''}">${nav(v.nav, v.aula)}<main class="principal" id="contenido" ${v.pleno ? 'style="padding:0"' : ''}>
        <div class="tapa-movil" ${v.pleno ? 'style="margin:0"' : ''}><button data-act="abrir-nav" aria-label="Abrir menú">${icon('menu')}</button><img src="${FM.img('wordmark-crema.svg')}" alt="FoxMind"></div>${v.html}</main></div>`;
    document.title = `${v.titulo || 'FoxMind'} · Maqueta de rediseño`;
    barra(); v.despues?.(raiz); scrollTo(0, y);
  }
  FM.render = render;
  addEventListener('hashchange', () => { if (yaPintada === location.hash) { yaPintada = ''; return; } yaPintada = ''; FM.cerrarTodo(); render(); });
  addEventListener('DOMContentLoaded', render);
  document.addEventListener('click', (e) => { if (e.target.closest('.nav a')) $('.app')?.classList.remove('nav-abierta'); });
})();
