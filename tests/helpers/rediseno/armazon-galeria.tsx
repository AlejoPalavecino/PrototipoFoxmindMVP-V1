// Página de prueba del armazón del rediseño. tests/helpers/rediseno/harness.mjs la copia como /armazon.
// Sin sesión: datos ficticios, el panel «Accesibilidad» real (su guardado lo atiende la prueba), búsqueda local y saldo al 82 %. ?rol=student muestra el menú de estudiante.
import { useState } from 'react';
import { useRouter } from 'next/router';
import { AccesoAccesibilidad, PanelDeAccesibilidad } from '../../../apps/web/src/application/accesibilidad/panel.tsx';
import { useSincronizarPreferencias } from '../../../apps/web/src/application/accesibilidad/usar-preferencias.ts';
import { Armazon, BotonBuscar, ProveedorAvisos, SaldoIA, useAvisos } from '../../../apps/shared-ui/rediseno';

const memoria = (() => { const datos = new Map<string, string>(); return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => { datos.set(k, v); } }; })();
const saldo = { snapshot: { subjectId: 'galeria', limitMicrousd: 3_000_000, consumedMicrousd: 2_200_000, reservedMicrousd: 260_000, remainingMicrousd: 540_000,
  periodStart: '2026-12-01T03:00:00.000Z', renewsAt: '2027-01-01T03:00:00.000Z', tools: [{ capability: 'Chat de Foxy', consumedMicrousd: 2_200_000, reservedMicrousd: 260_000 }] }, connected: true };
const portadas = ['math', 'literature', 'biology', 'science', 'creative', 'general'];
const aulas = Array.from({ length: 10 }, (_, i) => ({ id: `a${i}`, href: `/aulas/a${i}/plan`, nombre: i === 3 ? 'Prácticas del Lenguaje con un nombre largo' : `Aula ${i + 1}`, grupo: `${(i % 5) + 1}.° A`, portada: portadas[i % 6] }));
const docente = [{ href: '/inicio', label: 'Inicio', icono: 'home' }, { href: '/mis-aulas', label: 'Mis aulas', icono: 'layers' }, { href: '/agenda', label: 'Agenda', icono: 'calendar' },
  { href: '/foxy-ai', label: 'Foxy AI', icono: 'foxy' }, { href: '/notificaciones', label: 'Notificaciones', icono: 'bell', cuenta: 3 }] as const;
const estudiante = [docente[0], docente[1], { href: '/carpetas-de-estudio', label: 'Mi estudio', icono: 'folder' }, docente[2], docente[4]] as const;

function Pantalla() {
  const avisar = useAvisos();
  const rol = useRouter().query.rol === 'student' ? 'student' : 'teacher';
  const [registro, setRegistro] = useState('nada');
  const ir = (href: string) => setRegistro(`ir:${href}`);
  const items = rol === 'student' ? estudiante : docente;
  return <Armazon principalId="principal" avisosSaldo={<SaldoIA estado={saldo} avisar={avisar} memoria={memoria} boton={false} />} menu={{
    items, actual: '/notificaciones', inicio: '/inicio', aulas, persona: { nombre: 'Ana Pérez', rol: rol === 'student' ? 'Estudiante' : 'Docente' },
    buscar: <BotonBuscar search={async () => ({ items: [], nextCursor: null })} destinos={items.map(({ href, label }) => ({ href, label }))} onNavigate={ir} />,
    accesibilidad: lugar => <AccesoAccesibilidad lugar={lugar} />,
    saldo: <SaldoIA estado={saldo} avisar={avisar} memoria={memoria} />, onNavigate: ir, onCerrarSesion: () => setRegistro('salir'),
  }}>
    <div id="foxmind-product" className="fm3d-theme"><div className="fmr-h-app">
      <main id="principal" className="fmr-h-main" tabIndex={-1}><h1>Notificaciones</h1><p data-qa="registro">{registro}</p>
        {Array.from({ length: 30 }, (_, i) => <p key={i}>Aviso de prueba número {i + 1}.</p>)}</main>
    </div></div>
  </Armazon>;
}

export default function ArmazonGaleria() {
  useSincronizarPreferencias();
  return <div className="fmr"><ProveedorAvisos><Pantalla /></ProveedorAvisos><PanelDeAccesibilidad /></div>;
}
