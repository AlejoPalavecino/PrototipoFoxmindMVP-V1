/* Los dibujos propios de Mi estudio, sobre los de la maqueta docente. Lienzo de 64 × 44; el color fuerte sale del tono (--ac). */
(() => {
  const FH = window.FH, base = FH.dib;
  const A = 'var(--ac)', G = '#DCCDBB', W = '#fff', S = '#FFC94D', N = '#FF9A5F', V = '#7CC4AC', T = '#202C3D', C = '#CFE6FB', SD = '#D9A66B';
  const r = (x, y, w, h, f, rx = 2, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${o}/>`;
  const c = (x, y, q, f, o = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${o}/>`;
  const l = (d, s = A, w = 2.4, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const hoja = (x, y, w, h, dentro = '', giro = 0) => `<g transform="rotate(${giro} ${x + w / 2} ${y + h / 2})">${r(x, y + 1.6, w, h, 'rgba(75,36,23,.13)', 3)}${r(x, y, w, h, W, 3)}${dentro}</g>`;
  const ren = (x, y, ws, f = G, p = 5) => ws.map((w, i) => r(x, y + i * p, w, 2.4, f, 1.2)).join('');
  const tilde = (x, y, s = W, w = 2.2) => l(`M${x - 2.6} ${y}l2 2.1 3.6-4.2`, s, w);
  const txt = (x, y, t, s = 9, f = A) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="900" text-anchor="middle" fill="${f}" font-family="Nunito">${t}</text>`;
  const huella = (d) => l(d, SD, 3) + l(d, '#FFF7EC', 1, 'stroke-dasharray="1.5 3"');
  /* Una bolsa con una caja (la x) y una pesa: la idea que se repite en toda la carpeta. */
  const bolsa = (x, y, f = S) => `<path d="M${x} ${y + 5}h13l1.500 13a2 2 0 0 1-2 2H${x + .5}a2 2 0 0 1-2-2z" fill="${f}"/>${l(`M${x + 3.5} ${y + 5}v-2a3 3 0 0 1 6 0v2`, A, 1.5)}${txt(x + 6.5, y + 15.5, 'x', 8, T)}`;
  const puntos = (n) => { const co = n / 5, x0 = 32 - (co * 9 - 3) / 2; return Array.from({ length: n }, (_, i) => r(x0 + Math.floor(i / 5) * 9, 3.5 + (i % 5) * 7.6, 6, 6, A, 2)).join(''); };
  const reloj = (min) => { const a = min / 60 * 2 * Math.PI, x = 32 + 15 * Math.sin(a), y = 22 - 15 * Math.cos(a); return c(32, 22, 18, W) + `<path d="M32 22V7A15 15 0 ${min > 30 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}z" fill="${S}"/>` + l(`M32 22V9.5M32 22 ${(32 + 12 * Math.sin(a)).toFixed(2)} ${(22 - 12 * Math.cos(a)).toFixed(2)}`, A, 2.4) + c(32, 22, 2, A); };
  const loma = '<path d="M0 36C14 27 26 27 38 32s18 3 26-1v13H0z" fill="#A9CFBD"/>';
  const nodo = (x, y, w, h, f, o = '') => r(x, y, w, h, f, 3, o);

  /* Las seis formas de un esquema: sirven de opción y, en grande, de vista previa. */
  const formas = {
    mapa: huella('M32 22 12 9M32 22 52 9M32 22 12 36M32 22 52 36') + nodo(21, 16, 22, 12, A) + nodo(3, 4, 19, 10, S) + nodo(42, 4, 19, 10, V) + nodo(3, 31, 19, 10, N) + nodo(42, 31, 19, 10, C),
    arbol: huella('M18 22h6V8h6M24 22h6M24 22v14h6M47 8h3M47 22h3M47 36h3') + nodo(3, 16, 16, 12, A) + nodo(29, 3, 18, 10, S) + nodo(29, 17, 18, 10, V) + nodo(29, 31, 18, 10, N) + [3, 17, 31].map((y, i) => nodo(50, y, 11, 10, W, `stroke="${[S, V, N][i]}" stroke-width="1.6"`)).join(''),
    proceso: huella('M10 17h44M54 24v9a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-9') + [[10, S], [25, V], [39, N], [54, A]].map(([x, f], i) => c(x, 17, 7.4, W) + c(x, 17, 6, f) + txt(x, 20, i + 1, 8, i === 3 ? W : T)).join(''),
    tiempo: huella('M3 22h58') + [[10, 1, S], [24, 0, V], [38, 1, N], [53, 0, C]].map(([x, arr, f]) => l(`M${x} 22V${arr ? 15 : 29}`, SD, 1.8) + nodo(x - 8, arr ? 4 : 29, 16, 11, f) + c(x, 22, 3, A)).join(''),
    cuadro: [0, 1, 2].map((y) => [0, 1, 2].map((x) => nodo(4 + x * 19.4, 4 + y * 12.6, 17.4, 10.6, y === 0 ? (x ? A : 'none') : x === 0 ? W : [S, V][x - 1], y && x ? 'opacity=".75"' : '')).join('')).join(''),
    causa: [6, 26].map((y, i) => l(`M20 ${y + 6}h5M39 ${y + 6}h5`, SD, 2.6) + nodo(3, y, 17, 12, [N, V][i]) + nodo(24, y, 16, 12, W, `stroke="${G}" stroke-width="1.4"`) + nodo(44, y, 17, 12, A)).join(''),
  };
  formas.auto = `<g opacity=".95">${hoja(6, 7, 21, 28, c(16.5, 15, 3.4, S) + c(12, 27, 3, V) + c(21, 27, 3, N) + l('M15.200 18 13 24.500M17.800 18l2.400 6.500', SD, 1.6), -7)}${hoja(37, 7, 21, 28, ren(41, 13, [13, 13, 13], G, 7) + [13, 20, 27].map((y, i) => c(42, y + 1.2, 2.6, [S, V, N][i])).join(''), 7)}</g>${hoja(21, 4, 23, 33, l('M27 14c0-7 11-7 11 0 0 4-5.500 4-5.500 9', A, 3) + c(32.5, 30, 2, A))}`;

  const D = {
    'h.entender': `${c(32, 19, 15.5, S, 'opacity=".38"')}<path d="M32 5a13 13 0 0 1 7.500 23.600c-1.600 1.200-2 2.400-2 4.400h-11c0-2-.4-3.200-2-4.400A13 13 0 0 1 32 5z" fill="${S}"/>${r(26.5, 33.5, 11, 3, A, 1.5)}${r(28, 38, 8, 2.6, A, 1.3)}${l('M28.500 21l3.500 3.500 3.500-3.500M32 24.500V33', W, 2)}${l('M10 19h4M50 19h4M15.500 6l2.800 2.800M48.500 6l-2.800 2.800', A, 2.4)}`,
    'h.esquema': huella('M32 12 14 32M32 12l18 20') + nodo(20, 4, 24, 14, A) + ren(25, 9.8, [14], W) + nodo(3, 26, 22, 14, W) + ren(7, 30, [14, 9], V) + nodo(39, 26, 22, 14, W) + ren(43, 30, [14, 9], N),
    'h.imagen': `${r(9, 5.6, 46, 34, 'rgba(75,36,23,.13)', 4)}${r(9, 4, 46, 34, W, 4)}<svg x="13" y="8" width="38" height="26" viewBox="0 0 64 44" preserveAspectRatio="none">${r(0, 0, 64, 44, C, 3)}${c(48, 13, 7, S)}${loma}<path d="M0 44V34c10-6 18-5 26 0s20 4 38-3v13z" fill="#1D6B57"/></svg>`,
    'h.practicar': hoja(9, 4, 40, 36, [[12, 0], [22, 1], [32, 0]].map(([y, on]) => c(16, y, 3.6, on ? A : W, on ? '' : `stroke="${G}" stroke-width="1.8"`) + (on ? tilde(16, y, W, 1.7) : '') + r(23, y - 1.3, on ? 20 : 15, 2.6, on ? A : G, 1.3)).join('')) + c(49, 30, 9.5, V) + tilde(49, 30, W, 3),
    'h.simulacro': hoja(12, 3, 34, 38, r(17, 8, 14, 3, A, 1.5) + ren(17, 16, [24, 19, 24, 15])) + `${c(47, 28, 11, A)}${c(47, 28, 8.4, W)}${l('M47 23v5l3.500 2.500', A, 2.2)}${r(45, 14.5, 4, 3, A, 1)}`,
    'h.repaso': `${r(9, 7.6, 46, 33, 'rgba(75,36,23,.13)', 5)}${r(9, 6, 46, 33, W, 5)}<path d="M14 6h36a5 5 0 0 1 5 5v4H9v-4a5 5 0 0 1 5-5z" fill="${A}"/>${l('M20 3.500v5M44 3.500v5', A, 3)}${huella('M17 23h15l0 9h15')}${c(17, 23, 3.4, S)}${c(32, 23, 3.4, V)}${c(32, 32, 3.4, N)}<path d="M45 36V25l8 2.800-8 2.800" fill="${A}" stroke="${A}" stroke-width="1.600" stroke-linejoin="round"/>`,
    'como.ejemplo': bolsa(7, 11) + bolsa(25.5, 11, N) + bolsa(44, 11, V),
    'como.pasos': [[6, 28, V], [23, 18, S], [40, 8, N]].map(([x, y, f], i) => r(x, y, 18, 40 - y, f, 3) + c(x + 9, y + 8, 5.4, W) + txt(x + 9, y + 11, i + 1, 8, A)).join(''),
    'como.analogia': l('M32 8v28M22 38h20', A, 3) + l('M12 13h40', A, 3) + c(32, 9, 3, N) + l('M12 13 6 26M12 13l6 13M52 13l-6 13M52 13l6 13', A, 1.4) + `<path d="M3 26h18a9 6 0 0 1-18 0zM43 26h18a9 6 0 0 1-18 0z" fill="${S}"/>` + r(8, 20, 8, 6, V, 1.5) + r(47, 21, 4.5, 5, N, 1) + r(52.5, 21, 4.5, 5, N, 1),
    'cantidad.5': puntos(5), 'cantidad.10': puntos(10), 'cantidad.15': puntos(15), 'cantidad.20': puntos(20),
    'tipos.corto': hoja(8, 9, 48, 26, l('M14 20h36M14 28h36', G, 1.3) + l('M14 17.500c4-4 5 3 9 0s5 2 8-1 6 1 8 0', A, 1.9)),
    'tipos.largo': hoja(12, 3, 40, 38, [11, 18, 25, 32].map((y) => l(`M17 ${y}h30`, G, 1.2)).join('') + l('M17 9c4-4 5 3 9 0s5 2 8-1 6 2 11 0M17 16c5-3 6 2 11 0s6-2 12 0M17 23c4-3 6 2 10 0s8-1 14 0', A, 1.8)),
    'dif.adaptativa': [30, 21, 26, 13, 8].map((y, i) => r(8 + i * 10, y, 7, 39 - y, i === 4 ? A : G, 2.5)).join('') + l('M10 23 21 13l10 5 10-12', N, 2.6) + l('m35 5.500 6 .5-.5 6', N, 2.6),
    'corr.momento': hoja(7, 6, 29, 32, ren(12, 12, [19, 14]) + [24, 31].map((y, i) => c(14, y, 2.8, i ? A : W, i ? '' : `stroke="${G}" stroke-width="1.600"`) + r(20, y - 1.2, 11, 2.4, i ? A : G, 1.2)).join('')) + `<path d="M39 12h17a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H46l-6 5v-5h-1z" fill="${V}"/>` + tilde(49.5, 21, W, 3),
    'corr.final': hoja(6, 8, 20, 27, ren(10, 14, [12, 9, 12]), -6) + hoja(18, 7, 20, 27, ren(22, 13, [12, 9, 12])) + `${l('M41 21h5m-2.500-3 3 3-3 3', A, 2.2)}<path d="M50 9v27" stroke="${A}" stroke-width="2.600" stroke-linecap="round"/><path d="M50 9h11l-3 4.500 3 4.500H50z" fill="${N}"/>`,
    'min.15': reloj(15), 'min.25': reloj(25), 'min.40': reloj(40),
    'hora.manana': r(0, 0, 64, 44, C, 0) + c(22, 25, 6.5, S) + l('M22 15.500v-2.500M15.300 18.300l-1.800-1.800M28.700 18.300l1.800-1.800M12.500 25h-2.500M31.500 25h2.500', S, 2) + '<path d="M0 29C14 23 26 25 38 28s18 1 26-3v20H0z" fill="#7CC5AC"/>',
    'hora.tarde': r(0, 0, 64, 44, '#FFE0B8', 0) + c(28, 18, 8, N) + loma, 'hora.noche': r(0, 0, 64, 44, '#24485F', 0) + '<path d="M40 6a10 10 0 1 0 9 14.500A8.500 8.500 0 0 1 40 6z" fill="#FFC94D"/>' + c(16, 11, 1.3, W) + c(26, 20, 1, W) + c(55, 8, 1.2, W) + '<path d="M0 36C14 27 26 27 38 32s18 3 26-1v13H0z" fill="#1B3A52"/>',
    'estilo.dibujo': hoja(8, 4, 48, 36, `<path d="M8 32C20 24 32 24 40 29s10 3 16 0v8a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="${V}"/>` + c(44, 14, 5, S) + r(18, 18, 12, 12, N, 2) + `<path d="m16 19 8-8 8 8z" fill="${A}"/>`),
    'estilo.pizarron': r(7, 5, 50, 31, '#B07A45', 3) + r(10, 8, 44, 25, '#1D6B57', 1.5) + l('M20 27V18l7-6 7 6v9zM42 15a3 3 0 1 0 .1 0M16 28h32', '#E9F3EC', 1.7) + r(38, 35, 9, 3, W, 1),
    'estilo.cuaderno': hoja(10, 3, 44, 38, [10, 17, 24, 31].map((y) => l(`M10 ${y}h44`, '#CFE0EF', .8)).join('') + [18, 26, 34, 42, 50].map((x) => l(`M${x} 3v38`, '#CFE0EF', .8)).join('') + l('M22 31V20l8-7 8 7v11zM44 14a3 3 0 1 0 .1 0', '#1F5E96', 1.8)),
  };
  Object.entries(formas).forEach(([k, d]) => { D[`tipo.${k}`] = d; });
  /* Los que ya existen en la maqueta docente, con otro nombre acá. */
  const igual = { 'h.apunte': ['h', 'apunte'], 'h.ejercicios': ['h', 'actividad'], 'venis.nuevo': ['', 'diagnostico'], 'venis.cuesta': ['', 'cuesta'], 'venis.hondo': ['', 'adelante'], 'dif.inicial': ['', 'facil'], 'dif.intermedia': ['', 'medio'], 'dif.desafiante': ['', 'alto'] };
  FH.dib = (campo, k) => { const id = `${campo}.${k}`; return D[id] ? `<svg viewBox="0 0 64 44" aria-hidden="true">${D[id]}</svg>` : igual[id] ? base(...igual[id]) : base(campo, k); };

  /* ---------- Ilustraciones de una explicación ---------- */
  const t2 = (x, y, t, s = 17, f = T, w = 800) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" text-anchor="middle" fill="${f}" font-family="Nunito">${t}</text>`;
  const bolsaG = (x, f) => `<path d="M${x} 62h92l7 74a9 9 0 0 1-9 9H${x + 2}a9 9 0 0 1-9-9z" fill="${f}"/><path d="M${x + 26} 62V50a20 20 0 0 1 40 0v12" fill="none" stroke="#4B2417" stroke-width="5" stroke-linecap="round"/><rect x="${x + 8}" y="78" width="76" height="24" rx="7" fill="#fff"/><rect x="${x + 8}" y="108" width="76" height="24" rx="7" fill="#fff"/>${t2(x + 46, 96, 'x', 18)}${t2(x + 46, 126, '1500', 16)}`;
  FH.figura = {
    ejemplo: `<svg viewBox="0 0 600 190" role="img" aria-label="Tres bolsas iguales. En cada una hay un alfajor, que cuesta x, y una gaseosa de 1500 pesos. Las tres juntas valen 13500.">${bolsaG(30, '#FFC94D')}${bolsaG(154, '#FFAA78')}${bolsaG(278, '#9AD5C1')}${t2(425, 112, '=', 34)}<rect x="452" y="74" width="128" height="58" rx="16" fill="#1B3A52"/>${t2(516, 111, '$ 13.500', 22, '#fff', 900)}${t2(200, 176, 'Tres compras iguales: 3 (x + 1500)', 16, '#4D5868')}</svg>`,
  };
  /* La misma balanza en tres estilos: sirve para la analogía y para «Crear una imagen». */
  FH.balanza = (estilo = 'dibujo', alt = 'Una balanza en equilibrio: de un lado, tres bolsas con una caja y dos pesas; del otro, veintiuna pesas.') => {
    const p = { dibujo: ['#E3F0FB', '#1B3A52', '#FFC94D', '#202C3D', ['#FFC94D', '#FFAA78', '#9AD5C1'], 6], pizarron: ['#1D6B57', '#F4FAF6', 'none', '#F4FAF6', ['none', 'none', 'none'], 3.5], cuaderno: ['#fff', '#1F5E96', 'none', '#1F5E96', ['none', 'none', 'none'], 3] }[estilo], [fondo, linea, plato, letra, bs, g] = p, trazo = `stroke="${linea}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"`, fino = `stroke="${linea}" stroke-width="${Math.min(g, 3)}" stroke-linejoin="round"`;
    const fondoX = estilo === 'dibujo' ? '<path d="M0 262c120-44 230-40 330-14s190 18 310-20v112H0z" fill="#A9CFBD"/><circle cx="560" cy="58" r="30" fill="#FFC94D" opacity=".75"/>' : estilo === 'cuaderno' ? Array.from({ length: 21 }, (_, i) => `<path d="M${i * 32} 0v340M0 ${i * 32}h640" stroke="#D3E3F1" stroke-width="1"/>`).join('') : '<rect x="6" y="6" width="628" height="328" rx="14" fill="none" stroke="#B07A45" stroke-width="12"/>';
    const bolsas = [92, 148, 204].map((x, i) => `<path d="M${x - 23} 178h46l4 44a4 4 0 0 1-4 4h-46a4 4 0 0 1-4-4z" fill="${bs[i]}" ${estilo === 'dibujo' ? '' : fino}/><path d="M${x - 9} 178v-6a9 9 0 0 1 18 0v6" fill="none" ${fino}/>${t2(x, 208, 'x + 2', 15, letra)}`).join('');
    const pesas = Array.from({ length: 21 }, (_, i) => `<rect x="${430 + (i % 7) * 18}" y="${210 - Math.floor(i / 7) * 17}" width="14" height="14" rx="3" fill="${estilo === 'dibujo' ? '#FF9A5F' : 'none'}" ${estilo === 'dibujo' ? '' : fino}/>`).join('');
    return `<svg viewBox="0 0 640 340" role="img" aria-label="${alt}"><rect width="640" height="340" fill="${fondo}"/>${fondoX}<path d="M320 78v196M258 278h124" fill="none" ${trazo}/><path d="M148 92h344" fill="none" ${trazo}/><circle cx="320" cy="78" r="11" fill="${estilo === 'dibujo' ? '#FF782D' : fondo}" ${estilo === 'dibujo' ? '' : fino}/><path d="M148 92 52 228M148 92l96 136M492 92l-96 136M492 92l96 136" fill="none" ${fino}/>${bolsas}${pesas}<path d="M44 228h208q-14 34-104 34T44 228zM388 228h208q-14 34-104 34t-104-34z" fill="${plato}" ${estilo === 'dibujo' ? '' : fino}/>${t2(320, 316, '3 (x + 2) = 21', 25, letra, 900)}</svg>`;
  };
})();
