/* Núcleo de la maqueta: íconos, estado, router por hash, shell, modales y avisos. */
(() => {
  const D = window.FM_DATA;

  /* ---------- Íconos (trazo, estilo Phosphor) ---------- */
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
    spark: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/><path d="M19 3v3M17.5 4.5h3"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    chevR: '<path d="m9 6 6 6-6 6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    book: '<path d="M3 5.5C5.5 4 9 4 12 6c3-2 6.5-2 9-.5V19c-2.5-1.5-6-1.5-9 .5-3-2-6.5-2-9-.5z"/><path d="M12 6v13.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4 1.5 4.5 4"/>',
    chart: '<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 16.5v.5"/>',
    attach: '<path d="m20 11.5-7.8 7.8a5 5 0 0 1-7-7L13 4.5a3.4 3.4 0 0 1 4.8 4.8L10 17.1a1.7 1.7 0 0 1-2.4-2.4L15 7.3"/>',
    send: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    pin: '<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 14v7"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>',
    image: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.3 10.8 7.4-3.6M8.3 13.2l7.4 3.6"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    play: '<path d="M7 5v14l11-7z"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    map: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="9" cy="18" r="2.5"/><path d="m8.3 7 7.4.8M7 8.3l1.5 7.3M16.6 10l-5.8 6.3"/>',
    upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
    more: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z"/>',
    warning: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17v.5"/>',
    presentation: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  };
  const icon = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.spark}</svg>`;

  /* ---------- Estado ---------- */
  const saved = (() => { try { return JSON.parse(localStorage.getItem('fm-demo') || '{}'); } catch { return {}; } })();
  const S = {
    role: saved.role || 'docente',
    compactNav: false,
    planTopic: {},
    readNotifs: new Set(),
    createdEvents: [],
    roomsCreated: [],
    agendaDay: 24,
    agendaView: 'Mes',
    homeTab: 'entregas',
    studioTab: 'Activas',
    roomsTab: 'Activas',
    wallPosts: {},
    markedDone: {},
    avatar: saved.avatar || null,
  };
  const persist = () => localStorage.setItem('fm-demo', JSON.stringify({ role: S.role, avatar: S.avatar }));
  const user = () => D.users[S.role];

  /* ---------- Utilidades ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const room = (id) => D.rooms.find((r) => r.id === id) || S.roomsCreated.find((r) => r.id === id);
  const allRooms = () => [...D.rooms, ...S.roomsCreated];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const avatarHtml = (cls = '') => S.avatar
    ? `<span class="avatar ${cls}"><img src="${S.avatar}" alt=""></span>`
    : `<span class="avatar ${cls}">${user().initials}</span>`;

  /* ---------- Avisos ---------- */
  function toast(msg, ico = 'check') {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box); }
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${icon(ico)}<span>${msg}</span>`;
    box.append(t); setTimeout(() => t.remove(), 3200);
  }

  /* ---------- Modales y paneles laterales ---------- */
  let lastFocus = null;
  function openModal(html, { wide = false, cls = '' } = {}) {
    closeModal(true);
    lastFocus = document.activeElement;
    const o = document.createElement('div');
    o.className = 'overlay'; o.id = 'overlay';
    o.innerHTML = `<div class="modal ${wide ? 'wizard' : ''} ${cls}" role="dialog" aria-modal="true">${html}</div>`;
    o.addEventListener('mousedown', (e) => { if (e.target === o) closeModal(); });
    document.body.append(o);
    const f = o.querySelector('input, textarea, select, button:not([data-action=close-modal])'); f?.focus();
    return o.firstElementChild;
  }
  function closeModal(silent) {
    $('#overlay')?.remove(); $('#drawer')?.remove(); $('.menu')?.remove();
    if (!silent) lastFocus?.focus?.();
  }
  function openDrawer(title, body) {
    closeModal(true);
    const d = document.createElement('aside'); d.className = 'drawer'; d.id = 'drawer'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="modal-head"><h2>${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="Cerrar">${icon('close')}</button></div><div class="d-body">${body}</div>`;
    document.body.append(d); d.querySelector('button')?.focus();
  }
  const modalHead = (title, sub = '') => `<div class="modal-head"><div><h2>${title}</h2>${sub ? `<p class="muted small">${sub}</p>` : ''}</div><button class="icon-btn" data-action="close-modal" aria-label="Cerrar">${icon('close')}</button></div>`;

  /* ---------- Shell ---------- */
  function navItems() {
    const base = [['#/inicio', 'home', 'Inicio'], ['#/aulas', 'layers', 'Mis aulas']];
    if (S.role === 'estudiante') base.push(['#/estudio', 'folder', 'Mi estudio']);
    base.push(['#/agenda', 'calendar', 'Agenda']);
    if (S.role === 'docente') base.push(['#/foxy', 'spark', 'Foxy AI']);
    base.push(['#/notificaciones', 'bell', 'Notificaciones']);
    return base;
  }
  function unreadCount() { return D.notifications[S.role].filter((n, i) => n.unread && !S.readNotifs.has(`${S.role}-${i}`)).length; }

  function shell(content, path, { compact = false } = {}) {
    const q = user().quota; const pct = Math.round(((q.limit - q.used - q.reserved) / q.limit) * 100);
    const isCompact = compact || S.compactNav;
    const unread = unreadCount();
    const nav = navItems().map(([href, ico, label]) => {
      const cur = path.startsWith(href.slice(1)) || (href === '#/estudio' && path.startsWith('/carpeta')) || (href === '#/aulas' && path.startsWith('/aula'));
      return `<a class="nav-link" href="${href}" ${cur ? 'aria-current="page"' : ''} title="${label}">${icon(ico)}<span class="hide-compact">${label}</span>${label === 'Notificaciones' && unread ? `<span class="badge hide-compact">${unread}</span>` : ''}</a>`;
    }).join('');
    const rooms = allRooms().map((r) => `<a class="nav-room" href="#/aula/${r.id}/plan" ${path.startsWith(`/aula/${r.id}`) ? 'aria-current="page"' : ''}><span class="dot" style="background:${r.color}"></span>${esc(r.name)}</a>`).join('');
    return `
    <div class="app ${isCompact ? 'compact' : ''}" id="app-shell">
      <nav class="sidebar" aria-label="Navegación principal">
        <div class="brand-row">
          <a class="brand" href="#/inicio" style="color:#fff;text-decoration:none"><img src="assets/img/foxy-classic.webp" alt="" style="border-radius:50%"><span class="hide-compact">Fox<span class="mind">Mind</span></span></a>
          <button class="collapse-btn" data-action="toggle-nav" aria-label="${isCompact ? 'Expandir' : 'Contraer'} menú">${icon(isCompact ? 'arrowR' : 'arrowL')}</button>
        </div>
        <button class="search-btn" data-action="search">${icon('search')}<span class="hide-compact">Buscar en FoxMind</span></button>
        ${nav}
        <div class="hide-compact"><div class="nav-title">Tus aulas</div>${rooms}</div>
        <div class="side-foot">
          <button class="quota-btn" data-action="quota" aria-label="Saldo de IA ${pct} %"><div class="row"><span class="hide-compact">Saldo de IA</span><span>${pct} %</span></div><div class="meter"><i style="width:${pct}%"></i></div></button>
          <a class="nav-link hide-compact" href="#/ayuda" data-action="help">${icon('help')}<span>Ayuda</span></a>
          <a class="user-chip" href="#/perfil" title="Perfil">${avatarHtml()}<span class="hide-compact grow"><b>${user().name}</b><small>${user().role}</small></span><span class="hide-compact">${icon('gear')}</span></a>
        </div>
      </nav>
      <div>
        <div class="mobile-top"><button class="icon-btn" style="background:#ffffff14;border-color:#ffffff30;color:#fff" data-action="mobile-menu" aria-label="Abrir menú">${icon('menu')}</button><span class="brand"><img src="assets/img/foxy-classic.webp" alt="" style="width:30px;height:30px;border-radius:50%">Fox<span class="mind">Mind</span></span>${avatarHtml('sm')}</div>
        <main class="main" id="main" tabindex="-1">${content}</main>
      </div>
    </div>`;
  }

  function demobar() {
    return `<div class="demobar" role="region" aria-label="Controles de la maqueta">
      <strong>MAQUETA</strong><span class="demo-note">Datos y respuestas de Foxy ficticios · nada se guarda en un servidor</span>
      <span class="spacer"></span>
      <span class="small ver-como" style="opacity:.8">Ver como</span>
      <div class="role-switch" role="group" aria-label="Rol">
        <button data-action="set-role" data-role="docente" aria-pressed="${S.role === 'docente'}">Docente</button>
        <button data-action="set-role" data-role="estudiante" aria-pressed="${S.role === 'estudiante'}">Estudiante</button>
      </div>
      <button class="link-btn" data-action="tour">Recorrido</button>
      <a class="link-btn hide-sm" href="#/acceso" style="text-decoration:none">Acceso</a>
    </div>`;
  }

  /* ---------- Router ---------- */
  const routes = [];
  const route = (re, fn, opts = {}) => routes.push({ re, fn, opts });

  function render() {
    const path = (location.hash || '#/acceso').slice(1);
    let match = null; let r = null;
    for (const x of routes) { match = path.match(x.re); if (match) { r = x; break; } }
    if (!r) { location.hash = '#/inicio'; return; }
    if (r.opts.role && r.opts.role !== S.role) { S.role = r.opts.role; persist(); }
    const out = r.fn(...match.slice(1));
    const html = typeof out === 'string' ? out : out.html;
    const app = $('#root');
    app.innerHTML = demobar() + (r.opts.bare ? html : shell(html, path, { compact: r.opts.compact }));
    closeModal(true);
    document.title = `${r.opts.title || 'FoxMind'} · Maqueta FoxMind`;
    if (!r.opts.keepScroll) window.scrollTo(0, 0);
    out.after?.();
    $('#main')?.focus({ preventScroll: true });
  }

  /* ---------- Acciones delegadas ---------- */
  const A = {};
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) { if (!e.target.closest('.menu')) $('.menu')?.remove(); return; }
    const fn = A[el.dataset.action];
    if (fn) { if (!el.matches('input')) e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('.present-mode')) { $('.present-mode').remove(); return; } closeModal(); $('#app-shell')?.classList.remove('menu-open'); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-submit]');
    if (!f) return; e.preventDefault();
    A[f.dataset.submit]?.(f, e);
  });

  Object.assign(A, {
    'close-modal': () => closeModal(),
    'toggle-nav': () => { S.compactNav = !S.compactNav; render(); },
    'mobile-menu': () => $('#app-shell').classList.toggle('menu-open'),
    'set-role': (el) => {
      S.role = el.dataset.role; persist();
      const h = location.hash;
      if (h.startsWith('#/foxy') || h.startsWith('#/correccion')) location.hash = '#/inicio';
      else if (h.startsWith('#/estudio') || h.startsWith('#/carpeta') || h.startsWith('#/actividad')) location.hash = '#/inicio';
      else if (h.startsWith('#/acceso')) location.hash = '#/inicio';
      else render();
      toast(`Ahora ves FoxMind como ${S.role}`, 'users');
    },
    quota: () => {
      const q = user().quota; const free = q.limit - q.used - q.reserved; const f = (n) => `USD ${n.toFixed(2).replace('.', ',')}`;
      const tools = S.role === 'docente'
        ? [['Crear un quiz', 0.42], ['Preparar un apunte', 0.21], ['Esquemas interactivos', 0.15], ['Análisis de escritura', 0.12]]
        : [['Practicar', 0.22], ['Entender un tema', 0.18], ['Esquemas interactivos', 0.09], ['Material de estudio', 0.05]];
      openModal(`${modalHead('Tu cuota mensual de IA')}
        <div class="modal-body">
          <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:10px">
            <div class="kpi"><span class="muted">Disponible</span><b>${f(free)}</b></div>
            <div class="kpi"><span class="muted">Límite mensual</span><b>${f(q.limit)}</b></div>
            <div class="kpi"><span class="muted">Consumido</span><b>${f(q.used)}</b></div>
            <div class="kpi"><span class="muted">Reservado</span><b>${f(q.reserved)}</b></div>
          </div>
          <p class="muted">Se renueva el 1 de enero de 2027, hora de Buenos Aires. Cada cuenta tiene su propio presupuesto: ${S.role === 'docente' ? 'USD 5' : 'USD 3'} por mes.</p>
          <div class="label">Uso por herramienta</div>
          ${tools.map(([n, v]) => `<div class="row between"><span>${n}</span><span class="row" style="width:55%"><span class="progress grow"><i style="width:${(v / q.used) * 60}%"></i></span><b class="small">${f(v)}</b></span></div>`).join('')}
        </div>`);
    },
    search: () => {
      const items = [
        ...allRooms().map((r) => ({ t: r.name, s: 'Aula', href: `#/aula/${r.id}/plan`, i: 'layers' })),
        ...D.activities.map((a) => ({ t: a.title, s: `Actividad · ${room(a.room).name}`, href: S.role === 'docente' ? `#/aula/${a.room}/actividades` : `#/actividad/${a.id}`, i: 'edit' })),
        ...D.library.map((l) => ({ t: l.t, s: 'Biblioteca · Biología 3.° B', href: '#/aula/bio/biblioteca', i: 'book' })),
        ...(S.role === 'estudiante' ? D.folders.map((f) => ({ t: f.name, s: 'Carpeta de estudio', href: `#/carpeta/${f.id}`, i: 'folder' })) : []),
      ];
      const m = openModal(`${modalHead('Buscar en FoxMind')}<div class="modal-body"><input class="input" id="q" placeholder="Aulas, actividades, materiales…" autocomplete="off"><div class="search-results" id="sr"></div></div>`);
      const paint = (q = '') => {
        const res = items.filter((x) => (x.t + x.s).toLowerCase().includes(q.toLowerCase())).slice(0, 8);
        $('#sr', m).innerHTML = res.length ? res.map((x) => `<a class="list-item" href="${x.href}" style="text-decoration:none;color:inherit">${icon(x.i)}<span class="grow"><b>${esc(x.t)}</b><br><span class="small muted">${esc(x.s)}</span></span>${icon('chevR')}</a>`).join('') : '<p class="empty">Sin resultados para esa búsqueda.</p>';
      };
      paint(); $('#q', m).addEventListener('input', (e) => paint(e.target.value));
    },
    help: () => openModal(`${modalHead('Ayuda')}<div class="modal-body"><p>Esta es una <b>maqueta de demostración</b> de FoxMind. Podés recorrer todas las secciones como docente o como estudiante con el selector de arriba.</p><p class="muted">Las respuestas de Foxy son textos pregrabados y nada se guarda en un servidor. Al recargar la página, los cambios se pierden.</p></div><div class="modal-foot"><span></span><button class="btn btn-primary" data-action="tour">Ver el recorrido sugerido</button></div>`),
    tour: () => {
      const steps = S.role === 'docente'
        ? [['#/inicio', 'Inicio: semáforo, entregas y agenda del día'], ['#/aulas', 'Mis aulas y el asistente «Crear aula»'], ['#/aula/bio/plan', 'Dentro de un aula: plan, muro, biblioteca, progreso'], ['#/correccion/informe-luz', 'Corregir entregas con asistencia IA'], ['#/foxy', 'Foxy AI: quiz, apunte, esquemas y compartir en aulas'], ['#/agenda', 'Agenda personal']]
        : [['#/inicio', 'Inicio: próximo paso y día'], ['#/actividad/quiz-celula', 'Resolver un cuestionario del aula'], ['#/estudio', 'Mi estudio: carpetas privadas'], ['#/carpeta/foto', 'Carpeta con Foxy: entender, practicar, esquemas'], ['#/agenda', 'Agenda con repasos confirmados'], ['#/aula/bio/plan', 'Aula: plan, biblioteca y progreso']];
      openModal(`${modalHead(`Recorrido sugerido · ${S.role}`, 'Seis paradas para mostrar lo esencial')}<div class="modal-body">${steps.map(([h, t], i) => `<a class="list-item" href="${h}" style="text-decoration:none;color:inherit"><span class="badge">${i + 1}</span><span class="grow"><b>${t}</b></span>${icon('arrowR')}</a>`).join('')}</div>`);
    },
  });

  window.addEventListener('hashchange', render);

  window.FM = { D, S, A, icon, esc, $, $$, room, allRooms, user, toast, openModal, closeModal, openDrawer, modalHead, route, render, persist, sleep, avatarHtml };
})();
