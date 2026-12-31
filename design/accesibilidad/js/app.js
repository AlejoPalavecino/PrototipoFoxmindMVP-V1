/* Maqueta: rutas por hash, menú en pantallas angostas, pequeños gestos de las pantallas y la barra de la maqueta. */
(() => {
  const RUTAS = { inicio: FM.inicio, aula: FM.aula, foxy: FM.foxy, acceso: FM.acceso, perfil: FM.perfil };
  const TITULOS = { inicio: 'Inicio', aula: 'Biología · 3.º B', foxy: 'Foxy en Mi estudio', acceso: 'Iniciar sesión', perfil: 'Mi perfil' };
  const raiz = document.getElementById('raiz');
  const ruta = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'inicio');
  let primera = true;
  const dibujar = () => {
    const r = ruta();
    FM.cerrarAcc(); FM.detenerLectura();
    raiz.innerHTML = (RUTAS[r] || (() => FM.fuera(r)))();
    document.title = `${TITULOS[r] || 'Fuera de la maqueta'} · Accesibilidad · FoxMind (maqueta)`;
    document.querySelectorAll('.maq a').forEach((a) => (a.getAttribute('href') === `#${r}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    FM.prepararEscuchar();
    scrollTo(0, 0);
    if (!primera) { const c = document.getElementById('contenido'); if (c) c.focus({ preventScroll: true }); }
    primera = false;
  };
  addEventListener('hashchange', dibujar);
  /* «Saltar al contenido» no es una pantalla: lleva el foco al contenido sin tocar la dirección. */
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.saltar')) return;
    e.preventDefault();
    const c = document.getElementById('contenido'); if (c) { c.focus({ preventScroll: true }); c.scrollIntoView(); }
  });

  const menu = (abrir) => {
    const app = document.querySelector('.app'); if (!app) return;
    app.classList.toggle('nav-abierta', abrir);
    if (abrir) app.querySelector('.nav-cerrar').focus(); else { const b = app.querySelector('[data-abre-menu]'); if (b && b.offsetParent) b.focus(); }
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-abre-menu]')) return menu(true);
    if (e.target.closest('[data-cierra-menu]')) return menu(false);
    const seg = e.target.closest('.seg button');
    if (seg) seg.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === seg)));
    const copiar = e.target.closest('[data-copiar]');
    if (copiar) {
      const texto = copiar.closest('.globo').querySelector('.prosa').innerText, rot = copiar.querySelector('span');
      const listo = () => { rot.textContent = 'Copiado'; setTimeout(() => { rot.textContent = 'Copiar'; }, 1800); };
      (navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject()).then(listo, listo);
    }
    if (e.target.closest('[data-otra]')) document.querySelector('[data-estado-resp]').textContent = 'En la aplicación, «Otra versión» pide una respuesta nueva y usa saldo de IA. La maqueta no genera nada.';
    const sinVoz = e.target.closest('[data-sin-voz]');
    if (sinVoz) { const si = sinVoz.getAttribute('aria-pressed') !== 'true'; sinVoz.setAttribute('aria-pressed', String(si)); FM.voz.simularSinVoz(si); }
  });
  /* Abrir Accesibilidad desde el menú de un celular cierra primero el cajón, para que el panel no quede detrás. */
  document.addEventListener('click', (e) => { if (e.target.closest('.nav [data-abre-acc]')) document.querySelector('.app')?.classList.remove('nav-abierta'); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.app.nav-abierta')) menu(false); });
  document.addEventListener('input', (e) => { if (e.target.id === 'mensaje') e.target.form.querySelector('.enviar').disabled = !e.target.value.trim(); });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.matches('[data-acceso]')) {
      const correo = e.target.querySelector('#correo'), clave = e.target.querySelector('#clave'), falta = !correo.value.trim() || !clave.value;
      e.target.querySelector('[data-error-acceso]').hidden = !falta;
      [correo, clave].forEach((c) => (falta && !c.value.trim() ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid')));
      if (falta) (correo.value.trim() ? clave : correo).focus(); else location.hash = '#inicio';
    }
  });
  dibujar();
})();
