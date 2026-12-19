// Galería de prueba de los componentes del rediseño. No es una ruta de producción:
// tests/helpers/rediseno/harness.mjs la copia a una aplicación descartable en .test-artifacts/.
import { useState } from 'react';
import {
  Boton, BotonBuscar, Campo, claseBoton, Dialogo, TarjetasOpcion,
  Desplegable, EstadoCarga, FoxyTrabajando, EstadoError, EstadoVacio, Marca, Menu, Panel, PanelPestana, Pestanas, ProveedorAvisos, SaldoIA, useAvisos, useConfirmacion, ZonaSubida, type EstadoSaldo,
} from '../../../apps/shared-ui/rediseno';

/** Cada falla de la galería es distinta: dos avisos iguales se reemplazan, y el tope de tres se mide con avisos diferentes. */
let intentos = 0;
const vistas = [{ value: 'mes', label: 'Mes' }, { value: 'semana', label: 'Semana', sub: 'De lunes a domingo' }, { value: 'dia', label: 'Día' }];
// Búsqueda de la galería: sin red. «error» falla; sin texto hay una segunda página.
const aula = (kind: 'classroom' | 'topic' | 'activity' | 'material', id: string, title: string) => ({ id, kind, title, classroomId: 'mat', classroomName: 'Matemática', division: '3.° A',
  target: kind === 'activity' ? { kind, classroomId: 'mat', activityId: id } : kind === 'material' ? { kind, classroomId: 'mat', materialId: id }
    : { kind: 'classroom' as const, classroomId: 'mat', section: 'plan' as const, ...(kind === 'topic' ? { topicId: id } : {}) } });
const todo = [aula('classroom', 'mat', 'Matemática'), aula('topic', 't1', 'Fracciones equivalentes'), aula('topic', 't2', 'Fracciones impropias'), aula('activity', 'x1', 'Práctico de fracciones'), aula('material', 'm1', 'Guía de fracciones con una descripción bastante larga para probar el corte')];
async function buscar(q: string, cursor: string | null) {
  await new Promise(resolve => setTimeout(resolve, 60));
  if (q === 'error') throw new Error('sin conexión');
  const items = todo.filter(item => item.title.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q.toLowerCase()));
  return q ? { items, nextCursor: null } : cursor ? { items: todo.slice(3), nextCursor: null } : { items: todo.slice(0, 3), nextCursor: 'pagina.dos' };
}
const destinosGaleria = [{ href: '/inicio', label: 'Inicio' }, { href: '/agenda', label: 'Agenda' }, { href: '/profile', label: 'Mi perfil' }];
// Saldo de la galería: en memoria, así cada carga empieza sin avisos dados.
const memoriaSaldo = (() => { const datos = new Map<string, string>(); return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => { datos.set(k, v); } }; })();
function saldoGaleria(usado: number) {
  const total = usado * 30_000, reservado = Math.round(total * 0.2), consumido = total - reservado;
  return { subjectId: 'galeria', limitMicrousd: 3_000_000, consumedMicrousd: consumido, reservedMicrousd: reservado, remainingMicrousd: 3_000_000 - total,
    periodStart: '2026-12-01T03:00:00.000Z', renewsAt: '2027-01-01T03:00:00.000Z',
    tools: [{ capability: 'Chat de Foxy', consumedMicrousd: Math.round(consumido * 0.7), reservedMicrousd: reservado }, { capability: 'Cuestionarios de Mi estudio', consumedMicrousd: consumido - Math.round(consumido * 0.7), reservedMicrousd: 0 }] };
}
const tabs = [{ id: 'plan', label: 'Plan de trabajo' }, { id: 'muro', label: 'Muro' }, { id: 'biblioteca', label: 'Biblioteca' }, { id: 'ajustes', label: 'Ajustes' }];

function Contenido() {
  const avisar = useAvisos();
  const [tab, setTab] = useState('plan');
  const [archivada, setArchivada] = useState(false);
  const [panel, setPanel] = useState(false);
  const [vista, setVista] = useState('mes');
  const [registro, setRegistro] = useState('nada');
  const [dialogo, setDialogo] = useState(false);
  const [rol, setRol] = useState('teacher');
  const [falla, setFalla] = useState('');
  const [confirmacion, confirmar] = useConfirmacion();
  const [saldo, setSaldo] = useState<EstadoSaldo>({ snapshot: saldoGaleria(31), connected: true });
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
        <button type="button" data-qa="guardar-confirma" onClick={() => confirmar('Cambios guardados.')}>Guardar</button>
        <p data-qa="confirmacion-en-pagina">{confirmacion}</p>
        <button type="button" data-qa="fallar" onClick={() => avisar({ tipo: 'error', titulo: 'No se pudo guardar', texto: `Probá de nuevo en un momento (intento ${++intentos}).` })}>Fallar</button>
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
        <h2>Formulario</h2>
        <form data-qa="form" noValidate style={{ display: 'grid', gap: 18, maxWidth: 440 }} onSubmit={event => {
          event.preventDefault();
          const correo = String(new FormData(event.currentTarget).get('correo'));
          setFalla(correo.includes('@') ? '' : 'Revisá el correo');
          if (correo.includes('@')) setRegistro(`enviado:${rol}`);
        }}>
          <TarjetasOpcion name="rol" label="¿Cómo vas a usar FoxMind?" value={rol} onChange={setRol}
            options={[{ value: 'teacher', titulo: 'Soy docente', desc: 'Creo aulas y corrijo.' }, { value: 'student', titulo: 'Soy estudiante', desc: 'Entro a mis aulas y estudio.' }]} />
          <Campo id="correo" name="correo" label="Correo electrónico" type="email" placeholder="nombre@ejemplo.com" error={falla || undefined} />
          <Campo id="clave" name="clave" label="Contraseña" password ayuda="Entre 16 y 128 caracteres." autoComplete="new-password" />
          <Boton type="submit" variante="primario" tamano="gr" ancho>Crear mi cuenta</Boton>
          <div><Boton data-qa="abrir-dialogo" onClick={() => setDialogo(true)}>Abrir diálogo</Boton>{' '}<Boton variante="plano" disabled>Deshabilitado</Boton>{' '}
            <a className={claseBoton({ tamano: 'ch' })} href="#formulario">Enlace con forma de botón</a></div>
        </form>
        {dialogo && (
          <Dialogo titulo="Recuperá tu acceso" sub="Te mandamos un enlace para crear una contraseña nueva." onClose={() => setDialogo(false)}
            pie={<><Boton variante="plano" onClick={() => setDialogo(false)}>Cancelar</Boton><Boton variante="primario" data-qa="enviar-enlace" onClick={() => setDialogo(false)}>Enviar enlace</Boton></>}>
            <Campo id="correo-rec" name="correo-rec" label="Correo de tu cuenta" type="email" />
          </Dialogo>
        )}
      </section>
      <section>
        <h2>Búsqueda</h2>
        <div style={{ maxWidth: 260 }}><BotonBuscar search={buscar} destinos={destinosGaleria} onNavigate={href => setRegistro(`ir:${href}`)} /></div>
      </section>
      <section>
        <h2>Saldo de IA</h2>
        <div className="fmr-oscuro" style={{ maxWidth: 248, padding: 12, borderRadius: 16, background: 'var(--fmr-lago)' }}>
          <SaldoIA estado={saldo} avisar={avisar} memoria={memoriaSaldo} />
        </div>
        <p>{[31, 82, 100].map(usado => <button key={usado} type="button" data-qa={`saldo-${usado}`} onClick={() => setSaldo({ snapshot: saldoGaleria(usado), connected: true })}>{`Al ${usado} %`}</button>)}{' '}
          <button type="button" data-qa="saldo-sin-uso" onClick={() => setSaldo({ snapshot: saldoGaleria(0), connected: true })}>Sin uso</button>{' '}
          <button type="button" data-qa="saldo-cortado" onClick={() => setSaldo(actual => ({ ...actual, connected: false }))}>Sin conexión</button>{' '}
          <button type="button" data-qa="saldo-no" onClick={() => setSaldo({ snapshot: null, connected: false, unavailable: true })}>No disponible</button></p>
      </section>
      <section>
        <h2>Subir archivos</h2>
        <ZonaSubida id="programa" titulo="Arrastrá el programa acá" ayuda="PDF o Word, hasta 1 kB (límite de esta galería)" accept=".pdf,.docx" maxBytes={1024}
          onArchivos={archivos => setRegistro(`subir:${archivos.map(archivo => archivo.name).join(',')}`)}
          onRechazo={rechazados => avisar({ tipo: 'error', titulo: 'No pudimos tomar el archivo', texto: rechazados.map(item => `${item.archivo.name}: ${item.motivo}`).join(' · ') })} />
      </section>
      <section>
        <h2>Foxy trabajando</h2>
        <FoxyTrabajando titulo="Foxy arma tu repaso" etapas={['Pedido recibido', 'Leyendo tus materiales', 'Ordenando los temas']} etapa={1} nota="Podés seguir en otra pantalla." />
        <FoxyTrabajando compacta titulo="Foxy está pensando" detalle="La respuesta aparece acá." />
      </section>
    </main>
  );
}

export default function Galeria() {
  return <div className="fmr" style={{ minHeight: '100vh' }}><ProveedorAvisos><Contenido /></ProveedorAvisos></div>;
}
