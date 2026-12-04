/* Foxy AI (docente), Mi estudio y carpetas con Foxy (estudiante). Respuestas pregrabadas, sin proveedor real. */
(() => {
  const { D, S, A, icon, esc, $, $$, room, allRooms, toast, openModal, closeModal, openDrawer, modalHead, route, render, sleep, avatarHtml } = window.FM;
  const img = D.img;
  const { docs, renderDoc } = window.FM_DOCS;

  /* ---------- Estado de los espacios de trabajo ---------- */
  const WS = { foxy: { msgs: [], panel: null, ctx: 'general', creations: [] } };
  const folderWS = (id) => (WS[id] ||= { msgs: [], panel: null, topics: [], creations: [], suggested: false });
  const curWS = () => (location.hash.startsWith('#/carpeta/') ? folderWS(location.hash.split('/')[2]) : WS.foxy);
  const folder = (id) => D.folders.find((f) => f.id === id);

  function rerender() {
    const cs = $('.chat-scroll')?.scrollTop; const ps = $('.panel')?.scrollTop;
    render();
    if (cs != null && $('.chat-scroll')) $('.chat-scroll').scrollTop = cs;
    if (ps != null && $('.panel')) $('.panel').scrollTop = ps;
  }
  const scrollChat = () => { const c = $('.chat-scroll'); if (c) c.scrollTop = c.scrollHeight; };

  /* ---------- Guiones de Foxy ---------- */
  const T = {
    // Docente
    plan: { ask: 'Ayudame a planificar una clase de 80 minutos sobre la fotosíntesis para Biología 3.° B.', blocks: [['p', 'Te propongo una clase en tres momentos, pensada para que el grupo construya la idea antes de nombrarla.'], ['ul', ['<b>Inicio:</b> una pregunta disparadora y registro de hipótesis.', '<b>Desarrollo:</b> lectura guiada + esquema interactivo proyectado.', '<b>Cierre:</b> revisión de hipótesis y ticket de salida.']], ['p', 'Usé el plan del aula y el material de la Biblioteca. Revisalo y ajustá los tiempos a tu grupo.']], art: { type: 'doc', key: 'plan', ico: 'calendar', tone: 't-rose', kind: 'Plan de clase' } },
    actividad: { ask: 'Quiero una actividad práctica para comparar célula animal y vegetal.', blocks: [['p', 'Armé una consigna en dos partes: observación guiada y un cuadro comparativo que el grupo completa en parejas.'], ['p', 'Incluí <b>3 criterios de corrección</b> para que la devolución sea más ágil. Queda como <b>borrador privado</b> hasta que lo publiques.']], art: { type: 'quiz', ico: 'edit', tone: 't-peach', kind: 'Actividad', title: 'Actividad: célula animal y vegetal' } },
    quiz: { ask: 'Armá un quiz de 6 preguntas sobre partes de la célula, con una de desarrollo.', blocks: [['p', 'Listo. Combiné tipos de pregunta para ver distintas formas de entender el tema:'], ['ul', ['2 de opción única', '1 de verdadero o falso', '2 de selección múltiple', '1 de desarrollo con criterios']], ['p', 'Cada opción incorrecta tiene una devolución que explica el error. Podés editar todo antes de llevarlo al aula.']], art: { type: 'quiz', ico: 'clipboard', tone: 't-mint', kind: 'Quiz · 6 preguntas', title: 'Quiz: partes de la célula' } },
    rubrica: { ask: 'Necesito una rúbrica para el informe sobre la luz en la fotografía.', blocks: [['p', 'Te propongo 4 criterios con tres niveles cada uno. Los escribí en lenguaje que el grupo pueda entender si decidís compartirla.']], art: { type: 'doc', key: 'rubrica', ico: 'chart', tone: 't-sky', kind: 'Rúbrica' } },
    apunte: { ask: 'Prepará material para explicar la fotosíntesis.', blocks: [['p', '¡Dale! ¿Qué formato te sirve más para tu grupo?']], chips: [['Apunte breve', 'apunte2'], ['Material teórico por secciones', 'apunte2'], ['Guía de lectura', 'apunte2'], ['Ficha', 'apunte2']] },
    apunte2: { ask: null, blocks: [['p', 'Acá está el material teórico con el <b>formato FoxMind</b>: idea central en una frase, secciones cortas, recuadros «Para recordar» y glosario.'], ['p', 'Lo podés descargar en PDF o Word, o publicarlo en la Biblioteca de una o varias aulas.']], art: { type: 'doc', key: 'teorico', ico: 'book', tone: 't-sky', kind: 'Material teórico' } },
    visual: { ask: 'Quiero algo visual para explicar las partes de la célula.', blocks: [['p', '¿Qué te sirve más?']], chips: [['Esquema interactivo', 'esquema'], ['Imagen ilustrativa', 'imagen']] },
    esquema: { ask: null, blocks: [['p', 'Te dibujé un <b>mapa conceptual</b> de la célula. Tocá cada nodo para ver su explicación.'], ['p', 'Podés cambiarlo a árbol, proceso, línea de tiempo, cuadro comparativo o causa y consecuencia. Con <b>Presentar</b> lo proyectás en clase.']], art: { type: 'schema', topic: 'celula', ico: 'map', tone: 't-mint', kind: 'Esquema interactivo', title: 'Esquema: organelas y funciones' } },
    imagen: { ask: null, blocks: [['p', 'Generé una ilustración para acompañar la explicación. Revisala antes de compartirla.']], art: { type: 'image', ico: 'image', tone: 't-lav', kind: 'Imagen', title: 'Ilustración: laboratorio de biología' } },
    free: { ask: null, blocks: [['p', '¡Buena idea! Puedo ayudarte con eso. Para darte algo útil, elegí una forma de empezar:']], chips: [['Planificar una clase', 'plan'], ['Crear un quiz', 'quiz'], ['Preparar material', 'apunte']] },
    // Estudiante
    entender: { ask: 'Explicame Exposición con un ejemplo.', blocks: [['p', 'La <b>exposición</b> es cuánta luz llega al sensor cuando sacás la foto.'], ['p', 'Pensalo así: si sacás una foto de tu cuarto a la noche con poca luz, la cámara necesita <b>abrir más el diafragma</b> o <b>dejar entrar luz más tiempo</b>. Si no, sale oscura.'], ['p', 'Los tres controles que la definen son apertura, velocidad e ISO. Cuando subís uno, podés bajar otro y la foto queda igual de clara.']], chips: [['Con una analogía', 'analogia'], ['Con un esquema', 'esquemaLuz'], ['Con un ejemplo resuelto', 'resuelto']], chipsLabel: 'Explicámelo de otra forma' },
    analogia: { ask: 'Explicámelo con una analogía.', blocks: [['p', 'Imaginá que querés llenar un balde con agua de una canilla 🪣'], ['ul', ['<b>Apertura</b> = qué tanto abrís la canilla.', '<b>Velocidad</b> = cuánto tiempo la dejás abierta.', '<b>ISO</b> = usar un balde más chico: se llena antes, pero salpica (eso es el ruido).']], ['p', 'Un balde lleno justo es una foto bien expuesta. ¿Querés practicar con preguntas?']], chips: [['Sí, practicar', 'practicar']] },
    resuelto: { ask: 'Mostrame un ejemplo resuelto.', blocks: [['p', '<b>Situación:</b> la foto salió bien con f/4 y 1/125. Querés desenfocar más el fondo, así que pasás a f/2.8.'], ['ol', ['f/2.8 deja entrar el <b>doble</b> de luz que f/4.', 'Para compensar, necesitás la <b>mitad</b> de tiempo.', 'Entonces usás <b>1/250</b> y la foto queda igual de clara.']], ['p', 'Esa es la lógica de compensar: lo que ganás de un lado lo devolvés del otro.']] },
    esquemaLuz: { ask: 'Mostrámelo con un esquema.', blocks: [['p', 'Acá tenés el triángulo de exposición. Tocá cada nodo o activá <b>Ponete a prueba</b> para ver cuánto recordás.']], art: { type: 'schema', topic: 'luz', ico: 'map', tone: 't-mint', kind: 'Esquema interactivo', title: 'Esquema: triángulo de exposición' } },
    material: { ask: 'Quiero material de estudio sobre Exposición.', blocks: [['p', '¿En qué formato lo querés?']], chips: [['Resumen', 'material2'], ['Guía teórica', 'material2'], ['Ficha de repaso', 'material2'], ['Glosario', 'material2']] },
    material2: { ask: null, blocks: [['p', 'Te armé un resumen con el formato FoxMind. Es tuyo y queda guardado en esta carpeta. Podés descargarlo en PDF o Word.']], art: { type: 'doc', key: 'resumen', ico: 'file', tone: 't-sky', kind: 'Resumen' } },
    repaso: { ask: 'Organizame el repaso para la evaluación del 2 de diciembre.', blocks: [['p', 'Prioricé lo que te está costando y repartí repasos cortos, con días de descanso entre medio (repaso espaciado):'], ['ul', ['<b>Mié 25</b> · Exposición — 20 min de práctica', '<b>Vie 27</b> · Contraste — esquema + 5 preguntas', '<b>Dom 29</b> · Exposición — repaso espaciado', '<b>Lun 30</b> · Simulacro completo, sin nota']], ['p', 'Confirmalos y aparecen en tu Agenda con recordatorio.']], art: { type: 'repaso', ico: 'calendar', tone: 't-peach', kind: 'Plan de repaso', title: 'Repaso para el 2 de diciembre' } },
    freeS: { ask: null, blocks: [['p', 'Buena pregunta. Busqué en tus materiales y en los del aula vinculada.'], ['p', 'La <b>apertura</b> y el <b>ISO</b> cambian cuánta luz se registra, pero de forma distinta: la apertura deja entrar más luz real; el ISO amplifica la señal del sensor y por eso agrega ruido.']], chips: [['Practicar esto', 'practicar'], ['Hacer un esquema', 'esquemaLuz']] },
  };

  /* ---------- Envío y streaming ---------- */
  async function ask(key, userText) {
    const ws = curWS(); const t = T[key];
    const text = userText ?? t.ask;
    if (text) ws.msgs.push({ who: 'user', text: esc(text) });
    ws.busy = true; rerender(); scrollChat();
    const box = $('.chat-scroll'); if (!box) { ws.busy = false; return; }
    const m = document.createElement('div'); m.className = 'msg foxy';
    m.innerHTML = `<img src="${img('foxy-classic.webp')}" alt=""><div><span class="who">Foxy</span><div class="text"><span class="typing" aria-label="Foxy está escribiendo"><i></i><i></i><i></i></span></div></div>`;
    box.append(m); scrollChat();
    await sleep(850);
    const tx = m.querySelector('.text'); tx.innerHTML = '';
    for (const [tag, content] of t.blocks) {
      const items = Array.isArray(content) ? content : [content];
      const wrap = document.createElement(tag === 'p' ? 'div' : tag); tx.append(wrap);
      for (const c of items) {
        const el = document.createElement(tag === 'p' ? 'p' : 'li'); wrap.append(el);
        const plain = c.replace(/<[^>]+>/g, ''); const words = plain.split(' ');
        for (let i = 0; i < words.length; i += 3) { el.textContent = words.slice(0, i + 3).join(' '); scrollChat(); await sleep(22); }
        el.innerHTML = c;
      }
    }
    let art = null;
    if (t.art) { art = { ...t.art, id: `c${Date.now()}`, title: t.art.title || docs[t.art.key]?.title }; ws.creations.push(art); }
    ws.msgs.push({ who: 'foxy', blocks: t.blocks, art, chips: t.chips, chipsLabel: t.chipsLabel });
    ws.busy = false;
    if (art && window.innerWidth > 900) ws.panel = panelFor(art);
    rerender(); scrollChat();
  }
  const panelFor = (art) => (art.type === 'practice' ? null : { type: art.type, art });

  const blocksHtml = (blocks) => blocks.map(([tag, c]) => (Array.isArray(c) ? `<${tag}>${c.map((x) => `<li>${x}</li>`).join('')}</${tag}>` : `<p>${c}</p>`)).join('');
  const artCard = (a) => `<button class="artifact" data-action="open-art" data-id="${a.id}"><span class="a-ico ${a.tone}">${icon(a.ico)}</span><span class="grow"><small>${a.kind}</small><b>${esc(a.title)}</b>${a.type === 'practice' ? '<span class="btn btn-sm btn-primary" style="margin-top:6px">Abrir práctica</span>' : ''}</span>${icon('chevR')}</button>`;
  const msgsHtml = (ws) => ws.msgs.map((m) => m.who === 'user'
    ? `<div class="msg user"><div class="bubble"><small>Vos</small>${m.text}</div>${avatarHtml('sm lav')}</div>`
    : `<div class="msg foxy"><img src="${img('foxy-classic.webp')}" alt=""><div style="display:grid;gap:10px"><span class="who">Foxy</span><div class="text">${m.html || blocksHtml(m.blocks)}</div>
        ${m.art ? artCard(m.art) : ''}${m.art || m.sources ? `<span class="sources">${icon('book')} Fuentes consultadas · ${m.art?.type === 'image' ? 0 : 2}</span>` : ''}
        ${m.chips ? `${m.chipsLabel ? `<span class="small muted" style="font-weight:800">${m.chipsLabel}</span>` : ''}<div class="row wrap">${m.chips.map(([l, k]) => `<button class="pill-btn" data-action="ws-chip" data-k="${k}" data-l="${esc(l)}">${l}</button>`).join('')}</div>` : ''}</div></div>`).join('');

  Object.assign(A, {
    'ws-tool': (el) => { const k = el.dataset.k; closeModal(true); if (k === 'practicar' || k === 'evaluacion' || k === 'ejercicios') return practiceConfig(k); if (k === 'mapa' || k === 'cuesta') { curWS().panel = { type: k }; return rerender(); } ask(k); },
    'ws-chip': (el) => { const k = el.dataset.k; if (k === 'practicar') return practiceConfig('practicar'); ask(k, T[k].ask ?? el.dataset.l); },
    'open-art': (el) => { const ws = curWS(); const a = ws.creations.find((x) => x.id === el.dataset.id); closeModal(true); if (a.type === 'practice') ws.panel = { ...a.state, type: 'practice', art: a }; else ws.panel = panelFor(a); rerender(); },
    'close-panel': () => { curWS().panel = null; rerender(); },
    'new-chat': () => { const ws = curWS(); ws.msgs = []; ws.panel = null; rerender(); toast('Nuevo chat'); },
    'ws-history': () => openDrawer('Historial', `<input class="input" placeholder="Buscar en tus conversaciones">${D.chatHistory[S.role].map((h) => `<div class="list-item">${icon('chat')}<div class="grow"><b>${h.title}</b><br><span class="small muted">${h.ctx} · ${h.when}</span></div><button class="icon-btn" aria-label="Renombrar" data-action="menu-done" data-m="Renombrado (simulado)">${icon('edit')}</button></div>`).join('')}<p class="small muted">${icon('lock')} Tus conversaciones son privadas.</p>`),
    'ws-creations': () => { const ws = curWS(); openDrawer(`Creaciones (${ws.creations.length})`, ws.creations.length ? ws.creations.map((a) => artCard(a)).join('') : `<div class="empty"><img src="assets/img/empty-320.webp" alt=""><b>Todavía no hay creaciones</b><span class="small">Lo que Foxy prepare con vos aparece acá.</span></div>`); },
    'ws-tools-menu': (el) => {
      const r = el.getBoundingClientRect(); const m = document.createElement('div'); m.className = 'menu';
      m.style.cssText = `top:${r.bottom + 6}px;left:${Math.max(8, r.right - 280)}px;position:fixed`;
      m.innerHTML = toolList().map(([k, i, tone, t]) => `<button data-action="ws-tool" data-k="${k}"><span class="file-ico ${tone}" style="width:30px;height:30px">${icon(i)}</span>${t}</button>`).join('');
      $('.menu')?.remove(); document.body.append(m);
    },
    'ws-ctx': (el) => {
      if (S.role !== 'docente') return;
      const r = el.getBoundingClientRect(); const m = document.createElement('div'); m.className = 'menu';
      m.style.cssText = `top:${r.bottom + 6}px;left:${r.left}px;position:fixed`;
      m.innerHTML = `<button data-action="set-ctx" data-c="general">${icon('chat')} Ideas generales · tu biblioteca</button>${allRooms().map((x) => `<button data-action="set-ctx" data-c="${x.id}"><span class="dot" style="background:${x.color}"></span> ${esc(x.name)} · aula completa</button>`).join('')}`;
      $('.menu')?.remove(); document.body.append(m);
    },
    'set-ctx': (el) => { WS.foxy.ctx = el.dataset.c; $('.menu')?.remove(); rerender(); toast('Contexto cambiado. La conversación se conserva.'); },
    'ws-send': () => { const ta = $('#composer-ta'); const v = ta.value.trim(); if (!v || curWS().busy) return; ta.value = ''; ask(S.role === 'docente' ? 'free' : 'freeS', v); },
    'share-rooms': (el) => {
      const a = curWS().creations.find((x) => x.id === el.dataset.id);
      openModal(`${modalHead('Compartir en aulas', esc(a.title))}<div class="modal-body"><p class="muted small">Elegí una o varias aulas activas. Se publica como revisión en la Biblioteca y el aula recibe un aviso.</p>
        ${allRooms().map((r, i) => `<label class="list-item" style="cursor:pointer"><input type="checkbox" ${i === 0 ? 'checked' : ''}> <span class="dot" style="background:${r.color}"></span><span class="grow"><b>${esc(r.name)}</b><br><span class="small muted">${r.students} estudiantes</span></span><select class="select" style="width:auto;padding:6px 10px"><option>${esc(r.units[0].topics[0].name)}</option><option>Sin tema</option></select></label>`).join('')}
        ${a.type === 'quiz' ? '<p class="small muted">Los quizzes y actividades llegan como <b>borrador</b>: los publicás desde Actividades.</p>' : ''}</div>
        <div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="share-done">${icon('share')} Compartir</button></div>`);
    },
    'share-done': () => { closeModal(); toast('Compartido en la Biblioteca del aula (simulado)', 'share'); },
    'fake-export': (el) => toast(`Descargado como ${el.dataset.f} (simulado)`, 'download'),
  });

  /* ---------- Herramientas por rol ---------- */
  const toolList = () => (S.role === 'docente'
    ? [['plan', 'calendar', 't-rose', 'Planificar una clase'], ['actividad', 'edit', 't-peach', 'Crear una actividad'], ['quiz', 'clipboard', 't-mint', 'Crear un quiz'], ['rubrica', 'chart', 't-sky', 'Pensar una rúbrica'], ['apunte', 'book', 't-sky', 'Preparar un apunte'], ['visual', 'layers', 't-mint', 'Imágenes y esquemas']]
    : [['entender', 'book', 't-sky', 'Entender un tema'], ['practicar', 'edit', 't-rose', 'Practicar'], ['evaluacion', 'flag', 't-sky', 'Preparar una evaluación'], ['repaso', 'calendar', 't-peach', 'Organizar mi repaso'], ['material', 'file', 't-lav', 'Material de estudio'], ['esquemaLuz', 'map', 't-mint', 'Esquemas interactivos'], ['ejercicios', 'clipboard', 't-yellow', 'Crear ejercicios'], ['mapa', 'target', 't-mint', 'Mapa de temas'], ['cuesta', 'warning', 't-rose', 'Qué me está costando']]);

  function welcome() {
    if (S.role === 'docente') {
      const tl = toolList();
      return `<div class="welcome"><img src="${img('foxy-reader.webp')}" alt="" style="border-radius:50%;background:var(--accent-soft)"><h2>¿Qué preparamos hoy?</h2><p class="muted" style="max-width:440px">Elegí qué necesitás o escribile a Foxy. Vas a revisar todo antes de llevarlo al aula.</p>
        <div class="tool-group-title">Para tu clase</div><div class="tool-grid">${tl.slice(0, 4).map(toolBtn).join('')}</div>
        <div class="tool-group-title">Para explicar</div><div class="tool-grid">${tl.slice(4).map(toolBtn).join('')}</div></div>`;
    }
    const tl = toolList();
    return `<div class="welcome"><img src="${img('foxy-reader.webp')}" alt="" style="border-radius:50%;background:var(--accent-soft)"><h2>¿Qué hacemos hoy?</h2><p class="muted" style="max-width:460px">Elegí los temas y contame qué necesitás. Foxy usa tus materiales y los del aula.</p>
      <div class="tool-grid">${tl.slice(0, 4).map(toolBtn).join('')}</div>
      <div class="more-tools"><span class="small muted" style="font-weight:800">Más herramientas</span>${tl.slice(4).map(([k, i, , t]) => `<button class="pill-btn" data-action="ws-tool" data-k="${k}">${icon(i)} ${t}</button>`).join('')}</div></div>`;
  }
  const toolDesc = { plan: 'Inicio, desarrollo y cierre.', actividad: 'Consignas para trabajar en el aula.', quiz: 'Preguntas con distractores y devolución.', rubrica: 'Criterios para acompañar.', apunte: 'Ideas claras para tu grupo.', visual: 'Una explicación que se pueda ver.', entender: 'Un ejemplo, paso a paso.', practicar: 'Preguntas con devolución al momento.', evaluacion: 'Un simulacro sin nota académica.', repaso: 'Un plan que llega a tu agenda.' };
  const toolBtn = ([k, i, tone, t]) => `<button class="tool" data-action="ws-tool" data-k="${k}"><span class="t-ico ${tone}">${icon(i)}</span><span><b>${t}</b><small>${toolDesc[k] || ''}</small></span></button>`;

  function composer(ws, f) {
    return `<div class="composer-wrap"><div class="composer">
      ${f ? `<div class="topics">Temas: ${(ws.topics.length ? ws.topics : [f.topics[0].name]).map((t) => `<span class="chip">${esc(t)} ${icon('close')}</span>`).join('')}<button class="btn-text small" style="text-decoration:underline" data-action="pick-topics">Cambiar</button></div>` : ''}
      <label class="sr-only" for="composer-ta">Mensaje para Foxy</label><textarea id="composer-ta" placeholder="${f ? '¿Qué te gustaría entender mejor?' : 'Contame tu idea o preguntame algo…'}" ${ws.busy ? 'disabled' : ''}></textarea>
      <div class="row"><button class="btn btn-soft btn-sm" data-action="library-pick">${icon('book')} Biblioteca <span class="badge light">${f ? f.materials.length : 0}</span></button><button class="icon-btn" aria-label="Adjuntar archivo" data-action="attach">${icon('attach')}</button><span class="hint grow">Enter para enviar · Shift + Enter para otra línea</span><button class="btn btn-primary btn-sm" data-action="ws-send" ${ws.busy ? 'disabled' : ''}>Enviar ${icon('send')}</button></div>
    </div><p class="disclaimer">Foxy puede equivocarse. Revisá sus propuestas.</p></div>`;
  }
  Object.assign(A, {
    attach: () => openModal(`${modalHead('Adjuntar archivo')}<div class="modal-body"><div class="dropzone">${icon('upload')}<b>Elegí un archivo</b><span class="small muted">PDF, Word, PowerPoint o imagen</span></div>${S.role === 'estudiante' ? '<label class="row"><input type="checkbox" checked> Guardarlo también en esta carpeta</label>' : ''}</div><div class="modal-foot"><span></span><button class="btn btn-primary" data-action="fake-attached">Adjuntar ejemplo</button></div>`),
    'fake-attached': () => { closeModal(); toast('Archivo adjuntado (simulado)', 'attach'); },
    'library-pick': () => openDrawer('Biblioteca', `<p class="small muted">Elegí materiales para que Foxy los use como fuente.</p>${(S.role === 'docente' ? D.library : folder(location.hash.split('/')[2])?.materials.map((m) => ({ t: m.t, k: m.k, s: 'De tu carpeta' })) || []).map((m) => `<label class="list-item" style="cursor:pointer"><input type="checkbox" checked><span class="file-ico">${m.k}</span><span class="grow"><b>${esc(m.t)}</b><br><span class="small muted">${m.s || ''}</span></span></label>`).join('')}`),
    'pick-topics': () => {
      const f = folder(location.hash.split('/')[2]); const ws = curWS();
      openModal(`${modalHead('Elegí los temas', 'Foxy se enfoca en lo que marques')}<div class="modal-body">${f.topics.map((t) => `<label class="list-item" style="cursor:pointer"><input type="checkbox" name="tp" value="${esc(t.name)}" ${(ws.topics.length ? ws.topics : [f.topics[0].name]).includes(t.name) ? 'checked' : ''}><span class="grow"><b>${esc(t.name)}</b></span><span class="chip state-${t.state}">${D.stateLabel[t.state]}</span></label>`).join('')}</div><div class="modal-foot"><span></span><button class="btn btn-primary" data-action="topics-ok">Listo</button></div>`);
    },
    'topics-ok': () => { curWS().topics = $$('input[name=tp]:checked').map((x) => x.value); closeModal(); rerender(); },
  });

  /* ---------- Paneles laterales ---------- */
  function panelHtml(ws) {
    const p = ws.panel; if (!p) return '';
    const head = (title, extra = '') => `<div class="panel-head"><button class="btn btn-ghost btn-sm" data-action="close-panel">${icon('arrowL')} Cerrar</button><div class="row wrap">${extra}</div></div>${title}`;
    const shareBtns = (a) => (S.role === 'docente'
      ? `<button class="btn btn-sm btn-ghost" data-action="fake-export" data-f="PDF">${icon('download')} PDF</button><button class="btn btn-sm btn-ghost" data-action="fake-export" data-f="Word">Word</button><button class="btn btn-sm btn-primary" data-action="share-rooms" data-id="${a.id}">${icon('share')} Compartir en aulas</button>`
      : `<button class="btn btn-sm btn-ghost" data-action="fake-export" data-f="PDF">${icon('download')} PDF</button><button class="btn btn-sm btn-ghost" data-action="fake-export" data-f="Word">Word</button>`);
    if (p.type === 'doc') return head('', `<button class="btn btn-sm btn-ghost" data-action="menu-done" data-m="Modo edición (simulado)">${icon('edit')} Editar</button>${shareBtns(p.art)}`) + renderDoc(docs[p.art.key]);
    if (p.type === 'image') return head(`<div class="panel-hero"><span class="p-ico">${icon('image')}</span><div><small class="muted">Imagen generada · simulada</small><h3>${p.art.title}</h3></div></div>`, shareBtns(p.art)) + `<img src="${img('science-640.webp')}" alt="Ilustración de un laboratorio" style="border-radius:16px;width:100%"><p class="small muted">Las imágenes se generan sólo cuando el proveedor está habilitado y usan tu cuota.</p>`;
    if (p.type === 'schema') return head(`<div class="panel-hero" style="background:var(--mint);border-color:#b9dccb"><span class="p-ico" style="color:var(--success)">${icon('map')}</span><div><small class="muted">Esquema interactivo · dibujado por FoxMind</small><h3>${p.art.title}</h3></div></div>`, S.role === 'docente' ? `<button class="btn btn-sm btn-primary" data-action="share-rooms" data-id="${p.art.id}">${icon('share')} Compartir en aulas</button>` : '') + `<div id="schema-mount" data-topic="${p.art.topic}"></div>`;
    if (p.type === 'quiz') return head(`<div class="panel-hero"><span class="p-ico">${icon('clipboard')}</span><div><small class="muted">Borrador privado · editable</small><h3>${p.art.title}</h3></div></div>`, `<button class="btn btn-sm btn-primary" data-action="share-rooms" data-id="${p.art.id}">${icon('share')} Llevar al aula</button>`) + quizEditor();
    if (p.type === 'repaso') return head(`<div class="panel-hero"><span class="p-ico">${icon('calendar')}</span><div><small class="muted">Plan de repaso · prioriza lo que te cuesta</small><h3>${p.art.title}</h3></div></div>`) + repasoPanel();
    if (p.type === 'mapa') return head(`<div class="panel-hero" style="background:var(--sky);border-color:#bcd6ea"><span class="p-ico" style="color:var(--sky-ink)">${icon('target')}</span><div><small class="muted">Sale de tus prácticas en esta carpeta</small><h3>Mapa de temas</h3></div></div>`) + mapaPanel();
    if (p.type === 'cuesta') return head(`<div class="panel-hero" style="background:var(--rose);border-color:#efc3ce"><span class="p-ico" style="color:var(--rose-ink)">${icon('warning')}</span><div><small class="muted">Sin comparar con nadie ni poner notas</small><h3>Qué me está costando</h3></div></div>`) + cuestaPanel();
    if (p.type === 'practice') return practicePanel(p);
    return '';
  }

  function quizEditor() {
    const qs = [
      ['Opción única', '¿Qué estructura controla el paso de sustancias?', ['Membrana plasmática ✓', 'Núcleo', 'Ribosoma']],
      ['Verdadero o falso', 'Las células vegetales tienen pared celular.', ['Verdadero ✓', 'Falso']],
      ['Selección múltiple', 'Marcá las organelas que tiene una célula vegetal.', ['Cloroplasto ✓', 'Vacuola grande ✓', 'Centríolos']],
      ['Desarrollo con criterios', 'Explicá por qué la mitocondria se relaciona con la energía.', ['Criterio: menciona la respiración celular', 'Criterio: usa un ejemplo']],
    ];
    return `<div class="row wrap"><span class="chip ok">6 preguntas</span><span class="chip">4 tipos</span><span class="chip info">Nivel inicial</span></div>${qs.map(([t, q, o], i) => `<div class="result-card"><div class="row between"><span class="chip lav">${t}</span><button class="icon-btn" style="width:32px;height:32px" aria-label="Editar pregunta" data-action="menu-done" data-m="Edición de pregunta (simulada)">${icon('edit')}</button></div><b>${i + 1}. ${q}</b><ul class="small" style="margin:0;padding-left:18px">${o.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}<button class="btn btn-ghost">${icon('plus')} Agregar pregunta</button>`;
  }

  function repasoPanel() {
    const plan = [[25, 'Exposición', '20 min de práctica'], [27, 'Contraste', 'Esquema + 5 preguntas'], [29, 'Exposición', 'Repaso espaciado'], [30, 'Todo', 'Simulacro completo, sin nota']];
    const confirmed = S.createdEvents.some((e) => e.title.startsWith('Repaso: Exposición'));
    return `${plan.map(([d, t, x]) => `<div class="event"><div class="time">${['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Mié', '', 'Vie', '', 'Dom', 'Lun'][d]} ${d}<small>18:30</small></div><div class="box study"><small>${x}</small><br><b>${t}</b></div></div>`).join('')}
      <button class="btn btn-primary" data-action="confirm-repaso" ${confirmed ? 'disabled' : ''}>${icon('calendar')} ${confirmed ? 'Confirmado en tu Agenda' : 'Confirmar en Agenda'}</button><p class="small muted">Los repasos llegan a tu agenda con recordatorio y podés moverlos.</p>`;
  }
  A['confirm-repaso'] = () => { [[25, 'Exposición'], [27, 'Contraste'], [29, 'Exposición'], [30, 'Simulacro']].forEach(([d, t]) => S.createdEvents.push({ day: d, start: '18:30', end: '18:50', title: `Repaso: ${t}`, kind: 'study', label: 'Repaso de Mi estudio', roles: ['estudiante'] })); rerender(); toast('4 repasos agregados a tu Agenda', 'calendar'); };

  function mapaPanel() {
    const f = folder(location.hash.split('/')[2]);
    const next = { sin: 'Empezá con «Entender un tema»', camino: 'Practicá 5 preguntas más', lo: '¡Bien! Volvé en una semana', repasar: 'Un repaso corto para no olvidarlo', cuesta: 'Seguí el circuito de recuperación' };
    return `<p class="small muted">Cada estado se calcula con tus prácticas, las marcas de «no estoy seguro» y el tiempo desde la última vez.</p>
      ${f.topics.map((t) => `<div class="map-row"><div><b>${esc(t.name)}</b><br><span class="small muted">${next[t.state]}</span></div><span class="chip state-${t.state}">${D.stateLabel[t.state]}</span></div>`).join('')}
      <div class="row wrap"><span class="chip state-sin">Sin practicar</span><span class="chip state-camino">En camino</span><span class="chip state-lo">Lo tenés</span><span class="chip state-repasar">Para repasar</span><span class="chip state-cuesta">Te está costando</span></div>
      <div class="list-item"><span class="grow"><b>Compartir mi avance con la docente</b><br><span class="small muted">Sólo el estado por tema de esta carpeta vinculada. Lo podés retirar cuando quieras.</span></span><button class="toggle" role="switch" aria-checked="${f.shareWithTeacher}" data-action="share-teacher" aria-label="Compartir avance"></button></div>`;
  }
  A['share-teacher'] = (el) => { const f = folder(location.hash.split('/')[2]); f.shareWithTeacher = !f.shareWithTeacher; el.setAttribute('aria-checked', f.shareWithTeacher); toast(f.shareWithTeacher ? 'Tu docente ve el estado por tema de esta carpeta' : 'Dejaste de compartir tu avance'); };

  function cuestaPanel() {
    const f = folder(location.hash.split('/')[2]); const t = f.topics.find((x) => x.state === 'cuesta');
    if (!t) return `<div class="empty"><img src="assets/img/success-320.webp" alt=""><b>¡Nada te está costando ahora!</b><span class="small">Cuando aparezca un error repetido, lo vas a ver acá.</span></div>`;
    return `<div class="result-card bad"><b>${esc(t.name)}</b><p>Confundís <b>apertura</b> y <b>velocidad</b> cuando la pregunta pide compensar la luz.</p><span class="small muted">Lo vimos en 3 preguntas de tus últimas 2 prácticas.</span></div>
      <div class="label">Circuito de recuperación</div>
      ${[['book', 'Explicar de otra forma', 'analogia'], ['edit', 'Practicar sólo ese punto', 'practicar'], ['check', 'Comprobar con preguntas nuevas', 'ejercicios'], ['calendar', 'Agendar un repaso espaciado', 'repaso']].map(([i, l, k], n) => `<button class="list-item" style="width:100%;text-align:left;cursor:pointer" data-action="ws-tool" data-k="${k}"><span class="badge">${n + 1}</span>${icon(i)}<b class="grow">${l}</b>${icon('chevR')}</button>`).join('')}`;
  }

  /* ---------- Práctica (F1): tipos de pregunta, corrección por niveles e informe ---------- */
  const PQ = [
    { t: 'single', q: '¿Qué pasa con la luz que entra si abrís más el diafragma?', o: ['Entra más luz', 'Entra menos luz', 'No cambia nada'], c: [0], fb: 'Abrir el diafragma agranda el orificio: entra más luz y se reduce la zona nítida.' },
    { t: 'multi', q: 'Seleccioná las dos afirmaciones correctas.', o: ['Una mayor apertura permite más entrada de luz.', 'El tiempo de exposición influye en la luz acumulada.', 'La luz acumulada no cambia con la apertura ni con el tiempo.'], c: [0, 1], fb: 'La luz acumulada depende de cuánto se abre (apertura) y de cuánto tiempo (velocidad).' },
    { t: 'vf', q: 'Subir el ISO no tiene ningún costo en la calidad de la imagen.', o: ['Verdadero', 'Falso'], c: [1], fb: 'Falso: más ISO amplifica la señal y también el ruido.' },
    { t: 'open', q: 'Explicá con tus palabras cómo se relacionan apertura, velocidad y exposición.', fb: 'La idea clave es que se compensan: si entra más luz por la apertura, necesitás menos tiempo.' },
    { t: 'single', q: 'Una foto salió movida. ¿Qué ajuste conviene?', o: ['Bajar la velocidad', 'Subir la velocidad', 'Cerrar el diafragma'], c: [1], fb: 'Una velocidad más rápida congela el movimiento; compensá con más apertura o ISO.' },
  ];
  const typeLabel = { single: 'Opción única', multi: 'Selección múltiple', vf: 'Verdadero o falso', open: 'Desarrollo' };

  function practiceConfig(k) {
    const sim = k === 'evaluacion';
    openModal(`${modalHead(sim ? 'Preparar un simulacro' : 'Configurar la práctica', sim ? 'Sin nota académica · corrección al final' : 'Devolución al momento en cada pregunta')}<div class="modal-body">
      <div class="label">Tipos de pregunta</div><div class="row wrap">${Object.values(typeLabel).map((t) => `<label class="chip info" style="cursor:pointer"><input type="checkbox" checked> ${t}</label>`).join('')}</div>
      <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:12px"><div class="field"><label>Cantidad</label><select class="select"><option>5 preguntas</option><option>10 preguntas</option></select></div><div class="field"><label>Dificultad</label><select class="select"><option>Adaptada a mí</option><option>Inicial</option><option>Desafiante</option></select></div></div>
      ${sim ? '<div class="field"><label>Tiempo</label><select class="select"><option>15 minutos</option><option>Sin tiempo</option></select></div>' : ''}
      <p class="small muted">Temas: Exposición, Contraste</p></div>
      <div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Cancelar</button><button class="btn btn-primary" data-action="practice-start" data-sim="${sim ? 1 : 0}">${icon('spark')} Preparar preguntas</button></div>`);
  }
  A['practice-start'] = async (el) => {
    const sim = el.dataset.sim === '1'; closeModal();
    const ws = curWS();
    T._prac = { ask: sim ? 'Preparame un simulacro de 15 minutos sobre Exposición y Contraste.' : 'Prepará preguntas sobre Exposición que me ayuden a distinguir las ideas que se suelen confundir.', blocks: [['p', sim ? 'Armé un simulacro de 5 preguntas. La corrección llega al final, como en una evaluación, pero <b>sin nota académica</b>.' : 'Armé 5 preguntas de distintos tipos. Después de cada respuesta te muestro una devolución.']], art: { type: 'practice', ico: 'edit', tone: 't-rose', kind: sim ? 'Simulacro' : 'Quiz', title: sim ? 'Simulacro: luz y exposición' : 'Práctica de luz y exposición' } };
    await ask('_prac');
    const a = ws.creations[ws.creations.length - 1];
    a.state = { mode: sim ? 'sim' : 'prac', i: 0, ans: {}, conf: {}, unsure: {}, open: '', done: false, start: Date.now() };
    ws.panel = { ...a.state, type: 'practice', art: a }; rerender();
  };

  const isRight = (q, a) => q.t !== 'open' && a && a.length === q.c.length && q.c.every((x) => a.includes(x));
  const openLevel = (txt) => { const t = txt.toLowerCase(); const hits = ['apertura', 'velocidad', 'tiempo', 'luz', 'compens'].filter((w) => t.includes(w)).length; return txt.trim().length < 15 ? 0 : hits >= 4 ? 3 : hits >= 2 ? 2 : 1; };

  function practicePanel(p) {
    const sim = p.mode === 'sim';
    const head = `<div class="panel-head"><button class="btn btn-ghost btn-sm" data-action="close-panel">${icon('arrowL')} Cerrar práctica</button>${sim && !p.done ? `<span class="chip warn">${icon('clock')} 14:${String(59 - (Math.floor((Date.now() - p.start) / 1000) % 60)).padStart(2, '0')} restantes</span>` : ''}</div>
      <div class="panel-hero"><span class="p-ico">${icon('edit')}</span><div class="grow"><small class="muted">${sim ? 'Simulacro' : 'Práctica personal'} · Sin nota académica</small><h3>${p.art.title}</h3></div><button class="btn btn-sm btn-ghost" data-action="ws-tool" data-k="material">${icon('book')} Ver apunte</button></div>`;
    if (p.done) return head + reportHtml(p);
    const q = PQ[p.i]; const a = p.ans[p.i] || []; const confirmed = p.conf[p.i];
    const nConf = Object.keys(p.conf).length;
    const showFb = confirmed && !sim;
    let body = '';
    if (q.t === 'open') {
      const lvl = confirmed ? openLevel(p.open) : -1;
      body = `<textarea class="textarea" id="open-ans" style="min-height:120px" ${confirmed ? 'disabled' : ''} placeholder="Escribí tu respuesta…">${esc(p.open)}</textarea>
        ${showFb ? `<div class="feedback"><h4>${icon('chat')} Revisemos la respuesta</h4><div class="level-bar">${['Inicial', 'En desarrollo', 'Logrado', 'Destacado'].map((l, i) => `<span class="${i === lvl ? 'on' : ''}">${l}</span>`).join('')}</div>
          <p class="small"><b>Lo que está bien:</b> ${lvl >= 2 ? 'relacionás la apertura con la cantidad de luz y mencionás el tiempo.' : 'identificás que la exposición tiene que ver con la luz.'}</p>
          <p class="small"><b>Para llegar más lejos:</b> ${lvl >= 3 ? 'sumá un ejemplo con números (f/ y velocidad).' : 'explicá que los controles se <i>compensan</i>: si abrís más, necesitás menos tiempo.'}</p></div>` : ''}`;
    } else {
      body = `<div class="stack">${q.o.map((o, j) => { const sel = a.includes(j); let cls = ''; let v = ''; if (showFb) { if (q.c.includes(j)) { cls = 'correct'; v = 'Correcta'; } else if (sel) { cls = 'wrong'; v = 'Incorrecta'; } } return `<button class="option ${cls}" data-action="pr-pick" data-j="${j}" aria-pressed="${sel}" ${confirmed ? 'disabled' : ''}><span class="letter">${'ABC'[j]}</span>${o}${v ? `<span class="verdict" style="color:${cls === 'correct' ? 'var(--success)' : 'var(--error)'}">${v}</span>` : ''}</button>`; }).join('')}</div>
        ${showFb ? `<div class="feedback ${isRight(q, a) ? 'ok' : ''}"><h4>${icon(isRight(q, a) ? 'check' : 'chat')} ${isRight(q, a) ? '¡Bien!' : 'Revisemos la respuesta'}</h4><p class="small">${q.fb}</p></div>` : ''}`;
    }
    return `${head}
      <div><span class="small muted">${nConf} de ${PQ.length} confirmadas</span><div class="progress orange" style="max-width:240px;margin-top:6px"><i style="width:${(nConf / PQ.length) * 100}%"></i></div></div>
      <div class="steps">${PQ.map((qq, i) => `<button data-action="pr-go" data-i="${i}" aria-current="${i === p.i}" class="${p.conf[i] ? (sim ? 'answered' : (qq.t === 'open' ? (openLevel(p.open) >= 2 ? 'ok' : 'answered') : isRight(qq, p.ans[i]) ? 'ok' : 'bad')) : ''}">${i + 1}</button>`).join('')}</div>
      <div><span class="small muted">Pregunta ${p.i + 1} de ${PQ.length} · ${typeLabel[q.t]}</span><h3 style="font-size:19px;margin-top:4px">${q.q}</h3></div>
      ${body}
      ${!confirmed ? `<label class="row small" style="font-weight:700"><input type="checkbox" data-action="pr-unsure" ${p.unsure[p.i] ? 'checked' : ''}> No estoy seguro</label>` : ''}
      <div class="row between"><span class="small muted">Respuestas guardadas</span><div class="row">
        <button class="btn btn-ghost" data-action="pr-go" data-i="${Math.max(0, p.i - 1)}" ${p.i === 0 ? 'disabled' : ''}>Atrás</button>
        ${!confirmed ? `<button class="btn btn-primary" data-action="pr-confirm">Confirmar respuesta</button>` : p.i < PQ.length - 1 ? `<button class="btn btn-primary" data-action="pr-go" data-i="${p.i + 1}">Siguiente pregunta</button>` : `<button class="btn btn-primary" data-action="pr-finish">${sim ? 'Terminar y corregir' : 'Ver informe'}</button>`}</div></div>`;
  }

  function reportHtml(p) {
    const res = PQ.map((q, i) => (q.t === 'open' ? openLevel(p.open) >= 2 : isRight(q, p.ans[i])));
    const ok = res.filter(Boolean).length; const pct = Math.round((ok / PQ.length) * 100);
    return `<div class="row" style="gap:18px"><div class="score-ring" style="--p:${pct}"><b>${ok}/${PQ.length}</b></div><div><h3 style="font-size:22px">${ok >= 4 ? '¡Muy bien!' : ok >= 2 ? 'Vas en camino' : 'Hay que volver sobre esto'}</h3><p class="muted small">Este informe es sólo tuyo. No es una nota.</p>${Object.keys(p.unsure).length ? `<span class="chip yellow">${Object.keys(p.unsure).length} marcadas como «no estoy seguro»</span>` : ''}</div></div>
      ${PQ.map((q, i) => `<div class="result-card ${res[i] ? 'okc' : 'bad'}"><div class="row">${icon(res[i] ? 'check' : 'warning')}<b class="grow">${i + 1}. ${q.q}</b></div><span class="small"><b>${typeLabel[q.t]}</b> · ${res[i] ? 'Correcta' : 'Para repasar'}</span>${q.t === 'open' ? `<span class="small muted">Tu respuesta: ${esc(p.open || '(sin responder)')}</span>` : `<span class="small muted">Tu respuesta: ${(p.ans[i] || []).map((j) => q.o[j]).join(' · ') || '(sin responder)'}</span>`}<span class="small">${q.fb}</span></div>`).join('')}
      <div class="card flat stack"><h3>¿Y ahora?</h3><p class="muted small">Volvé sobre lo que falló mientras está fresco, o repartí el repaso hasta tu evaluación.</p><div class="row wrap"><button class="btn btn-primary" data-action="ws-tool" data-k="practicar">${icon('refresh')} Practicar lo que falló</button><button class="btn btn-ghost" data-action="ws-tool" data-k="repaso">${icon('calendar')} Organizar mi repaso</button></div></div>`;
  }

  const P = () => { const ws = curWS(); return ws.panel; };
  const syncArt = () => { const p = P(); if (p?.art) p.art.state = { mode: p.mode, i: p.i, ans: p.ans, conf: p.conf, unsure: p.unsure, open: p.open, done: p.done, start: p.start }; };
  Object.assign(A, {
    'pr-pick': (el) => { const p = P(); const q = PQ[p.i]; const j = +el.dataset.j; let a = p.ans[p.i] || []; if (q.t === 'multi') a = a.includes(j) ? a.filter((x) => x !== j) : [...a, j]; else a = [j]; p.ans[p.i] = a; syncArt(); rerender(); },
    'pr-go': (el) => { const p = P(); if (PQ[p.i].t === 'open' && $('#open-ans')) p.open = $('#open-ans').value; p.i = +el.dataset.i; syncArt(); rerender(); },
    'pr-unsure': (el) => { const p = P(); if (el.checked) p.unsure[p.i] = true; else delete p.unsure[p.i]; syncArt(); },
    'pr-confirm': () => { const p = P(); const q = PQ[p.i]; if (q.t === 'open') { p.open = $('#open-ans').value; if (!p.open.trim()) return toast('Escribí algo antes de confirmar', 'edit'); } else if (!(p.ans[p.i] || []).length) return toast('Elegí una opción', 'edit'); p.conf[p.i] = true; syncArt(); rerender(); },
    'pr-finish': () => {
      const p = P(); p.done = true; syncArt();
      const f = folder(location.hash.split('/')[2]); const t = f?.topics.find((x) => x.name === 'Exposición');
      const ok = PQ.filter((q, i) => (q.t === 'open' ? openLevel(p.open) >= 2 : isRight(q, p.ans[i]))).length;
      if (t && ok >= 3 && t.state === 'cuesta') { t.state = 'camino'; t.level = 2; toast('Exposición pasó a «En camino» en tu Mapa de temas', 'target'); }
      rerender();
    },
  });

  /* ---------- Página de espacio de trabajo ---------- */
  function workspace({ f }) {
    const ws = f ? folderWS(f.id) : WS.foxy;
    const ctxRoom = !f && ws.ctx !== 'general' ? room(ws.ctx) : null;
    const ctx = f
      ? `<button class="icon-btn" style="border:0" onclick="location.hash='#/estudio'" aria-label="Volver a Mi estudio">${icon('arrowL')}</button><button class="ctx-btn" data-action="folder-menu"><span class="ctx-ico">${icon('book')}</span><span style="min-width:0"><small style="text-transform:none;letter-spacing:0;color:var(--muted)">${f.linked ? 'Carpeta + aula vinculada' : 'Carpeta privada'}</small><b>${esc(f.name)}</b></span>${icon('chevR')}</button><button class="icon-btn" aria-label="Más opciones" data-action="folder-menu">${icon('more')}</button>`
      : `<button class="ctx-btn" data-action="ws-ctx"><span class="ctx-ico">${icon('chat')}</span><span style="min-width:0"><small>Trabajando con</small><b>${ctxRoom ? `${esc(ctxRoom.name)} · aula completa` : 'Ideas generales · tu biblioteca'}</b></span>${icon('chevR')}</button>`;
    const showSide = !!f;
    const cls = `${showSide ? 'with-side' : ''} ${ws.panel ? 'with-panel' : ''}`;
    const side = f ? `<aside class="ws-side"><div class="row"><img src="${f.cover}" alt="" style="width:48px;height:48px;border-radius:12px;object-fit:cover"><div><b>${esc(f.name)}</b><br><span class="small muted">${f.linked ? `Vinculada a ${esc(f.linked)}` : 'Sin aula vinculada'}</span></div></div>
      <h4>Temas</h4>${f.topics.map((t) => `<button class="topic-chip" data-action="side-topic" data-t="${esc(t.name)}" aria-pressed="${ws.topics.includes(t.name)}"><span>${esc(t.name)}</span><span class="mastery" aria-label="${D.stateLabel[t.state]}">${[1, 2, 3].map((n) => `<i class="${t.level >= n ? 'on' : ''}"></i>`).join('')}</span></button>`).join('')}
      <button class="btn btn-soft btn-sm" data-action="ws-tool" data-k="mapa">${icon('target')} Mapa de temas</button>
      ${f.topics.some((t) => t.state === 'cuesta') ? `<button class="btn btn-soft btn-sm" data-action="ws-tool" data-k="cuesta" style="background:var(--rose);color:var(--rose-ink)">${icon('warning')} Qué me está costando</button>` : ''}
      <h4>Materiales <span class="badge muted">${f.materials.length}</span></h4>${f.materials.map((m) => `<div class="row small"><span class="file-ico" style="width:30px;height:30px;font-size:8px">${m.k}</span><b class="grow">${esc(m.t)}</b></div>`).join('')}
      <button class="btn btn-ghost btn-sm" data-action="attach">${icon('plus')} Agregar material</button></aside>` : '';
    const suggestion = f && !ws.msgs.length && f.weak ? `<div class="msg foxy" style="justify-self:center;max-width:620px"><img src="${img('foxy-classic.webp')}" alt=""><div style="display:grid;gap:8px"><span class="who">Foxy · sugerencia</span><p>La última vez te costó <b>${esc(f.weak)}</b>. ¿Arrancamos por ahí?</p><div class="row wrap"><button class="pill-btn" data-action="ws-tool" data-k="cuesta">Sí, veamos qué pasó</button><button class="pill-btn" data-action="ws-tool" data-k="practicar">Practicar ${esc(f.weak)}</button></div><span class="small muted">Es sólo una sugerencia: podés ignorarla.</span></div></div>` : '';
    return `<section class="ws">
      <div class="ws-top">${ctx}<span class="grow"></span>
        <button class="btn btn-ghost btn-sm" data-action="ws-history">${icon('clock')} <span class="lbl">Historial</span></button>
        <button class="btn btn-ghost btn-sm" style="border-color:var(--success);color:var(--success)" data-action="ws-tools-menu">${icon('spark')} <span class="lbl">Herramientas</span> ${icon('chevD')}</button>
        <button class="btn btn-ghost btn-sm" data-action="ws-creations">${icon('folder')} <span class="lbl">Creaciones</span> <span class="badge muted">${ws.creations.length}</span></button>
        <button class="btn btn-ghost btn-sm" data-action="new-chat">${icon('plus')} <span class="lbl">Nuevo chat</span></button></div>
      <div class="ws-body ${cls}">${side}
        <div class="chat-col"><div class="chat-scroll" aria-live="polite">${ws.msgs.length ? msgsHtml(ws) : suggestion + welcome()}</div>${composer(ws, f)}</div>
        ${ws.panel ? `<aside class="panel" aria-label="Panel de trabajo">${panelHtml(ws)}</aside>` : ''}
      </div></section>`;
  }
  const afterWS = () => {
    const ta = $('#composer-ta'); ta?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); A['ws-send'](); } });
    const sm = $('#schema-mount'); if (sm) window.FM_SCHEMA.mount(sm, 'mapa', sm.dataset.topic);
    if (curWS().msgs.length) scrollChat();
  };
  Object.assign(A, {
    'side-topic': (el) => { const ws = curWS(); const t = el.dataset.t; ws.topics = ws.topics.includes(t) ? ws.topics.filter((x) => x !== t) : [...ws.topics, t]; rerender(); },
    'folder-menu': (el) => {
      const f = folder(location.hash.split('/')[2]); const r = el.getBoundingClientRect(); const m = document.createElement('div'); m.className = 'menu';
      m.style.cssText = `top:${r.bottom + 6}px;left:${r.left}px;position:fixed`;
      m.innerHTML = `<button data-action="menu-done" data-m="Renombrar (simulado)">${icon('edit')} Renombrar carpeta</button>${f.linked ? `<button data-action="ws-tool" data-k="mapa">${icon('share')} Compartir avance con la docente</button>` : `<button data-action="menu-done" data-m="Vincular a un aula (simulado)">${icon('link')} Vincular a un aula</button>`}<button data-action="menu-done" data-m="Carpeta archivada (simulado)">${icon('lock')} Archivar</button>`;
      $('.menu')?.remove(); document.body.append(m);
    },
  });

  route(/^\/foxy$/, () => ({ html: workspace({}), after: afterWS }), { compact: true, title: 'Foxy AI', role: 'docente' });
  route(/^\/carpeta\/([\w-]+)$/, (id) => { const f = folder(id) || D.folders[0]; return { html: workspace({ f }), after: afterWS }; }, { compact: true, title: 'Carpeta de estudio', role: 'estudiante' });

  /* ---------- Mi estudio ---------- */
  route(/^\/estudio$/, () => {
    const tab = S.studioTab; const f0 = D.folders[0];
    const list = tab === 'Activas' ? D.folders.map((f) => {
      const done = f.topics.filter((t) => t.state === 'lo').length;
      return `<a class="folder-card" href="#/carpeta/${f.id}"><div class="cover"><img src="${f.cover}" alt=""><span class="chip">${icon('lock')} Privada</span></div><div class="body"><h3 style="font-size:19px;font-weight:900">${esc(f.name)}</h3><span class="muted small">${f.subject} · ${f.year}</span>
        ${f.linked ? `<span class="chip ok" style="width:max-content">${icon('book')} ${esc(f.linked)}</span>` : '<span class="chip" style="width:max-content">Sin aula vinculada</span>'}
        <div class="seg-progress">${f.topics.map((t) => `<i class="${t.state === 'lo' ? 'on' : t.state === 'camino' || t.state === 'repasar' ? 'mid' : ''}"></i>`).join('')}</div><span class="small muted">${done} de ${f.topics.length} temas dominados</span>
        <div class="row between"><b class="small">Abrir carpeta</b><span class="arrow-circle">${icon('arrowR')}</span></div></div></a>`;
    }).join('') : tab === 'Borradores' ? `<div class="folder-card"><div class="cover"><img src="${img('math-640.webp')}" alt=""><span class="chip">Borrador</span></div><div class="body"><h3>Matemática: funciones</h3><span class="small muted">Te faltó elegir los temas</span><button class="btn btn-ghost btn-sm" data-action="new-folder">Retomar</button></div></div>` : '<div class="empty" style="grid-column:1/-1"><img src="assets/img/empty-320.webp" alt=""><b>No tenés carpetas archivadas</b></div>';
    return `<div class="page">
      <section class="hero"><img class="bg" src="${img('welcome-warm-960.webp')}" alt=""><div class="hero-content"><span class="eyebrow">Tus carpetas de estudio</span><h1>Mi estudio</h1><p class="lead">Guardá tu programa, practicá con Foxy y organizá tu repaso, tema por tema.</p><button class="btn btn-primary" style="justify-self:start" data-action="new-folder">${icon('plus')} Crear carpeta</button></div></section>
      <div class="resume-card"><img src="${f0.cover}" alt=""><div class="grow"><span class="eyebrow green">Seguí donde quedaste</span><h3 style="font-size:20px;margin:2px 0 6px">${f0.name}</h3><span class="chip warn">Tema más flojo: ${f0.weak}</span></div><a class="btn btn-ghost" href="#/carpeta/${f0.id}">Abrir carpeta ${icon('arrowR')}</a></div>
      <div class="row between wrap"><div class="tabs">${[['Activas', D.folders.length], ['Borradores', 1], ['Archivadas', 0]].map(([t, n]) => `<button aria-selected="${tab === t}" data-action="studio-tab" data-tab="${t}">${t} <span class="badge ${tab === t ? '' : 'light'}">${n}</span></button>`).join('')}</div>
        <div class="row"><input class="input" style="max-width:240px" placeholder="Buscar carpeta" aria-label="Buscar carpeta"><select class="select" style="width:auto"><option>Todos los vínculos</option><option>Con aula</option><option>Sin aula</option></select></div></div>
      <div class="grid-3">${list}</div></div>`;
  }, { title: 'Mi estudio', role: 'estudiante' });

  Object.assign(A, {
    'studio-tab': (el) => { S.studioTab = el.dataset.tab; render(); },
    'new-folder': () => openModal(`${modalHead('Crear carpeta', 'Es privada: sólo la ves vos')}<form class="modal-body" data-submit="folder-create">
      <div class="field"><label>Nombre</label><input class="input" name="n" value="Biología: fotosíntesis" required></div>
      <div class="grid-2" style="grid-template-columns:1fr 1fr;gap:12px"><div class="field"><label>Materia</label><input class="input" value="Biología"></div><div class="field"><label>Año</label><input class="input" value="2026"></div></div>
      <div class="label">¿De dónde salen los temas?</div>
      <button type="button" class="choice" aria-pressed="true" data-action="choose" data-group="origen"><span class="file-ico">${icon('layers')}</span><span><b>Importar el plan de un aula</b><br><span class="small muted">Biología 3.° B · la carpeta queda vinculada y podés usar sus materiales.</span></span></button>
      <button type="button" class="choice" aria-pressed="false" data-action="choose" data-group="origen"><span class="file-ico doc">${icon('upload')}</span><span><b>Subir mi programa</b><br><span class="small muted">Foxy propone los temas a partir de tu archivo.</span></span></button>
      <button type="button" class="choice" aria-pressed="false" data-action="choose" data-group="origen"><span class="file-ico map">${icon('edit')}</span><span><b>Escribirlos yo</b></span></button>
      <div class="row between"><span class="small muted">${icon('lock')} Si salís, queda como borrador.</span><button class="btn btn-primary">Crear carpeta</button></div></form>`),
    'folder-create': (f) => {
      const id = `f${D.folders.length + 1}`;
      D.folders.push({ id, name: f.n.value, subject: 'Biología', year: 2026, linked: 'Biología 3.° B', cover: img('science-640.webp'), weak: null, shareWithTeacher: false, topics: [{ name: 'Fotosíntesis', state: 'sin', level: 0 }, { name: 'Respiración celular', state: 'sin', level: 0 }, { name: 'Transporte de nutrientes', state: 'sin', level: 0 }], materials: [{ t: 'Material teórico: fotosíntesis', k: 'FOX' }] });
      closeModal(); location.hash = `#/carpeta/${id}`; toast('Carpeta creada con el plan del aula', 'folder');
    },
  });
})();
