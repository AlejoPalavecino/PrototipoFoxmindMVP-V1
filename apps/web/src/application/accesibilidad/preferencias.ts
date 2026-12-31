import {
  ACCESSIBILITY_PREFERENCES, FACTORY_ACCESSIBILITY, isAccessibilityPreferences, type AccessibilityPreference, type AccessibilityPreferences,
} from '../../../../../src/core/domain/identity/accessibility-preferences.ts';
import type { SeenAccount } from '../../../../../src/core/contracts/account-events.ts';
import { ACCESSIBILITY_STORAGE_KEY } from '../server/accessibility-script.ts';

/**
 * Las preferencias de accesibilidad de esta pestaña. La cuenta manda; el navegador guarda una copia para dibujar antes de
 * saber quién es la persona (`accessibility-script.ts` la lee antes de pintar). La copia dice de qué cuenta es y si le falta
 * guardarse: así nadie hereda lo de otro en una computadora compartida y un guardado que falló se retoma en otra página.
 */
export type EstadoPreferencias = {
  readonly preferencias: AccessibilityPreferences;
  /** Hay una cuenta donde guardar: con sesión y con el correo verificado. */ readonly conCuenta: boolean;
  readonly guardado: 'listo' | 'guardando' | 'error';
};
export type Entorno = {
  almacen: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  /** El `dataset` de <html>. */ atributos: () => Record<string, string | undefined>;
  sistemaPideContraste: () => boolean;
  guardar: (preferencias: AccessibilityPreferences) => Promise<unknown>;
  ahora: () => number;
  esperar: (ms: number, tarea: () => void) => () => void;
};
type Copia = { elegido: AccessibilityPreferences; cuenta: string | null; pendiente: boolean };

export const ESTADO_FABRICA: EstadoPreferencias = Object.freeze({ preferencias: FACTORY_ACCESSIBILITY, conCuenta: false, guardado: 'listo' });
// Un guardado cuesta varios pedidos y la API admite 30 cambios de perfil cada 15 minutos: se espera a que la persona pare.
const PAUSA = 1_500, REINTENTO = 30_000;
const CLAVES = Object.keys(ACCESSIBILITY_PREFERENCES) as AccessibilityPreference[];
const admite = (clave: AccessibilityPreference, valor: unknown) => (ACCESSIBILITY_PREFERENCES[clave] as readonly unknown[] | undefined)?.includes(valor) ?? false;
const iguales = (a: AccessibilityPreferences, b: AccessibilityPreferences) => CLAVES.every(clave => a[clave] === b[clave]);

/** Lo guardado puede venir de otra versión o estar roto: vale cada clave conocida, y el resto queda de fábrica. */
function leerCopia(texto: string | null): Copia | null {
  let guardado: unknown;
  try { guardado = texto ? JSON.parse(texto) : null; } catch { return null; }
  if (typeof guardado !== 'object' || guardado === null) return null;
  const dato = guardado as Record<string, unknown>;
  const elegido = Object.fromEntries(CLAVES.map(clave => [clave, Object.hasOwn(dato, clave) && admite(clave, dato[clave]) ? dato[clave] : FACTORY_ACCESSIBILITY[clave]]));
  return { elegido: elegido as AccessibilityPreferences, cuenta: typeof dato.account === 'string' ? dato.account : null, pendiente: dato.pending === true };
}

export function crearPreferencias(entorno: Entorno) {
  let copia: Copia | null = null, estado = ESTADO_FABRICA;
  /** La cuenta que mostró la última lectura de la sesión. */
  let vista: { id: string; verificada: boolean } | null = null;
  let enviando = false, ultimoGuardado = -1, cancelarEspera: (() => void) | null = null;
  const oyentes = new Set<() => void>();

  function publicar(guardado: EstadoPreferencias['guardado'] = estado.guardado) {
    const preferencias = copia?.elegido ?? FACTORY_ACCESSIBILITY, atributos = entorno.atributos();
    for (const clave of CLAVES) {
      if (clave === 'readingSpeed') continue;
      const nombre = `fm${clave[0].toUpperCase()}${clave.slice(1)}`;
      const valor = clave === 'contrast' && preferencias.contrast === 'auto' && entorno.sistemaPideContraste() ? 'high' : preferencias[clave];
      if (valor === FACTORY_ACCESSIBILITY[clave]) delete atributos[nombre]; else atributos[nombre] = valor;
    }
    estado = { preferencias, conCuenta: Boolean(vista?.verificada), guardado };
    for (const oyente of oyentes) oyente();
  }
  function dejar(nueva: Copia | null, guardado?: EstadoPreferencias['guardado']) {
    copia = nueva;
    try {
      if (nueva) entorno.almacen().setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify({ ...nueva.elegido, account: nueva.cuenta, pending: nueva.pendiente }));
      else entorno.almacen().removeItem(ACCESSIBILITY_STORAGE_KEY);
    } catch { /* Sin almacenamiento, vale mientras dure la página. */ }
    publicar(guardado);
  }
  const frenar = () => { cancelarEspera?.(); cancelarEspera = null; };
  function programar(ms: number) {
    frenar();
    cancelarEspera = entorno.esperar(ms, () => { cancelarEspera = null; void guardar(); });
  }
  async function guardar(): Promise<void> {
    if (enviando || !copia?.pendiente || !vista?.verificada || copia.cuenta !== vista.id) return;
    frenar();
    const enviado = copia.elegido;
    enviando = true; publicar('guardando');
    try {
      await entorno.guardar(enviado);
      enviando = false; ultimoGuardado = entorno.ahora();
      if (!copia) return;
      if (!iguales(copia.elegido, enviado)) { publicar(); programar(0); } else dejar({ ...copia, pendiente: false }, 'listo');
    } catch (error) {
      enviando = false;
      if (!copia) return;
      const { code, retryAfter } = error as { code?: string; retryAfter?: number };
      if (code === 'AUTH_REQUIRED') return cuentaVista(null, entorno.ahora());
      if (code === 'EMAIL_VERIFICATION_REQUIRED') { vista = vista && { ...vista, verificada: false }; return publicar('listo'); }
      publicar('error');
      if (code !== 'VALIDATION_ERROR') programar(Math.max((retryAfter ?? 0) * 1000, REINTENTO));
    }
  }

  /** Lo que dijo una lectura de la sesión; `desde` es cuándo empezó esa lectura. */
  function cuentaVista(user: SeenAccount | null, desde: number): void {
    if (!user) {
      vista = null; frenar();
      // Con cuenta anotada, la sesión se cerró o venció. Sin cuenta, es lo elegido antes de entrar y se conserva.
      if (copia?.cuenta) dejar(null, 'listo'); else publicar('listo');
      return;
    }
    // Las lecturas que hace el propio guardado, y las que empezaron antes de que terminara, traen el valor viejo.
    if (enviando || desde <= ultimoGuardado) return;
    vista = { id: user.id, verificada: user.emailVerified };
    if (copia?.cuenta && copia.cuenta !== user.id) { frenar(); dejar(null, 'listo'); }
    if (user.accessibility === undefined) return publicar();
    if (copia?.cuenta === user.id && copia.pendiente) { publicar(); if (user.emailVerified && !cancelarEspera) programar(0); return; }
    if (isAccessibilityPreferences(user.accessibility)) return dejar({ elegido: user.accessibility, cuenta: user.id, pendiente: false }, 'listo');
    if (copia && !copia.cuenta && !iguales(copia.elegido, FACTORY_ACCESSIBILITY)) {
      dejar({ ...copia, cuenta: user.id, pendiente: true }, 'listo');
      if (user.emailVerified) programar(0);
      return;
    }
    dejar(null, 'listo');
  }
  function cambiar(elegido: AccessibilityPreferences) {
    const cuenta = vista?.id ?? copia?.cuenta ?? null;
    dejar(!cuenta && iguales(elegido, FACTORY_ACCESSIBILITY) ? null : { elegido, cuenta, pendiente: cuenta !== null });
    if (vista?.verificada && !enviando) programar(PAUSA);
  }

  return {
    iniciar() { try { copia = leerCopia(entorno.almacen().getItem(ACCESSIBILITY_STORAGE_KEY)); } catch { copia = null; } publicar(); },
    leer: () => estado,
    suscribir(oyente: () => void) { oyentes.add(oyente); return () => { oyentes.delete(oyente); }; },
    elegir<Clave extends AccessibilityPreference>(clave: Clave, valor: AccessibilityPreferences[Clave]) {
      if (admite(clave, valor) && estado.preferencias[clave] !== valor) cambiar({ ...estado.preferencias, [clave]: valor });
    },
    restablecer() { if (!iguales(estado.preferencias, FACTORY_ACCESSIBILITY)) cambiar(FACTORY_ACCESSIBILITY); },
    guardarAhora: () => { void guardar(); },
    cuentaVista,
    /** Cambió el pedido de contraste del sistema. */
    sistemaCambio: () => publicar(),
    /** Otra pestaña escribió la copia (`null`: la borró). */
    otraPestana(texto: string | null) { copia = leerCopia(texto); publicar(); },
  };
}
export type Preferencias = ReturnType<typeof crearPreferencias>;
