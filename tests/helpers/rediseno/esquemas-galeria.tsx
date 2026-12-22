// Página de prueba de los esquemas y del apunte. tests/helpers/rediseno/harness.mjs la copia como /esquemas.
// Datos sintéticos, sin red ni IA. `?d=TREE` muestra uno solo; `?d=apunte` y `?d=editor`, el lector y el editor.
import { useEffect, useState } from 'react';
import type { FoxyDiagram } from '../../../src/core/domain/foxy/visual.ts';
import { InteractiveDiagram } from '../../../apps/shared-ui/interactive-diagram.tsx';
import { DocumentEditor } from '../../../apps/shared-ui/document-editor.tsx';
import { FoxMindDocumentReader } from '../../../apps/shared-ui/rediseno/lector-apunte.tsx';
import { DocumentDownloads } from '../../../apps/shared-ui/document-downloads.tsx';
import { foxMindDocumentToMarkdown, type FoxMindDocument } from '../../../src/core/domain/documents/foxmind-document.ts';
import { diagramSamples, largeDiagramSamples } from '../diagram-samples.mjs';

const apunte: FoxMindDocument = {
  title: 'Ecuaciones con paréntesis', dek: 'Qué quiere decir un número pegado a un paréntesis y cómo se quita sin cambiar la ecuación.',
  objectives: ['Quitar un paréntesis sin cambiar el valor de la expresión.', 'Resolver una ecuación con paréntesis y comprobar el resultado.'],
  sections: [{ heading: 'Un número que multiplica a todos', notes: [{ term: 'Término', text: 'Cada parte de una suma o una resta. En x + 2 hay dos: x y 2.' }], blocks: [
    { type: 'paragraph', text: 'Cuando un número está pegado a un paréntesis, lo **multiplica** entero. Es la misma cuenta que hacés al comprar tres combos iguales.' },
    { type: 'key', text: 'El número multiplica a cada término de adentro, no sólo al primero.' },
    { type: 'definition', term: 'Propiedad distributiva', text: 'a (b + c) = a · b + a · c. Permite quitar el paréntesis sin cambiar el valor de la expresión.' },
    { type: 'example', text: '3 (x + 2) = 21. Distribuís: 3x + 6 = 21. Restás 6 a los dos miembros: 3x = 15. Dividís por 3: x = 5.' },
    { type: 'warning', text: 'El error más común es escribir 3x + 2 = 21. El 3 también multiplica al 2.' },
    { type: 'connection', text: 'Es la misma idea que usás para calcular el envío de varios pedidos.' },
    { type: 'list', ordered: true, items: ['Distribuí.', 'Agrupá.', 'Despejá.'] },
    { type: 'check', question: '¿Cuánto vale x en 4 (x + 1) = 20?', answer: 'x = 4.' },
    { type: 'source', text: 'Apunte de cátedra, sección 2.' }] }],
  checks: [{ question: '¿Por qué 3 (x + 2) no es 3x + 2?', answer: 'Porque el 3 también multiplica al 2.' }], sources: ['Apunte de cátedra sobre ecuaciones.'],
};
const meta = { kindLabel: 'Apunte', trail: ['Matemática', 'Ecuaciones'], date: '22 de diciembre de 2026' };
const esquemas = { ...diagramSamples, ...largeDiagramSamples } as unknown as Record<string, FoxyDiagram>;

export default function EsquemasGaleria() {
  const [elegido, setElegido] = useState<string>();
  const [texto, setTexto] = useState('## La luz\n\nLa planta **capta** luz.\n\n- Hojas\n- Clorofila');
  // La dirección se lee después de montar: en el servidor no existe.
  useEffect(() => { queueMicrotask(() => setElegido(new URLSearchParams(location.search).get('d') ?? '')); }, []);
  if (elegido === undefined) return null;
  const markdown = foxMindDocumentToMarkdown(apunte);
  return <div className="fmr"><main style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 40, maxWidth: 970, margin: '0 auto', padding: 20 }}>
    {Object.entries(esquemas).filter(([nombre]) => !elegido || elegido === nombre)
      .map(([nombre, diagram]) => <InteractiveDiagram key={nombre} diagram={diagram} teacher />)}
    {(!elegido || elegido === 'clasico') && <InteractiveDiagram diagram={{ ...esquemas.PROCESS!, schemaVersion: 'foxy-diagram-v2' } as FoxyDiagram} teacher />}
    {(!elegido || elegido === 'apunte') && <><FoxMindDocumentReader document={apunte} meta={meta} />
      <div style={{ display: 'flex', gap: 8 }}><DocumentDownloads title={apunte.title} markdown={markdown} kind="Apunte" /></div></>}
    {(!elegido || elegido === 'editor') && <DocumentEditor id="editor" value={texto} onChange={setTexto} />}
  </main></div>;
}
