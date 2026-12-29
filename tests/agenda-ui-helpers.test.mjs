import React from 'react';

let nextViewId = 0;

// Minimal hook runner for the real component: state/effect lifecycles only, no mocked Agenda logic.
export function hookView(Component, props) {
  const viewId = nextViewId++;
  const slots = [], cleanups = new Map();
  let cursor = 0, dirty = true, tree, effects = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const hooks = {
    useState(initial) {
      const i = cursor++;
      if (!slots[i]) slots[i] = { value: typeof initial === 'function' ? initial() : initial };
      // Like React, the setter keeps its identity across renders.
      return [slots[i].value, slots[i].set ??= next => {
        const value = typeof next === 'function' ? next(slots[i].value) : next;
        if (!Object.is(value, slots[i].value)) { slots[i].value = value; dirty = true; }
      }];
    },
    useRef(value) { const i = cursor++; return slots[i] ??= { current: value }; },
    useId() { return `test-view-${viewId}-${cursor++}`; },
    // Sin proveedor, como en React: el valor por omisión del contexto.
    useContext(context) { return context._currentValue; },
    useCallback(value, deps) {
      const i = cursor++;
      if (!same(slots[i]?.deps, deps)) slots[i] = { value, deps };
      return slots[i].value;
    },
    useMemo(create, deps) {
      const i = cursor++;
      if (!same(slots[i]?.deps, deps)) slots[i] = { value: create(), deps };
      return slots[i].value;
    },
    useSyncExternalStore(subscribe, getSnapshot) {
      const i = cursor++;
      if (!slots[i]) { slots[i] = {}; cleanups.set(`store-${i}`, subscribe(() => { dirty = true; })); }
      return getSnapshot();
    },
    useEffectEvent(callback) { const slot = slots[cursor++] ??= {}; slot.callback = callback; return slot.event ??= (...args) => slot.callback(...args); },
    useEffect(effect, deps) {
      const i = cursor++;
      if (!same(slots[i]?.deps, deps)) { slots[i] = { deps }; effects.push([i, effect]); }
    },
  };
  const render = () => {
    cursor = 0; dirty = false;
    const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    const prior = internals.H; internals.H = hooks;
    try { tree = Component(props); } finally { internals.H = prior; }
    const pending = effects; effects = [];
    for (const [index, effect] of pending) { cleanups.get(index)?.(); cleanups.set(index, effect()); }
  };
  return {
    get tree() { return tree; },
    async flush() { for (let i = 0; i < 12; i++) { if (dirty) render(); await Promise.resolve(); } },
    close() { for (const cleanup of cleanups.values()) cleanup?.(); },
  };
}
const redactor = props => {
  const enviar = () => { if (!props.ocupado && !props.deshabilitado && props.valor.trim()) props.onEnviar(props.valor.trim()); };
  return React.createElement('form', { onSubmit: event => { event?.preventDefault?.(); enviar(); } },
    React.createElement('textarea', { value: props.valor, disabled: props.deshabilitado, 'aria-label': props.etiqueta ?? 'Mensaje para Foxy',
      onChange: event => props.onCambio(event.target.value),
      onKeyDown: event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) { event.preventDefault?.(); enviar(); } } }),
    props.fuentes ? React.createElement('button', { type: 'button', 'aria-label': 'Fuentes', onClick: event => props.fuentes.onAbrir(event?.currentTarget) }, `Fuentes ${props.fuentes.cantidad}`) : null,
    props.izquierda ?? null,
    React.createElement('button', { type: 'submit', 'aria-label': 'Enviar mensaje', disabled: props.deshabilitado || props.ocupado || !props.valor.trim() }, 'Enviar'));
};
export function descendants(node, predicate) {
  if (Array.isArray(node)) return node.flatMap(value => descendants(value, predicate));
  if (!React.isValidElement(node)) return [];
  // Expand shared, stateless presentation just as the DOM renderer does.
  if ([
    'StudyMaterialAlert', 'TarjetaPractica', 'SesionPractica', 'InformePractica', 'AccionesTurno',
    'StudyMessageList', 'Segmentado', 'CampoPlazo', 'OcurrenciaPlazo',
    'StudyChatProgress', 'StudySourcesDialog', 'StudyRenameDialog',
    'StudyContextDialog', 'StudyLibraryDialog', 'StudyFolderOptions', 'StudyTemasPanel',
    'CabeceraCrear', 'PasoActividad', 'PasoEntrega', 'NuevaActividad', 'VistaPrevia', 'ConfirmarPublicacion', 'SalirDelEditor',
    'FoxyLibraryPreparation', 'FoxyResourceFooter', 'StudySharingReminder',
  ].includes(node.type?.name)) return descendants(node.type(node.props), predicate);
  // The chat shell is expanded too, but stays findable by name so tests can read the props it was given.
  if (['ChatCascara', 'BarraChat', 'BienvenidaChat', 'MensajeFoxy', 'RespuestaFoxy', 'PanelSaldo', 'StudyHilo', 'ResultadoEstudio',
    'SesionesRepaso', 'NotaInforme'].includes(node.type?.name))
    return [...(predicate(node) ? [node] : []), ...descendants(node.type(node.props), predicate)];
  // A shared control is found either by its own name or by the native element it draws, never twice.
  if (['Boton', 'Marca', 'Interruptor'].includes(node.type?.name)) return predicate(node) ? [node] : descendants(node.type(node.props), predicate);
  // The chat composer keeps its own state: stand in its form, textarea and send button, wired to the same props.
  if (node.type?.name === 'RedactorChat') return [...(predicate(node) ? [node] : []), ...descendants(redactor(node.props), predicate)];
  // The redesign's dialogs and panels draw their actions from `pie`, outside children.
  const pie = ['Dialogo', 'Panel', 'TarjetaResultado', 'FoxyCapa'].includes(node.type?.name) ? descendants(node.props.pie, predicate) : [];
  return [...(predicate(node) ? [node] : []), ...descendants(node.props.children, predicate), ...pie];
}
export function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

// Las herramientas del menú del chat (BarraChat) como botones con su nombre: el menú abre en el navegador, no acá.
export function chatToolButtons(tree) {
  const boton = (id, nombre, abrir) => React.createElement('button', { type: 'button', key: id, onClick: () => abrir(id) }, nombre);
  const menu = descendants(tree, node => node.type?.name === 'FoxyMenu')[0];
  if (menu) return menu.props.grupos.flatMap(grupo => grupo.items).map(item => boton(item.value, item.label, menu.props.onHerramienta));
  const barra = descendants(tree, node => node.type?.name === 'BarraChat')[0];
  if (!barra) return [];
  return barra.props.grupos.flatMap(grupo => grupo.items).map(item => boton(item.id, item.nombre, barra.props.onHerramienta));
}
