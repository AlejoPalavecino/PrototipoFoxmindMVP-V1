/* Actividades del estudiante: leer la consigna, entregar un trabajo y resolver un cuestionario. */
(() => {
  const { icon, esc, $, $$ } = FM; const D = window.FM_DATA;
  const PORQUE = ['El 5 no acompaña a la incógnita: es un término independiente.', 'Es al revés: la identidad se cumple para cualquier valor. La que vale sólo para algunos es la ecuación.', 'Es la propiedad uniforme de la suma: la igualdad se mantiene.', 'Si reemplazás, 2 · 4 − 3 = 5, no 7. La solución es x = 5.', '«El doble de un número» es 2x y «aumentado en tres» suma 3.', 'El coeficiente es el número que multiplica a la incógnita: 7.'];
  const T = {}; /* entregas de trabajos: { archivos, nota, hecha } */
  const Q = {}; /* cuestionarios: { r: [], i, hecho, revision } */
  const tp = (id) => (T[id] ||= { archivos: [], nota: '', hecha: false });
  const pregs = (id) => { const x = D.actividades.find((y) => y.id === id); return x?.preguntas?.length ? x.preguntas : D.preguntas; };
  const porque = (id, k) => (pregs(id) === D.preguntas ? PORQUE[k] : '');
  const qz = (id) => (Q[id] ||= { r: pregs(id).map(() => null), i: 0, hecho: false, revision: false });
  Q.q1 = { r: ['F', 'F', null, null, null, null], i: 2, hecho: false, revision: false }; /* Marina lo dejó por la mitad */
  const YO = 'e1'; /* Marina en la lista del aula */
  const miNota = (id) => FM.notas?.[`${id}-${YO}`];
  FM.miEntrega = (id) => T[id]; FM.miQuiz = (id) => Q[id]; FM.pregsDe = (id) => pregs(id); FM.miNota = miNota;
  /* Estado de una actividad para quien estudia: [texto, clase]. «ok» significa que ya no está abierta. */
  FM.estadoAct = (x) => { if (x.tipo === 'Trabajo práctico') { const e = T[x.id]; return miNota(x.id) ? ['Con nota', 'ok'] : e?.hecha ? ['Entregada', 'ok'] : e?.archivos.length ? ['Borrador guardado', 'aviso'] : ['Sin entregar', 'aviso']; }
    const q = Q[x.id], h = q ? q.r.filter(Boolean).length : 0; return q?.hecho ? ['Resuelto', 'ok'] : h ? [`${h} de ${q.r.length} respondidas`, 'info'] : ['Sin resolver', 'aviso']; };
  /* La entrega de Marina llega a la lista que corrige su docente, y se va si la retira. */
  const alDocente = (x, e) => { if (D.entregas.some((y) => y.act === x.id && y.est === YO)) return; D.entregas.push({ est: YO, act: x.id, cuando: 'Hoy, 10:42', archivo: e.archivos[0].name, aTiempo: true, nota: e.nota }); x.entregas++; x.sinCorregir++; };
  const delDocente = (x) => { const i = D.entregas.findIndex((y) => y.act === x.id && y.est === YO); if (i < 0) return; D.entregas.splice(i, 1); x.entregas--; x.sinCorregir = Math.max(0, x.sinCorregir - 1); };
  const actDe = (id) => D.actividades.find((y) => y.id === id);

  const tarjetaEntrega = (x) => { const e = tp(x.id);
    const dv = miNota(x.id);
    if (e.hecha && dv) return `<section class="tarjeta entrega hecha"><img src="${FM.img('foxy-exito.webp')}" alt="" aria-hidden="true"><h2>Ya tenés tu nota</h2><p class="sub">${esc(D.aulas[x.aula].docente)} publicó la devolución de tu trabajo.</p>
        <div class="co-nota" style="margin:0;text-align:left"><div><span>Nota</span><p class="tenue">Publicada por tu docente</p></div><b class="num">${String(dv.n).replace('.', ',')}</b></div>
        ${dv.dev ? `<p class="pozo" style="text-align:left"><strong>Devolución:</strong> ${esc(dv.dev)}</p>` : '<p class="tenue">Tu docente no dejó un comentario escrito.</p>'}
        <div class="pila s" style="text-align:left">${e.archivos.map((f) => FM.arch(f, 'ok')).join('')}</div>
        <div class="fila" style="justify-content:center"><a class="btn" href="#/aula/${x.aula}/progreso">Ver mi progreso</a><a class="btn plano" href="#/carpeta/mat">Repasar en Mi estudio</a></div></section>`;
    if (e.hecha) return `<section class="tarjeta entrega hecha"><img src="${FM.img('foxy-exito.webp')}" alt="" aria-hidden="true"><h2>Entregaste tu trabajo</h2><p class="sub">Hoy, 10:42 · dentro del plazo. Tu docente te avisa cuando esté la devolución.</p>
        <div class="pila s" style="text-align:left">${e.archivos.map((f) => FM.arch(f, 'ok')).join('')}</div>${e.nota ? `<p class="pozo" style="text-align:left"><strong>Tu comentario:</strong> ${esc(e.nota)}</p>` : ''}
        <div class="fila" style="justify-content:center"><button class="btn" data-act="en-cambiar" data-id="${x.id}">${icon('refresh', 's')}Cambiar la entrega</button><a class="btn plano" href="#/aula/${x.aula}/actividades">Ver mis actividades</a></div>
        <p class="tenue" style="font-size:var(--t-xs)">Podés cambiarla hasta el cierre: ${x.vence}.</p></section>`;
    return `<section class="tarjeta entrega"><div class="fila sep"><h2 class="tit-sec" style="margin:0">Tu entrega</h2><span class="etq aviso"><i></i>Sin entregar</span></div>
        <p class="sub fila">${icon('clock', 's')}Cierra ${x.vence} · te quedan 6 días</p>
        <div id="en-lista" class="pila s">${e.archivos.map((f, i) => FM.arch(f, 'ok', `<button class="btn icono ch plano" data-act="en-quitar" data-id="${x.id}" data-i="${i}" aria-label="Quitar ${esc(f.name)}">${icon('close', 's')}</button>`)).join('')}</div>
        ${FM.drop({ on: 'en-archivo', multiple: true, alta: !e.archivos.length, titulo: e.archivos.length ? 'Sumá otro archivo' : 'Arrastrá tu trabajo acá', hint: 'PDF, Word o imagen · hasta 20 MB', ejemplo: 'TP ecuaciones - Marina.pdf' }).replace('class="zona-subida"', `class="zona-subida" data-id="${x.id}"`)}
        <div class="campo"><label for="en-nota">Comentario para tu docente <span class="opc">· opcional</span></label><textarea class="area" id="en-nota" data-escribe="en-nota" data-id="${x.id}" style="min-height:70px" placeholder="Si algo te costó o querés aclarar algo, contalo acá.">${esc(e.nota)}</textarea></div>
        <button class="btn primario gr ancho" data-act="en-entregar" data-id="${x.id}" ${e.archivos.length ? '' : 'disabled'}>Entregar trabajo</button>
        ${e.archivos.length ? '' : '<p class="tenue" style="text-align:center;font-size:var(--t-xs)">Subí al menos un archivo para entregar.</p>'}</section>`; };
  const vistaTP = (x, a) => { const c = x.consigna || D.consignaTP, mats = D.materiales.filter((m) => m.aula === x.aula && m.unidad === x.unidad);
    return `<div class="pagina">${FM.cabAct(x, a).replace(/<span class="etq ok"><i><\/i>Publicada<\/span>/, '')}
      <div class="dos lado-ancho"><div class="pila l"><section class="tarjeta hoja-act">${c.objetivo ? `<p class="objetivo"><strong>Qué vas a lograr.</strong> ${esc(c.objetivo)}</p>` : ''}${FM.docConsigna(c)}</section>
          <section class="tarjeta"><h2 class="tit-sec">Cómo te van a evaluar</h2>${x.corr === 'sin' ? '<p class="tenue">Sin nota: tu docente registra la entrega y te deja un comentario.</p>' : FM.rubricaTabla(c.rubrica)}</section>
          ${mats.length ? `<section class="tarjeta"><h2 class="tit-sec">Materiales que te sirven</h2><div class="pila s">${mats.map((m) => `<div class="renglon"><span class="mat-fila"><span class="tipo-mini ${m.nombre.split('.').pop()}">${m.nombre.split('.').pop().toUpperCase()}</span></span><span class="crece corta"><strong>${esc(m.nombre)}</strong></span><button class="btn ch" data-act="abrir-material" data-id="${m.id}">${icon('eye', 's')}Ver</button><button class="btn ch icono" data-act="descargar" data-n="${esc(m.nombre)}" aria-label="Descargar ${esc(m.nombre)}">${icon('download', 's')}</button></div>`).join('')}</div></section>` : ''}</div>
        <aside class="pegado" id="en-tarjeta">${tarjetaEntrega(x)}</aside></div></div>`; };

  const senderoQ = (q) => `<ol class="q-sendero" aria-label="Preguntas">${q.r.map((r, k) => `<li><button class="${r ? 'hecha' : ''} ${k === q.i && !q.revision ? 'ahora' : ''}" data-act="q-ir" data-k="${k}" aria-label="Pregunta ${k + 1}${r ? ', respondida' : ''}">${k + 1}</button></li>`).join('')}</ol>`;
  const vistaQ = (x, a, sub) => { const q = qz(x.id), PS = pregs(x.id), n = PS.length;
    if (sub === 'devolucion' && q.hecho) { const ok = q.r.filter((r, k) => r === PS[k].r).length;
      return { html: `<div class="pagina angosta">${FM.cabAct(x, a).replace(/<span class="etq ok"><i><\/i>Publicada<\/span>/, '<span class="etq ok"><i></i>Resuelto</span>')}
        <section class="tarjeta q-resultado"><img src="${FM.img(ok >= 4 ? 'foxy-exito.webp' : 'foxy-libros.webp')}" alt="" aria-hidden="true"><div><p class="tenue">Tu resultado</p><p class="q-nota num"><b>${ok}</b> de ${n}</p><p class="sub">${ok === n ? 'Todas bien. Este tema ya lo tenés firme.' : ok >= 4 ? `Vas muy bien. Mirá ${n - ok === 1 ? 'la que falló' : `las ${n - ok} que fallaron`}: ahí está lo que conviene repasar.` : 'Hay varias para repasar. Abajo tenés el porqué de cada una.'}</p>
          ${ok < n ? `<a class="btn primario" href="#/carpeta/mat">Repasar en mi carpeta de estudio</a>` : `<a class="btn" href="#/aula/${x.aula}/actividades">Volver a mis actividades</a>`}</div></section>
        <section class="tarjeta"><h2 class="tit-sec">Pregunta por pregunta</h2><ol class="pasos">${PS.map((p, k) => { const bien = q.r[k] === p.r; return `<li class="${bien ? 'q-ok' : 'q-mal'}"><div><p><strong>${esc(p.q)}</strong></p><div class="pide"><span class="etq ${bien ? 'ok' : 'error'}">${icon(bien ? 'check' : 'close', 's')}Respondiste ${q.r[k] === 'V' ? 'Verdadero' : 'Falso'}</span>${bien ? '' : `<span class="etq">Era ${p.r === 'V' ? 'Verdadero' : 'Falso'}</span>`}</div><p class="tenue" style="margin-top:8px">${porque(x.id, k)}</p></div></li>`; }).join('')}</ol></section></div>` }; }
    if (sub === 'resolver' && !q.hecho) { const p = PS[q.i], faltan = q.r.filter((r) => !r).length;
      return { estrecha: true, html: `<div class="pagina angosta q-foco"><div class="fila sep"><a class="btn ch plano" href="#/actividad/${x.id}">${icon('arrowL', 's')}Salir</a><span class="tenue fila">${icon('check', 's')}Tus respuestas se guardan solas</span></div>${senderoQ(q)}
        ${q.revision ? `<section class="tarjeta"><h1 class="q-tit">Revisá antes de entregar</h1><p class="sub">${faltan ? `Te ${faltan === 1 ? 'falta 1 pregunta' : `faltan ${faltan} preguntas`}. Tocá cualquiera para responderla o cambiarla.` : 'Respondiste todo. Tocá una pregunta si querés cambiarla.'}</p>
            <div class="pila s" style="margin-top:16px">${PS.map((y, k) => `<button class="renglon" data-act="q-ir" data-k="${k}"><b class="q-num">${k + 1}</b><span class="crece" style="text-align:left">${esc(y.q)}</span>${q.r[k] ? `<span class="etq info">${q.r[k] === 'V' ? 'Verdadero' : 'Falso'}</span>` : '<span class="etq aviso">Sin responder</span>'}</button>`).join('')}</div>
            <div class="fila" style="margin-top:20px;justify-content:flex-end"><button class="btn primario gr" data-act="q-entregar" data-id="${x.id}" ${faltan ? 'disabled' : ''}>Entregar cuestionario</button></div></section>`
          : `<section class="tarjeta q-preg"><p class="tenue">Pregunta ${q.i + 1} de ${n}</p><h1 class="q-tit" id="q-enun">${esc(p.q)}</h1>
            <div class="q-vf" role="radiogroup" aria-labelledby="q-enun">${[['V', 'Verdadero', 'check'], ['F', 'Falso', 'close']].map(([v, l, ic]) => `<button role="radio" aria-checked="${q.r[q.i] === v}" data-act="q-resp" data-v="${v}"><span>${icon(ic)}</span><strong>${l}</strong><kbd>${v}</kbd></button>`).join('')}</div>
            <div class="fila sep" style="margin-top:8px"><button class="btn igual" style="--an:172px" data-act="q-mov" data-d="-1" ${q.i === 0 ? 'disabled' : ''}>${icon('arrowL', 's')}Anterior</button>${q.i === n - 1 ? `<button class="btn primario" data-act="q-revisar">Revisar respuestas${icon('arrowR', 's')}</button>` : `<button class="btn igual ${q.r[q.i] ? 'primario' : ''}" style="--an:172px" data-act="q-mov" data-d="1">${q.r[q.i] ? 'Siguiente' : 'Saltar por ahora'}${icon('arrowR', 's')}</button>`}</div></section>`}</div>` }; }
    const hechas = q.r.filter(Boolean).length;
    return { html: `<div class="pagina angosta">${FM.cabAct(x, a).replace(/<span class="etq ok"><i><\/i>Publicada<\/span>/, q.hecho ? '<span class="etq ok"><i></i>Resuelto</span>' : '')}
      <section class="tarjeta q-inicio"><img src="${FM.img('foxy-libros.webp')}" alt="" aria-hidden="true"><div class="pila"><h2>${q.hecho ? 'Ya lo resolviste' : hechas ? 'Lo dejaste por la mitad' : 'Antes de empezar'}</h2>
          <ul class="q-datos"><li>${icon('quiz', 's')}<span><strong>${n} preguntas</strong> de verdadero o falso</span></li><li>${icon('clock', 's')}<span><strong>Sin límite de tiempo.</strong> Podés salir y seguir después.</span></li><li>${icon('refresh', 's')}<span><strong>Un intento.</strong> Podés cambiar las respuestas hasta entregar.</span></li></ul>
          ${hechas && !q.hecho ? `<div><div class="barra"><i style="width:${(hechas / n) * 100}%"></i></div><p class="tenue" style="margin-top:6px">Respondiste ${hechas} de ${n}.</p></div>` : ''}
          <div class="fila">${q.hecho ? `<a class="btn primario" href="#/actividad/${x.id}/devolucion">Ver mi resultado</a>` : `<a class="btn primario gr" href="#/actividad/${x.id}/resolver">${hechas ? 'Seguir donde quedé' : 'Empezar'}${icon('arrowR', 's')}</a>`}</div></div></section>
      <section class="tarjeta"><h2 class="tit-sec">Temas que entran</h2><div class="fila envuelve">${x.temas.map((t) => `<span class="etq">${esc(a.plan[x.unidad].temas[t])}</span>`).join('')}</div></section></div>` };
  };
  FM.ruta('/actividad/(\\w+)(?:/(resolver|devolucion))?', (id, sub) => { const x = D.actividades.find((y) => y.id === id && y.estado === 'Publicada');
    if (!x) return { nav: 'aulas', html: `<div class="pagina angosta"><div class="tarjeta"><div class="vacio"><img src="${FM.img('unavailable-320.webp')}" alt="" aria-hidden="true"><div><h3>Esta actividad no está disponible</h3><p>Puede que tu docente la haya retirado o que todavía no esté publicada.</p><a class="btn primario" href="#/aulas">Ir a mis aulas</a></div></div></div></div>` };
    const a = D.aulas[x.aula]; if (x.tipo === 'Trabajo práctico') return { nav: 'aulas', aula: a.id, titulo: x.titulo, html: vistaTP(x, a) };
    return { nav: 'aulas', aula: a.id, titulo: x.titulo, ...vistaQ(x, a, sub) }; }, 'estudiante');

  const repTarjeta = (id) => { const x = D.actividades.find((y) => y.id === id); $('#en-tarjeta').innerHTML = tarjetaEntrega(x); };
  const actQ = () => location.hash.split('/')[2];
  Object.assign(FM.actions, {
    'en-archivo': (f, z) => { if (!f) return; tp(z.dataset.id).archivos.push(f); setTimeout(() => repTarjeta(z.dataset.id), 500); },
    'en-quitar': (b) => { tp(b.dataset.id).archivos.splice(b.dataset.i, 1); repTarjeta(b.dataset.id); }, 'en-nota': (t) => { tp(t.dataset.id).nota = t.value; },
    'en-entregar': (b) => { const id = b.dataset.id, e = tp(id); e.hecha = true; alDocente(actDe(id), e); repTarjeta(id); FM.toast({ title: 'Entregaste tu trabajo', text: `${e.archivos.length} ${e.archivos.length === 1 ? 'archivo' : 'archivos'} · dentro del plazo.`, action: { label: 'Deshacer', fn: () => { if (miNota(id)) return FM.toast({ type: 'info', title: 'Ya tiene nota publicada', text: 'La entrega no se puede retirar.' }); e.hecha = false; delDocente(actDe(id)); if ($('#en-tarjeta')) repTarjeta(id); else FM.render(); FM.toast({ type: 'info', title: 'Retiramos la entrega', text: 'Tus archivos siguen cargados.' }); } } }); },
    'en-cambiar': (b) => { tp(b.dataset.id).hecha = false; delDocente(actDe(b.dataset.id)); repTarjeta(b.dataset.id); FM.toast({ type: 'info', title: 'Tu entrega volvió a estar abierta', text: 'Acordate de entregarla de nuevo cuando termines.' }); },
    descargar: (b) => FM.toast({ title: 'Descarga en camino', text: b.dataset.n ? `«${b.dataset.n}» se guarda en tu equipo.` : 'El archivo se guarda en tu equipo.' }),
    'q-resp': (b) => { const q = qz(actQ()); q.r[q.i] = b.dataset.v; FM.render(); $(`.q-vf [data-v=${b.dataset.v}]`)?.focus(); },
    'q-mov': (b) => { const q = qz(actQ()); q.i = Math.max(0, Math.min(pregs(actQ()).length - 1, q.i + Number(b.dataset.d))); FM.render(); $('.q-vf button')?.focus(); },
    'q-ir': (b) => { const q = qz(actQ()); q.i = Number(b.dataset.k); q.revision = false; FM.render(); }, 'q-revisar': () => { qz(actQ()).revision = true; FM.render(); },
    'q-entregar': (b) => { const q = qz(b.dataset.id); q.hecho = true; q.revision = false; actDe(b.dataset.id).entregas++; FM.go(`#/actividad/${b.dataset.id}/devolucion`); FM.toast({ title: 'Entregaste el cuestionario', text: 'Ya tenés el resultado y el porqué de cada respuesta.' }); },
  });
  document.addEventListener('keydown', (e) => { if (!$('.q-vf') || e.target.matches('input, textarea') || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (k === 'v' || k === 'f') $(`.q-vf [data-v=${k.toUpperCase()}]`).click(); });
})();
