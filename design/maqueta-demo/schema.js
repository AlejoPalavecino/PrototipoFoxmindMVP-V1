/* Documentos en formato FoxMind y esquemas interactivos (F4): catálogo, «Ponete a prueba», Presentar y exportar. */
(() => {
  const { icon, esc, toast, $, $$ } = window.FM;

  /* ---------- Documentos ---------- */
  const docs = {
    plan: { title: 'Plan de clase: la fotosíntesis', meta: ['Biología 3.° B', '80 minutos', 'Unidad 2'], body: `
      <h2>Objetivo</h2><p>Que el grupo explique cómo una planta transforma luz, agua y dióxido de carbono en alimento y oxígeno.</p>
      <h2>Inicio · 15 min</h2><p>Pregunta disparadora: <i>«Si una planta no come, ¿de dónde saca su energía?»</i> Registrar hipótesis en el pizarrón.</p>
      <h2>Desarrollo · 45 min</h2><ol><li>Lectura guiada del material teórico (sección 1 y 2).</li><li>Esquema interactivo del proceso proyectado en modo Presentar.</li><li>Trabajo en parejas: completar el cuadro entradas / salidas.</li></ol>
      <h2>Cierre · 20 min</h2><p>Volver a las hipótesis iniciales y corregirlas entre todos. Ticket de salida: una oración que explique la fotosíntesis.</p>
      <div class="callout key"><b>Materiales vinculados</b><br>Material teórico: fotosíntesis · Esquema: proceso de la fotosíntesis</div>` },
    rubrica: { title: 'Rúbrica: informe de la luz', meta: ['Fotografía y luz', '4 criterios'], body: `
      <table><tr><th>Criterio</th><th>Logrado</th><th>En proceso</th><th>No logrado</th></tr>
      <tr><td>Vocabulario técnico</td><td>Usa apertura, velocidad e ISO con precisión.</td><td>Usa algunos términos con imprecisiones.</td><td>No usa vocabulario específico.</td></tr>
      <tr><td>Relación entre variables</td><td>Explica cómo se compensan entre sí.</td><td>Menciona las variables sin relacionarlas.</td><td>No identifica las variables.</td></tr>
      <tr><td>Uso de su foto</td><td>Justifica con su propia imagen.</td><td>Menciona la foto sin analizarla.</td><td>No hay referencia a la foto.</td></tr>
      <tr><td>Claridad</td><td>Texto ordenado y claro.</td><td>Ideas claras con desorden.</td><td>Difícil de seguir.</td></tr></table>` },
    teorico: { title: 'Material teórico: la fotosíntesis', meta: ['Formato FoxMind', 'Nivel secundario', '3 secciones'], body: `
      <div class="callout"><b>En una frase</b><br>La fotosíntesis es el proceso por el que las plantas usan la energía de la luz para fabricar su alimento.</div>
      <h2>1. Qué necesita la planta</h2><ul><li><b>Luz</b>, que captan los cloroplastos gracias a la clorofila.</li><li><b>Agua</b>, que sube desde las raíces.</li><li><b>Dióxido de carbono</b>, que entra por los estomas de las hojas.</li></ul>
      <h2>2. Qué produce</h2><p>Glucosa, que la planta usa como energía y para crecer, y oxígeno, que libera al aire.</p>
      <h2>3. Por qué importa</h2><p>Casi todo el oxígeno que respiramos y la base de las cadenas alimentarias dependen de este proceso.</p>
      <div class="callout key"><b>Para recordar</b><br>Luz + agua + CO₂ → glucosa + oxígeno</div>
      <h2>Glosario</h2><p><b>Clorofila:</b> pigmento verde que absorbe la luz. <b>Estoma:</b> poro de la hoja por donde entran y salen gases.</p>` },
    resumen: { title: 'Resumen: triángulo de exposición', meta: ['Formato FoxMind', 'Mi carpeta', 'Fotografía y luz'], body: `
      <div class="callout"><b>En una frase</b><br>La exposición es cuánta luz llega al sensor, y depende de tres controles que se compensan.</div>
      <h2>Los tres controles</h2><table><tr><th>Control</th><th>Qué regula</th><th>Efecto secundario</th></tr><tr><td>Apertura (f/)</td><td>Tamaño del orificio</td><td>Profundidad de campo</td></tr><tr><td>Velocidad</td><td>Tiempo que entra luz</td><td>Movimiento congelado o barrido</td></tr><tr><td>ISO</td><td>Sensibilidad del sensor</td><td>Ruido en la imagen</td></tr></table>
      <h2>La idea clave</h2><p>Si abrís más el diafragma, entra más luz: para mantener la misma exposición podés usar una velocidad más rápida.</p>
      <div class="callout key"><b>Ojo con esto</b><br>Un número f/ <i>más chico</i> significa una apertura <i>más grande</i>.</div>
      <h2>Preguntas para autoevaluarte</h2><ol><li>¿Qué pasa con la foto si duplicás el tiempo de exposición?</li><li>¿Por qué subir el ISO no es gratis?</li></ol>` },
  };
  const sampleDoc = (title) => {
    const d = /fotos/i.test(title) ? docs.teorico : /exposici|tri[aá]ngulo/i.test(title) ? docs.resumen : { title, meta: ['Biblioteca del aula'], body: `<h2>Introducción</h2><p>La célula es la unidad básica de todos los seres vivos. En tu cocina hay millones: en una hoja de lechuga, en una gota de yogur, en un champiñón.</p><h2>Actividad</h2><p>Buscá tres alimentos de tu casa y anotá si vienen de organismos uni o pluricelulares.</p><div class="callout key"><b>Para recordar</b><br>Todo ser vivo está formado por una o más células.</div>` };
    return renderDoc(d);
  };
  const renderDoc = (d) => `<article class="doc"><div class="doc-meta">${d.meta.map((m) => `<span class="chip">${m}</span>`).join('')}</div><h1>${d.title}</h1>${d.body}<p class="small muted" style="border-top:1px solid var(--line-soft);padding-top:10px">Hecho con FoxMind · Revisado antes de compartir</p></article>`;
  window.FM_DOCS = { docs, renderDoc, sampleDoc };

  /* ---------- Esquemas ---------- */
  const content = {
    celula: {
      mapa: { title: 'Organelas y funciones', root: 'Célula', nodes: [
        { id: 'mem', l: 'Membrana', x: 20, y: 22, d: 'Controla qué entra y sale. Ejemplo: deja pasar el agua pero no cualquier sustancia.', opts: ['Membrana', 'Ribosoma', 'Vacuola'] },
        { id: 'nuc', l: 'Núcleo', x: 80, y: 20, d: 'Guarda el ADN y coordina la actividad de la célula.', opts: ['Mitocondria', 'Núcleo', 'Pared'] },
        { id: 'mit', l: 'Mitocondria', x: 16, y: 78, d: 'Produce energía a partir de los nutrientes (respiración celular).', opts: ['Cloroplasto', 'Núcleo', 'Mitocondria'] },
        { id: 'clo', l: 'Cloroplasto', x: 84, y: 78, d: 'Sólo en vegetales: hace la fotosíntesis.', opts: ['Cloroplasto', 'Membrana', 'Lisosoma'] },
        { id: 'cit', l: 'Citoplasma', x: 50, y: 88, d: 'Medio donde están las organelas.', opts: ['Núcleo', 'Citoplasma', 'Vacuola'] } ] },
      ciclo: { title: 'Proceso de la fotosíntesis', steps: [['Capta la luz', 'La clorofila de los cloroplastos absorbe la energía de la luz.'], ['Absorbe agua y CO₂', 'El agua sube por las raíces y el CO₂ entra por los estomas.'], ['Fabrica glucosa', 'Con esa energía, combina agua y CO₂ y produce glucosa.'], ['Libera oxígeno', 'El oxígeno sobrante sale al aire por los estomas.']] },
      linea: { title: 'Historia de la teoría celular', items: [['1665', 'Robert Hooke observa «celdas» en el corcho.'], ['1674', 'Van Leeuwenhoek ve microorganismos vivos.'], ['1838–1839', 'Schleiden y Schwann: todos los seres vivos están hechos de células.'], ['1855', 'Virchow: toda célula proviene de otra célula.']] },
      arbol: { title: 'Tipos de células', tree: [['Procariota', 'Sin núcleo definido.', [['Bacterias', 'Organismos unicelulares muy simples.']]], ['Eucariota', 'Con núcleo y organelas.', [['Animal', 'Sin pared celular ni cloroplastos.'], ['Vegetal', 'Con pared celular, cloroplastos y vacuola grande.']]]] },
      cuadro: { title: 'Célula animal y vegetal', cols: ['Animal', 'Vegetal'], rows: [['Pared celular', 'No', 'Sí'], ['Cloroplastos', 'No', 'Sí'], ['Vacuola', 'Pequeñas', 'Una grande'], ['Forma', 'Irregular', 'Regular']] },
      causa: { title: 'Si falta luz…', chain: ['Hay menos luz', 'La clorofila capta menos energía', 'Se produce menos glucosa', 'La planta crece más lento'] },
    },
    luz: {
      mapa: { title: 'Triángulo de exposición', root: 'Exposición', nodes: [
        { id: 'ap', l: 'Apertura', x: 18, y: 24, d: 'Tamaño del diafragma. Más apertura (f/ chico) = más luz y menos zona nítida.', opts: ['Apertura', 'ISO', 'Balance'] },
        { id: 'vel', l: 'Velocidad', x: 82, y: 24, d: 'Tiempo que el obturador deja pasar luz. Rápida congela, lenta barre.', opts: ['Contraste', 'Velocidad', 'Foco'] },
        { id: 'iso', l: 'ISO', x: 50, y: 86, d: 'Sensibilidad del sensor. Más ISO = más luz pero más ruido.', opts: ['ISO', 'Apertura', 'Zoom'] },
        { id: 'luz', l: 'Luz de la escena', x: 18, y: 76, d: 'La cantidad y dirección de luz disponible define qué ajustes necesitás.', opts: ['Encuadre', 'Luz de la escena', 'Velocidad'] },
        { id: 'con', l: 'Contraste', x: 82, y: 76, d: 'Diferencia entre zonas claras y oscuras. La luz lateral lo aumenta.', opts: ['Contraste', 'ISO', 'Apertura'] } ] },
      ciclo: { title: 'Cómo exponer una foto', steps: [['Mirá la luz', 'Observá de dónde viene y cuánta hay.'], ['Elegí la prioridad', '¿Querés congelar movimiento o desenfocar el fondo?'], ['Compensá', 'Ajustá los otros dos controles para equilibrar.'], ['Revisá el histograma', 'Corregí si quedó muy clara u oscura.']] },
      linea: { title: 'Breve historia de la fotografía', items: [['1826', 'Niépce toma la primera fotografía conservada.'], ['1839', 'Daguerre presenta el daguerrotipo.'], ['1888', 'Kodak populariza la cámara de rollo.'], ['1975', 'Se crea la primera cámara digital.']] },
      arbol: { title: 'Tipos de luz', tree: [['Natural', 'Del sol o del cielo.', [['Dura', 'Sol directo: sombras marcadas.'], ['Difusa', 'Día nublado: sombras suaves.']]], ['Artificial', 'Lámparas o flash.', [['Continua', 'Siempre encendida.'], ['Flash', 'Destello breve e intenso.']]]] },
      cuadro: { title: 'Luz dura y luz difusa', cols: ['Dura', 'Difusa'], rows: [['Sombras', 'Marcadas', 'Suaves'], ['Contraste', 'Alto', 'Bajo'], ['Ejemplo', 'Mediodía soleado', 'Día nublado']] },
      causa: { title: 'Si abro mucho el diafragma…', chain: ['Entra más luz', 'Puedo usar una velocidad más rápida', 'Se reduce la profundidad de campo', 'El fondo queda desenfocado'] },
    },
  };
  const types = [['mapa', 'map', 'Mapa conceptual'], ['arbol', 'layers', 'Árbol desplegable'], ['ciclo', 'refresh', 'Proceso o ciclo'], ['linea', 'clock', 'Línea de tiempo'], ['cuadro', 'clipboard', 'Cuadro comparativo'], ['causa', 'arrowR', 'Causa y consecuencia']];

  function mount(el, type = 'mapa', topic = 'celula', opts = {}) {
    const st = { type, topic, sel: null, test: false, revealed: new Set(), step: 0, ...opts };
    const draw = () => {
      const c = content[st.topic][st.type];
      el.innerHTML = `<div class="stack">
        ${st.hideCatalog ? '' : `<div class="row wrap" role="group" aria-label="Tipo de esquema">${types.map(([k, i, l]) => `<button class="pill-btn" style="${k === st.type ? 'background:var(--navy);color:#fff;border-color:var(--navy)' : ''}" data-t="${k}">${icon(i)} ${l}</button>`).join('')}</div>`}
        <div class="row between wrap"><h3 style="font-size:20px">${c.title}</h3><div class="row wrap">
          ${['mapa'].includes(st.type) ? `<button class="btn btn-sm ${st.test ? 'btn-dark' : 'btn-ghost'}" data-x="test">${icon('target')} Ponete a prueba</button>` : ''}
          ${st.present ? '' : `<button class="btn btn-sm btn-ghost" data-x="present">${icon('presentation')} Presentar</button>`}
          <button class="btn btn-sm btn-ghost" data-x="png">${icon('image')} Imagen</button><button class="btn btn-sm btn-ghost" data-x="pdf">${icon('download')} PDF</button></div></div>
        <div data-stage>${stage(c)}</div></div>`;
      bind();
    };
    const stage = (c) => {
      if (st.type === 'mapa') {
        const nodes = c.nodes.map((n) => { const hidden = st.test && !st.revealed.has(n.id); return `<button class="node ${hidden ? 'hidden-label' : ''} ${st.test && st.revealed.has(n.id) ? 'revealed' : ''}" style="left:${n.x}%;top:${n.y}%" data-n="${n.id}" aria-pressed="${st.sel === n.id}" aria-label="${hidden ? 'Nodo oculto' : n.l}">${n.l}</button>`; }).join('');
        const links = c.nodes.map((n) => `<path class="${st.sel === n.id ? 'hot' : ''}" d="M 50 50 L ${n.x} ${n.y}" vector-effect="non-scaling-stroke"/>`).join('');
        const sel = c.nodes.find((n) => n.id === st.sel);
        let detail = '<div class="node-detail"><span class="muted small">Tocá un nodo para ver su explicación y su ejemplo.</span></div>';
        if (sel && st.test && !st.revealed.has(sel.id)) detail = `<div class="node-detail"><b>¿Qué concepto va acá?</b><span class="small muted">Pista: ${sel.d.split('.')[0].replace(sel.l, '___')}.</span><div class="row wrap">${sel.opts.map((o) => `<button class="pill-btn" data-guess="${esc(o)}">${o}</button>`).join('')}</div></div>`;
        else if (sel) detail = `<div class="node-detail"><b>${sel.l}</b><span>${sel.d}</span><span class="small muted">${icon('book')} Fuente: material de la carpeta</span></div>`;
        const score = st.test ? `<div class="row"><span class="chip ${st.revealed.size === c.nodes.length ? 'ok' : 'info'}">${st.revealed.size} de ${c.nodes.length} descubiertos</span>${st.revealed.size === c.nodes.length ? '<b style="color:var(--success)">¡Completaste el esquema!</b>' : ''}</div>` : '';
        return `${score}<div class="schema-stage" style="min-height:${st.present ? '60vh' : '360px'}"><svg class="links" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 10 5 0 10z" fill="#8fa3b8"/></marker></defs>${links}</svg><span class="node root" style="left:50%;top:50%">${c.root}</span>${nodes}</div>${detail}`;
      }
      if (st.type === 'ciclo') return `<div class="cycle">${c.steps.map(([t, d], i) => `<button class="cycle-step ${i <= st.step ? 'on' : ''}" data-step="${i}"><span class="num">${i + 1}</span><b>${t}</b><span class="small muted">${d}</span></button>`).join('')}</div><div class="row between"><button class="btn btn-sm btn-ghost" data-x="prev" ${st.step === 0 ? 'disabled' : ''}>${icon('arrowL')} Paso anterior</button><span class="small muted">Paso ${st.step + 1} de ${c.steps.length}</span><button class="btn btn-sm btn-primary" data-x="next" ${st.step >= c.steps.length - 1 ? 'disabled' : ''}>Siguiente paso ${icon('arrowR')}</button></div>`;
      if (st.type === 'linea') return `<div class="timeline">${c.items.map(([y, t]) => `<div class="tl-item"><b>${y}</b><span>${t}</span></div>`).join('')}</div>`;
      if (st.type === 'arbol') return `<div class="tree">${c.tree.map(([t, d, ch]) => `<details open><summary>${t}</summary><p>${d}</p>${ch.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</details>`).join('')}</div>`;
      if (st.type === 'cuadro') return `<div class="table-wrap"><table class="table compare-table"><thead><tr><th>Criterio</th>${c.cols.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${c.rows.map((r) => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>`;
      if (st.type === 'causa') return `<div class="stack">${c.chain.map((x, i) => `<div class="row" style="opacity:${i <= st.step ? 1 : 0.35};transition:opacity .25s"><span class="num badge">${i + 1}</span><div class="list-item grow" style="margin:0;${i === st.step ? 'border-color:var(--accent);background:var(--accent-soft)' : ''}"><b>${x}</b></div></div>${i < c.chain.length - 1 ? `<div style="padding-left:6px;opacity:${i < st.step ? 1 : 0.35}">${icon('chevD')}</div>` : ''}`).join('')}<button class="btn btn-sm btn-primary" style="justify-self:start" data-x="next" ${st.step >= c.chain.length - 1 ? 'disabled' : ''}>Seguir la cadena ${icon('arrowR')}</button></div>`;
      return '';
    };
    const bind = () => {
      $$('[data-t]', el).forEach((b) => b.onclick = () => { st.type = b.dataset.t; st.sel = null; st.step = 0; st.test = false; draw(); });
      $$('[data-n]', el).forEach((b) => b.onclick = () => { st.sel = b.dataset.n; draw(); });
      $$('[data-step]', el).forEach((b) => b.onclick = () => { st.step = +b.dataset.step; draw(); });
      $$('[data-guess]', el).forEach((b) => b.onclick = () => {
        const n = content[st.topic].mapa.nodes.find((x) => x.id === st.sel);
        if (b.dataset.guess === n.l) { st.revealed.add(n.id); toast('¡Bien! Ese es el concepto', 'check'); } else toast('Casi. Probá de nuevo con la pista', 'refresh');
        draw();
      });
      $$('[data-x]', el).forEach((b) => b.onclick = () => {
        const x = b.dataset.x;
        if (x === 'test') { st.test = !st.test; st.revealed = new Set(); st.sel = null; draw(); }
        if (x === 'next') { st.step++; draw(); }
        if (x === 'prev') { st.step--; draw(); }
        if (x === 'png') toast('Esquema exportado como imagen (simulado)', 'image');
        if (x === 'pdf') toast('Esquema exportado como PDF (simulado)', 'download');
        if (x === 'present') present();
      });
    };
    const present = () => {
      const p = document.createElement('div'); p.className = 'present-mode';
      p.innerHTML = `<div class="row between"><b style="font-size:20px">${icon('presentation')} Modo Presentar</b><button class="btn btn-ghost btn-sm" data-close>Salir (Esc)</button></div><div data-pstage style="overflow:auto;background:#f8fafc;border-radius:16px;padding:24px;color:var(--ink)"></div><p class="small" style="opacity:.7;text-align:center">Pensado para proyectar en clase. Usá los botones del esquema para avanzar.</p>`;
      document.body.append(p);
      p.querySelector('[data-close]').onclick = () => p.remove();
      mount(p.querySelector('[data-pstage]'), st.type, st.topic, { hideCatalog: true, present: true, step: st.step });
    };
    draw();
  }
  window.FM_SCHEMA = { mount, types };
})();
