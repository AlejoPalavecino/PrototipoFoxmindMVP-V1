/* Tres direcciones visuales de «Planificar una clase». Comparten el mismo pedido, así se comparan lado a lado.
   #a aula de Foxy · #b línea de tiempo · #c sendero */
(() => {
  const FH = window.FH; const { icon, esc, $, $$, IMG } = FH; const A = FH.aula('a3a');
  const S = { temas: ['1.1'], u: 1, grupo: 'bien', momento: 'presentar', dur: 80, t: FH.tiempos(80, 'presentar'), modo: 'parejas', trae: ['ficha', 'ticket'], fuentes: ['m2', 'm3', 'm5'], paso: 0 };
  const O = {
    grupo: [['cuesta', 'Le está costando'], ['bien', 'Viene bien'], ['adelante', 'Va adelantado']],
    momento: [['presentar', 'Presentarlo'], ['practicar', 'Practicarlo'], ['repasar', 'Repasarlo'], ['cerrar', 'Cerrarlo']],
    modo: [['solo', 'Individual'], ['parejas', 'En parejas'], ['grupos', 'En grupos']],
    trae: [['ficha', 'Ficha del alumno'], ['ticket', 'Ticket de salida'], ['puesta', 'Puesta en común'], ['adaptacion', 'Apoyo para quien se traba']],
  };
  const DUR = [40, 60, 80, 120], mats = A.materiales, nombres = () => FH.lista(S.temas.map((t) => FH.tema(A, t))) || 'Elegí un tema';
  const b = (cls, acc, on, html, extra = '') => `<button type="button" class="${cls}" data-a="${acc}"${on === null ? '' : ` aria-pressed="${on}"`} ${extra}>${html}</button>`;
  const una = (k, cls, dib = () => '') => O[k].map(([v, t]) => b(cls, `${k}=${v}`, S[k] === v, `${dib(v)}<span>${t}</span>`)).join('');
  const varias = (cls, dib = () => '', ks) => O.trae.filter(([v]) => !ks || ks.includes(v)).map(([v, t]) => b(cls, `trae+${v}`, S.trae.includes(v), `${dib(v)}<span>${t}</span>`)).join('');
  const temas = (cls) => A.plan[S.u][1].map((n, i) => { const id = `${S.u}.${i}`; return b(cls, `temas+${id}`, S.temas.includes(id), `<i aria-hidden="true">${icon('check', 's')}</i><span>${n}</span>${id === A.actual ? '<em>Están acá</em>' : ''}`); }).join('');
  const unidad = (cls) => `<div class="${cls}">${b('ir', 'u-', null, icon('chevL'), `aria-label="Unidad anterior"${S.u ? '' : ' disabled'}`)}<p><small>Unidad ${S.u + 1} de ${A.plan.length}</small><b>${A.plan[S.u][0]}</b></p>${b('ir', 'u+', null, icon('chevR'), `aria-label="Unidad siguiente"${S.u < A.plan.length - 1 ? '' : ' disabled'}`)}</div>`;
  const gente = (v) => `<span class="gente" aria-hidden="true">${{ solo: '<i></i>', parejas: '<i></i><i></i>', grupos: '<i></i><i></i><i></i><i></i>' }[v]}</span>`;

  /* ---------- A. El aula de Foxy ---------- */
  const lomos = ['#B8420A', '#1D6B57', '#1B3A52', '', '#7A4F00', '#54358F'];
  const dirA = () => `<section class="A">
    <header><h1>Planificar una clase</h1><p>Matemática 3.° A</p>${b('cerrar', 'cerrar', null, icon('close'), 'aria-label="Cerrar"')}</header>
    <div class="A-pared">
      <div class="A-cuaderno"><div class="A-hoja">
        <h2>¿Qué vas a dar?</h2>${unidad('A-unidad')}<div class="A-temas">${temas('A-tema')}</div>
        <h2>¿Cómo viene el grupo?</h2><div class="A-tres">${una('grupo', 'arc')}</div>
        <h2>¿Cuánto dura?</h2><div class="A-cuatro">${DUR.map((d) => b('arc', `dur=${d}`, S.dur === d, `<span>${d} min</span>`)).join('')}</div>
        <h2>¿Cómo trabajan?</h2><div class="A-tres">${una('modo', 'arc alto', gente)}</div>
      </div></div>
      <div class="A-frente">
        <div class="A-pizarra"><div class="A-verde" aria-live="polite"><p class="tiza-t">${esc(nombres())}</p>
          <ol>${['Inicio', 'Desarrollo', 'Cierre'].map((n, i) => `<li style="flex:${Math.max(S.t[i], S.dur * .17)}"><b>${S.t[i]}'</b><span>${n}</span></li>`).join('')}</ol>
          <p class="tiza-p">${S.trae.length ? `Te llevás: ${FH.lista(O.trae.filter(([v]) => S.trae.includes(v)).map(([, t]) => t.toLowerCase()))}.` : 'Sólo el plan, sin materiales.'}</p></div></div>
        <img class="A-foxy" src="${IMG}foxy-pensando.webp" alt="">
        <div class="A-abajo"><h2>¿Qué te deja listo?</h2><div class="A-dos">${varias('papelito')}</div></div>
      </div>
    </div>
    <div class="A-estante"><h2>Los libros que lee Foxy<small>Tocá uno para sacarlo o sumarlo</small></h2><div class="A-libros">${mats.map((m, i) => b(`libro${m.ilegible ? ' roto' : ''}`, `fuentes+${m.id}`, S.fuentes.includes(m.id), `<b>${m.nombre}</b><small>${m.ilegible ? 'No se puede leer' : `${m.tipo}, ${m.largo}`}</small>`, `style="--l:${lomos[i] || '#68707C'}"${m.ilegible ? ' disabled' : ''}`)).join('')}</div>
      <div class="A-pie">${b('arc fuerte', 'armar', null, 'Armar el plan')}</div></div></section>`;

  /* ---------- B. La clase es la línea de tiempo ---------- */
  const inicio = { presentar: 'Un problema para entrar al tema', practicar: 'Un ejercicio de la clase anterior', repasar: 'Dos resoluciones: ¿cuál está bien?', cerrar: 'Qué sé hacer y qué me cuesta' };
  const pieza = (v, d) => b('pieza', `trae+${v}`, S.trae.includes(v), `<i aria-hidden="true">${icon(S.trae.includes(v) ? 'check' : 'plus')}</i><span><b>${O.trae.find((x) => x[0] === v)[1]}</b><small>${d}</small></span>`);
  const dirB = () => `<section class="B">
    <header><p>Plan de clase para Matemática 3.° A</p>${b('cerrar', 'cerrar', null, icon('close'), 'aria-label="Cerrar"')}</header>
    <div class="B-tit"><h1>${esc(nombres())}</h1></div>
    <div class="B-temas">${unidad('B-unidad')}<div>${temas('B-tema')}</div></div>
    <div class="B-dur"><h2>Dura</h2>${DUR.map((d) => b('B-n', `dur=${d}`, S.dur === d, `${d}<small>min</small>`)).join('')}<p>Arrastrá los bordes para repartir el tiempo</p></div>
    <div class="B-barra">${[0, 1, 2].map((i) => `<div class="tr t${i}" style="flex-grow:${S.t[i]}"><b>${S.t[i]}</b><span>min</span></div>${i < 2 ? `<div class="tirador" role="slider" tabindex="0" data-tira="${i}" aria-label="${i ? 'Fin del desarrollo' : 'Fin del inicio'}" aria-valuemin="5" aria-valuemax="${S.dur - 5}" aria-valuenow="${i ? S.t[0] + S.t[1] : S.t[0]}" aria-valuetext="Minuto ${i ? S.t[0] + S.t[1] : S.t[0]}"><i></i></div>` : ''}`).join('')}</div>
    <div class="B-cols">
      <div class="t0"><h2>Inicio</h2><p>${inicio[S.momento]}</p><h3>Con este tema, hoy querés</h3><div class="B-dos">${una('momento', 'pil')}</div></div>
      <div class="t1"><h2>Desarrollo</h2><p>Resuelven por dos caminos y comparan</p><h3>Trabajan</h3><div class="B-tres">${una('modo', 'pil')}</div>${pieza('ficha', 'Cuatro consignas para imprimir')}${pieza('puesta', 'Preguntas y respuestas esperadas')}</div>
      <div class="t2"><h2>Cierre</h2><p>Comprobás qué se llevan</p><h3>El grupo</h3><div class="B-tres">${una('grupo', 'pil')}</div>${pieza('ticket', 'Dos preguntas para la puerta')}${pieza('adaptacion', 'Otra forma de entrar al tema')}</div>
    </div>
    <div class="B-fuentes"><h2>Se apoya en</h2><div>${mats.map((m) => b('B-f', `fuentes+${m.id}`, S.fuentes.includes(m.id), `${icon(S.fuentes.includes(m.id) ? 'check' : 'plus', 's')}<span>${m.nombre}${m.ilegible ? '<small>No se puede leer</small>' : ''}</span>`, m.ilegible ? 'disabled' : '')).join('')}</div></div>
    <footer><p>Se apoya en ${FH.plural(S.fuentes.length, 'material tuyo', 'materiales tuyos')}. Usa saldo de IA: te queda el 62 % de este mes.</p>${b('B-ok', 'armar', null, 'Armar el plan')}</footer></section>`;

  /* ---------- C. El sendero ---------- */
  const paradas = [['Tema', '¿Qué tema vas a dar?', 'foxy-warm'], ['Grupo', '¿Cómo viene tu grupo?', 'foxy-pensando'], ['Tiempo', '¿Cuánto tiempo tenés?', 'foxy-celu'], ['Fuentes', '¿Qué leo antes de empezar?', 'foxy-libros'], ['Para llevar', '¿Qué te dejo listo?', 'foxy-pizarron']];
  const cuerpoC = [
    () => `${unidad('C-unidad')}<div class="C-temas">${temas('C-op')}</div>`,
    () => `<div class="C-tres">${una('grupo', 'C-gr', (v) => `<span class="cerros g-${v}" aria-hidden="true"><i></i><i></i><i></i></span>`)}</div><h3>¿Y cómo van a trabajar?</h3><div class="C-tres">${una('modo', 'C-gr', gente)}</div>`,
    () => `<div class="C-cuatro">${DUR.map((d) => b('C-gr', `dur=${d}`, S.dur === d, `<strong>${d}</strong><span>minutos</span>`)).join('')}</div><div class="C-rep">${['Inicio', 'Desarrollo', 'Cierre'].map((n, i) => `<p style="flex:${Math.max(S.t[i], S.dur * .2)}"><b>${S.t[i]} min</b>${n}</p>`).join('')}</div>`,
    () => `<div class="C-fu">${mats.map((m) => b('C-op', `fuentes+${m.id}`, S.fuentes.includes(m.id), `<i aria-hidden="true">${icon('check', 's')}</i><span>${m.nombre}<small>${m.ilegible || `${m.tipo}, ${m.largo}`}</small></span>`, m.ilegible ? 'disabled' : '')).join('')}</div>`,
    () => `<div class="C-dos">${varias('C-op', () => `<i aria-hidden="true">${icon('check', 's')}</i>`)}</div><p class="C-res">Una clase de <b>${S.dur} minutos</b> sobre <b>${esc(nombres().toLowerCase())}</b>, ${O.modo.find((x) => x[0] === S.modo)[1].toLowerCase()}, con ${FH.plural(S.fuentes.length, 'material tuyo', 'materiales tuyos')}.</p>`,
  ];
  const dirC = () => `<section class="C"><svg class="C-valle" viewBox="0 0 1440 520" preserveAspectRatio="none" aria-hidden="true"><path fill="#1F4A55" d="M0 190C240 60 420 230 700 130s470-80 740 60v330H0z"/><path fill="#1D6B57" d="M0 320c260-120 520 40 800-40s460-60 640 30v210H0z"/><path fill="#164F43" d="M0 430c300-80 560 30 860-20s420-20 580 20v90H0z"/></svg>
    <header><p>Planificar una clase para Matemática 3.° A</p>${b('cerrar', 'cerrar', null, icon('close'), 'aria-label="Cerrar"')}</header>
    <div class="C-centro"><img src="${IMG}${paradas[S.paso][2]}.webp" alt=""><div class="C-caja"><h1>${paradas[S.paso][1]}</h1>${cuerpoC[S.paso]()}</div></div>
    <ol class="C-send">${paradas.map(([n], i) => `<li class="${i < S.paso ? 'hecha' : ''}">${b('C-par', `paso=${i}`, null, `<i>${i < S.paso ? icon('check', 's') : i + 1}</i><span>${n}</span>`, i === S.paso ? 'aria-current="step"' : '')}</li>`).join('')}</ol>
    <footer>${S.paso ? b('C-v', `paso=${S.paso - 1}`, null, `${icon('arrowL')}Volver`) : '<span></span>'}${S.paso < 4 ? b('C-ok', `paso=${S.paso + 1}`, null, 'Seguir') : b('C-ok', 'armar', null, 'Armar el plan')}</footer></section>`;

  /* ---------- Marco ---------- */
  const D = { a: ['El aula de Foxy', dirA], b: ['La clase en el tiempo', dirB], c: ['El sendero', dirC] };
  const cual = () => D[location.hash.slice(1)] ? location.hash.slice(1) : 'a';
  function pintar(foco) {
    const k = cual(), s = $('#dir > section'), y = s?.scrollTop || 0, mismo = s?.className === k.toUpperCase();
    $('#dir').innerHTML = D[k][1](); if (mismo) $('#dir > section').scrollTop = y;
    $('.elige').innerHTML = Object.entries(D).map(([x, [n]]) => `<a href="#${x}"${x === k ? ' aria-current="page"' : ''}><b>${x.toUpperCase()}</b><span>${n}</span></a>`).join('');
    if (foco) $(foco)?.focus({ preventScroll: true });
  }
  const aviso = (t) => { $('.aviso')?.remove(); document.body.insertAdjacentHTML('beforeend', `<div class="aviso" role="status">${icon('info')}<span>${t}</span></div>`); setTimeout(() => $('.aviso')?.remove(), 4000); };
  document.addEventListener('click', (e) => {
    const x = e.target.closest('[data-a]'); if (!x) return; const a = x.dataset.a, m = /^(\w+)([=+])(.+)$/.exec(a);
    if (a === 'cerrar') return aviso('Acá se vuelve a Foxy. Abajo podés cambiar de dirección.');
    if (a === 'armar') return aviso(S.temas.length ? 'Acá Foxy arma el plan. Esta página compara sólo el diseño.' : 'Elegí al menos un tema.');
    if (a === 'u-' || a === 'u+') S.u += a === 'u+' ? 1 : -1;
    else if (m[2] === '+') { const xs = S[m[1]], i = xs.indexOf(m[3]); if (i < 0) xs.push(m[3]); else xs.splice(i, 1); }
    else { S[m[1]] = ['dur', 'paso'].includes(m[1]) ? +m[3] : m[3]; if (['dur', 'momento'].includes(m[1])) S.t = FH.tiempos(S.dur, S.momento); }
    if (m?.[1] === 'paso') { pintar(); const h = $('.C h1'); h.tabIndex = -1; return h.focus({ preventScroll: true }); }
    pintar(`[data-a="${a}"]`);
  });
  const mover = (i, min) => { const fin = S.t[0] + S.t[1], n = Math.round(min / 5) * 5; if (i) { const f = Math.min(S.dur - 5, Math.max(S.t[0] + 5, n)); S.t = [S.t[0], f - S.t[0], S.dur - f]; } else { const f = Math.min(fin - 5, Math.max(5, n)); S.t = [f, fin - f, S.t[2]]; } };
  const pone = () => { $$('.B-barra .tr').forEach((x, i) => { x.style.flexGrow = S.t[i]; $('b', x).textContent = S.t[i]; }); $$('.tirador').forEach((x, i) => { const v = i ? S.t[0] + S.t[1] : S.t[0]; x.setAttribute('aria-valuenow', v); x.setAttribute('aria-valuetext', `Minuto ${v}`); }); };
  document.addEventListener('pointerdown', (e) => { const x = e.target.closest('.tirador'); if (!x) return; x.setPointerCapture(e.pointerId); const r = $('.B-barra').getBoundingClientRect(), i = +x.dataset.tira; const f = (v) => { mover(i, (v.clientX - r.left) / r.width * S.dur); pone(); }; x.addEventListener('pointermove', f); x.addEventListener('lostpointercapture', () => x.removeEventListener('pointermove', f), { once: true }); });
  document.addEventListener('keydown', (e) => { const x = e.target.closest?.('.tirador'), d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (!x || !d) return; e.preventDefault(); const i = +x.dataset.tira; mover(i, (i ? S.t[0] + S.t[1] : S.t[0]) + d); pone(); });
  paradas.forEach(([, , f]) => { new Image().src = `${IMG}${f}.webp`; });
  addEventListener('hashchange', () => pintar()); pintar();
})();
