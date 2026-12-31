import type { ReactNode } from 'react';

// Las piezas de los dibujos de las herramientas, tomadas de design/foxy-herramientas/js/dibujos.js.
// Todos van en un lienzo de 64 × 44. El color fuerte es `currentColor`: lo pone el tono de cada herramienta (herramientas.css).

export const A = 'currentColor', G = '#DCCDBB', W = '#fff', S = '#FFC94D', N = '#FF9A5F', V = '#7CC4AC', T = '#202C3D', PINO = '#1D6B57', CIELO = '#CFE6FB', PAPEL = '#F1E7DA';

export const R = ({ x, y, w, h, f, rx = 2, ...resto }: {
  x: number; y: number; w: number; h: number; f: string; rx?: number; stroke?: string; strokeWidth?: number; strokeDasharray?: string; opacity?: number }) =>
  <rect x={x} y={y} width={w} height={h} rx={rx} fill={f} {...resto} />;
export const C = ({ x, y, q, f, ...resto }: { x: number; y: number; q: number; f: string; stroke?: string; strokeWidth?: number; opacity?: number }) =>
  <circle cx={x} cy={y} r={q} fill={f} {...resto} />;
export const L = ({ d, s = A, w = 2.4, punteado }: { d: string; s?: string; w?: number; punteado?: string }) =>
  <path d={d} fill="none" stroke={s} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={punteado} />;
export const Hoja = ({ x, y, w, h, giro = 0, children }: { x: number; y: number; w: number; h: number; giro?: number; children?: ReactNode }) =>
  <g transform={`rotate(${giro} ${x + w / 2} ${y + h / 2})`}>
    <R x={x} y={y + 1.6} w={w} h={h} f="rgba(75,36,23,.13)" rx={3} /><R x={x} y={y} w={w} h={h} f={W} rx={3} />{children}
  </g>;
export const Ren = ({ x, y, ws, f = G }: { x: number; y: number; ws: readonly number[]; f?: string }) =>
  <>{ws.map((w, i) => <R key={i} x={x} y={y + i * 5} w={w} h={2.4} f={f} rx={1.2} />)}</>;
export const Tilde = ({ x, y, w = 2.2 }: { x: number; y: number; w?: number }) => <L d={`M${x - 2.6} ${y}l2 2.1 3.6-4.2`} s={W} w={w} />;
export const Txt = ({ x, y, s = 9, f = A, children }: { x: number; y: number; s?: number; f?: string; children: string }) =>
  <text x={x} y={y} fontSize={s} fontWeight="900" textAnchor="middle" fill={f}>{children}</text>;
export const Gente = ({ xs }: { xs: readonly (readonly [number, string])[] }) => <>{xs.map(([x, f]) => <g key={x}>
  <C x={x} y={15} q={5} f={f} /><path d={`M${x - 8} 35c0-8 3.5-12 8-12s8 4 8 12z`} fill={f} />
</g>)}</>;
export const Lapiz = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y}) rotate(38)`}>
  <R x={-2.5} y={-17} w={5} h={15} f={S} rx={1} /><R x={-2.5} y={-20} w={5} h={4} f={N} rx={1} /><path d="M-2.5-2h5L0 3z" fill={T} />
</g>;
