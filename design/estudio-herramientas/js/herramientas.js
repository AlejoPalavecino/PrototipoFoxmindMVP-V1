/* Las ventanas de las ocho herramientas: qué pide cada una, en qué materiales se apoya y cómo va a quedar.
   El motor es el de la maqueta docente, con las partes de cada herramienta definidas como datos. */
(() => {
  const FH = window.FH; const { icon, esc, $, $$ } = FH;

  /* ---------- Campos ---------- */
  const temas = (rot = 'Sobre qué temas', x = {}) => ({ k: 'temas', tipo: 'temas', rot, ...x });
  const fuentes = { k: 'fuentes', tipo: 'fuentes' };
  const nota = (ej, rot = '¿Algo más que Foxy tenga que saber?') => ({ k: 'nota', tipo: 'texto', rot, ej, opcional: true });
  const venis = { k: 'venis', tipo: 'una', rot: 'Cómo venís con este tema', ops: [['nuevo', 'Es nuevo para mí', 'Arrancamos de cero'], ['cuesta', 'Lo vi y me cuesta', 'Más pasos y despacio'], ['hondo', 'Quiero ir más lejos', 'Con un caso difícil']] };
  const cantidad = (rot) => ({ k: 'cantidad', tipo: 'una', rot, num: true, ops: [[5, '5'], [10, '10'], [15, '15'], [20, '20']] });
  const tipos = { k: 'tipos', tipo: 'varias', rot: 'Qué tipos de pregunta', min1: 'Elegí al menos un tipo de pregunta.', ops: [['unica', 'Opción única', 'Una correcta'], ['multiple', 'Selección múltiple', 'Varias correctas'], ['vf', 'Verdadero o falso', 'Y contás por qué'], ['corto', 'Desarrollo corto', 'Un par de líneas'], ['largo', 'Desarrollo extenso', 'Con tus pasos']] };
  const dif = { k: 'dif', tipo: 'una', rot: 'Dificultad', ops: [['adaptativa', 'Según cómo te va', 'Se ajusta a cada tema'], ['inicial', 'Inicial', 'Para arrancar'], ['intermedia', 'Intermedia', 'Como en clase'], ['desafiante', 'Desafiante', 'Un paso más']] };
  const corr = { k: 'corr', tipo: 'una', rot: 'Cuándo ves cómo te fue', ops: [['momento', 'Después de cada una', 'Con el porqué, en el momento'], ['final', 'Al terminar', 'Respondés todo y después ves']] };

  FH.H = {
    entender: { nombre: 'Entender un tema', corto: 'Explicación', sub: 'Con un ejemplo, paso a paso o con una analogía', ic: 'bulb', tono: 'sol', ok: 'Pedir la explicación',
      def: { venis: 'cuesta', como: 'ejemplo' },
      partes: [['Tema', [temas('Qué querés entender'), venis]], ['Materiales', [fuentes]], ['La explicación', [
        { k: 'como', tipo: 'una', rot: 'Cómo te lo explico', ops: [['ejemplo', 'Con un ejemplo', 'De todos los días'], ['pasos', 'Paso a paso', 'Cada cuenta, en orden'], ['analogia', 'Con una analogía', 'Una imagen para recordarlo']] },
        nota('Ej.: no entiendo por qué se multiplica también el segundo')]]] },
    apunte: { nombre: 'Preparar un apunte', corto: 'Apunte', sub: 'Lo esencial, para leer y editar a tu manera', ic: 'book', tono: 'cielo', ok: 'Preparar el apunte',
      def: { extension: '1', trae: ['ejemplo', 'errores'] },
      partes: [['Tema', [temas('De qué temas')]], ['Materiales', [fuentes]], ['El apunte', [
        { k: 'extension', tipo: 'una', rot: 'Qué tan largo', ops: [['1', 'Una hoja', 'Para repasar rápido'], ['2', 'Dos hojas', 'Para estudiar a fondo']] },
        { k: 'trae', tipo: 'varias', rot: 'Qué querés que tenga', ops: [['ejemplo', 'Ejemplo resuelto', 'Paso a paso'], ['errores', 'Errores comunes', 'Y cómo evitarlos'], ['glosario', 'Palabras del tema', 'Con su significado'], ['preguntas', 'Preguntas', 'Para comprobar si lo sabés']] },
        nota('Ej.: un ejemplo con plata')]]] },
    esquema: { nombre: 'Conectar ideas', corto: 'Esquema', sub: 'Un esquema para explorar y ponerte a prueba', ic: 'map', tono: 'violeta', ok: 'Preparar el esquema',
      def: { tipo: 'auto' },
      partes: [['Tema', [temas('Qué temas querés conectar')]], ['Materiales', [fuentes]], ['El esquema', [
        { k: 'tipo', tipo: 'una', rot: 'Qué forma tiene', primero: true, ops: [['auto', FH.ESQ.auto, 'Usa la forma que mejor le queda al tema'], ['mapa', FH.ESQ.mapa, 'Cómo se relacionan las ideas'], ['arbol', FH.ESQ.arbol, 'Del tema al detalle'], ['proceso', FH.ESQ.proceso, 'Pasos en orden o que se repiten'], ['tiempo', FH.ESQ.tiempo, 'Hechos y períodos'], ['cuadro', FH.ESQ.cuadro, 'En qué se parecen y en qué no'], ['causa', FH.ESQ.causa, 'Por qué pasa algo y qué provoca']] },
        nota('Ej.: que muestre los dos caminos para resolver')]]] },
    imagen: { nombre: 'Crear una imagen', corto: 'Imagen', sub: 'Un dibujo para recordar una idea', ic: 'image', tono: 'pino', ok: 'Crear la imagen',
      def: { nota: 'Una balanza en equilibrio con tres bolsas iguales', estilo: 'dibujo', temas: [] },
      partes: [['La imagen', [
        { k: 'nota', tipo: 'texto', rot: 'Qué tiene que mostrar', ej: 'Ej.: una balanza con la ecuación en los platos', falta: 'Contale a Foxy qué tiene que mostrar la imagen.', ideas: ['Una balanza en equilibrio con tres bolsas iguales', 'Tres amigos pagando lo mismo en el kiosco', 'Un paréntesis como una bolsa con dos cosas adentro'] },
        { k: 'estilo', tipo: 'una', rot: 'Cómo se ve', ops: [['dibujo', 'Dibujo', 'Con colores'], ['pizarron', 'En el pizarrón', 'Con tiza'], ['cuaderno', 'En el cuaderno', 'Con lapicera']] }]],
      ['Tema', [temas('A qué tema pertenece', { uno: true, opcional: true })]]] },
    practicar: { nombre: 'Practicar', corto: 'Práctica', un: 'la práctica', sub: 'Preguntas con el porqué de cada respuesta', ic: 'edit', tono: 'pino', ok: 'Preparar la práctica', resuelve: true,
      def: { cantidad: 5, tipos: ['unica', 'multiple', 'vf'], dif: 'adaptativa', corr: 'momento' },
      partes: [['Temas', [temas('Qué temas practicás', { sugiere: true })]], ['Materiales', [fuentes]], ['La práctica', [cantidad('Cuántas preguntas'), tipos, corr, dif, nota('Ej.: que haya números negativos')]]] },
    ejercicios: { nombre: 'Crear ejercicios', corto: 'Ejercicios', un: 'los ejercicios', uni: ['ejercicio', 'ejercicios'], sub: 'Para resolver escribiendo tus pasos', ic: 'clipboard', tono: 'naranja', ok: 'Crear los ejercicios', resuelve: true,
      def: { cantidad: 5, tipos: ['corto', 'largo'], dif: 'intermedia', corr: 'final' },
      partes: [['Temas', [temas('Sobre qué temas', { sugiere: true })]], ['Materiales', [fuentes]], ['Los ejercicios', [cantidad('Cuántos ejercicios'), tipos, corr, dif, nota('Ej.: problemas con plata')]]] },
    simulacro: { nombre: 'Preparar una evaluación', corto: 'Simulacro', un: 'el simulacro', sub: 'Un simulacro como en clase, sin nota', ic: 'quiz', tono: 'corteza', ok: 'Preparar el simulacro', resuelve: true,
      def: { cantidad: 10, tipos: ['unica', 'multiple', 'vf', 'corto'], dif: 'intermedia', corr: 'final' },
      partes: [['Temas', [temas('Qué temas entran', { sugiere: true })]], ['Materiales', [fuentes]], ['El simulacro', [{ k: 'aviso', tipo: 'aviso', t: 'Como el día de la evaluación', d: 'Respondés todo y al final ves cómo te fue. No lleva nota y tu docente no ve tus respuestas.' }, cantidad('Cuántas preguntas'), tipos, dif, nota('Ej.: parecida a la guía de la unidad 2')]]] },
    /* Conserva su pantalla de hoy: la arma repaso.js, no la ventana común. */
    repaso: { nombre: 'Organizar mi repaso', corto: 'Plan de repaso', sub: 'Las sesiones repartidas hasta tu evaluación', ic: 'calendar', tono: 'lago', propia: true, partes: [],
      def: { desde: FH.en(new Date().getHours() < 17 ? 0 : 1), hasta: '', hora: '17:00', min: 25, ses: 3 } },
  };
  FH.grupos = [['Entender el tema', ['entender', 'apunte', 'esquema', 'imagen']], ['Practicar y prepararte', ['practicar', 'ejercicios', 'simulacro', 'repaso']]];
  const campos = (id) => FH.H[id].partes.flatMap(([, cs]) => cs), tiene = (id, k) => campos(id).some((c) => c.k === k);
  FH.unidad = (id) => FH.H[id].uni || ['pregunta', 'preguntas'];

  /* ---------- Valores de cada ventana ---------- */
  let guardados = {};
  FH.sinMateriales = false; FH.propios = [];
  FH.materiales = () => [...FH.propios, ...(FH.sinMateriales ? [] : FH.C.materiales)];
  FH.olvidar = () => { guardados = {}; };
  FH.valores = (id) => {
    if (!guardados[id]) {
      const h = FH.H[id], v = { nota: '', temas: FH.elegidos.length ? [...FH.elegidos] : h.propia ? [] : [FH.sugerido], quitadas: [], sumadas: [], fuentes: [], ...structuredClone(h.def) };
      v.unidad = (v.temas[0] || FH.sugerido).split('.')[0]; guardados[id] = v; FH.recalcular(v);
    }
    return guardados[id];
  };
  /* Entran los materiales de los temas elegidos, menos los que se sacaron y más los que se sumaron. */
  FH.recalcular = (v) => { v.fuentes = FH.materiales().filter((m) => !m.ilegible && !m.subiendo && (v.sumadas.includes(m.id) || (!v.quitadas.includes(m.id) && m.temas.some((t) => v.temas.includes(t))))).map((m) => m.id); };
  FH.nombresTemas = (v) => FH.ids.filter((t) => v.temas.includes(t)).map(FH.tema);
  FH.tituloDe = (id, v) => (id === 'imagen' || id === 'repaso') && v.nota.trim() ? v.nota.trim() : FH.lista(FH.nombresTemas(v)) || 'Tu tema';

  /* ---------- Controles ---------- */
  const op = (tipo, name, val, t, d, on) => { const dib = FH.dib(name, val); return `<label class="op${dib ? ' con-dib' : ''}"><input type="${tipo}" name="${name}" value="${val}"${on ? ' checked' : ''}>${dib ? `<i class="lam">${dib}</i>` : ''}<span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><em aria-hidden="true">${icon('check', 's')}</em></label>`; };
  const caja = (c, dentro, cls = '') => `<fieldset class="campo ${cls}" data-campo="${c.k}"><legend>${c.rot}${c.opcional ? '<small>Opcional</small>' : ''}</legend>${dentro}<p class="falta" hidden></p></fieldset>`;
  const pinta = {
    una: (c, v) => caja(c, `<div class="ops n${c.ops.length}${c.primero ? ' primero' : ''}">${c.ops.map(([k, l, d]) => op('radio', c.k, k, l, d, v[c.k] === k)).join('')}</div>`),
    varias: (c, v) => caja(c, `<div class="ops n${c.ops.length}">${c.ops.map(([k, l, d]) => op('checkbox', c.k, k, l, d, v[c.k].includes(k))).join('')}</div>`),
    texto: (c, v) => caja(c, `<textarea name="${c.k}" rows="2" maxlength="1500" aria-label="${c.rot}" placeholder="${c.ej}">${esc(v[c.k])}</textarea>${c.ideas ? `<div class="ideas"><span>Una idea:</span>${c.ideas.map((t) => `<button type="button" class="b chico" data-idea="${t}">${t}</button>`).join('')}</div>` : ''}`),
    aviso: (c) => `<div class="aviso-caja"><b>${c.t}</b><p>${c.d}</p></div>`,
    temas: (c, v) => `<div data-zona="temas">${listaTemas(c, v)}</div>`,
    fuentes: (c, v) => `<div data-zona="fuentes" class="zona">${listaFuentes(v)}</div>`,
  };

  /* ---------- Temas: unidades y sendero, con el estado de cada uno ---------- */
  FH.parada = (id, marcado, name = 'tema') => { const e = FH.estado(id); return `<label class="parada e-${e}${FH.flojo(e) ? ' flojo' : ''}"><input type="checkbox" name="${name}" value="${id}"${marcado ? ' checked' : ''}><i aria-hidden="true">${icon('check', 's')}</i><span><b>${FH.tema(id)}</b><small>${FH.ESTADOS[e]}</small></span></label>`; };
  const flojos = () => FH.ids.filter((t) => FH.flojo(FH.estado(t)));
  function listaTemas(c, v) {
    const u = +v.unidad, enOtra = v.temas.filter((t) => !t.startsWith(`${u}.`)), fl = flojos(), ya = fl.length === v.temas.length && fl.every((t) => v.temas.includes(t));
    return caja(c, `<div class="unidades" role="group" aria-label="Unidades del plan">${FH.C.plan.map(([n], i) => `<button type="button" data-unidad="${i}" aria-pressed="${i === u}"><small>Unidad ${i + 1}</small><b>${n}</b></button>`).join('')}</div>
      <div class="sendero">${FH.C.plan[u][1].map((_, t) => FH.parada(`${u}.${t}`, v.temas.includes(`${u}.${t}`))).join('')}</div>
      ${enOtra.length ? `<p class="ayuda">También elegiste, de otra unidad: ${esc(FH.lista(enOtra.map(FH.tema)))}.</p>` : ''}
      ${c.sugiere && fl.length && !ya ? `<div class="conviene"><p><b>Te conviene practicar</b> ${FH.lista(fl.map(FH.tema))}.</p><button type="button" class="b chico" data-acc="flojos">Elegir ${fl.length === 1 ? 'ese' : fl.length === 2 ? 'esos dos' : 'esos'}</button></div>` : ''}`);
  }

  /* ---------- Materiales ---------- */
  const icTipo = (t) => ({ PDF: 'file', Presentación: 'presentation', Word: 'file' })[t] || 'image';
  FH.tarjetaFuente = (m, on) => `<label class="fuente${m.ilegible ? ' no' : ''}${m.subiendo ? ' subiendo' : ''}"><input type="checkbox" name="fuente" value="${m.id}"${on ? ' checked' : ''}${m.ilegible || m.subiendo ? ' disabled' : ''}><i class="tapa" aria-hidden="true">${icon(icTipo(m.tipo))}</i><span><b>${esc(m.nombre)}</b><small>${m.subiendo ? 'Foxy lo está leyendo…' : m.ilegible || `${m.tipo}, ${m.largo}. ${m.propio ? 'Lo subiste vos' : 'De tu aula'}`}</small></span><em aria-hidden="true">${icon('check', 's')}</em></label>`;
  FH.sumar = () => `<button type="button" class="sumar" data-acc="sumar-archivo"${FH.propios.length > 2 ? ' disabled' : ''}>${icon('upload')}<span><b>Sumar un archivo</b><small>PDF, Word, PowerPoint o una foto, hasta 20 MB</small></span></button>`;
  function listaFuentes(v) {
    const todos = FH.materiales(), cerca = todos.filter((m) => m.suelto || m.temas.some((t) => v.temas.includes(t))), resto = todos.filter((m) => !cerca.includes(m)), tarj = (xs) => `<div class="fuentes">${xs.map((m) => FH.tarjetaFuente(m, v.fuentes.includes(m.id))).join('')}</div>`;
    return caja({ k: 'fuentes', rot: 'Qué lee Foxy' }, `${todos.length ? '' : '<p class="vacio">Esta carpeta todavía no tiene materiales. Foxy se apoya en ellos para no inventar: sumá un apunte, una guía o una foto y seguí.</p>'}
      ${cerca.length ? `<p class="sub">De los temas que elegiste</p>${tarj(cerca)}` : todos.length ? '<p class="vacio">No hay materiales de estos temas. Podés usar otros de la carpeta o sumar un archivo.</p>' : ''}
      ${resto.length ? `<p class="sub">Del resto de la carpeta</p>${tarj(resto)}` : ''}${FH.sumar()}
      <p class="ayuda">${v.fuentes.length ? `Foxy va a leer ${FH.plural(v.fuentes.length, 'material', 'materiales')} y te va a decir de dónde sacó cada parte.` : 'Todavía no elegiste ningún material.'}</p>`);
  }

  /* ---------- Así va a quedar ---------- */
  const rl = (...ws) => ws.map((w) => `<i class="rl" style="width:${w}%"></i>`).join('');
  const marcas = (t, x) => { const on = (j) => Array.isArray(x) && x.includes(j) ? ' x' : ''; return t === 'vf' ? `<em class="${on(0)}">V</em><em class="${on(1)}">F</em>` : t === 'unica' || t === 'multiple' ? [0, 1, 2].map((j) => `<s class="${t === 'unica' ? 'o' : ''}${on(j)}"></s>`).join('') : `<u class="${String(x || '').trim() ? 'x' : ''}"></u>${t === 'largo' ? `<u class="${String(x || '').trim().length > 40 ? 'x' : ''}"></u>` : ''}`; };
  /* La hoja de preguntas: es la misma en la ventana, en el chat, al resolver y en el informe. `estados` dice cómo va cada una y `r`, qué se respondió. */
  FH.hojaPreguntas = (n, tiposDe, { estados = [], boton = null, r = [] } = {}) => `<div class="qs c${Math.ceil(n / 5)}">${Array.from({ length: n }, (_, i) => { const e = estados[i] || '', dentro = `<b>${e === 'bien' ? icon('check', 's') : i + 1}</b><span>${rl(88, 54)}${tiposDe(i) ? marcas(tiposDe(i), r[i]) : ''}</span>`; return boton ? boton(i, `q q-${tiposDe(i)} ${e}`, dentro) : `<div class="q q-${tiposDe(i)} ${e}">${dentro}</div>`; }).join('')}</div>`;
  const preguntas = (v) => FH.hojaPreguntas(v.cantidad, (i) => v.tipos[(i % 10) % (v.tipos.length || 1)]);
  const mini = {
    entender: (v) => `${v.venis === 'nuevo' ? `<div class="gl pal">Antes de empezar${rl(90)}</div>` : ''}${{ ejemplo: `<h5>Un ejemplo de todos los días</h5><div class="ilu">${FH.dib('como', 'ejemplo')}</div>${rl(94, 70)}`, pasos: `<h5>Paso a paso</h5>${[1, 2, 3, 4].slice(0, v.venis === 'cuesta' ? 4 : 3).map((n) => `<div class="pre"><b>${n}</b><span>${rl(90, 56)}</span></div>`).join('')}`, analogia: `<h5>Se parece a</h5><div class="ilu">${FH.dib('como', 'analogia')}</div>${rl(94, 70)}` }[v.como]}<div class="gl ojo">El error más común</div>${v.venis === 'hondo' ? '<div class="gl">Un caso más difícil</div>' : ''}<div class="gl">Una pregunta para comprobar</div>`,
    apunte: (v) => { const t = (k) => v.trae.includes(k); return `<h5>La idea</h5>${rl(96, 62)}<h5>Cómo se resuelve</h5>${rl(94, 88, 72)}${t('ejemplo') ? `<div class="gl">Ejemplo resuelto${rl(80)}</div>` : ''}${t('errores') ? '<div class="gl ojo">Cuidado con esto</div>' : ''}${t('glosario') ? '<div class="gl pal">Palabras para tener a mano</div>' : ''}${t('preguntas') ? `<h5>Comprobá si lo sabés</h5>${rl(66)}` : ''}`; },
    esquema: (v) => `<div class="ilu alta">${FH.dib('tipo', v.tipo)}</div>${v.tipo === 'auto' ? '<p class="centrado">La forma la elige Foxy</p>' : ''}${rl(92, 64)}<div class="gl">Ponete a prueba</div>`,
    imagen: (v) => `<div class="ilu cuadro">${FH.dib('estilo', v.estilo)}</div>${v.temas.length ? `<div class="gl">${esc(FH.tema(v.temas[0]))}</div>` : ''}`,
    practicar: preguntas, ejercicios: preguntas,
    simulacro: (v) => `<div class="nombre"><span>Nombre</span><u></u><span>Fecha</span><u></u></div>${preguntas(v)}`,
    repaso: (v) => `<div class="rp-mini">${FH.sesiones(v).map((s) => `<b>${FH.corta(s.dia)}</b><span>${rl(92, 60)}</span>`).join('')}</div>`,
  };
  const listaTipos = (v) => FH.lista(FH.H.practicar.partes[2][1][1].ops.map(([k]) => k).filter((k) => v.tipos.slice(0, v.cantidad).includes(k)).map((k) => FH.TIPOS[k].toLowerCase()));
  FH.listaTipos = listaTipos;
  const deLas = (id) => (v) => v.tipos.length ? `${v.cantidad} ${FH.unidad(id)[1]}: ${listaTipos(v)}.` : 'Elegí al menos un tipo de pregunta.';
  const resumen = {
    entender: (v) => `${{ ejemplo: 'Con un ejemplo de todos los días', pasos: 'Paso a paso', analogia: 'Con una imagen para recordarlo' }[v.como]}, y una pregunta al final.`,
    apunte: (v) => `${FH.plural(+v.extension, 'hoja', 'hojas')} para leer, editar y descargar.`,
    esquema: (v) => v.tipo === 'auto' ? 'Foxy elige la forma que mejor le queda al tema.' : `${FH.ESQ[v.tipo]}, para tocar y explorar.`,
    imagen: (v) => v.nota.trim() ? esc(v.nota.trim()) : 'Contale a Foxy qué tiene que mostrar.',
    practicar: deLas('practicar'), ejercicios: deLas('ejercicios'), simulacro: deLas('simulacro'),
  };
  const matices = {
    entender: (v) => ({ nuevo: 'Arranca de cero.', cuesta: 'Despacio y con más pasos.', hondo: 'Suma un caso difícil.' })[v.venis],
    practicar: (v) => v.corr === 'momento' ? 'Ves cómo te fue después de cada una.' : 'Ves cómo te fue al terminar.', ejercicios: (v) => v.corr === 'momento' ? 'Ves cómo te fue después de cada uno.' : 'Ves cómo te fue al terminar.',
    simulacro: () => 'Ves cómo te fue al terminar, sin nota.', imagen: () => 'No lee tus materiales.', esquema: () => '', apunte: () => '',
  };
  FH.papel = (id, v) => `<div class="papel"><div class="franja"><span>FoxMind</span><span>${FH.H[id].corto}</span></div><h4>${esc(id === 'imagen' ? 'Tu imagen' : FH.tituloDe(id, v))}</h4>${mini[id](v)}</div>`;
  FH.previa = (id, v) => {
    const n = v.fuentes.length, usa = tiene(id, 'fuentes'), dos = id === 'apunte' && v.extension === '2';
    return `<div class="mesa-hojas" aria-hidden="true">${dos ? '<div class="papel detras d1"><span>Hoja 2</span></div>' : ''}${FH.papel(id, v)}</div>
      <div class="mesa-pie" aria-live="polite"><p><b>${resumen[id](v)}</b></p>${usa ? `<p>${n ? `Se apoya en ${FH.plural(n, 'material', 'materiales')}.` : 'Falta elegir un material.'}</p>` : ''}${matices[id](v) ? `<p>${matices[id](v)}</p>` : ''}</div>`;
  };

  /* ---------- Ventana ---------- */
  const nT = (v) => { const ns = FH.nombresTemas(v); return ns.length > 1 ? `${ns.length} temas` : ns[0]; };
  const nF = (v) => v.fuentes.length ? FH.plural(v.fuentes.length, 'material', 'materiales') : 'Falta elegirlos';
  const cuantas = (id) => (v) => v.tipos.length ? `${v.cantidad} ${FH.unidad(id)[1]}` : 'Falta el tipo';
  const frase = {
    entender: [(v) => nT(v) || 'Falta elegirlo', nF, (v) => ({ ejemplo: 'Con un ejemplo', pasos: 'Paso a paso', analogia: 'Con una analogía' })[v.como]], apunte: [(v) => nT(v) || 'Falta elegirlo', nF, (v) => FH.plural(+v.extension, 'hoja', 'hojas')],
    esquema: [(v) => nT(v) || 'Falta elegirlo', nF, (v) => FH.ESQ[v.tipo]], imagen: [(v) => v.nota.trim() ? { dibujo: 'Dibujo', pizarron: 'En el pizarrón', cuaderno: 'En el cuaderno' }[v.estilo] : 'Falta describirla', (v) => nT(v) || 'Sin tema'],
    practicar: [(v) => nT(v) || 'Falta elegirlos', nF, cuantas('practicar')], ejercicios: [(v) => nT(v) || 'Falta elegirlos', nF, cuantas('ejercicios')], simulacro: [(v) => nT(v) || 'Falta elegirlos', nF, cuantas('simulacro')],
  };
  FH.partes = (id, v) => FH.H[id].partes.map(([t], i) => [t, frase[id][i](v)]);
  FH.ventana = (id) => {
    const h = FH.H[id], v = FH.valores(id), ps = FH.partes(id, v), ult = ps.length - 1;
    return `<form class="v tono-${h.tono}" novalidate data-id="${id}">
      <header class="v-cab"><i class="sello">${icon(h.ic, 'l')}</i><div><h2 id="v-titulo">${h.nombre}</h2><p>En ${FH.C.nombre}</p></div><button type="button" class="cerrar" data-acc="cerrar" aria-label="Cerrar">${icon('close')}</button></header>
      <div class="v-cuerpo">
        <div class="lado"><div class="partes de-${ps.length}" role="group" aria-label="Partes del pedido">${ps.map(([t, x], i) => `<button type="button" data-parte="${i}"${i ? '' : ' aria-current="step"'}><i>${i + 1}</i><span><b>${t}</b><small>${esc(x)}</small></span></button>`).join('')}</div>
        <div class="pedido">${h.partes.map(([, cs], i) => `<section data-sec="${i}"${i ? ' hidden' : ''}>${cs.map((c) => pinta[c.tipo](c, v)).join('')}</section>`).join('')}</div></div>
        <aside class="mesa"><h3>Así va a quedar</h3><div data-zona="previa">${FH.previa(id, v)}</div></aside>
      </div>
      <footer class="v-pie"><p>Usa saldo de IA. Llevás el ${FH.usado} % de este mes.</p><button type="button" class="b chico" data-acc="cerrar" data-atras>Cancelar</button><button type="button" class="b chico" data-seguir data-ult="${ult}">Seguir</button><button class="b fuerte">${h.ok}</button></footer>
    </form>`;
  };
  FH.irParte = (f, n, foco) => {
    const antes = +$('[data-parte][aria-current]', f).dataset.parte, bs = $$('[data-parte]', f); if (n === antes || n < 0 || n >= bs.length) return;
    bs.forEach((b, i) => { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $$('[data-sec]', f).forEach((x, i) => { x.hidden = i !== n; }); $('.pedido', f).scrollTop = 0; $$('textarea', f).forEach(FH.crecer);
    const at = $('[data-atras]', f); at.textContent = n ? 'Volver' : 'Cancelar'; if (n) delete at.dataset.acc; else at.dataset.acc = 'cerrar'; $('[data-seguir]', f).hidden = n === bs.length - 1;
    if (FH.anima()) $$(`[data-sec="${n}"] .campo, [data-sec="${n}"] > .aviso-caja`, f).forEach((x, i) => x.animate([{ opacity: 0, transform: `translateX(${n > antes ? 34 : -34}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    if (foco) bs[n].focus({ preventScroll: true });
  };
  const zona = (f, z, html) => {
    const cj = $(`[data-zona="${z}"]`, f), a = document.activeElement, d = a?.dataset || {}; if (!cj) return;
    const marca = cj.contains(a) ? (a.name ? `[name="${a.name}"][value="${a.value}"]` : ['unidad', 'acc'].filter((k) => d[k]).map((k) => `[data-${k}="${d[k]}"]`)[0]) : '';
    cj.innerHTML = html; if (marca) ($(marca, cj) || $('button:not(:disabled), input:not(:disabled)', cj))?.focus({ preventScroll: true });
  };
  FH.repintar = (f, zonas) => {
    const { id } = f.dataset, v = FH.valores(id), c = (k) => campos(id).find((x) => x.k === k);
    if (zonas.includes('temas')) zona(f, 'temas', listaTemas(c('temas'), v));
    if (zonas.includes('fuentes')) zona(f, 'fuentes', listaFuentes(v));
    const cj = $('[data-zona="previa"]', f), html = FH.previa(id, v);
    if (cj.dataset.html !== html) { cj.dataset.html = html; cj.innerHTML = html; if (FH.anima()) $('.papel:not(.detras)', cj).animate([{ transform: 'rotate(-.9deg) scale(.985)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' }); }
    FH.partes(id, v).forEach(([, x], i) => { const e = $(`[data-parte="${i}"] small`, f); if (e.textContent !== x) { e.textContent = x; if (FH.anima()) e.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], 200); } });
  };
  const alternar = (xs, x, on) => { const i = xs.indexOf(x); if (on && i < 0) xs.push(x); if (!on && i >= 0) xs.splice(i, 1); };
  FH.cambio = (f, el) => {
    const { id } = f.dataset, v = FH.valores(id), n = el.name, falta = $('.falta', el.closest('[data-campo]') || f), c = campos(id).find((x) => x.k === (n === 'tema' ? 'temas' : n));
    if (falta) falta.hidden = true;
    if (n === 'tema') { if (c.uno) v.temas = el.checked ? [el.value] : []; else alternar(v.temas, el.value, el.checked); FH.recalcular(v); return FH.repintar(f, ['temas', 'fuentes']); }
    if (n === 'fuente') { alternar(v.sumadas, el.value, el.checked); alternar(v.quitadas, el.value, !el.checked); FH.recalcular(v); return FH.repintar(f, ['fuentes']); }
    if (c.tipo === 'varias') v[n] = c.ops.map((o) => o[0]).filter((k) => $(`[name="${n}"][value="${k}"]`, f).checked);
    else v[n] = c.num ? +el.value : el.value;
    FH.repintar(f, []);
  };
  /* Muestra lo que falta y lleva a la primera zona incompleta. */
  FH.revisar = (f) => {
    const { id } = f.dataset, v = FH.valores(id), faltas = [];
    campos(id).forEach((c) => {
      if (c.tipo === 'temas' && !c.opcional && !v.temas.length) faltas.push(['temas', 'Elegí al menos un tema.']);
      if (c.tipo === 'fuentes' && !v.fuentes.length) faltas.push(['fuentes', FH.materiales().length ? 'Elegí al menos un material.' : 'Sumá un archivo para seguir.']);
      if (c.min1 && !v[c.k].length) faltas.push([c.k, c.min1]);
      if (c.falta && !v[c.k].trim()) faltas.push([c.k, c.falta]);
    });
    $$('.falta', f).forEach((p) => { p.hidden = true; });
    faltas.forEach(([k, t]) => { const p = $(`[data-campo="${k}"] .falta`, f); p.textContent = t; p.hidden = false; });
    if (!faltas.length) return true;
    const cj = $(`[data-campo="${faltas[0][0]}"]`, f); FH.irParte(f, +cj.closest('[data-sec]').dataset.sec); $(faltas[0][0] === 'fuentes' && !FH.materiales().length ? '.sumar' : 'input:not([disabled]), textarea, button', cj)?.focus({ preventScroll: true }); $('.falta', cj).scrollIntoView({ block: 'center' }); return false;
  };
})();
