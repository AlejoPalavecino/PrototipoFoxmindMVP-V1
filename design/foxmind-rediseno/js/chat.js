/* Chat común de Foxy AI (docente) y de la carpeta de estudio (estudiante): la cáscara, el hilo,
   la ventana donde se configura cada herramienta y los resultados que comparten los dos roles
   (apunte, esquema, imagen, preguntas e informe). */
(() => {
  const { icon, esc, $, $$ } = FM; const D = window.FM_DATA; const S = FM.S;
  const marca = () => `<img class="fx-yo" src="${FM.img('foxy-mark-128.webp')}" alt="" aria-hidden="true">`;

  /* ---------- Hilo ---------- */
  const EXTRACTOS = {
    m1: ['02 - Fundamentos de ecuaciones.pdf', 'Página 3', '«Una ecuación es una igualdad que se cumple sólo para algunos valores de la incógnita. Resolverla es encontrar esos valores.»'],
    m2: ['03 - Ecuaciones de primer grado.docx', 'Sección 2', '«Para quitar un paréntesis precedido por un número se aplica la propiedad distributiva: cada término de adentro se multiplica por ese número.»'],
    m3: ['07 - Guía de problemas y ejercitación.docx', 'Ejercicio 6', '«Tres amigos pagan una pizza y un envío de $ 900. Si en total gastaron $ 9.300, ¿cuánto costó la pizza?»'],
    m4: ['Esquema - Partes de una ecuación.png', 'Imagen', 'Esquema con los dos miembros, los términos, el coeficiente y la incógnita señalados.'],
  };
  FM.extracto = (id) => EXTRACTOS[id];
  FM.fuentesHtml = (ids) => !ids?.length ? '' : `<div class="fx-fuentes"><span class="tenue">Se apoyó en</span>${ids.map((id, i) => `<button class="fx-cita" data-act="ver-cita" data-id="${id}" data-n="${i + 1}"><b>${i + 1}</b><span class="corta">${esc(EXTRACTOS[id][0].replace(/\.\w+$/, ''))}</span></button>`).join('')}</div>`;
  FM.actions['ver-cita'] = (b) => { const [n, donde, cita] = EXTRACTOS[b.dataset.id];
    FM.dialog({ title: `Fuente ${b.dataset.n}`, sub: esc(n), body: `<blockquote class="fx-extracto"><span class="etq">${esc(donde)}</span><p>${esc(cita)}</p></blockquote><p class="tenue">Foxy usó este fragmento para armar la respuesta. Si no coincide con lo que querías, quitá el material de las fuentes y volvé a preguntar.</p>`, footer: `<button class="btn primario" data-act="cerrar">Cerrar</button>` }); };
  const pasosHechos = (ps) => !ps?.length ? '' : `<details class="fx-pasos"><summary>${icon('check', 's')}<span>Foxy trabajó en ${ps.length} pasos</span><em>Ver cómo lo pensó</em></summary><ol>${ps.map((x) => `<li>${icon('check', 's')}<span>${esc(x.replace(/…$/, ''))}</span></li>`).join('')}</ol></details>`;
  FM.accionesMsg = (m) => `<div class="fx-acc"><button class="btn ch plano" data-act="fx-copiar">${icon('copy', 's')}Copiar</button><button class="btn ch plano" data-act="fx-otra">${icon('refresh', 's')}Otra versión</button>${(m.acciones || []).map(([l, a, ic]) => `<button class="btn ch" data-act="${a}">${icon(ic, 's')}${l}</button>`).join('')}</div>`;
  /* El mensaje de una herramienta ocupa una sola línea: su nombre y lo elegido. */
  FM.msgHtml = (m) => m.de === 'yo'
    ? `<div class="fx-msg yo"><div class="fx-burbuja${m.herr ? ' una' : ''}">${m.herr ? `<span class="fx-b-h">${icon(m.ic || 'bulb', 's')}${esc(m.herr)}</span><span class="corta">${esc(m.txt)}</span>` : esc(m.txt)}</div></div>`
    : `<div class="fx-msg">${marca()}<div class="fx-cuerpo">${pasosHechos(m.pasos)}${m.html ? `<div class="lectura fx-txt">${m.html}</div>` : ''}${m.tarjeta || ''}${FM.fuentesHtml(m.fuentes)}${m.tarjeta ? '' : FM.accionesMsg(m)}</div></div>`;
  /* Respuesta de Foxy: primero la lista de lo que va haciendo; después el texto de a poco o el resultado entero.
     La vista queda en el inicio del intercambio, no en el final. */
  FM.responder = async (hilo, m, pasos, ancla) => {
    const caja = document.createElement('div'); caja.className = 'fx-msg'; caja.innerHTML = `${marca()}<div class="fx-cuerpo"><ol class="fx-piensa" role="status" aria-live="polite"></ol></div>`; hilo.appendChild(caja);
    const p = $('.fx-piensa', caja), ver = () => { const sc = hilo.closest('.fx-scroll'), el = ancla?.isConnected ? ancla : caja; if (sc) sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 16; };
    for (const [i, paso] of pasos.entries()) { if (!caja.isConnected) return false;
      p.innerHTML = pasos.slice(0, i).map((x) => `<li class="hecho">${icon('check', 's')}<span>${esc(x.replace(/…$/, ''))}</span></li>`).join('') + `<li class="ahora"><span class="puntos"><i></i><i></i><i></i></span><span>${esc(paso)}</span></li>`;
      if (!i) ver(); await FM.espera(850); }
    if (!caja.isConnected) return false;
    m.pasos = pasos; const c = $('.fx-cuerpo', caja); c.innerHTML = pasosHechos(pasos);
    if (m.tarjeta) { c.insertAdjacentHTML('beforeend', (m.html ? `<div class="lectura fx-txt">${m.html}</div>` : '') + m.tarjeta + FM.fuentesHtml(m.fuentes)); ver(); return true; }
    c.insertAdjacentHTML('beforeend', '<div class="lectura fx-txt" aria-live="polite"></div>'); await FM.escribir($('.fx-txt', c), m.html);
    if (!caja.isConnected) return false;
    c.insertAdjacentHTML('beforeend', FM.fuentesHtml(m.fuentes) + FM.accionesMsg(m)); return true;
  };
  FM.opciones = ({ value, on, k, label, options }) => `<div class="elige" role="radiogroup" aria-label="${label}">${options.map(([v, l, d]) => `<button type="button" role="radio" aria-checked="${String(v) === String(value)}" data-act="${on}" data-k="${k}" data-v="${v}"><strong>${l}</strong>${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div>`;
  FM.sinSaldo = () => { const c = D.cuota[S.rol]; if (c.usado < 100) return false;
    FM.alerta({ img: 'unavailable-320.webp', title: 'Usaste todo tu saldo de IA de este mes', text: `Foxy vuelve a responder el ${c.renueva}. Lo que tenías escrito queda en su lugar.`, actions: [{ label: 'Entendido', primary: true }, { label: 'Ver en qué lo usé', fn: FM.actions.cuota }] }); return true; };

  /* ---------- Cáscara: la misma para Foxy AI y para la carpeta ---------- */
  FM.chatCtx = ({ act, txt, ayuda }) => `<button class="fx-ctx" data-act="${act}" title="${esc(ayuda)}"><span class="fx-ctx-r">Contexto</span><b class="corta">${esc(txt)}</b>${icon('chevD', 's')}</button>`;
  FM.chatBotones = ({ pre = '', herr, hist, nueva, post = '' }) => `${pre}<button class="btn ch" data-act="${herr}" aria-haspopup="menu">${icon('sliders', 's')}<span>Herramientas</span>${icon('chevD', 's')}</button><button class="btn ch" data-act="${hist}" title="Historial">${icon('clock', 's')}<span class="fx-o">Historial</span></button><button class="btn ch" data-act="${nueva}" title="Nueva conversación">${icon('plus', 's')}<span class="fx-o">Nueva conversación</span></button>${post}`;
  FM.chatSaldo = () => { const u = D.cuota[S.rol].usado; return `<button type="button" class="cp-saldo" data-act="cuota" title="Tu saldo de IA de este mes"><span>Saldo de IA</span><span class="barra cuota ${FM.cuotaClase(u)}"><i style="width:${u}%"></i></span><b class="num">${u} %</b></button>`; };
  FM.chatVista = ({ id = '', volver = '', junto = '', titulo, ctx, botones, hilo, form, borrador = '', izq = '' }) => `<div class="fx" ${id ? `data-id="${id}"` : ''}>
      <header class="fx-cab"><div class="fx-cab-a">${volver}${volver ? '<span class="fx-corte"></span>' : ''}<img src="${FM.img('foxy-mark-128.webp')}" alt="" width="36" height="36"><div class="fx-cab-t"><div class="fx-tit-f"><strong class="fx-tit corta">${esc(titulo)}</strong>${junto}</div>${ctx}</div></div><div class="fx-cab-b">${botones}</div></header>
      <div class="fx-scroll"><div class="fx-hilo" id="fx-hilo">${hilo}</div></div>
      <form class="fx-redactor" data-form="${form}"><div class="fx-caja"><textarea id="fx-txt" rows="1" placeholder="Escribile a Foxy" aria-label="Mensaje para Foxy" data-escribe="fx-alto">${esc(borrador)}</textarea>
        <div class="fila">${izq}<span class="crece"></span>${FM.chatSaldo()}<button class="btn oscuro icono" aria-label="Enviar mensaje" id="fx-env">${icon('send')}</button></div></div>
        <p class="tenue fx-nota">Foxy puede equivocarse. Revisá lo que te propone antes de usarlo.</p></form></div>`;
  /* Bienvenida: las herramientas a la vista, en los mismos grupos que el menú. */
  FM.chatInicio = ({ img, titulo, sub, destacado = '', grupos, act, sugerencias = [], actSug }) => `<div class="fx-inicio"><img src="${FM.img(img)}" alt="" aria-hidden="true"><div><h1>${titulo}</h1><p class="sub">${sub}</p></div></div>${destacado}
    ${grupos.map((g) => `<section class="fx-grupo"><h2 class="tit-sec">${g.rot}</h2><div class="fx-herr">${g.items.map((h) => `<button class="fx-h" data-act="${act}" data-h="${h.id}"><span class="opcion-ic">${icon(h.ic)}</span><span><strong>${h.nombre}</strong><small>${h.ayuda}</small></span></button>`).join('')}</div></section>`).join('')}
    ${sugerencias.length ? `<div class="fx-sug"><span class="tenue">O preguntale directo:</span>${sugerencias.map((q) => `<button class="btn ch" data-act="${actSug}" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}`;
  FM.herrMenu = (ancla, grupos, fn) => FM.menu(ancla, grupos.flatMap((g) => [{ grupo: g.rot }, ...g.items.map((h) => ({ label: h.nombre, desc: h.ayuda, icon: h.ic, fn: () => fn(h.id) }))]));
  /* Resultado de una herramienta: una tarjeta ancha con encabezado, cuerpo en secciones y acciones al pie. */
  FM.pie = (items) => items.filter(Boolean).map(([l, act, ic, cls = '', data = '']) => `<button class="btn ch ${cls}" data-act="${act}" ${data}>${icon(ic, 's')}${l}</button>`).join('');
  FM.resultado = ({ ic, tipo, titulo, meta = [], cuerpo, pie = '', cls = '' }) => `<article class="fx-res ${cls}"><header><span class="opcion-ic">${icon(ic)}</span><div class="crece"><span class="fx-res-t">${esc(tipo)}</span><h3>${esc(titulo)}</h3>${meta.length ? `<p class="fx-res-m">${meta.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : ''}</div><button class="btn ch plano" data-act="fx-ampliar" title="Abrirlo en una ventana grande">${icon('eye', 's')}<span class="fx-o">Ver en grande</span></button></header><div class="fx-res-c">${cuerpo}</div>${pie ? `<footer>${pie}</footer>` : ''}</article>`;
  const tituloDe = (b) => b.closest('.fx-res, .dialogo')?.querySelector('h3, h2')?.textContent || 'el resultado';
  FM.reg = {}; let nReg = 0; FM.guardarReg = (o) => { const id = `r${++nReg}`; FM.reg[id] = o; return id; };
  Object.assign(FM.actions, {
    'fx-alto': (t) => { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 180)}px`; FM.actions['fx-tipeo']?.(t); },
    'fx-copiar': (b) => { navigator.clipboard?.writeText(b.closest('.fx-cuerpo').querySelector('.fx-txt').innerText).catch(() => {}); FM.toast({ title: 'Copiamos la respuesta' }); },
    'fx-otra': async (b) => { if (FM.sinSaldo()) return; const t = b.closest('.fx-cuerpo').querySelector('.fx-txt'), h = t.innerHTML; t.innerHTML = '<span class="fx-piensa"><span class="ahora"><span class="puntos"><i></i><i></i><i></i></span><span>Buscando otra forma de contarlo…</span></span></span>'; await FM.espera(1300); if (t.isConnected) await FM.escribir(t, h.replace('<p>', '<p>Va de nuevo, con otro enfoque. ')); },
    'fx-ampliar': (b) => { const r = b.closest('.fx-res'); FM.dialog({ title: $('h3', r).textContent, sub: esc($('.fx-res-t', r).textContent), size: 'muy', cls: 'fx-grande', body: `<div class="fx-res-c">${$('.fx-res-c', r).innerHTML}</div>`, footer: `<button class="btn primario" data-act="cerrar">Cerrar</button>` }); },
    'fx-bajar': (b) => b.dataset.f === 'pdf' && b.closest('.fx-res') ? FM.pdf(b.closest('.fx-res')) : FM.toast({ title: `Descargamos «${tituloDe(b)}.${b.dataset.f}»`, text: 'En la maqueta no se guarda ningún archivo.' }),
    'ap-modo': (b) => { const c = b.closest('.fx-res-c'), ed = b.dataset.m === 'editar', ap = $('.ap', c); $$('.ap-modo button', c).forEach((x) => x.setAttribute('aria-selected', x === b)); ap.contentEditable = ed; ap.classList.toggle('editando', ed); if (ed) { ap.focus(); FM.toast({ type: 'info', title: 'Ya podés escribir sobre el apunte', text: 'Los cambios se guardan solos.' }); } },
    'q-vista': (b) => { const c = b.closest('.fx-res-c'); $$('.q-vistas button', c).forEach((x) => x.setAttribute('aria-selected', x === b)); $('.qz', c).dataset.vista = b.dataset.v; },
  });

  /* ---------- Ventana de una herramienta ----------
     def: { nombre, corto, ic, sub, ok, ini, campos | etapas, linea(x), pasos(x), resp(x) }
     h:   { plan, temas, ctx, ocupado(), enviar(mensaje, respuesta, pasos) } */
  FM.temaTxt = (plan, sel, libre = '', todo = 'todos los temas') => { const ks = [...sel].sort(); if (!plan || !ks.length) return libre.trim() || todo; const [u, t] = ks[0].split('-'); return plan[u].temas[t] + (ks.length > 1 ? ` y ${ks.length - 1} más` : ''); };
  FM.temasDe = (plan, sel, libre = '') => plan && sel.size ? [...sel].sort().map((k) => { const [u, t] = k.split('-'); return plan[u].temas[t]; }) : [libre.trim() || 'Ecuaciones con paréntesis'];
  FM.herramienta = (def, h) => {
    if (h.ocupado()) return FM.toast({ type: 'info', title: 'Foxy todavía está respondiendo', text: 'Cuando termine, abrí la herramienta.' });
    if (FM.sinSaldo()) return;
    const f = { tema: '', ...JSON.parse(JSON.stringify(def.ini || {})), temas: new Set(h.temas || []) };
    const etapas = def.etapas || [{ campos: def.campos }], todos = etapas.flatMap((e) => e.campos); let et = 0;
    const capa = FM.dialog({ title: def.nombre, sub: def.sub, size: 'ancho', cls: 'hz', body: '<div id="hz"></div>',
      footer: `<span class="izq tenue hz-ctx">${icon('book', 's')}<span class="corta">${esc(h.ctx)}</span></span><button class="btn igual" id="hz-x"></button><button class="btn primario" id="hz-ok"></button>` });
    const z = $('#hz', capa.caja), bok = $('#hz-ok', capa.caja), bx = $('#hz-x', capa.caja);
    const visibles = () => etapas[et].campos.filter((c) => !c.si || c.si(f));
    const campo = (c) => { const rot = `<span class="rotulo" id="hz-r-${c.k}">${c.rot}${c.opc ? ' <span class="opc">· opcional</span>' : ''}</span>`, cl = `campo${c.ancho ? ' ancho' : ''}`, lab = `aria-labelledby="hz-r-${c.k}"`;
      if (c.tipo === 'temas') return `<div class="campo ancho">${rot}${h.plan ? `<div class="fila envuelve hz-temas">${f.temas.size ? FM.fichasTemas(h.plan, f.temas, 4, 'hz-nada') : `<span class="tenue">${c.vacio || 'Todavía no elegiste ninguno.'}</span>`}<button type="button" class="btn ch" data-temas="${esc(c.rot)}">${icon('list', 's')}${f.temas.size ? 'Cambiar' : 'Elegir temas'}</button></div>` : `<input class="entrada" data-k="tema" value="${esc(f.tema)}" ${lab} placeholder="Ej.: ecuaciones con paréntesis">`}</div>`;
      if (c.tipo === 'op' || c.tipo === 'multi') { const m = c.tipo === 'multi', os = c.options.map((o) => (Array.isArray(o) ? o : [o, o]));
        return `<div class="${cl}">${rot}<div class="elige igual${c.primero ? ' primero' : ''}" role="${m ? 'group' : 'radiogroup'}" ${lab} style="--n:${c.cols || os.length - (c.primero ? 1 : 0)}">${os.map(([v, l, d]) => { const on = m ? f[c.k].includes(String(v)) : String(f[c.k]) === String(v);
          return `<button type="button" ${m ? `aria-pressed="${on}"` : `role="radio" aria-checked="${on}"`} data-k="${c.k}" data-v="${esc(v)}">${m ? `<i class="hz-tilde">${icon('check', 's')}</i>` : ''}<span><strong>${l}</strong>${d ? `<small>${d}</small>` : ''}</span></button>`; }).join('')}</div></div>`; }
      if (c.tipo === 'num') return `<div class="${cl}">${rot}<div class="hz-num" role="group" ${lab}><button type="button" class="btn icono" data-k="${c.k}" data-n="-1" aria-label="Una menos" ${f[c.k] <= c.min ? 'disabled' : ''}>−</button><output aria-live="polite">${f[c.k]}</output><button type="button" class="btn icono" data-k="${c.k}" data-n="1" aria-label="Una más" ${f[c.k] >= c.max ? 'disabled' : ''}>+</button><span class="tenue">${c.ayuda || ''}</span></div></div>`;
      if (c.tipo === 'fecha') return `<div class="${cl}">${rot}<input type="date" class="entrada" data-k="${c.k}" value="${esc(f[c.k])}" ${lab}></div>`;
      return `<div class="${cl}">${rot}<input class="entrada" data-k="${c.k}" value="${esc(f[c.k])}" ${lab} placeholder="${esc(c.ej || '')}"></div>`; };
    const pinta = (foco) => { const ult = et === etapas.length - 1;
      z.innerHTML = (etapas.length > 1 ? `<ol class="hz-etapas">${etapas.map((e, i) => `<li class="${i === et ? 'ahora' : i < et ? 'hecha' : ''}" ${i === et ? 'aria-current="step"' : ''}><b>${i < et ? icon('check', 's') : i + 1}</b><span>${e.t}</span></li>`).join('')}</ol>` : '') + `<div class="hz-campos">${visibles().map(campo).join('')}</div>`;
      bx.textContent = et ? 'Atrás' : 'Cancelar'; bok.innerHTML = `${ult ? def.ok : 'Siguiente'}${icon('arrowR', 's')}`; if (foco) $(foco, z)?.focus(); };
    z.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.temas) return FM.elegirTemas(h.plan, f.temas, (s) => { f.temas = s; pinta('[data-temas]'); }, b.dataset.temas);
      if (b.closest('.ficha')) { f.temas.delete(b.dataset.k); return pinta('[data-temas]'); }
      const k = b.dataset.k; if (!k) return;
      if (b.dataset.n) { const c = todos.find((x) => x.k === k); f[k] = Math.max(c.min, Math.min(c.max, f[k] + Number(b.dataset.n))); pinta(); return ($(`[data-k="${k}"][data-n="${b.dataset.n}"]:not(:disabled)`, z) || $(`[data-k="${k}"]:not(:disabled)`, z)).focus(); }
      if (b.hasAttribute('aria-pressed')) { const v = b.dataset.v, a = f[k]; if (!a.includes(v)) a.push(v); else if (a.length === 1) return FM.toast({ type: 'info', title: 'Dejá al menos una opción marcada' }); else a.splice(a.indexOf(v), 1); }
      else f[k] = b.dataset.v;
      pinta(`[data-k="${k}"][data-v="${b.dataset.v}"]`); });
    z.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) f[k] = e.target.value; });
    bx.onclick = () => { if (!et) return capa.close(); et--; pinta(); };
    bok.onclick = () => {
      if (visibles().some((c) => c.tipo === 'temas' && !c.opc) && !(h.plan ? f.temas.size : f.tema.trim())) { FM.toast({ type: 'error', title: h.plan ? 'Elegí al menos un tema' : 'Contale a Foxy sobre qué tema' }); return $('[data-temas], [data-k="tema"]', z)?.focus(); }
      const falla = def.valida?.(f, et); if (falla) return FM.toast({ type: 'error', title: falla });
      if (et < etapas.length - 1) { et++; return pinta('.hz-campos button, .hz-campos input'); }
      const x = { f, T: FM.temaTxt(h.plan, f.temas, f.tema, h.todo), temas: FM.temasDe(h.plan, f.temas, f.tema) };
      capa.close(); h.enviar({ de: 'yo', herr: typeof def.corto === 'function' ? def.corto(x) : def.corto || def.nombre, ic: def.ic, txt: def.linea(x) }, def.resp(x), def.pasos(x)); };
    pinta();
  };

  /* ---------- Apunte en bloques ---------- */
  const BLO = { idea: ['Idea clave', 'bulb'], def: ['Definición', 'book'], ej: ['Ejemplo', 'edit'], ojo: ['Ojo con esto', 'warning'], con: ['Conexión', 'link'], comp: ['Para comprobar', 'check'], fuente: ['Fuente', 'file'] };
  const blo = (t, html, nt) => `<section class="ap-b ap-${t}"${nt ? ` data-nt="${nt[0]}" data-nx="${nt[1]}"` : ''}><span class="ap-r">${icon(BLO[t][1], 's')}${BLO[t][0]}</span><div>${html}</div></section>`;
  FM.FORMATOS = { apunte: 'Apunte', secciones: 'Material teórico por secciones', guia: 'Guía de lectura', ficha: 'Ficha' };
  FM.apunteHtml = (formato, tema) => { const t = esc(tema);
    const B = { idea: blo('idea', `<p>Un número pegado a un paréntesis lo multiplica <strong>entero</strong>: a cada término de adentro, no sólo al primero.</p>`),
      def: blo('def', `<p><strong>Propiedad distributiva:</strong> a (b + c) = a · b + a · c. Es lo que permite quitar el paréntesis sin cambiar el valor de la expresión.</p>`, ['Término', 'Cada parte de una suma o una resta. En x + 2 hay dos: x y 2.']),
      ej: blo('ej', `<p>3 (x + 2) = 21</p><ol><li>Distribuís: 3x + 6 = 21</li><li>Restás 6 a los dos miembros: 3x = 15</li><li>Dividís por 3: x = 5</li></ol>`, ['Coeficiente', 'El número que multiplica a la incógnita. En 3x es el 3.']),
      ojo: blo('ojo', `<p>El error más común es escribir 3x + 2 = 21. El 3 también multiplica al 2.</p>`),
      con: blo('con', `<p>Es la misma idea que usás para calcular «3 combos de $ 1.500 más $ 200 de envío cada uno»: el 3 afecta a las dos cosas.</p>`),
      comp: blo('comp', `<p>Reemplazá el valor que encontraste: 3 (5 + 2) = 3 · 7 = 21. Si los dos miembros dan lo mismo, está bien.</p>`, ['Miembro', 'Lo que queda a cada lado del signo igual.']),
      fuente: blo('fuente', `<p>«03 - Ecuaciones de primer grado», sección 2.</p>`) };
    const cuerpo = { apunte: B.idea + B.def + B.ej + B.ojo + B.comp + B.fuente,
      secciones: `<h4>1 · Qué dice la propiedad</h4>${B.idea}${B.def}<h4>2 · Cómo se usa para resolver</h4>${B.ej}${B.ojo}<h4>3 · Para qué sirve</h4>${B.con}${B.comp}${B.fuente}`,
      guia: `<h4>Antes de leer</h4><ul class="ap-l"><li>¿Qué significa un número pegado a un paréntesis?</li><li>¿Qué hacías hasta ahora para despejar una incógnita?</li></ul><h4>Mientras leés</h4>${B.idea}${B.ojo}<h4>Después de leer</h4><ul class="ap-l"><li>Explicá con tus palabras por qué 3 (x + 2) no es 3x + 2.</li><li>Resolvé 4 (x + 1) = 20 y comprobá el resultado.</li></ul>${B.fuente}`,
      ficha: B.idea + B.def + B.ej }[formato];
    return `<div class="ap-barra"><div class="seg ap-modo" role="tablist" aria-label="Modo del apunte"><button role="tab" aria-selected="true" data-act="ap-modo" data-m="leer">${icon('eye', 's')}Leer</button><button role="tab" aria-selected="false" data-act="ap-modo" data-m="editar">${icon('edit', 's')}Editar</button></div><span class="etq">${icon('lock', 's')}Privado · guardado</span></div><div class="ap ap-${formato}" aria-label="${FM.FORMATOS[formato]} de ${t}"><p class="ap-baj">Qué quiere decir un número pegado a un paréntesis y cómo se quita sin cambiar la ecuación.</p>${formato === 'ficha' ? '' : `<div class="ap-ruta"><span class="ap-r">${icon('map', 's')}Tu ruta</span><ul><li>Al terminar vas a poder quitar un paréntesis sin cambiar el valor de la expresión.</li><li>Vas a poder resolver una ecuación con paréntesis y comprobar el resultado.</li><li>Vas a reconocer el error más común antes de cometerlo.</li></ul></div>`}${cuerpo}</div>`; };

  FM.imagenHtml = (desc) => `<figure class="fx-img"><svg viewBox="0 0 640 300" role="img" aria-label="Una balanza en equilibrio: de un lado 3 (x + 2), del otro 21"><rect width="640" height="300" rx="18" fill="#FFF6EE"/><path d="M320 70v150M250 232h140" stroke="#4B2417" stroke-width="10" stroke-linecap="round"/><path d="M120 92h400" stroke="#1B3A52" stroke-width="10" stroke-linecap="round"/><circle cx="320" cy="76" r="16" fill="#FF782D"/><path d="M120 92l-56 96h112zM520 92l-56 96h112z" fill="none" stroke="#1B3A52" stroke-width="5" stroke-linejoin="round"/><path d="M52 188h136a68 30 0 0 1-136 0zM452 188h136a68 30 0 0 1-136 0z" fill="#FFC94D"/><text x="120" y="172" text-anchor="middle" font-size="26" font-weight="900" fill="#202C3D" font-family="Nunito, sans-serif">3 (x + 2)</text><text x="520" y="172" text-anchor="middle" font-size="30" font-weight="900" fill="#202C3D" font-family="Nunito, sans-serif">21</text><text x="320" y="272" text-anchor="middle" font-size="19" font-weight="800" fill="#4D5868" font-family="Nunito, sans-serif">Lo que le hacés a un platillo, se lo hacés al otro</text></svg><figcaption><strong>Imagen de ejemplo.</strong> ${esc(desc)}</figcaption></figure>`;

  /* ---------- Preguntas: banco, resolución e informe ---------- */
  FM.TIPOS = { unica: 'Opción única', multiple: 'Selección múltiple', vf: 'Verdadero o falso', corto: 'Desarrollo corto', largo: 'Desarrollo extenso' };
  const DEVVF = ['El 5 no acompaña a la incógnita: es un término independiente.', 'Es al revés: la identidad se cumple para cualquier valor. La que vale sólo para algunos es la ecuación.', 'Es la propiedad uniforme de la suma: la igualdad se mantiene.', 'Si reemplazás, 2 · 4 − 3 = 5, no 7. La solución es x = 5.', '«El doble de un número» es 2x y «aumentado en tres» suma 3.', 'El coeficiente es el número que multiplica a la incógnita: 7.'];
  const eq = (i) => { const a = 2 + (i % 4), b = 1 + ((i * 3) % 7), x = 2 + ((i * 5) % 8); return { a, b, x, c: a * (x + b), t: `${a} (x + ${b}) = ${a * (x + b)}` }; };
  const rota = (xs, i) => xs.map((_, j) => xs[(j + i) % xs.length]);
  const pasosEq = (e) => `Distribuís: ${e.a}x + ${e.a * e.b} = ${e.c}. Restás ${e.a * e.b}: ${e.a}x = ${e.a * e.x}. Dividís por ${e.a}: x = ${e.x}.`;
  const GEN = {
    vf: (i) => { if (i < 6) return { q: D.preguntas[i].q, ok: D.preguntas[i].r, dev: DEVVF[i], err: 'Confundió un concepto' };
      const e = eq(i), k = i % 2 ? e.x : e.x + 1; return { q: `x = ${k} es solución de ${e.t}.`, ok: k === e.x ? 'V' : 'F', dev: `Al reemplazar, ${e.a} (${k} + ${e.b}) = ${e.a * (k + e.b)}${k === e.x ? ', igual al segundo miembro.' : ` y el segundo miembro es ${e.c}. La solución es x = ${e.x}.`}`, err: 'No verificó por sustitución' }; },
    unica: (i) => { const e = eq(i), ops = rota([e.x, e.x + e.b, e.x - 1, e.x + e.b + 1], i); return { q: `¿Cuál es la solución de ${e.t}?`, ops: ops.map((v) => `x = ${v}`), ok: ops.indexOf(e.x), dev: pasosEq(e), err: 'Se salteó un paso del despeje' }; },
    multiple: (i) => { const e = eq(i), ops = rota([[`Distribuir: ${e.a}x + ${e.a * e.b} = ${e.c}`, 1], [`Dividir los dos miembros por ${e.a}: x + ${e.b} = ${e.x + e.b}`, 1], [`Distribuir: ${e.a}x + ${e.b} = ${e.c}`, 0], [`Restar ${e.b} sólo al primer miembro`, 0]], i);
      return { q: `Marcá todos los primeros pasos válidos para resolver ${e.t}.`, ops: ops.map(([t]) => t), ok: ops.map(([, v], j) => (v ? j : -1)).filter((j) => j >= 0), dev: `Valen dos caminos: distribuir el ${e.a} a los dos términos o dividir los dos miembros por ${e.a}. No vale operar sobre un solo término ni sobre un solo miembro.`, err: 'Operó sobre un solo miembro' }; },
    corto: (i) => { const e = eq(i); return { q: `Resolvé ${e.t} y escribí cuánto vale x.`, ok: String(e.x), dev: pasosEq(e), crit: ['Llega al valor correcto de x.'], err: 'Error de cálculo' }; },
    largo: (i) => { const e = eq(i); return { q: `Explicá paso a paso cómo resolvés ${e.t} y cómo comprobás el resultado.`, ok: String(e.x), dev: `${pasosEq(e)} Para comprobar: ${e.a} (${e.x} + ${e.b}) = ${e.c}.`, crit: ['Aplica la propiedad distributiva a los dos términos.', 'Despeja operando sobre los dos miembros.', 'Verifica el resultado por sustitución.'], err: 'Faltó justificar los pasos' }; },
  };
  FM.banco = (n, tipos, temas = ['Ecuaciones con paréntesis']) => Array.from({ length: n }, (_, i) => { const tipo = tipos[i % tipos.length]; return { tipo, tema: temas[i % temas.length], ...GEN[tipo](tipo === 'vf' ? Math.floor(i / tipos.length) : i) }; });
  const corrige = (p, d) => { if (d == null) return { bien: false, nivel: 'Sin responder' };
    if (p.tipo === 'vf' || p.tipo === 'unica') return { bien: d === p.ok };
    if (p.tipo === 'multiple') return { bien: d.length === p.ok.length && p.ok.every((j) => d.includes(j)) };
    const t = d.trim(), tiene = new RegExp(`(^|\\D)${p.ok}(\\D|$)`).test(t);
    if (p.tipo === 'corto') return { bien: tiene, nivel: tiene ? 'Logrado' : 'Para revisar' };
    const nivel = tiene && t.length >= 60 ? 'Logrado' : tiene || t.length >= 40 ? 'Parcial' : 'Para revisar'; return { bien: nivel === 'Logrado', nivel }; };
  /* Las preguntas tal como las revisa el docente, con la vista que tendría el estudiante. */
  FM.quizHtml = (ps) => `<div class="ap-barra"><div class="seg q-vistas" role="tablist" aria-label="Quién mira el quiz"><button role="tab" aria-selected="true" data-act="q-vista" data-v="docente">${icon('eye', 's')}Revisión docente</button><button role="tab" aria-selected="false" data-act="q-vista" data-v="estudiante">${icon('user', 's')}Vista estudiante</button></div><span class="etq">${icon('lock', 's')}Privado · guardado</span></div>
    <ol class="qz" data-vista="docente" data-reg="${FM.guardarReg({ ps })}">${ps.map((p, i) => `<li><div class="qz-cab"><b>${i + 1}</b><div class="crece"><span class="etq">${FM.TIPOS[p.tipo]}</span><p class="qz-q">${esc(p.q)}</p></div></div>
      ${p.tipo === 'vf' ? `<ul class="qz-ops"><li class="${p.ok === 'V' ? 'ok' : ''}"><i></i>Verdadero</li><li class="${p.ok === 'F' ? 'ok' : ''}"><i></i>Falso</li></ul>` : p.ops ? `<ul class="qz-ops">${p.ops.map((o, j) => `<li class="${(p.tipo === 'multiple' ? p.ok.includes(j) : p.ok === j) ? 'ok' : ''}"><i></i>${esc(o)}</li>`).join('')}</ul>` : `<div class="qz-linea" aria-hidden="true">Espacio para la respuesta</div>`}
      ${p.crit ? `<div class="qz-crit solo-doc"><strong>Criterios de corrección · el estudiante no los ve</strong><ul>${p.crit.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
      <details class="qz-dev solo-doc"><summary>Ver devolución</summary><p>${esc(p.dev)}</p></details></li>`).join('')}</ol>`;
  /* Resolución: una pregunta por vez. Con corrección al momento se ve la devolución antes de seguir. */
  FM.practicar = ({ titulo, sub, ps, alMomento, fin }) => { let i = 0, d = null, visto = false; const res = [];
    const capa = FM.dialog({ size: 'ancho', cls: 'cp-prac', title: titulo, sub, body: '<div id="cp-p"></div>' }), z = $('#cp-p', capa.caja);
    const listo = () => d != null && (Array.isArray(d) ? d.length > 0 : typeof d === 'string' ? d.trim() !== '' : true);
    const pinta = (foco) => { const p = ps[i], ult = i === ps.length - 1, r = visto ? corrige(p, d) : null, blq = visto ? 'disabled' : '';
      const clase = (j) => !visto ? '' : (p.tipo === 'multiple' ? p.ok.includes(j) : p.ok === j) ? 'bien' : (Array.isArray(d) ? d.includes(j) : d === j) ? 'mal' : '';
      const cuerpo = p.tipo === 'vf' ? `<div class="q-vf" role="radiogroup" aria-labelledby="pp-en">${[['V', 'Verdadero', 'check'], ['F', 'Falso', 'close']].map(([v, l, ic]) => `<button role="radio" aria-checked="${d === v}" data-v="${v}" class="${visto ? (v === p.ok ? 'bien' : d === v ? 'mal' : '') : ''}" ${blq}><span>${icon(ic)}</span><strong>${l}</strong></button>`).join('')}</div>`
        : p.ops ? `<div class="q-ops" role="${p.tipo === 'multiple' ? 'group' : 'radiogroup'}" aria-labelledby="pp-en">${p.ops.map((o, j) => { const on = Array.isArray(d) ? d.includes(j) : d === j; return `<button ${p.tipo === 'multiple' ? `aria-pressed="${on}"` : `role="radio" aria-checked="${on}"`} data-j="${j}" class="${clase(j)}" ${blq}><b>${'ABCD'[j]}</b><span>${esc(o)}</span></button>`; }).join('')}</div>`
        : `<textarea class="area" id="pp-txt" rows="${p.tipo === 'largo' ? 5 : 2}" aria-labelledby="pp-en" placeholder="${p.tipo === 'largo' ? 'Escribí tu desarrollo' : 'Tu respuesta'}" ${visto ? 'readonly' : ''}>${esc(typeof d === 'string' ? d : '')}</textarea>`;
      z.innerHTML = `<div class="barra" style="margin-bottom:16px"><i style="width:${(i / ps.length) * 100}%"></i></div><p class="tenue">Pregunta ${i + 1} de ${ps.length} · ${FM.TIPOS[p.tipo]}${p.tipo === 'multiple' ? ' · puede haber más de una' : ''}</p><h3 class="q-tit" id="pp-en">${esc(p.q)}</h3>${cuerpo}
        ${visto ? `<div class="cp-dev ${r.bien ? 'ok' : 'mal'}" role="status"><strong>${r.nivel ? `${r.nivel}.` : r.bien ? 'Bien.' : 'Todavía no.'}</strong> ${esc(p.dev)}</div>` : ''}
        <div class="q-pie">${visto ? '' : `<button class="btn plano" data-duda>${icon('help', 's')}No estoy seguro</button>`}<span class="crece"></span>${visto ? `<button class="btn primario" data-sig>${ult ? 'Ver el informe' : 'Siguiente pregunta'}${icon('arrowR', 's')}</button>` : `<button class="btn primario" data-ok ${listo() ? '' : 'disabled'}>${alMomento ? 'Confirmar respuesta' : ult ? 'Entregar' : 'Confirmar y seguir'}</button>`}</div>`;
      $(foco || 'button:not(:disabled), textarea', z)?.focus(); };
    const avanza = () => { i++; d = null; visto = false; if (i >= ps.length) { capa.close(); return fin(res); } pinta(); };
    const guarda = (duda) => { res[i] = { p: ps[i], d: duda ? null : d, duda, ...corrige(ps[i], duda ? null : d) }; };
    z.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const p = ps[i];
      if (b.dataset.v) { d = b.dataset.v; return pinta(`[data-v="${d}"]`); }
      if (b.dataset.j) { const j = Number(b.dataset.j); if (p.tipo === 'multiple') { d = Array.isArray(d) ? d : []; d.includes(j) ? d.splice(d.indexOf(j), 1) : d.push(j); } else d = j; return pinta(`[data-j="${j}"]`); }
      if (b.hasAttribute('data-duda') || b.hasAttribute('data-ok')) { const duda = b.hasAttribute('data-duda'); guarda(duda); if (!alMomento) return avanza(); if (duda) d = null; visto = true; return pinta('[data-sig]'); }
      if (b.hasAttribute('data-sig')) avanza(); });
    z.addEventListener('input', (e) => { if (e.target.id === 'pp-txt') { d = e.target.value; $('[data-ok]', z).disabled = !listo(); } });
    pinta();
  };
  FM.informe = ({ nombre, res, pie }) => { const bien = res.filter((r) => r.bien).length, mal = res.filter((r) => !r.bien), porTema = {}, errs = {};
    res.forEach((r) => { const t = (porTema[r.p.tema] ||= [0, 0]); t[1]++; if (r.bien) t[0]++; });
    mal.forEach((r) => { const k = r.duda ? 'No estabas seguro' : r.p.err; errs[k] = (errs[k] || 0) + 1; });
    return FM.resultado({ ic: 'chart', tipo: `Informe de ${nombre}`, titulo: `${bien} de ${res.length} bien`, meta: [`${Object.keys(porTema).length} ${Object.keys(porTema).length === 1 ? 'tema' : 'temas'}`, mal.length ? `${mal.length} para repasar` : 'Nada para repasar'], pie,
      cuerpo: `<div class="inf"><div class="inf-nota"><img src="${FM.img(bien >= res.length - 1 ? 'foxy-exito.webp' : 'foxy-libros.webp')}" alt="" aria-hidden="true"><div><p class="q-nota num"><b>${bien}</b> de ${res.length}</p><p>${!mal.length ? 'Todo bien: lo que practicaste queda firme.' : bien >= res.length / 2 ? 'Vas en camino. Con otra práctica queda firme.' : 'Todavía cuesta. Conviene repasar el tema antes de volver a practicar.'}</p></div></div>
        <div class="inf-col"><h4>Por tema</h4>${Object.entries(porTema).map(([t, [b, n]]) => `<div class="inf-t"><span class="corta">${esc(t)}</span><div class="barra" role="progressbar" aria-valuenow="${b}" aria-valuemin="0" aria-valuemax="${n}" aria-label="${esc(t)}"><i style="width:${(b / n) * 100}%"></i></div><b class="num">${b} de ${n}</b></div>`).join('')}</div>
        <div class="inf-col"><h4>Qué pasó en los errores</h4>${mal.length ? Object.entries(errs).map(([k, n]) => `<div class="inf-e"><b class="num">${n}</b><span>${esc(k)}</span></div>`).join('') : '<p class="tenue">No hubo errores.</p>'}</div></div>
        ${mal.length ? `<details class="inf-det"><summary>Ver ${mal.length === 1 ? 'la pregunta' : `las ${mal.length} preguntas`} para repasar</summary>${mal.map((r) => `<div class="cp-rep mal"><span>${icon('close', 's')}</span><div><strong>${esc(r.p.q)}</strong><small>${r.duda ? 'No la respondiste. ' : r.nivel ? `${r.nivel}. ` : ''}${esc(r.p.dev)}</small></div></div>`).join('')}</details>` : ''}` }); };

  document.addEventListener('submit', (e) => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); FM.actions[f.dataset.form]?.(f, e); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && e.target.matches?.('.fx-redactor textarea')) { e.preventDefault(); e.target.form.requestSubmit(); } });
})();
