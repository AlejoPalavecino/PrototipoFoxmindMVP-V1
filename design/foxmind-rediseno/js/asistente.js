/* Asistente único de 4 pasos. Crear un aula y crear una carpeta usan el mismo
   flujo, las mismas pantallas y el mismo editor de recorrido; sólo cambian los
   textos, el origen «Del aula» y los permisos del último paso. */
(() => {
  const { icon, esc, $, $$ } = FM; const D = window.FM_DATA; const S = FM.S;
  const PORTADAS = [['math-640.webp', 'Matemática'], ['biology-640.webp', 'Biología'], ['literature-640.webp', 'Lengua'], ['science-640.webp', 'Ciencias'], ['society-640.webp', 'Sociales'], ['creative-640.webp', 'Arte'], ['general-640.webp', 'General']];
  const MATERIAS = ['Matemática', 'Biología', 'Lengua', 'Física', 'Química', 'Historia', 'Geografía', 'Arte', 'Otra'];
  const T = {
    aula: { titulo: 'Crear un aula', cosa: 'aula', art: 'tu aula', pasos: [['Tu aula', 'Nombre, grupo y portada'], ['El programa', 'Tu material como punto de partida'], ['El recorrido', 'Unidades y temas a tu manera'], ['Todo listo', 'Una última mirada antes de crear']],
      h: ['Empecemos por el nombre', 'Todo empieza con tu programa', 'El recorrido de tu aula', 'Tu aula está a un paso'], s: ['Así la van a ver vos y tu grupo.', 'Subilo y Foxy te propone unidades y temas. También podés armarlo a mano.', 'Ajustá nombres, sumá o quitá lo que haga falta.', 'Revisá el resumen. Después de crearla vas a poder cambiar todo.'], crear: 'Crear aula' },
    carpeta: { titulo: 'Crear una carpeta', cosa: 'carpeta', art: 'tu carpeta', pasos: [['Tu carpeta', 'Nombre, materia y portada'], ['El programa', 'Tu material o el plan de un aula'], ['El recorrido', 'Unidades y temas a tu manera'], ['Todo listo', 'Una última mirada antes de crear']],
      h: ['Empecemos por el nombre', 'Todo empieza con una buena base', 'Tu recorrido de estudio', 'Tu carpeta está a un paso'], s: ['Sólo vos ves tu carpeta.', 'Usá el plan de una de tus aulas, subí tu programa o armalo a mano.', 'Ajustá nombres, sumá o quitá lo que haga falta.', 'Revisá el resumen. Después de crearla vas a poder cambiar todo.'], crear: 'Crear carpeta' },
  };
  let W = null, capa = null;
  const copiaPlan = (p) => p.map((u, i) => ({ nombre: u.nombre, temas: [...u.temas], abierta: i === 0 }));
  const cuenta = () => ({ u: W.plan.length, t: W.plan.reduce((n, u) => n + u.temas.filter((x) => x.trim()).length, 0) });

  /* Borradores: lo que se guarda al salir se retoma en el paso donde quedó. */
  S.borradores ||= [{ id: 'b-fis', tipo: 'aula', paso: 1, max: 1, nombre: 'Física: movimiento', materia: 'Física', grupo: '4.°B', portada: 'science-640.webp', cuando: 'guardado ayer', deCuenta: false }];
  FM.borradoresMios = (tipo) => S.borradores.filter((b) => b.tipo === tipo && !!b.deCuenta === !!S.cuenta);
  FM.borradorFila = (b) => `<div class="renglon"><img class="mini-portada" src="${FM.img(b.portada)}" alt=""><span class="crece"><strong>${esc(b.nombre)}</strong><small>Borrador · quedaste en el paso ${b.paso + 1}, «${T[b.tipo].pasos[b.paso][0]}» · ${b.cuando}</small></span><button class="btn ch" data-act="retomar-borrador" data-id="${b.id}">Retomar</button><button class="btn ch plano icono" aria-label="Más opciones de ${esc(b.nombre)}" data-act="menu-borrador" data-id="${b.id}">${icon('more')}</button></div>`;
  const planValido = () => W.plan.length > 0 && W.plan.every((u) => u.nombre.trim() && u.temas.some((x) => x.trim()));
  function abrir(tipo, previo = {}) {
    W = { tipo, paso: 0, max: 0, bid: null, nombre: '', materia: 'Matemática', grupo: '', portada: 'math-640.webp', origen: tipo === 'carpeta' ? 'aula' : 'programa', aula: 'mat', archivo: null, plan: [], analizado: false, compartir: true, mayor: false, cargando: false, historia: null, ...previo };
    capa = FM.cruda('<div class="dialogo asist"></div>', { cerrable: false }); pinta();
  }
  FM.actions['crear-aula'] = () => abrir('aula');
  /* «Estudiar esta aula» ya trae todo decidido: abre en el resumen, con el plan del aula copiado. */
  FM.actions['crear-carpeta'] = (b) => { const a = D.aulas[b?.dataset?.aula]; abrir('carpeta', a ? { nombre: a.nombre, materia: a.materia, portada: a.portada, aula: a.id, origen: 'aula', plan: copiaPlan(a.plan), analizado: true, paso: 3, max: 3 } : {}); };
  FM.actions['retomar-borrador'] = (b) => { const x = S.borradores.find((d) => d.id === b.dataset.id); if (x) abrir(x.tipo, { ...x, bid: x.id, plan: (x.plan || []).map((u) => ({ ...u, temas: [...u.temas] })) }); };
  FM.actions['menu-borrador'] = (b) => FM.menu(b, [{ label: 'Retomar', icon: 'edit', fn: () => FM.actions['retomar-borrador'](b) }, '-', { label: 'Descartar borrador', icon: 'trash', peligro: true, fn: () => { const i = S.borradores.findIndex((d) => d.id === b.dataset.id); if (i < 0) return; const [x] = S.borradores.splice(i, 1); FM.render(); FM.toast({ type: 'info', title: `Descartamos «${x.nombre}»`, action: { label: 'Deshacer', fn: () => { S.borradores.splice(i, 0, x); FM.render(); } } }); } }]);

  /* ----- Columna izquierda: el sendero de pasos y la vista previa ----- */
  const riel = (t) => `<aside class="asist-riel"><h2>${t.titulo}</h2>
    <ol class="asist-pasos">${t.pasos.map(([a, b], i) => `<li class="${i === W.paso ? 'ahora' : i <= W.max ? 'hecho' : ''}"><button ${i !== W.paso && i <= W.max && !W.cargando ? `data-act="as-ir" data-p="${i}"` : 'disabled'} ${i === W.paso ? 'aria-current="step"' : ''}><b>${i !== W.paso && i <= W.max ? icon('check', 's') : i + 1}</b><span><strong>${a}</strong><small>${b}</small></span></button></li>`).join('')}</ol>
    <div class="asist-previa"><img src="${FM.img(W.portada)}" alt=""><div><small>Así se va a ver ${t.art}</small><strong id="as-pv-nombre">${esc(W.nombre) || 'Sin nombre todavía'}</strong><span id="as-pv-sub">${esc(W.tipo === 'aula' ? W.grupo || W.materia : W.materia)}</span></div></div>
    <p class="asist-priv">${icon('lock', 's')}Tu borrador es sólo tuyo.</p></aside>`;

  /* ----- Pasos ----- */
  const paso1 = () => `<div class="campo"><label for="as-nombre">Nombre ${W.tipo === 'aula' ? 'del aula' : 'de la carpeta'}</label><input class="entrada" id="as-nombre" data-escribe="as-campo" data-k="nombre" value="${esc(W.nombre)}" placeholder="Ej.: Matemática: Ecuaciones" maxlength="60" autofocus></div>
    <div class="dos-col"><div class="campo"><span class="rotulo">Materia</span>${FM.sel({ value: W.materia, on: 'as-materia', options: MATERIAS.map((m) => ({ v: m, l: m })) })}</div>
      ${W.tipo === 'aula' ? `<div class="campo"><label for="as-grupo">Grupo <span class="opc">· opcional</span></label><input class="entrada" id="as-grupo" data-escribe="as-campo" data-k="grupo" value="${esc(W.grupo)}" placeholder="Ej.: 3.°A"></div>` : `<div class="campo"><span class="rotulo">Año</span>${FM.sel({ value: '2026', options: [{ v: '2026', l: '2026' }, { v: '2027', l: '2027' }] })}</div>`}</div>
    <fieldset class="campo" style="border:0;padding:0;margin:0"><legend class="rotulo" style="margin-bottom:8px">Portada</legend><div class="portadas">${PORTADAS.map(([f, n]) => `<label><input type="radio" name="portada" value="${f}" ${W.portada === f ? 'checked' : ''} data-cambio="as-portada"><img src="${FM.img(f)}" alt="${n}"><span>${n}</span></label>`).join('')}</div></fieldset>`;

  const origenes = () => [...(W.tipo === 'carpeta' ? [['aula', 'Del plan de un aula', 'Copiás su recorrido y consultás sus materiales siempre actualizados.', 'layers']] : []), ['programa', W.tipo === 'aula' ? 'De mi programa' : 'De mi programa o apunte', 'Subí el archivo y Foxy te propone unidades y temas para revisar.', 'file'], ['mano', 'A mano', 'Escribís las unidades y los temas vos, sin archivos.', 'edit']];
  const paso2 = () => W.cargando ? '<div id="as-carga"></div>' : `<div class="opciones" role="radiogroup" aria-label="Origen del recorrido">${origenes().map(([v, t, d, ic]) => `<label class="opcion"><input type="radio" name="origen" value="${v}" ${W.origen === v ? 'checked' : ''} data-cambio="as-origen"><span class="opcion-ic">${icon(ic)}</span><span><strong>${t}</strong><small>${d}</small></span><span class="opcion-ok">${icon('check', 's')}</span></label>`).join('')}</div>
    ${W.origen === 'aula' ? `<div class="campo"><span class="rotulo">¿De qué aula?</span>${FM.sel({ value: W.aula, on: 'as-aula', options: Object.values(D.aulas).map((a) => ({ v: a.id, l: a.nombre, s: `${a.plan.length} unidades` })) })}<span class="ayuda">Tus archivos propios quedan en tu carpeta: no se suben al aula.</span></div>` : ''}
    ${W.origen === 'programa' ? (W.archivo ? `<div class="pila s">${FM.arch(W.archivo, 'ok', `<button class="btn ch plano" data-act="as-quitar">Cambiar archivo</button>`)}<p class="tenue">Al continuar, Foxy lee el archivo y te propone el recorrido. Tarda menos de un minuto.</p></div>` : FM.drop({ on: 'as-archivo', alta: true, titulo: 'Arrastrá tu programa acá', hint: 'PDF, Word o PowerPoint · hasta 20 MB', ejemplo: '01 - Programa de Matemática 3er año.docx' })) : ''}
    ${W.origen === 'mano' ? `<div class="pozo fila">${icon('info')}<span>En el próximo paso vas a encontrar una unidad vacía para empezar a escribir.</span></div>` : ''}
    ${W.origen === 'programa' && W.archivo ? `<button class="enlace demo" data-act="as-falla">Ver qué pasa si Foxy no encuentra unidades</button>` : ''}`;

  const unidadHtml = (u, ui) => `<li class="ed-unidad" ${u.abierta ? 'data-abierta' : ''} data-u="${ui}">
      <div class="ed-unidad-cab"><button class="ed-plegar" data-act="as-plegar" data-u="${ui}" aria-expanded="${!!u.abierta}" aria-label="${u.abierta ? 'Contraer' : 'Desplegar'} unidad ${ui + 1}"><b class="num">${ui + 1}</b></button>
        <input class="ed-nombre" value="${esc(u.nombre)}" placeholder="Nombre de la unidad" aria-label="Nombre de la unidad ${ui + 1}" data-escribe="as-unidad" data-u="${ui}">
        <span class="tenue ed-cnt">${u.temas.length} ${u.temas.length === 1 ? 'tema' : 'temas'}</span>
        <button class="btn icono ch plano" data-act="as-menu-u" data-u="${ui}" aria-label="Opciones de la unidad ${ui + 1}">${icon('more', 's')}</button>
        <button class="btn icono ch plano" data-act="as-plegar" data-u="${ui}" tabindex="-1" aria-hidden="true">${icon(u.abierta ? 'chevU' : 'chevD', 's')}</button></div>
      ${u.abierta ? `<ol class="ed-temas">${u.temas.map((t, ti) => `<li><span class="ed-p"></span><span class="ed-n num">${ui + 1}.${ti + 1}</span><input value="${esc(t)}" placeholder="Nombre del tema" aria-label="Tema ${ui + 1}.${ti + 1}" data-escribe="as-tema" data-u="${ui}" data-t="${ti}"><button class="ed-x" data-act="as-quitar-tema" data-u="${ui}" data-t="${ti}" aria-label="Quitar tema ${ui + 1}.${ti + 1}">${icon('close', 's')}</button></li>`).join('')}
        <li class="ed-mas"><span class="ed-p"></span><button class="enlace" data-act="as-mas-tema" data-u="${ui}">${icon('plus', 's')} Agregar tema</button></li></ol>` : ''}</li>`;
  const paso3 = () => { const c = cuenta(); return `<div class="ed-barra"><p><strong id="ed-total">${c.u} ${c.u === 1 ? 'unidad' : 'unidades'} · ${c.t} temas</strong>${W.analizado ? `<span class="tenue"> · Foxy lo armó a partir de ${W.origen === 'aula' ? 'el plan del aula' : 'tu programa'}. Cuando continuás, queda aceptado.</span>` : ''}</p>
      <div class="fila">${W.historia ? `<button class="btn ch plano" data-act="as-deshacer">${icon('undo', 's')}Deshacer</button>` : ''}<button class="btn ch plano" data-act="as-plegar-todo">${W.plan.some((u) => u.abierta) ? 'Contraer todo' : 'Desplegar todo'}</button></div></div>
    <ol class="ed-plan">${W.plan.map(unidadHtml).join('')}</ol>
    <button class="btn ancho ed-mas-u" data-act="as-mas-unidad">${icon('plus', 's')}Agregar unidad</button>
    ${W.analizado && W.origen === 'programa' ? `<p class="tenue fila">${icon('info', 's')}Foxy no lee las imágenes dentro de documentos Word. Si tu programa tiene tablas como imagen, revisá que no falte nada.</p>` : ''}`; };

  const paso4 = (t) => { const c = cuenta(), a = D.aulas[W.aula]; return `<dl class="resumen">
      <div><dt>${W.tipo === 'aula' ? 'Aula' : 'Carpeta'}</dt><dd class="fila"><img class="mini-portada" src="${FM.img(W.portada)}" alt=""><span><strong>${esc(W.nombre)}</strong><br><span class="tenue">${esc(W.materia)}${W.tipo === 'aula' && W.grupo ? ` · ${esc(W.grupo)}` : ''} · 2026</span></span></dd><dd><button class="btn ch plano" data-act="as-ir" data-p="0">Editar</button></dd></div>
      <div><dt>Punto de partida</dt><dd>${W.origen === 'aula' ? `<strong>Plan de «${esc(a.nombre)}»</strong><br><span class="tenue">Vas a poder consultar los materiales del aula. Los tuyos quedan en tu carpeta privada.</span>` : W.origen === 'programa' ? `<strong>${esc(W.archivo?.name || 'Tu programa')}</strong><br><span class="tenue">Queda guardado como referencia de ${t.art}.</span>` : '<strong>Armado a mano</strong>'}</dd><dd><button class="btn ch plano" data-act="as-ir" data-p="1">Cambiar</button></dd></div>
      <div><dt>Recorrido</dt><dd><strong>${c.u} ${c.u === 1 ? 'unidad' : 'unidades'} · ${c.t} ${c.t === 1 ? 'tema' : 'temas'}</strong><ol class="resumen-plan">${W.plan.map((u, i) => `<li><b class="num">${i + 1}</b><span>${esc(u.nombre)}</span><span class="tenue">${u.temas.length} temas</span></li>`).join('')}</ol></dd><dd><button class="btn ch plano" data-act="as-ir" data-p="2">Editar</button></dd></div>
      ${W.tipo === 'aula' ? `<div><dt>Al crearla</dt><dd><strong>Te damos un código para invitar a tu grupo</strong><br><span class="tenue">Nadie entra hasta que vos lo compartas. También podés invitar por correo.</span></dd><dd></dd></div>`
        : W.origen === 'aula' ? `<div><dt>Permisos</dt><dd><div class="fila sep" style="align-items:flex-start"><span><strong id="as-comp-l">Compartir mi estudio con ${esc(a.docente)}</strong><br><span class="tenue">Es opcional. No cambia tus notas, tu acceso ni el semáforo.</span></span><button class="inter" role="switch" aria-checked="${W.compartir}" aria-labelledby="as-comp-l" data-act="as-compartir"></button></div>
          ${W.compartir ? `<div class="permisos"><div><h4>Tu docente ve</h4><ul class="lista-pto"><li>Qué temas practicaste y cuáles te cuestan</li><li>La estrategia de estudio que elijas mostrar</li></ul></div><div><h4>Queda privado</h4><ul class="lista-pto ref"><li>Tus chats con Foxy</li><li>Tus archivos y apuntes</li></ul></div></div>
            <div style="margin-top:14px">${FM.check({ checked: W.mayor, label: 'Tengo 13 años o más', act: 'as-mayor' })}</div><p class="tenue" style="margin-top:6px">Podés dejar de compartir cuando quieras desde las opciones de la carpeta.</p>` : ''}</dd><dd></dd></div>` : ''}</dl>`; };

  function pinta(foco) {
    const t = T[W.tipo], caja = capa.caja; W.max = Math.max(W.max, W.paso);
    caja.innerHTML = `${riel(t)}<section class="asist-cuerpo"><header><div><p class="asist-n">Paso ${W.paso + 1} de 4</p><h2 id="as-h">${W.cargando ? 'Foxy está leyendo tu programa' : t.h[W.paso]}</h2><p class="sub">${W.cargando ? 'Enseguida vas a poder revisar y cambiar todo lo que proponga.' : t.s[W.paso]}</p></div><button class="btn icono plano" data-act="as-salir" aria-label="Cerrar">${icon('close')}</button></header>
      <div class="asist-area">${[paso1, paso2, paso3, () => paso4(t)][W.paso]()}</div>
      <footer><button class="btn plano" data-act="as-salir">${icon('archive', 's')}Guardar y salir</button><span class="crece"></span>${W.paso > 0 && !W.cargando ? `<button class="btn" data-act="as-atras">${icon('arrowL', 's')}Atrás</button>` : ''}
        <button class="btn primario" data-act="as-sig" ${W.cargando ? 'disabled' : ''}>${W.paso === 3 ? t.crear : W.paso === 1 && W.origen === 'programa' ? 'Analizar con Foxy' : 'Continuar'}${icon('arrowR', 's')}</button></footer></section>`;
    caja.setAttribute('aria-labelledby', 'as-h');
    (foco ? $(foco, caja) : $('[autofocus]', caja))?.focus();
  }
  const guardaHistoria = () => { W.historia = JSON.stringify(W.plan); };
  const falta = (sel, titulo, text) => { const el = $(sel, capa.caja); el?.setAttribute('aria-invalid', 'true'); el?.focus(); FM.toast({ type: 'error', title: titulo, text }); };

  Object.assign(FM.actions, {
    'as-campo': (i) => { W[i.dataset.k] = i.value; i.removeAttribute('aria-invalid'); $('#as-pv-nombre').textContent = W.nombre || 'Sin nombre todavía'; $('#as-pv-sub').textContent = W.tipo === 'aula' ? W.grupo || W.materia : W.materia; },
    'as-materia': (v) => { W.materia = v; const p = { Matemática: 'math-640.webp', Biología: 'biology-640.webp', Lengua: 'literature-640.webp', Física: 'science-640.webp', Química: 'science-640.webp', Historia: 'society-640.webp', Geografía: 'society-640.webp', Arte: 'creative-640.webp' }[v]; if (p) W.portada = p; pinta('.sel-boton'); },
    'as-portada': (i) => { W.portada = i.value; $('.asist-previa img').src = FM.img(i.value); },
    'as-origen': (i) => { W.origen = i.value; W.max = 1; pinta(`input[name=origen][value=${i.value}]`); },
    'as-aula': (v) => { W.aula = v; W.max = 1; },
    'as-archivo': (f) => { if (f) { W.archivo = f; setTimeout(() => W.paso === 1 && pinta('[data-act="as-sig"]'), 500); } },
    'as-quitar': () => { W.archivo = null; W.max = 1; pinta(); },
    'as-ir': (b) => { const p = Number(b.dataset.p);
      if (p > W.paso && !W.nombre.trim()) return falta('#as-nombre', 'Falta el nombre', `Escribí cómo se llama ${T[W.tipo].art} para seguir.`);
      if (p > W.paso && p === 3 && !planValido()) return FM.toast({ type: 'error', title: 'Al recorrido le falta algo', text: 'Cada unidad necesita un nombre y al menos un tema.' });
      W.paso = p; pinta(); },
    'as-atras': () => { W.paso--; pinta(); },
    'as-salir': () => { const n = W.nombre.trim(); capa.close(); if (!n) return;
      const b = { ...W, nombre: n, cargando: false, historia: null, plan: W.plan.map((u) => ({ ...u, temas: [...u.temas] })), id: W.bid || `b${Date.now()}`, cuando: 'guardado recién', deCuenta: !!S.cuenta }; delete b.bid;
      const i = S.borradores.findIndex((d) => d.id === b.id); i < 0 ? S.borradores.unshift(b) : (S.borradores[i] = b); FM.render();
      FM.toast({ title: 'Guardamos tu borrador', text: `«${n}» te espera en ${b.tipo === 'aula' ? 'Mis aulas, pestaña Borradores' : 'Mi estudio'}.`, action: { label: 'Retomar', fn: () => FM.actions['retomar-borrador']({ dataset: { id: b.id } }) } }); },
    'as-falla': () => FM.alerta({ title: 'Foxy no encontró unidades en este archivo', text: 'Puede ser un programa escaneado o sin títulos claros. Tu borrador sigue guardado y no se gastó saldo de IA.', actions: [{ label: 'Elegir otro archivo', fn: () => { W.archivo = null; pinta(); } }, { label: 'Armarlo a mano', primary: true, fn: () => { W.origen = 'mano'; W.plan = [{ nombre: '', temas: [''], abierta: true }]; W.analizado = false; W.paso = 2; pinta('.ed-nombre'); } }] }),
    'as-sig': async () => {
      if (W.paso === 0) { if (!W.nombre.trim()) return falta('#as-nombre', 'Falta el nombre', `Escribí cómo se llama ${T[W.tipo].art} para seguir.`); W.paso = 1; return pinta(); }
      if (W.paso === 1) {
        if (W.origen === 'programa') {
          if (!W.archivo) return FM.toast({ type: 'error', title: 'Todavía no subiste tu programa', text: 'Arrastralo a la zona de subida o elegí «A mano».' });
          W.cargando = true; pinta();
          const ok = await FM.foxyCarga($('#as-carga'), { titulo: 'Foxy está armando tu recorrido', pasos: ['Leyendo el archivo…', 'Buscando las unidades…', 'Ordenando los temas de cada unidad…', 'Revisando que no falte nada…'], ms: 5600, nota: 'Podés guardar y salir: te avisamos cuando termine.' });
          W.cargando = false; if (!capa.caja.isConnected) return; if (!ok) return pinta();
          W.plan = copiaPlan(D.aulas.mat.plan); W.analizado = true;
        } else if (W.origen === 'aula') { W.plan = copiaPlan(D.aulas[W.aula].plan); W.analizado = true; }
        else if (!W.plan.length || W.analizado) { W.plan = [{ nombre: '', temas: [''], abierta: true }]; W.analizado = false; }
        W.paso = 2; W.historia = null; return pinta(W.origen === 'mano' ? '.ed-nombre' : undefined);
      }
      if (W.paso === 2) {
        W.plan.forEach((u) => (u.temas = u.temas.filter((x) => x.trim())));
        const vacia = W.plan.findIndex((u) => !u.nombre.trim() || !u.temas.length);
        if (!W.plan.length) return FM.toast({ type: 'error', title: 'El recorrido está vacío', text: 'Agregá al menos una unidad con un tema.' });
        if (vacia >= 0) { W.plan[vacia].abierta = true; if (!W.plan[vacia].temas.length) W.plan[vacia].temas.push(''); pinta(); return falta(`.ed-unidad[data-u="${vacia}"] ${W.plan[vacia].nombre.trim() ? '.ed-temas input' : '.ed-nombre'}`, `A la unidad ${vacia + 1} le falta ${W.plan[vacia].nombre.trim() ? 'un tema' : 'el nombre'}`, 'Completala o quitala desde su menú.'); }
        W.paso = 3; return pinta();
      }
      if (W.tipo === 'carpeta' && W.origen === 'aula' && W.compartir && !W.mayor) return FM.toast({ type: 'error', title: 'Falta confirmar tu edad', text: 'Para compartir tu estudio necesitamos saber que tenés 13 años o más. Si no, apagá «Compartir».' });
      crear();
    },
    'as-plegar': (b) => { const u = W.plan[b.dataset.u]; u.abierta = !u.abierta; pinta(`.ed-unidad[data-u="${b.dataset.u}"] .ed-plegar`); },
    'as-plegar-todo': () => { const abrirT = !W.plan.some((u) => u.abierta); W.plan.forEach((u) => (u.abierta = abrirT)); pinta(); },
    'as-unidad': (i) => { W.plan[i.dataset.u].nombre = i.value; i.removeAttribute('aria-invalid'); },
    'as-tema': (i) => { W.plan[i.dataset.u].temas[i.dataset.t] = i.value; i.removeAttribute('aria-invalid'); },
    'as-mas-tema': (b) => { const u = W.plan[b.dataset.u]; u.temas.push(''); pinta(`.ed-unidad[data-u="${b.dataset.u}"] .ed-temas li:nth-last-child(2) input`); },
    'as-quitar-tema': (b) => { guardaHistoria(); W.plan[b.dataset.u].temas.splice(b.dataset.t, 1); pinta(`.ed-unidad[data-u="${b.dataset.u}"] .ed-plegar`); },
    'as-mas-unidad': () => { W.plan.forEach((u) => (u.abierta = false)); W.plan.push({ nombre: '', temas: [''], abierta: true }); pinta(`.ed-unidad:last-child .ed-nombre`); $('.ed-unidad:last-child', capa.caja).scrollIntoView({ block: 'center' }); },
    'as-deshacer': () => { W.plan = JSON.parse(W.historia); W.historia = null; pinta(); },
    'as-menu-u': (b) => { const i = Number(b.dataset.u); const mover = (d) => () => { guardaHistoria(); const [x] = W.plan.splice(i, 1); W.plan.splice(i + d, 0, x); pinta(); };
      FM.menu(b, [...(i > 0 ? [{ label: 'Subir', icon: 'chevU', fn: mover(-1) }] : []), ...(i < W.plan.length - 1 ? [{ label: 'Bajar', icon: 'chevD', fn: mover(1) }] : []), '-', { label: 'Quitar unidad', icon: 'trash', peligro: true, fn: () => { guardaHistoria(); const n = W.plan[i].nombre || `Unidad ${i + 1}`; W.plan.splice(i, 1); pinta(); FM.toast({ type: 'info', title: `Quitamos «${n}»`, action: { label: 'Deshacer', fn: FM.actions['as-deshacer'] } }); } }]); },
    'as-compartir': () => { W.compartir = !W.compartir; pinta('[data-act="as-compartir"]'); },
    'as-mayor': (i) => { W.mayor = i.checked; },
  });
  /* Enter en un tema crea el siguiente; Retroceso en uno vacío lo quita. */
  document.addEventListener('keydown', (e) => {
    const i = e.target.closest?.('.ed-temas input'); if (!i || !W) return; const u = W.plan[i.dataset.u], t = Number(i.dataset.t);
    if (e.key === 'Enter') { e.preventDefault(); u.temas.splice(t + 1, 0, ''); pinta(`.ed-unidad[data-u="${i.dataset.u}"] .ed-temas li:nth-child(${t + 2}) input`); }
    else if (e.key === 'Backspace' && !i.value && u.temas.length > 1) { e.preventDefault(); u.temas.splice(t, 1); pinta(`.ed-unidad[data-u="${i.dataset.u}"] .ed-temas li:nth-child(${Math.max(t, 1)}) input`); }
  });

  async function crear() {
    const plan = W.plan.map((u) => ({ nombre: u.nombre, temas: u.temas })), w = W; capa.close();
    if (w.bid) S.borradores = S.borradores.filter((d) => d.id !== w.bid);
    if (w.tipo === 'aula') {
      const id = `n${Date.now()}`; const a = { id, nombre: w.nombre, materia: w.materia, grupo: w.grupo || 'Sin grupo', anio: 2026, portada: w.portada, color: '#1D6B57', estudiantes: 0, plan, dados: 0, codigo: 'H4VN-2KQP', docente: FM.yo().nombre, nueva: true, deCuenta: !!S.cuenta };
      S.aulasNuevas.push(a); D.aulas[id] = a; S.primeraVez = false; FM.go(`#/aula/${id}/plan`);
      /* Estado nuevo importante: una ventana que se cierra, no un cartel que empuja la pantalla. */
      FM.cruda(`<div class="dialogo alerta exito"><div class="cuerpo"><img src="${FM.img('foxy-exito.webp')}" alt="" aria-hidden="true"><h2>Tu aula ya existe</h2><p class="sub">«${esc(a.nombre)}» quedó lista con ${plan.length} unidades. Compartí este código con tu grupo para que entren.</p>
        <button class="codigo-gr" data-act="copiar-codigo" data-c="${a.codigo}" aria-label="Copiar el código ${a.codigo}"><b class="num">${a.codigo}</b><span>${icon('copy', 's')}Copiar</span></button></div>
        <footer><button class="btn" data-act="cerrar">Lo hago después</button><button class="btn primario" data-act="invitar" data-aula="${id}">Invitar por correo</button></footer></div>`);
    } else {
      const id = `c${Date.now()}`; D.carpetas.unshift({ id, nombre: w.nombre, materia: w.materia, portada: w.portada, aula: w.origen === 'aula' ? w.aula : null, practicados: 0, total: plan.reduce((n, u) => n + u.temas.length, 0), compartida: w.origen === 'aula' && w.compartir, ultimo: 'Recién creada', plan, nueva: true });
      FM.go(`#/carpeta/${id}`); FM.toast({ title: 'Tu carpeta está lista', text: w.origen === 'aula' && w.compartir ? `Compartís tu estudio con ${D.aulas[w.aula].docente}.` : 'Sólo vos la ves.' });
    }
  }
  FM.actions['copiar-codigo'] = (b) => { navigator.clipboard?.writeText(b.dataset.c).catch(() => {}); FM.toast({ title: 'Código copiado', text: b.dataset.c }); };
  FM.actions.invitar = (b) => {
    FM.cerrarCapa(); const a = D.aulas[b.dataset.aula];
    const c = FM.dialog({ title: 'Invitar a tu grupo', sub: `A «${esc(a.nombre)}»`, body: `<button class="codigo-gr" data-act="copiar-codigo" data-c="${a.codigo}"><b class="num">${a.codigo}</b><span>${icon('copy', 's')}Copiar código</span></button>
      <div class="campo"><label for="inv">O invitá por correo</label><textarea class="area" id="inv" placeholder="Pegá los correos separados por coma o uno por renglón"></textarea><span class="ayuda">Les llega un enlace para sumarse. Hasta 40 por vez.</span></div>`, footer: `<button class="btn plano" data-act="cerrar">Cerrar</button><button class="btn primario" id="inv-ok">Enviar invitaciones</button>` });
    $('#inv-ok', c.caja).onclick = () => { const n = $('#inv', c.caja).value.split(/[\s,;]+/).filter((x) => x.includes('@')).length; if (!n) return FM.toast({ type: 'error', title: 'No encontramos correos', text: 'Revisá que cada uno tenga su arroba.' }); c.close(); FM.toast({ title: `Enviamos ${n} ${n === 1 ? 'invitación' : 'invitaciones'}`, text: 'Te avisamos cuando se vayan sumando.' }); };
  };
})();
