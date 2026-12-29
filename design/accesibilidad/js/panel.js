/* El panel «Accesibilidad». Un <dialog> modal: el foco queda adentro, Escape lo cierra y el foco vuelve al botón que lo abrió.
   Cada grupo es un fieldset con radios de verdad: Tab pasa de grupo en grupo, las flechas cambian la opción. El cambio se ve al instante. */
window.FM = window.FM || {};
(() => {
  const i = (n, c) => FM.icon(n, c);
  const fmt = (v) => v.replace('.', ',');
  const DIBUJO = {
    textSize: (v) => `<span class="dib" aria-hidden="true"><span class="aa t${v}">Aa</span></span>`,
    contrast: (v) => `<span class="dib" aria-hidden="true"><span class="ctr ${v}">Aa</span></span>`,
    font: (v) => `<span class="dib" aria-hidden="true"><span class="muestra-letra f-${v}">Abc</span></span>`,
    spacing: (v) => `<span class="dib" aria-hidden="true"><span class="renglones ${v}"><i></i><i></i><i></i></span></span>`,
    motion: (v) => `<span class="dib" aria-hidden="true">${v === 'auto' ? '<svg class="mov" viewBox="0 0 46 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 15h8M16 9h8M16 21h8"/><circle cx="35" cy="15" r="6"/></svg>' : '<svg class="mov" viewBox="0 0 46 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="23" cy="15" r="6"/></svg>'}</span>`,
  };
  const GRUPOS = [
    { clave: 'textSize', titulo: 'Tamaño', ayuda: 'Agranda el texto y, con él, los botones y los campos.', clase: 'cuatro',
      ops: [['100', '100 %', 'De fábrica'], ['115', '115 %'], ['130', '130 %'], ['150', '150 %']] },
    { clave: 'contrast', titulo: 'Contraste', ayuda: () => (FMAcc.sistema().contraste ? 'Automático sigue a tu dispositivo, que ahora pide más contraste.' : 'Automático sigue a tu dispositivo, que ahora no pide más contraste.'),
      ops: [['auto', 'Automático'], ['normal', 'Normal'], ['high', 'Alto']] },
    { clave: 'font', titulo: 'Fuente', ayuda: 'Cambia la letra de los textos y de los títulos.',
      ops: [['default', 'FoxMind'], ['legible', 'Alta legibilidad'], ['dyslexia', 'Para dislexia']] },
    { clave: 'spacing', titulo: 'Espaciado', ayuda: 'Amplio separa más las letras, las palabras, los renglones y los párrafos.', clase: 'dos-col',
      ops: [['normal', 'Normal'], ['wide', 'Amplio']] },
    { clave: 'motion', titulo: 'Movimiento', ayuda: () => (FMAcc.sistema().movimiento ? 'Automático sigue a tu dispositivo, que ahora pide menos movimiento.' : 'Automático sigue a tu dispositivo. Reducido quita las animaciones.'), clase: 'dos-col',
      ops: [['auto', 'Automático'], ['reduced', 'Reducido']] },
  ];
  const ayudaDe = (g) => (typeof g.ayuda === 'function' ? g.ayuda() : g.ayuda);
  const grupo = (g, p) => `
    <fieldset class="grupo" data-grupo="${g.clave}">
      <legend>${g.titulo}</legend>
      <p class="ayuda" id="ayuda-${g.clave}">${ayudaDe(g)}</p>
      <div class="ops ${g.clase || ''}">${g.ops.map(([v, nom, det]) => `
        <label class="op"><input type="radio" name="acc-${g.clave}" value="${v}"${p[g.clave] === v ? ' checked' : ''} aria-describedby="ayuda-${g.clave}">
          <span class="tilde" aria-hidden="true">${i('check')}</span>${DIBUJO[g.clave](v)}<span class="nom">${nom}</span>${det ? `<span class="det">${det}</span>` : ''}</label>`).join('')}
      </div>
    </fieldset>`;
  const html = (p, conSesion) => `
    <header>
      <span class="sello" aria-hidden="true">${i('acc', 'l')}</span>
      <div><h2 id="acc-titulo">Accesibilidad</h2><p class="tenue">Elegí cómo se ve y se lee FoxMind. Cada cambio se aplica al instante.</p></div>
      <button type="button" class="btn icono plano" data-cierra-acc aria-label="Cerrar Accesibilidad">${i('close')}</button>
    </header>
    <div class="cuerpo" tabindex="-1">
      <div class="muestra" aria-hidden="true">
        <span class="rot">Así se ve</span>
        <h3>La célula por dentro</h3>
        <p>La mitocondria es la central de energía de la célula. <span class="enlace">Ver el apunte</span></p>
        <div class="pie"><span class="etq aviso">${i('clock')}Vence mañana</span><span class="etq ok">${i('check')}Corregida</span><span class="btn primario ch">Entregar</span></div>
      </div>
      ${GRUPOS.map((g) => grupo(g, p)).join('')}
      <fieldset class="grupo" data-grupo="voz">
        <legend>Leer en voz alta</legend>
        <p class="ayuda" id="ayuda-voz">Con «Escuchar», Foxy te lee sus respuestas y marca la oración que suena.</p>
        <div class="voz-vel" data-vel-panel>${FMAcc.VELOCIDADES.map((v) => `<label><input type="radio" name="acc-velocidad" value="${v}"${FMAcc.velocidad() === v ? ' checked' : ''} aria-label="Velocidad ${fmt(v)}"><span aria-hidden="true">${fmt(v)}×</span></label>`).join('')}</div>
        <p class="voz-estado" data-voz-estado></p>
      </fieldset>
    </div>
    <footer>
      <p class="guarda">${i(conSesion ? 'check' : 'info')}<span>${conSesion ? 'Se guarda en tu cuenta y te acompaña en cualquier dispositivo. Tu docente no ve lo que elegís.' : 'Por ahora se guarda en este navegador. Al iniciar sesión pasa a tu cuenta, salvo que ya tengas una configuración guardada.'}</span></p>
      <button type="button" class="btn" data-restablecer>${i('undo', 's')}Restablecer</button>
      <p class="sr" aria-live="polite" data-aviso-acc></p>
    </footer>`;

  let dlg = null, abrio = null;
  const NOMBRE = { textSize: 'Tamaño', contrast: 'Contraste', font: 'Fuente', spacing: 'Espaciado', motion: 'Movimiento' };
  const avisar = (t) => { const a = dlg.querySelector('[data-aviso-acc]'); a.textContent = ''; requestAnimationFrame(() => { a.textContent = t; }); };
  const pintarVoz = () => {
    if (!dlg) return;
    const e = dlg.querySelector('[data-voz-estado]'), vel = dlg.querySelector('[data-vel-panel]'), v = FM.voz.voz();
    vel.hidden = !v;
    e.className = 'voz-estado' + (v ? ' tenue' : ' nota aviso');
    e.innerHTML = v ? `Usa una voz de tu dispositivo: ${FM.esc(v.name)}. El texto no sale de tu equipo.`
      : `${i('info')}<span><strong>Este navegador no tiene una voz en español instalada.</strong> FoxMind lee sólo con voces de tu dispositivo, para que el texto no salga de tu equipo. Por eso acá no aparece «Escuchar». Podés sumar una voz en español desde los ajustes de tu dispositivo.</span>`;
  };
  const sincronizar = () => {
    const p = FMAcc.leer();
    for (const g of GRUPOS) {
      dlg.querySelectorAll(`input[name="acc-${g.clave}"]`).forEach((r) => { r.checked = r.value === p[g.clave]; });
      dlg.querySelector(`#ayuda-${g.clave}`).textContent = ayudaDe(g);
    }
    dlg.querySelectorAll('input[name="acc-velocidad"]').forEach((r) => { r.checked = r.value === FMAcc.velocidad(); });
    dlg.querySelector('[data-restablecer]').disabled = FMAcc.deFabrica();
    document.querySelectorAll('[data-resumen-acc]').forEach((u) => { u.innerHTML = FM.resumenAcc(); });
    document.dispatchEvent(new CustomEvent('fm:acc-cambio'));
  };
  const cerrar = () => { if (dlg && dlg.open) dlg.close(); };
  const alCerrar = () => {
    document.documentElement.classList.remove('fm-panel-abierto');
    document.querySelectorAll('[data-abre-acc]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    const vuelve = abrio && document.contains(abrio) && abrio.offsetParent !== null ? abrio : document.querySelector('[data-abre-acc]');
    abrio = null;
    if (vuelve) vuelve.focus();
  };
  FM.abrirAcc = (boton) => {
    if (dlg && dlg.open) return;
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'panel-acc';
      dlg.setAttribute('aria-labelledby', 'acc-titulo');
      document.body.append(dlg);
      dlg.addEventListener('close', alCerrar);
      /* Un clic fuera del panel lo cierra: el clic llega al propio <dialog> sólo cuando cae en el fondo. */
      dlg.addEventListener('click', (e) => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cerrar(); } });
      /* El <dialog> modal ya deja inerte el resto de la página. Esto además hace que Tab dé la vuelta dentro del panel,
         sin pasar por la barra del navegador. De cada grupo de radios, Tab se detiene en la opción elegida. */
      dlg.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return;
        const paradas = [...dlg.querySelectorAll('button:not([disabled]), input[type="radio"]:checked')].filter((x) => x.offsetParent !== null);
        const primera = paradas[0], ultima = paradas[paradas.length - 1];
        if (e.shiftKey && document.activeElement === primera) { e.preventDefault(); ultima.focus(); }
        else if (!e.shiftKey && document.activeElement === ultima) { e.preventDefault(); primera.focus(); }
      });
      dlg.addEventListener('change', (e) => {
        const r = e.target; if (!(r instanceof HTMLInputElement) || r.type !== 'radio') return;
        const clave = r.name.replace('acc-', '');
        if (clave === 'velocidad') { FMAcc.cambiarVelocidad(r.value); avisar(`Velocidad de lectura: ${fmt(r.value)}`); }
        else { FMAcc.cambiar(clave, r.value); avisar(`${NOMBRE[clave]}: ${r.closest('label').querySelector('.nom').textContent}`); }
        sincronizar();
      });
      dlg.addEventListener('click', (e) => {
        if (e.target.closest('[data-cierra-acc]')) cerrar();
        if (e.target.closest('[data-restablecer]')) { FMAcc.restablecer(); sincronizar(); avisar('Volviste a los valores de fábrica.'); dlg.querySelector('input[name="acc-textSize"]:checked').focus(); }
      });
    }
    abrio = boton || null;
    dlg.innerHTML = html(FMAcc.leer(), !location.hash.startsWith('#/acceso'));
    document.documentElement.classList.add('fm-panel-abierto');
    document.querySelectorAll('[data-abre-acc]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
    dlg.showModal();
    pintarVoz(); sincronizar();
    dlg.querySelector('[data-cierra-acc]').focus();
  };
  FM.cerrarAcc = cerrar;
  document.addEventListener('fm:voz-cambio', pintarVoz);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-abre-acc]'); if (b) FM.abrirAcc(b); });
})();
