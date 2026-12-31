/* Resolver: una pregunta por vez a la izquierda y la misma hoja que se armó en la ventana, llenándose a la derecha.
   Con «Después de cada una» se confirma y se ve el porqué; con «Al terminar» se responde todo y se revisa antes de cerrar. */
(() => {
  const FH = window.FH; const { icon, esc, $, $$ } = FH;
  const intento = (r) => (r.it ||= { i: 0, r: Array(r.v.cantidad).fill(null), porque: {}, duda: new Set(), ok: new Set() });
  const uno = (r) => r.uni[0] === 'ejercicio' ? 'uno' : 'una';
  const lleno = (q, x) => q.o.length ? !!x?.length : !!String(x || '').trim();
  FH.respondidas = (r) => { const it = intento(r); return r.qs.filter((q, i) => r.v.corr === 'momento' ? it.ok.has(i) : lleno(q, it.r[i])).length; };
  const NIVEL = { bien: ['Correcta', 'Logrado'], parcial: ['Parcialmente correcta', 'Parcial'], mal: ['Para repasar', 'Para revisar'] };
  FH.nivel = (q, e) => NIVEL[e][q.o.length ? 0 : 1];

  /* Cómo se ve cada casillero de la hoja mientras se resuelve. */
  const estados = (r) => { const it = intento(r); return r.qs.map((q, i) => [i === it.i ? 'aca' : '', it.ok.has(i) && q.o.length ? FH.corregir(q, it.r[i]) : lleno(q, it.r[i]) ? 'res' : '', it.duda.has(i) ? 'duda' : ''].join(' ').trim()); };
  const dice = (r, i) => { const it = intento(r), q = r.qs[i]; return `${FH.mayus(r.uni[0])} ${i + 1}, ${it.ok.has(i) && q.o.length ? FH.nivel(q, FH.corregir(q, it.r[i])).toLowerCase() : lleno(q, it.r[i]) ? 'respondida' : 'sin responder'}${it.duda.has(i) ? ', no estás seguro' : ''}`; };
  const boton = (r) => (i, cls, dentro) => `<button type="button" class="${cls}" data-q="${i}" aria-label="${dice(r, i)}"${i === intento(r).i ? ' aria-current="step"' : ''}>${dentro}</button>`;
  const hoja = (r) => `<div class="papel"><div class="franja"><span>FoxMind</span><span>${FH.H[r.id].corto}</span></div>${FH.hojaPreguntas(r.qs.length, (i) => r.qs[i].tipo, { estados: estados(r), boton: boton(r), r: intento(r).r })}</div>`;
  const tira = (r) => { const es = estados(r); return r.qs.map((_, i) => boton(r)(i, `n-q ${es[i]}`, `<b>${/bien/.test(es[i]) ? icon('check', 's') : i + 1}</b>`)).join(''); };

  const devolucion = (q, x) => { const e = FH.corregir(q, x), si = q.o.filter((_, i) => x.includes(i)), buenas = q.o.filter((o) => o[1]);
    const t = { bien: 'Bien.', parcial: 'Vas bien, pero falta marcar otra.', mal: 'Todavía no.' }[e];
    return `<div class="dev ${e}" role="status"><i>${icon(e === 'bien' ? 'check' : 'bulb')}</i><div><b>${t}</b>${(e === 'mal' ? si.filter((o) => !o[1]) : si).map((o) => `<p>${q.tipo === 'multiple' ? `<strong>${o[0]}:</strong> ` : ''}${o[2]}</p>`).join('')}${e === 'bien' ? '' : `<p><strong>${buenas.length > 1 ? 'Las correctas son' : 'La correcta es'} ${FH.lista(buenas.map((o) => o[0]))}.</strong>${q.tipo === 'vf' ? '' : ` ${buenas.filter((o) => e === 'mal' || !si.includes(o)).map((o) => o[2]).join(' ')}`}</p>`}</div></div>`; };
  function pregunta(r) {
    const it = intento(r), i = it.i, q = r.qs[i], x = it.r[i], ya = it.ok.has(i), multi = q.tipo === 'multiple';
    const pide = { unica: 'Elegí una.', multiple: 'Puede haber más de una correcta.', vf: 'Elegí una y contá por qué.', corto: 'Con un par de líneas alcanza.', largo: 'Escribí todos tus pasos.' }[q.tipo];
    const cuerpo = q.o.length ? `<div class="resp r-${q.tipo}">${q.o.map((o, j) => { const on = !!x?.includes(j), cls = ya ? (o[1] ? 'bien' : on ? 'mal' : 'fuera') : ''; return `<label class="rta ${cls}"><input type="${multi ? 'checkbox' : 'radio'}" name="rta" value="${j}"${on ? ' checked' : ''}${ya ? ' disabled' : ''}><i aria-hidden="true">${ya && o[1] ? icon('check', 's') : q.tipo === 'vf' ? o[0][0] : 'ABCD'[j]}</i><span>${o[0]}</span>${ya && o[1] ? '<small>Correcta</small>' : ''}</label>`; }).join('')}</div>
      ${q.tipo === 'vf' ? `<label class="txt"><span>¿Por qué?</span><textarea name="porque" rows="2" maxlength="5000" placeholder="Contalo con tus palabras"${ya ? ' disabled' : ''}>${esc(it.porque[i] || '')}</textarea></label>` : ''}`
      : `<label class="txt"><span class="sr">Tu respuesta</span><textarea name="rta" rows="${q.tipo === 'largo' ? 7 : 4}" maxlength="5000" placeholder="Escribí acá tu respuesta"${ya ? ' disabled' : ''}>${esc(x || '')}</textarea></label>`;
    return `<fieldset class="preg"><legend><small>${FH.mayus(r.uni[0])} ${i + 1} de ${r.qs.length}. ${FH.TIPOS[q.tipo]}</small><b>${q.q}</b><span>${pide}</span></legend>${cuerpo}
      <label class="duda"><input type="checkbox" name="duda"${it.duda.has(i) ? ' checked' : ''}${ya ? ' disabled' : ''}><i aria-hidden="true">${icon('check', 's')}</i><span>No estoy seguro</span></label>
      ${ya ? (q.o.length ? devolucion(q, x) : `<div class="dev espera" role="status"><i>${icon('check')}</i><div><b>Tu respuesta quedó guardada.</b><p>Foxy la lee cuando terminás, junto con el resto.</p></div></div>`) : ''}<p class="falta" hidden></p></fieldset>`;
  }
  function revision(r) {
    const it = intento(r), faltan = r.qs.map((q, i) => [q, i]).filter(([q, i]) => !lleno(q, it.r[i])).map(([, i]) => i), dudas = [...it.duda].sort((a, b) => a - b), bs = (xs) => `<div class="chips-q">${xs.map((i) => `<button type="button" class="b chico" data-q="${i}">${FH.mayus(r.uni[0])} ${i + 1}</button>`).join('')}</div>`;
    return `<div class="preg revisar"><h3 tabindex="-1">${faltan.length ? `Te ${faltan.length === 1 ? `falta ${uno(r)}` : `faltan ${faltan.length}`}` : 'Respondiste todo'}</h3>${faltan.length ? `<p>Para terminar tenés que responder ${uno(r) === 'una' ? 'todas' : 'todos'}.</p>${bs(faltan)}` : `<p>Si querés, volvé a mirar algo antes de terminar.</p>`}
      ${dudas.length ? `<h4>No estabas seguro en</h4>${bs(dudas)}` : ''}</div>`;
  }
  const hayTexto = (r) => r.qs.some((q) => !q.o.length || q.tipo === 'vf');
  function pie(r) {
    const it = intento(r), n = r.qs.length, momento = r.v.corr === 'momento', fin = it.i === n, listo = momento ? it.ok.size === n : fin;
    const t = listo || (momento && it.ok.has(it.i) && it.ok.size === n) ? 'Ver cómo me fue' : momento ? (it.ok.has(it.i) ? `Siguiente ${r.uni[0]}` : 'Confirmar respuesta') : it.i === n - 1 ? 'Revisar todo' : `Siguiente ${r.uni[0]}`;
    return `<p>${listo && hayTexto(r) ? 'Foxy lee lo que escribiste. Usa saldo de IA.' : 'Se guarda solo. Podés cerrar y seguir después.'}</p>${it.i ? '<button type="button" class="b chico" data-r="atras">Atrás</button>' : '<button type="button" class="b chico" data-acc="cerrar">Seguir después</button>'}<button class="b fuerte">${t}</button>`;
  }
  const cuenta = (r) => { const n = r.qs.length, k = FH.respondidas(r), d = intento(r).duda.size; return `<p><b>${k ? `Respondiste ${k} de ${n}` : `Todavía no respondiste ${uno(r) === 'una' ? 'ninguna' : 'ninguno'}`}.</b></p>${d ? `<p>${d === 1 ? `En ${uno(r)} no estás` : `En ${d} no estás`} seguro.</p>` : ''}`; };
  let actual = null;
  function pintar(foco) {
    const r = actual, it = intento(r), f = $('#ventana form'); $('.zona-q', f).innerHTML = it.i === r.qs.length ? revision(r) : pregunta(r); $('.zona-q', f).scrollTop = 0; costado(); $('.v-pie', f).innerHTML = pie(r); $$('textarea', f).forEach(FH.crecer);
    if (foco) $(foco, f)?.focus({ preventScroll: true });
    $('.tira [aria-current]', f)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function costado() { const f = $('#ventana form'), a = document.activeElement?.closest?.('.q, .n-q')?.dataset.q; $('[data-zona="hoja"]', f).innerHTML = hoja(actual); $('.mesa-pie', f).innerHTML = cuenta(actual); $('.tira', f).innerHTML = tira(actual); if (a) $$(`[data-q="${a}"]`, f).find((x) => x.offsetParent)?.focus({ preventScroll: true }); }
  FH.resolver = (r) => {
    actual = r; r.uni = FH.unidad(r.id); const it = intento(r), h = FH.H[r.id], v = $('#ventana'); if (it.i > r.qs.length) it.i = 0;
    v.innerHTML = `<form class="v resolver tono-${h.tono}" novalidate data-n="${r.n}"><header class="v-cab"><i class="sello">${icon(h.ic, 'l')}</i><div><h2 id="v-titulo" tabindex="-1">${h.corto}</h2><p>${esc(r.titulo)}</p></div><button type="button" class="cerrar" data-acc="cerrar" aria-label="Guardar y cerrar">${icon('close')}</button></header>
      <nav class="tira" aria-label="${FH.mayus(r.uni[1])}"></nav><div class="v-cuerpo"><div class="zona-q"></div><aside class="mesa" aria-label="Tu hoja"><h3>Tu hoja</h3><div class="mesa-hojas" data-zona="hoja"></div><div class="mesa-pie"></div></aside></div><footer class="v-pie"></footer></form>`;
    if (!v.open) v.showModal(); pintar('#v-titulo');
  };
  const irA = (i, dir = 1) => { intento(actual).i = i; pintar(); const z = $('.preg'); $('legend b, h3', z)?.setAttribute('tabindex', -1); $('legend b, h3', z)?.focus({ preventScroll: true }); if (FH.anima()) z.animate([{ opacity: 0, transform: `translateX(${dir * 34}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); };

  FH.practica = {
    clic(b) { const it = intento(actual), d = b.dataset; if (d.q) return irA(+d.q, +d.q >= it.i ? 1 : -1); if (d.r === 'atras') return irA(it.i - 1, -1); },
    cambio(x) {
      const it = intento(actual), i = it.i; $('.preg .falta')?.setAttribute('hidden', '');
      if (x.name === 'duda') it.duda[x.checked ? 'add' : 'delete'](i); else if (x.name === 'porque') it.porque[i] = x.value; else it.r[i] = x.tagName === 'TEXTAREA' ? x.value : $$('[name="rta"]:checked').map((y) => +y.value);
      costado(); if (x.tagName !== 'TEXTAREA' && FH.anima()) $$('.mesa .q.aca').forEach((y) => y.animate([{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,1.5,.5,1)' }));
    },
    enviar() {
      const r = actual, it = intento(r), n = r.qs.length, i = it.i, q = r.qs[i], falta = (t) => { const p = $('.preg .falta'); p.textContent = t; p.hidden = false; $('.preg :is(input, textarea)').focus(); };
      if (r.v.corr === 'momento') {
        if (it.ok.size === n) return terminar(r);
        if (!it.ok.has(i)) { if (!lleno(q, it.r[i])) return falta(q.o.length ? 'Elegí una respuesta para confirmar.' : 'Escribí tu respuesta para confirmar.'); it.ok.add(i); pintar('.v-pie .fuerte'); const d = $('.dev'); d.scrollIntoView({ block: 'nearest' }); if (FH.anima()) { d.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); } return; }
        const sig = [...r.qs.keys()].map((k) => (i + 1 + k) % n).find((k) => !it.ok.has(k)); return irA(sig, sig > i ? 1 : -1);
      }
      if (i < n) return irA(i + 1);
      const f = r.qs.findIndex((x, k) => !lleno(x, it.r[k])); if (f >= 0) { FH.aviso(`Te falta responder ${uno(r) === 'una' ? 'la' : 'el'} ${f + 1}.`); return irA(f, -1); }
      return terminar(r);
    },
  };
  function cerrarIntento(r) {
    const it = r.it;
    const es = r.qs.map((q, i) => FH.corregir(q, it.r[i])), val = { bien: 1, parcial: .5, mal: 0 }, antes = {}, despues = {};
    r.v.temas.forEach((t) => { const n = FH.tema(t), ks = r.qs.map((q, i) => i).filter((i) => r.qs[i].tema === n); if (!ks.length) return; antes[t] = FH.estado(t); despues[t] = FH.estadoNuevo(antes[t], ks.reduce((s, i) => s + val[es[i]] * (es[i] === 'bien' && it.duda.has(i) ? .75 : 1), 0) / ks.length, ks.length); FH.C.estado[t] = despues[t]; });
    const flojas = es.some((e) => e !== 'bien'); r.fin = { es, r: it.r, porque: it.porque, duda: it.duda, antes, despues, ver: flojas ? 'repasar' : 'todas' }; r.it = null; r.leyendo = false;
  }
  FH.finDeEjemplo = (r) => { cerrarIntento(r); FH.informar(r); };
  async function terminar(r) {
    const it = intento(r), f = $('#ventana form'), h = FH.H[r.id];
    r.leyendo = true; if (hayTexto(r)) { $('.zona-q', f).innerHTML = `<div class="v-centro"><img src="${FH.IMG}foxy-libros.webp" alt=""><h3 tabindex="-1" role="status">Foxy está leyendo lo que escribiste</h3><p>Tus respuestas ya están guardadas.</p></div>`; $('.v-pie', f).innerHTML = '<p>Podés cerrar: el informe va a quedar en el chat.</p>'; $('.tira', f).inert = $('.mesa', f).inert = true; $('.zona-q h3', f).focus(); await new Promise((ok) => setTimeout(ok, FH.espera(1700))); FH.gastar(1); }
    cerrarIntento(r);
    const abierta = $('#ventana').open && f.isConnected, p = abierta && $('.mesa .papel', f), q = p && p.offsetParent && p.getBoundingClientRect(), nodo = q && p.cloneNode(true); if (nodo) nodo.style.fontSize = getComputedStyle($('.mesa-hojas', f)).fontSize;
    if (abierta) FH.cerrar(); FH.informar(r, nodo && { id: r.id, nodo }, q); FH.decir(`${h.corto}: el informe está listo.`);
  }
})();
