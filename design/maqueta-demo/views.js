/* Vistas generales: acceso, inicio, aulas, aula, agenda, notificaciones, perfil, corrección y actividad. */
(() => {
  const { D, S, A, icon, esc, $, $$, room, allRooms, user, toast, openModal, closeModal, modalHead, route, render, persist, avatarHtml } = window.FM;
  const img = D.img;

  /* ======================= ACCESO ======================= */
  route(/^\/acceso$/, () => `
    <div class="auth">
      <img class="bg" src="${img('inicio-reference-960.webp')}" alt="">
      <div class="auth-top"><span class="auth-logo"><img src="${img('foxy-classic.webp')}" alt="" style="border-radius:50%">FoxMind</span></div>
      <form class="auth-card" data-submit="login">
        <h1>Volvé a tu espacio</h1>
        <p class="muted">Ingresá con el correo de tu cuenta. <b>En la maqueta, cualquier dato sirve.</b></p>
        <div class="label">Entrar como</div>
        <div class="role-cards">
          <button type="button" data-action="pick-login-role" data-role="docente" aria-pressed="${S.role === 'docente'}"><img src="${img('foxy-reader.webp')}" alt="">Docente</button>
          <button type="button" data-action="pick-login-role" data-role="estudiante" aria-pressed="${S.role === 'estudiante'}"><img src="${img('foxy-explorer.webp')}" alt="">Estudiante</button>
        </div>
        <div class="field"><label for="em">Correo electrónico</label><input class="input" id="em" type="email" value="${user().email}" autocomplete="off"></div>
        <div class="field"><label for="pw">Contraseña</label><input class="input" id="pw" type="password" value="demo-demo" autocomplete="off"></div>
        <div class="row between"><span></span><a href="#/acceso" data-action="forgot" class="small" style="font-weight:800">Olvidé mi contraseña</a></div>
        <button class="btn btn-primary btn-lg" type="submit">Iniciar sesión</button>
        <hr class="divider">
        <p class="muted" style="text-align:center">¿Todavía no tenés cuenta? <a href="#/acceso" data-action="register" style="font-weight:800">Crear cuenta</a></p>
      </form>
    </div>`, { bare: true, title: 'Acceso' });

  Object.assign(A, {
    'pick-login-role': (el) => { S.role = el.dataset.role; persist(); $$('.role-cards button').forEach((b) => b.setAttribute('aria-pressed', b === el)); $('#em').value = user().email; $$('.role-switch button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.role === S.role)); },
    login: () => { location.hash = '#/inicio'; toast(`¡Qué bueno verte de nuevo, ${user().first}!`, 'spark'); },
    forgot: () => openModal(`${modalHead('Recuperar contraseña')}<div class="modal-body"><p class="muted">Te mandamos un enlace al correo de tu cuenta para elegir una contraseña nueva.</p><div class="field"><label>Correo</label><input class="input" value="${user().email}"></div></div><div class="modal-foot"><span></span><button class="btn btn-primary" data-action="fake-sent">Enviar enlace</button></div>`),
    'fake-sent': () => { closeModal(); toast('Enlace enviado (simulado)', 'check'); },
    register: () => openModal(`${modalHead('Crear cuenta', 'Paso 1 de 2 · Tus datos')}<div class="modal-body">
      <div class="role-cards"><button type="button" aria-pressed="true"><img src="${img('foxy-reader.webp')}" alt="">Soy docente</button><button type="button" aria-pressed="false"><img src="${img('foxy-explorer.webp')}" alt="">Soy estudiante</button></div>
      <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:12px"><div class="field"><label>Nombre</label><input class="input" value="Ana"></div><div class="field"><label>Apellido</label><input class="input" value="Ejemplo"></div></div>
      <div class="field"><label>Correo</label><input class="input" value="ana.ejemplo@ejemplo.edu"></div>
      <p class="small muted">${icon('shield')} Después de registrarte, verificás tu correo con un enlace. Cada cuenta tiene un único rol.</p>
    </div><div class="modal-foot"><span></span><button class="btn btn-primary" data-action="fake-registered">Crear cuenta</button></div>`),
    'fake-registered': () => { closeModal(); toast('Cuenta creada: revisá tu correo para verificarla (simulado)', 'check'); },
  });

  /* ======================= INICIO ======================= */
  const dayWidget = () => {
    const evs = D.events.filter((e) => e.day === 24 && e.roles.includes(S.role));
    return `<section class="day-widget">
      <div class="head"><div class="row between"><h2 style="font-size:22px;font-weight:900">Tu día, con calma</h2><a href="#/agenda" class="small" style="font-weight:800;color:var(--ink);text-decoration:none">Ver agenda ${icon('arrowR')}</a></div>
        <div class="row"><div class="cal-ico"><span>Noviembre</span><b>24</b></div><div><b>Martes 24 de noviembre</b><br><span class="small muted">${evs.length} eventos para hoy</span></div></div></div>
      <div class="week">${[['Lun', 23], ['Mar', 24], ['Mié', 25], ['Jue', 26], ['Vie', 27]].map(([d, n]) => `<button aria-pressed="${n === 24}" data-action="go-agenda" data-day="${n}"><small>${d}</small>${n}</button>`).join('')}</div>
      <div style="padding:0 20px 20px;display:grid;gap:12px">
        ${evs.map((e) => `<div class="event"><div class="time">${e.start}<small>${e.end}</small></div><div class="box ${e.kind === 'class' ? '' : e.kind}"><small>${e.label}</small><br><b>${esc(e.title)}</b></div></div>`).join('')}
        <button class="btn btn-ghost" data-action="new-event">${icon('plus')} Crear un evento</button>
      </div></section>`;
  };
  A['go-agenda'] = (el) => { S.agendaDay = +el.dataset.day; location.hash = '#/agenda'; };

  function homeDocente() {
    const subs = D.submissions;
    const tab = S.homeTab;
    return `<div class="page">
      <section class="hero"><img class="bg" src="${img('inicio-reference-960.webp')}" alt="">
        <div class="hero-content">
          <span class="date-pill">${icon('calendar')} Martes 24 de noviembre</span>
          <h1>Hola, ${user().first}.</h1>
          <p class="lead">Tenés ${subs.length - 1} entregas para revisar. Vamos de a una.</p>
          <div class="timeline-mini"><span><i class="ring"></i>10:00 Clase: Biología 3.° B</span><span class="dash"></span><span><i class="ring"></i>15:00 Reunión de departamento</span></div>
          <div class="row wrap"><button class="btn btn-primary btn-lg" data-action="new-activity">${icon('plus')} Crear actividad</button><a class="btn btn-ghost btn-lg" href="#/foxy">${icon('spark')} Preparar con Foxy</a></div>
        </div>
        <div class="hero-note"><small>Para revisar primero</small>Informe: la luz en la fotografía · Fotografía y luz</div>
      </section>

      <section class="card">
        <div class="section-head" style="margin-bottom:14px"><div class="row"><span class="file-ico" style="background:var(--peach);color:var(--accent)">${icon('chart')}</span><h2 style="font-size:22px">Semáforo de acompañamiento</h2></div>
          <select class="select" style="width:auto" data-change="semaforo-filter" aria-label="Filtrar por aula"><option>Todas mis aulas</option>${allRooms().map((r) => `<option>${esc(r.name)}</option>`).join('')}</select></div>
        <div class="semaforo-list">${D.semaforo.map((s, i) => `<div class="semaforo-item"><span class="light ${s.level}" aria-label="Prioridad ${s.level}"></span><div><b>${s.student}</b> <span class="small muted">· ${s.room}</span><br><span class="small">${s.reason}</span></div><button class="btn btn-sm btn-ghost" data-action="semaforo-detail" data-i="${i}">Ver ficha</button></div>`).join('')}</div>
      </section>

      <div class="grid-2">
        <section class="card">
          <div class="section-head"><div><h2 style="font-size:22px">Por acompañar</h2><p class="muted">Tu mirada hace la diferencia.</p></div></div>
          <div class="tabs" role="tablist" style="margin:14px 0"><button role="tab" aria-selected="${tab === 'entregas'}" data-action="home-tab" data-tab="entregas">${icon('file')} Entregas <span class="badge">${subs.length}</span></button><button role="tab" aria-selected="${tab === 'consultas'}" data-action="home-tab" data-tab="consultas">${icon('chat')} Consultas <span class="badge light">1</span></button></div>
          ${tab === 'entregas' ? `
          <div class="delivery"><div class="row"><img class="thumb" src="${img('creative-640.webp')}" alt=""><div class="grow"><span class="small muted">Fotografía y luz</span><br><b style="font-size:17px">Informe: la luz en la fotografía</b></div><span class="chip">5 entregas</span></div>
            <div class="row"><div class="progress orange grow" style="max-width:180px"><i style="width:40%"></i></div><span class="small muted">2 de 5 corregidas</span></div>
            ${subs.map((s) => `<div class="list-item" style="background:#fff;margin:0"><span class="avatar sm mint">${s.initials}</span><div class="grow"><b>${s.student}</b><br><span class="small muted">${s.when} · ${s.state}</span></div><a class="btn btn-sm btn-ghost" href="#/correccion/informe-luz?s=${s.id}">Revisar ${icon('chevR')}</a></div>`).join('')}
          </div>
          <div class="delivery" style="margin-top:12px"><div class="row"><img class="thumb" src="${img('biology-640.webp')}" alt="" style="border-color:#2a7a55"><div class="grow"><span class="small muted">Biología 3.° B</span><br><b style="font-size:17px">Cuestionario: partes de la célula</b></div><span class="chip">3 entregas</span></div><p class="small muted">Corrección automática · revisá antes de publicar las notas.</p></div>
          ` : `<div class="list-item"><span class="avatar sm sky">BS</span><div class="grow"><b>Bruno Sosa · Biología 3.° B</b><br><span class="small muted">«¿El cuestionario de la célula cuenta para la nota del trimestre?»</span></div><a class="btn btn-sm btn-ghost" href="#/aula/bio/muro">Responder</a></div>`}
        </section>
        ${dayWidget()}
      </div>

      <section><div class="section-head" style="margin-bottom:14px"><h2>Tus aulas</h2><a href="#/aulas" style="font-weight:800">Ver mis aulas ${icon('arrowR')}</a></div><div class="grid-3">${allRooms().map(roomCard).join('')}</div></section>
    </div>`;
  }

  function homeEstudiante() {
    const acts = D.activities.filter((a) => a.studentState && a.studentState !== 'Entregado');
    return `<div class="page">
      <section class="hero green"><img class="bg" src="${img('welcome-learn-960.webp')}" alt="">
        <div class="hero-content">
          <span class="date-pill">${icon('calendar')} Martes 24 de noviembre</span>
          <h1>Buen día, ${user().first}.</h1>
          <p class="lead">Tenés ${acts.length} actividades para seguir aprendiendo.</p>
          <div class="timeline-mini"><span><i class="ring" style="border-color:var(--success)"></i>19:01 Repaso: la célula</span><span class="dash"></span><span><i class="ring" style="border-color:var(--success)"></i>23:01 Cierra el cuestionario</span></div>
          <div class="row wrap"><a class="btn btn-primary btn-lg" href="#/actividad/quiz-celula">${icon('play')} Continuar actividad</a><a class="btn btn-ghost btn-lg" href="#/estudio">${icon('folder')} Mi estudio</a></div>
        </div>
        <div class="hero-note"><small style="color:var(--success)">Tu próxima parada</small>Cuestionario: partes de la célula cierra 24 nov, 23:01</div>
      </section>
      <div class="grid-2">
        <section class="card">
          <div class="section-head"><div><h2 style="font-size:22px">Tu próximo paso</h2><p class="muted">Un paso a la vez. Empezá por acá.</p></div></div>
          <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:14px;margin-top:16px">
            ${acts.slice(0, 2).map((a) => `<article class="room-card" style="background:var(--surface-2)"><div class="cover"><img src="${a.cover}" alt=""><span class="chip">${icon(a.type === 'Cuestionario' ? 'clipboard' : 'edit')} ${a.type}</span></div>
              <div class="body"><span class="small" style="color:var(--success);font-weight:800">${room(a.room).name}</span><h3 style="font-size:18px">${esc(a.title)}</h3>
              <span class="small muted">${icon('calendar')} Fecha de entrega: <b>${a.due}</b></span>
              <div class="row between" style="margin-top:6px"><span class="chip ${a.studentState === 'Borrador guardado' ? 'warn' : ''}">${a.studentState}</span><a class="btn btn-sm ${a.studentState === 'Por empezar' ? 'btn-primary' : 'btn-ghost'}" href="#/actividad/${a.id}">${a.studentState === 'Por empezar' ? 'Empezar' : 'Continuar'}</a></div></div></article>`).join('')}
          </div>
          <div class="resume-card" style="margin-top:16px;box-shadow:none;border:1px solid var(--line-soft)"><img src="${img('creative-640.webp')}" alt=""><div class="grow"><span class="eyebrow green">Seguí donde quedaste</span><br><b style="font-size:18px">Fotografía y luz</b><br><span class="chip warn">Te está costando: Exposición</span></div><a class="btn btn-ghost" href="#/carpeta/foto">Abrir carpeta ${icon('arrowR')}</a></div>
        </section>
        ${dayWidget()}
      </div>
      <section><div class="section-head" style="margin-bottom:14px"><h2>Tus aulas</h2><a href="#/aulas" style="font-weight:800">Ver mis aulas ${icon('arrowR')}</a></div><div class="grid-3">${allRooms().map(roomCard).join('')}</div></section>
    </div>`;
  }
  route(/^\/inicio$/, () => (S.role === 'docente' ? homeDocente() : homeEstudiante()), { title: 'Inicio' });

  Object.assign(A, {
    'home-tab': (el) => { S.homeTab = el.dataset.tab; render(); },
    'semaforo-detail': (el) => {
      const s = D.semaforo[+el.dataset.i];
      openModal(`${modalHead(`Ficha de ${s.student}`, s.room)}<div class="modal-body">
        <div class="row"><span class="light ${s.level}"></span><b>${s.reason}</b></div>
        <div class="kpi"><span class="muted small">Evidencia</span><span>${s.evidence}</span></div>
        <p class="small muted">El semáforo ordena prioridades con evidencia del aula (entregas, rendimiento y avance). No es un diagnóstico ni se muestra al estudiante.</p>
        <div class="label">Estrategia compartida por el estudiante</div>
        <p class="muted small">${s.level === 'amber' ? '«Practicar Exposición dos veces por semana con Foxy» — compartida desde su carpeta vinculada.' : 'No compartió ninguna estrategia.'}</p>
      </div><div class="modal-foot"><a class="btn btn-ghost" href="#/aula/bio/progreso">Ver progreso del aula</a><button class="btn btn-primary" data-action="fake-message" data-name="${s.student}">Escribirle en el muro</button></div>`);
    },
    'fake-message': (el) => { closeModal(); toast(`Borrador de mensaje para ${el.dataset.name} (simulado)`, 'chat'); },
    'new-activity': () => {
      openModal(`${modalHead('Crear actividad', 'Elegí el aula y el tipo. Se guarda como borrador privado.')}
        <div class="modal-body">
          <div class="field"><label>Aula</label><select class="select">${allRooms().map((r) => `<option>${esc(r.name)}</option>`).join('')}</select></div>
          <div class="label">Tipo</div>
          <div class="stack">
            <button class="choice" aria-pressed="true" data-action="choose" data-group="tipo"><span class="file-ico">${icon('clipboard')}</span><span><b>Cuestionario</b><br><span class="small muted">Opción única, verdadero o falso, selección múltiple y desarrollo con criterios.</span></span></button>
            <button class="choice" aria-pressed="false" data-action="choose" data-group="tipo"><span class="file-ico doc">${icon('edit')}</span><span><b>Trabajo práctico</b><br><span class="small muted">Consigna con entrega de texto o archivos y corrección con criterios.</span></span></button>
          </div>
          <div class="field"><label>Temas</label><div class="row wrap"><span class="chip info">Qué es una célula</span><span class="chip info">Partes de la célula</span><button class="btn-text small">+ Agregar tema</button></div></div>
          <div class="field"><label>Idea privada para Foxy (opcional)</label><textarea class="textarea" placeholder="Ej.: 8 preguntas de nivel inicial, con una de desarrollo sobre la membrana."></textarea></div>
        </div>
        <div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="activity-generate">${icon('spark')} Preparar borrador con Foxy</button></div>`);
    },
    choose: (el) => { $$(`[data-group="${el.dataset.group}"]`).forEach((b) => b.setAttribute('aria-pressed', b === el)); },
    'activity-generate': async (el) => {
      el.disabled = true; el.innerHTML = '<span class="typing"><i></i><i></i><i></i></span> Foxy está preparando…';
      await window.FM.sleep(1400); closeModal(); location.hash = '#/aula/bio/actividades'; toast('Borrador listo: revisá consignas y criterios antes de publicar', 'spark');
    },
  });

  /* ======================= MIS AULAS ======================= */
  function roomCard(r) {
    const total = r.units.reduce((n, u) => n + u.topics.length, 0);
    const done = r.units.reduce((n, u) => n + u.topics.filter((t) => t.done || S.markedDone[`${r.id}-${t.name}`]).length, 0);
    return `<a class="room-card" href="#/aula/${r.id}/plan"><div class="cover"><img src="${r.cover}" alt=""><span class="chip">${esc(r.group)}</span></div>
      <div class="body"><h3>${esc(r.name)}</h3><span class="muted">${esc(r.subject)} · ${r.students} estudiantes</span>
      <div class="row between"><b class="small">${done} de ${total} temas dados</b><span class="arrow-circle">${icon('arrowR')}</span></div>
      <div class="progress"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div></div></a>`;
  }

  route(/^\/aulas$/, () => {
    const doc = S.role === 'docente'; const tab = S.roomsTab;
    const list = tab === 'Activas' ? allRooms().map(roomCard).join('')
      : tab === 'Archivadas' ? D.archivedRooms.map((r) => `<div class="room-card" style="opacity:.8"><div class="cover"><img src="${r.cover}" alt="" style="filter:grayscale(.6)"><span class="chip">${icon('lock')} Archivada</span></div><div class="body"><h3>${r.name}</h3><span class="muted">${r.subject} · ${r.students} estudiantes</span><span class="small muted">Sólo lectura. El historial se conserva.</span></div></div>`).join('')
      : doc ? `<div class="room-card"><div class="cover"><img src="${img('science-640.webp')}" alt=""><span class="chip">Paso 2 de 4</span></div><div class="body"><h3>Química orgánica</h3><span class="muted">Borrador privado</span><button class="btn btn-ghost" data-action="create-room" data-step="2">Retomar creación</button></div></div>`
      : `<div class="card flat" style="grid-column:1/-1"><div class="row between"><div><b>Química orgánica 5.° A</b><br><span class="muted small">Invitación de Lucía Demo</span></div><div class="row"><button class="btn btn-ghost btn-sm" data-action="invite-reply" data-ok="0">Rechazar</button><button class="btn btn-primary btn-sm" data-action="invite-reply" data-ok="1">Aceptar</button></div></div></div>`;
    return `<div class="page">
      <section class="hero"><img class="bg" src="${img('hero-wide-960.webp')}" alt="">
        <div class="hero-content"><span class="eyebrow green">${icon('layers')} Un espacio para cada grupo</span><h1>Mis aulas</h1>
          <p class="lead">${doc ? 'Las ideas crecen cuando las compartimos. Prepará el próximo encuentro.' : 'Todo lo de tus materias, en un solo lugar.'}</p>
          <div class="row wrap">${doc ? `<button class="btn btn-primary" data-action="create-room">${icon('plus')} Crear aula</button>` : `<button class="btn btn-primary" data-action="join-room">${icon('plus')} Ingresar con código</button>`}<b>${allRooms().length} aulas activas</b></div></div></section>
      ${doc ? `<div class="banner-row">${icon('edit')}<div class="grow"><b>Una idea te espera: Química orgánica</b><br><span class="small muted">Paso 2 de 4 · Tu borrador sigue donde lo dejaste.</span></div><button class="btn btn-ghost" data-action="create-room" data-step="2">${icon('arrowR')} Retomar creación</button></div>` : ''}
      <div class="row between wrap"><div class="tabs" role="tablist">${[['Activas', allRooms().length], ['Archivadas', 1], [doc ? 'Borradores' : 'Pendientes', 1]].map(([t, n]) => `<button role="tab" aria-selected="${tab === t}" data-action="rooms-tab" data-tab="${t}">${t} <span class="badge ${tab === t ? '' : 'light'}">${n}</span></button>`).join('')}</div>
        <input class="input" style="max-width:320px" placeholder="Nombre, materia o grupo" aria-label="Buscar aula"></div>
      <div class="grid-3">${list}</div>
    </div>`;
  }, { title: 'Mis aulas' });

  /* ---------- Asistente Crear aula (4 pasos) ---------- */
  const W = { step: 1, name: 'Ciencias naturales', subject: 'Biología', group: '2.° A', cover: 'biology-640.webp', mode: 'ia', file: false, extracted: false };
  const covers = [['Literatura', 'literature-640.webp'], ['Matemática', 'math-640.webp'], ['Biología', 'biology-640.webp'], ['Sociedad', 'society-640.webp'], ['Ciencias', 'science-640.webp'], ['Arte', 'creative-640.webp'], ['General', 'general-640.webp']];
  const wizardUnits = [{ name: 'Los seres vivos', topics: ['Características de los seres vivos', 'Niveles de organización'] }, { name: 'La célula', topics: ['Teoría celular', 'Célula procariota y eucariota', 'Organelas'] }, { name: 'Ecosistemas', topics: ['Cadenas tróficas', 'Relaciones entre especies'] }];

  function wizardHtml() {
    const st = [['Tu aula', 'Nombre, grupo y portada'], ['El programa', 'Tu material como punto de partida'], ['El recorrido', 'Unidades y temas a tu manera'], ['Todo listo', 'Una última mirada antes de crear']];
    let body = '';
    if (W.step === 1) body = `<span class="eyebrow">Paso 1 de 4</span><h2 style="font-size:32px;font-weight:900">Dale identidad a tu aula</h2><p class="muted">Un nombre, un grupo y una portada que los representen.</p>
      <div class="field"><label>Nombre del aula</label><input class="input" data-w="name" value="${esc(W.name)}"></div>
      <div class="field"><label>Materia</label><input class="input" data-w="subject" value="${esc(W.subject)}"></div>
      <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:12px"><div class="field"><label>Grupo o división</label><input class="input" data-w="group" value="${esc(W.group)}"></div><div class="field"><label>Ciclo lectivo</label><input class="input" value="2026"></div></div>
      <div class="list-item">${icon('clock')}<div class="grow"><b>Buenos Aires</b><br><span class="small muted">Zona horaria del aula. Se usa para las entregas y queda fija al crearla.</span></div></div>
      <div class="label">Una portada para reconocerla</div>
      <div class="cover-pick">${covers.map(([n, f]) => `<button data-action="w-cover" data-f="${f}" aria-pressed="${W.cover === f}"><img src="${img(f)}" alt="">${n}</button>`).join('')}</div>`;
    if (W.step === 2) body = `<span class="eyebrow">Paso 2 de 4</span><h2 style="font-size:32px;font-weight:900">Tu programa como punto de partida</h2><p class="muted">Subí el programa o planificación. Foxy propone unidades y temas; vos decidís.</p>
      ${W.file ? `<div class="list-item"><span class="file-ico pdf">PDF</span><div class="grow"><b>Programa-Biologia-2A-2026.pdf</b><br><span class="small" style="color:var(--success);font-weight:800">${icon('check')} Validado · 2,4 MB</span></div><button class="btn-text" data-action="w-file" data-v="0">Quitar</button></div>`
      : `<div class="dropzone">${icon('upload', '')}<b>Arrastrá tu archivo o elegilo</b><span class="small muted">PDF, DOC, DOCX, PPT o PPTX · hasta 20 MB</span><button class="btn btn-ghost" data-action="w-file" data-v="1">Elegir archivo de ejemplo</button></div>`}
      <div class="label">¿Cómo armamos el recorrido?</div>
      <button class="choice" data-action="w-mode" data-m="ia" aria-pressed="${W.mode === 'ia'}"><span class="file-ico" style="background:var(--peach);color:var(--accent)">${icon('spark')}</span><span><b>Que Foxy lo proponga</b><br><span class="small muted">Lee tu programa y sugiere unidades y temas. Usa tu cuota de IA.</span></span></button>
      <button class="choice" data-action="w-mode" data-m="manual" aria-pressed="${W.mode === 'manual'}"><span class="file-ico">${icon('edit')}</span><span><b>Lo armo yo</b><br><span class="small muted">Escribís las unidades y temas a mano.</span></span></button>`;
    if (W.step === 3) body = `<span class="eyebrow">Paso 3 de 4</span><h2 style="font-size:32px;font-weight:900">El recorrido, a tu manera</h2><p class="muted">${W.mode === 'ia' ? 'Esto es lo que Foxy encontró en tu programa. Editá, sumá o quitá lo que quieras.' : 'Escribí tus unidades y temas.'}</p>
      ${!W.extracted && W.mode === 'ia' ? `<div class="empty"><span class="typing"><i></i><i></i><i></i></span><b>Foxy está leyendo tu programa…</b></div>` : wizardUnits.map((u, i) => `<div class="card flat" style="padding:16px"><div class="row between"><input class="input" style="font-weight:900;border-color:transparent;padding-left:0" value="Unidad ${i + 1}: ${u.name}"><button class="icon-btn" aria-label="Quitar unidad">${icon('trash')}</button></div>${u.topics.map((t) => `<div class="row" style="padding:4px 0 4px 10px">${icon('book')}<input class="input" style="padding:8px 10px" value="${t}"></div>`).join('')}<button class="btn-text small">+ Agregar tema</button></div>`).join('') + '<button class="btn btn-ghost">+ Agregar unidad</button>'}`;
    if (W.step === 4) body = `<span class="eyebrow">Paso 4 de 4</span><h2 style="font-size:32px;font-weight:900">Todo listo</h2><p class="muted">Una última mirada antes de crear.</p>
      <div class="room-card" style="max-width:420px"><div class="cover"><img src="${img(W.cover)}" alt=""><span class="chip">${esc(W.group)}</span></div><div class="body"><h3>${esc(W.name)}</h3><span class="muted">${esc(W.subject)} · 2026 · Buenos Aires</span><span class="small">${wizardUnits.length} unidades · ${wizardUnits.reduce((n, u) => n + u.topics.length, 0)} temas</span></div></div>
      <p class="small muted">${icon('lock')} Al crear el aula se genera un código de acceso de 8 caracteres para invitar a tu grupo.</p>`;
    return `<aside><h2>Crear un aula</h2>${st.map(([t, s], i) => `<div class="w-step ${i + 1 === W.step ? 'on' : ''} ${i + 1 < W.step ? 'done' : ''}"><span class="n">${i + 1 < W.step ? icon('check') : i + 1}</span><span><b>${t}</b><small>${s}</small></span></div>`).join('')}
      <div class="room-card" style="margin-top:auto;color:var(--ink)"><div class="cover"><img src="${img(W.cover)}" alt=""></div><div class="body"><span class="small muted">Así se va a ver tu aula</span><b>${esc(W.name)}</b><span class="small">${esc(W.group)}</span></div></div>
      <span class="small" style="color:#c4d3e0">${icon('lock')} Tu borrador es sólo tuyo.</span></aside>
      <main><div class="w-content">${body}</div>
      <div class="modal-foot"><button class="btn btn-text" style="color:var(--ink)" data-action="${W.step === 1 ? 'w-save-exit' : 'w-back'}">${W.step === 1 ? `${icon('file')} Guardar y salir` : `${icon('arrowL')} Atrás`}</button>
      <button class="btn btn-primary" data-action="w-next" ${W.step === 2 && !W.file && W.mode === 'ia' ? 'disabled' : ''}>${W.step === 4 ? 'Crear aula' : W.step === 2 && W.mode === 'ia' ? `${icon('spark')} Extraer con Foxy` : 'Continuar'} ${icon('arrowR')}</button></div></main>
      <button class="icon-btn" data-action="close-modal" aria-label="Cerrar" style="position:absolute;right:18px;top:18px">${icon('close')}</button>`;
  }
  const paintWizard = () => { const m = $('.modal.wizard'); if (m) { m.style.position = 'relative'; m.innerHTML = wizardHtml(); m.querySelectorAll('[data-w]').forEach((i) => i.addEventListener('input', () => { W[i.dataset.w] = i.value; })); } };
  Object.assign(A, {
    'create-room': (el) => { W.step = +(el.dataset.step || 1); if (W.step === 2) W.name = 'Química orgánica'; openModal('', { wide: true }); paintWizard(); },
    'w-cover': (el) => { W.cover = el.dataset.f; paintWizard(); },
    'w-file': (el) => { W.file = el.dataset.v === '1'; paintWizard(); },
    'w-mode': (el) => { W.mode = el.dataset.m; paintWizard(); },
    'w-back': () => { W.step--; paintWizard(); },
    'w-save-exit': () => { closeModal(); toast('Borrador guardado. Lo retomás desde Mis aulas.'); },
    'w-next': async () => {
      if (W.step < 4) { W.step++; paintWizard(); if (W.step === 3 && W.mode === 'ia' && !W.extracted) { await window.FM.sleep(1600); W.extracted = true; paintWizard(); } return; }
      const id = `nueva${S.roomsCreated.length + 1}`;
      S.roomsCreated.push({ id, name: W.name, subject: W.subject, group: W.group, year: 2026, students: 0, color: '#9b6bd1', cover: img(W.cover), code: 'NV3W-8KDA', pending: 0, units: wizardUnits.map((u) => ({ name: u.name, topics: u.topics.map((t) => ({ name: t, done: false, materials: [], activities: [] })) })) });
      closeModal(); W.step = 1; W.extracted = false; W.file = false; location.hash = `#/aula/${id}/estudiantes`; toast('¡Aula creada! Compartí el código con tu grupo.', 'spark');
    },
    'rooms-tab': (el) => { S.roomsTab = el.dataset.tab; render(); },
    'join-room': () => openModal(`${modalHead('Ingresar a un aula', 'Pedile el código a tu docente')}<div class="modal-body"><div class="field"><label>Código de acceso</label><input class="input code-box" style="font-size:22px" maxlength="9" value="QM5A-7TRE"></div><p class="small muted">Antes de entrar te mostramos el aula para que confirmes que es la correcta.</p></div><div class="modal-foot"><span></span><button class="btn btn-primary" data-action="join-confirm">Buscar aula</button></div>`),
    'join-confirm': () => openModal(`${modalHead('¿Es esta tu aula?')}<div class="modal-body"><div class="room-card"><div class="cover"><img src="${img('science-640.webp')}" alt=""></div><div class="body"><h3>Química orgánica 5.° A</h3><span class="muted">Lucía Demo · 2026</span></div></div></div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">No es esta</button><button class="btn btn-primary" data-action="invite-reply" data-ok="1">Confirmar ingreso</button></div>`),
    'invite-reply': (el) => { closeModal(); toast(el.dataset.ok === '1' ? 'Listo, ya sos parte de Química orgánica 5.° A (simulado)' : 'Invitación rechazada'); },
  });

  /* ======================= DENTRO DE UN AULA ======================= */
  const roomTabs = () => S.role === 'docente'
    ? [['plan', 'book', 'Plan'], ['muro', 'chat', 'Muro'], ['biblioteca', 'folder', 'Biblioteca'], ['actividades', 'edit', 'Actividades'], ['progreso', 'chart', 'Progreso'], ['estudiantes', 'users', 'Estudiantes'], ['ajustes', 'gear', 'Ajustes']]
    : [['plan', 'book', 'Plan'], ['muro', 'chat', 'Muro'], ['biblioteca', 'folder', 'Biblioteca'], ['actividades', 'edit', 'Actividades'], ['progreso', 'chart', 'Mi progreso']];

  function roomPage(id, tab = 'plan') {
    const r = room(id); if (!r) return '<div class="page"><p>Aula no encontrada.</p></div>';
    const total = r.units.reduce((n, u) => n + u.topics.length, 0);
    const done = r.units.reduce((n, u) => n + u.topics.filter((t) => t.done || S.markedDone[`${r.id}-${t.name}`]).length, 0);
    const doc = S.role === 'docente';
    const views = { plan: tabPlan, muro: tabMuro, biblioteca: tabBiblioteca, actividades: tabActividades, progreso: tabProgreso, estudiantes: tabEstudiantes, ajustes: tabAjustes };
    return `<div class="page">
      <nav class="crumbs"><a href="#/aulas">Mis aulas</a>${icon('chevR')}<span>${esc(r.name)}</span></nav>
      <section class="room-hero"><img src="${r.cover}" alt="">
        <div class="grow" style="display:grid;gap:10px"><span style="font-weight:800">${esc(r.subject)} · ${esc(r.group)} · ${r.year}</span><h1>${esc(r.name)}</h1>
          <span>${icon('users')} ${r.students} estudiantes · Lucía Demo</span>
          <div class="row wrap">${doc ? `<span class="pill">${icon('edit')} <b>${r.pending}</b> por revisar</span>` : ''}<span class="pill">${icon('book')} <b>${done} / ${total}</b> temas trabajados</span></div></div>
        ${doc ? `<button class="btn btn-primary" data-action="invite" data-room="${r.id}">${icon('plus')} Invitar</button>` : ''}
      </section>
      <nav class="room-tabs" aria-label="Secciones del aula">${roomTabs().map(([t, i, l]) => `<a href="#/aula/${r.id}/${t}" ${t === tab ? 'aria-current="page"' : ''}>${icon(i)} ${l}</a>`).join('')}</nav>
      ${(views[tab] || tabPlan)(r, { done, total })}
    </div>`;
  }
  route(/^\/aula\/([\w-]+)(?:\/([\w-]+))?$/, (id, tab) => ({ html: roomPage(id, tab || 'plan') }), { title: 'Aula', keepScroll: false });

  function tabPlan(r, { done, total }) {
    const key = S.planTopic[r.id] || `0-0`; const [ui, ti] = key.split('-').map(Number);
    const t = r.units[ui]?.topics[ti] || r.units[0].topics[0];
    const isDone = t.done || S.markedDone[`${r.id}-${t.name}`];
    return `<div class="section-head"><div><h2>Plan de estudio</h2><p class="muted">Elegí un tema para consultar sus materiales y actividades.</p></div><span class="chip ok">${icon('check')} ${done} de ${total} temas dados</span></div>
    <div class="plan-layout"><div>${r.units.map((u, i) => `<section class="unit"><header><span>${esc(u.name)}</span><span class="small muted">${u.topics.filter((x) => x.done || S.markedDone[`${r.id}-${x.name}`]).length} de ${u.topics.length} dados</span></header><div style="padding:8px">
      ${u.topics.map((x, j) => { const d = x.done || S.markedDone[`${r.id}-${x.name}`]; return `<button class="topic" data-action="plan-topic" data-room="${r.id}" data-k="${i}-${j}" aria-current="${i === ui && j === ti}"><span class="state ${d ? 'done' : ''}">${icon(d ? 'check' : 'book')}</span><span class="grow"><b>${esc(x.name)}</b><small>${d ? 'Dado' : 'Pendiente'}</small></span>${icon('chevR')}</button>`; }).join('')}</div></section>`).join('')}</div>
      <section class="card topic-detail" style="padding:0;overflow:hidden">
        <div class="top"><div><span class="small" style="color:var(--success);font-weight:800">${esc(r.units[ui]?.name || '')}</span><h2>${esc(t.name)}</h2><span class="chip ${isDone ? 'ok' : ''}">${isDone ? `${icon('check')} Dado` : 'Pendiente'}</span></div>
          ${S.role === 'docente' ? `<button class="btn btn-ghost" data-action="toggle-topic" data-room="${r.id}" data-t="${esc(t.name)}">${icon(isDone ? 'clock' : 'check')} ${isDone ? 'Marcar como pendiente' : 'Marcar como dado'}</button>` : ''}</div>
        <div class="body"><div class="row between"><h3>Materiales</h3>${S.role === 'docente' ? `<button class="btn-text" data-action="upload-fake">${icon('plus')} Subir archivo</button>` : ''}</div>
          ${t.materials.length ? t.materials.map((m) => `<div class="list-item"><span class="file-ico ${m.k === 'PDF' ? 'pdf' : m.k === 'MAPA' ? 'map' : ''}">${m.k}</span><div class="grow"><b>${esc(m.t)}</b><br><span class="small muted">${m.k} · De la unidad · ${m.s}</span></div><button class="btn btn-sm btn-ghost" data-action="${m.k === 'MAPA' ? 'open-library-schema' : 'open-doc-preview'}" data-t="${esc(m.t)}">${icon('book')} Abrir</button></div>`).join('') : '<p class="list-item muted">Todavía no hay materiales para este tema.</p>'}
          <h3>Actividades</h3>
          ${t.activities.length ? t.activities.map((a) => { const act = D.activities.find((x) => x.title === a); return `<div class="list-item"><span class="file-ico doc">${icon('edit')}</span><div class="grow"><b>${esc(a)}</b><br><span class="small muted">${act ? `Cierra ${act.due}` : ''}</span></div><a class="btn btn-sm btn-ghost" href="${S.role === 'docente' ? `#/aula/${r.id}/actividades` : `#/actividad/${act?.id}`}">Ver</a></div>`; }).join('') : '<p class="list-item muted">Todavía no hay actividades vinculadas a este tema.</p>'}
        </div></section></div>`;
  }
  Object.assign(A, {
    'plan-topic': (el) => { S.planTopic[el.dataset.room] = el.dataset.k; render(); },
    'toggle-topic': (el) => { const k = `${el.dataset.room}-${el.dataset.t}`; const r = room(el.dataset.room); const t = r.units.flatMap((u) => u.topics).find((x) => x.name === el.dataset.t); if (t.done) { t.done = false; S.markedDone[k] = false; } else S.markedDone[k] = !S.markedDone[k]; render(); toast('Avance del plan actualizado para todo el aula'); },
    'upload-fake': () => openModal(`${modalHead('Subir a la Biblioteca')}<div class="modal-body"><div class="dropzone">${icon('upload')}<b>Arrastrá tu archivo</b><span class="small muted">El archivo pasa por validación antes de publicarse.</span></div><div class="field"><label>Descripción</label><input class="input" value="Guía de lectura para la clase del jueves"></div></div><div class="modal-foot"><span></span><button class="btn btn-primary" data-action="fake-upload-done">Publicar</button></div>`),
    'fake-upload-done': () => { closeModal(); toast('Archivo validado y publicado en la Biblioteca (simulado)'); },
    invite: (el) => { const r = room(el.dataset.room); openModal(`${modalHead(`Invitar a ${r.name}`)}<div class="modal-body"><div class="label">Código de acceso</div><div class="code-box">${r.code}</div><div class="row"><button class="btn btn-ghost grow" data-action="copy-code">${icon('copy')} Copiar código</button><button class="btn btn-ghost grow" data-action="copy-code">${icon('refresh')} Generar otro</button></div><hr class="divider"><div class="field"><label>Invitación por lote (correos)</label><textarea class="textarea" placeholder="un correo por línea">juan.ejemplo@ejemplo.edu\nsofia.ejemplo@ejemplo.edu</textarea></div></div><div class="modal-foot"><span class="small muted">Los códigos de 6 dígitos ya emitidos siguen funcionando.</span><button class="btn btn-primary" data-action="fake-sent">Enviar invitaciones</button></div>`); },
    'copy-code': () => toast('Código copiado'),
  });

  function tabMuro(r) {
    const posts = [...(S.wallPosts[r.id] || []), ...D.wall];
    return `<div class="grid-2"><div class="stack">
      <form class="card" data-submit="wall-post" data-room="${r.id}" style="display:grid;gap:10px"><div class="row">${avatarHtml('sm')}<b>Compartí algo con el aula</b></div><textarea class="textarea" name="t" placeholder="${S.role === 'docente' ? 'Un aviso, una pregunta o un recordatorio…' : 'Hacé una consulta o compartí una idea…'}"></textarea><div class="row between"><span class="small muted">${icon('shield')} Se publica para todo el aula.</span><button class="btn btn-primary btn-sm">Publicar</button></div></form>
      ${posts.map((p) => `<article class="card post">${p.pinned ? `<span class="chip warn" style="width:max-content">${icon('pin')} Fijado</span>` : ''}<div class="meta"><span class="avatar sm ${p.role === 'Docente' ? '' : 'sky'}">${p.initials}</span><div class="grow"><b>${p.author}</b> <span class="chip">${p.role}</span><br><span class="small muted">${p.when}</span></div>${S.role === 'docente' ? `<button class="icon-btn" aria-label="Opciones" data-action="post-menu">${icon('more')}</button>` : ''}</div><p>${esc(p.text)}</p>
        ${p.replies.map((x) => `<div class="reply"><b class="small">${x.author}</b><p class="small">${esc(x.text)}</p></div>`).join('')}<button class="btn-text small" style="justify-self:start">Responder</button></article>`).join('')}</div>
      <aside class="card"><h3>Reglas del muro</h3><ul class="small muted" style="padding-left:18px;display:grid;gap:6px;margin:10px 0 0"><li>Cada persona edita o borra lo suyo.</li><li>${S.role === 'docente' ? 'Como docente podés fijar, ocultar o borrar publicaciones.' : 'Tu docente modera el muro.'}</li><li>Las consultas aparecen en «Por acompañar» de la docente.</li></ul></aside></div>`;
  }
  Object.assign(A, {
    'wall-post': (f) => { const t = f.t.value.trim(); if (!t) return; (S.wallPosts[f.dataset.room] ||= []).unshift({ author: user().name, initials: user().initials, role: user().role, when: 'Recién', text: t, replies: [] }); render(); toast('Publicado en el muro'); },
    'post-menu': (el) => { const r = el.getBoundingClientRect(); const m = document.createElement('div'); m.className = 'menu'; m.style.cssText = `top:${r.bottom + window.scrollY + 6}px;left:${r.right - 260}px`; m.innerHTML = `<button data-action="menu-done" data-m="Publicación fijada">${icon('pin')} Fijar</button><button data-action="menu-done" data-m="Publicación oculta para el aula">${icon('eye')} Ocultar</button><button data-action="menu-done" data-m="Publicación eliminada">${icon('trash')} Eliminar</button>`; $('.menu')?.remove(); document.body.append(m); },
    'menu-done': (el) => { $('.menu')?.remove(); toast(el.dataset.m); },
  });

  function tabBiblioteca(r) {
    const items = r.id === 'bio' ? D.library : r.units.flatMap((u) => u.topics.flatMap((t) => t.materials.map((m) => ({ ...m, kind: m.k === 'PDF' ? 'pdf' : 'doc', topic: t.name, linked: t.activities[0] }))));
    return `<div class="section-head"><div><h2>Biblioteca</h2><p class="muted">Materiales publicados para el aula, vinculados a temas y actividades.</p></div>${S.role === 'docente' ? `<div class="row"><a class="btn btn-ghost" href="#/foxy">${icon('spark')} Crear con Foxy</a><button class="btn btn-primary" data-action="upload-fake">${icon('upload')} Subir archivo</button></div>` : ''}</div>
    <section class="card">${items.length ? items.map((m) => `<div class="list-item"><span class="file-ico ${m.kind}">${m.k}</span><div class="grow"><b>${esc(m.t)}</b><br><span class="small muted">${esc(m.topic)} · ${m.s}${m.linked ? ` · Vinculado a «${esc(m.linked)}»` : ''}</span></div>
      <button class="btn btn-sm btn-ghost" data-action="${m.kind === 'map' ? 'open-library-schema' : 'open-doc-preview'}" data-t="${esc(m.t)}">${icon('eye')} Ver</button>${S.role === 'estudiante' && m.kind === 'map' ? `<button class="btn btn-sm btn-ghost" data-action="save-to-folder">${icon('folder')} Guardar en mi carpeta</button>` : `<button class="btn btn-sm btn-ghost" data-action="fake-download">${icon('download')}</button>`}</div>`).join('') : '<div class="empty"><img src="assets/img/empty-320.webp" alt=""><b>Todavía no hay materiales</b></div>'}</section>`;
  }
  Object.assign(A, {
    'fake-download': () => toast('Descarga simulada', 'download'),
    'save-to-folder': () => toast('Guardado en tu carpeta vinculada «Biología: la célula»', 'folder'),
    'open-doc-preview': (el) => openModal(`${modalHead(el.dataset.t, 'Vista previa')}<div class="modal-body">${window.FM_DOCS.sampleDoc(el.dataset.t)}</div><div class="modal-foot"><span class="small muted">Vista previa simulada</span><button class="btn btn-ghost" data-action="fake-download">${icon('download')} Descargar</button></div>`, { cls: '' }),
    'open-library-schema': () => { const m = openModal(`${modalHead('Esquema: organelas y funciones', 'Esquema interactivo publicado en la Biblioteca')}<div class="modal-body" id="lib-schema"></div>`); m.style.width = 'min(920px,100%)'; window.FM_SCHEMA.mount($('#lib-schema'), 'mapa'); },
  });

  function tabActividades(r) {
    const acts = D.activities.filter((a) => a.room === r.id);
    const doc = S.role === 'docente';
    return `<div class="section-head"><div><h2>Actividades</h2><p class="muted">${doc ? 'Borradores, publicadas y entregas por corregir.' : 'Tus actividades asignadas.'}</p></div>${doc ? `<button class="btn btn-primary" data-action="new-activity">${icon('plus')} Crear actividad</button>` : ''}</div>
    <section class="card">${acts.length ? acts.filter((a) => doc || a.status === 'Publicada').map((a) => `<div class="list-item"><span class="file-ico doc">${icon(a.type === 'Cuestionario' ? 'clipboard' : 'edit')}</span><div class="grow"><b>${esc(a.title)}</b><br><span class="small muted">${a.type} · cierra ${a.due}${doc ? ` · ${a.delivered} de ${a.total} entregas` : ''}</span></div>
      <span class="chip ${a.status === 'Borrador' ? 'yellow' : 'ok'}">${doc ? a.status : a.studentState}</span>
      ${doc ? (a.status === 'Borrador' ? `<button class="btn btn-sm btn-primary" data-action="publish-activity">Publicar</button>` : `<a class="btn btn-sm btn-ghost" href="#/correccion/${a.id}">Corregir</a>`) : `<a class="btn btn-sm btn-ghost" href="#/actividad/${a.id}">Abrir</a>`}</div>`).join('') : '<div class="empty"><img src="assets/img/empty-320.webp" alt=""><b>No hay actividades todavía</b></div>'}</section>`;
  }
  A['publish-activity'] = () => openModal(`${modalHead('Publicar actividad')}<div class="modal-body"><p>Al publicar, los ${room('bio').students} estudiantes del aula van a ver la consigna y la fecha de cierre.</p><p class="small muted">Después de publicada, sólo podés extender el plazo.</p></div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="fake-published">Publicar</button></div>`);
  A['fake-published'] = () => { closeModal(); toast('Actividad publicada y avisada al aula (simulado)'); };

  function tabProgreso(r) {
    if (S.role === 'estudiante') {
      return `<div class="grid-2"><section class="card stack"><h2 style="font-size:22px">Mi progreso en ${esc(r.name)}</h2>
        <div class="grid-2" style="grid-template-columns:repeat(3,1fr);gap:10px"><div class="kpi"><span class="muted small">Actividades</span><b>4 de 5</b></div><div class="kpi"><span class="muted small">Promedio publicado</span><b>8,0</b></div><div class="kpi"><span class="muted small">Plan del aula</span><b>2 / 7</b></div></div>
        <p class="small muted">Completar actividades, rendimiento y avance del plan son medidas distintas.</p>
        ${['Cuestionario: partes de la célula · 8/10', 'Informe de laboratorio · 9', 'TP: observación de hojas · Sin entregar'].map((x) => `<div class="list-item">${icon('check')}<span>${x}</span></div>`).join('')}</section>
        <section class="card stack"><h3>Estrategia compartida con tu docente</h3><p class="muted small">Desde tu carpeta vinculada elegís qué compartir. Podés retirarlo cuando quieras.</p><div class="list-item"><span class="grow"><b>«Practicar Exposición dos veces por semana»</b><br><span class="small muted">Compartida el 22 nov</span></span><button class="btn btn-sm btn-ghost" data-action="menu-done" data-m="Estrategia retirada">Retirar</button></div></section></div>`;
    }
    return `<div class="section-head"><div><h2>Progreso del aula</h2><p class="muted">Ficha por estudiante: entregas, rendimiento y evidencia.</p></div><button class="btn btn-ghost" data-action="writing-analysis">${icon('spark')} Analizar escritura</button></div>
      <section class="card table-wrap"><table class="table"><thead><tr><th>Estudiante</th><th>Entregas</th><th>Promedio</th><th>Prioridad</th><th></th></tr></thead><tbody>
      ${D.students.map((s) => `<tr><td><div class="row"><span class="avatar sm mint">${s.initials}</span><b>${s.name}</b></div></td><td>${s.done}</td><td>${s.avg ?? '—'}</td><td><span class="light ${s.level}" style="display:inline-block"></span></td><td><button class="btn btn-sm btn-ghost" data-action="semaforo-detail" data-i="${Math.min(3, D.semaforo.findIndex((x) => x.student === s.name) >= 0 ? D.semaforo.findIndex((x) => x.student === s.name) : 3)}">Ficha</button></td></tr>`).join('')}
      </tbody></table></section>`;
  }
  A['writing-analysis'] = async (el) => { el.innerHTML = '<span class="typing"><i></i><i></i><i></i></span> Analizando…'; await window.FM.sleep(1300); openModal(`${modalHead('Análisis de escritura', 'Informe: la luz en la fotografía · 5 entregas')}<div class="modal-body"><div class="callout" style="background:var(--sky);padding:14px;border-radius:12px"><b>Patrón frecuente</b><p class="small">3 de 5 estudiantes describen la exposición sin vincularla con el tiempo de obturación.</p></div><div class="callout" style="background:var(--yellow);padding:14px;border-radius:12px"><b>Sugerencia para la próxima clase</b><p class="small">Una actividad corta comparando dos fotos con distinta velocidad.</p></div><p class="small muted">Usa tu cuota de IA. Es una sugerencia privada: no se publica ni modifica notas.</p></div>`); render(); };

  function tabEstudiantes(r) {
    return `<div class="grid-2"><section class="card"><div class="section-head" style="margin-bottom:12px"><h2 style="font-size:22px">Estudiantes (${r.students})</h2><button class="btn btn-primary btn-sm" data-action="invite" data-room="${r.id}">${icon('plus')} Invitar</button></div>
      ${r.students ? D.students.map((s) => `<div class="list-item"><span class="avatar sm sky">${s.initials}</span><b class="grow">${s.name}</b><button class="icon-btn" aria-label="Opciones" data-action="post-menu">${icon('more')}</button></div>`).join('') : '<div class="empty"><img src="assets/img/empty-320.webp" alt=""><b>Todavía no hay estudiantes</b><span>Compartí el código de acceso para que se unan.</span></div>'}</section>
      <section class="card stack"><h3>Código de acceso</h3><div class="code-box">${r.code}</div><p class="small muted">Lo ingresan desde «Mis aulas → Ingresar con código». Confirmar el aula antes de unirse evita errores.</p><h3>Invitaciones pendientes</h3><div class="list-item"><span class="grow">juan.ejemplo@ejemplo.edu</span><span class="chip yellow">Pendiente</span></div></section></div>`;
  }
  function tabAjustes(r) {
    return `<section class="card stack" style="max-width:720px"><h2 style="font-size:22px">Ajustes del aula</h2>
      <div class="field"><label>Nombre</label><input class="input" value="${esc(r.name)}"></div>
      <div class="list-item"><span class="grow"><b>Permitir consultas en el muro</b><br><span class="small muted">Los estudiantes pueden publicar.</span></span><button class="toggle" role="switch" aria-checked="true" data-action="toggle-switch" aria-label="Permitir consultas"></button></div>
      <div class="list-item"><span class="grow"><b>Zona horaria</b><br><span class="small muted">Buenos Aires · fija desde la creación</span></span>${icon('lock')}</div>
      <hr class="divider"><div class="row between"><span><b>Archivar aula</b><br><span class="small muted">Queda en sólo lectura y se conserva el historial.</span></span><button class="btn btn-ghost" data-action="menu-done" data-m="Simulado: el aula no se archivó en la maqueta">${icon('lock')} Archivar</button></div></section>`;
  }
  A['toggle-switch'] = (el) => el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true');

  /* ======================= CORRECCIÓN (docente) ======================= */
  route(/^\/correccion\/([\w-]+)(?:\?s=(\w+))?$/, (aid, sid) => {
    const a = D.activities.find((x) => x.id === aid) || D.activities[1];
    const subs = D.submissions; const s = subs.find((x) => x.id === sid) || subs[0];
    return `<div class="page">
      <nav class="crumbs"><a href="#/aula/${a.room}/actividades">${room(a.room).name}</a>${icon('chevR')}<span>${esc(a.title)}</span></nav>
      <div class="section-head"><div><h2>Corregir entregas</h2><p class="muted">La corrección es privada hasta que la publiques.</p></div><span class="chip">${a.corrected} de ${a.delivered} corregidas</span></div>
      <div class="plan-layout" style="grid-template-columns:280px 1fr">
        <section class="card" style="padding:12px">${subs.map((x) => `<a class="topic" href="#/correccion/${a.id}?s=${x.id}" aria-current="${x.id === s.id}" style="text-decoration:none;color:inherit"><span class="avatar sm mint">${x.initials}</span><span class="grow"><b>${x.student}</b><small>${x.state}</small></span></a>`).join('')}</section>
        <section class="card stack">
          <div class="row between"><div class="row"><span class="avatar mint">${s.initials}</span><div><b>${s.student}</b><br><span class="small muted">Entregado ${s.when}</span></div></div><span class="chip">${s.state}</span></div>
          <div class="kpi" style="background:#fff"><span class="label">Respuesta del estudiante</span><p>${esc(s.text)}</p></div>
          <div class="feedback" id="ai-assist"><h4>${icon('spark')} Asistencia de Foxy</h4><p class="small">Pedile a Foxy una propuesta de devolución según los criterios. Vos decidís qué queda.</p><button class="btn btn-ghost btn-sm" style="justify-self:start" data-action="grade-assist">Sugerir devolución</button></div>
          <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:12px">
            ${[['Usa vocabulario técnico', 'Logrado'], ['Relaciona apertura, tiempo e ISO', 'En proceso'], ['Justifica con su foto', 'Logrado'], ['Claridad de la redacción', 'Logrado']].map(([c, v]) => `<div class="field"><label class="small">${c}</label><select class="select"><option ${v === 'Logrado' ? 'selected' : ''}>Logrado</option><option ${v === 'En proceso' ? 'selected' : ''}>En proceso</option><option>No logrado</option></select></div>`).join('')}
          </div>
          <div class="field"><label>Devolución para ${s.student.split(' ')[0]}</label><textarea class="textarea" id="fb-text" style="min-height:110px">Muy buena observación del contraste.</textarea></div>
          <div class="row between wrap"><div class="field" style="width:140px"><label>Nota</label><input class="input" value="8"></div><div class="row"><button class="btn btn-ghost" data-action="menu-done" data-m="Corrección guardada en privado">Guardar privada</button><button class="btn btn-primary" data-action="publish-grade">Publicar devolución</button></div></div>
        </section></div></div>`;
  }, { title: 'Corrección', role: 'docente' });
  Object.assign(A, {
    'grade-assist': async () => {
      const box = $('#ai-assist'); box.innerHTML = `<h4>${icon('spark')} Asistencia de Foxy</h4><span class="typing"><i></i><i></i><i></i></span>`;
      await window.FM.sleep(1200);
      box.innerHTML = `<h4>${icon('spark')} Propuesta de Foxy</h4><p class="small">Reconocé que relaciona apertura y contraste con un ejemplo propio. Para mejorar: falta explicar por qué la velocidad de 1/250 alcanza con esa apertura. Sugerencia: <b>En proceso</b> en «Relaciona apertura, tiempo e ISO».</p><div class="row"><button class="btn btn-sm btn-primary" data-action="use-suggestion">Usar en la devolución</button><span class="small muted">Sugerencia privada · no se publica sola</span></div>`;
    },
    'use-suggestion': () => { $('#fb-text').value = 'Muy buena observación del contraste: se nota que entendiste cómo la luz lateral marca las sombras. Para la próxima, contá por qué 1/250 alcanza con f/2.8: ahí está la relación entre apertura y tiempo.'; toast('Sugerencia copiada: editala antes de publicar', 'edit'); },
    'publish-grade': () => openModal(`${modalHead('Publicar devolución')}<div class="modal-body"><p>El estudiante va a ver la nota y la devolución, y recibe un aviso.</p></div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="fake-published-grade">Publicar</button></div>`),
    'fake-published-grade': () => { closeModal(); toast('Devolución publicada (simulado)'); },
  });

  /* ======================= ACTIVIDAD (estudiante) ======================= */
  const QZ = { i: 0, ans: {}, done: false };
  const quiz = [
    { q: '¿Qué estructura controla lo que entra y sale de la célula?', o: ['Núcleo', 'Membrana plasmática', 'Ribosoma', 'Pared celular'], c: 1 },
    { q: '¿Dónde se encuentra el material genético en una célula eucariota?', o: ['En el citoplasma, libre', 'En el núcleo', 'En la membrana', 'En las vacuolas'], c: 1 },
    { q: 'Las mitocondrias producen energía para la célula.', o: ['Verdadero', 'Falso'], c: 0 },
    { q: '¿Qué organela tiene la célula vegetal y no la animal?', o: ['Mitocondria', 'Cloroplasto', 'Núcleo', 'Ribosoma'], c: 1 },
  ];
  route(/^\/actividad\/([\w-]+)$/, (aid) => {
    const a = D.activities.find((x) => x.id === aid) || D.activities[0];
    if (a.id === 'informe-luz') return `<div class="page"><nav class="crumbs"><a href="#/aula/foto/actividades">Fotografía y luz</a>${icon('chevR')}<span>${a.title}</span></nav>
      <section class="card stack"><span class="chip ok" style="width:max-content">${icon('check')} Devolución publicada</span><h2>${a.title}</h2>
      <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:12px"><div class="kpi"><span class="muted small">Nota</span><b>9</b></div><div class="kpi"><span class="muted small">Entregado</span><b>23 nov, 10:59</b></div></div>
      <div class="feedback ok"><h4>${icon('chat')} Devolución de Lucía Demo</h4><p>Muy buena observación del contraste: se nota que entendiste cómo la luz lateral marca las sombras. Para la próxima, contá por qué 1/250 alcanza con f/2.8.</p></div>
      <a class="btn btn-ghost" style="justify-self:start" href="#/carpeta/foto">${icon('folder')} Practicar esto en mi carpeta</a></section></div>`;
    if (a.type !== 'Cuestionario') return `<div class="page"><nav class="crumbs"><a href="#/aula/${a.room}/actividades">${room(a.room).name}</a>${icon('chevR')}<span>${a.title}</span></nav>
      <section class="card stack"><span class="chip warn" style="width:max-content">Borrador guardado</span><h2>${a.title}</h2><p class="muted">Cierra ${a.due}</p>
      <div class="kpi" style="background:#fff"><b class="label">Consigna</b><p>Leé el cuento y explicá en no más de 300 palabras cómo construye Quiroga el clima de tensión. Citá dos fragmentos.</p></div>
      <div class="field"><label>Tu respuesta</label><textarea class="textarea" style="min-height:180px">Desde el principio el narrador muestra a Alicia cada vez más débil…</textarea></div>
      <div class="row between"><button class="btn btn-ghost">${icon('attach')} Adjuntar archivo</button><div class="row"><button class="btn btn-ghost" data-action="menu-done" data-m="Borrador guardado">Guardar borrador</button><button class="btn btn-primary" data-action="confirm-submit">Entregar</button></div></div></section></div>`;
    const q = quiz[QZ.i];
    if (QZ.done) {
      const ok = quiz.filter((x, i) => QZ.ans[i] === x.c).length;
      return `<div class="page"><section class="card stack" style="max-width:720px;margin:0 auto;text-align:center;justify-items:center"><img src="assets/img/success-320.webp" alt="" style="width:150px"><h2>¡Entregado!</h2><p class="muted">Respondiste ${Object.keys(QZ.ans).length} de ${quiz.length} preguntas. La corrección automática queda en revisión de tu docente antes de publicarse.</p><p class="small muted">(En la maqueta: ${ok} de ${quiz.length} correctas.)</p><div class="row"><a class="btn btn-ghost" href="#/inicio">Volver al inicio</a><a class="btn btn-primary" href="#/carpeta/bio">${icon('folder')} Repasar en Mi estudio</a></div><button class="btn-text" data-action="quiz-reset">Reiniciar demo</button></section></div>`;
    }
    return `<div class="page" style="max-width:820px"><nav class="crumbs"><a href="#/aula/bio/actividades">Biología 3.° B</a>${icon('chevR')}<span>${a.title}</span></nav>
      <section class="card stack"><div class="row between"><span class="chip info">${icon('clipboard')} Cuestionario · cierra ${a.due}</span><span class="small muted">Respuestas guardadas</span></div>
        <div class="steps">${quiz.map((_, i) => `<button data-action="quiz-go" data-i="${i}" class="${QZ.ans[i] !== undefined ? 'answered' : ''}" aria-current="${i === QZ.i}">${i + 1}</button>`).join('')}</div>
        <span class="small muted">Pregunta ${QZ.i + 1} de ${quiz.length}</span><h2 style="font-size:22px">${q.q}</h2>
        <div class="stack">${q.o.map((o, j) => `<button class="option" data-action="quiz-pick" data-j="${j}" aria-pressed="${QZ.ans[QZ.i] === j}"><span class="letter">${'ABCD'[j]}</span>${o}</button>`).join('')}</div>
        <div class="row between"><button class="btn btn-ghost" data-action="quiz-go" data-i="${Math.max(0, QZ.i - 1)}" ${QZ.i === 0 ? 'disabled' : ''}>Atrás</button>${QZ.i < quiz.length - 1 ? `<button class="btn btn-primary" data-action="quiz-go" data-i="${QZ.i + 1}">Siguiente pregunta</button>` : `<button class="btn btn-primary" data-action="confirm-submit">Entregar cuestionario</button>`}</div></section></div>`;
  }, { title: 'Actividad', role: 'estudiante' });
  Object.assign(A, {
    'quiz-go': (el) => { QZ.i = +el.dataset.i; render(); },
    'quiz-pick': (el) => { QZ.ans[QZ.i] = +el.dataset.j; render(); },
    'quiz-reset': () => { QZ.i = 0; QZ.ans = {}; QZ.done = false; render(); },
    'confirm-submit': () => openModal(`${modalHead('¿Entregar ahora?')}<div class="modal-body"><p>Después de entregar no vas a poder cambiar tus respuestas.</p></div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Seguir revisando</button><button class="btn btn-primary" data-action="do-submit">Entregar</button></div>`),
    'do-submit': () => { closeModal(); QZ.done = true; render(); toast('Entrega confirmada'); },
  });

  /* ======================= AGENDA ======================= */
  route(/^\/agenda$/, () => {
    const evs = [...D.events, ...S.createdEvents].filter((e) => e.roles.includes(S.role));
    const sel = S.agendaDay; const dayEvs = evs.filter((e) => e.day === sel);
    const cells = []; for (let i = 26; i <= 31; i++) cells.push({ n: i, out: true }); for (let i = 1; i <= 30; i++) cells.push({ n: i }); for (let i = 1; i <= 6; i++) cells.push({ n: i, out: true });
    return `<div class="page">
      <section class="hero" style="min-height:220px"><img class="bg" src="${img('agenda-hero-960.webp')}" alt=""><div class="hero-content"><h1>Mi agenda</h1><p class="lead">${S.role === 'docente' ? 'Tus clases, tus ideas y un momento para vos.' : 'Tus plazos, tus repasos y tus planes.'}</p><button class="btn btn-primary" data-action="new-event" style="justify-self:start">${icon('plus')} Crear evento</button></div></section>
      <div class="agenda-layout">
        <section class="card" style="padding:0;overflow:hidden">
          <div class="row between wrap" style="padding:18px 20px"><div class="row"><button class="icon-btn" aria-label="Mes anterior">${icon('arrowL')}</button><h2 style="font-size:24px">Noviembre <span style="font-weight:500">2026</span></h2><button class="icon-btn" aria-label="Mes siguiente">${icon('arrowR')}</button></div>
            <div class="tabs">${['Mes', 'Semana', 'Día'].map((v) => `<button aria-selected="${S.agendaView === v}" data-action="agenda-view" data-v="${v}">${v}</button>`).join('')}</div></div>
          <div class="row between" style="padding:0 20px 12px"><span class="small muted">${icon('lock')} Agenda personal</span><button class="btn-text" data-action="agenda-today">${icon('calendar')} Hoy</button></div>
          <div class="month">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="dow">${d}</div>`).join('')}
          ${cells.map((c) => { const es = c.out ? [] : evs.filter((e) => e.day === c.n); return `<button class="day ${c.out ? 'out' : ''} ${!c.out && c.n === 24 ? 'today' : ''}" ${c.out ? 'tabindex="-1"' : `data-action="agenda-day" data-d="${c.n}" aria-pressed="${c.n === sel}"`}><span>${c.n}</span>${es.slice(0, 2).map((e) => `<span class="ev-pill ${e.kind === 'class' ? '' : e.kind}">${e.start} ${esc(e.title)}</span>`).join('')}${es.length > 2 ? `<span class="small muted">+${es.length - 2} más</span>` : ''}</button>`; }).join('')}</div>
        </section>
        <section class="day-widget"><div class="head"><div class="row"><div class="cal-ico"><span>Nov</span><b>${sel}</b></div><div><span class="small muted" style="font-weight:800">Tu día, a simple vista</span><br><b style="font-size:22px">${['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo', 'Lunes'][sel] || 'Día'} ${sel}</b><br><span class="small muted">Noviembre de 2026 · ${dayEvs.length} eventos</span></div></div></div>
          <div style="padding:20px;display:grid;gap:12px">${dayEvs.length ? dayEvs.map((e) => `<div class="event"><div class="time">${e.start}<small>${e.end}</small></div><div class="box ${e.kind === 'class' ? '' : e.kind}"><small>${e.label}</small><br><b>${esc(e.title)}</b>${e.note ? `<br><span class="small muted">${e.note}</span>` : ''}</div></div>`).join('') : '<div class="empty"><b>Un espacio para lo que te gusta.</b><span class="small">Agendá un repaso, una idea o un momento para vos.</span></div>'}
          <button class="btn btn-ghost" data-action="new-event">${icon('plus')} Agregar para este día</button><span class="small muted">${icon('lock')} Tus eventos son personales.</span></div></section>
      </div></div>`;
  }, { title: 'Agenda' });
  Object.assign(A, {
    'agenda-day': (el) => { S.agendaDay = +el.dataset.d; render(); },
    'agenda-today': () => { S.agendaDay = 24; render(); },
    'agenda-view': (el) => { S.agendaView = el.dataset.v; render(); if (el.dataset.v !== 'Mes') toast('En la maqueta sólo está armada la vista de mes', 'calendar'); },
    'new-event': () => openModal(`${modalHead('Crear evento')}<form data-submit="save-event" class="modal-body"><div class="field"><label>Título</label><input class="input" name="t" value="Preparar clase de fotosíntesis" required></div>
      <div class="grid-2" style="grid-template-columns:1fr 1fr 1fr;gap:10px"><div class="field"><label>Día</label><input class="input" name="d" type="number" min="1" max="30" value="${S.agendaDay}"></div><div class="field"><label>Desde</label><input class="input" name="s" value="17:00"></div><div class="field"><label>Hasta</label><input class="input" name="e" value="18:00"></div></div>
      <div class="field"><label>Recordatorio</label><select class="select"><option>30 minutos antes</option><option>1 hora antes</option><option>1 día antes</option></select></div>
      ${S.role === 'docente' ? `<div class="field"><label>Contexto académico (opcional)</label><select class="select"><option>Sin aula</option>${allRooms().map((r) => `<option>${esc(r.name)}</option>`).join('')}</select></div>` : ''}
      <div class="row between"><span class="small muted">${icon('lock')} Sólo lo ves vos.</span><button class="btn btn-primary">Guardar evento</button></div></form>`),
    'save-event': (f) => { S.createdEvents.push({ day: +f.d.value, start: f.s.value, end: f.e.value, title: f.t.value, kind: 'personal', label: 'Actividad personal', roles: [S.role] }); S.agendaDay = +f.d.value; closeModal(); if (location.hash !== '#/agenda') location.hash = '#/agenda'; else render(); toast('Evento guardado en tu agenda'); },
  });

  /* ======================= NOTIFICACIONES ======================= */
  route(/^\/notificaciones$/, () => {
    const list = D.notifications[S.role];
    return `<div class="page" style="max-width:860px"><div class="section-head"><div><h2 style="font-size:32px">Notificaciones</h2><p class="muted">Tus avisos. Abrí cada uno para ir al lugar indicado.</p></div><button class="btn btn-ghost" data-action="read-all">${icon('check')} Marcar todo como leído</button></div>
      <div class="tabs"><button aria-selected="true">Todas</button><button aria-selected="false">Sin leer</button><button aria-selected="false">${S.role === 'docente' ? 'Entregas' : 'Invitaciones'}</button></div>
      <section>${list.map((n, i) => { const unread = n.unread && !S.readNotifs.has(`${S.role}-${i}`); return `<div class="notif ${unread ? 'unread' : ''}"><span class="n-ico">${icon(n.icon)}</span><div><b>${esc(n.title)}</b><br><span class="small muted">${n.when}</span></div>
        ${n.invite ? `<div class="row"><button class="btn btn-sm btn-ghost" data-action="invite-reply" data-ok="0">Rechazar</button><button class="btn btn-sm btn-primary" data-action="invite-reply" data-ok="1">Aceptar</button></div>` : `<a class="btn btn-sm btn-ghost" href="${n.to}" data-action="open-notif" data-i="${i}">Abrir</a>`}</div>`; }).join('')}</section></div>`;
  }, { title: 'Notificaciones' });
  Object.assign(A, {
    'read-all': () => { D.notifications[S.role].forEach((_, i) => S.readNotifs.add(`${S.role}-${i}`)); render(); toast('Todo leído'); },
    'open-notif': (el) => { S.readNotifs.add(`${S.role}-${el.dataset.i}`); location.hash = el.getAttribute('href'); },
  });

  /* ======================= PERFIL ======================= */
  route(/^\/perfil$/, () => {
    const avs = ['foxy-classic.webp', 'foxy-reader.webp', 'foxy-explorer.webp', 'foxy-creative.webp'];
    return `<div class="page" style="max-width:900px"><section class="hero" style="min-height:200px"><img class="bg" src="${img('profile-640.webp')}" alt="" style="object-fit:contain;object-position:right"><div class="hero-content"><span class="eyebrow">Tu cuenta</span><h1 style="font-size:40px">Perfil</h1><p class="lead">${user().name} · ${user().role}</p></div></section>
      <section class="card stack"><h3>Avatar</h3><div class="avatar-pick"><button aria-pressed="${!S.avatar}" data-action="pick-avatar" data-a="" style="display:grid;place-items:center;background:#ffcc4d;font-weight:900">${user().initials}</button>${avs.map((a) => `<button aria-pressed="${S.avatar === img(a)}" data-action="pick-avatar" data-a="${img(a)}"><img src="${img(a)}" alt="Foxy"></button>`).join('')}</div>
        <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:12px"><div class="field"><label>Nombre</label><input class="input" value="${user().first}"></div><div class="field"><label>Apellido</label><input class="input" value="Demo"></div></div>
        <div class="field"><label>Correo</label><input class="input" value="${user().email}" disabled></div><button class="btn btn-primary" style="justify-self:start" data-action="menu-done" data-m="Cambios guardados">Guardar cambios</button></section>
      <section class="card stack"><h3>Seguridad</h3><div class="list-item">${icon('lock')}<span class="grow"><b>Contraseña</b><br><span class="small muted">Cambiala cuando quieras</span></span><button class="btn btn-sm btn-ghost">Cambiar</button></div><div class="list-item">${icon('logout')}<span class="grow"><b>Cerrar sesión</b></span><a class="btn btn-sm btn-ghost" href="#/acceso">Salir</a></div>
        <div class="list-item">${icon('trash')}<span class="grow"><b>Eliminar cuenta</b><br><span class="small muted">14 días de gracia para arrepentirte. (Función detrás de una bandera apagada.)</span></span><button class="btn btn-sm btn-ghost" disabled>No disponible</button></div></section></div>`;
  }, { title: 'Perfil' });
  A['pick-avatar'] = (el) => { S.avatar = el.dataset.a || null; persist(); render(); toast('Avatar actualizado'); };
})();
