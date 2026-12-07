/* Inicio (docente y estudiante) y Mis aulas. */
(() => {
  const { icon, esc, $, $$ } = FM; const D = window.FM_DATA; const S = FM.S;
  const HOY = { dia: 5, largo: 'Sábado 5 de diciembre' };
  FM.HOY = HOY;
  const est = (id) => D.estudiantes.find((e) => e.id === id);
  FM.est = est;
  FM.av = (e, cls = '') => `<span class="av ${cls} c${(e.nombre.length % 4) + 1}">${e.nombre.split(' ').map((p) => p[0]).join('').slice(0, 2)}</span>`;

  /* Banda de bienvenida. Cada rol tiene su paisaje de marca (la escuela, la biblioteca); Foxy va delante.
     El texto y los botones salen del estado: nunca anuncian algo que ya se hizo. */
  FM.banda = ({ titulo, texto, acciones, pose = 'foxy-sillon.webp', sobre = HOY.largo, escena = '' }) => `
    <section class="banda ${escena ? 'con-escena' : ''}" ${escena ? `style="background-image:url('${FM.img(escena)}')"` : ''}><div class="banda-txt"><p class="banda-sobre">${esc(sobre)}</p><h1>${esc(titulo)}</h1><p class="banda-rec">${texto}</p><div class="fila envuelve">${acciones}</div></div>
      ${escena ? '' : '<svg class="banda-camino" viewBox="0 0 520 220" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 190 C 110 150, 170 215, 280 170 S 430 110, 530 140" /></svg>'}
      <img class="banda-foxy" src="${FM.img(pose)}" alt="" aria-hidden="true"></section>`;
  const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  const semanaTira = () => { const ds = ['L', 'M', 'M', 'J', 'V', 'S', 'D']; return `<ol class="semana">${ds.map((d, i) => { const dia = i === 0 ? 30 : i; const ev = i > 0 && FM.agendaDia(dia).length > 0; return `<li class="${dia === HOY.dia ? 'hoy' : ''}"><span>${d}</span><b class="num">${dia}</b>${ev ? '<i></i>' : ''}</li>`; }).join('')}</ol>`; };
  const detalle = (a) => (a.cuenta ? (porCorregir() ? `${pl(porCorregir(), 'entrega espera', 'entregas esperan')}` : 'Ya no quedan entregas por corregir') : a.d);
  FM.evDetalle = (a) => detalle(a);
  FM.diaLista = (dia, vacio) => { const evs = FM.agendaDia(dia); return evs.length ? `<ol class="horario">${evs.map((a) => `<li class="${a.tipo} ${FM.evCls(a)}"><time class="num">${a.todoDia ? 'Todo el día' : a.h}</time><div><strong>${esc(a.t)}</strong><small>${esc(detalle(a))}${a.fin && !a.todoDia ? ` · hasta las ${a.fin}` : ''}</small></div></li>`).join('')}</ol>` : `<p class="tenue">${vacio}</p>`; };
  const tarjetaDia = () => `<section class="tarjeta"><header><div><h2>Hoy</h2><p class="tenue">${HOY.largo}</p></div><a class="enlace" href="#/agenda">Ver agenda</a></header>
      ${semanaTira()}<div style="margin-top:16px">${FM.diaLista(HOY.dia, 'No tenés nada agendado para hoy.')}</div>
      <button class="btn ch ancho" style="margin-top:14px" data-act="evento-nuevo">${icon('plus', 's')}Crear evento</button></section>`;
  /* Estudiante: hoy suele estar vacío, así que la tarjeta muestra los cierres de los próximos siete días. */
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const tarjetaSemana = () => { const evs = FM.agendaProx(HOY.dia, 4, (a) => a.mio || FM.aulasMias().some((x) => x.id === a.aula));
    return `<section class="tarjeta"><header><div><h2>Lo que viene</h2><p class="tenue">Cierres y lo que agendaste</p></div><a class="enlace" href="#/agenda">Ver agenda</a></header>${semanaTira()}
      <div style="margin-top:16px">${evs.length ? `<ol class="horario">${evs.map((a) => { const x = a.act && D.actividades.find((y) => y.id === a.act), lista = x && FM.estadoAct(x)[1] === 'ok'; return `<li class="${a.tipo} ${FM.evCls(a)} ${lista ? 'hecho' : ''}"><time>${DIAS[(a.dia + 1) % 7]} ${a.dia}</time><div><strong>${esc(a.t)}</strong><small>${lista ? `${FM.estadoAct(x)[0]} · ya no tenés que hacer nada` : `${esc(a.d)} · ${a.h}`}</small></div></li>`; }).join('')}</ol>` : '<p class="tenue">No tenés cierres ni recordatorios por delante.</p>'}</div>
      <button class="btn ch ancho" style="margin-top:14px" data-act="evento-nuevo">${icon('plus', 's')}Crear evento</button></section>`; };

  /* ---------- Inicio docente ---------- */
  let filtroSem = 'todas', pestAcomp = 'entregas';
  const SEG = [['aldia', 'Al día', 'var(--pino)'], ['atencion', 'Para mirar', 'var(--sol)'], ['prioridad', 'Prioridad', '#D2493B'], ['sinEvidencia', 'Sin evidencia', 'var(--linea-fuerte)']];
  const conPendientes = () => D.actividades.filter((a) => a.estado === 'Publicada' && a.sinCorregir && FM.aulasMias().some((x) => x.id === a.aula)).sort((a, b) => b.sinCorregir - a.sinCorregir);
  const porCorregir = () => conPendientes().reduce((n, a) => n + a.sinCorregir, 0);
  /* La entrega más antigua sin nota de una actividad: a esa lleva «Corregir». */
  const sigEntrega = (a) => D.entregas.find((e) => e.act === a.id && !FM.notas[`${a.id}-${e.est}`]) || D.entregas.find((e) => e.act === a.id);
  function semaforo() {
    const base = S.cuenta ? { aldia: 0, atencion: 0, prioridad: 0, sinEvidencia: 0 } : filtroSem === 'foto' ? { aldia: 14, atencion: 3, prioridad: 0, sinEvidencia: 1 } : filtroSem === 'mat' ? D.semaforo : filtroSem === 'todas' ? { aldia: 29, atencion: 7, prioridad: 3, sinEvidencia: 3 } : { aldia: 0, atencion: 0, prioridad: 0, sinEvidencia: 0 };
    const total = Object.values(base).reduce((a, b) => a + b, 0);
    const lista = !S.cuenta && (filtroSem === 'todas' || filtroSem === 'mat') ? D.estudiantes.filter((e) => e.estado === 'prioridad' || e.estado === 'atencion').sort((a, b) => (a.estado === 'prioridad' ? -1 : 1) - (b.estado === 'prioridad' ? -1 : 1)) : [];
    return `<section class="tarjeta" id="semaforo"><header><div><h2>Semáforo de acompañamiento</h2><p class="tenue">${pl(total, 'estudiante', 'estudiantes')} · según notas publicadas y entregas a término</p></div>
        ${FM.sel({ value: filtroSem, on: 'filtro-sem', compact: true, label: 'Aula', icono: 'filter', options: [{ v: 'todas', l: 'Todas mis aulas' }, ...FM.aulasMias().map((a) => ({ v: a.id, l: a.nombre, s: a.grupo }))] })}</header>
      ${total ? `<div class="sem-barra" role="img" aria-label="${SEG.map(([k, l]) => `${base[k]} ${l.toLowerCase()}`).join(', ')}">${SEG.map(([k, , c]) => base[k] ? `<i style="flex:${base[k]};background:${c}"></i>` : '').join('')}</div>
      <ul class="sem-leyenda">${SEG.map(([k, l, c]) => `<li><i style="background:${c}"></i><b class="num">${base[k]}</b> ${l}</li>`).join('')}</ul>` : ''}
      ${lista.length ? `<h3 class="sem-tit">Para mirar primero</h3><div>${lista.map((e) => `<a class="renglon" href="#/aula/mat/estudiantes/${e.id}">${FM.av(e)}<span class="crece"><strong>${esc(e.nombre)}</strong><small>${esc(e.motivo)} · 3.°A</small></span><span class="etq ${D.estados[e.estado][1]}"><i></i>${D.estados[e.estado][0]}</span>${icon('chevR', 's')}</a>`).join('')}</div>`
        : `<div class="pozo fila" style="margin-top:16px">${icon(total ? 'check' : 'users')}<span>${total ? 'En esta aula nadie necesita una mirada urgente.' : 'Todavía no hay estudiantes. Compartí el código del aula para que entren.'}</span></div>`}</section>`;
  }
  function porAcompanar() {
    const sinC = conPendientes(), nE = porCorregir(), cons = S.cuenta ? [] : D.consultas, nC = cons.length;
    const cuerpo = pestAcomp === 'entregas'
      ? (sinC.length ? sinC.map((a) => { const e = sigEntrega(a); return `<div class="renglon"><span class="crece"><strong>${esc(a.titulo)}</strong><small>${a.tipo} · ${D.aulas[a.aula].grupo}${e ? ` · la más antigua llegó ${e.cuando.toLowerCase()}` : ''}</small></span><span class="cuenta neutra" aria-label="${a.sinCorregir} sin corregir">${a.sinCorregir}</span><a class="btn ch" href="#/corregir/${a.id}/${e ? e.est : 'e3'}">Corregir</a></div>`; }).join('')
        : `<div class="pozo fila">${icon('check')}<span>No hay entregas esperando tu devolución. Cuando alguien entregue, aparece acá.</span></div>`)
      : !cons.length ? `<div class="pozo fila">${icon('chat')}<span>Nadie dejó una consulta todavía.</span></div>` : cons.map((c) => `<a class="renglon" href="#/aula/${c.aula}/muro">${FM.av(est(c.est))}<span class="crece"><strong>${esc(est(c.est).nombre)}</strong><small>«${esc(c.txt)}» · ${c.cuando}</small></span>${icon('chevR', 's')}</a>`).join('');
    return `<section class="tarjeta" id="acomp"><header><h2>Por acompañar</h2><div class="seg" role="tablist"><button role="tab" aria-selected="${pestAcomp === 'entregas'}" data-act="pest-acomp" data-v="entregas">Entregas <span class="cuenta ${pestAcomp === 'entregas' && nE ? '' : 'neutra'}">${nE}</span></button><button role="tab" aria-selected="${pestAcomp === 'consultas'}" data-act="pest-acomp" data-v="consultas">Consultas <span class="cuenta ${pestAcomp === 'consultas' ? '' : 'neutra'}">${nC}</span></button></div></header><div>${cuerpo}</div></section>`;
  }
  FM.actions['filtro-sem'] = (v) => { filtroSem = v; $('#semaforo').outerHTML = semaforo(); };
  FM.actions['pest-acomp'] = (b) => { pestAcomp = b.dataset.v; $('#acomp').outerHTML = porAcompanar(); };
  const camino = (pasos) => `<section class="tarjeta"><h2 style="margin-bottom:14px">Cómo sigue</h2><ol class="camino">${pasos.map(([t, d], i) => `<li class="${i === 0 ? 'ahora' : ''}"><b>${i + 1}</b><div><strong>${t}</strong><small>${d}</small></div></li>`).join('')}</ol></section>`;
  const misAulas = (fila) => { const as = FM.aulasMias(); return `<section class="tarjeta"><header><h2>Tus aulas</h2><a class="enlace" href="#/aulas">Ver todas</a></header>${as.length ? as.map(fila).join('') : `<p class="tenue">Todavía no estás en ningún aula.</p>`}</section>`; };

  FM.ruta('/inicio', () => {
    if (S.cuenta && !FM.aulasMias().length) return { nav: 'inicio', titulo: 'Inicio', html: `<div class="pagina">${FM.banda({ escena: 'inicio-docente-1200.webp', titulo: `Te damos la bienvenida, ${FM.yo().pila}`, texto: 'Tu cuenta ya está lista. El primer paso es crear un aula: Foxy te ayuda a armar el recorrido a partir de tu programa.', pose: 'foxy-warm.webp', acciones: `<button class="btn primario gr" data-act="crear-aula">${icon('plus')}Crear mi primera aula</button><a class="btn gr" href="#/foxy">Conocer a Foxy</a>` })}
      ${camino([['Creá tu aula', 'Nombre, grupo y programa. Lleva unos 3 minutos.'], ['Invitá a tu grupo', 'Con un código o por correo.'], ['Publicá tu primera actividad', 'A mano o con una propuesta de Foxy que vos revisás.']])}</div>` };
    const n = porCorregir(), a = conPendientes()[0], e = a && sigEntrega(a), clase = !S.cuenta && D.agenda.find((x) => x.dia === HOY.dia && x.tipo === 'clase'), aula1 = FM.aulasMias()[0]?.id || 'mat';
    const hoy = clase ? ` Hoy tenés ${clase.t.charAt(0).toLowerCase()}${clase.t.slice(1)} a las ${clase.h.replace(/^0/, '')}.` : '';
    const texto = n ? `<strong>${pl(n, 'entrega', 'entregas')} de ${D.aulas[a.aula].grupo}</strong> ${n === 1 ? 'espera' : 'esperan'} tu devolución${e ? `; la más antigua llegó ${e.cuando.toLowerCase()}` : ''}.${hoy}` : `<strong>Estás al día:</strong> no hay entregas esperando tu devolución.${hoy}`;
    const foxy = `<a class="btn gr" href="#/foxy"><img src="${FM.img('foxy-mark-128.webp')}" alt="" width="22">Preparar con Foxy</a>`;
    return { nav: 'inicio', titulo: 'Inicio', html: `<div class="pagina">
      ${FM.banda({ escena: 'inicio-docente-1200.webp', pose: n ? 'foxy-sillon.webp' : 'foxy-exito.webp', titulo: `Hola, ${FM.yo().pila}`, texto, acciones: n ? `<a class="btn primario gr" href="#/corregir/${a.id}/${e ? e.est : 'e3'}">Corregir entregas</a><button class="btn gr" data-act="na-elegir" data-aula="${aula1}">${icon('plus')}Crear actividad</button>${foxy}` : `<a class="btn primario gr" href="#/actividad-nueva/${aula1}">${icon('plus')}Crear actividad</a>${foxy}` })}
      <div class="dos"><div class="pila l">${semaforo()}${porAcompanar()}</div>
        <div class="pila l">${tarjetaDia()}${misAulas((x) => { const t = x.plan.reduce((m, u) => m + u.temas.length, 0); return `<a class="renglon" href="#/aula/${x.id}/plan"><img class="mini-portada" src="${FM.img(x.portada)}" alt=""><span class="crece"><strong>${esc(x.nombre)}</strong><small>${x.grupo} · ${x.dados} de ${t} temas dados</small><div class="barra" style="margin-top:6px"><i style="width:${(x.dados / t) * 100}%"></i></div></span></a>`; })}</div></div></div>` };
  }, 'docente');

  /* ---------- Inicio estudiante ---------- */
  const diaDe = (a) => parseInt(a.venceCorto, 10) || 99;
  const QUE = { 'Trabajo práctico': 'el trabajo práctico', Cuestionario: 'el cuestionario', Evaluación: 'la evaluación' };
  FM.ruta('/inicio', () => {
    const aulas = FM.aulasMias(), mias = D.actividades.filter((a) => a.estado === 'Publicada' && aulas.some((x) => x.id === a.aula));
    const pend = mias.filter((a) => FM.estadoAct(a)[1] !== 'ok').sort((a, b) => diaDe(a) - diaDe(b)), notas = mias.filter((a) => FM.miNota(a.id));
    const filaAula = (a) => `<a class="renglon" href="#/aula/${a.id}/plan"><img class="mini-portada" src="${FM.img(a.portada)}" alt=""><span class="crece"><strong>${esc(a.nombre)}</strong><small>${a.grupo} · ${esc(a.docente)}</small></span>${icon('chevR', 's')}</a>`;
    if (S.cuenta && !aulas.length && !FM.carpetasMias().length) return { nav: 'inicio', titulo: 'Inicio', html: `<div class="pagina">${FM.banda({ escena: 'inicio-estudiante-1200.webp', pose: 'foxy-warm.webp', titulo: `Te damos la bienvenida, ${FM.yo().pila}`, texto: 'Tu cuenta ya está lista. Si tu docente te pasó un código, usalo para entrar a su aula. También podés empezar por tu cuenta con una carpeta de estudio.', acciones: `<button class="btn primario gr" data-act="unirse">${icon('key')}Ingresar con un código</button><button class="btn gr" data-act="crear-carpeta">${icon('folder')}Crear una carpeta de estudio</button>` })}
      ${camino([['Entrá a tu aula', 'Con el código de 8 caracteres que te da tu docente.'], ['Mirá qué tenés que entregar', 'Tus actividades aparecen acá, ordenadas por fecha de cierre.'], ['Estudiá con Foxy', 'Armá una carpeta y practicá los temas a tu ritmo.']])}</div>` };
    const p = pend[0];
    const texto = p ? `Tenés <strong>${pl(pend.length, 'actividad abierta', 'actividades abiertas')}</strong>. ${pend.length === 1 ? 'Es' : 'La que cierra primero es'} «${esc(p.titulo)}»: vence ${p.vence.charAt(0).toLowerCase()}${p.vence.slice(1).replace(' · ', ' a las ')}.`
      : mias.length ? '<strong>Estás al día:</strong> entregaste todo lo que tenías abierto. Buen momento para repasar a tu ritmo.' : 'Todavía no tenés actividades. Cuando tu docente publique una, la vas a ver acá.';
    const estudio = `<a class="btn gr" href="#/estudio">${icon('folder')}Repasar en Mi estudio</a>`;
    return { nav: 'inicio', titulo: 'Inicio', html: `<div class="pagina">
      ${FM.banda({ escena: 'inicio-estudiante-1200.webp', titulo: `Hola, ${FM.yo().pila}`, pose: p ? 'foxy-libros.webp' : 'foxy-exito.webp', texto, acciones: p ? `<a class="btn primario gr" href="#/actividad/${p.id}">Seguir con ${QUE[p.tipo] || 'la actividad'}</a>${estudio}` : `<a class="btn primario gr" href="#/estudio">${icon('folder')}Repasar en Mi estudio</a>` })}
      <div class="dos"><div class="pila l">
        ${notas.length ? `<section class="tarjeta"><header><div><h2>Devoluciones nuevas</h2><p class="tenue">Lo que tu docente ya te corrigió</p></div></header>${notas.map((a) => `<a class="renglon" href="#/actividad/${a.id}"><span class="nota-mini num">${String(FM.miNota(a.id).n).replace('.', ',')}</span><span class="crece"><strong>${esc(a.titulo)}</strong><small>${a.tipo} · ${esc(D.aulas[a.aula].nombre)}${FM.miNota(a.id).dev ? ' · con devolución escrita' : ''}</small></span>${icon('chevR', 's')}</a>`).join('')}</section>` : ''}
        <section class="tarjeta"><header><div><h2>Lo que tenés abierto</h2><p class="tenue">${pend.length ? 'Ordenado por fecha de cierre' : 'Acá aparecen tus actividades sin entregar'}</p></div></header>
          ${pend.length ? `<div class="pend">${pend.map((a, i) => { const [f1, f2 = ''] = a.venceCorto.split(' '), e = FM.miEntrega(a.id), q = FM.miQuiz(a.id), h = q ? q.r.filter(Boolean).length : 0, nq = FM.pregsDe(a.id).length, empezada = a.tipo === 'Trabajo práctico' ? !!e?.archivos.length : !!h;
            return `<a class="pend-item" href="#/actividad/${a.id}"><div class="pend-fecha ${i === 0 ? 'cerca' : ''}"><b class="num">${f1}</b><span>${f2}</span></div>
            <div class="crece"><span class="tenue">${a.tipo} · ${esc(D.aulas[a.aula].nombre)}</span><strong>${esc(a.titulo)}</strong>
              ${a.tipo === 'Trabajo práctico' ? `<span class="tenue">${e?.archivos.length ? `Borrador guardado · ${pl(e.archivos.length, 'archivo cargado', 'archivos cargados')}, falta entregar` : 'Todavía no subiste tu archivo'}</span>` : h ? `<div class="fila" style="margin-top:6px"><div class="barra crece" style="max-width:200px"><i style="width:${(h / nq) * 100}%"></i></div><span class="tenue">${h} de ${nq} respondidas</span></div>` : `<span class="tenue">${pl(nq, 'pregunta', 'preguntas')} · todavía no empezaste</span>`}</div>
            <span class="btn ch ${i === 0 ? 'oscuro' : ''}">${empezada ? 'Continuar' : 'Empezar'}</span></a>`; }).join('')}</div>`
            : `<div class="vacio"><img src="${FM.img('success-320.webp')}" alt="" aria-hidden="true"><div><h3>${mias.length ? 'No te queda nada por entregar' : 'Todavía no hay actividades'}</h3><p>${mias.length ? 'Cuando tu docente publique otra actividad, aparece acá con su fecha de cierre.' : 'Cuando tu docente publique una, aparece acá con su fecha de cierre.'}</p></div></div>`}</section>
        ${S.cuenta ? '' : `<section class="tarjeta"><header><div><h2>Seguí donde dejaste</h2><p class="tenue">Tu estudio en «Matemática: Ecuaciones»</p></div><a class="enlace" href="#/estudio">Mi estudio</a></header>
          <div class="fila" style="align-items:flex-start;gap:16px"><img class="mini-portada gr" src="${FM.img('math-640.webp')}" alt=""><div class="crece"><strong>Ecuaciones con paréntesis y denominadores numéricos</strong><p class="tenue">Ayer practicaste 5 preguntas y acertaste 3. Foxy te sugiere repasar los denominadores antes de seguir.</p>
            <div class="fila envuelve" style="margin-top:10px"><a class="btn ch" href="#/carpeta/mat">Repasar este tema</a><a class="btn ch plano" href="#/carpeta/mat">Ver mi mapa de temas</a></div></div></div></section>`}</div>
        <div class="pila l">${tarjetaSemana()}${misAulas(filaAula)}</div></div></div>` };
  }, 'estudiante');

  /* ---------- Mis aulas ---------- */
  let pestAulas = 'activas';
  const tarjetaAula = (a) => { const t = a.plan.reduce((n, u) => n + u.temas.length, 0); return `<a class="aula-t" href="#/aula/${a.id}/plan"><img src="${FM.img(a.portada)}" alt=""><div class="aula-t-c"><span class="tenue">${esc(a.materia)} · ${esc(a.grupo)}</span><h3>${esc(a.nombre)}</h3>
      <div class="fila sep tenue" style="margin-top:12px"><span>${a.dados} de ${t} temas dados</span><span>${S.rol === 'docente' ? `${a.estudiantes} estudiantes` : esc(a.docente)}</span></div><div class="barra" style="margin-top:6px"><i style="width:${(a.dados / t) * 100}%"></i></div></div></a>`; };
  FM.ruta('/aulas', () => {
    const doc = S.rol === 'docente', aulas = FM.aulasMias();
    const cuerpo = pestAulas === 'activas' ? `<div class="grilla-aulas">${aulas.map(tarjetaAula).join('')}${doc ? `<button class="aula-nueva" data-act="crear-aula">${icon('plus', 'l')}<strong>Crear aula</strong><span class="tenue">A partir de tu programa o a mano</span></button>` : ''}</div>`
      : pestAulas === 'borradores' ? (FM.borradoresMios('aula').length ? `<div class="tarjeta">${FM.borradoresMios('aula').map(FM.borradorFila).join('')}</div>` : `<div class="tarjeta"><div class="vacio"><img src="${FM.img('empty-320.webp')}" alt="" aria-hidden="true"><div><h3>No tenés aulas a medio crear</h3><p>Si salís del asistente con «Guardar y salir», tu aula queda acá para retomarla en el paso donde la dejaste.</p><button class="btn primario" data-act="crear-aula">${icon('plus', 's')}Crear aula</button></div></div></div>`)
        : `<div class="tarjeta"><div class="vacio"><img src="${FM.img('empty-320.webp')}" alt="" aria-hidden="true"><div><h3>No archivaste ninguna aula</h3><p>Cuando termine un ciclo, archivá el aula desde sus ajustes. Queda guardada acá con todo su historial y sin recibir entregas nuevas.</p></div></div></div>`;
    return { nav: 'aulas', titulo: 'Mis aulas', html: `<div class="pagina"><div class="cab"><div><h1>Mis aulas</h1><p class="sub">${doc ? `${aulas.length} aulas activas · ${aulas.reduce((n, a) => n + a.estudiantes, 0)} estudiantes` : (aulas.length ? `Estás en ${pl(aulas.length, 'aula', 'aulas')}` : 'Entrá con el código que te pasa tu docente')}</p></div>
        ${doc ? `<button class="btn primario" data-act="crear-aula">${icon('plus')}Crear aula</button>` : `<button class="btn primario" data-act="unirse">${icon('key')}Ingresar con un código</button>`}</div>
      ${doc ? `<div class="pest" role="tablist">${[['activas', 'Activas', aulas.length], ['borradores', 'Borradores', FM.borradoresMios('aula').length], ['archivadas', 'Archivadas', 0]].map(([v, l, n]) => `<button role="tab" aria-selected="${pestAulas === v}" data-act="pest-aulas" data-v="${v}">${l} <span class="cuenta neutra">${n}</span></button>`).join('')}</div>` : (S.invitacion || D.aulas.esc || S.cuenta ? '' : `<div class="tarjeta invitacion"><span class="av gr c1">AE</span><div class="crece"><strong>Te invitaron a «Taller de escritura»</strong><p class="tenue">Prof. Ana Ensayo · Lengua · 3.°A</p></div><button class="btn plano igual" data-act="rechazar-inv">Ahora no</button><button class="btn oscuro igual" data-act="aceptar-inv">Sumarme</button></div>`)}
      ${doc ? cuerpo : aulas.length ? `<div class="grilla-aulas">${aulas.map(tarjetaAula).join('')}</div>` : `<div class="tarjeta"><div class="vacio"><img src="${FM.img('empty-320.webp')}" alt="" aria-hidden="true"><div><h3>Todavía no estás en ningún aula</h3><p>Pedile a tu docente el código de 8 caracteres y entrá con el botón de arriba. Mientras tanto podés estudiar por tu cuenta en una carpeta.</p><a class="btn" href="#/estudio">Ir a Mi estudio</a></div></div></div>`}</div>` };
  });
  FM.actions['pest-aulas'] = (b) => { pestAulas = b.dataset.v; FM.render(); };
  /* Sumarse a un aula la agrega de verdad: aparece en Mis aulas, en el menú y en el inicio. */
  const sumarme = () => { const a = D.invitacion; D.aulas[a.id] = a; a.sumada = true; S.invitacion = 'aceptada'; FM.render(); FM.toast({ title: `Ya sos parte de «${a.nombre}»`, text: 'La encontrás en Mis aulas y en el menú.', action: { label: 'Abrir el aula', fn: () => FM.go(`#/aula/${a.id}/plan`) } }); };
  FM.actions['aceptar-inv'] = sumarme;
  FM.actions['rechazar-inv'] = () => { S.invitacion = 'rechazada'; FM.render(); FM.toast({ type: 'info', title: 'Dejamos la invitación de lado', action: { label: 'Deshacer', fn: () => { S.invitacion = ''; FM.render(); } } }); };
  FM.actions.unirse = () => {
    const c = FM.dialog({ title: 'Ingresar a un aula', sub: 'Tu docente te pasa el código. Tiene 8 caracteres.', body: `<div class="campo"><label for="cod">Código del aula</label><input class="entrada codigo" id="cod" maxlength="9" placeholder="XXXX-XXXX" autocomplete="off" autofocus><span class="ayuda">Para probar: W8RT-3ESC</span></div><div id="cod-res"></div>`, footer: `<button class="btn plano" data-act="cerrar">Cancelar</button><button class="btn primario" id="cod-ok">Buscar aula</button>` });
    const inp = $('#cod', c.caja); inp.addEventListener('input', () => { const v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); inp.value = v.length > 4 ? `${v.slice(0, 4)}-${v.slice(4)}` : v; });
    $('#cod-ok', c.caja).onclick = async () => {
      if (inp.value.length < 9) { inp.setAttribute('aria-invalid', 'true'); return FM.toast({ type: 'error', title: 'Al código le faltan caracteres', text: 'Son 8, en dos grupos de 4.' }); }
      if (inp.value !== D.invitacion.codigo) { inp.setAttribute('aria-invalid', 'true'); inp.focus(); return FM.toast({ type: 'error', title: 'No encontramos un aula con ese código', text: 'Revisalo con tu docente: se confunden la O con el 0 y la I con el 1.' }); }
      if (D.aulas.esc) { c.close(); return FM.toast({ type: 'info', title: 'Ya estás en esa aula', action: { label: 'Abrirla', fn: () => FM.go('#/aula/esc/plan') } }); }
      $('#cod-res', c.caja).innerHTML = `<div class="pozo fila"><img class="mini-portada" src="${FM.img('literature-640.webp')}" alt=""><span class="crece"><strong>Taller de escritura</strong><br><span class="tenue">Prof. Ana Ensayo · 3.°A · 22 estudiantes</span></span></div>`;
      $('#cod-ok', c.caja).textContent = 'Sumarme a esta aula'; $('#cod-ok', c.caja).onclick = () => { c.close(); sumarme(); };
    };
  };
})();
