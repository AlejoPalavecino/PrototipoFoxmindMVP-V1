import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Notice } from '../../../../../shared-ui/feedback';
import type { StudyTopic } from '../model/study-contracts.ts';
import { StudyToolIconMark } from './study-tools-panel';
import { studyQuestionTools, studyTool, studyToolExample } from './study-tool-catalog.ts';
import { diagramRequestHints, diagramRequestLabels } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import { studyCorrectionModeOptions, studyDifficultyOptions, studyEffectiveCorrectionMode, studyQuestionCounts, studyQuestionTypeOptions,
  toggleStudyQuestionType } from '../model/study-practice-options.ts';

function Choice<T extends string | number>({ label, values, current, onChange }: {
  label: string; values: { value: T; label: string }[]; current: T; onChange: (value: T) => void;
}) {
  return (
    <div className="study-tool-field">
      <span id={`study-tool-${label}`}>{label}</span>
      <div className="study-tool-segments" role="group" aria-labelledby={`study-tool-${label}`}>
        {values.map((item) => (
          <button key={item.value} type="button" aria-pressed={item.value === current} onClick={() => onChange(item.value)}>
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** F1: tipos de pregunta; sin ninguno elegido, Foxy elige entre los de siempre. */
function QuestionTypes({ current, onChange }: { current?: string[]; onChange: (value: string[] | undefined) => void }) {
  return (
    <div className="study-tool-field">
      <span id="study-tool-tipos">Tipos de pregunta</span>
      <div className="study-tool-segments" role="group" aria-labelledby="study-tool-tipos" aria-describedby="study-tool-tipos-ayuda">
        {studyQuestionTypeOptions.map((item) => (
          <button key={item.value} type="button" aria-pressed={!!current?.includes(item.value)}
            onClick={() => onChange(toggleStudyQuestionType(current, item.value))}>
            {item.label}
          </button>
        ))}
      </div>
      <small id="study-tool-tipos-ayuda">{current?.length ? 'Foxy usa sólo los tipos marcados.' : 'Sin marcar, Foxy combina opción única, selección múltiple y desarrollo.'}</small>
    </div>
  );
}

/**
 * The open tool, docked on top of the composer: it shares the composer's text box, so there is a single place to
 * write and the send button says what will happen. Topics come from the rail or the chips in the composer.
 */
export function StudyToolDock({
  kind,
  selected,
  topics,
  count,
  difficulty,
  error,
  onBrief,
  onCount,
  onDifficulty,
  onClose,
  questionTypes,
  correctionMode,
  onQuestionTypes,
  onCorrectionMode,
  diagramType = 'AUTO',
  onDiagramType,
}: {
  kind: string;
  selected: string[];
  topics: StudyTopic[];
  count: number;
  difficulty: string;
  error: string;
  onBrief: (value: string) => void;
  onCount: (value: number) => void;
  onDifficulty: (value: string) => void;
  onClose: () => void;
  questionTypes?: string[];
  correctionMode?: 'IMMEDIATE' | 'END';
  onQuestionTypes?: (value: string[] | undefined) => void;
  onCorrectionMode?: (value: 'IMMEDIATE' | 'END') => void;
  diagramType?: string;
  onDiagramType?: (value: string) => void;
}) {
  const tool = studyTool(kind);
  const image = kind === 'IMAGE';
  const chosen = topics.filter((topic) => selected.includes(topic.id)).map((topic) => topic.title);
  const counts = [...new Set([...studyQuestionCounts, count].filter((value) => value > 0))].sort((a, b) => a - b);
  return (
    <section className="study-tool-dock" aria-labelledby="study-tool-dock-title">
      <header>
        <StudyToolIconMark tool={tool} />
        <span>
          <strong id="study-tool-dock-title">{tool.title}</strong>
          <small>{image ? 'Foxy usa la descripción que escribís abajo.' : `Sobre ${chosen.length ? chosen.join(', ') : 'todos los temas de la carpeta'}`}</small>
        </span>
        <button type="button" className="study-tool-close" aria-label={`Cerrar ${tool.title}`} onClick={onClose}>
          <FoxmindIcon name="close" />
        </button>
      </header>
      {studyQuestionTools.includes(kind) && (
        <div className="study-tool-fields">
          <Choice label="Cantidad de preguntas" values={counts.map((value) => ({ value, label: String(value) }))} current={count} onChange={onCount} />
          <Choice label="Dificultad" values={studyDifficultyOptions} current={difficulty} onChange={onDifficulty} />
          {onQuestionTypes && <QuestionTypes current={questionTypes} onChange={onQuestionTypes} />}
          {onCorrectionMode && (kind === 'MOCK_EXAM'
            ? <p className="study-tool-field-note">El simulacro se corrige al final, como una evaluación.</p>
            : <Choice label="Corrección" values={[...studyCorrectionModeOptions]} current={studyEffectiveCorrectionMode(kind, correctionMode)}
              onChange={onCorrectionMode} />)}
        </div>
      )}
      {kind === 'OUTLINE' && onDiagramType && (
        <div className="study-tool-fields">
          <Choice label="Tipo de esquema" current={diagramType} onChange={onDiagramType}
            values={Object.entries(diagramRequestLabels).map(([value, label]) => ({ value, label }))} />
          <p className="study-tool-field-note">{diagramRequestHints[diagramType as keyof typeof diagramRequestHints] ?? diagramRequestHints.AUTO}</p>
        </div>
      )}
      <p className="study-tool-hint">
        {image ? 'Describí la imagen abajo. La vas a encontrar en Creaciones.' : 'Escribí abajo en qué querés que haga foco, o mandalo así.'}
        <button type="button" className="study-exact-example" onClick={() => onBrief(studyToolExample(kind, chosen[0]))}>
          <FoxmindIcon name="spark" />
          Usar una idea para empezar
        </button>
      </p>
      {error && <Notice error>{error}</Notice>}
    </section>
  );
}
