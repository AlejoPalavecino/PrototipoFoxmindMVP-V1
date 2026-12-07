/* Componentes compartidos de la maqueta. Todo flujo usa estos mismos:
   aviso, diálogo, panel, desplegable, zona de subida y cargador de Foxy. */
(() => {
  const { icon } = FM;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = (ms) => new Promise((r) => setTimeout(r, reducido() ? Math.min(ms, 120) : ms));
  FM.esc = esc; FM.$ = $; FM.$$ = $$; FM.espera = espera;
  FM.actions = {};
  FM.img = (n) => `assets/img/${n}`;

  /* ---------- Avisos emergentes ---------- */
  const zona = () => $('.avisos') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'avisos', role: 'region', ariaLabel: 'Avisos' }));
  FM.toast = ({ title, text = '', type = 'ok', action, ms = 5200 }) => {
    const el = document.createElement('div');
    el.className = `emergente ${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `<span class="sello">${icon(type === 'error' ? 'warning' : type === 'info' ? 'info' : 'check')}</span>
      <div><strong>${esc(title)}</strong>${text ? `<p>${esc(text)}</p>` : ''}</div>
      <button class="cerrar" aria-label="Cerrar aviso">${icon('close', 's')}</button>
      ${action ? `<button class="acc">${esc(action.label)}</button>` : ''}
      <i class="reloj" style="animation-duration:${ms}ms"></i>`;
    const fuera = () => { el.classList.add('sale'); setTimeout(() => el.remove(), 200); };
    let t = setTimeout(fuera, ms);
    el.addEventListener('mouseenter', () => { clearTimeout(t); $('.reloj', el).style.animationPlayState = 'paused'; });
    el.addEventListener('mouseleave', () => { t = setTimeout(fuera, 1800); });
    $('.cerrar', el).onclick = fuera;
    if (action) $('.acc', el).onclick = () => { action.fn(); fuera(); };
    zona().prepend(el);
    while (zona().children.length > 3) zona().lastChild.remove();
  };

  /* ---------- Capas: diálogo, panel, alerta ---------- */
  const capas = [];
  const enfocables = 'a[href],button:not([disabled]),input:not([disabled]):not([type=file]),textarea,[tabindex]:not([tabindex="-1"])';
  function abrir(html, { lado = false, onClose, cerrable = true } = {}) {
    const previo = document.activeElement;
    const velo = document.createElement('div');
    velo.className = `velo${lado ? ' derecha' : ''}`;
    velo.innerHTML = html;
    const caja = velo.firstElementChild;
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true');
    const tit = $('h2', caja); if (tit) { tit.id = tit.id || `t${Date.now()}`; caja.setAttribute('aria-labelledby', tit.id); }
    const capa = { velo, caja, cerrable, close() { const i = capas.indexOf(capa); if (i < 0) return; capas.splice(i, 1); velo.remove(); onClose?.(); previo?.focus?.(); } };
    velo.addEventListener('mousedown', (e) => { if (e.target === velo && cerrable) capa.close(); });
    velo.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = $$(enfocables, caja).filter((x) => x.offsetParent !== null); if (!f.length) return;
      const [a, z] = [f[0], f[f.length - 1]];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    document.body.appendChild(velo); capas.push(capa);
    ($('[autofocus]', caja) || $$(enfocables, caja)[0])?.focus();
    return capa;
  }
  FM.cerrarCapa = () => capas[capas.length - 1]?.close();
  FM.cerrarTodo = () => { while (capas.length) capas[capas.length - 1].close(); };
  FM.capaArriba = () => capas[capas.length - 1];
  FM.actions.cerrar = () => FM.cerrarCapa();
  const xbtn = `<button class="btn icono plano" data-act="cerrar" aria-label="Cerrar">${icon('close')}</button>`;
  FM.dialog = ({ title, sub = '', body = '', footer = '', size = '', cls = '', onClose, cerrable }) =>
    abrir(`<div class="dialogo ${size} ${cls}"><header><div><h2>${esc(title)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${xbtn}</header><div class="cuerpo">${body}</div>${footer ? `<footer>${footer}</footer>` : ''}</div>`, { onClose, cerrable });
  FM.panel = ({ title, sub = '', pre = '', body = '', footer = '', size = '', onClose }) =>
    abrir(`<aside class="panel ${size}"><header>${pre}<div class="crece"><h2>${esc(title)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${xbtn}</header><div class="cuerpo">${body}</div>${footer ? `<footer>${footer}</footer>` : ''}</aside>`, { lado: true, onClose });
  FM.cruda = (html, o) => abrir(html, o);
  /* Error que requiere decidir: ventana que explica qué pasó y qué se puede hacer. */
  FM.alerta = ({ img = 'unavailable-320.webp', title, text, actions = [] }) => {
    const c = abrir(`<div class="dialogo alerta"><div class="cuerpo"><img src="${FM.img(img)}" alt="" aria-hidden="true"><h2>${esc(title)}</h2><p class="sub">${esc(text)}</p></div>
      <footer>${actions.map((a, i) => `<button class="btn ${a.primary ? 'primario' : ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</footer></div>`);
    $$('footer .btn', c.caja).forEach((b) => (b.onclick = () => { c.close(); actions[b.dataset.i].fn?.(); }));
    return c;
  };

  /* ---------- Casilla, opción, desplegable ---------- */
  FM.check = ({ name = '', value = '', checked = false, label = '', radio = false, act = '', attrs = '' }) =>
    `<label class="marca ${radio ? 'radio' : ''}"><input type="${radio ? 'radio' : 'checkbox'}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''} ${act ? `data-cambio="${act}"` : ''} ${attrs}><span class="caja">${radio ? '' : '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.500 4.500L19 7.500"/></svg>'}</span><span>${label}</span></label>`;

  let selN = 0;
  FM.sel = ({ value, options, on = '', compact = false, label = '', icono = '' }) => {
    const id = `sel${++selN}`; const act = options.find((o) => o.v === value) || options[0];
    return `<div class="sel ${compact ? 'compacto' : ''}" data-on="${on}" data-valor="${esc(act.v)}">
      <button type="button" class="sel-boton" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}" ${label ? `aria-label="${esc(label)}"` : ''}>${icono ? icon(icono, 's') : ''}<span class="corta">${esc(act.l)}</span>${icon('chevD', 's')}</button>
      <ul class="sel-lista" id="${id}" role="listbox" tabindex="-1" hidden>${options.map((o) => `<li class="sel-op" role="option" data-v="${esc(o.v)}" aria-selected="${o.v === act.v}">${icon('check', 's')}<span>${esc(o.l)}</span>${o.s ? `<small>${esc(o.s)}</small>` : ''}</li>`).join('')}</ul></div>`;
  };
  /* Dentro de una ventana la lista no puede salirse del área que desplaza: se abre hacia arriba o se acorta. */
  const acomodar = (s, b, l) => { const caja = s.closest('.cuerpo'); l.classList.remove('arriba'); l.style.maxHeight = ''; if (!caja) return;
    const c = caja.getBoundingClientRect(), bt = b.getBoundingClientRect(), alto = Math.min(280, l.scrollHeight + 2), abajo = c.bottom - bt.bottom - 14, arriba = bt.top - c.top - 14;
    if (abajo >= alto) return; if (arriba > abajo) { l.classList.add('arriba'); l.style.maxHeight = `${Math.min(280, arriba)}px`; } else l.style.maxHeight = `${Math.max(120, abajo)}px`; };
  const cerrarSel = (s, foco) => { const b = $('.sel-boton', s); $('.sel-lista', s).hidden = true; b.setAttribute('aria-expanded', 'false'); if (foco) b.focus(); };
  const elegirSel = (s, op) => {
    $$('.sel-op', s).forEach((o) => o.setAttribute('aria-selected', o === op));
    $('.sel-boton span', s).textContent = $('span', op).textContent; s.dataset.valor = op.dataset.v; cerrarSel(s, true);
    FM.actions[s.dataset.on]?.(op.dataset.v, s);
  };
  const activar = (s, op) => { $$('.sel-op', s).forEach((o) => o.classList.toggle('activa', o === op)); op?.scrollIntoView({ block: 'nearest' }); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.sel-boton'); const op = e.target.closest('.sel-op');
    $$('.sel').forEach((s) => { if (!b || s !== b.parentElement) if (!$('.sel-lista', s).hidden && !op) cerrarSel(s); });
    if (b) { const s = b.parentElement, l = $('.sel-lista', s); l.hidden = !l.hidden; b.setAttribute('aria-expanded', !l.hidden); if (!l.hidden) { activar(s, $('[aria-selected="true"]', s)); acomodar(s, b, l); } }
    if (op) elegirSel(op.closest('.sel'), op);
  });
  document.addEventListener('keydown', (e) => {
    const s = e.target.closest?.('.sel'); if (!s) return;
    const l = $('.sel-lista', s), ops = $$('.sel-op', s), i = ops.findIndex((o) => o.classList.contains('activa'));
    if (l.hidden) { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); $('.sel-boton', s).click(); } return; }
    if (e.key === 'Escape') { e.stopPropagation(); cerrarSel(s, true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); activar(s, ops[Math.min(i + 1, ops.length - 1)]); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); activar(s, ops[Math.max(i - 1, 0)]); }
    else if (e.key === 'Home') { e.preventDefault(); activar(s, ops[0]); } else if (e.key === 'End') { e.preventDefault(); activar(s, ops[ops.length - 1]); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (ops[i]) elegirSel(s, ops[i]); }
    else if (e.key === 'Tab') cerrarSel(s);
    else if (e.key.length === 1) { const m = ops.find((o) => $('span', o).textContent.toLowerCase().startsWith(e.key.toLowerCase())); if (m) activar(s, m); }
  }, true);

  /* ---------- Menú de acciones ---------- */
  FM.menu = (ancla, items) => {
    $('.menu')?.remove();
    const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
    m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : it.grupo ? `<p class="menu-g">${esc(it.grupo)}</p>` : `<button role="menuitem" class="${it.peligro ? 'peligro' : ''}${it.desc ? ' con-desc' : ''}" data-i="${i}">${icon(it.icon || 'dot', 's')}${it.desc ? `<span><strong>${esc(it.label)}</strong><small>${esc(it.desc)}</small></span>` : esc(it.label)}</button>`).join('');
    document.body.appendChild(m);
    const r = ancla.getBoundingClientRect();
    m.style.top = `${Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 10)}px`;
    m.style.left = `${Math.max(10, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 10))}px`;
    const fuera = () => { m.remove(); document.removeEventListener('mousedown', porFuera); };
    const porFuera = (e) => { if (!m.contains(e.target)) fuera(); };
    setTimeout(() => document.addEventListener('mousedown', porFuera));
    m.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; fuera(); items[b.dataset.i].fn?.(); });
    m.addEventListener('keydown', (e) => {
      const bs = $$('button', m), i = bs.indexOf(document.activeElement);
      if (e.key === 'Escape') { fuera(); ancla.focus(); } else if (e.key === 'ArrowDown') { e.preventDefault(); bs[(i + 1) % bs.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
    });
    $('button', m)?.focus();
  };

  /* ---------- Zona de subida única (clic o arrastre) ---------- */
  const ext = (n) => (n.split('.').pop() || '').toLowerCase();
  const tipoArch = (n) => ({ pdf: 'pdf', doc: 'docx', docx: 'docx', ppt: 'pptx', pptx: 'pptx', png: 'img', jpg: 'img', jpeg: 'img' }[ext(n)] || '');
  const peso = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} kB`);
  FM.arch = (f, estado = 'ok', accion = '') => `<div class="arch"><span class="tipo ${tipoArch(f.name)}">${esc(ext(f.name).toUpperCase().slice(0, 4))}</span><strong title="${esc(f.name)}">${esc(f.name)}</strong>
    <span class="acc">${accion}</span><span class="est ${estado === 'ok' ? 'ok' : ''}">${estado === 'ok' ? `${icon('check', 's')} Listo · ${peso(f.size)}` : esc(estado)}</span></div>`;
  FM.drop = ({ on = '', hint = 'PDF, Word o PowerPoint · hasta 20 MB', titulo = 'Arrastrá tu archivo acá', alta = false, multiple = false, ejemplo = '', max = 20 }) =>
    `<div class="zona-subida" data-on="${on}" data-max="${max}" ${multiple ? 'data-multiple' : ''}>
      <div class="subida ${alta ? 'alta' : ''}"><span class="bandeja">${icon('upload', 'l')}</span>
        <div><strong>${esc(titulo)}</strong><small>o <span class="enlace">elegilo desde tu equipo</span> · ${esc(hint)}</small></div>
        <input type="file" ${multiple ? 'multiple' : ''} aria-label="${esc(titulo)}"></div>
      <div class="pila s archivos" style="margin-top:10px" aria-live="polite"></div>
      ${ejemplo ? `<button type="button" class="enlace" data-ejemplo="${esc(ejemplo)}" style="margin-top:8px">Probar con un archivo de ejemplo</button>` : ''}</div>`;
  async function subir(z, f) {
    const lista = $('.archivos', z);
    if (!z.hasAttribute('data-multiple')) { lista.innerHTML = ''; $('.subida', z).hidden = true; }
    if (f.size > Number(z.dataset.max) * 1048576) {
      $('.subida', z).hidden = false;
      return FM.toast({ type: 'error', title: 'No pudimos subir el archivo', text: `«${f.name}» pesa ${peso(f.size)}. Probá con uno de menos de ${z.dataset.max} MB.` });
    }
    const fila = document.createElement('div'); fila.className = 'arch';
    fila.innerHTML = `<span class="tipo ${tipoArch(f.name)}">${esc(ext(f.name).toUpperCase().slice(0, 4))}</span><strong title="${esc(f.name)}">${esc(f.name)}</strong>
      <span class="acc"><button class="btn icono ch plano" aria-label="Quitar ${esc(f.name)}">${icon('close', 's')}</button></span>
      <span class="est"><span class="e-txt">Subiendo… 0 %</span></span><div class="barra"><i style="width:0"></i></div>`;
    lista.appendChild(fila);
    let vivo = true;
    $('.acc button', fila).onclick = () => { vivo = false; fila.remove(); if (!lista.children.length) $('.subida', z).hidden = false; FM.actions[z.dataset.on]?.(null, z); };
    for (let p = 0; p <= 100 && vivo; p += 9 + Math.random() * 16) { $('.barra i', fila).style.width = `${Math.min(p, 100)}%`; $('.e-txt', fila).textContent = `Subiendo… ${Math.min(Math.round(p), 100)} %`; await espera(130); }
    if (!vivo) return;
    $('.barra i', fila).style.width = '100%'; $('.est', fila).innerHTML = `<span class="puntos"><i></i><i></i><i></i></span> Comprobando que sea seguro`;
    await espera(1100); if (!vivo) return;
    $('.barra', fila).remove(); $('.est', fila).className = 'est ok'; $('.est', fila).innerHTML = `${icon('check', 's')} Listo · ${peso(f.size)}`;
    FM.actions[z.dataset.on]?.(f, z);
  }
  FM.subirDemo = subir;
  document.addEventListener('change', (e) => { const z = e.target.closest('.zona-subida'); if (z && e.target.type === 'file') { [...e.target.files].forEach((f) => subir(z, f)); e.target.value = ''; } });
  ['dragenter', 'dragover'].forEach((t) => document.addEventListener(t, (e) => { const s = e.target.closest?.('.subida'); if (s) { e.preventDefault(); s.classList.add('sobre'); } }));
  ['dragleave', 'drop'].forEach((t) => document.addEventListener(t, (e) => { const s = e.target.closest?.('.subida'); if (!s) return; if (t === 'dragleave' && s.contains(e.relatedTarget)) return; s.classList.remove('sobre'); }));
  document.addEventListener('drop', (e) => { const z = e.target.closest?.('.zona-subida'); if (!z) return; e.preventDefault(); const fs = [...(e.dataTransfer?.files || [])]; (z.hasAttribute('data-multiple') ? fs : fs.slice(0, 1)).forEach((f) => subir(z, f)); if (fs.length > 1 && !z.hasAttribute('data-multiple')) FM.toast({ type: 'info', title: 'Tomamos sólo el primer archivo', text: 'Acá va un archivo por vez.' }); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ejemplo]'); if (b) subir(b.closest('.zona-subida'), { name: b.dataset.ejemplo, size: 148000 + Math.round(Math.random() * 400000) }); });

  /* ---------- Foxy trabajando ---------- */
  FM.foxyCarga = (destino, { titulo = 'Foxy está preparando tu propuesta', pasos, ms = 5200, compacta = false, pose = 'foxy-pensando.webp', nota = 'Podés seguir en otra pantalla: te avisamos cuando esté.' }) =>
    new Promise((ok) => {
      const n = pasos.length;
      destino.innerHTML = `<div class="foxy-carga ${compacta ? 'compacta' : ''}" role="status" aria-live="polite"><img src="${FM.img(pose)}" alt="" aria-hidden="true">
        <div><h3>${esc(titulo)}</h3><p class="paso-txt"><span>${esc(pasos[0])}</span></p>
        <div class="sendero">${pasos.map((_, i) => `<i></i>${i < n - 1 ? '<b></b>' : ''}`).join('')}</div>
        ${compacta ? '' : `<p class="pie"><span>${esc(nota)}</span><button class="enlace" data-cancela>Cancelar</button></p>`}</div></div>`;
      const ps = $$('.sendero i', destino), ls = $$('.sendero b', destino); let i = 0, vivo = true;
      const pinta = () => { ps.forEach((p, k) => { p.className = k < i ? 'hecha' : k === i ? 'ahora' : ''; }); ls.forEach((l, k) => l.classList.toggle('hecha', k < i)); $('.paso-txt', destino).innerHTML = `<span>${esc(pasos[Math.min(i, n - 1)])}</span>`; };
      pinta();
      const c = $('[data-cancela]', destino); if (c) c.onclick = () => { vivo = false; ok(false); };
      (async () => { while (i < n && vivo) { await espera(ms / n); i++; if (i < n && vivo && destino.isConnected) pinta(); } if (vivo) ok(destino.isConnected); })();
    });

  /* ---------- Texto que aparece de a poco (respuestas de Foxy) ---------- */
  FM.escribir = async (el, html) => {
    if (reducido()) { el.innerHTML = html; return; }
    const partes = html.split(/(<[^>]+>|\s+)/).filter(Boolean); let acc = '';
    for (const p of partes) { acc += p; if (!p.startsWith('<') && p.trim()) { el.innerHTML = acc; el.scrollIntoView({ block: 'nearest' }); await new Promise((r) => setTimeout(r, 16)); } }
    el.innerHTML = html;
  };

  /* ---------- Delegación de acciones ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
    const fn = FM.actions[a.dataset.act]; if (fn) { if (a.tagName === 'A' && !a.getAttribute('href')) e.preventDefault(); fn(a, e); }
  });
  document.addEventListener('change', (e) => { const a = e.target.closest('[data-cambio]'); if (a) FM.actions[a.dataset.cambio]?.(a, e); });
  document.addEventListener('input', (e) => { const a = e.target.closest('[data-escribe]'); if (a) FM.actions[a.dataset.escribe]?.(a, e); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && capas.length && capas[capas.length - 1].cerrable !== false) FM.cerrarCapa();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); FM.actions.buscar?.(); }
  });
  FM.actions.interruptor = (b) => b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true');
  FM.actions.pronto = () => FM.toast({ type: 'info', title: 'Fuera del alcance de esta maqueta', text: 'Este paso no cambia de diseño; queda como está en la app.' });
})();
