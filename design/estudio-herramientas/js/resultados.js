/* Lo que queda en el chat: cada creación en su hoja, con sus fuentes al margen y el paso que sigue. */
(() => {
  const FH = window.FH, FM = window.FM; const { icon, esc, $ } = FH;
  FH.res = {};
  let cuantas = 0;
  FH.crear = (id, v) => {
    const r = { id, v, n: ++cuantas, titulo: FH.tituloDe(id, v), mats: Object.fromEntries(FH.materiales().map((m) => [m.id, m])), uni: FH.unidad(id) }, h = FH.H[id];
    if (h.resuelve) r.qs = FH.armarPreguntas(v);
    if (id === 'entender' || id === 'apunte') r.bloques = FH.bloques(id, v);
    if (id === 'esquema') r.tipo = v.tipo === 'auto' ? 'cuadro' : v.tipo;
    if (id === 'repaso') { r.ses = FH.sesiones(v); r.van = new Set(r.ses.keys()); }
    return (FH.res[r.n] = r);
  };

  const cab = (r, t = r.titulo) => { const h = FH.H[r.id]; return `<header class="res-cab"><i class="sello">${icon(h.ic, 'l')}</i><div><small>${h.corto}</small><h2>${esc(t)}</h2></div></header>`; };
  const marca = (r, b) => { const m = r.mats[b.src]; return `<button type="button" class="marca${m ? '' : ' de-foxy'}" data-cita aria-expanded="false">${icon(m ? 'file' : 'bulb', 's')}${m ? esc(m.nombre) : 'Lo sumó Foxy'}</button><div class="cita" hidden>${m ? `<p>${m.cita ? `«${esc(m.cita)}»` : 'Foxy usó este archivo que subiste vos.'}</p><small>${esc(m.lugar || m.tipo)}</small>` : '<p>No está en tus materiales. Si te genera dudas, consultalo con tu docente.</p>'}</div>`; };
  const cambiar = (r) => `<button type="button" class="b chico" data-volver-a="${r.n}">${icon('sliders')}Cambiar el pedido</button>`;
  const sim = (ic, t, d) => `<button type="button" class="b chico" data-acc="simulado" data-t="${d}">${icon(ic)}${t}</button>`;
  const pie = (...bs) => `<div class="hoja-pie">${bs.join('')}</div>`;
  const apoyo = (r) => { const u = new Set(r.bloques.map((b) => b.src).filter((s) => s !== 'foxy')).size, f = r.bloques.filter((b) => b.src === 'foxy').length; return `<div class="hoja-cab"><p>${u ? `Se apoya en ${FH.plural(u, 'material', 'materiales')}` : 'No usó tus materiales'}. ${f ? `${FH.plural(f, 'parte la sumó', 'partes las sumó')} Foxy.` : 'Foxy no agregó nada por su cuenta.'}</p></div>`; };
  const bloques = (r) => `<div class="bloques">${r.bloques.map((b) => `<section><div class="bq"><h3>${b.t}</h3>${b.html}</div><div class="margen">${marca(r, b)}</div></section>`).join('')}</div>`;

  /* ---------- Prueba al final de una explicación ---------- */
  const prueba = (r) => { const p = FH.prueba, x = r.prueba, ok = x != null && p.o[x][1]; return `<div class="prueba"><fieldset><legend>${p.q}</legend><div class="ops n3">${p.o.map((o, i) => `<button type="button" class="op atajo ${x === i ? (o[1] ? 'bien' : 'mal') : ''}" data-prueba="${i}" data-n="${r.n}" aria-pressed="${x === i}">${x === i && o[1] ? icon('check', 's') : ''}<b>${o[0]}</b></button>`).join('')}</div></fieldset><p role="status">${x == null ? '' : `<b>${ok ? '' : 'Todavía no. '}</b>${p.o[x][2]}`}</p></div>`; };

  /* ---------- Preguntas: por empezar, a medias o con el informe ---------- */
  const mensaje = (p, firme) => p >= .8 ? [firme ? 'Lo que practicaste queda firme.' : 'Te salió muy bien. Una práctica más y queda firme.', 'foxy-exito'] : p >= .5 ? ['Vas en camino. Con otra práctica queda firme.', 'foxy-warm'] : ['Todavía cuesta. Conviene repasar el tema antes de volver a practicar.', 'foxy-pensando'];
  const etq = (e) => `<span class="etq e-${e}">${FH.ESTADOS[e]}</span>`;
  const respuesta = (q, x) => q.o.length ? FH.lista(q.o.filter((_, i) => x.includes(i)).map((o) => o[0])) : x;
  const detalle = (r, i) => { const { fin } = r, q = r.qs[i], e = fin.es[i], x = fin.r[i], buenas = q.o.filter((o) => o[1]), suyas = q.o.filter((_, j) => x.includes(j));
    return `<li class="${e}"><i aria-hidden="true">${e === 'bien' ? icon('check', 's') : i + 1}</i><div><h4>${q.q}</h4><p class="linea-e"><b>${FH.nivel(q, e)}</b>${fin.duda.has(i) ? '<span>No estabas seguro</span>' : ''}${FH.error(q, x) ? `<span>${FH.error(q, x)}</span>` : ''}</p>
      <p><strong>Respondiste:</strong> ${esc(respuesta(q, x))}${q.o.length && e !== 'bien' ? `. ${suyas.filter((o) => !o[1]).map((o) => o[2]).join(' ')}` : ''}</p>${fin.porque[i]?.trim() ? `<p><strong>Tu explicación:</strong> ${esc(fin.porque[i])}</p>` : ''}${q.o.length ? (e === 'bien' ? '' : `<p><strong>${buenas.length > 1 ? 'Las correctas' : 'La correcta'}:</strong> ${FH.lista(buenas.map((o) => o[0]))}.</p>`) : `<p><strong>Para que esté completa:</strong> ${q.criterio}</p>`}</div></li>`; };
  FH.listaInforme = (r) => { const { fin } = r, xs = r.qs.map((_, i) => i).filter((i) => fin.ver === 'todas' || fin.es[i] !== 'bien'); return xs.length ? `<ol class="revisa">${xs.map((i) => detalle(r, i)).join('')}</ol>` : `<p class="vacio">No quedó nada para repasar.</p>`; };
  function informe(r) {
    const { fin } = r, h = FH.H[r.id], n = r.qs.length, b = fin.es.filter((e) => e === 'bien').length, val = fin.es.reduce((s, e) => s + ({ bien: 1, parcial: .5, mal: 0 })[e], 0) / n, [t, foto] = mensaje(val, Object.values(fin.despues).every((e) => e === 'firme')), flojas = n - b, un = r.uni[0] === 'ejercicio';
    const temas = Object.keys(fin.despues), malos = temas.filter((k) => r.qs.some((q, i) => q.tema === FH.tema(k) && fin.es[i] !== 'bien'));
    return `${cab(r)}<div class="inf-cab"><div class="inf-n"><p class="inf-num"><b>${b}</b><span>de ${n}</span></p><p class="inf-t">${t}</p>${r.id === 'simulacro' ? '<p class="tenue">Es un simulacro: no lleva nota.</p>' : ''}</div><img src="${FH.IMG}${foto}.webp" alt=""></div>
      <div class="inf-hoja" aria-hidden="true">${FH.hojaPreguntas(n, (i) => r.qs[i].tipo, { estados: fin.es, r: fin.r })}</div>
      <section class="inf-s"><h3>Cómo quedó cada tema</h3><ul class="cambios">${temas.map((k) => `<li><b>${FH.tema(k)}</b><span>${fin.antes[k] === fin.despues[k] ? `Sigue ${etq(fin.antes[k])}` : `${etq(fin.antes[k])}<span class="sr">pasó a</span>${icon('arrowR', 's')}${etq(fin.despues[k])}`}</span></li>`).join('')}</ul></section>
      <section class="inf-s"><div class="inf-f"><h3>${un ? 'Tus ejercicios' : 'Tus preguntas'}</h3><div class="filtros" role="group" aria-label="Qué ver">${[['repasar', `Para repasar (${flojas})`], ['todas', un ? `Todos (${n})` : `Todas (${n})`]].map(([k, x]) => `<button type="button" data-ver="${k}" data-n="${r.n}" aria-pressed="${fin.ver === k}">${x}</button>`).join('')}</div></div><div data-lista-inf>${FH.listaInforme(r)}</div></section>
      ${malos.length ? pie(`<button type="button" class="b fuerte" data-seguir-con="practicar" data-n="${r.n}" data-temas="${malos}">${icon('edit')}Practicar lo que falló</button>`, `<button type="button" class="b chico" data-seguir-con="entender" data-n="${r.n}" data-temas="${malos[0]}">${icon('bulb')}Repasar ${malos.length > 1 ? 'un tema' : 'este tema'}</button>`, `<button type="button" class="b chico" data-seguir-con="repaso" data-n="${r.n}" data-temas="${malos}">${icon('calendar')}Organizar mi repaso</button>`)
        : pie(`<button type="button" class="b fuerte" data-seguir-con="repaso" data-n="${r.n}" data-temas="${temas}">${icon('calendar')}Organizar mi repaso</button>`, sim('download', 'Descargar en PDF', 'En la aplicación, acá se descarga el informe en PDF.'), cambiar(r))}`;
  }
  function porEmpezar(r) {
    const h = FH.H[r.id], n = r.qs.length, k = r.it ? FH.respondidas(r) : 0, estados = r.it ? r.qs.map((q, i) => r.it.ok.has(i) && q.o.length ? FH.corregir(q, r.it.r[i]) : (r.it.r[i]?.length ? 'res' : '')) : [];
    return `${cab(r)}<div class="empezar"><div class="inf-hoja chica" aria-hidden="true">${FH.hojaPreguntas(n, (i) => r.qs[i].tipo, { estados, r: r.it?.r })}</div><div><p><b>${n} ${r.uni[1]}</b></p><p>${FH.mayus(FH.listaTipos(r.v))}.</p><p>${r.v.corr === 'momento' ? 'Después de cada una ves si está bien y por qué.' : r.id === 'simulacro' ? 'Respondés todo y al final ves cómo te fue. No lleva nota.' : 'Respondés todo y al final ves cómo te fue.'}</p>${k ? `<p class="van"><b>Respondiste ${k} de ${n}.</b></p>` : ''}</div></div>${r.leyendo ? pie(`<p role="status" class="lee"><span class="puntos" aria-hidden="true"><i></i><i></i><i></i></span><b>Foxy está leyendo tus respuestas</b></p>`) : pie(`<button type="button" class="b fuerte" data-resolver="${r.n}">${icon('play')}${k ? 'Seguir' : 'Empezar'}</button>`, cambiar(r))}`;
  }

  /* ---------- Plan de repaso ---------- */
  FH.sesion = (r) => { const n = r.van.size, ya = r.agenda; return `${cab(r)}<div class="hoja-cab"><p>${FH.plural(r.ses.length, 'sesión', 'sesiones')} hasta el ${FH.larga(r.v.hasta)}. ${ya ? 'Podés moverlas o borrarlas desde Agenda.' : 'Sacá las que no te sirvan.'}</p></div>
    <ol class="ses">${r.ses.map((s, i) => { const d = FH.dia(s.dia), on = r.van.has(i); return `<li class="${on ? '' : 'no'}"><time datetime="${s.dia}"><small>${d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '')}</small></time><div><b>${s.tema}</b><p>${s.que}</p><small>De ${s.hora} a ${fin(s)}</small></div>${ya ? (on ? `<span class="etq e-firme">En tu agenda</span>` : '') : `<label class="llave"><input type="checkbox" name="ses" value="${i}" data-n="${r.n}"${on ? ' checked' : ''}><i aria-hidden="true"></i><span class="sr">Incluir ${FH.larga(s.dia)}</span></label>`}</li>`; }).join('')}<li class="meta"><time datetime="${r.v.hasta}"><small>${FH.dia(r.v.hasta).toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')}</small><b>${FH.dia(r.v.hasta).getDate()}</b><small>${FH.dia(r.v.hasta).toLocaleDateString('es-AR', { month: 'short' }).replace('.', '')}</small></time><div><b>${esc(r.v.nota)}</b><p>Llegás con todos los temas repasados.</p></div>${icon('flag')}</li></ol>
    ${ya ? `<div class="en-aula">${icon('check')}<div><b>Ya están en tu agenda</b><p>${FH.plural(n, 'sesión', 'sesiones')} de ${r.v.min} minutos, como eventos de estudio.</p></div></div>` : ''}
    ${pie(ya ? sim('calendar', 'Ver en Agenda', 'En la aplicación, acá se abre Agenda en esa semana.') : `<button type="button" class="b fuerte" data-agenda="${r.n}"${n ? '' : ' disabled'}>${icon('calendar')}${n ? `Sumar ${FH.plural(n, 'sesión', 'sesiones')} a mi agenda` : 'Elegí al menos una sesión'}</button>`, cambiar(r))}`; };
  const fin = (s) => { const [h, m] = s.hora.split(':').map(Number), t = h * 60 + m + s.min; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

  const arma = {
    entender: (r) => `${cab(r)}${apoyo(r)}${bloques(r)}<div data-prueba-de>${prueba(r)}</div>${pie(`<button type="button" class="b fuerte" data-seguir-con="practicar" data-n="${r.n}" data-temas="${r.v.temas}">${icon('edit')}Practicar este tema</button>`, `<button type="button" class="b chico" data-apunte="${r.n}"${r.guardado ? ' disabled' : ''}>${icon(r.guardado ? 'check' : 'book')}${r.guardado ? 'Guardado como apunte' : 'Guardar como apunte'}</button>`, cambiar(r))}`,
    apunte: (r) => `${cab(r)}${apoyo(r)}${bloques(r)}${pie(`<button type="button" class="b fuerte" data-acc="simulado" data-t="En la aplicación, acá se abre el editor de apuntes.">${icon('edit')}Abrir y editar</button>`, sim('download', 'Descargar en PDF', 'En la aplicación, acá se descarga el apunte en PDF.'), sim('file', 'Descargar en Word', 'En la aplicación, acá se descarga el apunte en Word.'), cambiar(r))}`,
    esquema: (r) => `${cab(r)}<div class="hoja-cab"><p>${r.v.tipo === 'auto' ? 'Foxy eligió un cuadro comparativo, porque este tema se resuelve por dos caminos.' : `${FH.ESQ[r.tipo]}. Se apoya en ${FH.plural(r.v.fuentes.length, 'material', 'materiales')}.`}</p></div><div class="esq-caja">${FM.esquemaHtml(r.tipo, esc(r.titulo))}</div>${pie(sim('presentation', 'Presentar', 'En la aplicación, el esquema se abre a pantalla completa, paso a paso.'), sim('download', 'Descargar', 'En la aplicación, el esquema se descarga como imagen o PDF.'), cambiar(r))}`,
    imagen: (r) => `${cab(r)}<figure class="imagen">${FH.balanza(r.v.estilo)}<figcaption>Los dos lados pesan lo mismo. Lo que le hacés a uno, se lo hacés al otro.</figcaption></figure>${pie(sim('download', 'Descargar', 'En la aplicación, acá se descarga la imagen.'), cambiar(r))}`,
    repaso: FH.sesion,
  };
  FH.dentro = (r) => FH.H[r.id].resuelve ? (r.fin ? informe(r) : porEmpezar(r)) : arma[r.id](r);
  FH.ajustes = {
    entender: (v) => [v.como !== 'ejemplo' && ['Con un ejemplo', { como: 'ejemplo' }], v.como !== 'pasos' && ['Paso a paso', { como: 'pasos' }], v.como !== 'analogia' && ['Con una analogía', { como: 'analogia' }], v.venis !== 'hondo' && ['Con un caso más difícil', { venis: 'hondo' }]],
    apunte: (v) => [v.extension === '2' && ['Más corto', { extension: '1' }], v.extension === '1' && ['Más completo', { extension: '2' }], !v.trae.includes('glosario') && ['Sumá las palabras del tema', { trae: [...v.trae, 'glosario'] }], !v.trae.includes('preguntas') && ['Sumá preguntas', { trae: [...v.trae, 'preguntas'] }]],
    esquema: (v) => [['mapa', 'proceso', 'cuadro', 'causa'].filter((t) => t !== (v.tipo === 'auto' ? 'cuadro' : v.tipo)).slice(0, 3).map((t) => [`Como ${FH.ESQ[t].toLowerCase()}`, { tipo: t }])].flat(),
    imagen: (v) => [['dibujo', 'Como dibujo'], ['pizarron', 'En el pizarrón'], ['cuaderno', 'En el cuaderno']].filter(([k]) => k !== v.estilo).map(([k, t]) => [t, { estilo: k }]),
  };
  FH.ajustesDe = (r) => (FH.ajustes[r.id]?.(r.v) || []).filter(Boolean);
  FH.creacion = (r) => { const h = FH.H[r.id], aj = FH.ajustesDe(r); return `<article class="creacion c-${r.id} tono-${h.tono}" data-n="${r.n}" aria-label="${h.corto}: ${esc(r.titulo)}">${FH.dentro(r)}</article>${aj.length ? `<div class="ajustes"><p>Pedile un ajuste. Cada uno usa saldo de IA.</p><div>${aj.map(([x], i) => `<button type="button" class="b chico" data-ajuste="${i}" data-n="${r.n}">${x}</button>`).join('')}</div></div>` : ''}`; };
  FH.repintarCreacion = (r) => { const a = $(`.creacion[data-n="${r.n}"]`); if (a) a.innerHTML = FH.dentro(r); return a; };
  FH.pintarPrueba = (r) => { $(`.creacion[data-n="${r.n}"] [data-prueba-de]`).innerHTML = prueba(r); };
})();
