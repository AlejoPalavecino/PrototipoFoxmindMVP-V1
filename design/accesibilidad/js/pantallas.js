/* Las pantallas de muestra. Datos ficticios. Cada función devuelve el HTML de una pantalla. */
window.FM = window.FM || {};
(() => {
  const i = (n, c) => FM.icon(n, c);
  const botonAcc = (clase, texto = 'Accesibilidad') => `<button type="button" class="${clase}" data-abre-acc aria-haspopup="dialog" aria-expanded="false"><span class="parada">${i('acc', 'l')}</span><span class="txt">${texto}</span></button>`;

  /* ---------- Menú ---------- */
  const ITEMS = [
    ['inicio', 'Inicio', 'home'], ['aula', 'Mis aulas', 'layers'], ['foxy', 'Mi estudio', 'folder'], ['agenda', 'Agenda', 'calendar'], ['notificaciones', 'Notificaciones', 'bell', 3],
  ];
  FM.nav = (actual) => `
    <aside class="nav oscuro" id="menu">
      <div class="nav-marca">
        <img class="cara" src="img/foxy-mark-128.webp" alt="" width="38" height="38"><img class="wm" src="img/wordmark-crema.svg" alt="FoxMind" width="98" height="21">
        <button type="button" class="nav-cerrar" data-cierra-menu aria-label="Cerrar el menú">${i('close')}</button>
      </div>
      <button type="button" class="nav-buscar">${i('search', 's')}<span>Buscar</span></button>
      <nav aria-label="Principal">
        <ul>${ITEMS.map(([ruta, nombre, ico, cuenta]) => `<li><a class="nav-item" href="#/${ruta}"${ruta === actual ? ' aria-current="page"' : ''}><span class="parada">${i(ico)}</span><span class="txt">${nombre}</span>${cuenta ? `<span class="cuenta" aria-label="${cuenta} sin leer">${cuenta}</span>` : ''}</a></li>`).join('')}</ul>
        <h2 class="nav-tit">Tus aulas</h2>
        <ul style="margin-top:0">
          <li><a class="nav-aula" href="#/aula"><i style="background:#8CC2F0"></i><span class="txt">Biología · 3.º B</span></a></li>
          <li><a class="nav-aula" href="#/aula"><i style="background:#FFC94D"></i><span class="txt">Matemática · 3.º B</span></a></li>
        </ul>
      </nav>
      <div class="nav-pie">
        ${botonAcc('nav-acc')}
        <div class="nav-cuota"><span>Saldo de IA: 18 % usado</span><div class="barra cuota" role="img" aria-label="18 por ciento del saldo de IA usado"><i style="width:18%"></i></div></div>
        <a class="nav-yo" href="#/perfil"${actual === 'perfil' ? ' aria-current="page"' : ''}><span class="av">TE</span><span class="txt"><strong>Tomás Ejemplo</strong><small>Estudiante</small></span></a>
      </div>
    </aside>`;
  const tapa = () => `
    <div class="tapa-movil oscuro">
      <button type="button" class="abre" data-abre-menu aria-label="Abrir el menú" aria-controls="menu">${i('menu', 'l')}</button>
      <img src="img/foxy-mark-128.webp" alt="FoxMind" width="32" height="32">
      <button type="button" class="tapa-acc" data-abre-acc aria-haspopup="dialog" aria-expanded="false">${i('acc', 'l')}<span>Accesibilidad</span></button>
    </div>`;
  const marco = (actual, cuerpo, clasePagina = '') => `<div class="app">${FM.nav(actual)}<main class="principal" id="contenido" tabindex="-1">${tapa()}<div class="cont"><div class="pagina ${clasePagina}">${cuerpo}</div></div></main></div>`;

  /* ---------- Inicio del estudiante ---------- */
  const pend = (cerca, dia, mes, titulo, aula, etq, boton) => `
    <li class="pend${cerca ? ' cerca' : ''}">
      <span class="fecha"><b>${dia}</b><span>${mes}</span></span>
      <span class="que"><strong>${titulo}</strong><small>${aula}</small>${etq}</span>
      ${boton}
    </li>`;
  FM.inicio = () => marco('inicio', `
    <section class="banner" aria-labelledby="saludo">
      <div class="banner-img" aria-hidden="true"></div>
      <div class="banner-txt">
        <p class="fecha">Martes 14 de abril</p>
        <h1 id="saludo">Hola, Tomás</h1>
        <p>Tenés dos actividades para esta semana y una devolución nueva de Biología.</p>
        <div class="fila envuelve"><a class="btn primario gr" href="#/foxy">Repasar en Mi estudio</a><a class="btn gr" href="#/aula">Ver mis aulas</a></div>
      </div>
    </section>

    <div class="nota aviso" role="note">${i('warning')}<p><strong>Vence mañana:</strong> «La célula por dentro», de Biología. Te faltan dos preguntas para entregarla.</p></div>

    <div class="dos">
      <div class="col-a">
        <section class="tarjeta" aria-labelledby="t-abierto">
          <div class="tarjeta-cab"><h2 id="t-abierto">Lo que tenés abierto</h2><a class="enlace" href="#/aula">Ver todas las actividades</a></div>
          <ul>
            ${pend(true, '15', 'abr', 'La célula por dentro', 'Biología · 3.º B', `<span class="etq aviso">${i('clock')}Vence mañana</span>`, '<a class="btn primario" href="#/aula">Seguir</a>')}
            ${pend(false, '17', 'abr', 'Funciones lineales: problemas', 'Matemática · 3.º B', `<span class="etq info">${i('edit')}Borrador guardado</span>`, '<a class="btn" href="#/aula">Seguir</a>')}
            ${pend(false, '10', 'abr', 'Informe del microscopio', 'Biología · 3.º B', `<span class="etq error">${i('warning')}Atrasada</span>`, '<a class="btn" href="#/aula">Empezar</a>')}
          </ul>
        </section>
        <section class="tarjeta" aria-labelledby="t-devol">
          <div class="tarjeta-cab"><h2 id="t-devol">Devoluciones nuevas</h2></div>
          <ul>
            <li class="pend">
              <span class="que"><strong>Seres vivos y no vivos</strong><small>Biología · 3.º B. Tu docente la publicó ayer.</small><span class="etq ok">${i('check')}Corregida</span></span>
              <a class="btn" href="#/aula">Ver la devolución</a>
            </li>
          </ul>
        </section>
        <section class="tarjeta" aria-labelledby="t-sigue">
          <div class="tarjeta-cab"><h2 id="t-sigue">Seguí donde dejaste</h2></div>
          <div class="sigue">
            <div class="crece">
              <h3>Biología: la célula</h3>
              <p class="tenue">Practicaste 12 preguntas. Foxy te propone repasar «Respiración celular».</p>
              <div class="barra" role="img" aria-label="Repasaste 3 de 5 temas"><i style="width:60%"></i></div>
            </div>
            <a class="btn" href="#/foxy">Seguir estudiando ${i('arrowR', 's')}</a>
          </div>
        </section>
      </div>
      <div class="col-b">
        <section class="tarjeta" aria-labelledby="t-hoy">
          <div class="tarjeta-cab"><h2 id="t-hoy">Hoy</h2><a class="enlace" href="#/agenda">Abrir la agenda</a></div>
          <ol class="tira" aria-label="Esta semana">
            <li><span>Lun</span><b>13</b></li><li aria-current="date"><span>Mar</span><b>14</b></li><li><span>Mié</span><b>15</b></li><li><span>Jue</span><b>16</b></li><li><span>Vie</span><b>17</b></li>
          </ol>
          <ul class="pila s" style="margin-top:.75rem">
            <li class="evento"><span class="hora">10:20</span><span><strong>Clase de Biología</strong><small>Laboratorio 2. Llevá el apunte de la unidad 2.</small></span></li>
            <li class="evento"><span class="hora">14:00</span><span><strong>Repaso de Matemática</strong><small>Lo sumaste vos desde Mi estudio.</small></span></li>
          </ul>
        </section>
        <section class="tarjeta" aria-labelledby="t-aulas">
          <div class="tarjeta-cab"><h2 id="t-aulas">Tus aulas</h2><a class="enlace" href="#/aula">Ver todas</a></div>
          <ul class="pila s">
            <li><a class="aula-fila" href="#/aula"><img src="img/science-640.webp" alt="" width="52" height="52"><span class="crece"><strong>Biología · 3.º B</strong><small>Unidad 2 de 5: la célula</small><span class="barra" role="img" aria-label="Avance del plan: 40 por ciento" style="display:block"><i style="width:40%"></i></span></span></a></li>
            <li><a class="aula-fila" href="#/aula"><img src="img/math-640.webp" alt="" width="52" height="52"><span class="crece"><strong>Matemática · 3.º B</strong><small>Unidad 3 de 6: funciones</small><span class="barra" role="img" aria-label="Avance del plan: 50 por ciento" style="display:block"><i style="width:50%"></i></span></span></a></li>
          </ul>
        </section>
      </div>
    </div>`);

  /* ---------- Un aula ---------- */
  const PEST = ['Plan', 'Muro', 'Biblioteca', 'Actividades', 'Mi progreso', 'Compañeros'];
  const filaAct = (titulo, tipo, vence, etq, nota, accion) => `
    <tr><th scope="row">${titulo}<small>${tipo}</small></th><td data-rotulo="Vence">${vence}</td><td data-rotulo="Estado">${etq}</td><td data-rotulo="Nota">${nota}</td><td>${accion}</td></tr>`;
  FM.aula = () => marco('aula', `
    <a class="btn ch volver" href="#/inicio">${i('arrowL', 's')}Volver a Mis aulas</a>
    <header class="aula-cab oscuro">
      <div class="datos">
        <p class="linea">Biología · 3.º B · Turno mañana</p>
        <h1>La vida en la célula</h1>
        <ul class="fichas">
          <li><span>Docente</span><b>Carla Ejemplo</b></li>
          <li><span>Estamos en</span><b>Unidad 2 de 5</b></li>
          <li><span>Para entregar</span><b>2 actividades</b></li>
        </ul>
      </div>
      <div class="portada"><img src="img/science-640.webp" alt="" width="208" height="139"></div>
    </header>
    <nav class="pest" aria-label="Secciones del aula">${PEST.map((p) => `<a class="pest-item" href="#/aula"${p === 'Actividades' ? ' aria-current="page"' : ''}>${p}${p === 'Actividades' ? '<span class="cuenta" aria-label="2 para entregar">2</span>' : ''}</a>`).join('')}</nav>

    <div class="nota ok" role="note">${i('check')}<p><strong>Devolución publicada:</strong> tu docente corrigió «Seres vivos y no vivos». Te fue muy bien en clasificación.</p></div>

    <section class="tarjeta" aria-labelledby="t-acts">
          <div class="filtros" style="margin-bottom:1rem">
            <div class="campo"><label for="buscar-act">Buscar una actividad</label><div class="con-icono">${i('search', 's')}<input class="entrada" id="buscar-act" type="search" placeholder="Por ejemplo, microscopio" autocomplete="off"></div></div>
            <div class="seg" role="group" aria-label="Mostrar">
              <button type="button" aria-pressed="true">Todas</button><button type="button" aria-pressed="false">Para entregar</button><button type="button" aria-pressed="false">Corregidas</button>
            </div>
          </div>
          <div class="tabla-caja">
            <table class="tabla">
              <caption id="t-acts">Actividades de la unidad 2</caption>
              <thead><tr><th scope="col">Actividad</th><th scope="col">Vence</th><th scope="col">Estado</th><th scope="col">Nota</th><th scope="col"><span class="sr">Acción</span></th></tr></thead>
              <tbody>
                ${filaAct('La célula por dentro', 'Cuestionario de 8 preguntas', '15 de abril', `<span class="etq aviso">${i('clock')}Vence mañana</span>`, '<span class="tenue">Todavía no</span>', '<a class="btn primario ch" href="#/aula">Seguir</a>')}
                ${filaAct('Informe del microscopio', 'Entrega con archivo', '10 de abril', `<span class="etq error">${i('warning')}Atrasada</span>`, '<span class="tenue">Todavía no</span>', '<a class="btn ch" href="#/aula">Empezar</a>')}
                ${filaAct('Seres vivos y no vivos', 'Cuestionario de 10 preguntas', '3 de abril', `<span class="etq ok">${i('check')}Corregida</span>`, '<span class="nota-celda">9</span>', '<a class="btn ch" href="#/aula">Ver la devolución</a>')}
                ${filaAct('Niveles de organización', 'Texto de desarrollo', '27 de marzo', `<span class="etq info">${i('info')}Entregada</span>`, '<span class="tenue">Sin corregir</span>', '<a class="btn ch" href="#/aula">Ver mi entrega</a>')}
                ${filaAct('Glosario de la unidad', 'Sin nota', 'Sin fecha', '<span class="etq">Sin entrega</span>', '<span class="tenue">No lleva</span>', '<button type="button" class="btn ch" disabled>Cerrada</button>')}
              </tbody>
            </table>
          </div>
    </section>
    <div class="par">
        <section class="tarjeta" aria-labelledby="t-ahora">
          <div class="tarjeta-cab"><h2 id="t-ahora">Ahora están viendo</h2></div>
          <div class="pozo pila s">
            <span class="etq ok" style="align-self:flex-start">${i('check')}Estamos acá</span>
            <h3>Respiración celular</h3>
            <p class="tenue">Cómo la célula saca energía de la glucosa. Sigue «Fotosíntesis».</p>
          </div>
          <a class="btn ancho" style="margin-top:.875rem" href="#/foxy">${i('folder', 's')}Estudiar esta aula</a>
        </section>
        <section class="tarjeta" aria-labelledby="t-reforzar">
          <div class="tarjeta-cab"><h2 id="t-reforzar">Para reforzar</h2><p class="tenue">Sale sólo de correcciones publicadas.</p></div>
          <ul class="refuerzo">
            <li>${i('warning')}<span><strong>Partes de la célula</strong><small>2 de 5 respuestas correctas</small></span></li>
            <li>${i('warning')}<span><strong>Célula animal y vegetal</strong><small>3 de 6 respuestas correctas</small></span></li>
          </ul>
        </section>
    </div>`);

  /* ---------- Foxy en Mi estudio: una respuesta larga ---------- */
  /* La respuesta se guarda por oraciones: así «Escuchar» puede leerlas de a una y marcar la que suena. */
  const RESPUESTA = [
    ['h3', ['La respiración celular, en pocas palabras']],
    ['p', ['La célula necesita energía para todo lo que hace: moverse, crecer y fabricar lo que le falta.', 'Esa energía sale de la glucosa, un azúcar que llega con los alimentos.', 'La respiración celular es el camino por el que la célula rompe la glucosa de a poco y guarda la energía en una molécula llamada ATP.']],
    ['p', ['Pensalo como una pila recargable: la glucosa es el enchufe y el ATP es la pila cargada que la célula usa después.']],
    ['h3', ['Los tres pasos']],
    ['ul', [
      ['Glucólisis.', 'Ocurre en el citoplasma.', 'La glucosa se parte en dos y se obtiene un poco de ATP.'],
      ['Ciclo de Krebs.', 'Ocurre dentro de la mitocondria.', 'Se libera dióxido de carbono, el mismo que después exhalás.'],
      ['Cadena de transporte de electrones.', 'También ocurre en la mitocondria y necesita oxígeno.', 'Acá se produce la mayor parte del ATP.'],
    ]],
    ['cita', ['La mitocondria es la central de energía de la célula: sin oxígeno, la célula sólo puede hacer la glucólisis y obtiene mucha menos energía.'], 'Apunte de la unidad 2, página 4'],
    ['h3', ['Para acordarte mañana']],
    ['p', ['Entra glucosa y oxígeno; sale dióxido de carbono, agua y ATP.', 'Si en la actividad te preguntan dónde ocurre, la respuesta casi siempre es la mitocondria.', '¿Querés que te haga tres preguntas para practicar?']],
  ];
  let n = 0;
  const or = (t) => `<span class="oracion" data-oracion="${n++}">${t}</span>`;
  const bloque = ([tipo, cont, pie]) => {
    if (tipo === 'h3') return `<h3>${cont.map(or).join(' ')}</h3>`;
    if (tipo === 'p') return `<p>${cont.map(or).join(' ')}</p>`;
    if (tipo === 'ul') return `<ul>${cont.map((li) => `<li><strong>${or(li[0])}</strong> ${li.slice(1).map(or).join(' ')}</li>`).join('')}</ul>`;
    return `<blockquote><p>${cont.map(or).join(' ')}</p><footer>${or(pie + '.')}</footer></blockquote>`;
  };
  FM.foxy = () => { n = 0; return `<div class="app">${FM.nav('foxy')}<main class="principal chat" id="contenido" tabindex="-1">
    ${tapa()}
    <header class="chat-cab">
      <div class="quien"><img src="img/foxy-mark-128.webp" alt="" width="40" height="40"><div><h1>Foxy</h1><p class="ctx"><span class="etq info">${i('folder')}Biología: la célula</span><span class="tenue">2 materiales como fuente</span></p></div></div>
      <div class="acciones"><button type="button" class="btn ch">${i('tools', 's')}Herramientas</button><button type="button" class="btn ch">${i('history', 's')}Historial</button><button type="button" class="btn ch">${i('plus', 's')}Nueva conversación</button></div>
    </header>
    <div class="hilo">
      <h2 class="sr">Conversación</h2>
      <div class="msj-yo"><span class="sr">Vos: </span>¿Me explicás cómo hace la célula para obtener energía? Mañana entrego la actividad y no lo termino de entender.</div>
      <article class="msj-foxy" aria-label="Respuesta de Foxy">
        <img src="img/foxy-mark-128.webp" alt="" width="36" height="36">
        <div class="globo">
          <div class="prosa" id="respuesta">${RESPUESTA.map(bloque).join('')}</div>
          <div class="acc-resp" id="acciones-respuesta">
            <button type="button" class="btn ch" data-copiar>${i('copy', 's')}<span>Copiar</span></button>
            <span data-lugar-escuchar></span>
            <button type="button" class="btn ch" data-otra>${i('refresh', 's')}Otra versión</button>
            <p class="estado" data-estado-resp></p>
            <p class="sr" aria-live="polite" data-aviso-voz></p>
          </div>
        </div>
      </article>
    </div>
    <div class="redactor-caja">
      <form class="redactor" data-redactor>
        <label class="sr" for="mensaje">Escribile a Foxy</label>
        <textarea class="area" id="mensaje" rows="1" placeholder="Escribile a Foxy"></textarea>
        <div class="pie">
          <button type="button" class="btn ch">${i('attach', 's')}Fuentes</button>
          <span class="saldo"><span>Saldo de IA: 18 % usado</span><span class="barra cuota" role="img" aria-label="18 por ciento usado" style="display:block"><i style="width:18%;background:var(--fmr-brasa)"></i></span></span>
          <button type="submit" class="enviar" aria-label="Enviar" disabled>${i('arrowR')}</button>
        </div>
      </form>
      <p class="descargo">Foxy puede equivocarse. Revisá lo importante con tu docente.</p>
    </div>
  </main></div>`; };

  /* ---------- Acceso ---------- */
  FM.acceso = () => `
    <div class="acceso">
      <div class="escena oscuro" aria-hidden="true">
        <img class="wm" src="img/wordmark-crema.svg" alt="" width="120" height="26">
        <div class="pila"><h2>Tu aula, tu estudio y Foxy en un mismo lugar.</h2><p>Entrá para ver qué tenés para hoy.</p></div>
        <img class="foxy" src="img/foxy-libros.webp" alt="">
      </div>
      <main class="lado" id="contenido" tabindex="-1">
        <button type="button" class="btn esquina" data-abre-acc aria-haspopup="dialog" aria-expanded="false">${i('acc')}Accesibilidad</button>
        <form novalidate data-acceso>
          <div class="pila s"><h1>Iniciá sesión</h1><p class="sub">Usá el correo con el que te registraste.</p></div>
          <div class="nota error" role="alert" hidden data-error-acceso>${i('warning')}<p><strong>Faltan datos:</strong> escribí tu correo y tu contraseña para entrar.</p></div>
          <div class="campo"><label for="correo">Correo</label><input class="entrada" id="correo" type="email" autocomplete="username" placeholder="nombre@ejemplo.com"></div>
          <div class="campo"><label for="clave">Contraseña</label><input class="entrada" id="clave" type="password" autocomplete="current-password" aria-describedby="clave-ayuda"><p class="ayuda" id="clave-ayuda">Tiene entre 16 y 128 caracteres.</p></div>
          <button type="submit" class="btn primario gr ancho">Ingresar</button>
          <p class="fila envuelve sep"><a class="enlace" href="#/acceso">Olvidé mi contraseña</a><a class="enlace" href="#/acceso">Crear una cuenta</a></p>
        </form>
      </main>
    </div>`;

  /* ---------- Mi perfil ---------- */
  const NOMBRES = {
    textSize: (v) => `Tamaño ${v} %`,
    contrast: (v) => ({ auto: 'Contraste automático', normal: 'Contraste normal', high: 'Contraste alto' }[v]),
    font: (v) => ({ default: 'Fuente FoxMind', legible: 'Fuente de alta legibilidad', dyslexia: 'Fuente para dislexia' }[v]),
    spacing: (v) => ({ normal: 'Espaciado normal', wide: 'Espaciado amplio' }[v]),
    motion: (v) => ({ auto: 'Movimiento automático', reduced: 'Movimiento reducido' }[v]),
  };
  FM.resumenAcc = () => { const p = FMAcc.leer(); return Object.keys(NOMBRES).map((k) => `<li class="etq${p[k] !== FMAcc.CATALOGO[k][0] ? ' info' : ''}">${NOMBRES[k](p[k])}</li>`).join(''); };
  FM.perfil = () => marco('perfil', `
    <header class="yo-cab"><span class="av gr">TE</span><div><h1>Mi perfil</h1><p class="sub">Tomás Ejemplo · Estudiante</p></div></header>
    <section class="tarjeta" aria-labelledby="t-acc">
      <div class="tarjeta-cab"><div><h2 id="t-acc">Accesibilidad</h2><p class="tenue">Cómo se ve y se lee FoxMind para vos. Se guarda en tu cuenta y tu docente no lo ve.</p></div></div>
      <ul class="resumen-acc" data-resumen-acc aria-label="Lo que tenés elegido">${FM.resumenAcc()}</ul>
      <button type="button" class="btn primario" style="margin-top:1rem" data-abre-acc aria-haspopup="dialog" aria-expanded="false">${i('acc')}Cambiar accesibilidad</button>
    </section>
    <section class="tarjeta" aria-labelledby="t-datos">
      <div class="tarjeta-cab"><h2 id="t-datos">Tus datos</h2><button type="button" class="btn ch">${i('edit', 's')}Editar</button></div>
      <dl>
        <div class="dato"><dt>Nombre</dt><dd>Tomás</dd></div>
        <div class="dato"><dt>Apellido</dt><dd>Ejemplo</dd></div>
        <div class="dato"><dt>Correo</dt><dd>tomas.ejemplo@foxmind.example</dd></div>
      </dl>
    </section>`, 'angosta');

  FM.fuera = (ruta) => marco(ruta, `
    <section class="tarjeta pila"><h1>Esta pantalla no está en la maqueta</h1><p>La maqueta muestra Inicio, un aula, Foxy, el acceso y Mi perfil. Alcanzan para ver cómo cambia FoxMind con cada opción de accesibilidad.</p><a class="btn primario" style="align-self:flex-start" href="#/inicio">Volver a Inicio</a></section>`, 'angosta');
})();
