'use client';
import { useRef, useState, type ReactNode } from 'react';
import type { AccessibilityPreference, AccessibilityPreferences } from '../../../src/core/domain/identity/accessibility-preferences.ts';
import { FoxmindIcon } from '../FoxmindIcon';
import { AjustesLectura } from '../lectura/panel';
import { Panel } from './capas';
import { Boton } from './formulario';

type Clave = Exclude<AccessibilityPreference, 'readingSpeed'>;
type Sistema = { contraste: boolean; movimiento: boolean };
type Opcion = readonly [valor: string, nombre: string, detalle?: string];
type Grupo = { clave: Clave; titulo: string; ayuda: (sistema: Sistema) => string; opciones: readonly Opcion[] };

/** Lo que cambia cómo se ve, en su orden. La velocidad de «Escuchar» va después, con la voz: ver `AjustesLectura`. */
export const GRUPOS_ACCESIBILIDAD: readonly Grupo[] = [
  { clave: 'textSize', titulo: 'Tamaño', ayuda: () => 'Agranda el texto y, con él, los botones y los campos.',
    opciones: [['100', '100 %', 'De fábrica'], ['115', '115 %'], ['130', '130 %'], ['150', '150 %']] },
  { clave: 'contrast', titulo: 'Contraste', ayuda: ({ contraste }) => `Automático sigue a tu dispositivo, que ahora ${contraste ? '' : 'no '}pide más contraste.`,
    opciones: [['auto', 'Automático'], ['normal', 'Normal'], ['high', 'Alto']] },
  { clave: 'font', titulo: 'Fuente', ayuda: () => 'Cambia la letra de los textos y de los títulos.',
    opciones: [['default', 'FoxMind'], ['legible', 'Alta legibilidad'], ['dyslexia', 'Para dislexia']] },
  { clave: 'spacing', titulo: 'Espaciado', ayuda: () => 'Amplio separa más las letras, las palabras, los renglones y los párrafos.',
    opciones: [['normal', 'Normal'], ['wide', 'Amplio']] },
  { clave: 'motion', titulo: 'Movimiento',
    ayuda: ({ movimiento }) => movimiento ? 'Automático sigue a tu dispositivo, que ahora pide menos movimiento.' : 'Automático sigue a tu dispositivo. Reducido quita las animaciones.',
    opciones: [['auto', 'Automático'], ['reduced', 'Reducido']] },
];
/** Lo elegido, en palabras: «Tamaño: 130 %». Sólo lo que se cambió. */
export function resumenAccesibilidad(preferencias: AccessibilityPreferences): string[] {
  return GRUPOS_ACCESIBILIDAD.flatMap(({ clave, titulo, opciones }) => preferencias[clave] === opciones[0]![0] ? []
    : [`${titulo}: ${opciones.find(([valor]) => valor === preferencias[clave])![1]}`])
    .concat(preferencias.readingSpeed === '1' ? [] : `Velocidad de lectura: ${preferencias.readingSpeed.replace('.', ',')}`);
}

function IconoAccesibilidad() {
  return <svg className="fmr-svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="7.1" r="1.35" fill="currentColor" stroke="none" /><path d="M7.2 10c3.1.9 6.5.9 9.6 0M12 10.7v3.6l-2.4 4.2M12 14.3l2.4 4.2" />
  </svg>;
}
/** El acceso, siempre con la palabra escrita. `menu`: el pie del menú; `barra`: la barra del celular; `esquina`: las pantallas de acceso. */
export function BotonAccesibilidad({ lugar, abierto, onAbrir }: { lugar: 'menu' | 'barra' | 'esquina'; abierto: boolean; onAbrir: () => void }) {
  return <button type="button" className={`fmr-acc-boton fmr-acc-boton-${lugar}`} aria-haspopup="dialog" aria-expanded={abierto}
    title={lugar === 'menu' ? 'Accesibilidad' : undefined} onClick={onAbrir}>
    <span className={lugar === 'menu' ? 'fmr-nav-parada' : undefined} aria-hidden="true"><IconoAccesibilidad /></span>
    <span className={lugar === 'menu' ? 'fmr-nav-txt' : undefined}>Accesibilidad</span></button>;
}

// Cada opción se muestra dibujada: el dibujo no cambia con lo elegido y el lector lo saltea.
const RAYAS = <><i /><i /><i /></>;
const dibujo: Record<Clave, (valor: string) => ReactNode> = {
  textSize: () => 'Aa', contrast: () => 'Aa', font: () => 'Abc', spacing: () => RAYAS,
  motion: valor => <svg viewBox="0 0 46 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d={valor === 'auto' ? 'M4 15h8M16 9h8M16 21h8' : 'M17 24h12'} />
    <circle cx={valor === 'auto' ? 35 : 23} cy={valor === 'auto' ? 15 : 13} r="6" /></svg>,
};

/**
 * El panel «Accesibilidad» (REQ-011): cada cambio se aplica al instante y se anuncia. No conoce la cuenta ni la red:
 * recibe lo elegido y cómo va el guardado.
 */
export function PanelAccesibilidad({ preferencias, conCuenta, guardado, sistema, onElegir, onRestablecer, onClose }: {
  preferencias: AccessibilityPreferences; conCuenta: boolean; guardado: 'listo' | 'guardando' | 'error'; sistema: Sistema;
  onElegir: (clave: AccessibilityPreference, valor: string) => void; onRestablecer: () => void; onClose: () => void;
}) {
  const [anuncio, setAnuncio] = useState(''), grupos = useRef<HTMLDivElement>(null);
  const deFabrica = resumenAccesibilidad(preferencias).length === 0, fallo = conCuenta && guardado === 'error';
  const restablecer = () => {
    onRestablecer(); setAnuncio('Volviste a los valores de fábrica.');
    // El botón se deshabilita: el foco va al primer grupo en vez de perderse.
    grupos.current?.querySelector<HTMLInputElement>('input[name="acc-textSize"]')?.focus();
  };
  return <Panel clase="fmr-acc-panel" titulo="Accesibilidad" sub="Elegí cómo se ve y se lee FoxMind. Cada cambio se aplica al instante." onClose={onClose} pie={<>
    <p className="fmr-acc-guarda" data-fallo={fallo || undefined} role="status">
      <FoxmindIcon name={fallo ? 'warning' : conCuenta ? 'check' : 'help'} />
      <span>{fallo ? 'No pudimos guardarlo en tu cuenta. Quedó en este navegador y lo vamos a volver a intentar.'
        : conCuenta ? 'Se guarda en tu cuenta y te acompaña en cualquier dispositivo. Tu docente no ve lo que elegís.'
          : 'Por ahora se guarda en este navegador. Al iniciar sesión pasa a tu cuenta, salvo que ya tengas una configuración guardada.'}</span></p>
    <Boton disabled={deFabrica} onClick={restablecer}>Restablecer</Boton>
  </>}>
    <p className="fmr-solo-lector" role="status">{anuncio}</p>
    <div className="fmr-acc-muestra" aria-hidden="true">
      <small>Así se ve</small><strong>La célula por dentro</strong>
      <p>La mitocondria es la central de energía de la célula. <u>Ver el apunte</u></p>
    </div>
    <div ref={grupos} className="fmr-acc-grupos">{GRUPOS_ACCESIBILIDAD.map(({ clave, titulo, ayuda, opciones }) => <fieldset key={clave} aria-describedby={`acc-ayuda-${clave}`}>
      <legend>{titulo}</legend>
      <p id={`acc-ayuda-${clave}`}>{ayuda(sistema)}</p>
      <div className="fmr-acc-ops" data-opciones={opciones.length}>{opciones.map(([valor, nombre, detalle]) => <label key={valor} className="fmr-acc-op">
        <input type="radio" name={`acc-${clave}`} value={valor} checked={preferencias[clave] === valor}
          onChange={() => { onElegir(clave, valor); setAnuncio(`${titulo}: ${nombre}`); }} />
        <span className="fmr-acc-tilde" aria-hidden="true"><FoxmindIcon name="check" /></span>
        <span className={`fmr-acc-dib fmr-acc-dib-${clave}`} data-valor={valor} aria-hidden="true">{dibujo[clave](valor)}</span>
        <strong>{nombre}</strong>{detalle && <small>{detalle}</small>}
      </label>)}</div>
    </fieldset>)}
      <AjustesLectura velocidad={preferencias.readingSpeed} onElegir={valor => onElegir('readingSpeed', valor)} onAnuncio={setAnuncio} /></div>
  </Panel>;
}
