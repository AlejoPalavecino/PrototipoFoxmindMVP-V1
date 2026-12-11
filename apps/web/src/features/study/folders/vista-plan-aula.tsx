import { useEffect, useState } from 'react';
import { Boton, Dialogo, EstadoCarga, EstadoError } from '../../../../../shared-ui/rediseno/index.ts';
import { learningCover } from '../../../../../shared-ui/parity-assets.ts';
import type { StudyClassroomPlanPreview, StudyCollection } from '../model/study-contracts.ts';
import { readStudyClassroomPlan } from './study-folder-persistence.ts';

type Aula = StudyCollection['classrooms'][number];
type Lectura = { de: string; plan?: StudyClassroomPlanPreview; error?: string };

/**
 * «Estudiar esta aula» (ES-11): muestra el plan del aula sin crear nada. La carpeta se crea recién al confirmar,
 * con el asistente y el importador de siempre. Leer sólo consulta: cerrar no deja rastro.
 */
export function VistaPlanAula({ aula, onClose, onConfirm, leer = readStudyClassroomPlan }: {
  aula: Aula; onClose: () => void; onConfirm: (classroomId: string) => void;
  leer?: (classroomId: string) => Promise<StudyClassroomPlanPreview>;
}) {
  const [lectura, setLectura] = useState<Lectura>({ de: '' }), [intento, setIntento] = useState(0);
  useEffect(() => {
    let vigente = true;
    leer(aula.id).then(plan => { if (vigente) setLectura({ de: aula.id, plan }); })
      .catch((error: unknown) => {
        if (!vigente) return;
        const code = (error as { code?: unknown })?.code;
        setLectura({ de: aula.id, error: code === 'FORBIDDEN' ? 'Ya no estás en esta aula, o el aula no está disponible.' : 'No pudimos leer el plan del aula.' });
      });
    return () => { vigente = false; };
  }, [aula.id, intento, leer]);
  const actual = lectura.de === aula.id ? lectura : { de: aula.id };
  const temas = actual.plan?.units.reduce((total, unidad) => total + unidad.topics.length, 0) ?? 0;
  const portada = actual.plan?.classroom.bannerKey ?? aula.bannerKey;
  return <Dialogo ancho titulo={`Estudiar ${aula.name}`} sub="Así es el plan del aula. Tu carpeta se crea recién cuando confirmás." onClose={onClose}
    pie={<>
      <Boton variante="plano" onClick={onClose}>Cancelar</Boton>
      <Boton variante="primario" disabled={!actual.plan} onClick={() => onConfirm(aula.id)}>Crear mi carpeta con este plan</Boton>
    </>}>
    <div className="fmr-estudio-plan-cabecera">
      <img src={learningCover(portada)} alt="" width="64" height="64" />
      <span><strong>{actual.plan?.classroom.subject ?? aula.subject ?? aula.name}</strong>
        <small>{actual.plan ? `${actual.plan.units.length} ${actual.plan.units.length === 1 ? 'unidad' : 'unidades'} · ${temas} ${temas === 1 ? 'tema' : 'temas'}` : ' '}</small></span>
    </div>
    {actual.error ? <EstadoError titulo={actual.error} onReintentar={() => setIntento(valor => valor + 1)} />
      : !actual.plan ? <EstadoCarga texto="Leyendo el plan del aula…" />
        : !temas ? <p className="fmr-estudio-plan-vacio">El plan del aula todavía no tiene temas. Podés crear la carpeta igual y sumarlos a mano.</p>
          : <ol className="fmr-estudio-plan">{actual.plan.units.map(unidad => <li key={unidad.id}>
            <strong>{unidad.title}</strong>
            {unidad.topics.length ? <ul>{unidad.topics.map(tema => <li key={tema.id}>{tema.title}</li>)}</ul> : <small>Sin temas</small>}
          </li>)}</ol>}
  </Dialogo>;
}
