'use client';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { claseBoton, Boton } from '../../../../../../shared-ui/rediseno/formulario';
import { SheetPdfButton } from '../../../../../../shared-ui/document-downloads';
import { TarjetaResultado } from '../../../../../../shared-ui/rediseno/chat-resultado';
import type { StudyPractice } from '../../model/study-contracts.ts';
import { practiceCorrectsImmediately, studyDifficultyOptions, studyQuestionTypeOptions } from '../../model/study-practice-options.ts';
import { studyPracticeSheet } from '../../model/study-sheets.ts';
import { fichaEstudio } from '../../tools/study-tool-catalog.ts';
import { listaTexto } from '../../tools/study-ventanas.ts';
import { HojaDePractica, tipoDePregunta } from './study-practice-hoja.tsx';
import { AccionesInforme, InformePractica, resumenInforme, type AccionesPractica } from './study-practice-informe.tsx';
import { conMayuscula, nombrePractica, ultimoIntento } from './study-practice-nombres.ts';

// La práctica en el chat, como `porEmpezar` e `informe` en design/estudio-herramientas/js/resultados.js.
// Antes de terminar, su hoja y el botón que la abre; al terminar, el informe con los próximos pasos.

type Acciones = AccionesPractica & {
  deshabilitado: boolean; onAbrir: (id: string) => void; /** «Cambiar el pedido»: la herramienta como quedó. */ onCambiar?: () => void;
  /** El intento que Foxy está leyendo. */ leyendo?: string; onDevolucion?: (id: string) => void;
};

export function TarjetaPractica({ practice, practices, topics, leyendo, onDevolucion, onAbrir, onCambiar, deshabilitado, ...pasos }: Acciones & {
  practice: StudyPractice; practices: readonly StudyPractice[]; topics: readonly { id: string; title: string }[];
}) {
  const intento = ultimoIntento(practice, practices), ficha = fichaEstudio(intento.kind ?? 'QUIZ') ?? fichaEstudio('QUIZ')!, terminada = intento.status === 'FINALIZED';
  const titulo = intento.title ?? ficha.corto, chico = claseBoton({ tamano: 'ch' });
  const cambiar = onCambiar && <Boton tamano="ch" disabled={deshabilitado} onClick={onCambiar}><FoxmindIcon name="sliders-horizontal" />Cambiar el pedido</Boton>;
  // El foco vuelve a la tarjeta al terminar de resolver: ahí queda el informe.
  return <div className="fmr-foxy-creacion" data-tono={ficha.tono} data-practica={intento.id} tabIndex={-1}>
    {terminada ? <TarjetaResultado key="informe" icono={ficha.icono} tipo={`Informe ${nombrePractica(intento.kind).de}`} titulo={titulo}
      pie={<AccionesInforme practice={intento} topics={topics} deshabilitado={deshabilitado} {...pasos}>{cambiar}</AccionesInforme>}>
      <InformePractica practice={intento} practices={practices} topics={topics} leyendo={leyendo === intento.id}
        onDevolucion={onDevolucion && !deshabilitado ? () => onDevolucion(intento.id) : undefined} />
    </TarjetaResultado> : <TarjetaResultado key="sesion" icono={ficha.icono} tipo={ficha.corto} titulo={titulo}
      pie={<>
        <Boton tamano="ch" variante="primario" disabled={deshabilitado} onClick={() => onAbrir(intento.id)}><FoxmindIcon name="arrow-right" />{respondidas(intento) ? 'Seguir' : 'Empezar'}</Boton>
        <SheetPdfButton botonClase={chico} kind={intento.kind === 'MOCK_EXAM' ? 'Simulacro' : 'Práctica'} sheet={() => studyPracticeSheet(intento, topics)} />
        {cambiar}
      </>}><PorEmpezar practice={intento} /></TarjetaResultado>}
  </div>;
}

/** Cuántas ya respondió; con la corrección después de cada una cuentan las confirmadas. */
function respondidas(practice: StudyPractice) {
  const alMomento = practiceCorrectsImmediately(practice), confirmadas = new Set(practice.confirmedQuestionIds ?? []);
  return practice.questions.filter(question => {
    if (alMomento && question.type !== 'DEVELOPMENT') return confirmadas.has(question.id);
    const dada = practice.answers?.[question.id];
    return Array.isArray(dada) ? dada.length > 0 : !!dada?.trim();
  }).length;
}

function PorEmpezar({ practice }: { practice: StudyPractice }) {
  const alMomento = practiceCorrectsImmediately(practice), hechas = respondidas(practice), nombre = nombrePractica(practice.kind);
  const dificultad = studyDifficultyOptions.find(option => option.value === practice.settings?.difficulty)?.label.toLocaleLowerCase('es');
  const tipos = studyQuestionTypeOptions.filter(option => practice.questions.some(question => tipoDePregunta(question) === option.value)).map(option => option.label.toLocaleLowerCase('es'));
  return <div className="fmr-es-empezar">
    <div className="fmr-es-inf-hoja" aria-hidden="true">
      <HojaDePractica practice={practice} answers={practice.answers ?? {}} confirmadas={new Set(practice.confirmedQuestionIds ?? [])} alMomento={alMomento} />
    </div>
    <div>
      <p><strong>{resumenInforme(practice)}</strong></p>
      <p>{`${conMayuscula(listaTexto(tipos))}.`}{dificultad ? ` Dificultad ${dificultad}.` : ''}</p>
      <p>{alMomento ? `Después de cada ${nombre.una} ves si está bien y por qué.` : 'Respondés todo y al final ves cómo te fue.'}{practice.kind === 'MOCK_EXAM' && ' No lleva nota.'}</p>
      {(practice.attemptNumber ?? 1) > 1 && <p>{`Es tu intento ${practice.attemptNumber}.`}</p>}
      {hechas > 0 && <p className="fmr-es-van"><b>{`Respondiste ${hechas} de ${practice.questions.length}.`}</b></p>}
    </div>
  </div>;
}
