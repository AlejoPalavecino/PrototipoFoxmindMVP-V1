/* «Escuchar»: lee una respuesta con la voz del dispositivo y marca la oración que suena.
   - Sólo usa voces instaladas en el equipo (localService) y en español: el texto nunca sale a otro servicio.
   - Si no hay una voz así, el botón no se dibuja y el panel de Accesibilidad explica por qué.
   - Lee de a una oración: así el resaltado no depende de eventos que no todos los navegadores mandan,
     y pausar o cambiar la velocidad retoma desde el comienzo de la oración que estaba sonando. */
window.FM = window.FM || {};
(() => {
  const i = (n, c) => FM.icon(n, c);
  const fmt = (v) => v.replace('.', ',');
  const sintesis = () => ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null);
  const ORDEN = ['es-ar', 'es-419', 'es-us', 'es-mx', 'es-uy', 'es-cl', 'es-es'];
  let simularSinVoz = false, vozActual = null;
  const elegirVoz = () => {
    const s = sintesis(); if (!s || simularSinVoz) return null;
    const voces = s.getVoices().filter((v) => v.localService && /^es([-_]|$)/i.test(v.lang));
    const puesto = (v) => { const p = ORDEN.indexOf(v.lang.replace('_', '-').toLowerCase()); return p < 0 ? ORDEN.length : p; };
    return voces.sort((a, b) => puesto(a) - puesto(b))[0] || null;
  };
  const revisarVoz = () => { const antes = vozActual; vozActual = elegirVoz(); if ((antes && antes.voiceURI) !== (vozActual && vozActual.voiceURI)) document.dispatchEvent(new CustomEvent('fm:voz-cambio')); };
  FM.voz = {
    voz: () => vozActual,
    simularSinVoz(si) { simularSinVoz = si; if (si) detener(); revisarVoz(); },
    simulando: () => simularSinVoz,
  };
  const s0 = sintesis();
  if (s0) { try { s0.addEventListener('voiceschanged', revisarVoz); } catch { s0.onvoiceschanged = revisarVoz; } }

  /* ---------- Reproductor de una respuesta ---------- */
  let estado = null; // { raiz, lugar, oraciones, indice, turno, pausado }
  let turno = 0;
  const marcar = (n) => { if (!estado) return; estado.oraciones.forEach((o, k) => o.classList.toggle('sonando', k === n)); };
  const decir = (t) => { const a = estado && estado.raiz.querySelector('[data-aviso-voz]'); if (a) a.textContent = t; };
  const linea = (t) => { const e = estado && estado.raiz.querySelector('[data-estado-resp]'); if (e) e.textContent = t; };
  const hablar = () => {
    const s = sintesis(); if (!s || !estado) return;
    const mio = ++turno; estado.turno = mio;
    s.cancel();
    if (estado.indice >= estado.oraciones.length) return terminar(true);
    const o = estado.oraciones[estado.indice], u = new SpeechSynthesisUtterance(o.textContent);
    u.voice = vozActual; u.lang = vozActual ? vozActual.lang : 'es-AR'; u.rate = Number(FMAcc.velocidad());
    u.onend = () => { if (!estado || estado.turno !== mio || estado.pausado) return; estado.indice += 1; hablar(); };
    u.onerror = (e) => { if (!estado || estado.turno !== mio) return; if (e.error === 'interrupted' || e.error === 'canceled') return; terminar(false, 'No se pudo leer con la voz de tu dispositivo.'); };
    marcar(estado.indice);
    linea(`Leyendo la oración ${estado.indice + 1} de ${estado.oraciones.length}.`);
    o.scrollIntoView({ block: 'nearest' });
    s.speak(u);
  };
  const pintar = () => {
    if (!estado) return;
    const tenia = estado.lugar.contains(document.activeElement);
    estado.lugar.innerHTML = `
      <span class="repro" role="group" aria-label="Lectura en voz alta">
        <button type="button" class="btn ch" data-pausa>${estado.pausado ? `${i('play', 's')}<span>Seguir</span>` : `${i('pause', 's')}<span>Pausar</span>`}</button>
        <button type="button" class="btn ch" data-detener>${i('stop', 's')}<span>Detener</span></button>
        <fieldset class="vel"><legend>Velocidad</legend>${FMAcc.VELOCIDADES.map((v) => `<label><input type="radio" name="vel-resp" value="${v}"${FMAcc.velocidad() === v ? ' checked' : ''} aria-label="${fmt(v)}"><span aria-hidden="true">${fmt(v)}×</span></label>`).join('')}</fieldset>
      </span>`;
    if (tenia) estado.lugar.querySelector('[data-pausa]').focus();
  };
  const botonEscuchar = (lugar) => { lugar.innerHTML = vozActual ? `<button type="button" class="btn ch" data-escuchar>${i('sound', 's')}<span>Escuchar</span></button>` : ''; };
  function terminar(completo, error) {
    if (!estado) return;
    const { lugar, raiz } = estado, tenia = lugar.contains(document.activeElement);
    turno += 1; const s = sintesis(); if (s) s.cancel();
    marcar(-1);
    decir(error || (completo ? 'Terminó la lectura.' : 'Lectura detenida.'));
    linea(error || '');
    estado = null;
    botonEscuchar(lugar);
    const b = lugar.querySelector('[data-escuchar]'); if (tenia && b) b.focus();
    void raiz;
  }
  function detener() { terminar(false); }
  const empezar = (raiz, lugar) => {
    if (estado) detener();
    const oraciones = [...raiz.querySelectorAll('.oracion')]; if (!oraciones.length || !vozActual) return;
    estado = { raiz: raiz.closest('.globo') || raiz, lugar, oraciones, indice: 0, turno: 0, pausado: false };
    lugar.innerHTML = '<button type="button" data-pausa></button>'; lugar.firstChild.focus();
    pintar(); decir('Empezó la lectura.'); hablar();
  };

  /* Dibuja «Escuchar» donde corresponda y lo vuelve a decidir cuando cambian las voces del dispositivo. */
  FM.prepararEscuchar = () => { if (estado) detener(); revisarVoz(); document.querySelectorAll('[data-lugar-escuchar]').forEach(botonEscuchar); };
  document.addEventListener('fm:voz-cambio', () => { if (estado && !vozActual) detener(); if (!estado) document.querySelectorAll('[data-lugar-escuchar]').forEach(botonEscuchar); });
  document.addEventListener('click', (e) => {
    const esc = e.target.closest('[data-escuchar]');
    if (esc) { const lugar = esc.closest('[data-lugar-escuchar]'); return empezar(lugar.closest('.globo').querySelector('.prosa'), lugar); }
    if (!estado) return;
    if (e.target.closest('[data-detener]')) return detener();
    if (e.target.closest('[data-pausa]')) {
      estado.pausado = !estado.pausado;
      if (estado.pausado) { turno += 1; estado.turno = turno; sintesis().cancel(); decir('Lectura en pausa.'); linea(`En pausa en la oración ${estado.indice + 1} de ${estado.oraciones.length}.`); } else { decir('Sigue la lectura.'); hablar(); }
      pintar();
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.name !== 'vel-resp') return;
    FMAcc.cambiarVelocidad(e.target.value);
    if (estado && !estado.pausado) hablar();
  });
  /* La velocidad también se cambia desde el panel. */
  document.addEventListener('fm:acc-cambio', () => { if (!estado) return; const r = estado.lugar.querySelector(`input[name="vel-resp"][value="${FMAcc.velocidad()}"]`); if (r && !r.checked) { r.checked = true; if (!estado.pausado) hablar(); } });
  addEventListener('pagehide', () => { const s = sintesis(); if (s) s.cancel(); });
  FM.detenerLectura = () => { if (estado) detener(); };
})();
