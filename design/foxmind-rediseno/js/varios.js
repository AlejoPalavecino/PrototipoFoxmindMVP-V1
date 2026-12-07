/* Agenda, notificaciones, perfil y guía de cambios de la maqueta. */
(() => {
  const { icon, esc, $, $$ } = FM; const D = window.FM_DATA; const S = FM.S;

  /* ---------- Agenda: mes, semana y día; detalle del día; crear, editar y repetir eventos ---------- */
  let dia = FM.HOY.dia, vista = 'mes';
  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], DC = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], PLUR = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'];
  const dow = FM.dow, fechaL = (d) => `${DIAS[dow(d)]} ${d} de diciembre`, fechaC = (d) => `${DC[dow(d)]} ${d} de diciembre`;
  const TIPOS = FM.EV_TIPOS, COLS = FM.EV_COLORES, ELEGIBLES = ['clase', 'reunion', 'tarea', 'examen', 'estudio', 'recordatorio', 'otro'], nomTipo = (a) => TIPOS[FM.evCat(a)][0];
  const colores = (act, sel, extra, nombre) => `<div class="ev-colores" role="radiogroup" aria-label="${nombre}">${COLS.map(([c, n]) => `<button type="button" role="radio" class="c-${c}" data-act="${act}" data-c="${c}" ${extra} aria-checked="${c === sel}" aria-label="${n}" title="${n}">${c === sel ? icon('check', 's') : ''}</button>`).join('')}</div>`;
  const AVISOS = [['0', 'A la hora'], ['10', '10 minutos antes'], ['30', '30 minutos antes'], ['60', 'Una hora antes'], ['1440', 'Un día antes'], ['no', 'Sin aviso']];
  const rango = (a) => (a.todoDia ? 'Todo el día' : a.fin ? `${a.h} a ${a.fin}` : a.h);
  const lista = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
  const repTxt = (r, d) => { if (!r) return ''; const ord = ['primer', 'segundo', 'tercer', 'cuarto', 'último'][Math.floor((d - 1) / 7)];
    const base = { dia: 'Todos los días', habiles: 'De lunes a viernes', semana: `Todos los ${PLUR[dow(d)]}`, 'mes-n': `El día ${d} de cada mes`, 'mes-dow': `El ${ord} ${DIAS[dow(d)].toLowerCase()} de cada mes`, custom: `Los ${lista([...r.dias].sort().map((x) => PLUR[x]))}` }[r.tipo];
    return base + (r.hasta ? `, hasta el ${r.hasta} de diciembre` : ''); };
  const lunesDe = (d) => d - dow(d);
  const fuera = (d) => d < 1 || d > 31, numero = (d) => (d < 1 ? 30 + d : d > 31 ? d - 31 : d);
  const chip = (a, d, cls) => `<button class="${cls} ${a.tipo} ${FM.evCls(a)}" data-act="ag-abrir" data-d="${d}"><small class="num">${rango(a)}</small><span>${esc(a.t)}</span>${cls === 'dia-ev' && (a.desc || a.d) ? `<small>${esc(a.desc || FM.evDetalle(a))}</small>` : ''}</button>`;
  const mesHtml = () => { const celdas = [{ n: 30, fuera: true }, ...Array.from({ length: 31 }, (_, i) => ({ n: i + 1 })), { n: 1, fuera: true }, { n: 2, fuera: true }, { n: 3, fuera: true }];
    return `<div class="mes">${DC.map((d) => `<span class="dn">${d}</span>`).join('')}${celdas.map((c) => { const es = c.fuera ? [] : FM.agendaDia(c.n); return `<button class="${c.fuera ? 'fuera' : ''} ${!c.fuera && c.n === FM.HOY.dia ? 'hoy' : ''}" ${c.fuera ? 'disabled' : `data-act="ag-abrir" data-d="${c.n}" aria-pressed="${c.n === dia}" aria-label="${c.n} de diciembre${es.length ? `, ${es.length} ${es.length === 1 ? 'evento' : 'eventos'}` : ''}. Ver el día"`}><b class="num">${c.n}</b>${es.slice(0, 2).map((a) => `<span class="ev ${a.tipo} ${FM.evCls(a)}">${esc(a.t)}</span>`).join('')}${es.length > 2 ? `<span class="tenue" style="font-size:0.7rem">y ${es.length - 2} más</span>` : ''}</button>`; }).join('')}</div>`; };
  const semanaHtml = () => { const l = lunesDe(dia);
    return `<div class="sem-v">${Array.from({ length: 7 }, (_, i) => l + i).map((d) => { const f = fuera(d), es = f ? [] : FM.agendaDia(d);
      return `<div class="sem-col ${f ? 'fuera' : ''} ${d === FM.HOY.dia ? 'hoy' : ''}"><button class="sem-cab" ${f ? 'disabled' : `data-act="ag-abrir" data-d="${d}" aria-pressed="${d === dia}" aria-label="${fechaL(d)}, ${es.length} ${es.length === 1 ? 'evento' : 'eventos'}. Ver el día"`}><span>${DC[dow(d)]}</span><b class="num">${numero(d)}</b></button><div class="sem-evs">${es.map((a) => chip(a, d, 'sem-ev')).join('') || (f ? '' : '<span class="sem-nada">Libre</span>')}</div></div>`; }).join('')}</div>`; };
  const diaHtml = () => { const es = FM.agendaDia(dia), todo = es.filter((a) => a.todoDia), conHora = es.filter((a) => !a.todoDia), hs = conHora.map((a) => Number(a.h.slice(0, 2)));
    const desde = Math.min(7, ...hs), hasta = Math.max(21, ...hs);
    return `<ol class="dia-v">${todo.length ? `<li><time>Todo el día</time><div>${todo.map((a) => chip(a, dia, 'dia-ev')).join('')}</div></li>` : ''}${Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).map((h) => `<li><time class="num">${String(h).padStart(2, '0')}:00</time><div>${conHora.filter((a) => Number(a.h.slice(0, 2)) === h).map((a) => chip(a, dia, 'dia-ev')).join('')}</div></li>`).join('')}</ol>`; };
  const tituloVista = () => { if (vista === 'mes') return 'Diciembre de 2026'; if (vista === 'dia') return fechaL(dia); const l = lunesDe(dia), mes = (d) => (d < 1 ? 'nov' : d > 31 ? 'ene' : 'dic'); return `Semana del ${numero(l)} ${mes(l) === mes(l + 6) ? '' : `de ${mes(l)} `}al ${numero(l + 6)} de ${mes(l + 6)}`; };
  FM.ruta('/agenda', () => { const prox = FM.agendaProx(FM.HOY.dia + 1, 4), paso = { mes: 'Mes', semana: 'Semana', dia: 'Día' }[vista];
    return { nav: 'agenda', titulo: 'Agenda', html: `<div class="pagina"><div class="cab"><div><h1>Agenda</h1><p class="sub">${S.rol === 'docente' ? 'Tus clases, los cierres de actividades y tus eventos.' : 'Los cierres de tus actividades y tus eventos de estudio.'}</p></div><button class="btn primario" data-act="evento-nuevo">${icon('plus', 's')}Crear evento</button></div>
      <div class="dos"><section class="tarjeta"><div class="ag-barra"><h2>${tituloVista()}</h2><div class="fila envuelve"><div class="seg" role="tablist" aria-label="Vista del calendario">${[['mes', 'Mes'], ['semana', 'Semana'], ['dia', 'Día']].map(([v, l]) => `<button role="tab" aria-selected="${vista === v}" data-act="ag-vista" data-v="${v}">${l}</button>`).join('')}</div>
            <div class="fila"><button class="btn ch" data-act="ag-hoy">Hoy</button><button class="btn icono ch" data-act="ag-mov" data-s="-1" aria-label="${paso} anterior">${icon('chevL', 's')}</button><button class="btn icono ch" data-act="ag-mov" data-s="1" aria-label="${paso} siguiente">${icon('chevR', 's')}</button></div></div></div>
          ${{ mes: mesHtml, semana: semanaHtml, dia: diaHtml }[vista]()}
          <div class="ag-leyenda"><ul class="sem-leyenda">${Object.keys(TIPOS).filter((c) => S.rol === 'docente' || c !== 'clase' || FM.agendaProx(1, 99).some((a) => FM.evCat(a) === c)).map((c) => `<li><i class="ev-pt c-${FM.colorTipo(c)}"></i>${TIPOS[c][0]}</li>`).join('')}</ul><button class="btn ch plano" data-act="ag-colores">${icon('edit', 's')}Cambiar colores</button></div></section>
        <aside class="pila l"><section class="tarjeta"><p class="tenue" style="font-weight:800;font-size:var(--t-sm)">Hoy</p><h2 style="margin-bottom:12px">${fechaL(FM.HOY.dia)}</h2>${FM.diaLista(FM.HOY.dia, 'No tenés nada agendado para hoy.')}
            <button class="btn ch" style="margin-top:14px" data-act="ag-abrir" data-d="${FM.HOY.dia}">${icon('eye', 's')}Ver el día completo</button></section>
          <section class="tarjeta"><h2 class="tit-sec">Lo que viene</h2>${prox.map((a) => `<button class="renglon" data-act="ag-abrir" data-d="${a.dia}"><b class="ag-fecha num">${a.dia}<small>dic</small></b><span class="crece" style="text-align:left"><strong><i class="ev-pt ${FM.evCls(a)}"></i>${esc(a.t)}</strong><small>${rango(a)} · ${nomTipo(a)}</small></span></button>`).join('') || '<p class="tenue">Nada más por este mes.</p>'}</section></aside></div></div>` }; });
  const soloDic = () => FM.toast({ type: 'info', title: 'La maqueta muestra sólo diciembre de 2026' });
  let capaDia = null;
  /* El día completo: todo lo agendado, con su horario, descripción y repetición. */
  function abrirDia(d) { capaDia?.close(); dia = d; if (location.hash.startsWith('#/agenda')) FM.render(); const es = FM.agendaDia(d);
    capaDia = FM.dialog({ title: fechaL(d), sub: d === FM.HOY.dia ? `Hoy · ${es.length === 1 ? '1 evento' : `${es.length} eventos`}` : es.length === 1 ? '1 evento' : `${es.length} eventos`, cls: 'dia-pop',
      body: es.length ? es.map((a) => { const i = D.agenda.indexOf(a); return `<article class="dia-item ${a.tipo} ${FM.evCls(a)}"><div class="dia-hora num">${a.todoDia ? 'Todo el día' : a.h}${a.fin && !a.todoDia ? `<small>a ${a.fin}</small>` : ''}</div><div><strong>${esc(a.t)}</strong><p class="tenue">${nomTipo(a)}${a.desc || a.d === 'Evento tuyo' ? '' : ` · ${esc(FM.evDetalle(a))}`}</p>${a.desc ? `<p class="dia-desc">${esc(a.desc)}</p>` : ''}
          ${a.rep ? `<p class="dia-meta">${icon('refresh', 's')}${repTxt(a.rep, a.dia)}</p>` : ''}${a.mio && a.aviso && a.aviso !== 'no' ? `<p class="dia-meta">${icon('bell', 's')}Aviso: ${AVISOS.find(([v]) => v === a.aviso)[1].toLowerCase()}</p>` : ''}
          ${a.act ? `<a class="enlace" href="#/actividad/${a.act}" data-act="cerrar">Abrir la actividad</a>` : ''}</div>
          ${a.mio ? `<div class="fila"><button class="btn icono ch plano" data-act="ev-editar" data-i="${i}" aria-label="Editar ${esc(a.t)}">${icon('edit', 's')}</button><button class="btn icono ch plano" data-act="ev-borrar" data-i="${i}" data-d="${d}" aria-label="Eliminar ${esc(a.t)}">${icon('trash', 's')}</button></div>` : '<span></span>'}</article>`; }).join('')
        : `<div class="vacio"><img src="${FM.img('empty-320.webp')}" alt="" aria-hidden="true"><div><h3>Día libre</h3><p>No hay nada agendado para este día.</p></div></div>`,
      footer: `${location.hash.startsWith('#/agenda') && vista !== 'dia' ? `<button class="btn plano" data-act="ag-ver-dia">Ver en la vista de día</button>` : ''}<span class="crece"></span><button class="btn primario" data-act="evento-nuevo" data-d="${d}">${icon('plus', 's')}Crear evento este día</button>`, onClose: () => { capaDia = null; } }); }
  Object.assign(FM.actions, {
    'ag-abrir': (b) => abrirDia(Number(b.dataset.d)),
    'ag-vista': (b) => { vista = b.dataset.v; FM.render(); $(`.seg [data-v="${vista}"]`)?.focus(); },
    'ag-ver-dia': () => { capaDia?.close(); vista = 'dia'; FM.render(); },
    'ag-hoy': () => { dia = FM.HOY.dia; FM.render(); },
    'ag-mov': (b) => { const s = Number(b.dataset.s); if (vista === 'mes') return soloDic();
      if (vista === 'dia') { if (fuera(dia + s)) return soloDic(); dia += s; } else { const l = lunesDe(dia) + 7 * s; if (l > 31 || l + 6 < 1) return soloDic(); dia = Math.min(31, Math.max(1, dia + 7 * s)); }
      FM.render(); $(`[data-act="ag-mov"][data-s="${s}"]`)?.focus(); },
    'ev-borrar': (b) => { const i = Number(b.dataset.i), a = D.agenda[i], d = Number(b.dataset.d); D.agenda.splice(i, 1); abrirDia(d);
      FM.toast({ type: 'info', title: a.rep ? 'Eliminamos el evento y sus repeticiones' : 'Eliminamos el evento', text: a.t, action: { label: 'Deshacer', fn: () => { D.agenda.splice(i, 0, a); capaDia ? abrirDia(d) : FM.render(); } } }); },
    'ev-editar': (b) => formEvento(Number(b.dataset.i)),
    'evento-nuevo': (b) => formEvento(null, b?.dataset?.d ? Number(b.dataset.d) : location.hash.startsWith('#/agenda') ? dia : FM.HOY.dia),
  });

  /* Colores por tipo: la elección vale para todos los eventos de ese tipo que no tengan un color propio. */
  let capaCol = null;
  const pintaColores = (foco) => { const z = $('.cuerpo', capaCol.caja), mios = S.evColores[S.rol];
    z.innerHTML = `${Object.keys(TIPOS).map((c) => `<div class="col-fila"><div><strong><i class="ev-pt c-${FM.colorTipo(c)}"></i>${TIPOS[c][0]}</strong>${mios[c] && mios[c] !== TIPOS[c][1] ? '<small class="tenue">Color cambiado</small>' : ''}</div>${colores('ag-color-tipo', FM.colorTipo(c), `data-t="${c}"`, `Color de ${TIPOS[c][0]}`)}</div>`).join('')}`;
    $('[data-act="ag-restaurar"]', capaCol.caja).disabled = !Object.keys(mios).some((c) => mios[c] !== TIPOS[c][1]); if (foco) $(foco, z)?.focus(); };
  Object.assign(FM.actions, {
    'ag-colores': () => { capaCol = FM.dialog({ title: 'Tipos y colores', sub: 'El color de cada tipo se usa en todo tu calendario. Un evento con color propio lo conserva.', cls: 'col-form', body: '', footer: '<button class="btn plano" data-act="ag-restaurar">Volver a los colores originales</button><span class="crece"></span><button class="btn primario" data-act="cerrar">Listo</button>', onClose: () => { capaCol = null; } }); pintaColores('.ev-colores [aria-checked="true"]'); },
    'ag-color-tipo': (b) => { S.evColores[S.rol][b.dataset.t] = b.dataset.c; FM.guardarColores(); FM.render(); pintaColores(`[data-t="${b.dataset.t}"][data-c="${b.dataset.c}"]`); },
    'ag-restaurar': () => { const antes = { ...S.evColores[S.rol] }; S.evColores[S.rol] = {}; FM.guardarColores(); FM.render(); pintaColores('.ev-colores [aria-checked="true"]');
      FM.toast({ title: 'Volvimos a los colores originales', action: { label: 'Deshacer', fn: () => { S.evColores[S.rol] = antes; FM.guardarColores(); FM.render(); if (capaCol) pintaColores(); } } }); },
  });

  /* Crear o editar un evento: título, cuándo, de qué hora a qué hora, si se repite, aviso y descripción. */
  let E = null, capaEv = null;
  function formEvento(i, d) { const a = i === null ? null : D.agenda[i]; capaDia?.close();
    E = a ? { i, t: a.t, desc: a.desc || '', dia: a.dia, h: a.h, fin: a.fin || '', todoDia: !!a.todoDia, rep: a.rep?.tipo || 'no', dias: [...(a.rep?.dias || [])], hasta: a.rep?.hasta ? String(a.rep.hasta) : '', aviso: a.aviso || '30', cat: FM.evCat(a), color: a.color || '' }
      : { i: null, t: '', desc: '', dia: d, h: '18:00', fin: '19:00', todoDia: false, rep: 'no', dias: [dow(d)], hasta: '', aviso: '30', cat: S.rol === 'docente' ? 'reunion' : 'estudio', color: '' };
    capaEv = FM.dialog({ title: a ? 'Editar evento' : 'Crear evento', cls: 'ev-form', body: '', footer: `<button class="btn plano" data-act="cerrar">Cancelar</button><button class="btn primario" data-act="ev-guardar">${a ? 'Guardar cambios' : 'Crear evento'}</button>`, onClose: () => { capaEv = null; } });
    pintaForm('#ev-t'); }
  const repActual = () => (E.rep === 'no' ? null : { tipo: E.rep, dias: E.rep === 'custom' ? [...E.dias].sort() : [], hasta: E.hasta && Number(E.hasta) > E.dia ? Number(E.hasta) : null });
  function pintaForm(foco) { const z = $('.cuerpo', capaEv.caja), ord = ['primer', 'segundo', 'tercer', 'cuarto', 'último'][Math.floor((E.dia - 1) / 7)], r = repActual();
    z.innerHTML = `<div class="campo"><label for="ev-t">Título</label><input class="entrada" id="ev-t" value="${esc(E.t)}" placeholder="Ej.: preparar la clase del martes" maxlength="80"></div>
      <div class="ev-tipo"><div class="campo"><span class="rotulo">Tipo de evento</span>${FM.sel({ value: E.cat, on: 'ev-cat', label: 'Tipo de evento', options: ELEGIBLES.map((c) => ({ v: c, l: TIPOS[c][0] })) })}</div>
        <div class="campo"><span class="rotulo">Color</span>${colores('ev-color', E.color || FM.colorTipo(E.cat), '', 'Color del evento')}</div></div>
      <p class="tenue ev-color-nota">${E.color ? `Color propio de este evento. <button type="button" class="enlace" data-act="ev-color" data-c="">Usar el de «${TIPOS[E.cat][0]}»</button>` : `Es el color de «${TIPOS[E.cat][0]}». Si elegís otro, vale sólo para este evento.`}</p>
      <div class="ev-cuando"><div class="campo"><span class="rotulo">Día</span>${FM.sel({ value: String(E.dia), on: 'ev-dia', label: 'Día', options: Array.from({ length: 31 }, (_, x) => ({ v: String(x + 1), l: fechaC(x + 1) })) })}</div>
        ${E.todoDia ? '' : `<div class="campo"><label for="ev-h">Desde</label><input class="entrada" id="ev-h" type="time" value="${E.h}"></div><div class="campo"><label for="ev-f">Hasta</label><input class="entrada" id="ev-f" type="time" value="${E.fin}"></div>`}</div>
      ${FM.check({ checked: E.todoDia, label: 'Dura todo el día', attrs: 'id="ev-todo"' })}
      <div class="campo"><span class="rotulo">Se repite</span>${FM.sel({ value: E.rep, on: 'ev-rep', label: 'Se repite', options: [['no', 'No se repite'], ['dia', 'Todos los días'], ['habiles', 'De lunes a viernes'], ['semana', `Todas las semanas, los ${PLUR[dow(E.dia)]}`], ['mes-n', `Todos los meses, el día ${E.dia}`], ['mes-dow', `Todos los meses, el ${ord} ${DIAS[dow(E.dia)].toLowerCase()}`], ['custom', 'Personalizado: elegís los días']].map(([v, l]) => ({ v, l })) })}</div>
      ${E.rep === 'custom' ? `<div class="campo"><span class="rotulo">Qué días</span><div class="dias-sem" role="group" aria-label="Días de la semana">${DIAS.map((n, x) => `<button type="button" data-act="ev-dia-sem" data-x="${x}" aria-pressed="${E.dias.includes(x)}" aria-label="${n}">${n[0]}</button>`).join('')}</div></div>` : ''}
      ${E.rep !== 'no' ? `<div class="campo"><span class="rotulo">Termina</span>${FM.sel({ value: E.hasta && Number(E.hasta) > E.dia ? E.hasta : '', on: 'ev-hasta', label: 'Termina', options: [{ v: '', l: 'Sin fecha de fin' }, ...Array.from({ length: 31 - E.dia }, (_, x) => ({ v: String(E.dia + x + 1), l: `El ${fechaC(E.dia + x + 1).toLowerCase()}` }))] })}</div>
        <p class="pozo fila ev-resumen">${icon('refresh', 's')}<span>${E.rep === 'custom' && !E.dias.length ? 'Elegí al menos un día de la semana.' : `${repTxt(r, E.dia)}${E.todoDia ? '' : `, de ${E.h}${E.fin ? ` a ${E.fin}` : ''}`}.`}</span></p>` : ''}
      <div class="campo"><span class="rotulo">Avisarme</span>${FM.sel({ value: E.aviso, on: 'ev-aviso', label: 'Avisarme', options: AVISOS.map(([v, l]) => ({ v, l })) })}</div>
      <div class="campo"><label for="ev-desc">Descripción <span class="opc">· opcional</span></label><textarea class="area" id="ev-desc" placeholder="Lo que quieras tener a mano ese día" style="min-height:76px">${esc(E.desc)}</textarea></div>`;
    $('#ev-t', z).oninput = (e) => { E.t = e.target.value; e.target.removeAttribute('aria-invalid'); }; $('#ev-desc', z).oninput = (e) => { E.desc = e.target.value; };
    const h = $('#ev-h', z), f = $('#ev-f', z); if (h) { h.onchange = () => { E.h = h.value; pintaForm('#ev-h'); }; f.onchange = () => { E.fin = f.value; pintaForm('#ev-f'); }; }
    $('#ev-todo', z).onchange = (e) => { E.todoDia = e.target.checked; pintaForm('#ev-todo'); };
    if (foco) $(foco, z)?.focus(); }
  Object.assign(FM.actions, {
    'ev-dia': (v) => { E.dia = Number(v); if (E.rep !== 'custom') E.dias = [dow(E.dia)]; pintaForm('[data-on="ev-dia"] .sel-boton'); }, 'ev-rep': (v) => { E.rep = v; if (v === 'custom' && !E.dias.length) E.dias = [dow(E.dia)]; pintaForm('[data-on="ev-rep"] .sel-boton'); $('.ev-resumen', capaEv.caja)?.scrollIntoView({ block: 'nearest' }); },
    'ev-cat': (v) => { E.cat = v; pintaForm('[data-on="ev-cat"] .sel-boton'); },
    'ev-color': (b) => { const c = b.dataset.c; E.color = c && c !== FM.colorTipo(E.cat) ? c : ''; pintaForm(c ? `.ev-colores [data-c="${c}"]` : '.ev-colores [aria-checked="true"]'); },
    'ev-hasta': (v) => { E.hasta = v; pintaForm('[data-on="ev-hasta"] .sel-boton'); }, 'ev-aviso': (v) => { E.aviso = v; },
    'ev-dia-sem': (b) => { const x = Number(b.dataset.x); E.dias.includes(x) ? (E.dias = E.dias.filter((y) => y !== x)) : E.dias.push(x); pintaForm(`.dias-sem [data-x="${x}"]`); },
    'ev-guardar': () => { const z = capaEv.caja, falla = (sel, title, text) => { const el = $(sel, z); el?.setAttribute('aria-invalid', 'true'); el?.focus(); FM.toast({ type: 'error', title, text }); };
      if (!E.t.trim()) return falla('#ev-t', 'Falta el título', 'Escribí cómo se llama el evento.');
      if (!E.todoDia && !E.h) return falla('#ev-h', 'Falta la hora de inicio');
      if (!E.todoDia && E.fin && E.fin <= E.h) return falla('#ev-f', 'La hora de fin tiene que ser posterior', `El evento empieza a las ${E.h}.`);
      if (E.rep === 'custom' && !E.dias.length) return falla('.dias-sem button', 'Elegí al menos un día', 'Marcá qué días de la semana se repite.');
      const rep = repActual(); let d0 = E.dia; if (rep?.tipo === 'custom') while (d0 <= 31 && !rep.dias.includes(dow(d0))) d0++;
      if (d0 > 31) return falla('.dias-sem button', 'Ese día no vuelve a caer en diciembre', 'Elegí otro día de la semana o cambiá el día de inicio.');
      const ev = { dia: d0, h: E.todoDia ? '00:00' : E.h, fin: E.todoDia ? '' : E.fin, todoDia: E.todoDia, t: E.t.trim(), d: E.desc.trim().split('\n')[0] || 'Evento tuyo', desc: E.desc.trim(), tipo: 'propio', cat: E.cat, color: E.color, mio: true, de: S.rol, deCuenta: !!S.cuenta, aviso: E.aviso, rep };
      const edita = E.i !== null; if (edita) D.agenda[E.i] = ev; else D.agenda.push(ev); D.agenda.sort((a, b) => a.dia - b.dia || a.h.localeCompare(b.h)); dia = d0; capaEv.close(); FM.render();
      FM.toast({ title: edita ? 'Guardamos los cambios' : 'Evento creado', text: `${ev.t} · ${fechaC(d0).toLowerCase()}${rep ? ` · ${repTxt(rep, d0).toLowerCase()}` : ''}`, action: { label: 'Ver el día', fn: () => abrirDia(d0) } }); },
  });

  /* ---------- Notificaciones ---------- */
  let soloNuevas = false;
  FM.ruta('/notificaciones', () => { const todas = FM.notisMias(), nueva = (n) => n.nueva && !S.leidas.has(n.id), lista = todas.filter((n) => !soloNuevas || nueva(n)), cuantas = todas.filter(nueva).length;
    return { nav: 'notificaciones', titulo: 'Notificaciones', html: `<div class="pagina angosta"><div class="cab"><div><h1>Notificaciones</h1><p class="sub">${cuantas ? `Tenés ${cuantas} sin leer.` : 'Estás al día.'}</p></div><button class="btn ch" data-act="no-todas" ${cuantas ? '' : 'disabled'}>${icon('check', 's')}Marcar todas como leídas</button></div>
      <div class="seg" role="tablist" style="align-self:flex-start"><button role="tab" aria-selected="${!soloNuevas}" data-act="no-filtro" data-v="">Todas</button><button role="tab" aria-selected="${soloNuevas}" data-act="no-filtro" data-v="1">Sin leer <span class="cuenta ${cuantas ? '' : 'neutra'}">${cuantas}</span></button></div>
      <section class="tarjeta" style="padding:8px 16px">${lista.map((n) => `<a class="noti ${nueva(n) ? 'nueva' : ''}" href="${n.ir}" data-act="no-leer" data-id="${n.id}"><span class="sello">${icon(n.icon)}</span><span class="crece"><strong>${esc(n.t)}</strong><small>${esc(n.d)}</small></span><small style="white-space:nowrap">${n.cuando}</small><i class="pto" ${nueva(n) ? 'role="img" aria-label="Sin leer"' : ''}></i></a>`).join('') || `<div class="vacio" style="padding:18px 4px"><img src="${FM.img('success-320.webp')}" alt="" aria-hidden="true"><div><h3>No te queda nada por leer</h3><p>Cuando haya una entrega, una devolución o una invitación nueva, aparece acá.</p><button class="btn" data-act="no-filtro" data-v="">Ver todas</button></div></div>`}</section>
      <p class="tenue" style="font-size:var(--t-sm)">Elegí qué avisos recibir por correo desde <a class="enlace" href="#/perfil">tu perfil</a>.</p></div>` }; });
  Object.assign(FM.actions, {
    'no-filtro': (b) => { soloNuevas = !!b.dataset.v; FM.render(); }, 'no-leer': (a) => { S.leidas.add(a.dataset.id); },
    'no-todas': () => { const antes = new Set(S.leidas); FM.notisMias().forEach((n) => S.leidas.add(n.id)); FM.render(); FM.toast({ title: 'Marcamos todo como leído', action: { label: 'Deshacer', fn: () => { S.leidas.clear(); antes.forEach((x) => S.leidas.add(x)); FM.render(); } } }); },
  });

  /* ---------- Perfil ---------- */
  const P = { correoEntregas: true, correoResumen: false };
  FM.ruta('/perfil', () => { const yo = FM.yo(), c = D.cuota[S.rol];
    return { nav: '', titulo: 'Mi perfil', html: `<div class="pagina angosta"><div class="cab"><h1>Mi perfil</h1></div>
      <section class="tarjeta pf-yo"><span class="av gr pf-av">${yo.ini}</span><div class="crece"><h2>${esc(yo.nombre)}</h2><p class="sub">${yo.rol} · ${esc(yo.correo)}</p></div><button class="btn ch" data-act="pf-foto">${icon('image', 's')}Cambiar foto</button></section>
      <section class="tarjeta"><h2 class="tit-sec">Tus datos</h2><div class="pila l"><div class="dos-col"><div class="campo"><label for="pf-n">Nombre y apellido</label><input class="entrada" id="pf-n" value="${esc(yo.nombre)}"></div><div class="campo"><label for="pf-c">Correo</label><input class="entrada" id="pf-c" type="email" value="${esc(yo.correo)}"></div></div>
          <div class="fila"><button class="btn primario igual" style="--an:168px" data-act="pf-guardar">Guardar cambios</button><button class="btn plano igual" style="--an:168px" data-act="pronto">Cambiar contraseña</button></div></div></section>
      <section class="tarjeta"><div class="fila sep"><h2 class="tit-sec" style="margin:0">Saldo de IA</h2><button class="enlace" data-act="cuota">Ver en qué lo usé</button></div>
        <div class="cuota-gr" style="margin-top:10px"><b class="num">${c.usado} %</b><span class="sub">usado este mes</span></div><div class="barra gruesa cuota ${FM.cuotaClase(c.usado)}" style="margin-top:10px" role="progressbar" aria-valuenow="${c.usado}" aria-valuemin="0" aria-valuemax="100" aria-label="Saldo de IA usado"><i style="width:${c.usado}%"></i></div>
        <p class="tenue" style="margin-top:8px">Un solo saldo por mes, sin tope diario. Se renueva el ${c.renueva}.</p></section>
      <section class="tarjeta"><h2 class="tit-sec">Avisos por correo</h2>${[['correoEntregas', S.rol === 'docente' ? 'Entregas y consultas de mis aulas' : 'Devoluciones y actividades nuevas', 'Un correo cuando pasa, sin resúmenes.'], ['correoResumen', 'Resumen semanal', 'Los lunes, con lo que quedó pendiente.']].map(([k, t, d]) => `<div class="renglon"><span class="crece"><strong id="pf-${k}">${t}</strong><small>${d}</small></span><button class="inter" role="switch" aria-checked="${P[k]}" aria-labelledby="pf-${k}" data-act="pf-aviso" data-k="${k}"></button></div>`).join('')}</section>
      <section class="tarjeta"><div class="renglon"><span class="crece"><strong>Cerrar sesión</strong><small>En este equipo.</small></span><button class="btn" data-act="pf-salir">${icon('logout', 's')}Cerrar sesión</button></div>
        <div class="renglon"><span class="crece"><strong>Eliminar mi cuenta</strong><small>Tenés 14 días para arrepentirte antes de que se borre.</small></span><button class="btn peligro ch" data-act="pf-borrar">Eliminar cuenta</button></div></section></div>` }; });
  Object.assign(FM.actions, {
    'pf-foto': () => FM.dialog({ title: 'Cambiar foto de perfil', body: FM.drop({ on: 'pf-foto-ok', alta: true, titulo: 'Arrastrá una imagen acá', hint: 'JPG o PNG · hasta 5 MB', max: 5, ejemplo: 'foto-perfil.jpg' }), footer: `<button class="btn primario" data-act="cerrar">Listo</button>` }),
    'pf-foto-ok': (f) => { if (f) FM.toast({ title: 'Actualizamos tu foto' }); }, 'pf-guardar': () => { const n = $('#pf-n'), c = $('#pf-c'), nom = n.value.trim().replace(/\s+/g, ' '), cor = c.value.trim();
      const falta = (i, title, text) => { i.setAttribute('aria-invalid', 'true'); i.focus(); FM.toast({ type: 'error', title, text }); };
      if (!nom) return falta(n, 'Falta tu nombre', 'Escribí cómo querés que te vean en tus aulas.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cor)) return falta(c, 'Revisá el correo', 'Tiene que tener esta forma: nombre@ejemplo.com.');
      const ps = nom.split(' '), datos = { nombre: nom, pila: ps[0], ini: ps.map((x) => x[0]).join('').slice(0, 2).toUpperCase(), correo: cor };
      Object.assign(S.cuenta || D[S.rol], datos); FM.render(); FM.toast({ title: 'Guardamos tus datos' }); },
    'pf-aviso': (b) => { const k = b.dataset.k; P[k] = !P[k]; b.setAttribute('aria-checked', P[k]); FM.toast({ type: 'info', title: P[k] ? 'Aviso activado' : 'Aviso desactivado', ms: 2200 }); },
    'pf-salir': () => FM.go('#/acceso'),
    'pf-borrar': () => FM.alerta({ title: '¿Eliminar tu cuenta?', text: S.rol === 'docente' ? 'Antes tenés que archivar tus aulas activas con estudiantes. Después hay 14 días de gracia: si volvés a entrar, la cuenta se conserva.' : 'Hay 14 días de gracia: si volvés a entrar, la cuenta se conserva. Tu historia en las aulas queda sin tu nombre.', actions: [{ label: 'Cancelar', primary: true }, { label: 'Pedir la eliminación', fn: () => FM.toast({ type: 'info', title: 'En la maqueta la cuenta se conserva' }) }] }),
  });

  /* ---------- Guía de cambios: cada queja de la auditoría y dónde quedó resuelta ---------- */
  const G = [
    ['Docente', [
      ['El banner de bienvenida se perdía con el fondo y traía un mensaje de relleno.', 'Banda con el paisaje del docente y Foxy: saludo, cuántas entregas esperan y de qué actividad, y dos accesos (corregir, crear actividad). Una cuenta recién creada ve los tres primeros pasos en lugar de tableros vacíos.', '#/inicio', 'docente'],
      ['Semáforo, por acompañar y agenda se veían planos y desalineados.', 'Semáforo como una sola barra con leyenda y «Para mirar primero»; las tres piezas comparten grilla y altura de cabecera.', '#/inicio', 'docente'],
      ['Agenda: «Agendar algo» pedía sólo un texto, día y hora, y el calendario era sólo mensual.', '«Crear evento» con título, tipo de evento y color, descripción, horario de inicio y fin, aviso y repetición. Calendario por mes, semana o día, cada día abre su detalle completo, y «Cambiar colores» fija el color de cada tipo.', '#/agenda', 'docente'],
      ['La solapa de color del ítem activo del menú.', 'El ítem activo es una «parada» del sendero: ícono dentro de un círculo sol, sin solapa.', '#/aulas', 'docente'],
      ['Crear aula: buen riel izquierdo, derecha desordenada (sobre todo el paso 3).', 'Mismo riel, que ahora deja volver y avanzar entre los pasos ya vistos. «Guardar y salir» deja el aula en Borradores y se retoma en el paso donde quedó.', '#/aulas', 'docente', 'crear-aula'],
      ['Mensajes de estado y error que empujaban el contenido.', 'Avisos emergentes arriba a la derecha con «Deshacer», y una ventana sólo cuando hay que decidir algo.', '#/aula/mat/biblioteca', 'docente'],
      ['Contador de notificaciones descentrado.', 'Un único componente de contador, centrado por grilla, usado en todo el producto.', '#/notificaciones', 'docente'],
      ['Unidades del aula: selección poco clara y había que volver a subir.', 'Lista con desplazamiento propio y detalle fijo al costado: elegir la última unidad no mueve la página.', '#/aula/mat/plan', 'docente'],
      ['Subir archivos: sin arrastre, archivo mal mostrado, contorno que quedaba.', 'Una sola zona de subida para todo el producto: arrastrar o elegir, progreso, comprobación y resaltado que se va solo.', '#/aula/mat/biblioteca', 'docente'],
      ['Crear actividades (a mano y con Foxy) y «Ajustes y fuentes».', '«Crear actividad» pregunta primero cómo: con Foxy o a mano. Con Foxy se cargan tipo, temas, materiales, instrucciones, dificultad y duración, todo a la vista. A mano alcanza con título y la actividad escrita o adjunta. Los dos terminan en «Corrección y entrega», donde se elige rúbrica, nota y comentario o sin nota.', '#/actividad-nueva/mat', 'docente'],
      ['Consigna y rúbrica generadas: planas y cansadoras de leer.', 'Consigna en pasos numerados con «tiene que incluir»; rúbrica con pesos visibles que suman 100 %.', '#/actividad/tp1', 'docente'],
      ['Vista de actividad con botones confusos.', 'Una acción principal, «Editar» y un menú con el resto. Consigna y entregas en pestañas.', '#/actividad/tp1/entregas', 'docente'],
      ['Corregir y publicar una nota.', 'Entrega a la izquierda, con la devolución debajo en un cuadro grande. A la derecha, «Corregir con Foxy» propone niveles, nota y devolución para aprobar, la nota se ve en grande y se puede ajustar, y la rúbrica se marca por niveles. Los botones para publicar están al final, sin barra flotante.', '#/corregir/tp1/e3', 'docente'],
      ['El plan del aula era una lista de unidades con un panel al costado.', 'Un recorrido: arriba, por qué tema va el grupo y cuánto se dio; abajo, cada unidad con sus temas en orden (dado, estamos acá, próximo). Cada tema se abre en su lugar con sus materiales y actividades.', '#/aula/mat/plan', 'docente'],
      ['Un material o una actividad sólo aparecía en el tema donde se había creado.', 'Desde un tema del plan se relaciona lo que ya existe: materiales de la biblioteca y actividades creadas, también de otras unidades.', '#/aula/mat/plan', 'docente'],
      ['En el muro no se podía responder.', 'Las respuestas quedan debajo de la publicación, y responderle a una respuesta la suma al mismo hilo nombrando a quién.', '#/aula/mat/muro', 'estudiante'],
      ['Los ajustes del aula estaban dentro de un menú de tres puntos.', '«Ajustes» es una pestaña más del aula: datos, código de acceso y archivar. La corrección con Foxy ya no se activa acá: se pide en cada entrega.', '#/aula/mat/ajustes', 'docente'],
      ['Para volver había que tocar la ruta de arriba.', 'Un botón «Volver a…» con flecha en aulas, carpetas, actividades y corrección.', '#/actividad/tp1', 'docente'],
      ['Foxy: interacción, fuentes de la respuesta, biblioteca de contexto, sumar una fuente y plan de clase.', 'Un chat con el contexto a la vista (un aula o «Contexto general»). «Herramientas» despliega las seis del producto; cada una se configura en una ventana, queda en el chat en una línea y Foxy muestra cómo lo piensa. El plan de clase suma cómo explicar y qué dinámica seguir, y los resultados se ven en grande.', '#/foxy', 'docente'],
      ['Ficha del estudiante plana y sin resumen.', 'Panel con tres datos clave, evolución de notas, entregas, temas firmes y a reforzar, y lectura de Foxy a pedido.', '#/aula/mat/estudiantes/e2', 'docente'],
    ]],
    ['Estudiante', [
      ['Inicio plano y «Tu próxima parada».', 'Banda con el paisaje del estudiante y lo próximo que vence, «Lo que tenés abierto», «Devoluciones nuevas» cuando llega una nota y «Seguí donde dejaste». Sin «próxima parada». Una cuenta nueva ve cómo entrar con un código o crear su primera carpeta.', '#/inicio', 'estudiante'],
      ['«Crear carpeta de estudio» dentro del aula rompía la pantalla.', 'Acción en la cabecera del aula («Estudiar esta aula») y lista de aulas sin carpeta en Mi estudio.', '#/aula/foto/plan', 'estudiante'],
      ['Lista de actividades sin personalidad, cuestionario vacío.', 'Filas con tipo, estado y cierre; el cuestionario arranca con «Antes de empezar».', '#/actividad/q1', 'estudiante'],
      ['Descargar un material de la biblioteca.', 'Cada material abre un panel con vista previa y dos acciones: «Descargar» y «Ver completo».', '#/aula/mat/biblioteca', 'estudiante'],
      ['Resolver un cuestionario.', 'Una pregunta por pantalla, opciones grandes, teclas V y F, revisión antes de entregar y resultado con el porqué.', '#/actividad/q1/resolver', 'estudiante'],
      ['Pantalla de entrega mal diseñada y mensajes viejos.', 'Consigna legible a la izquierda y «Tu entrega» fija a la derecha, con la misma zona de subida y confirmación en el lugar.', '#/actividad/tp1', 'estudiante'],
      ['Crear carpeta distinto de crear aula.', 'El mismo asistente de 4 pasos; sólo cambia el permiso de compartir. «Estudiar esta aula» abre directo en el resumen y los borradores quedan en Mi estudio.', '#/estudio', 'estudiante', 'crear-carpeta'],
      ['Carpeta por dentro: temas desbordados, panel izquierdo, historial.', 'La misma pantalla que Foxy AI: el chat es el centro. Los temas se abren en un panel y se cierran; «Herramientas» despliega las ocho del producto, cada una con su ventana, y la práctica termina en un informe dentro del chat.', '#/carpeta/mat', 'estudiante'],
      ['Compartir estudio con el docente (casillas gigantes).', 'Un interruptor y tres casillas de tamaño normal que dicen exactamente qué ve el docente.', '#/carpeta/mat', 'estudiante', 'cp-compartir'],
    ]],
    ['Cuenta y sistema', [
      ['Verificación de correo.', 'Código de 6 dígitos con pegado, reenvío con cuenta regresiva y cambio de correo.', '#/verificar', ''],
      ['«Iniciar sesión» arriba a la derecha, asimétrico.', 'El cambio entre crear cuenta e iniciar sesión va debajo del formulario, en el mismo lugar en las dos pantallas.', '#/registro', ''],
      ['«Crear mi primera aula» no parecía un botón.', 'Es el botón principal de la bienvenida y del inicio vacío.', '#/bienvenida', ''],
      ['Cuota de IA con límite diario y en dólares.', 'Un solo saldo mensual, en porcentaje, con barra. Aviso al 80 % y ventana al 100 %.', '#/perfil', 'docente', 'cuota'],
      ['Buscador global.', 'Paleta con Ctrl + K: resultados agrupados, teclado y estado sin resultados.', '#/inicio', 'docente', 'buscar'],
      ['Desplegables nativos.', 'Desplegable propio con teclado (flechas, Enter, Esc) en todos los formularios.', '#/actividad-nueva/mat/foxy', 'docente'],
      ['Pantallas de carga distintas en cada lugar y logo viejo de Foxy.', 'Un solo cargador «Foxy trabajando» con el sendero de pasos, y Foxy clay en todas las pantallas.', '#/actividad-nueva/mat', 'docente'],
    ]],
    ['Documentos y esquemas', [
      ['«PDF» sólo avisaba que se había descargado: no se sabía cómo iba a quedar el documento.', 'Cada «PDF» abre la hoja A4 con el formato FoxMind: franja de marca, título, datos, bloques, glosario al margen y «Hoja n de N». «Imprimir» abre el diálogo real.', '#/documentos', ''],
      ['El plan de clase, la rúbrica y el quiz no tenían una versión para imprimir.', 'El plan sale con sus momentos y tiempos; la rúbrica, como tabla; el quiz, con renglones para responder y una hoja aparte de respuestas.', '#/hoja/plan', 'docente'],
      ['Los esquemas eran un dibujo quieto y los seis tipos se veían iguales.', 'Cada tipo tiene su dibujo y su forma de recorrerlo: el mapa resalta vecinos y relaciones, el árbol se abre por ramas, el proceso avanza paso a paso, la línea de tiempo recorre hitos, el cuadro resalta diferencias y la causa sigue la cadena.', '#/foxy', 'docente'],
      ['Al exportar un esquema se perdía lo que se lee al tocar cada parte.', 'El PDF trae el dibujo completo con números y debajo «Qué dice cada parte», con la explicación y el ejemplo de cada una.', '#/hoja/esquema-mapa', ''],
      ['El apunte de Mi estudio se leía como un mensaje más del chat.', 'El apunte se lee con tipografía de lectura, abre con «Tu ruta» y baja a PDF con el mismo formato, firmado por quien lo armó.', '#/carpeta/mat', 'estudiante'],
    ]],
  ];
  const VALIDAR = [['Títulos en Bricolage Grotesque', 'La guía de marca pide Nunito dentro de la app. Lo dejamos como propuesta: se prende desde la barra de la maqueta para comparar.'], ['Saldo de IA sólo mensual y en porcentaje', 'Decidido por vos en este pedido. En la maqueta ya está; en la app real falta implementarlo (API, pruebas y documentación siguen con el límite diario).'], ['Botones en píldora y paleta cálida', 'Son parte de la marca FoxMind. Se conservan a propósito, con un solo botón principal por pantalla y grises teñidos.'], ['Tarjetas de opción con ícono', 'En «tipo de actividad», «cómo la querés preparar» y el rol al crear la cuenta, el ícono ayuda a reconocer la opción de un vistazo. En las herramientas de Foxy y de la carpeta lo dejamos sin recuadro.'], ['Contenidos y cifras', 'Todo lo que se ve es ficticio y está rotulado. Ningún dato, nota ni persona es real.']];
  FM.ruta('/guia', () => ({ nav: '', titulo: 'Guía de cambios', html: `<div class="pagina"><div class="cab"><div><h1>Guía de cambios</h1><p class="sub">Cada observación de la auditoría y la pantalla de la maqueta donde quedó resuelta.</p></div></div>
      ${G.map(([g, xs]) => `<section class="tarjeta"><h2 class="tit-sec">${g}</h2><div class="guia-fila guia-cab"><span>Lo que pasaba</span><span>Cómo quedó</span><span class="sr">Abrir</span></div>${xs.map(([a, b, h, rol, act]) => `<div class="guia-fila"><p class="tenue">${a}</p><p><strong>${b}</strong></p><button class="btn ch" data-act="guia-ir" data-h="${h}" data-rol="${rol}" data-a="${act || ''}">Ver${icon('arrowR', 's')}</button></div>`).join('')}</section>`).join('')}
      <section class="tarjeta"><h2 class="tit-sec">Para que valides</h2>${VALIDAR.map(([t, d]) => `<div class="renglon"><span class="crece"><strong>${t}</strong><small>${d}</small></span></div>`).join('')}</section></div>` }));
  FM.actions['guia-ir'] = (b) => { if (b.dataset.rol && S.rol !== b.dataset.rol) S.rol = b.dataset.rol; FM.go(b.dataset.h); if (b.dataset.a) setTimeout(() => FM.actions[b.dataset.a]?.($(`[data-act="${b.dataset.a}"]`) || document.createElement('b')), 250); };
})();
