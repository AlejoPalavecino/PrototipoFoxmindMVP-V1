// Galería de prueba de los componentes del rediseño. No es una ruta de producción:
// tests/helpers/rediseno/harness.mjs la copia a una aplicación descartable en .test-artifacts/.
import { useState } from 'react';
import {
  Desplegable, EstadoCarga, EstadoError, EstadoVacio, Marca, Menu, Panel, PanelPestana, Pestanas, ProveedorAvisos, useAvisos, ZonaSubida,
} from '../../../apps/shared-ui/rediseno';

const vistas = [{ value: 'mes', label: 'Mes' }, { value: 'semana', label: 'Semana', sub: 'De lunes a domingo' }, { value: 'dia', label: 'Día' }];
const tabs = [{ id: 'plan', label: 'Plan de trabajo' }, { id: 'muro', label: 'Muro' }, { id: 'biblioteca', label: 'Biblioteca' }, { id: 'ajustes', label: 'Ajustes' }];

function Contenido() {
  const avisar = useAvisos();
  const [tab, setTab] = useState('plan');
  const [archivada, setArchivada] = useState(false);
  const [panel, setPanel] = useState(false);
  const [vista, setVista] = useState('mes');
  const [registro, setRegistro] = useState('nada');
  return (
    <main style={{ display: 'grid', gap: 28, maxWidth: 880, margin: '0 auto', padding: 20 }}>
      <h1>Componentes del rediseño</h1>
      <section>
        <h2>Casilla y opción</h2>
        <Marca name="avisar">Avisarme por correo cuando haya una entrega nueva</Marca>{' '}
        <Marca radio name="tipo" value="quiz" defaultChecked>Cuestionario</Marca>{' '}
        <Marca radio name="tipo" value="trabajo">Trabajo práctico</Marca>
      </section>
      <section>
        <h2>Pestañas</h2>
        <Pestanas id="aula" label="Secciones del aula" tabs={tabs} value={tab} onChange={setTab} />
        {tabs.map(item => <PanelPestana key={item.id} id="aula" tab={item.id} value={tab}><p>Contenido de {item.label}</p></PanelPestana>)}
      </section>
      <section>
        <h2>Estados</h2>
        <EstadoVacio foxy="libros" titulo="Todavía no hay actividades">Creá la primera y aparece acá.</EstadoVacio>
        <EstadoCarga texto="Cargando tus aulas" />
        <EstadoError titulo="No pudimos cargar tus aulas" onReintentar={() => avisar({ tipo: 'info', titulo: 'Reintentando' })}>Revisá tu conexión.</EstadoError>
      </section>
      <section>
        <h2>Avisos</h2>
        <p data-qa="estado">{archivada ? 'archivada' : 'activa'}</p>
        <button type="button" data-qa="archivar" onClick={() => { setArchivada(true); avisar({ titulo: 'Actividad archivada', accion: { label: 'Deshacer', fn: () => setArchivada(false) }, ms: 4000 }); }}>Archivar</button>{' '}
        <button type="button" data-qa="fallar" onClick={() => avisar({ tipo: 'error', titulo: 'No se pudo guardar', texto: 'Probá de nuevo en un momento.' })}>Fallar</button>
      </section>
      <section>
        <h2>Capas</h2>
        <p data-qa="registro">{registro}</p>
        <button type="button" data-qa="abrir-panel" onClick={() => setPanel(true)}>Abrir panel</button>{' '}
        <Menu label="Más acciones" items={[
          { id: 'editar', label: 'Editar', onSelect: () => setRegistro('editar') },
          { id: 'duplicar', label: 'Duplicar', desc: 'Crea una copia en borrador', onSelect: () => setRegistro('duplicar') },
          { id: 'eliminar', label: 'Eliminar', peligro: true, onSelect: () => setRegistro('eliminar') },
        ]}>⋯</Menu>{' '}
        <Desplegable id="vista" label="Vista del calendario" options={vistas} value={vista} onChange={setVista} />
        <p data-qa="vista">{vista}</p>
        {panel && (
          <Panel titulo="Temas de la unidad" sub="Elegí los que vas a practicar" onClose={() => setPanel(false)}
            pie={<button type="button" data-qa="confirmar" onClick={() => setPanel(false)}>Confirmar</button>}>
            <Marca name="tema-1">Fracciones equivalentes</Marca>
            <p data-qa="tema">{registro}</p>
            <button type="button" data-qa="quitar-tema" onClick={() => { setRegistro('quitado'); avisar({ titulo: 'Tema quitado', accion: { label: 'Deshacer', fn: () => setRegistro('repuesto') } }); }}>Quitar tema</button>
            <div><Desplegable id="dificultad" label="Dificultad" options={[{ value: 'baja', label: 'Baja' }, { value: 'media', label: 'Media' }]} value="baja" onChange={() => {}} /></div>
          </Panel>
        )}
      </section>
      <section>
        <h2>Subir archivos</h2>
        <ZonaSubida id="programa" titulo="Arrastrá el programa acá" ayuda="PDF o Word, hasta 1 kB (límite de esta galería)" accept=".pdf,.docx" maxBytes={1024}
          onArchivos={archivos => setRegistro(`subir:${archivos.map(archivo => archivo.name).join(',')}`)}
          onRechazo={rechazados => avisar({ tipo: 'error', titulo: 'No pudimos tomar el archivo', texto: rechazados.map(item => `${item.archivo.name}: ${item.motivo}`).join(' · ') })} />
      </section>
    </main>
  );
}

export default function Galeria() {
  return <div className="fmr" style={{ minHeight: '100vh' }}><ProveedorAvisos><Contenido /></ProveedorAvisos></div>;
}
