import type { ReactNode, RefObject } from 'react';
import { Dialog } from '../../../../../../shared-ui/feedback';
import { AiProgress } from '../../../../../../shared-ui/AiProgress';
import { claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';

/** Asistente de carpetas con el diseño del asistente de aulas (11e): riel a la izquierda y el paso a la derecha. */
export function renderStudyFolderShell({ step, blocked, heading, headingText, description, error, leave, analyzing, working, status, onBackground, onClose, onAdvance, onResume, onDiscard, sidebar, content, footer }: {
step: number; blocked: boolean; heading: RefObject<HTMLHeadingElement | null>; headingText: string; description: string; error: string;
leave: boolean; analyzing: boolean; working: boolean; status: string; onBackground: () => void; onClose: () => void; onAdvance: () => void; onResume: () => void; onDiscard: () => void; sidebar: ReactNode; content: ReactNode; footer: ReactNode;
}) {
  const estado = status === 'Borrador guardado' && !working ? 'saved' : 'pending';
  return (<Dialog title="Crear una carpeta" className="fmr-asist parity-study-wizard study-exact-wizard" onClose={onClose}>
    <form
      className="fmr-asist-form"
      data-wizard-step={step}
      aria-busy={blocked}
      onSubmit={(event) => {
        event.preventDefault();
        onAdvance();
      }}>
      {sidebar}
      <section className="fmr-asist-cuerpo">
        <header>
          <span className="fmr-asist-n">Paso {step + 1} de 4</span>
          <h3 ref={heading} tabIndex={-1}>
            {headingText}
          </h3>
          <p>{description}</p>
        </header>
        <div className="fmr-asist-area">
          {error ? <p className="fmr-asist-aviso" data-tipo="error" role="alert">{error}</p> : null}
          {leave && (<div className="fmr-asist-aviso fmr-asist-salir" role="alert">
            <p>Hay cambios sin guardar.</p>
            <button type="button" className={claseBoton({ variante: 'primario', tamano: 'ch' })} autoFocus onClick={() => onResume()}>
              Seguir editando
            </button>
            <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={onDiscard}>
              Salir sin guardar
            </button>
          </div>)}
          <div key={step} className="class-step-content fmr-asist-contenido">
            {analyzing ? (<div className="fmr-asist-fondo-estudio">
              <AiProgress state="RUNNING" task="plan" hint="Vas a poder revisar y ajustar las unidades antes de crear tu carpeta." />
              <div className="fmr-asist-fondo" role="note">
                <p>Podés seguir en Mi estudio mientras Foxy organiza tu programa. Te avisamos ahí cuando esté listo.</p>
                <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={onBackground}>Seguir en Mi estudio</button>
              </div>
            </div>) : (<fieldset disabled={blocked || leave}>
              {content}
            </fieldset>)}
          </div>
          <p className="fmr-asist-guardado brujula-wizard-save" data-save-state={estado} role="status" aria-live="polite">
            {working && <span className="fmr-asist-giro" aria-hidden="true" />}
            {status}
          </p>
        </div>
        {footer}
      </section>
    </form>
  </Dialog>);
}
