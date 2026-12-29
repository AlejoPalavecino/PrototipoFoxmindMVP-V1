import type { ReactNode } from 'react';

// Los dibujos de las herramientas y de sus opciones, tomados de design/foxy-herramientas/js/dibujos.js.
// Todos van en un lienzo de 64 × 44. El color fuerte es `currentColor`: lo pone el tono de cada herramienta (foxy-herramientas.css).

const A = 'currentColor', G = '#DCCDBB', W = '#fff', S = '#FFC94D', N = '#FF9A5F', V = '#7CC4AC', T = '#202C3D', PINO = '#1D6B57', CIELO = '#CFE6FB', PAPEL = '#F1E7DA';

const R = ({ x, y, w, h, f, rx = 2, ...resto }: {
  x: number; y: number; w: number; h: number; f: string; rx?: number; stroke?: string; strokeWidth?: number; strokeDasharray?: string; opacity?: number }) =>
  <rect x={x} y={y} width={w} height={h} rx={rx} fill={f} {...resto} />;
const C = ({ x, y, q, f, ...resto }: { x: number; y: number; q: number; f: string; stroke?: string; strokeWidth?: number; opacity?: number }) =>
  <circle cx={x} cy={y} r={q} fill={f} {...resto} />;
const L = ({ d, s = A, w = 2.4, punteado }: { d: string; s?: string; w?: number; punteado?: string }) =>
  <path d={d} fill="none" stroke={s} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={punteado} />;
const Hoja = ({ x, y, w, h, giro = 0, children }: { x: number; y: number; w: number; h: number; giro?: number; children?: ReactNode }) =>
  <g transform={`rotate(${giro} ${x + w / 2} ${y + h / 2})`}>
    <R x={x} y={y + 1.6} w={w} h={h} f="rgba(75,36,23,.13)" rx={3} /><R x={x} y={y} w={w} h={h} f={W} rx={3} />{children}
  </g>;
const Ren = ({ x, y, ws, f = G }: { x: number; y: number; ws: readonly number[]; f?: string }) =>
  <>{ws.map((w, i) => <R key={i} x={x} y={y + i * 5} w={w} h={2.4} f={f} rx={1.2} />)}</>;
const Tilde = ({ x, y, w = 2.2 }: { x: number; y: number; w?: number }) => <L d={`M${x - 2.6} ${y}l2 2.1 3.6-4.2`} s={W} w={w} />;
const Txt = ({ x, y, s = 9, f = A, children }: { x: number; y: number; s?: number; f?: string; children: string }) =>
  <text x={x} y={y} fontSize={s} fontWeight="900" textAnchor="middle" fill={f}>{children}</text>;
const Gente = ({ xs }: { xs: readonly (readonly [number, string])[] }) => <>{xs.map(([x, f]) => <g key={x}>
  <C x={x} y={15} q={5} f={f} /><path d={`M${x - 8} 35c0-8 3.5-12 8-12s8 4 8 12z`} fill={f} />
</g>)}</>;
const Lapiz = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y}) rotate(38)`}>
  <R x={-2.5} y={-17} w={5} h={15} f={S} rx={1} /><R x={-2.5} y={-20} w={5} h={4} f={N} rx={1} /><path d="M-2.5-2h5L0 3z" fill={T} />
</g>;
const Loma = ({ x, y }: { x: number; y: number }) => <>
  <path d="M4 38C20 38 24 30 34 24S50 9 60 9v29z" fill={A} opacity=".16" />
  <L d="M4 38C20 38 24 30 34 24S50 9 60 9" punteado=".1 5" /><C x={x} y={y} q={6} f={S} /><C x={x} y={y} q={2.4} f={T} />
</>;
const Barras = ({ n }: { n: number }) => <>{[10, 19, 28].map((h, i) => <R key={h} x={15 + i * 12.5} y={37 - h} w={9.5} h={h} f={i < n ? A : G} rx={3} />)}</>;
const Opcion = ({ y, on, cuadrada }: { y: number; on: boolean; cuadrada?: boolean }) => {
  const borde = on ? {} : { stroke: G, strokeWidth: 1.8 };
  return <>
    {cuadrada ? <R x={12} y={y - 3.6} w={7.2} h={7.2} f={on ? A : W} {...borde} /> : <C x={15.6} y={y} q={3.6} f={on ? A : W} {...borde} />}
    {on && <Tilde x={15.6} y={y} w={1.7} />}<R x={24} y={y - 1.3} w={on ? 26 : 20} h={2.6} f={on ? A : G} rx={1.3} />
  </>;
};
const Paginas = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => n - 1 - i).map(i =>
  <Hoja key={i} x={21 - (n - 1) * 4 + i * 8} y={5 + i * 2} w={23} h={31}>{i === 0 && <Ren x={24.5 - (n - 1) * 4} y={11} ws={[16, 14, 16, 9]} />}</Hoja>)}</>;
const Tabla = ({ n }: { n: number }) => {
  const w = 44 / (n + 1);
  return <Hoja x={8} y={5} w={48} h={34}>{[0, 1, 2].map(y => Array.from({ length: n + 1 }, (_, x) =>
    <R key={`${x}-${y}`} x={10 + x * w} y={7.5 + y * 10} w={w - 1.6} h={8.4} f={y === 0 ? A : x === 0 ? S : PAPEL} rx={1.6} />))}</Hoja>;
};
const Texto = () => <Hoja x={12} y={6} w={28} h={33}><Ren x={16} y={13} ws={[19, 15, 19, 11]} /></Hoja>;

const dibujos = {
  'h.PLAN': <Hoja x={13} y={3} w={38} h={38}><R x={17} y={7} w={7} h={8} f={S} /><R x={25.5} y={7} w={14} h={8} f={N} /><R x={41} y={7} w={6} h={8} f={V} />
      <Ren x={17} y={20} ws={[30, 26, 29, 16]} /></Hoja>,
  'h.MATERIALS': <>
    <Hoja x={33} y={5} w={23} h={31} giro={9}><Ren x={37} y={11} ws={[15, 11]} /></Hoja><Hoja x={8} y={6} w={23} h={31} giro={-9}><Ren x={12} y={12} ws={[15, 11]} /></Hoja>
    <Hoja x={20} y={4} w={25} h={35}>{[S, N, V].map((f, i) => <g key={f}><C x={26} y={12 + i * 9} q={2.6} f={f} /><R x={31} y={11 + i * 9} w={10} h={2.4} f={G} rx={1.2} /></g>)}</Hoja>
  </>,
  'h.NOTE': <>
    <path d="M32 10C25 5 15 5 7 8v28c8-3 18-3 25 2 7-5 17-5 25-2V8c-8-3-18-3-25 2z" fill={A} />
    <path d="M32 9C25 4 16 4 9 6v27c7-2 16-2 23 3 7-5 16-5 23-3V6C48 4 39 4 32 9z" fill={W} />
    <Ren x={13} y={12} ws={[14, 13, 14]} /><R x={36} y={11} w={15} h={9} f={S} /><Ren x={36} y={24} ws={[15, 10]} /><L d="M32 10v25" s={G} w={1.6} />
  </>,
  'h.ADAPT': <>
    <Hoja x={5} y={17} w={16} h={22}><Ren x={8} y={22} ws={[10, 7]} /></Hoja><Hoja x={24} y={11} w={16} h={28}><Ren x={27} y={16} ws={[10, 8, 10]} /></Hoja>
    <Hoja x={43} y={4} w={16} h={35}><Ren x={46} y={9} ws={[10, 8, 10, 7]} /></Hoja>
    <R x={5} y={17} w={16} h={3} f={V} rx={1.5} /><R x={24} y={11} w={16} h={3} f={S} rx={1.5} /><R x={43} y={4} w={16} h={3} f={N} rx={1.5} />
  </>,
  'h.ACTIVITY': <>
    <Hoja x={12} y={4} w={34} h={36}>{[S, N, V].map((f, i) => <g key={f}><C x={18.5} y={11 + i * 10} q={3} f={f} /><R x={25} y={9.8 + i * 10} w={[16, 13, 9][i]} h={2.4} f={G} rx={1.2} /></g>)}</Hoja>
    <Lapiz x={43} y={36} />
  </>,
  'h.QUIZ': <Hoja x={8} y={4} w={48} h={36}><Opcion y={12} on={false} /><Opcion y={22} on /><Opcion y={32} on={false} /></Hoja>,
  'h.RUBRIC': <Hoja x={8} y={4} w={48} h={36}>{[0, 1, 2].map(y => [0, 1, 2, 3].map(x =>
    <R key={`${x}-${y}`} x={11 + x * 10.8} y={7 + y * 10.4} w={9.4} h={8.8} f={x === 0 ? A : (x + y) % 3 === 1 ? [S, N, V][y] : PAPEL} />))}</Hoja>,
  'h.DIAGRAM': <>
    <L d="M32 16v7M32 23H14v5M32 23h18v5M32 23v5" s={A} w={2} /><R x={20} y={4} w={24} h={12} f={A} rx={4} /><R x={25} y={9} w={14} h={2.4} f={W} rx={1.2} />
    {[S, N, V].map((f, i) => <g key={f}><R x={4 + i * 19} y={27} w={18} h={13} f={f} rx={4} /><R x={8 + i * 19} y={32.3} w={10} h={2.4} f={W} rx={1.2} /></g>)}
  </>,
  'h.CHAT': <>
    <path d="M10 8h32a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H22l-8 7v-7h-4a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill={W} />
    <C x={17} y={18} q={2.6} f={N} /><C x={26} y={18} q={2.6} f={S} /><C x={35} y={18} q={2.6} f={V} />
    <path d="M40 24h14a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5H40a5 5 0 0 1-5-5v-5a5 5 0 0 1 5-5z" fill={A} />
  </>,
  'grupo.cuesta': <Loma x={18} y={34} />, 'grupo.bien': <Loma x={34} y={24} />, 'grupo.adelante': <Loma x={54} y={10} />,
  'momento.presentar': <>
    <path d="M32 38V24" stroke={A} strokeWidth="2.6" strokeLinecap="round" /><path d="M32 26c-8 0-10-5-10-9 7 0 10 3 10 9zM32 22c0-6 3-9 10-9 0 5-3 9-10 9z" fill={V} />
        <R x={20} y={37} w={24} h={3} f={G} rx={1.5} />
  </>,
  'momento.practicar': <><Hoja x={14} y={6} w={30} h={33}><Ren x={19} y={13} ws={[19, 15, 19, 11]} /></Hoja><Lapiz x={44} y={35} /></>,
  'momento.repasar': <><Texto /><C x={41} y={25} q={8.5} f={CIELO} stroke={A} strokeWidth={2.6} /><L d="M47.5 31.5 53 37" w={3.4} /></>,
  'momento.cerrar': <><path d="M8 39 26 16l9 11 6-7 15 19z" fill={A} opacity=".2" /><L d="M26 17V5" /><path d="M27 5h13l-3.5 4 3.5 4H27z" fill={N} /></>,
  'modo.individual': <Gente xs={[[32, A]]} />, 'modo.parejas': <Gente xs={[[22, A], [42, N]]} />, 'modo.grupos': <Gente xs={[[11, V], [53, V], [25, A], [39, N]]} />,
  ficha: <Hoja x={17} y={3} w={30} h={38}>{[9, 18, 27].map(y => <g key={y}>
    <C x={22.5} y={y + 1} q={2.4} f={A} /><R x={28} y={y - .2} w={14} h={2.4} f={G} rx={1.2} /><L d={`M28 ${y + 5.6}h14`} s={G} w={1} punteado="1 2" />
  </g>)}</Hoja>,
  ticket: <>
    <path d="M8 12h48v7a4 4 0 0 0 0 8v7H8v-7a4 4 0 0 0 0-8z" fill={W} /><L d="M42 14v18" s={G} w={1.8} punteado="2 3" /><Ren x={16} y={18} ws={[20, 15]} /><C x={49} y={23} q={4.2} f={V} />
        <Tilde x={49} y={23} />
  </>,
  puesta: <>
    <path d="M8 6h28a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H20l-7 6v-6H8a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z" fill={W} /><Ren x={10} y={11.5} ws={[22, 15]} />
    <path d="M32 19h24a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-4v6l-7-6H32a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z" fill={A} /><Ren x={34} y={24} ws={[20, 13]} f={W} />
  </>,
  adaptacion: <><R x={8} y={30} w={14} h={9} f={V} /><R x={23} y={22} w={14} h={17} f={S} /><R x={38} y={12} w={14} h={27} f={N} /><L d="M10 23 24 14l14-9" punteado=".1 5" />
      <C x={41} y={5} q={3} f={A} /></>,
  tarjetas: <>
    {[[8, 5], [25, 5], [42, 5], [8, 24], [25, 24], [42, 24]].map(([x, y], i) => {
      const llena = i === 1 || i === 3;
      return <R key={i} x={x} y={y} w={14} h={15} f={llena ? S : W} rx={2.5} stroke={llena ? 'none' : G} strokeWidth={1.4} strokeDasharray="2.5 2" />;
    })}<Txt x={32} y={16} f={T}>x</Txt><Txt x={15} y={35} s={8} f={T}>( )</Txt>
  </>,
  'formato.apunte': <Hoja x={17} y={3} w={30} h={38}><R x={21} y={7} w={14} h={3} f={A} rx={1.5} /><Ren x={21} y={14} ws={[22, 19]} /><R x={21} y={24} w={22} h={7} f={S} />
      <Ren x={21} y={34} ws={[16]} /></Hoja>,
  'formato.guia-teorica': <Hoja x={17} y={3} w={30} h={38}>{[7, 18, 29].map(y => <g key={y}><R x={21} y={y} w={12} h={3} f={A} rx={1.5} /><R x={21} y={y + 5} w={22} h={2.2} f={G} rx={1} />
      </g>)}</Hoja>,
  'formato.guia-lectura': <Hoja x={17} y={3} w={30} h={38}><Ren x={27} y={8} ws={[16, 14, 16, 12, 16, 9]} />{[V, S, N].map((f, i) => <C key={f} x={22} y={9.5 + i * 10.2} q={2.3} f={f} />)}</Hoja>,
  'formato.ficha': <Hoja x={12} y={9} w={40} h={26}><R x={16} y={13} w={16} h={3} f={A} rx={1.5} /><Ren x={16} y={20} ws={[32, 27, 18]} /></Hoja>,
  'extension.1': <Paginas n={1} />, 'extension.2': <Paginas n={2} />, 'extension.3': <Paginas n={3} />,
  ejemplo: <Hoja x={12} y={5} w={40} h={34}><Txt x={32} y={16} s={8.5}>2x = 14</Txt><L d="M32 20v5m-2.6-2 2.6 2.6 2.6-2.6" s={N} w={1.8} /><Txt x={32} y={35} s={8.5} f={PINO}>x = 7</Txt></Hoja>,
  errores: <><path d="M32 5 54 39H10z" fill={S} stroke={S} strokeWidth="4" strokeLinejoin="round" /><L d="M32 17v10" s={T} w={3.4} /><C x={32} y={33.5} q={2.1} f={T} /></>,
  glosario: <Hoja x={12} y={5} w={40} h={34}>{[S, V, N].map((f, i) => <g key={f}><R x={16} y={10 + i * 9} w={11} h={5} f={f} />
      <R x={30} y={11.3 + i * 9} w={[17, 13, 16][i]} h={2.4} f={G} rx={1.2} /></g>)}</Hoja>,
  preguntas: <><C x={32} y={22} q={16} f={W} /><Txt x={32} y={30} s={22}>?</Txt></>,
  guiada: <Hoja x={17} y={3} w={30} h={38}>{[9, 18, 27].map(y => <g key={y}><C x={22} y={y + 2} q={2.3} f={V} /><L d={`M27 ${y + 4}h15`} w={1.4} punteado="1.5 2.4" /></g>)}</Hoja>,
  estandar: <Hoja x={17} y={3} w={30} h={38}><Ren x={22} y={9} ws={[20, 16, 20, 13, 18]} /></Hoja>,
  desafio: <Hoja x={17} y={3} w={30} h={38}><Ren x={22} y={9} ws={[20, 16, 20]} /><path d="m43 21 3 6.2 6.8 1-4.9 4.7 1.1 6.7-6-3.2-6 3.2 1.1-6.7-4.9-4.7 6.8-1z" fill={N} /></Hoja>,
  'dificultad.facil': <Barras n={1} />, 'dificultad.medio': <Barras n={2} />, 'dificultad.alto': <Barras n={3} />,
  'corr.rubrica': <Tabla n={3} />, 'corr.nota': <Hoja x={14} y={5} w={36} h={34}><Txt x={32} y={30} s={24}>8</Txt></Hoja>,
  'corr.sin': <><path d="M12 7h40a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H30l-9 8v-8h-9a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4z" fill={W} /><Ren x={16} y={14} ws={[32, 28, 18]} /></>,
  'uso.diagnostico': <Loma x={10} y={37.5} />,
  'uso.repaso': <><Texto /><C x={43} y={28} q={9} f={V} /><L d="M39 28a4 4 0 1 1 1.3 3M39 33v-2.6h2.6" s={W} w={1.9} /></>,
  'uso.evaluacion': <><Hoja x={14} y={4} w={34} h={36}><Ren x={19} y={10} ws={[14, 22, 18, 22]} /></Hoja><C x={45} y={13} q={8} f={N} /><Txt x={45} y={16.5} f={T}>10</Txt></>,
  'preguntas.ALL_FORMATS': <>
    <Hoja x={5} y={6} w={26} h={15}><C x={11} y={13.5} q={3} f={A} /><R x={17} y={12.3} w={10} h={2.4} f={A} rx={1.2} />
        </Hoja><Hoja x={34} y={6} w={26} h={15}><R x={38} y={10.5} w={6} h={6} f={A} /><R x={47} y={12.3} w={10} h={2.4} f={A} rx={1.2} /></Hoja>
    <Hoja x={5} y={24} w={26} h={15}><Txt x={12} y={35} s={10}>V</Txt><Txt x={23} y={35} s={10}>F</Txt></Hoja><Hoja x={34} y={24} w={26} h={15}><L d="M38 30h18M38 34.500h12" s={G} w={1.6} /></Hoja>
  </>,
  'preguntas.CHOICE': <Hoja x={8} y={5} w={48} h={34}><Opcion y={13} on={false} /><Opcion y={22} on /><Opcion y={31} on={false} /></Hoja>,
  'preguntas.MULTIPLE': <Hoja x={8} y={5} w={48} h={34}><Opcion y={13} on cuadrada /><Opcion y={22} on={false} cuadrada /><Opcion y={31} on cuadrada /></Hoja>,
  'preguntas.TRUE_FALSE': <><R x={6} y={9} w={24} h={26} f={A} rx={6} /><Txt x={18} y={28} s={16} f={W}>V</Txt><R x={34} y={9} w={24} h={26} f={W} rx={6} /><Txt x={46} y={28} s={16}>F</Txt></>,
  'preguntas.DEVELOPMENT': <Hoja x={8} y={5} w={48} h={34}>{[13, 20, 27].map(y => <L key={y} d={`M14 ${y}h34`} s={G} w={1.3} />)}<L
      d="M14 11c4-4 5 3 9 0s5 2 8-1M14 18.5c5-3 6 2 11 0"
      w={1.9} /></Hoja>,
  'niveles.3': <Tabla n={3} />, 'niveles.4': <Tabla n={4} />,
  'para.tp': <><Hoja x={14} y={5} w={30} h={34}><R x={18} y={9} w={13} h={3} f={A} rx={1.5} /><Ren x={18} y={17} ws={[21, 17, 21]} /></Hoja><Lapiz x={45} y={36} /></>,
  'para.ev': <><Hoja x={14} y={4} w={34} h={36}><Ren x={19} y={10} ws={[14, 22, 18, 22]} /></Hoja><C x={45} y={13} q={8} f={N} /><Txt x={45} y={16.5} f={T}>10</Txt></>,
  'para.oral': <><Gente xs={[[18, A]]} /><path d="M32 7h22a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H40l-7 5v-5h-1a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4z" fill={W} /><Ren x={34} y={12} ws={[18, 12]} /></>,
  'recursos.pizarron': <><R x={7} y={6} w={50} h={29} f="#B07A45" rx={3} /><R x={10} y={9} w={44} h={23} f={PINO} rx={1.5} /><L d="M16 16h15M16 22h22" s="#E9F3EC" w={2} />
      <R x={38} y={34} w={9} h={3} f={W} rx={1} /></>,
  'recursos.proyector': <><path d="M18 25 56 5v32z" fill={S} opacity=".5" /><R x={6} y={17} w={22} h={16} f={A} rx={4} /><C x={21} y={25} q={4.5} f={W} /></>,
  'recursos.celulares': <><R x={16} y={5} w={16} h={32} f={T} rx={3.5} /><R x={18} y={8.5} w={12} h={23} f={CIELO} rx={1.5} /><R x={35} y={9} w={15} h={29} f={T} rx={3.5} />
      <R x={37} y={12} w={11} h={21} f={S} rx={1.5} /></>,
  'recursos.fotocopias': <><Hoja x={24} y={4} w={24} h={31} giro={7} /><Hoja x={19} y={5} w={24} h={31} /><Hoja x={14} y={6} w={24} h={32} giro={-7}><Ren x={18} y={12} ws={[16, 13, 16, 9]} />
      </Hoja></>,
  'destino.actividad': <>
    <Hoja x={9} y={4} w={30} h={36}><R x={13} y={8} w={14} h={3} f={A} rx={1.5} /><Ren x={13} y={15} ws={[22, 18, 22, 11]} /></Hoja><C x={47} y={29} q={10} f={PINO} />
        <L d="m42.5 29 3.2 3.3 6-6.6" s={W} w={2.8} />
  </>,
  'destino.material': <>
    <R x={8} y={38} w={48} h={3} f={G} rx={1.5} /><R x={12} y={9} w={9} h={29} f={N} /><R x={22.5} y={14} w={8} h={24} f={PINO} /><R x={32} y={7} w={10} h={31} f={A} />
    <g transform="rotate(14 50 38)"><R x={45} y={11} w={8} h={27} f={S} /></g><R x={14} y={14} w={5} h={2.4} f={W} rx={1} /><R x={34.5} y={12} w={5} h={2.4} f={W} rx={1} />
  </>,
  'lee.aula': <><R x={6} y={9} w={52} h={29} f={W} rx={5} /><R x={6} y={9} w={52} h={7} f={A} rx={3} />{[S, N, V].map((f, i) => <R key={f} x={11 + i * 15} y={20} w={12} h={14} f={f} />)}</>,
  'lee.elijo': <><Hoja x={8} y={9} w={20} h={27}><Ren x={11} y={15} ws={[13, 10]} /></Hoja><Hoja x={35} y={9} w={20} h={27}><Ren x={38} y={15} ws={[13, 10]} />
      </Hoja><C x={52} y={32} q={8} f={PINO} /><Tilde x={52} y={32} w={2.6} /></>,
  // «Llevar al aula»: qué va a ser y qué parte va.
  'destino.act': <><Hoja x={9} y={4} w={30} h={36}><R x={13} y={8} w={14} h={3} f={A} rx={1.5} /><Ren x={13} y={15} ws={[22, 18, 22, 11]} /></Hoja>
    <C x={47} y={29} q={10} f={PINO} /><L d="m42.5 29 3.2 3.3 6-6.6" s={W} w={2.8} /></>,
  'destino.mat': <><R x={8} y={38} w={48} h={3} f={G} rx={1.5} /><R x={12} y={9} w={9} h={29} f={N} /><R x={22.5} y={14} w={8} h={24} f={PINO} /><R x={32} y={7} w={10} h={31} f={A} />
    <g transform="rotate(14 50 38)"><R x={45} y={11} w={8} h={27} f={S} /></g><R x={14} y={14} w={5} h={2.4} f={W} rx={1} /><R x={34.5} y={12} w={5} h={2.4} f={W} rx={1} /></>,
  'parte.clase': <><g transform="translate(-9 0)"><Gente xs={[[22, A], [42, N]]} /></g><Hoja x={43} y={13} w={16} h={22}><Ren x={46} y={18} ws={[10, 8, 10]} /></Hoja></>,
} satisfies Record<string, ReactNode>;

export type FoxyDibujoId = keyof typeof dibujos;
/** El dibujo de una opción: el propio del campo o el general de su valor. */
export const dibujoDe = (campo: string, valor: string): FoxyDibujoId | undefined =>
  ([`${campo}.${valor}`, valor] as const).find((clave): clave is FoxyDibujoId => Object.hasOwn(dibujos, clave));

/** Decorativo: el nombre de la opción va siempre al lado. */
export function FoxyDibujo({ id }: { id: FoxyDibujoId }) {
  return <svg className="fmr-foxy-dib" viewBox="0 0 64 44" aria-hidden="true" focusable="false">{dibujos[id]}</svg>;
}
