/* «Organizar mi repaso» conserva la pantalla que ya tiene la aplicación: tres pasos en un diálogo, el recorrido y la confirmación
   antes de la Agenda. Sale de apps/web/src/features/study/practice/exam-planning/. */
(() => {
  const FH = window.FH; const { icon, esc, $, $$ } = FH;
  const PASOS = ['Fecha', 'Temas', 'Horarios'], DURA = [[15, '15 minutos', 'Un repaso corto'], [25, '25 minutos', 'El ritmo de siempre'], [40, '40 minutos', 'Para ir a fondo']];
  const AVISOS = [['', 'Sin aviso'], ['0', 'Al comenzar'], ['15', '15 minutos antes'], ['60', '1 hora antes'], ['1440', '1 día antes']];
  const dlg = $('#plan'), capa = $('#capa');
  const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, MENOS = svg('<path d="M5 12h14"/>'), CHISPA = svg('<path d="m12 3 2.400 6.600L21 12l-6.600 2.400L12 21l-2.400-6.600L3 12l6.600-2.400zM20 2v4M18 4h4"/>');
  let P = {};

  /* ---------- Las sesiones ---------- */
  const TITULOS = ['Volver a la idea', 'Practicar con casos nuevos', 'Cerrar las dudas que quedaron', 'Mezclar todo lo que viste', 'Un último repaso'];
  const PRIMERA = 'Explicá la idea con tus palabras sin mirar el material. Después compará tu explicación con el apunte y marcá una duda.', OTRA = 'Recordá la idea antes de abrir el apunte. Aplicala a un caso distinto y anotá qué tuviste que ajustar.';
  const dias = (a, b) => Math.round((FH.dia(b) - FH.dia(a)) / 864e5);
  FH.sesiones = (v) => { const xs = FH.ids.filter((t) => v.temas.includes(t)), d = dias(v.desde, v.hasta); return Array.from({ length: v.ses }, (_, i) => ({ id: i, dia: FH.en(Math.floor(i * (d - 1) / (v.ses - 1)), v.desde), hora: v.hora, min: v.min, titulo: TITULOS[i], temas: FH.tema(xs[i % xs.length]), que: i < xs.length ? PRIMERA : OTRA, aviso: '' })); };
  /* Una lista de momentos, la misma en el chat, en el recorrido y al confirmar. */
  const lista = (ss, extra = () => '', conTemas = true) => `<ol class="rp">${ss.map((s) => `<li><b>${FH.corta(s.dia)}</b><span>${s.hora}, ${s.min} min</span><div><strong>${esc(s.titulo)}</strong>${conTemas ? `<em>${s.temas}</em>` : ''}<small>${esc(s.que)}</small>${extra(s)}</div></li>`).join('')}</ol>`;
  const total = (ss) => ss.reduce((n, s) => n + s.min, 0);
  FH.momentos = (r) => `<div class="hoja-cab"><p>${FH.plural(r.ses.length, 'momento', 'momentos')}, ${total(r.ses)} min en total.</p></div><div class="rp-chat">${lista(r.ses)}<p class="rp-nota">Vos elegís cuáles de estos momentos van a tu agenda. Podés moverlos si algún día no llegás.</p></div>`;

  /* ---------- Diálogo ---------- */
  const marco = (d, id, titulo, sub, cuerpo, pie = '') => { d.innerHTML = `<header class="d-cab"><div><h2 id="${id}" tabindex="-1">${titulo}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="cerrar" data-rp="cerrar" aria-label="Cerrar">${icon('close')}</button></header><div class="d-cuerpo">${cuerpo}</div>${pie ? `<footer class="d-pie">${pie}</footer>` : ''}`; };
  const mostrar = (d, id) => { if (!d.open) d.showModal(); $(`#${id}`).focus({ preventScroll: true }); };
  const nota = (t, tono) => t ? `<p class="rp-nota ${tono}" role="${tono === 'error' ? 'alert' : 'status'}">${t}</p>` : '';
  const cerrarYa = () => { P.sucio = false; if (capa.open) capa.close(); if (dlg.open) dlg.close(); };
  /* Con cambios sin guardar pregunta antes de cerrar, como en la aplicación. */
  const cerrar = () => {
    if (!P.sucio) return cerrarYa(); P.capa = 'salir';
    marco(capa, 'c-titulo', '¿Cerrás esta vista?', '', '<p>Tenés cambios sin guardar. ¿Querés cerrar esta vista?</p>', `<button type="button" class="b chico" data-rp="volver">Seguir acá</button><button type="button" class="b fuerte" data-rp="salir">Cerrar</button>`); mostrar(capa, 'c-titulo');
  };

  /* ---------- Los tres pasos ---------- */
  const temas = (v) => {
    const todos = FH.ids.every((t) => v.temas.includes(t));
    return `<div class="rp-temas" role="group" aria-labelledby="rp-que"><div class="rp-temas-cab"><span id="rp-que">¿Qué temas querés incluir?</span><button type="button" class="enlace" data-rp="carpeta">${todos ? 'Quitar' : 'Elegir'} toda la carpeta</button></div><div class="rp-lista">${FH.C.plan.map(([n, ts], u) => { const ids = ts.map((_, i) => `${u}.${i}`), k = ids.filter((t) => v.temas.includes(t)).length;
      return `<div class="rp-uni"><div class="rp-uni-cab"><strong>Unidad ${u + 1}: ${n}</strong><span>${k ? `${k} de ${ids.length}` : FH.plural(ids.length, 'tema', 'temas')}</span><button type="button" class="enlace" data-rp="unidad" data-u="${u}" aria-label="${k === ids.length ? 'Quitar' : 'Elegir'} todos los temas de ${n}">${k === ids.length ? 'Quitar todos' : 'Elegir todos'}</button></div><div class="rp-uni-temas">${ids.map((t) => `<label class="marcar"><input type="checkbox" name="rp-tema" value="${t}"${v.temas.includes(t) ? ' checked' : ''}><i aria-hidden="true">${icon('check', 's')}</i><span>${FH.tema(t)}</span></label>`).join('')}</div></div>`; }).join('')}</div></div>`;
  };
  const paso = {
    1: (v) => `<p class="rp-sub">Contanos para qué te preparás y cuándo. Foxy reparte el repaso hasta ese día.</p><label class="rp-campo">¿Para qué te estás preparando?<input class="linea" name="rp-nota" maxlength="120" value="${esc(v.nota)}" placeholder="Por ejemplo: evaluación sobre los temas de tu carpeta"></label>
      <div class="rp-par"><label class="rp-campo">Empezar el<input class="linea" type="date" name="rp-desde" value="${v.desde}"></label><label class="rp-campo">Fecha de la evaluación<input class="linea" type="date" name="rp-hasta" value="${v.hasta}"></label></div>`,
    2: (v) => `<div data-rp-temas>${temas(v)}</div>`,
    3: (v) => `<fieldset class="rp-campo"><legend>Tiempo por sesión</legend><div class="rp-tres">${DURA.map(([m, t, d]) => `<label class="rp-op"><input type="radio" name="rp-min" value="${m}"${v.min === m ? ' checked' : ''}><strong>${t}</strong><small>${d}</small><i aria-hidden="true">${icon('check', 's')}</i></label>`).join('')}</div></fieldset>
      <div class="rp-par"><div class="rp-campo"><span id="rp-cuantas">Cantidad de sesiones</span><div class="rp-cuenta" role="group" aria-labelledby="rp-cuantas"><button type="button" class="b chico" data-rp="menos" aria-label="Una sesión menos"${v.ses <= 2 ? ' disabled' : ''}>${MENOS}</button><input class="linea" type="number" name="rp-ses" min="2" max="5" value="${v.ses}" aria-labelledby="rp-cuantas"><button type="button" class="b chico" data-rp="mas" aria-label="Una sesión más"${v.ses >= 5 ? ' disabled' : ''}>${icon('plus')}</button></div></div><label class="rp-campo">Horario preferido<input class="linea" type="time" name="rp-hora" value="${v.hora}"></label></div>
      <p class="rp-pie">${FH.C.nombre}. Vas a ver la propuesta y elegir qué sesiones van a tu Agenda.</p>`,
  };
  const armar = (foco) => {
    const v = FH.valores('repaso'), n = P.paso;
    marco(dlg, 'plan-titulo', 'Un plan para llegar con calma', '', `${nota(P.error, 'error')}<form class="rp-form" novalidate><ol class="etapas" aria-label="Pasos para organizar tu repaso">${PASOS.map((t, i) => { const k = i + 1; return `<li data-estado="${k < n ? 'hecha' : k === n ? 'ahora' : 'falta'}"${k === n ? ' aria-current="step"' : ''}>${k < n ? `<button type="button" data-rp="paso" data-n="${k}" aria-label="Volver al paso ${k}: ${t}"><b aria-hidden="true">${icon('check', 's')}</b><span>${t}</span></button>` : `<b aria-hidden="true">${k}</b><span>${t}</span>`}</li>`; }).join('')}</ol>
      <div class="rp-paso">${paso[n](v)}</div><div class="rp-botones"><button type="button" class="b chico" data-rp="${n > 1 ? 'atras' : 'cerrar'}">${n > 1 ? 'Atrás' : 'Cancelar'}</button>${n < 3 ? `<button type="button" class="b fuerte" data-rp="sigue">Siguiente${icon('arrowR')}</button>` : `<button class="b fuerte">${CHISPA}Preparar mi plan</button>`}</div></form>`);
    mostrar(dlg, 'plan-titulo'); if (foco) $(foco, dlg)?.focus({ preventScroll: true });
  };
  const falta = (v, n) => n === 1 ? !v.nota.trim() ? 'Contá para qué te estás preparando.' : !v.desde || !v.hasta ? 'Elegí cuándo empezás y la fecha de la evaluación.' : v.hasta < v.desde ? 'La evaluación tiene que ser después del primer día de repaso.' : '' : n === 2 && !v.temas.length ? 'Elegí al menos un tema para tu repaso.' : '';
  const revisar = (v) => {
    const [h, m] = (v.hora || '').split(':').map(Number); let t = falta(v, 1) || falta(v, 2); if (t) return t;
    if (v.hasta <= v.desde) return 'Elegí una evaluación posterior al inicio.'; if (!v.hora) return 'Revisá el horario y la duración de las sesiones.'; if (h * 60 + m + v.min >= 1440) return 'Elegí un horario que permita terminar la sesión en el mismo día.';
    if (new Date(`${v.desde}T${v.hora}`) <= new Date()) return 'El horario de inicio ya pasó. Elegí una fecha de inicio futura o un horario posterior.';
    return v.ses < 2 || v.ses > 5 || v.ses > dias(v.desde, v.hasta) ? 'Elegí entre 2 y 5 sesiones, con al menos un día disponible por sesión.' : '';
  };
  FH.abrirRepaso = (n = 1) => { P = { paso: n, error: '', sucio: false }; armar(); };
  /* Un plan de ejemplo, para mirar los pasos y el resultado sin completar nada. */
  FH.repasoDeEjemplo = () => { const v = FH.valores('repaso'); v.nota ||= 'Evaluación de ecuaciones'; if (!v.hasta) Object.assign(v, { desde: FH.en(1), hasta: FH.habil(FH.en(11)) }); if (!v.temas.length) v.temas = FH.ids.filter((t) => FH.flojo(FH.estado(t))); return structuredClone(v); };

  /* ---------- Tu recorrido de repaso ---------- */
  const acciones = (s) => P.r.agenda.has(s.id) ? `<div class="rp-acc"><span class="etq e-firme">${icon('check', 's')}En agenda</span><button type="button" class="enlace" data-acc="simulado" data-t="En la aplicación, acá se abre Agenda en ese día.">Ver en Agenda</button></div>`
    : `<div class="rp-acc"><label class="marcar sola"><input type="checkbox" name="rp-va" value="${s.id}" aria-label="Agendar ${esc(s.titulo)}"${P.sel.has(s.id) ? ' checked' : ''}><i aria-hidden="true">${icon('check', 's')}</i><span>Agendar</span></label><button type="button" class="b texto" data-rp="editar" data-s="${s.id}" aria-label="Editar ${esc(s.titulo)}">${icon('edit')}Editar</button></div>`;
  const recorrido = (foco) => {
    const v = P.r.v; marco(dlg, 'plan-titulo', 'Tu recorrido de repaso', '', `<p class="rp-sub">Una propuesta flexible. Ajustala a tu ritmo antes de agendar.</p>
      <div class="rp-cabeza tono-lago"><i class="sello">${icon('calendar', 'l')}</i><div><h3>${esc(P.r.titulo)}</h3><p>Evaluación: ${FH.larga(v.hasta)}. ${FH.plural(P.ses.length, 'sesión', 'sesiones')}, ${total(P.ses)} min en total.</p></div><button type="button" class="b chico" data-acc="simulado" data-t="En la aplicación, acá se ve el plan en PDF.">${icon('file')}Ver el PDF</button></div>
      ${lista(P.ses, acciones)}<aside class="rp-guia"><h4>Un poco, con intención</h4><p>Si un día no llegás, recordá la idea durante cinco minutos sin mirar el apunte. Sirve más que saltear la sesión.</p></aside>${P.listo ? `<p class="rp-nota ok" role="status">Tus sesiones ya están en la Agenda. <button type="button" class="enlace" data-acc="simulado" data-t="En la aplicación, acá se abre Agenda.">Abrir Agenda</button></p>` : ''}`,
    `<button type="button" class="b chico" data-rp="cerrar">Cerrar</button><button type="button" class="b chico" data-rp="guardar"${P.sucio ? '' : ' disabled'}>Guardar plan</button><button type="button" class="b fuerte" data-rp="agenda"${P.sel.size ? '' : ' disabled'}>${icon('calendar')}Revisar Agenda</button>`);
    mostrar(dlg, 'plan-titulo'); if (foco) $(foco, dlg)?.focus({ preventScroll: true });
  };
  FH.verRepaso = (r) => { r.agenda ||= new Set(); P = { r, ses: structuredClone(r.ses), sel: new Set(r.ses.map((s) => s.id).filter((i) => !r.agenda.has(i))), sucio: false }; recorrido(); };
  const guardar = () => { P.r.ses = structuredClone(P.ses); P.sucio = false; FH.repintarCreacion(P.r); };

  /* ---------- Acomodar una sesión y confirmar ---------- */
  const elegido = () => AVISOS.find(([k]) => k === P.ed.aviso)[1];
  const editor = () => {
    const s = P.ed; P.capa = 'editar';
    marco(capa, 'c-titulo', 'Acomodá esta sesión', 'Busquemos un momento que te sirva.', `<form class="rp-form" id="rp-sesion" novalidate>${nota(P.edError, 'error')}<label class="rp-campo">Actividad<input class="linea" name="titulo" maxlength="120" value="${esc(s.titulo)}"></label><label class="rp-campo">Qué vas a practicar<textarea name="que" rows="3" maxlength="500">${esc(s.que)}</textarea></label>
      <div class="rp-par"><label class="rp-campo">Fecha<input class="linea" type="date" name="dia" value="${s.dia}"></label><label class="rp-campo">Empieza a las<input class="linea" type="time" name="hora" value="${s.hora}"></label></div>
      <div class="rp-campo"><span id="rp-aviso-r">Aviso dentro de FoxMind</span><div class="desp"><ul id="rp-avisos" role="listbox" aria-labelledby="rp-aviso-r" hidden>${AVISOS.map(([k, t]) => `<li role="option" id="rp-av-${k || 'no'}" data-aviso="${k}" aria-selected="${k === s.aviso}">${t}</li>`).join('')}</ul><button type="button" class="linea" role="combobox" data-rp="avisos" aria-haspopup="listbox" aria-expanded="false" aria-controls="rp-avisos" aria-labelledby="rp-aviso-r rp-aviso-v"><span id="rp-aviso-v">${elegido()}</span>${icon('chevD')}</button></div></div>
      <p class="rp-pie">Duración: ${s.min} minutos. Los cambios todavía no se guardan en el plan.</p></form>`, `<button type="button" class="b chico" data-rp="volver">Volver al plan</button><button class="b fuerte" form="rp-sesion">Aplicar al plan</button>`);
    mostrar(capa, 'c-titulo'); FH.crecer($('textarea', capa));
  };
  const confirmar = () => {
    const xs = P.ses.filter((s) => P.sel.has(s.id)); P.capa = 'confirmar';
    marco(capa, 'c-titulo', 'Estos momentos van a tu agenda', `${FH.plural(xs.length, 'sesión personal', 'sesiones personales')} de repaso`, `${lista(xs, undefined, false)}<p class="rp-pie">Se guardará el plan y se agregarán sólo las sesiones elegidas. No cambia las fechas de tus actividades del aula.</p>`, `<button type="button" class="b chico" data-rp="volver">Volver al plan</button><button type="button" class="b fuerte" data-rp="agregar">${icon('check')}Agregar a mi Agenda</button>`); mostrar(capa, 'c-titulo');
  };
  const avisos = (abre) => { const ul = $('#rp-avisos'), b = $('[data-rp="avisos"]'); ul.hidden = !abre; b.setAttribute('aria-expanded', abre); marcar(abre ? P.ed.aviso : null); };
  const marcar = (k) => { P.va = k; $$('[data-aviso]', capa).forEach((li) => li.classList.toggle('va', li.dataset.aviso === k)); const b = $('[data-rp="avisos"]'); if (k === null) b.removeAttribute('aria-activedescendant'); else b.setAttribute('aria-activedescendant', `rp-av-${k || 'no'}`); };
  const poner = (k) => { P.ed.aviso = k; $('#rp-aviso-v').textContent = elegido(); $$('[data-aviso]', capa).forEach((li) => li.setAttribute('aria-selected', li.dataset.aviso === k)); avisos(false); $('[data-rp="avisos"]').focus(); };

  /* ---------- Eventos ---------- */
  const unidad = (u) => FH.ids.filter((t) => t.startsWith(`${u}.`));
  const elegir = (v, ids, foco) => { const todos = ids.every((t) => v.temas.includes(t)); v.temas = todos ? v.temas.filter((t) => !ids.includes(t)) : [...new Set([...v.temas, ...ids])]; P.sucio = true; pintarTemas(v, foco); };
  const pintarTemas = (v, foco) => { const y = $('.rp-lista', dlg).scrollTop; $('[data-rp-temas]', dlg).innerHTML = temas(v); $('.rp-lista', dlg).scrollTop = y; $(foco, dlg).focus({ preventScroll: true }); };
  const cuantas = (v, n, foco) => { v.ses = n; P.sucio = true; armar(foco); if (document.activeElement.id === 'plan-titulo') $('[name="rp-ses"]', dlg).focus(); };
  const acto = {
    cerrar: () => capa.open ? capa.close() : cerrar(), salir: cerrarYa, volver: () => capa.close(),
    paso: (v, d) => { P.error = ''; P.paso = +d.n; armar(); }, atras: () => { P.error = ''; P.paso -= 1; armar('.fuerte'); },
    sigue: (v) => { P.error = falta(v, P.paso); if (!P.error) P.paso += 1; armar(P.error ? P.error.startsWith('Contá') ? '[name="rp-nota"]' : P.paso === 1 ? '[name="rp-hasta"]' : '[name="rp-tema"]' : '.fuerte'); },
    carpeta: (v) => elegir(v, FH.ids, '[data-rp="carpeta"]'), unidad: (v, d) => elegir(v, unidad(d.u), `[data-u="${d.u}"]`), menos: (v) => cuantas(v, v.ses - 1, '[data-rp="menos"]'), mas: (v) => cuantas(v, v.ses + 1, '[data-rp="mas"]'),
    editar: (v, d) => { P.ed = structuredClone(P.ses.find((s) => s.id === +d.s)); P.edError = ''; editor(); }, avisos: () => avisos($('#rp-avisos').hidden),
    guardar: () => { guardar(); recorrido(); FH.decir('Guardamos el plan.'); }, agenda: confirmar,
    agregar: () => { guardar(); P.sel.forEach((i) => P.r.agenda.add(i)); P.sel.clear(); P.listo = true; capa.close(); recorrido(); const c = $('.d-cuerpo', dlg); c.scrollTop = c.scrollHeight; },
  };
  [dlg, capa].forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d) return acto.cerrar(); const li = e.target.closest('[data-aviso]'); if (li) return poner(li.dataset.aviso); const b = e.target.closest('[data-rp]'); if (b && !b.disabled) acto[b.dataset.rp](FH.valores('repaso'), b.dataset); });
    d.addEventListener('cancel', (e) => { if (e.target !== d) return; e.preventDefault(); if (d === capa && P.capa === 'editar' && !$('#rp-avisos').hidden) return avisos(false); acto.cerrar(); });
    d.addEventListener('submit', (e) => {
      e.preventDefault(); e.stopPropagation(); const v = FH.valores('repaso');
      if (d === capa) { Object.assign(P.ed, Object.fromEntries(new FormData(e.target))); if (!P.ed.titulo.trim() || !P.ed.dia || !P.ed.hora) { P.edError = 'Completá la actividad, la fecha y la hora.'; return editor(); } P.ses = P.ses.map((s) => s.id === P.ed.id ? P.ed : s); P.sucio = true; const { id } = P.ed; capa.close(); return recorrido(`[data-rp="editar"][data-s="${id}"]`); }
      if (P.paso < 3) return acto.sigue(v); P.error = revisar(v); if (P.error) return armar('.fuerte'); P.sucio = false; FH.pedir('repaso', v, v.nota.trim());
    });
    d.addEventListener('input', (e) => {
      const x = e.target, k = x.name.replace('rp-', ''), v = FH.valores('repaso'); if (d === capa) { if (x.name in P.ed) P.ed[x.name] = x.value; return; }
      if (k === 'va') { P.sel[x.checked ? 'add' : 'delete'](+x.value); $('[data-rp="agenda"]', dlg).disabled = !P.sel.size; return; }
      P.sucio = true; if (k === 'tema') { v.temas = FH.ids.filter((t) => t === x.value ? x.checked : v.temas.includes(t)); return pintarTemas(v, `[value="${x.value}"]`); }
      if (k === 'ses') { if (+x.value >= 2 && +x.value <= 5) v.ses = +x.value; return; } v[k] = k === 'min' ? +x.value : x.value;
    });
    d.addEventListener('change', (e) => { if (e.target.name === 'rp-ses') cuantas(FH.valores('repaso'), Math.min(5, Math.max(2, Math.round(+e.target.value) || 2)), '[name="rp-ses"]'); });
  });
  capa.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-rp="avisos"]'); if (!b) return; const abierto = !$('#rp-avisos').hidden, i = AVISOS.findIndex(([k]) => k === (P.va ?? P.ed.aviso)), paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (paso) { e.preventDefault(); if (!abierto) return avisos(true); marcar(AVISOS[Math.min(AVISOS.length - 1, Math.max(0, i + paso))][0]); }
    if (abierto && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); poner(P.va); }
  });
  dlg.addEventListener('close', () => { if (dlg.open) return; const { r } = P; dlg.innerHTML = ''; FH.alCerrarRepaso(r); });
})();
