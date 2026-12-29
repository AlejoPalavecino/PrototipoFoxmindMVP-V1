import { useState } from 'react';
import {
  Boton,
  Dialogo,
  PanelHistorial,
  tituloDia,
  type ConversacionHistorial,
  type CreacionHistorial,
  type FiltrosHistorial,
  Nota,
} from '../../../../../shared-ui/rediseno/index.ts';
import type { IconKey } from '../../../../../shared-ui/foxmind-assets';
import type { FoxyConversation, FoxyCreation } from '../api/foxy-client';
import type { FoxyCatalogState, FoxyConversationQuery, FoxyCreationQuery } from './foxy-collection-panel';

// Historial de Foxy con el diseño del chat común (corte 9, parte 9b.1): conversaciones y creaciones con la búsqueda
// y los filtros del servidor, renombrar y borrar una conversación (FX-10) y «Volver a preparar» una creación.

type Classroom = { id: string; name: string };
const tipos: Record<FoxyCreation['kind'], string> = {
  NOTE: 'Apunte',
  PLAN: 'Plan de clase',
  ACTIVITY: 'Actividad',
  RUBRIC: 'Rúbrica',
  DIAGRAM: 'Esquema',
  IMAGE: 'Imagen',
};
const estados: Record<FoxyCreation['status'], string> = {
  PRIVATE: 'Privada',
  PREPARING: 'En preparación',
  DRAFT: 'Borrador de actividad',
  PUBLISHED: 'Publicada',
};
const iconos: Record<FoxyCreation['kind'], IconKey> = {
  NOTE: 'book',
  PLAN: 'calendar',
  ACTIVITY: 'edit',
  RUBRIC: 'list-checks',
  DIAGRAM: 'layers',
  IMAGE: 'layers',
};
const opciones = (valores: Record<string, string>) => Object.entries(valores).map(([value, label]) => ({ value, label }));
const dia = (iso: string) => {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime())
    ? ''
    : new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }).format(fecha);
};
const todos = (valor: string) => (valor === 'ALL' ? '' : valor);

function contexto(context: FoxyConversation['context'], classrooms: readonly Classroom[]) {
  if (context.kind === 'GENERAL') return { contexto: 'General', contextoId: 'GENERAL' };
  const id = context.classroomId;
  return { contexto: classrooms.find(room => room.id === id)?.name ?? 'Aula de origen no disponible', contextoId: id };
}

/** Una conversación sin nombre propio se reconoce por lo que se creó en ella. */
export function conversacionHistorial(item: FoxyConversation, classrooms: readonly Classroom[], actual?: string, creado?: string): ConversacionHistorial {
  return { id: item.id, titulo: item.title === 'Nueva conversación' && creado ? creado : item.title, ...contexto(item.context, classrooms), fecha: '', actual: item.id === actual };
}

export function creacionHistorial(item: FoxyCreation, classrooms: readonly Classroom[]): CreacionHistorial {
  const aulas = new Map(item.destinations.map(destino => [destino.classroomId, destino.classroomName]));
  return {
    id: item.id,
    titulo: item.title,
    tipo: tipos[item.kind],
    tipoId: item.kind,
    ...contexto(item.context, classrooms),
    estado: estados[item.status],
    estadoId: item.status,
    aulas: [...aulas].map(([id, nombre]) => ({ id, nombre })),
    fecha: dia(item.createdAt),
    dia: tituloDia(item.createdAt),
    icono: iconos[item.kind],
  };
}

/** Los filtros del panel salen de la consulta de creaciones, que tiene los cuatro; la de conversaciones usa texto y contexto. */
export function filtrosDeConsulta(query: FoxyCreationQuery): FiltrosHistorial {
  return { texto: query.q, contexto: todos(query.context), tipo: todos(query.type), estado: todos(query.status) };
}

export function FoxyHistorial({
  catalog,
  loaded,
  classrooms,
  currentId,
  disabled,
  onConversationQuery,
  onCreationQuery,
  onMoreConversations,
  onMoreCreations,
  onRefresh,
  onSelect,
  onOpen,
  onRepeat,
  onRename,
  onRemove,
  onClose,
}: {
  /** El catálogo del servidor; sin él, se muestran las conversaciones ya cargadas en el chat. */
  catalog?: FoxyCatalogState | null;
  loaded: { items: FoxyConversation[]; next: unknown | null };
  classrooms: readonly Classroom[];
  currentId?: string;
  disabled?: boolean;
  onConversationQuery?: (query: FoxyConversationQuery) => void;
  onCreationQuery?: (query: FoxyCreationQuery) => void;
  onMoreConversations?: () => void;
  onMoreCreations?: () => void;
  onRefresh?: () => void;
  onSelect: (id: string) => void;
  onOpen?: (item: FoxyCreation) => void;
  onRepeat?: (item: FoxyCreation) => void;
  onRename: (item: FoxyConversation) => void;
  onRemove: (item: FoxyConversation) => void;
  onClose: () => void;
}) {
  const conversations = catalog?.conversations ?? { ...loaded, loading: false, error: null };
  const creations = catalog?.creations ?? { items: [], next: null, loading: false, error: null };
  const conversationQuery = catalog?.conversationQuery ?? { q: '', context: 'ALL' };
  const creationQuery = catalog?.creationQuery ?? { q: '', context: 'ALL', type: 'ALL', status: 'ALL' };
  // Con las consultas del catálogo, la búsqueda la hace el servidor; sin ellas, el panel filtra lo cargado.
  const servidor = onConversationQuery && onCreationQuery;
  const creacion = (id: string) => creations.items.find(item => item.id === id);
  return (
    <PanelHistorial
      aLaVista
      sub="Tus conversaciones y lo que creaste con Foxy."
      conversaciones={conversations.items.map(item => conversacionHistorial(item, classrooms, currentId,
        creations.items.find(creada => creada.conversationId === item.id)?.title))}
      creaciones={creations.items.map(item => creacionHistorial(item, classrooms))}
      contextos={[{ value: 'GENERAL', label: 'General' }, ...classrooms.map(room => ({ value: room.id, label: room.name }))]}
      tipos={opciones(tipos)}
      estados={opciones(estados)}
      cargando={(conversations.loading && !conversations.items.length) || (creations.loading && !creations.items.length)}
      error={conversations.error ?? creations.error ?? undefined}
      onReintentar={onRefresh}
      filtros={servidor ? filtrosDeConsulta(creationQuery) : undefined}
      onFiltros={
        servidor
          ? filtros => {
              const context = filtros.contexto || 'ALL';
              if (filtros.texto !== conversationQuery.q || context !== conversationQuery.context)
                onConversationQuery({ q: filtros.texto, context });
              onCreationQuery({ q: filtros.texto, context, type: filtros.tipo || 'ALL', status: filtros.estado || 'ALL' });
            }
          : undefined
      }
      mas={{
        conversaciones: conversations.next && onMoreConversations ? { onMas: onMoreConversations, cargando: conversations.loading } : undefined,
        creaciones: creations.next && onMoreCreations ? { onMas: onMoreCreations, cargando: creations.loading } : undefined,
      }}
      deshabilitado={disabled}
      accionesConversacion={item => {
        const conversacion = conversations.items.find(conversation => conversation.id === item.id);
        return conversacion
          ? [
              { id: 'renombrar', label: 'Renombrar', onSelect: () => onRename(conversacion) },
              { id: 'borrar', label: 'Borrar', peligro: true, onSelect: () => onRemove(conversacion) },
            ]
          : [];
      }}
      onAbrirConversacion={onSelect}
      onAbrirCreacion={id => {
        // La creación se abre al costado del chat: el Historial se cierra antes.
        const item = creacion(id);
        if (!item || !onOpen) return;
        onClose();
        onOpen(item);
      }}
      onRepetir={
        onRepeat
          ? id => {
              const item = creacion(id);
              if (item) onRepeat(item);
            }
          : undefined
      }
      onClose={onClose}
      pie={<p className="fmr-hist-vacio">Este espacio es privado: sólo vos ves tus conversaciones con Foxy.</p>}
    />
  );
}

/** Confirmación de borrar una conversación (FX-10): se conserva lo que ya está en un aula. */
export function FoxyBorrarConversacion({
  item,
  error,
  onConfirm,
  onClose,
}: {
  item: FoxyConversation;
  error?: string | null;
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
}) {
  const [borrando, setBorrando] = useState(false);
  return (
    <Dialogo
      titulo={`¿Borrar «${item.title}»?`}
      sub="La conversación deja de verse en tu Historial, con lo que creaste en ella."
      onClose={() => {
        if (!borrando) onClose();
      }}
      pie={
        <>
          <Boton variante="plano" disabled={borrando} onClick={onClose}>
            Cancelar
          </Boton>
          <Boton
            variante="primario"
            ocupado={borrando}
            onClick={async () => {
              setBorrando(true);
              try {
                if (await onConfirm()) onClose();
              } finally {
                setBorrando(false);
              }
            }}
          >
            Borrar conversación
          </Boton>
        </>
      }
    >
      <p>Lo que ya llevaste a un aula sigue ahí: borrar la conversación no lo saca de la Biblioteca ni de Actividades.</p>
      <p>Lo que todavía estaba en preparación para un aula no se termina.</p>
      {error ? (
        <Nota tono="error">
          {error}
        </Nota>
      ) : null}
    </Dialogo>
  );
}
