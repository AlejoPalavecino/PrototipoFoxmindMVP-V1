// Tipos del catálogo de Foxy (conversaciones y creaciones). El Historial se dibuja en foxy-historial.tsx (corte 9, parte 9b.1).
export type FoxyDestinationHref = (
  target:
    | { kind: 'material'; classroomId: string; materialId: string }
    | { kind: 'activity'; classroomId: string; activityId: string }
    | { kind: 'create-activity'; classroomId: string; mode: 'foxy' },
) => string;
export type { FoxyCatalogState, FoxyConversationQuery, FoxyCreationQuery } from './foxy-catalog-controller';
export type FoxyCatalogPage<T> = { items: T[]; next: unknown | null; loading: boolean; error: string | null };
