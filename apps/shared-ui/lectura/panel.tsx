'use client';
import { useEffect } from 'react';
import type { AccessibilityPreferences } from '../../../src/core/domain/identity/accessibility-preferences.ts';
import { FoxmindIcon } from '../FoxmindIcon';
import { lector, nombreVelocidad, useLector, VELOCIDADES } from './escuchar';
import { nombreVoz } from './voces.ts';

// Los nombres de los menús cambian con cada versión: se dice dónde buscar y no el camino exacto.
const DONDE = [
  ['En Windows', 'en Configuración, buscá «voz» y agregá una voz en español.'],
  ['En iPhone, iPad y Mac', 'en Ajustes, entrá a Accesibilidad y buscá las voces de lectura.'],
  ['En Android y Chromebook', 'en Ajustes, buscá «texto a voz» e instalá los datos de voz en español.'],
] as const;

/** «Leer en voz alta» en el panel Accesibilidad: la velocidad, la voz del dispositivo y, si no hay ninguna, cómo sumarla. */
export function AjustesLectura({ velocidad, onElegir, onAnuncio }: {
  velocidad: AccessibilityPreferences['readingSpeed']; onElegir: (velocidad: string) => void; onAnuncio: (texto: string) => void;
}) {
  const { voces, voz } = useLector();
  // Una voz recién instalada aparece al volver a abrir el panel, sin recargar.
  useEffect(() => { lector.revisarVoces(); }, []);
  return <fieldset aria-describedby="acc-ayuda-readingSpeed">
    <legend>Leer en voz alta</legend>
    <p id="acc-ayuda-readingSpeed">«Escuchar» lee respuestas de Foxy, apuntes, consignas, devoluciones y materiales de texto, y marca la oración que suena.</p>
    {voz ? <>
      <div className="fmr-acc-ops" data-opciones={VELOCIDADES.length} role="radiogroup" aria-label="Velocidad">{VELOCIDADES.map(valor => <label key={valor} className="fmr-acc-op fmr-acc-op-baja">
        <input type="radio" name="acc-readingSpeed" value={valor} checked={velocidad === valor}
          onChange={() => { onElegir(valor); onAnuncio(`Velocidad de lectura: ${nombreVelocidad(valor)}`); }} />
        <span className="fmr-acc-tilde" aria-hidden="true"><FoxmindIcon name="check" /></span>
        <strong>{nombreVelocidad(valor)}×</strong>{valor === '1' && <small>De fábrica</small>}
      </label>)}</div>
      {voces.length > 1 && <label className="fmr-acc-voz">Voz
        <select className="fmr-entrada" value={voz.voiceURI} onChange={event => lector.elegirVoz(event.target.value)}>
          {voces.map(otra => <option key={otra.voiceURI} value={otra.voiceURI}>{nombreVoz(otra)}</option>)}</select></label>}
      <p className="fmr-acc-pie">Usa {voces.length > 1 ? 'una voz' : `la voz «${nombreVoz(voz)}»`} de tu dispositivo: FoxMind no manda el texto a otro servicio.
        {voces.length > 1 && ' La voz se recuerda en este navegador.'}</p>
    </> : <div className="fmr-nota" data-tono="aviso">
      <strong>Este navegador no tiene una voz en español instalada.</strong>
      <p>FoxMind lee sólo con voces de tu dispositivo, para no mandar el texto a otro servicio. Por eso «Escuchar» no aparece. Para sumar una:</p>
      <ul>{DONDE.map(([sistema, pasos]) => <li key={sistema}><b>{sistema}:</b> {pasos}</li>)}</ul>
      <p>Después, volvé a abrir FoxMind.</p>
    </div>}
  </fieldset>;
}
