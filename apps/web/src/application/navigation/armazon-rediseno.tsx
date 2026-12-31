import { useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/router';
import { Armazon, BotonBuscar, PanelSaldo, ProveedorAvisos, SaldoIA, useAvisos, type EstadoSaldo } from '../../../../shared-ui/rediseno/index.ts';
import { createBrujulaSearchClient } from '../../../../shared-ui/brujula-search-client.ts';
import type { Classroom } from '../../../../../src/core/contracts/classrooms.ts';
import type { NotificationPage } from '../../../../../src/core/contracts/notifications.ts';
import type { AccountUser } from '../../features/identity/index.ts';
import { createWebClassroomClient } from '../clients/classroom-client.ts';
import { subscribeAiQuota } from '../clients/ai-quota-client.ts';
import { AccesoAccesibilidad } from '../accesibilidad/panel.tsx';
import { aiCapabilityLabel } from './ai-quota-labels.ts';
import { ContextoSaldo } from './saldo-compartido.ts';
import { aulasMenu, destinosMenu, itemsMenu } from './menu-rediseno-datos.ts';

type Props = {
  user: AccountUser; actual: string; aulaActual?: string; principalId: string; onCerrarSesion: () => void; cerrando?: boolean; children: ReactNode;
  /** Foxy navega por su puente de documento, que avisa si hay algo sin guardar; el resto usa el enrutador. */
  onNavigate?: (href: string) => void;
};

/** Menú del rediseño con sus fuentes: las mismas que `AccountNavbar` (aulas, avisos, búsqueda y saldo). La pantalla aporta sesión y salida. */
export function ArmazonRediseno(props: Props) {
  return <ProveedorAvisos><Conectado {...props} /></ProveedorAvisos>;
}

/** El saldo que ya sigue el menú, para la pantalla que lo muestra (Mi perfil, D-P7) sin abrir otra suscripción. */
export const useSaldoArmazon = () => useContext(ContextoSaldo)?.estado ?? null;

// La bandeja publica el contador en este evento cada vez que cambia.
const eventoContador = 'foxmind:notification-count';

function Conectado({ user, actual, aulaActual, principalId, onCerrarSesion, cerrando, children, onNavigate }: Props) {
  const router = useRouter();
  const avisar = useAvisos();
  const api = useMemo(() => createWebClassroomClient(), []);
  const search = useMemo(() => createBrujulaSearchClient(api), [api]);
  const [aulas, setAulas] = useState<{ de: string; items: Classroom[] } | null>(null);
  const [sinLeer, setSinLeer] = useState(0);
  const [saldo, setSaldo] = useState<EstadoSaldo>({ snapshot: null, connected: false });
  const [detalle, setDetalle] = useState(false);
  const compartido = useMemo(() => ({ estado: saldo, ver: () => setDetalle(true) }), [saldo]);
  useEffect(() => subscribeAiQuota(user.id, setSaldo), [user.id]);
  useEffect(() => {
    const control = new AbortController();
    let oido = false;
    void api.call<{ teach: Classroom[]; study: Classroom[] }>('', undefined, undefined, control.signal)
      .then(valor => { if (!control.signal.aborted) setAulas({ de: user.id, items: user.accountRole === 'teacher' ? valor.teach : valor.study }); })
      .catch(() => { /* Sin aulas el menú sigue sirviendo. */ });
    void api.call<NotificationPage>('/notifications/page?unread=true', 'GET', undefined, control.signal)
      .then(pagina => { if (!control.signal.aborted && !oido) setSinLeer(pagina.unreadCount); })
      .catch(() => { /* Sin contador, el ítem igual lleva a la bandeja. */ });
    // Lo que publica la bandeja es más reciente que la consulta inicial.
    const contar = (event: Event) => { oido = true; setSinLeer((event as CustomEvent<number>).detail); };
    window.addEventListener(eventoContador, contar);
    return () => { control.abort(); window.removeEventListener(eventoContador, contar); };
  }, [api, user.id, user.accountRole]);
  const ir = (href: string) => { if (onNavigate) onNavigate(href); else void router.push(href); };
  const conSaldo = (boton: boolean) => <SaldoIA estado={saldo} nombreHerramienta={aiCapabilityLabel} avisar={avisar} boton={boton} />;
  return <Armazon principalId={principalId} avisosSaldo={conSaldo(false)} menu={{
    items: itemsMenu(user.accountRole, sinLeer), actual, aulaActual, inicio: '/inicio',
    aulas: aulas?.de === user.id ? aulasMenu(aulas.items) : null,
    persona: { nombre: `${user.firstName} ${user.lastName}`, rol: user.accountRole === 'teacher' ? 'Docente' : 'Estudiante', avatarKey: user.avatarKey },
    buscar: <BotonBuscar search={search} destinos={destinosMenu(user.accountRole)} onNavigate={ir} />,
    accesibilidad: lugar => <AccesoAccesibilidad lugar={lugar} />,
    saldo: conSaldo(true), onNavigate: ir, onCerrarSesion, cerrando,
  }}>
    <ContextoSaldo.Provider value={compartido}>{children}</ContextoSaldo.Provider>
    {detalle && <PanelSaldo estado={saldo} nombreHerramienta={aiCapabilityLabel} onClose={() => setDetalle(false)} />}
  </Armazon>;
}
