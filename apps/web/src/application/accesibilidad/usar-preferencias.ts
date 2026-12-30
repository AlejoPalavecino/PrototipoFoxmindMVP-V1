import { useEffect, useSyncExternalStore } from 'react';
import { accountSeenEvent, type AccountSeen } from '../../../../../src/core/contracts/account-events.ts';
import { createAccountClient } from '../../features/identity/api.ts';
import { ACCESSIBILITY_STORAGE_KEY, MORE_CONTRAST_QUERY } from '../server/accessibility-script.ts';
import { ESTADO_FABRICA, crearPreferencias } from './preferencias.ts';

const sistema = () => window.matchMedia?.(MORE_CONTRAST_QUERY);
/** Una sola por pestaña. Las funciones tocan el navegador recién cuando se usan, así el módulo se puede leer en el servidor. */
export const preferencias = crearPreferencias({
  almacen: () => window.localStorage,
  atributos: () => document.documentElement.dataset,
  sistemaPideContraste: () => sistema()?.matches ?? false,
  guardar: accessibility => createAccountClient().mutate('/account', { accessibility }, 'PATCH'),
  ahora: () => Date.now(),
  esperar: (ms, tarea) => { const reloj = setTimeout(tarea, ms); return () => clearTimeout(reloj); },
});

/** En la raíz de la aplicación: escucha la sesión, el sistema, las otras pestañas y la vuelta de la conexión. */
export function useSincronizarPreferencias() {
  useEffect(() => {
    const cuenta = (event: Event) => { const { user, since } = (event as CustomEvent<AccountSeen>).detail; preferencias.cuentaVista(user, since); };
    const pestana = (event: StorageEvent) => { if (event.key === null || event.key === ACCESSIBILITY_STORAGE_KEY) preferencias.otraPestana(event.newValue); };
    const consulta = sistema(), contraste = () => preferencias.sistemaCambio(), conexion = () => preferencias.guardarAhora();
    preferencias.iniciar();
    window.addEventListener(accountSeenEvent, cuenta);
    window.addEventListener('storage', pestana);
    window.addEventListener('online', conexion);
    consulta?.addEventListener('change', contraste);
    return () => {
      window.removeEventListener(accountSeenEvent, cuenta);
      window.removeEventListener('storage', pestana);
      window.removeEventListener('online', conexion);
      consulta?.removeEventListener('change', contraste);
    };
  }, []);
}

export const usePreferencias = () => useSyncExternalStore(preferencias.suscribir, preferencias.leer, () => ESTADO_FABRICA);
