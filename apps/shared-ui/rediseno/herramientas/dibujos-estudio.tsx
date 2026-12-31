import type { ReactNode } from 'react';
import { A, C, CIELO, G, Hoja, L, N, PINO, R, Ren, S, T, Tilde, Txt, V, W } from './dibujo-piezas.tsx';
import { dibujosDocentes as docente } from './foxy-dibujos.tsx';

// Los dibujos de las herramientas de Mi estudio, tomados de design/estudio-herramientas/js/dibujos.js.
// Los que ya existen en las docentes se reutilizan con el nombre que tienen acá.

const HILO = '#D9A66B', MADERA = '#B07A45', TIZA = '#E9F3EC', RENGLON = '#CFE0EF', TINTA = '#1F5E96';

const Huella = ({ d }: { d: string }) => <><L d={d} s={HILO} w={3} /><L d={d} s="#FFF7EC" w={1} punteado="1.5 3" /></>;
const Nodo = ({ x, y, w, h, f, borde, tenue }: { x: number; y: number; w: number; h: number; f: string; borde?: string; tenue?: boolean }) =>
  <R x={x} y={y} w={w} h={h} f={f} rx={3} stroke={borde} strokeWidth={borde ? 1.5 : undefined} opacity={tenue ? .75 : undefined} />;
/** Una bolsa con una caja: la misma idea que se repite en un ejemplo de todos los días. */
const Bolsa = ({ x, y, f = S }: { x: number; y: number; f?: string }) => <>
  <path d={`M${x} ${y + 5}h13l1.5 13a2 2 0 0 1-2 2H${x + .5}a2 2 0 0 1-2-2z`} fill={f} /><L d={`M${x + 3.5} ${y + 5}v-2a3 3 0 0 1 6 0v2`} w={1.5} />
  <Txt x={x + 6.5} y={y + 15.5} s={8} f={T}>x</Txt>
</>;
const Puntos = ({ n }: { n: number }) => {
  const x0 = 32 - (n / 5 * 9 - 3) / 2;
  return <>{Array.from({ length: n }, (_, i) => <R key={i} x={x0 + Math.floor(i / 5) * 9} y={3.5 + (i % 5) * 7.6} w={6} h={6} f={A} />)}</>;
};
const Globo = ({ x, y }: { x: number; y: number }) => <><C x={x} y={y} q={3.6} f={W} stroke={G} strokeWidth={1.8} /></>;

/** Las formas de un esquema. */
const formas = {
  CONCEPT_MAP: <><Huella d="M32 22 12 9M32 22 52 9M32 22 12 36M32 22 52 36" /><Nodo x={21} y={16} w={22} h={12} f={A} /><Nodo x={3} y={4} w={19} h={10} f={S} />
    <Nodo x={42} y={4} w={19} h={10} f={V} /><Nodo x={3} y={31} w={19} h={10} f={N} /><Nodo x={42} y={31} w={19} h={10} f={CIELO} /></>,
  TREE: <><Huella d="M18 22h6V8h6M24 22h6M24 22v14h6M47 8h3M47 22h3M47 36h3" /><Nodo x={3} y={16} w={16} h={12} f={A} />
    {[S, V, N].map((f, i) => <g key={f}><Nodo x={29} y={3 + i * 14} w={18} h={10} f={f} /><Nodo x={50} y={3 + i * 14} w={11} h={10} f={W} borde={f} /></g>)}</>,
  PROCESS: <><Huella d="M10 17h44M54 24v9a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-9" />
    {([[10, S], [25, V], [39, N], [54, A]] as const).map(([x, f], i) => <g key={x}><C x={x} y={17} q={7.4} f={W} /><C x={x} y={17} q={6} f={f} />
      <Txt x={x} y={20} s={8} f={i === 3 ? W : T}>{String(i + 1)}</Txt></g>)}</>,
  TIMELINE: <><Huella d="M3 22h58" />{([[10, true, S], [24, false, V], [38, true, N], [53, false, CIELO]] as const).map(([x, arriba, f]) => <g key={x}>
    <L d={`M${x} 22V${arriba ? 15 : 29}`} s={HILO} w={1.8} /><Nodo x={x - 8} y={arriba ? 4 : 29} w={16} h={11} f={f} /><C x={x} y={22} q={3} f={A} /></g>)}</>,
  COMPARISON: <>{[0, 1, 2].map(y => [0, 1, 2].map(x => (y || x) && <Nodo key={`${x}-${y}`} x={4 + x * 19.4} y={4 + y * 12.6} w={17.4} h={10.6}
    f={y === 0 ? A : x === 0 ? W : [S, V][x - 1]} tenue={y > 0 && x > 0} />))}</>,
  CAUSE_EFFECT: <>{[6, 26].map((y, i) => <g key={y}><L d={`M20 ${y + 6}h5M39 ${y + 6}h5`} s={HILO} w={2.6} /><Nodo x={3} y={y} w={17} h={12} f={[N, V][i]} />
    <Nodo x={24} y={y} w={16} h={12} f={W} borde={G} /><Nodo x={44} y={y} w={17} h={12} f={A} /></g>)}</>,
} satisfies Record<string, ReactNode>;

const Paisaje = () => <><path d="M8 32C20 24 32 24 40 29s10 3 16 0v8a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill={V} /><C x={44} y={14} q={5} f={S} />
  <R x={18} y={18} w={12} h={12} f={N} /><path d="m16 19 8-8 8 8z" fill={A} /></>;

export const dibujosEstudio = {
  'e.EXPLANATION': <><C x={32} y={19} q={15.5} f={S} opacity={.38} />
    <path d="M32 5a13 13 0 0 1 7.5 23.6c-1.6 1.2-2 2.4-2 4.4h-11c0-2-.4-3.2-2-4.4A13 13 0 0 1 32 5z" fill={S} />
    <R x={26.5} y={33.5} w={11} h={3} f={A} rx={1.5} /><R x={28} y={38} w={8} h={2.6} f={A} rx={1.3} /><L d="M28.5 21l3.5 3.5 3.5-3.5M32 24.5V33" s={W} w={2} />
    <L d="M10 19h4M50 19h4M15.5 6l2.8 2.8M48.5 6l-2.8 2.8" /></>,
  'e.NOTE': docente['h.NOTE'],
  'e.OUTLINE': <><Huella d="M32 12 14 32M32 12l18 20" /><Nodo x={20} y={4} w={24} h={14} f={A} /><Ren x={25} y={9.8} ws={[14]} f={W} />
    <Nodo x={3} y={26} w={22} h={14} f={W} /><Ren x={7} y={30} ws={[14, 9]} f={V} /><Nodo x={39} y={26} w={22} h={14} f={W} /><Ren x={43} y={30} ws={[14, 9]} f={N} /></>,
  'e.IMAGE': <><R x={9} y={5.6} w={46} h={34} f="rgba(75,36,23,.13)" rx={4} /><R x={9} y={4} w={46} h={34} f={W} rx={4} /><R x={13} y={8} w={38} h={26} f={CIELO} />
    <C x={41.5} y={15.5} q={4.2} f={S} /><path d="M13 29c8-5 15-5 22-2s11 2 16-.5V32a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2z" fill="#A9CFBD" />
    <path d="M13 32v-4c6-3.5 11-3 15.5 0S40 30.5 51 26.5V32a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2z" fill={PINO} /></>,
  'e.QUIZ': <><Hoja x={9} y={4} w={40} h={36}>{([[12, false], [22, true], [32, false]] as const).map(([y, on]) => <g key={y}>
    {on ? <><C x={16} y={y} q={3.6} f={A} /><Tilde x={16} y={y} w={1.7} /></> : <Globo x={16} y={y} />}<R x={23} y={y - 1.3} w={on ? 20 : 15} h={2.6} f={on ? A : G} rx={1.3} /></g>)}</Hoja>
    <C x={49} y={30} q={9.5} f={V} /><Tilde x={49} y={30} w={3} /></>,
  'e.EXERCISE': docente['h.ACTIVITY'],
  'e.MOCK_EXAM': <><Hoja x={12} y={3} w={34} h={38}><R x={17} y={8} w={14} h={3} f={A} rx={1.5} /><Ren x={17} y={16} ws={[24, 19, 24, 15]} /></Hoja>
    <C x={47} y={28} q={11} f={A} /><C x={47} y={28} q={8.4} f={W} /><L d="M47 23v5l3.5 2.5" w={2.2} /><R x={45} y={14.5} w={4} h={3} f={A} rx={1} /></>,
  'e.PLAN': <><R x={9} y={7.6} w={46} h={33} f="rgba(75,36,23,.13)" rx={5} /><R x={9} y={6} w={46} h={33} f={W} rx={5} />
    <path d="M14 6h36a5 5 0 0 1 5 5v4H9v-4a5 5 0 0 1 5-5z" fill={A} /><L d="M20 3.5v5M44 3.5v5" w={3} /><Huella d="M17 23h15v9h15" />
    <C x={17} y={23} q={3.4} f={S} /><C x={32} y={23} q={3.4} f={V} /><C x={32} y={32} q={3.4} f={N} />
    <path d="M45 36V25l8 2.8-8 2.8" fill={A} stroke={A} strokeWidth="1.6" strokeLinejoin="round" /></>,
  'venis.nuevo': docente['uso.diagnostico'], 'venis.cuesta': docente['grupo.cuesta'], 'venis.hondo': docente['grupo.adelante'],
  'como.EXAMPLE': <><Bolsa x={7} y={11} /><Bolsa x={25.5} y={11} f={N} /><Bolsa x={44} y={11} f={V} /></>,
  'como.STEPS': <>{([[6, 28, V], [23, 18, S], [40, 8, N]] as const).map(([x, y, f], i) => <g key={x}><R x={x} y={y} w={18} h={40 - y} f={f} rx={3} /><C x={x + 9} y={y + 8} q={5.4} f={W} />
    <Txt x={x + 9} y={y + 11} s={8}>{String(i + 1)}</Txt></g>)}</>,
  'como.ANALOGY': <><L d="M32 8v28M22 38h20M12 13h40" w={3} /><C x={32} y={9} q={3} f={N} /><L d="M12 13 6 26M12 13l6 13M52 13l-6 13M52 13l6 13" w={1.4} />
    <path d="M3 26h18a9 6 0 0 1-18 0zM43 26h18a9 6 0 0 1-18 0z" fill={S} /><R x={8} y={20} w={8} h={6} f={V} rx={1.5} /><R x={47} y={21} w={4.5} h={5} f={N} rx={1} />
    <R x={52.5} y={21} w={4.5} h={5} f={N} rx={1} /></>,
  'tipo.AUTO': <><Hoja x={6} y={7} w={21} h={28} giro={-7}><C x={16.5} y={15} q={3.4} f={S} /><C x={12} y={27} q={3} f={V} /><C x={21} y={27} q={3} f={N} />
      <L d="M15.2 18 13 24.5M17.8 18l2.4 6.5" s={HILO} w={1.6} /></Hoja>
    <Hoja x={37} y={7} w={21} h={28} giro={7}>{[S, V, N].map((f, i) => <g key={f}><R x={41} y={13 + i * 7} w={13} h={2.4} f={G} rx={1.2} /><C x={42} y={14.2 + i * 7} q={2.6} f={f} /></g>)}</Hoja>
    <Hoja x={21} y={4} w={23} h={33}><L d="M27 14c0-7 11-7 11 0 0 4-5.5 4-5.5 9" w={3} /><C x={32.5} y={30} q={2} f={A} /></Hoja></>,
  'tipo.CONCEPT_MAP': formas.CONCEPT_MAP, 'tipo.TREE': formas.TREE, 'tipo.PROCESS': formas.PROCESS, 'tipo.TIMELINE': formas.TIMELINE,
  'tipo.COMPARISON': formas.COMPARISON, 'tipo.CAUSE_EFFECT': formas.CAUSE_EFFECT,
  'cantidad.5': <Puntos n={5} />, 'cantidad.10': <Puntos n={10} />, 'cantidad.15': <Puntos n={15} />, 'cantidad.20': <Puntos n={20} />,
  'tipos.SINGLE': docente['preguntas.CHOICE'], 'tipos.MULTIPLE': docente['preguntas.MULTIPLE'], 'tipos.TRUE_FALSE': docente['preguntas.TRUE_FALSE'],
  'tipos.DEVELOPMENT_SHORT': <Hoja x={8} y={9} w={48} h={26}><L d="M14 20h36M14 28h36" s={G} w={1.3} /><L d="M14 17.5c4-4 5 3 9 0s5 2 8-1 6 1 8 0" w={1.9} /></Hoja>,
  'tipos.DEVELOPMENT_LONG': <Hoja x={12} y={3} w={40} h={38}><L d="M17 11h30M17 18h30M17 25h30M17 32h30" s={G} w={1.2} />
    <L d="M17 9c4-4 5 3 9 0s5 2 8-1 6 2 11 0M17 16c5-3 6 2 11 0s6-2 12 0M17 23c4-3 6 2 10 0s8-1 14 0" w={1.8} /></Hoja>,
  'dif.EASY': docente['dificultad.facil'], 'dif.MEDIUM': docente['dificultad.medio'], 'dif.HARD': docente['dificultad.alto'],
  'dif.ADAPTIVE': <>{[30, 21, 26, 13, 8].map((y, i) => <R key={y} x={8 + i * 10} y={y} w={7} h={39 - y} f={i === 4 ? A : G} rx={2.5} />)}
    <L d="M10 23 21 13l10 5 10-12" s={N} w={2.6} /><L d="m35 5.5 6 .5-.5 6" s={N} w={2.6} /></>,
  'corr.IMMEDIATE': <><Hoja x={7} y={6} w={29} h={32}>
      <Ren x={12} y={12} ws={[19, 14]} /><C x={14} y={24} q={2.8} f={W} stroke={G} strokeWidth={1.6} /><R x={20} y={22.8} w={11} h={2.4} f={G} rx={1.2} />
      <C x={14} y={31} q={2.8} f={A} /><R x={20} y={29.8} w={11} h={2.4} f={A} rx={1.2} /></Hoja>
    <path d="M39 12h17a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H46l-6 5v-5h-1z" fill={V} /><Tilde x={49.5} y={21} w={3} /></>,
  'corr.END': <><Hoja x={6} y={8} w={20} h={27} giro={-6}><Ren x={10} y={14} ws={[12, 9, 12]} /></Hoja><Hoja x={18} y={7} w={20} h={27}><Ren x={22} y={13} ws={[12, 9, 12]} /></Hoja>
    <L d="M41 21h5m-2.5-3 3 3-3 3" w={2.2} /><L d="M50 9v27" w={2.6} /><path d="M50 9h11l-3 4.5 3 4.5H50z" fill={N} /></>,
  'estilo.dibujo': <Hoja x={8} y={4} w={48} h={36}><Paisaje /></Hoja>,
  'estilo.pizarron': <><R x={7} y={5} w={50} h={31} f={MADERA} rx={3} /><R x={10} y={8} w={44} h={25} f={PINO} rx={1.5} />
    <L d="M20 27V18l7-6 7 6v9zM42 15a3 3 0 1 0 .1 0M16 28h32" s={TIZA} w={1.7} /><R x={38} y={35} w={9} h={3} f={W} rx={1} /></>,
  'estilo.cuaderno': <Hoja x={10} y={3} w={44} h={38}><L d="M10 10h44M10 17h44M10 24h44M10 31h44M18 3v38M26 3v38M34 3v38M42 3v38M50 3v38" s={RENGLON} w={.8} />
    <L d="M22 31V20l8-7 8 7v11zM44 14a3 3 0 1 0 .1 0" s={TINTA} w={1.8} /></Hoja>,
} satisfies Record<string, ReactNode>;
