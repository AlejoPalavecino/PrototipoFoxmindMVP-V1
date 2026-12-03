import s from '../../ui/study.module.css';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { StudyToolIconMark } from '../../tools/study-tools-panel';
import { availableStudyTools } from '../../tools/study-tool-catalog.ts';
import { useState } from 'react';

/** D2: la sugerencia de Foxy al abrir la carpeta. Se puede ignorar y nunca muestra una nota. */
export type StudyWelcomeSuggestion = { topicTitle: string; state: 'STRUGGLING' | 'TO_REVIEW'; onAccept: () => void };

function Suggestion({ suggestion, disabled }: { suggestion: StudyWelcomeSuggestion; disabled: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  const struggling = suggestion.state === 'STRUGGLING';
  return (
    <div className="study-welcome-suggestion" role="note" aria-label="Sugerencia de Foxy">
      <p>
        {struggling
          ? `La última vez te costó ${suggestion.topicTitle}. ¿Arrancamos por ahí?`
          : `Hace un tiempo que no repasás ${suggestion.topicTitle}. ¿Lo comprobamos con unas preguntas?`}
      </p>
      <div>
        <button type="button" className="primary" disabled={disabled} onClick={suggestion.onAccept}>
          {struggling ? 'Sí, arranquemos' : 'Sí, comprobemos'}
        </button>
        <button type="button" onClick={() => setDismissed(true)}>Ahora no</button>
      </div>
    </div>
  );
}

/** First screen of a conversation: four intents and the rest of the tools, one door each. */
export function StudyChatWelcome({
  disabled,
  imageGenerationAvailable,
  onTool,
  suggestion,
}: {
  disabled: boolean;
  imageGenerationAvailable?: boolean;
  onTool: (tool: { kind: string; title: string }) => void;
  suggestion?: StudyWelcomeSuggestion;
}) {
  const tools = availableStudyTools(imageGenerationAvailable);
  return (
    <div className={`${s.chatEmpty} parity-ai-chatEmpty study-welcome`}>
      <img className="study-welcome-fox" src="/foxmind/foxy.webp" alt="" />
      <h2>¿Qué hacemos hoy?</h2>
      <p>Elegí los temas y contame qué necesitás. Foxy usa tus materiales y los del aula.</p>
      {suggestion && <Suggestion suggestion={suggestion} disabled={disabled} />}
      <div className="study-welcome-intents">
        {tools.filter((tool) => tool.group === 'study').map((tool) => (
          <button key={tool.kind} type="button" disabled={disabled} onClick={() => onTool({ kind: tool.kind, title: tool.title })}>
            <StudyToolIconMark tool={tool} />
            <b>{tool.title}</b>
            <small>{tool.hint}</small>
          </button>
        ))}
      </div>
      <div className="study-welcome-more" role="group" aria-label="Más herramientas">
        <span>Más herramientas</span>
        {tools.filter((tool) => tool.group === 'more').map((tool) => (
          <button key={tool.kind} type="button" disabled={disabled} onClick={() => onTool({ kind: tool.kind, title: tool.title })}>
            <FoxmindIcon name={tool.icon as 'book'} />
            {tool.title}
          </button>
        ))}
      </div>
    </div>
  );
}
