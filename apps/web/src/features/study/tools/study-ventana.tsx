'use client';
import { useId, useState } from 'react';
import { CampoCaja, CampoFoxyControl, FoxyCapa, useVentanaPartes } from '../../../../../shared-ui/rediseno/herramientas/index.ts';
import type { SaldoVentana, ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyGenerationInput } from '../model/study-generation.ts';
import type { StudyUnit } from '../model/study-contracts.ts';
import { cambiosDelPedido, fuentesElegidas, type FuenteEstudio } from './study-fuentes.ts';
import { FuentesVentanaEstudio } from './study-fuentes-ventana.tsx';
import { PreviaEstudio } from './study-previa.tsx';
import { TemasVentana, type EstadosTemas } from './study-temas-ventana.tsx';
import { camposDe, faltasEstudio, lista, listaCorta, partesEstudio, pedidoEstudio, studyVentanas, type CampoEstudio, type StudyVentanaId } from './study-ventanas.ts';

/** Lo que queda elegido en una ventana: se guarda al cerrarla para encontrarlo igual al volver. */
export type BorradorVentana = { valores: ValoresHerramienta; /** Materiales que se sumaron (sí) o se sacaron (no) a mano. */ cambios: Record<string, boolean> };

/**
 * Una herramienta de Mi estudio, tomada de design/estudio-herramientas: el tema, los materiales y lo propio de la herramienta, con
 * «Así va a quedar» al lado. Entrega el pedido armado; el envío y su espera siguen en el chat.
 */
export function StudyVentana({ id, carpeta, unidades, estados, fuentes, inicial, sourceIds, saldo, ocupado, espera, onSubir, onEnviar, onClose }: {
  id: StudyVentanaId; carpeta: string; unidades: readonly StudyUnit[]; estados: EstadosTemas; fuentes: readonly FuenteEstudio[];
  inicial: BorradorVentana; /** «Volver a preparar»: los materiales de aquella vez. */ sourceIds?: readonly string[];
  saldo?: SaldoVentana | null; /** Se está subiendo un archivo. */ ocupado?: boolean; /** Foxy todavía prepara lo anterior. */ espera?: string;
  onSubir: (id: string, archivo: File) => Promise<void>;
  onEnviar: (pedido: StudyGenerationInput, borrador: BorradorVentana) => void; onClose: (borrador: BorradorVentana) => void;
}) {
  const ventana = studyVentanas[id], name = useId(), temas = unidades.flatMap(unidad => unidad.topics);
  const [valores, setValores] = useState(inicial.valores);
  const [cambios, setCambios] = useState(() => (sourceIds ? cambiosDelPedido(fuentes, sourceIds) : inicial.cambios));
  const elegidos = lista(valores.temas), nombres = temas.filter(tema => elegidos.includes(tema.id)).map(tema => tema.title);
  const leidas = id === 'IMAGE' ? [] : fuentesElegidas(fuentes, elegidos, cambios);
  const cerrar = () => onClose({ valores, cambios });
  const parteDe = (campo: string) => Math.max(0, ventana.partes.findIndex(([, campos]) => campos.some(item => item.k === campo)));
  const v = useVentanaPartes({ partes: ventana.partes.length, parteDe, ok: ventana.ok, saldo, ocupado, espera, onClose: cerrar,
    faltas: () => faltasEstudio(id, valores, { hayTemas: temas.length > 0, hayMateriales: fuentes.some(fuente => !fuente.ilegible), elegidas: leidas.length }),
    // La espera, lo que falle y «Revisar el pedido» siguen en el chat: enviar cierra la ventana.
    onEnviar: async () => { onEnviar(pedidoEstudio(id, valores, temas, leidas), { valores, cambios }); return false; } });
  const cambiar = (cambio: Record<string, ValoresHerramienta[string]>) => { setValores(actual => ({ ...actual, ...cambio })); v.cambio(...Object.keys(cambio)); };
  const control = (campo: CampoEstudio) => {
    if (campo.tipo === 'aviso') return <div key={campo.k} className="fmr-es-aviso"><b>{campo.titulo}</b><p>{campo.texto}</p></div>;
    if (campo.tipo === 'fuentes') return <FuentesVentanaEstudio key={campo.k} fuentes={fuentes} temas={elegidos} elegidas={leidas} falta={v.faltaDe('fuentes')} name={name}
      onElegir={(fuente, elegida) => { setCambios(actual => ({ ...actual, [fuente]: elegida })); v.cambio('fuentes'); }} onSubir={onSubir} />;
    if (campo.tipo === 'temas') return <CampoCaja key={campo.k} k="temas" rotulo={campo.rotulo} opcional={campo.opcional} falta={v.faltaDe('temas')}>
      <TemasVentana unidades={unidades} estados={estados} elegidos={elegidos} uno={campo.uno} sugiere={campo.sugiere} name={name}
        onCambio={ids => { cambiar({ temas: ids }); v.cambio('fuentes'); }} />
    </CampoCaja>;
    return <CampoFoxyControl key={campo.k} campo={campo} valores={valores} name={name} falta={v.faltaDe(campo.k)} onCambio={cambiar} />;
  };
  return <FoxyCapa titulo={ventana.nombre} sub={`En ${carpeta}`} icono={ventana.icono} tono={ventana.tono} partes={partesEstudio(id, valores, nombres, leidas.length)}
    parte={v.parte} onParte={n => v.irA(n)} mesaTitulo="Así va a quedar" mesa={<PreviaEstudio id={id} valores={valores} sinTema={temas.length > 0 && !nombres.length}
      titulo={temas.length > 3 && nombres.length === temas.length ? 'Toda la carpeta' : listaCorta(nombres)} fuentes={leidas.length} />}
    pie={v.pie} bloqueada={v.trabado} onClose={cerrar}>
    <div ref={v.marco} className="fmr-foxy-vc">
      {v.avisos}
      {camposDe(id, ventana.partes[v.parte]![1], Number(inicial.valores.cantidad)).map(control)}
    </div>
  </FoxyCapa>;
}
