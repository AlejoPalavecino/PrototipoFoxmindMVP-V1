/* Documentos de FoxMind en papel: la hoja A4 con el formato aprobado (cabecera con franja y línea de marca,
   título, datos, bloques con significado, lectura en Literata, marca de agua y pie con número de hoja).
   El documento sale del mismo resultado que está en pantalla: lo que se configuró o se editó ahí es lo que se imprime. */
(() => {
  const { icon, esc, $, $$ } = FM;
  const HOY = () => new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
  /* Cada familia de documento tiene su acento; el esqueleto es el mismo. */
  const FAM = { apunte: ['Material de estudio', 'brasa'], esquema: ['Esquema', 'brasa'], plan: ['Plan de clase', 'lago'], rubrica: ['Rúbrica', 'pino'], quiz: ['Quiz', 'corteza'], practica: ['Hoja de práctica', 'corteza'], repaso: ['Plan de repaso', 'pino'] };
  const BLO = { idea: ['Idea clave', 'bulb'], def: ['Definición', 'book'], ej: ['Ejemplo', 'edit'], ojo: ['Ojo con esto', 'warning'], con: ['Conexión', 'link'], comp: ['Para comprobar', 'check'], fuente: ['Fuente', 'file'] };
  let nDoc = 2;

  const h = (t) => ({ t: true, h: `<h2 class="d-h">${t}</h2>` });
  const blo = (k, html, nota) => ({ nota, h: `<section class="d-b d-${k}"><span class="d-r">${icon(BLO[k][1], 's')}${BLO[k][0]}</span><div>${html}</div></section>` });
  const preg = (p, i) => ({ h: `<div class="d-q"><b class="d-qn">${i + 1}</b><div><p class="d-qt">${esc(p.q)}</p>${p.tipo === 'vf' ? '<p class="d-ops"><span><i></i>Verdadero</span><span><i></i>Falso</span></p>' : p.ops ? `<p class="d-ops col">${p.ops.map((o) => `<span><i class="${p.tipo === 'multiple' ? 'cuad' : ''}"></i>${esc(o)}</span>`).join('')}</p>` : `<div class="d-renglones" style="--n:${p.tipo === 'largo' ? 6 : 2}"></div>`}<small>${FM.TIPOS[p.tipo]}${p.tipo === 'multiple' ? ' · puede haber más de una' : ''}</small></div></div>` });
  const resp = (p, i) => ({ h: `<div class="d-q clave"><b class="d-qn">${i + 1}</b><div><p class="d-qt"><strong>${esc(p.tipo === 'vf' ? (p.ok === 'V' ? 'Verdadero' : 'Falso') : p.ops ? [].concat(p.ok).map((j) => p.ops[j]).join(' · ') : `x = ${p.ok}`)}</strong></p><p>${esc(p.dev)}</p>${p.crit ? `<ul>${p.crit.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</div></div>` });

  /* ---------- Del resultado en pantalla al documento ---------- */
  FM.docDe = (card) => { const c = $('.fx-res-c', card), tipoTxt = $('.fx-res-t', card).textContent, titulo = $('h3', card).textContent, meta = $$('.fx-res-m span', card).map((x) => x.textContent);
    const cx = FM.docCtx?.() || { materia: 'Matemática: Ecuaciones', quien: 'Preparado por', nombre: FM.yo().nombre };
    const fam = $('.esq', c) ? 'esquema' : $('.ap', c) ? 'apunte' : $('.pl-mom', c) ? 'plan' : $('.rb', c) ? 'rubrica' : $('.qz', c) ? 'quiz' : $('.rp', c) ? 'repaso' : $('.ses', c) ? 'practica' : null;
    if (!fam) return null;
    const doc = { fam, clase: fam === 'apunte' ? tipoTxt : FAM[fam][0], acento: FAM[fam][1], titulo, ruta: [cx.materia, ...(cx.unidad ? [cx.unidad] : [])], datos: [[cx.quien, cx.nombre], ['Fecha', HOY()]], margen: fam === 'apunte', atomos: [], bajada: '' };
    const A = doc.atomos, dato = (k, v) => doc.datos.push([k, v]);

    if (fam === 'apunte') { const ap = $('.ap', c); doc.bajada = $('.ap-baj', ap)?.textContent || ''; dato('Formato', tipoTxt);
      [...ap.children].forEach((el) => { if (el.matches('.ap-baj')) return;
        if (el.matches('h4')) A.push(h(esc(el.textContent)));
        else if (el.matches('.ap-ruta')) A.push({ h: `<div class="d-ruta"><span class="d-r">${icon('map', 's')}Tu ruta</span>${$('ul', el).outerHTML}</div>` });
        else if (el.matches('.ap-b')) { const k = [...el.classList].find((x) => BLO[x.slice(3)])?.slice(3) || 'idea'; A.push(blo(k, $(':scope > div', el).innerHTML, el.dataset.nt ? { t: el.dataset.nt, x: el.dataset.nx } : null)); }
        else A.push({ h: `<div class="d-suelto">${el.outerHTML}</div>` }); });
      dato('Lectura', `${Math.max(2, Math.round(ap.innerText.split(/\s+/).length / 180))} min`); }

    if (fam === 'plan') { dato('Duración', meta[0]); dato('Trabajo', meta[1]); doc.ruta = [meta[2] || cx.materia];
      A.push({ h: `<p class="d-obj">${$('.pl-obj', c).innerHTML}</p>` }, { h: `<div class="d-barra">${$('.pl-barra', c).innerHTML}</div>` }, h('Los momentos de la clase'));
      $$('.pl-mom > li', c).forEach((li) => A.push({ h: `<div class="d-mom"><b>${$('b', li).textContent}</b><div>${$('div', li).innerHTML}</div></div>` }));
      $$('.pl-sec', c).forEach((s) => { A.push(h(esc($('h4', s).textContent)));
        [...s.children].forEach((el) => { if (el.matches('h4')) return; A.push({ h: el.matches('.pl-idea') ? `<div class="d-idea-pl">${el.innerHTML}</div>` : el.matches('.pl-mira') ? `<p class="d-mira">${el.innerHTML}</p>` : `<div class="d-lista">${el.outerHTML}</div>` }); }); });
      A.push(h('Notas de la clase'), { h: '<div class="d-renglones" style="--n:5"></div>' }); }

    if (fam === 'rubrica') { dato('Para', meta[0]); dato('Criterios', meta[1]); const rb = $('.rb', c), n = rb.style.getPropertyValue('--n'), cab = $('.rb-fila.cab', rb);
      A.push({ h: '<p class="d-obj">Cada nivel describe qué se ve en el trabajo. Los pesos suman 100 %.</p>' });
      $$('.rb-fila:not(.cab)', rb).forEach((f, i) => A.push({ h: `<div class="d-rb" style="--n:${n}">${i ? '' : `<div class="d-rb-f cab">${cab.innerHTML}</div>`}<div class="d-rb-f">${f.innerHTML}</div></div>` }));
      A.push(h('Devolución para el estudiante'), { h: '<div class="d-renglones" style="--n:4"></div>' }); doc.ancho = true; }

    if (fam === 'quiz' || fam === 'practica') { const r = FM.reg[$('[data-reg]', card)?.dataset.reg], ps = r?.ps || [];
      dato('Preguntas', String(ps.length)); if (meta[1]) dato(fam === 'quiz' ? 'Formato' : 'Dificultad', meta[1]); if (fam === 'practica') doc.clase = tipoTxt;
      A.push({ h: '<div class="d-nombre"><span>Nombre y apellido</span><span>Fecha</span></div>' }, ...ps.map(preg), { salto: true, ...h('Respuestas y devolución') }, { h: `<p class="d-obj">${fam === 'quiz' ? 'Esta hoja es para quien corrige. No se entrega con el quiz.' : 'Miralas recién cuando termines de responder.'}</p>` }, ...ps.map(resp)); }

    if (fam === 'repaso') { meta.forEach((m, i) => dato(['Sesiones', 'Horario', 'Evaluación'][i] || 'Dato', m.replace(/^Evaluación: /, '')));
      A.push({ h: '<p class="d-obj">Marcá cada sesión cuando la termines. Si un día no llegás, pasala al siguiente sin saltear el simulacro final.</p>' });
      $$('.rp > li', c).forEach((li) => A.push({ h: `<div class="d-ses"><i class="d-caja"></i><b>${$('b', li).textContent}</b><span>${$('.num', li).textContent}</span><div>${$('div', li).innerHTML}</div></div>` })); }

    if (fam === 'esquema') { const e = $('.esq', c), tipo = e.dataset.tipo, tema = e.dataset.tema, ley = FM.esquemaLeyenda(tipo, tema); doc.clase = FM.ESQUEMAS[tipo]; dato('Tipo', FM.ESQUEMAS[tipo]); dato('Partes', String(ley.partes.length));
      A.push({ h: `<figure class="d-fig">${FM.esquemaEstatico(tipo, tema)}</figure>` }, h('Qué dice cada parte'));
      ley.partes.forEach((p) => A.push({ h: `<div class="d-ley"><b>${p.n}</b><div><p><strong>${esc(p.l)}</strong>${p.cuando ? ` <em>${esc(p.cuando)}</em>` : ''}</p><p>${esc(p.exp)}</p>${p.ej ? `<p class="d-ley-ej"><b>Ejemplo</b> ${esc(p.ej)}</p>` : ''}</div></div>` }));
      if (ley.rel.length) { A.push(h('Cómo se relacionan')); ley.rel.forEach((r) => A.push({ h: `<div class="d-ley rel"><b>${r.n}</b><div><p><strong>${esc(r.de)}</strong> <em>${esc(r.l)}</em> <strong>${esc(r.a)}</strong></p><p>${esc(r.exp)}</p></div></div>` })); }
      const fs = [...new Set(ley.partes.map((p) => p.f).filter(Boolean))]; if (fs.length) A.push(blo('fuente', fs.map((f) => `<p>${esc(f)}</p>`).join(''))); }

    doc.num = String(++nDoc).padStart(2, '0'); return doc; };

  /* ---------- Hojas ---------- */
  const curvas = '<svg class="hoja-topo" viewBox="0 0 400 120" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="1.2"><path d="M180 130c20-50 70-40 90-70s60-50 140-40"/><path d="M210 130c18-36 60-32 82-58s52-40 118-32"/><path d="M244 130c14-24 46-24 66-44s46-30 100-24"/><path d="M282 130c10-14 30-16 46-28s40-20 82-16"/><path d="M324 130c8-8 18-8 30-14s28-10 56-8"/></g></svg>';
  const hoja = (doc, n, prieta) => { const el = document.createElement('article'); el.className = `hoja ac-${doc.acento}${doc.margen ? ' con-margen' : ''}${doc.ancho ? ' apaisable' : ''}${prieta ? ' prieta' : ''}`; el.setAttribute('aria-label', `Hoja ${n}`);
    el.innerHTML = `<img class="hoja-agua" src="${FM.img('foxmind-trazo.webp')}" alt="" aria-hidden="true">
      ${n === 1 ? `<header class="hoja-cab"><div class="hoja-franja">${curvas}<img src="${FM.img('wordmark-crema.svg')}" alt="FoxMind"><span>${esc(doc.clase)} · N.º ${doc.num}</span></div>
          <div class="hoja-tit"><p class="hoja-ruta">${doc.ruta.map(esc).join('<i>›</i>')}</p><h1>${esc(doc.titulo)}</h1>${doc.bajada ? `<p class="hoja-baj">${esc(doc.bajada)}</p>` : ''}
          <dl class="hoja-datos">${doc.datos.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></header>`
        : `<header class="hoja-cab2"><span>${esc(doc.clase)} · N.º ${doc.num}</span><strong>${esc(doc.titulo)}</strong></header>`}
      <div class="hoja-cuerpo"></div>
      <footer class="hoja-pie"><img src="${FM.img('foxy-mark-128.webp')}" alt=""><span class="hoja-pie-t">${esc(doc.titulo)}</span><span>FoxMind</span><span class="hoja-pie-n"></span></footer>`;
    return el; };
  const atomo = (a) => { const d = document.createElement('div'); d.className = `at${a.t ? ' es-h' : ''}${a.nota ? ' con-nota' : ''}`; d.innerHTML = a.h + (a.nota ? `<aside class="d-nota"><strong>${esc(a.nota.t)}</strong>${esc(a.nota.x)}</aside>` : ''); return d; };
  /* Reparte los bloques en hojas A4. Un bloque no se parte y un título nunca queda solo al pie. */
  const repartir = (doc, prieta) => { const banco = document.createElement('div'); banco.className = 'hoja-banco'; document.body.append(banco);
    const hojas = []; let cuerpo, cortados = 0; const nueva = () => { const hj = hoja(doc, hojas.length + 1, prieta); banco.append(hj); hojas.push(hj); cuerpo = $('.hoja-cuerpo', hj); };
    const sobra = () => cuerpo.scrollHeight > cuerpo.clientHeight + 1;
    nueva();
    doc.atomos.forEach((a) => { const el = atomo(a); if (a.salto && cuerpo.children.length) nueva(); cuerpo.append(el);
      if (!sobra()) return; const prev = el.previousElementSibling, lleva = prev?.classList.contains('es-h') ? prev : null;
      if (cuerpo.children.length === 1 || (lleva && cuerpo.children.length === 2)) { cortados++; return; }
      el.remove(); lleva?.remove(); nueva(); if (lleva) cuerpo.append(lleva); cuerpo.append(el); if (sobra()) cortados++; });
    hojas.forEach((hj, i) => { $('.hoja-pie-n', hj).textContent = `Hoja ${i + 1} de ${hojas.length}`; });
    const ult = cuerpo, resto = [...ult.children].reduce((s, x) => s + x.offsetHeight, 0) / ult.clientHeight;
    banco.remove(); return { hojas, cortados, resto }; };
  /* Si la última hoja queda casi vacía, se aprieta un poco el espaciado para ahorrarla. */
  FM.paginar = (doc) => { const a = repartir(doc, false); if (a.hojas.length < 2 || a.resto > .16) return a;
    const b = repartir(doc, true); return b.hojas.length < a.hojas.length && b.cortados <= a.cortados ? b : a; };
  const listas = () => (document.fonts ? Promise.all([document.fonts.load('16px Literata'), document.fonts.load('italic 16px Literata'), document.fonts.load('800 16px Nunito')]).catch(() => {}) : Promise.resolve());

  /* ---------- Vista previa e impresión ---------- */
  const aImprimir = (hojas) => { let z = $('#imprimir'); if (!z) { z = document.createElement('div'); z.id = 'imprimir'; document.body.append(z); } z.replaceChildren(...hojas.map((x) => x.cloneNode(true))); };
  const escala = (mesa) => { const z = Math.min(1, (mesa.clientWidth - 24) / 794); mesa.style.setProperty('--z', z > 0 ? z : 1); };
  const poner = async (mesa, doc) => { await listas(); const { hojas, cortados } = FM.paginar(doc); mesa.replaceChildren(...hojas); mesa.dataset.hojas = hojas.length; mesa.dataset.cortados = cortados; escala(mesa); aImprimir(hojas); return hojas.length; };
  FM.pdf = async (card) => { const doc = FM.docDe(card); if (!doc) return FM.toast({ title: 'Descargamos el PDF', text: 'En la maqueta no se guarda ningún archivo.' });
    const capa = FM.dialog({ title: 'Así queda el PDF', sub: `${esc(doc.clase)} · armando las hojas…`, size: 'muy', cls: 'pdfv', onClose: () => $('#imprimir')?.replaceChildren(), body: `<div class="pdf-mesa" tabindex="0" aria-label="Hojas del documento"><p class="tenue pdf-arma">${icon('file', 's')}Armando las hojas…</p></div>`,
      footer: `<span class="izq tenue">${icon('info', 's')}Tamaño A4. Lo que cambiaste en pantalla ya está en la hoja.</span><button class="btn igual" data-act="pdf-imprimir">${icon('file', 's')}Imprimir</button><button class="btn primario igual" data-act="pdf-bajar" data-t="${esc(doc.titulo)}">${icon('download', 's')}Descargar PDF</button>` });
    const n = await poner($('.pdf-mesa', capa.caja), doc); const sub = $('.sub, header p', capa.caja); if (sub) sub.textContent = `${doc.clase} · ${n} ${n === 1 ? 'hoja' : 'hojas'} A4`; };
  window.addEventListener('resize', () => $$('.pdf-mesa').forEach(escala));
  /* Al salir de una hoja suelta no queda nada preparado para imprimir. */
  window.addEventListener('hashchange', () => { if (!/^#\/hoja\//.test(location.hash)) $('#imprimir')?.replaceChildren(); });
  Object.assign(FM.actions, {
    'pdf-imprimir': () => window.print(),
    'pdf-bajar': (b) => FM.toast({ title: `Descargamos «${b.dataset.t}.pdf»`, text: 'En la maqueta no se guarda ningún archivo. «Imprimir» sí abre el diálogo real, con «Guardar como PDF».' }),
    'doc-ver': (b) => { const m = FM.muestras.find((x) => x.id === b.dataset.id), t = document.createElement('div'); t.innerHTML = m.html(); FM.pdf(t.firstElementChild); },
  });

  /* ---------- Muestrario: todos los documentos en un lugar ---------- */
  FM.muestras = [];
  const tarjeta = (m) => `<button class="doc-t" data-act="doc-ver" data-id="${m.id}"><span class="doc-mini ac-${FAM[m.fam][1]}"><i></i><b></b><b></b><b class="c"></b></span><span><strong>${m.nombre}</strong><small>${m.desc}</small></span></button>`;
  FM.ruta('/documentos', () => { const g = (t, f) => { const ms = FM.muestras.filter(f); return ms.length ? `<section class="pila"><h2 class="tit-sec">${t}</h2><div class="doc-g">${ms.map(tarjeta).join('')}</div></section>` : ''; };
    return { nav: '', titulo: 'Documentos en PDF', html: `<div class="pagina"><div class="cab"><div><h1>Documentos en PDF</h1><p class="sub">Así salen de FoxMind cuando se descargan o se imprimen. Todos comparten cabecera, tipografías, bloques y pie; cambia el acento según el tipo.</p></div></div>
      ${g('Para la clase', (m) => /plan|rubrica|quiz/.test(m.fam))}${g('Para leer y estudiar', (m) => /apunte|repaso|practica/.test(m.fam))}${g('Esquemas', (m) => m.fam === 'esquema')}
      <div class="pozo"><h4>Cómo llegar desde el producto</h4><p class="tenue" style="margin-top:4px">En Foxy AI o en una carpeta de Mi estudio, cada resultado tiene el botón «PDF». Abre esta misma vista previa con lo que configuraste.</p></div></div>` }; });
  /* Una hoja sola, sin ventana: sirve para imprimirla directo. */
  FM.ruta('/hoja/([\\w-]+)', (id) => { const m = FM.muestras.find((x) => x.id === id); if (!m) return { nav: '', html: '<div class="pagina"><p>No encontramos ese documento.</p></div>' };
    setTimeout(() => { const mesa = $('#hoja-sola'); if (!mesa) return; const t = document.createElement('div'); t.innerHTML = m.html(); poner(mesa, FM.docDe(t.firstElementChild)).then(() => { document.documentElement.dataset.hojas = mesa.dataset.hojas; }); }, 0);
    return { nav: '', titulo: m.nombre, html: `<div class="pagina">${FM.volver('#/documentos', 'Documentos en PDF')}<div class="pdf-mesa suelta" id="hoja-sola"></div></div>` }; });
})();
