'use client';
import { useId } from 'react';
import { Marca } from './controles';

/** `grupo` es el rótulo de la unidad. Los temas llegan en el orden del plan y se muestran igual. */
export type TemaLista = { valor: string; label: string; desc?: string; grupo?: string };

/** Corta los temas en sus unidades, sin cambiar el orden del plan. */
export function gruposTemas(temas: readonly TemaLista[]) {
  const grupos: { titulo?: string; temas: TemaLista[] }[] = [];
  for (const tema of temas) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.titulo === tema.grupo) ultimo.temas.push(tema); else grupos.push({ titulo: tema.grupo, temas: [tema] });
  }
  return grupos;
}

/**
 * Los temas para elegir, por unidad y en columnas iguales. Cada unidad se elige entera con un toque.
 * `uno` deja un solo tema elegido; `maximo` frena al llegar al tope.
 */
export function ListaTemas({ nombre, temas, elegidos, uno = false, maximo, deshabilitado = false, onCambio }: {
  nombre: string; temas: readonly TemaLista[]; elegidos: readonly string[]; uno?: boolean; maximo?: number; deshabilitado?: boolean;
  onCambio: (elegidos: string[]) => void;
}) {
  const id = useId(), tope = maximo ?? Infinity;
  const quitar = (valores: readonly string[]) => elegidos.filter(valor => !valores.includes(valor));
  const alternar = (valor: string) => onCambio(elegidos.includes(valor) ? quitar([valor]) : uno ? [valor] : [...elegidos, valor]);
  return <div className="fmr-lt">
    {gruposTemas(temas).map((grupo, indice) => {
      const valores = grupo.temas.map(tema => tema.valor), marcados = valores.filter(valor => elegidos.includes(valor)).length;
      const todos = marcados === valores.length, faltan = valores.filter(valor => !elegidos.includes(valor));
      const accion = todos ? 'Quitar todos' : 'Elegir todos';
      return <div key={grupo.temas[0]!.valor} className="fmr-lt-unidad" role="group" aria-labelledby={grupo.titulo ? `${id}-${indice}` : undefined} aria-label={grupo.titulo ? undefined : nombre}>
        {(grupo.titulo || !uno) && <div className="fmr-lt-cab">
          {grupo.titulo && <strong id={`${id}-${indice}`}>{grupo.titulo}</strong>}
          <span>{marcados ? `${marcados} de ${valores.length}` : valores.length === 1 ? '1 tema' : `${valores.length} temas`}</span>
          {!uno && <button type="button" className="fmr-lt-todos" aria-label={grupo.titulo ? `${accion} los temas de ${grupo.titulo}` : accion}
            disabled={deshabilitado || (!todos && elegidos.length + faltan.length > tope)} onClick={() => onCambio(todos ? quitar(valores) : [...elegidos, ...faltan])}>{accion}</button>}
        </div>}
        <div className="fmr-lt-temas">
          {grupo.temas.map(tema => {
            const marcado = elegidos.includes(tema.valor);
            return <Marca key={tema.valor} name={nombre} value={tema.valor} checked={marcado} disabled={deshabilitado || (!marcado && !uno && elegidos.length >= tope)}
              onChange={() => alternar(tema.valor)}>{tema.label}{tema.desc && <small>{tema.desc}</small>}</Marca>;
          })}
        </div>
      </div>;
    })}
  </div>;
}
