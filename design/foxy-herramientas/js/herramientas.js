/* Las ventanas: qué pide cada herramienta, en qué se apoya y cómo va a quedar. */
(() => {
  const FH = window.FH; const { icon, esc, $, $$ } = FH;

  const nota = (ej) => ({ k: 'nota', tipo: 'texto', rot: '¿Algo más que Foxy tenga que saber?', ej, opcional: true });
  const grupo = { k: 'grupo', tipo: 'una', rot: 'Cómo viene el grupo con este tema', ops: [['cuesta', 'Le está costando', 'Más pasos y apoyo'], ['bien', 'Viene bien', 'Ritmo habitual'], ['adelante', 'Va adelantado', 'Menos ayuda, más desafío']] };
  const dificultad = { k: 'dificultad', tipo: 'una', rot: 'Dificultad', ops: [['facil', 'Inicial', 'Números chicos y pasos guiados'], ['medio', 'Intermedia', 'Lo que pide el programa'], ['alto', 'Desafiante', 'Combina más de una idea']] };

  const fichaDe = (id) => FH.dib('h', id);
  FH.lamina = fichaDe;
  FH.reparto = (v) => v.t || FH.tiempos(v.dur, v.momento);

  FH.H = {
    plan: { nombre: 'Planificar una clase', corto: 'Plan de clase', sub: 'Con lo que vas a decir, preguntar y repartir', ic: 'calendar', tono: 'lago', parte: 'La clase', ok: 'Armar el plan',
      def: { grupo: 'bien', momento: 'presentar', dur: 80, modo: 'parejas', trae: ['ficha', 'ticket'], recursos: ['pizarron', 'fotocopias'] },
      quien: [{ k: 'momento', tipo: 'una', rot: 'En qué momento del tema están', ops: [['presentar', 'Presentarlo', 'Primera vez'], ['practicar', 'Practicarlo', 'Ya lo vieron'], ['repasar', 'Repasarlo', 'Antes de evaluar'], ['cerrar', 'Cerrarlo', 'Última clase']] }, grupo], como: [
        { k: 'dur', tipo: 'minutos', reparto: true, rot: 'Cuánto dura', atajos: [40, 60, 80, 120], min: 20, max: 240 },
        { k: 'modo', tipo: 'una', rot: 'Cómo trabaja el grupo', ops: [['solo', 'Individual', '', 'user'], ['parejas', 'En parejas', '', 'users'], ['grupos', 'En grupos', '', 'share']] },
        { k: 'trae', tipo: 'varias', rot: 'Qué te deja listo', ops: [['ficha', 'Ficha del alumno', 'Cuatro consignas para imprimir', 'file'], ['ticket', 'Ticket de salida', 'Dos preguntas para el cierre', 'check'], ['puesta', 'Puesta en común', 'Preguntas y respuestas esperadas', 'chat'], ['adaptacion', 'Apoyo para quien se traba', 'Otra forma de entrar al tema', 'hand']] },
        { k: 'recursos', tipo: 'varias', rot: 'Con qué contás en el aula', ops: [['pizarron', 'Pizarrón'], ['proyector', 'Proyector'], ['celulares', 'Celulares'], ['fotocopias', 'Fotocopias']] },
        nota('Ej.: vienen de una evaluación floja en la unidad 1')] },
    materiales: { nombre: 'Materiales para la clase', corto: 'Materiales para la clase', sub: 'Fichas, tarjetas y tickets listos para imprimir', ic: 'copy', tono: 'sol', parte: 'Materiales', nueva: true, ok: 'Preparar los materiales',
      def: { grupo: 'bien', piezas: ['ficha', 'tarjetas', 'ticket'], tarjetas: 12 },
      quien: [grupo], como: [
        { k: 'piezas', tipo: 'varias', rot: 'Qué necesitás', min1: 'Elegí al menos un material.', ops: [['ficha', 'Ficha del alumno', 'Consignas con espacio para resolver', 'file'], ['tarjetas', 'Tarjetas para recortar', 'Para unir ecuación y solución', 'copy'], ['ticket', 'Ticket de salida', 'Dos preguntas para el cierre', 'check']] },
        { k: 'tarjetas', tipo: 'num', rot: 'Cuántas tarjetas por juego', min: 4, max: 16, paso: 2 },
        nota('Ej.: que la ficha entre en una sola hoja')] },
    apunte: { nombre: 'Preparar un apunte', corto: 'Apunte', sub: 'Un texto para leer, estudiar y volver a consultar', ic: 'book', tono: 'cielo', parte: 'El apunte', ok: 'Preparar el apunte',
      def: { grupo: 'bien', formato: 'apunte', extension: '2', trae: ['ejemplo', 'errores', 'preguntas'] },
      quien: [grupo], como: [
        { k: 'formato', tipo: 'una', rot: 'Qué tipo de texto', ops: [['apunte', 'Apunte', 'Lo esencial, en orden'], ['teorica', 'Guía teórica', 'Por secciones'], ['lectura', 'Guía de lectura', 'Antes, durante y después'], ['ficha', 'Ficha', 'Para repasar rápido']] },
        { k: 'extension', tipo: 'una', rot: 'Qué tan largo', ops: [['1', 'Una hoja', 'Sólo lo central'], ['2', 'Dos hojas', 'Con cómo elegir'], ['3', 'Tres hojas', 'Con casos más difíciles']] },
        { k: 'trae', tipo: 'varias', rot: 'Qué querés que tenga', ops: [['ejemplo', 'Ejemplo resuelto', 'Paso a paso', 'edit'], ['errores', 'Errores comunes', 'Y cómo evitarlos', 'warning'], ['glosario', 'Glosario', 'Palabras del tema', 'list'], ['preguntas', 'Preguntas', 'Para comprobar', 'help']] },
        nota('Ej.: que tenga un ejemplo con plata')] },
    adaptar: { nombre: 'Adaptar un material', corto: 'Material adaptado', sub: 'El mismo objetivo, con distinta ayuda', ic: 'sliders', tono: 'violeta', parte: 'Versiones', nueva: true, ok: 'Adaptar el material', baseUnica: true,
      def: { versiones: ['guiada', 'estandar', 'desafio'] },
      quien: [], como: [
        { k: 'versiones', tipo: 'varias', rot: 'Qué versiones querés', min1: 'Elegí al menos una versión.', ops: [['guiada', 'Más guiada', 'Con pasos para completar'], ['estandar', 'Estándar', 'Como tu material'], ['desafio', 'Con desafío', 'Con un salto más']] },
        nota('Ej.: que las tres se vean igual por fuera')] },
    actividad: { nombre: 'Crear una actividad', corto: 'Actividad', sub: 'Consignas para entregar en el aula', ic: 'edit', tono: 'naranja', parte: 'La actividad', ok: 'Crear la actividad',
      def: { grupo: 'bien', dificultad: 'medio', dur: 60, corr: 'rubrica' },
      quien: [grupo], como: [dificultad,
        { k: 'dur', tipo: 'minutos', rot: 'Cuánto les lleva', atajos: [20, 40, 60, 90], min: 5, max: 240 },
        { k: 'corr', tipo: 'una', rot: 'Cómo la vas a corregir', ops: [['rubrica', 'Con rúbrica', 'Criterios y niveles'], ['nota', 'Con nota', 'De 0 a 10'], ['sin', 'Sin nota', 'Sólo devolución']] },
        nota('Ej.: que inventen un problema propio')] },
    quiz: { nombre: 'Crear un quiz', corto: 'Quiz', sub: 'Preguntas con respuesta y devolución', ic: 'quiz', tono: 'pino', parte: 'El quiz', ok: 'Crear el quiz',
      def: { grupo: 'bien', uso: 'repaso', tipos: ['unica', 'multiple', 'vf'], cantidad: 6, dificultad: 'medio' },
      quien: [grupo], como: [
        { k: 'uso', tipo: 'una', rot: 'Para qué lo vas a usar', ops: [['diagnostico', 'Diagnóstico', 'Ver de dónde parten'], ['repaso', 'Repaso', 'Con ayuda en cada opción'], ['evaluacion', 'Evaluación', 'Para poner nota']] },
        { k: 'tipos', tipo: 'varias', rot: 'Qué tipos de pregunta', min1: 'Elegí al menos un tipo de pregunta.', ops: [['unica', 'Opción única', 'Una correcta'], ['multiple', 'Selección múltiple', 'Varias correctas'], ['vf', 'Verdadero o falso', 'Rápidas de responder'], ['desarrollo', 'Desarrollo', 'Con qué esperar']] },
        { k: 'cantidad', tipo: 'num', rot: 'Cuántas preguntas', min: 1, max: 10 },
        dificultad,
        nota('Ej.: quiero detectar si multiplican sólo el primer término')] },
    rubrica: { nombre: 'Pensar una rúbrica', corto: 'Rúbrica', sub: 'Criterios que se entienden al corregir', ic: 'rubric', tono: 'corteza', parte: 'La rúbrica', ok: 'Pensar la rúbrica',
      def: { para: '', paraTexto: '', niveles: '3', criterios: 4 },
      quien: [{ k: 'para', tipo: 'evaluar', rot: 'Qué vas a evaluar' }], como: [
        { k: 'niveles', tipo: 'una', rot: 'Cuántos niveles', ops: [['3', 'Tres niveles', 'Los que usás al corregir en FoxMind'], ['4', 'Cuatro niveles', 'Suma «Destacado» para el papel']] },
        { k: 'criterios', tipo: 'num', rot: 'Cuántos criterios', min: 3, max: 6 },
        nota('Ej.: que valore el procedimiento además del resultado')] },
  };
  FH.grupos = [['Preparar la clase', ['plan', 'materiales', 'apunte', 'adaptar']], ['Practicar y evaluar', ['actividad', 'quiz', 'rubrica']]];

  /* ---------- Valores de cada ventana ---------- */
  const guardados = {};
  FH.valores = (id, ctx) => {
    const clave = `${id}/${ctx}`;
    if (!guardados[clave]) {
      const a = FH.aula(ctx);
      const v = { ...structuredClone(FH.H[id].def), temas: a ? [a.actual] : [], temaLibre: a ? '' : 'Ecuaciones con paréntesis', unidad: a ? a.actual.split('.')[0] : '0', quitadas: [], sumadas: [], propios: [], criterio: 'ambos', nota: '', fuentes: [] };
      if (id === 'rubrica') v.para = a?.actividades[0]?.[0] || 'texto';
      if (id === 'adaptar') v.base = a?.materiales.find((m) => m.temas.includes(a.actual) && !m.ilegible)?.id || '';
      guardados[clave] = v; FH.recalcular(v, a);
    }
    return guardados[clave];
  };
  /* Entran los materiales de los temas elegidos, menos los que se sacaron y más los que se sumaron. */
  FH.recalcular = (v, a) => {
    const todos = FH.materiales(v, a).filter((m) => !m.ilegible && !m.subiendo);
    v.fuentes = todos.filter((m) => v.sumadas.includes(m.id) || (!v.quitadas.includes(m.id) && m.temas.some((t) => v.temas.includes(t)))).map((m) => m.id).slice(0, 6);
  };
  FH.materiales = (v, a) => [...v.propios, ...(a?.materiales || [])];
  FH.material = (v, a, id) => FH.materiales(v, a).find((m) => m.id === id);
  FH.nombresTemas = (v, a) => a ? FH.idsTemas(a).filter((t) => v.temas.includes(t)).map((t) => FH.tema(a, t)) : [v.temaLibre.trim()].filter(Boolean);
  FH.tituloDe = (v, a) => FH.lista(FH.nombresTemas(v, a)) || 'Tu tema';

  /* ---------- Controles ---------- */
  const op = (tipo, name, val, t, d, on) => { const dib = FH.dib(name, val); return `<label class="op${dib ? ' con-dib' : ''}"><input type="${tipo}" name="${name}" value="${val}"${on ? ' checked' : ''}>${dib ? `<i class="lam">${dib}</i>` : ''}<span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><em aria-hidden="true">${icon('check', 's')}</em></label>`; };
  const contador = (c, val) => `<div class="contador"><button type="button" data-paso="${c.k}" data-d="-1" aria-label="Menos">−</button><input type="number" inputmode="numeric" name="${c.k}" value="${val}" min="${c.min}" max="${c.max}" step="${c.paso || 1}" aria-label="${c.rot}"><button type="button" data-paso="${c.k}" data-d="1" aria-label="Más">+</button></div>`;
  const fichitas = (c, n) => Array.from({ length: c.max }, (_, i) => `<i${i < n ? ' class="si"' : ''}></i>`).join('');
  const reparto = (v) => { const t = FH.reparto(v); return ['Inicio', 'Desarrollo', 'Cierre'].map((n, i) => `<div class="tr" style="flex-grow:${t[i]}"><b>${t[i]}<small> min</small></b><span>${n}</span></div>${i < 2 ? `<div class="tirador" role="slider" tabindex="0" data-tira="${i}" aria-label="${i ? 'Fin del desarrollo' : 'Fin del inicio'}" aria-valuemin="5" aria-valuemax="${v.dur - 5}" aria-valuenow="${i ? t[0] + t[1] : t[0]}" aria-valuetext="Minuto ${i ? t[0] + t[1] : t[0]}"><i></i></div>` : ''}`).join(''); };
  /* Mover un borde reparte los minutos en pasos de 5, con 5 como mínimo por momento. */
  FH.mover = (f, i, min) => { const v = FH.valores(f.dataset.id, f.dataset.ctx), t = FH.reparto(v), fin = t[0] + t[1], n = Math.round(min / 5) * 5; if (i) { const x = Math.min(v.dur - 5, Math.max(t[0] + 5, n)); v.t = [t[0], x - t[0], v.dur - x]; } else { const x = Math.min(fin - 5, Math.max(5, n)); v.t = [x, fin - x, t[2]]; }
    $$('.reparto .tr', f).forEach((x, k) => { x.style.flexGrow = v.t[k]; $('b', x).firstChild.data = v.t[k]; }); $$('.tirador', f).forEach((x, k) => { const m = k ? v.t[0] + v.t[1] : v.t[0]; x.setAttribute('aria-valuenow', m); x.setAttribute('aria-valuetext', `Minuto ${m}`); }); FH.repintar(f, []); };
  function campo(c, v, a) {
    const caja = (dentro, cls = '') => `<fieldset class="campo ${cls}" data-campo="${c.k}"><legend>${c.rot}${c.opcional ? '<small>Opcional</small>' : ''}</legend>${dentro}<p class="falta" hidden></p></fieldset>`;
    if (c.tipo === 'una' || c.tipo === 'varias') {
      const t = c.tipo === 'una' ? 'radio' : 'checkbox';
      return caja(`<div class="ops n${c.ops.length}">${c.ops.map(([k, l, d]) => op(t, c.k, k, l, d, c.tipo === 'una' ? v[c.k] === k : v[c.k].includes(k))).join('')}</div>`);
    }
    if (c.tipo === 'num') return caja(`<div class="cuantas">${contador(c, v[c.k])}<div class="fichitas" data-fichas="${c.k}" aria-hidden="true">${fichitas(c, v[c.k])}</div></div>`);
    if (c.tipo === 'minutos') return caja(`<div class="minutos"><div class="ops n4 bajas">${c.atajos.map((m) => `<button type="button" class="op atajo" data-min="${m}" data-de="${c.k}" aria-pressed="${v[c.k] === m}"><b>${m} min</b></button>`).join('')}</div><div class="otra"><span>Otra duración, en minutos</span>${contador({ ...c, paso: 5 }, v[c.k])}</div>${c.reparto ? `<div class="reparto">${reparto(v)}</div><p class="ayuda">Arrastrá los bordes para repartir el tiempo.</p>` : ''}</div>`);
    if (c.tipo === 'evaluar') {
      const ops = [...(a?.actividades || []).map(([k, l]) => [k, l, 'De esta aula']), ['texto', 'Escribir la consigna', 'Si todavía no está en FoxMind']];
      return caja(`<div class="ops n${ops.length}">${ops.map(([k, l, d]) => op('radio', 'para', k, l, d, v.para === k)).join('')}</div><textarea name="paraTexto" rows="2" aria-label="Consigna que vas a evaluar" placeholder="Pegá o escribí la consigna"${v.para === 'texto' ? '' : ' hidden'}>${esc(v.paraTexto)}</textarea>`);
    }
    return caja(`<textarea name="nota" rows="2" maxlength="1500" aria-label="${c.rot}" placeholder="${c.ej}">${esc(v.nota)}</textarea>`);
  }

  /* ---------- Temas ---------- */
  function temas(v, a) {
    if (!a) return `<fieldset class="campo" data-campo="temas"><legend>Sobre qué tema</legend><input class="linea" name="temaLibre" value="${esc(v.temaLibre)}" aria-label="Tema" placeholder="Ej.: ecuaciones con paréntesis"><p class="falta" hidden></p></fieldset>`;
    const u = +v.unidad, est = { dado: 'Ya lo diste', actual: 'Están acá', proximo: 'Viene después' };
    const enOtra = v.temas.filter((t) => !t.startsWith(`${u}.`));
    return `<fieldset class="campo" data-campo="temas"><legend>Sobre qué temas</legend>
      <div class="unidades" role="group" aria-label="Unidades del plan">${a.plan.map(([n], i) => `<button type="button" data-unidad="${i}" aria-pressed="${i === u}"><small>Unidad ${i + 1}</small><b>${n}</b></button>`).join('')}</div>
      <div class="sendero">${a.plan[u][1].map((n, t) => { const id = `${u}.${t}`, e = FH.estadoTema(a, id); return `<label class="parada ${e}"><input type="checkbox" name="tema" value="${id}"${v.temas.includes(id) ? ' checked' : ''}><i aria-hidden="true">${icon('check', 's')}</i><span><b>${n}</b><small>${est[e]}</small></span></label>`; }).join('')}</div>
      ${enOtra.length ? `<p class="ayuda">También elegiste, de otra unidad: ${esc(FH.lista(enOtra.map((t) => FH.tema(a, t))))}.</p>` : ''}<p class="falta" hidden></p></fieldset>`;
  }

  /* ---------- Fuentes ---------- */
  const icTipo = (t) => ({ PDF: 'file', Presentación: 'presentation', Word: 'file' })[t] || 'image';
  FH.tarjetaFuente = tarjetaFuente;
  function tarjetaFuente(m, v, a, unica) {
    const on = unica ? v.base === m.id : v.fuentes.includes(m.id);
    const donde = m.propio ? 'Lo sumaste vos' : FH.lista(m.temas.filter((t) => FH.tema(a, t)).slice(0, 1).map((t) => FH.tema(a, t)));
    return `<label class="fuente${m.ilegible ? ' no' : ''}${m.subiendo ? ' subiendo' : ''}"><input type="${unica ? 'radio' : 'checkbox'}" name="${unica ? 'base' : 'fuente'}" value="${m.id}"${on ? ' checked' : ''}${m.ilegible || m.subiendo ? ' disabled' : ''}><i class="tapa" aria-hidden="true">${icon(icTipo(m.tipo))}</i><span><b>${esc(m.nombre)}</b><small>${m.subiendo ? 'Foxy lo está leyendo…' : m.ilegible || `${m.tipo}, ${m.largo}. ${esc(donde)}`}</small></span><em aria-hidden="true">${icon('check', 's')}</em></label>`;
  }
  FH.fuentes = (id, v, a) => {
    const unica = !!FH.H[id].baseUnica, todos = FH.materiales(v, a);
    const cerca = todos.filter((m) => m.propio || m.temas.some((t) => v.temas.includes(t))), resto = todos.filter((m) => !cerca.includes(m));
    const vacio = !a ? 'Sin un aula, Foxy no ve ninguna biblioteca. Trabaja con los archivos que sumes acá.' : `${FH.nombreAula(a)} todavía no tiene materiales en la biblioteca.`;
    return `<fieldset class="campo" data-campo="fuentes"><legend>${unica ? 'Qué material querés adaptar' : 'Qué lee Foxy'}</legend>
      ${!todos.length ? `<p class="vacio">${vacio}</p>` : ''}
      ${cerca.length ? `<p class="sub">${a ? 'De los temas que elegiste' : 'Tus archivos'}</p><div class="fuentes">${cerca.map((m) => tarjetaFuente(m, v, a, unica)).join('')}</div>` : todos.length ? '<p class="vacio">No hay materiales de estos temas. Podés usar otros del aula o sumar un archivo.</p>' : ''}
      ${resto.length ? `<p class="sub">Del resto del aula</p><div class="fuentes">${resto.map((m) => tarjetaFuente(m, v, a, unica)).join('')}</div>` : ''}
      <button type="button" class="sumar" data-acc="sumar-archivo"${v.propios.length > 2 ? ' disabled' : ''}>${icon('upload')}<span><b>Sumar un archivo</b><small>PDF, Word o PowerPoint, hasta 20 MB</small></span></button>
      ${unica ? '' : `<p class="ayuda">${v.fuentes.length ? `Foxy va a leer ${FH.plural(v.fuentes.length, 'material', 'materiales')} de 6 posibles.` : 'Foxy no va a leer ningún material.'}</p>`}<p class="falta" hidden></p></fieldset>
      ${unica ? '' : `<fieldset class="campo" data-campo="criterio"><legend>Y si falta algo</legend><div class="ops n2">${op('radio', 'criterio', 'ambos', 'Foxy suma lo que sabe', 'Te marca qué parte agregó', v.criterio === 'ambos')}${op('radio', 'criterio', 'solo', 'Sólo mis fuentes', 'Si no alcanza, te avisa', v.criterio === 'solo')}</div></fieldset>`}`;
  };

  /* ---------- Así va a quedar ---------- */
  const rl = (...ws) => ws.map((w) => `<i class="rl" style="width:${w}%"></i>`).join('');
  const mini = {
    plan(v) { const t = FH.reparto(v), ns = ['Inicio', 'Desarrollo', 'Cierre'];
      return `<div class="ruta" style="grid-template-columns:${t.map((x) => `minmax(3.6em,${x}fr)`).join(' ')}">${t.map((m, i) => `<span><b>${m}'</b>${ns[i]}</span>`).join('')}</div>${ns.map((n, i) => `<h5>${n}</h5>${rl(...[[94, 70], [96, 88, 92, 56], [90, 48]][i])}`).join('')}${v.trae.includes('puesta') ? `<div class="gl">Preguntas para la puesta en común</div>` : ''}${v.trae.includes('adaptacion') || v.grupo === 'cuesta' ? `<div class="gl ojo">Apoyo para quien se traba</div>` : ''}${v.grupo === 'adelante' ? `<div class="gl ojo">Para quien termina antes</div>` : ''}`; },
    materiales: (v) => v.piezas.includes('ficha') ? `<h5>Ficha del alumno</h5>${[1, 2, 3, 4].map((n) => `<div class="pre"><b>${n}</b><span>${rl(92, 60)}</span></div>`).join('')}` : v.piezas.includes('tarjetas') ? '<h5>Tarjetas para recortar</h5>' + mini.cartas(v) : `<h5>Ticket de salida</h5>${rl(90, 60)}`,
    cartas: (v) => `<div class="cartas">${Array.from({ length: v.tarjetas }, (_, i) => `<i>${i % 2 ? 'x' : '( )'}</i>`).join('')}</div>`,
    apunte: (v) => `<h5>${{ apunte: 'La idea principal', teorica: 'Sección 1', lectura: 'Antes de leer', ficha: 'En una línea' }[v.formato]}</h5>${rl(96, 90, 62)}${v.trae.includes('ejemplo') ? `<div class="gl">Ejemplo resuelto${rl(80, 50)}</div>` : ''}${v.formato !== 'ficha' ? `<h5>${v.formato === 'lectura' ? 'Durante la lectura' : v.formato === 'teorica' ? 'Sección 2' : 'Cómo se resuelve'}</h5>${rl(94, 72)}` : ''}${v.trae.includes('errores') ? '<div class="gl ojo">Cuidado con esto</div>' : ''}${v.trae.includes('glosario') ? '<div class="gl pal">Palabras del tema</div>' : ''}${v.trae.includes('preguntas') ? `<h5>Comprobá</h5>${rl(66, 58)}` : ''}`,
    adaptar: (v) => `<div class="tres">${v.versiones.map((k) => `<div><h5>${FH.versiones[k][0]}</h5>${k === 'guiada' ? '<u></u>'.repeat(4) : rl(...(k === 'desafio' ? [94, 88, 96, 80, 60] : [90, 74, 84, 50]))}</div>`).join('')}</div>`,
    actividad: (v) => `<h5>Objetivo</h5>${rl(84)}<h5>Consignas</h5>${(v.dificultad === 'alto' ? [1, 2, 3] : [1, 2, 3, 4]).map((n) => `<div class="pre"><b>${n}</b><span>${v.dificultad === 'facil' ? '<u></u>' : ''}${rl(90, v.dificultad === 'alto' ? 82 : 52)}</span></div>`).join('')}<div class="gl">${{ rubrica: 'Se corrige con rúbrica', nota: 'Se corrige con nota de 0 a 10', sin: 'Lleva devolución, sin nota' }[v.corr]}</div>`,
    quiz: (v) => Array.from({ length: v.cantidad }, (_, i) => { const k = v.tipos[i % (v.tipos.length || 1)]; return `<div class="pre q-${k}"><b>${i + 1}</b><span>${rl(k === 'desarrollo' ? 88 : 74)}${{ unica: '<s class="o"></s><s class="o x"></s><s class="o"></s>', multiple: '<s class="x"></s><s></s><s class="x"></s>', vf: '<em>V</em><em>F</em>', desarrollo: '<u></u>' }[k] || ''}</span></div>`; }).join(''),
    rubrica: (v) => { const n = +v.niveles; return `<div class="grilla" style="grid-template-columns:1.5fr repeat(${n},1fr)"><b>Criterio</b>${FH.niveles[n].map((x) => `<b>${x}</b>`).join('')}${FH.criterios(v.criterios).map((c) => `<strong>${c.nombre}<small>${c.peso} %</small></strong>${`<span>${rl(86, 60)}</span>`.repeat(n)}`).join('')}</div>`; },
  };
  const extras = (id, v) => id === 'plan' ? ['ficha', 'ticket'].filter((k) => v.trae.includes(k)).map((k) => FH.piezas[k][0]) : id === 'materiales' ? v.piezas.filter((k) => k !== (v.piezas.includes('ficha') ? 'ficha' : v.piezas[0])).map((k) => k === 'tarjetas' ? `${v.tarjetas} tarjetas` : FH.piezas[k][0]) : id === 'apunte' && v.extension > 1 ? Array.from({ length: v.extension - 1 }, (_, i) => `Hoja ${i + 2}`) : [];
  const resumen = {
    plan: (v) => { const t = FH.reparto(v); return `${v.dur} minutos: ${t[0]} para empezar, ${t[1]} de desarrollo y ${t[2]} de cierre.`; },
    materiales: (v) => v.piezas.length ? `${FH.plural(v.piezas.length, 'material listo', 'materiales listos')} para imprimir, con las respuestas aparte.` : 'Elegí qué materiales necesitás.',
    apunte: (v) => `${FH.plural(+v.extension, 'hoja', 'hojas')} para leer.`,
    adaptar: (v) => v.versiones.length ? `${FH.plural(v.versiones.length, 'versión', 'versiones')} con el mismo objetivo.` : 'Elegí al menos una versión.',
    actividad: (v) => `Pensada para ${v.dur} minutos.`,
    quiz: (v) => v.tipos.length ? `${FH.plural(v.cantidad, 'pregunta', 'preguntas')}: ${FH.lista(v.tipos.slice(0, v.cantidad).map((k) => FH.tiposQuiz[k].toLowerCase()))}.` : 'Elegí al menos un tipo de pregunta.',
    rubrica: (v) => `${v.criterios} criterios y ${v.niveles} niveles. Los pesos suman 100 %.`,
  };
  FH.previa = (id, v, a) => {
    const h = FH.H[id], ex = extras(id, v), n = v.fuentes.length, base = FH.material(v, a, v.base);
    const apoyo = h.baseUnica ? (base ? `Parte de «${base.nombre}».` : 'Falta elegir el material.') : n ? `Se apoya en ${FH.plural(n, 'material', 'materiales')}${v.criterio === 'ambos' ? ' y en lo que sabe Foxy' : ''}.` : v.criterio === 'ambos' ? 'Se apoya sólo en lo que sabe Foxy.' : 'Falta elegir una fuente.';
    return `<div class="mesa-hojas" aria-hidden="true">${ex.slice(0, 2).map((x, i) => `<div class="papel detras d${i + 1}"><span>${x}</span></div>`).reverse().join('')}<div class="papel"><div class="franja"><span>FoxMind</span><span>${h.corto}</span></div><h4>${esc(FH.tituloDe(v, a))}</h4>${mini[id](v)}</div></div>
      <div class="mesa-pie" aria-live="polite"><p><b>${resumen[id](v)}</b></p><p>${esc(apoyo)}</p>${v.grupo ? `<p>${{ cuesta: 'Con más pasos y apoyo.', bien: 'Al ritmo habitual del grupo.', adelante: 'Con menos ayuda y más desafío.' }[v.grupo]}</p>` : ''}</div>`;
  };

  /* ---------- Ventana ---------- */
  const frase = {
    plan: (v) => `${v.dur} min, ${{ solo: 'individual', parejas: 'en parejas', grupos: 'en grupos' }[v.modo]}`, materiales: (v) => FH.plural(v.piezas.length, 'material', 'materiales'), apunte: (v) => FH.plural(+v.extension, 'hoja', 'hojas'), adaptar: (v) => FH.plural(v.versiones.length, 'versión', 'versiones'),
    actividad: (v) => `${v.dur} min, ${{ rubrica: 'con rúbrica', nota: 'con nota', sin: 'sin nota' }[v.corr]}`, quiz: (v) => FH.plural(v.cantidad, 'pregunta', 'preguntas'), rubrica: (v) => `${v.criterios} criterios, ${v.niveles} niveles`,
  };
  /* Las tres partes de una ventana, con lo elegido en cada una. */
  FH.partes = (id, v, a) => { const ns = FH.nombresTemas(v, a), base = FH.material(v, a, v.base), n = v.fuentes.length;
    return [['Tema', ns.length > 1 ? `${ns.length} temas` : ns[0] || 'Falta elegirlo'], ['Fuentes', FH.H[id].baseUnica ? base?.nombre || 'Falta elegirla' : n ? `${FH.plural(n, 'material', 'materiales')}${v.criterio === 'solo' ? ', nada más' : ''}` : v.criterio === 'solo' ? 'Falta elegirlas' : 'Lo que sabe Foxy'], [FH.H[id].parte, frase[id](v)]]; };
  FH.ventana = (id, ctx) => {
    const h = FH.H[id], a = FH.aula(ctx), v = FH.valores(id, ctx);
    return `<form class="v tono-${h.tono}" novalidate data-id="${id}" data-ctx="${ctx}">
      <header class="v-cab"><i class="sello">${icon(h.ic, 'l')}</i><div><h2 id="v-titulo">${h.nombre}</h2><p>${a ? `Para ${FH.nombreAula(a)}` : 'Sin un aula elegida'}</p></div><button type="button" class="cerrar" data-acc="cerrar" aria-label="Cerrar">${icon('close')}</button></header>
      <div class="v-cuerpo">
        <div class="lado"><div class="partes" role="group" aria-label="Partes del pedido">${FH.partes(id, v, a).map(([t, x], i) => `<button type="button" data-parte="${i}"${i ? '' : ' aria-current="step"'}><i>${i + 1}</i><span><b>${t}</b><small>${esc(x)}</small></span></button>`).join('')}</div>
        <div class="pedido">
          <section data-sec="0"><div data-zona="temas">${temas(v, a)}</div>${h.quien.map((c) => campo(c, v, a)).join('')}</section>
          <section data-sec="1" hidden><div data-zona="fuentes" class="zona">${FH.fuentes(id, v, a)}</div></section>
          <section data-sec="2" hidden>${h.como.map((c) => campo(c, v, a)).join('')}</section>
        </div></div>
        <aside class="mesa"><h3>Así va a quedar</h3><div data-zona="previa">${FH.previa(id, v, a)}</div></aside>
      </div>
      <footer class="v-pie"><p>Usa saldo de IA. Llevás el ${FH.usado} % de este mes.</p><button type="button" class="b chico" data-acc="cerrar" data-atras>Cancelar</button><button type="button" class="b chico" data-seguir>Seguir</button><button class="b fuerte">${h.ok}</button></footer>
    </form>`;
  };
  FH.irParte = (f, n, foco) => {
    const antes = +$('[aria-current]', f).dataset.parte; if (n === antes) return;
    $$('[data-parte]', f).forEach((b, i) => { b.toggleAttribute('aria-current', i === n); if (i === n) b.setAttribute('aria-current', 'step'); });
    $$('[data-sec]', f).forEach((x, i) => { x.hidden = i !== n; }); $('.pedido', f).scrollTop = 0; $$('textarea', f).forEach(FH.crecer);
    const at = $('[data-atras]', f); at.textContent = n ? 'Volver' : 'Cancelar'; if (n) delete at.dataset.acc; else at.dataset.acc = 'cerrar'; $('[data-seguir]', f).hidden = n === 2;
    if (FH.anima()) $$(`[data-sec="${n}"] .campo`, f).forEach((x, i) => x.animate([{ opacity: 0, transform: `translateX(${n > antes ? 34 : -34}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    if (foco) $(`[data-parte="${n}"]`, f).focus({ preventScroll: true });
  };
  const zona = (f, z, html) => {
    const caja = $(`[data-zona="${z}"]`, f), act = document.activeElement;
    const marca = caja.contains(act) ? (act.name ? `[name="${act.name}"][value="${act.value}"]` : act.dataset.unidad ? `[data-unidad="${act.dataset.unidad}"]` : act.dataset.acc ? `[data-acc="${act.dataset.acc}"]` : '') : '';
    caja.innerHTML = html; if (marca) $(marca, caja)?.focus({ preventScroll: true });
  };
  FH.repintar = (f, zonas) => {
    const { id, ctx } = f.dataset, a = FH.aula(ctx), v = FH.valores(id, ctx);
    if (zonas.includes('temas')) zona(f, 'temas', temas(v, a));
    if (zonas.includes('fuentes')) zona(f, 'fuentes', FH.fuentes(id, v, a));
    const caja = $('[data-zona="previa"]', f), html = FH.previa(id, v, a);
    if (caja.dataset.html !== html) { caja.dataset.html = html; caja.innerHTML = html; const h = $('.papel:not(.detras)', caja); if (FH.anima()) h.animate([{ transform: 'rotate(-.9deg) scale(.985)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' }); }
    FH.partes(id, v, a).forEach(([, x], i) => { const e = $(`[data-parte="${i}"] small`, f); if (e.textContent !== x) { e.textContent = x; if (FH.anima()) e.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], 200); } });
  };
  const alternar = (xs, x, on) => { const i = xs.indexOf(x); if (on && i < 0) xs.push(x); if (!on && i >= 0) xs.splice(i, 1); };
  FH.cambio = (f, el) => {
    const { id, ctx } = f.dataset, a = FH.aula(ctx), v = FH.valores(id, ctx), n = el.name, caja = el.closest('[data-campo]');
    const falta = caja && $('.falta', caja); if (falta) falta.hidden = true;
    if (n === 'tema') { alternar(v.temas, el.value, el.checked); FH.recalcular(v, a); return FH.repintar(f, ['temas', 'fuentes']); }
    if (n === 'fuente') {
      if (el.checked && v.fuentes.length >= 6) { el.checked = false; return FH.aviso('Foxy lee hasta 6 materiales por pedido. Sacá uno para sumar este.'); }
      alternar(v.sumadas, el.value, el.checked); alternar(v.quitadas, el.value, !el.checked); FH.recalcular(v, a); return FH.repintar(f, ['fuentes']);
    }
    const c = [...FH.H[id].quien, ...FH.H[id].como].find((x) => x.k === n);
    if (c?.tipo === 'varias') v[n] = c.ops.map((o) => o[0]).filter((k) => $(`[name="${n}"][value="${k}"]`, f).checked);
    else if (c?.tipo === 'num' || c?.tipo === 'minutos') { const x = Math.round(+el.value || c.min); v[n] = Math.min(c.max, Math.max(c.min, c.paso ? Math.round(x / c.paso) * c.paso : c.tipo === 'minutos' ? Math.round(x / 5) * 5 : x)); }
    else v[n] = el.value;
    if (c?.tipo === 'minutos') $$('[data-min]', f).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.min === v[n]));
    if (n === 'para') $('[name="paraTexto"]', f).hidden = v.para !== 'texto';
    if (n === 'dur' || n === 'momento') { v.t = null; const b = $('.reparto', f); if (b) b.innerHTML = reparto(v); }
    if (c?.tipo === 'num') $(`[data-fichas="${n}"]`, f).innerHTML = fichitas(c, v[n]);
    FH.repintar(f, []);
  };
  /* Devuelve la primera zona que falta completar. */
  FH.revisar = (f) => {
    const { id, ctx } = f.dataset, a = FH.aula(ctx), v = FH.valores(id, ctx), h = FH.H[id], faltas = [];
    if (!FH.nombresTemas(v, a).length) faltas.push(['temas', a ? 'Elegí al menos un tema.' : 'Escribí sobre qué tema trabajar.']);
    if (h.baseUnica && !v.base) faltas.push(['fuentes', 'Elegí el material que querés adaptar o sumá un archivo.']);
    if (!h.baseUnica && v.criterio === 'solo' && !v.fuentes.length) faltas.push(['fuentes', 'Elegí al menos una fuente, o dejá que Foxy sume lo que sabe.']);
    h.como.filter((c) => c.min1 && !v[c.k].length).forEach((c) => faltas.push([c.k, c.min1]));
    if (id === 'rubrica' && v.para === 'texto' && !v.paraTexto.trim()) faltas.push(['para', 'Escribí la consigna que vas a evaluar.']);
    $$('.falta', f).forEach((p) => { p.hidden = true; });
    faltas.forEach(([k, t]) => { const p = $(`[data-campo="${k}"] .falta`, f); p.textContent = t; p.hidden = false; });
    if (faltas.length) { FH.irParte(f, +$(`[data-campo="${faltas[0][0]}"]`, f).closest('[data-sec]').dataset.sec); const c = $(`[data-campo="${faltas[0][0]}"]`, f); $('input:not([disabled]),textarea:not([hidden]),button', c)?.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center' }); }
    return !faltas.length;
  };
})();
