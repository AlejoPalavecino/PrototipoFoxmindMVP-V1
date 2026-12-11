import type { AiTextResult } from '../../../../../platform/ai/text-contract.ts';
import { sdkTextResult } from '../../../../../platform/ai/sdk-text-compat.ts';
import type { GenerateContentResponse } from '@google/genai';
import { strictObject } from '../../../../../../../../src/core/domain/curriculum/plan.ts';
import { type FoxyTextInput, type FoxyTextResponse } from '../../../../../../../../src/core/domain/foxy/text.ts';
import { AiError } from '../../../../../platform/ai/errors.ts';

import { resourceMarkdown } from '../../../../../../../../src/core/domain/documents/provider-markdown.ts';
import { foxMindDocumentToMarkdown, parseFoxMindDocument } from '../../../../../../../../src/core/domain/documents/foxmind-document.ts';
import { foxMindWritingIssues } from '../../../../../../../../src/core/domain/documents/writing-guide.ts';
import { foxyMaterialFormat } from '../../../../../../../../src/core/domain/foxy/foxy-material.ts';
import { arrangeFoxyQuizOptions, encodeFoxyQuiz, foxyQuizFormat, parseFoxyQuiz } from '../../../../../../../../src/core/domain/foxy/foxy-quiz.ts';

function text(value: unknown, max: number, empty = false): string {
  if (typeof value !== 'string' || (!empty && !value.trim()) || [...value].length > max
    || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u.test(value)) throw new Error();
  return value;
}
function list<T>(value: unknown, max: number, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > max) throw new Error();
  return value.map(parse);
}
const plain = (value: string) => value.normalize('NFC').replace(/\s+/gu, ' ').trim().toLowerCase();
/** Corte 9e: a quote survives only when it is a passage of the text Foxy read; PDF pages cannot be checked here. */
function quoteOf(value: Record<string, unknown>, texts: string[], checkable: boolean): { quote?: string | null } {
  if (!Object.hasOwn(value, 'quote')) return {};
  if (typeof value.quote !== 'string') throw new Error();
  // An overlong or malformed quote loses the excerpt, never the answer.
  const quote = value.quote.trim();
  if (!quote || [...quote].length > 300 || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u.test(quote)) return { quote: null };
  return { quote: !checkable || texts.some(item => plain(item).includes(plain(quote))) ? quote : null };
}
function reference(value: unknown, input: FoxyTextInput): FoxyTextResponse['references'][number] {
  const v = strictObject(value, Object.hasOwn(value as object ?? {}, 'quote') ? ['sourceKey', 'documentKey', 'page', 'quote'] : ['sourceKey', 'documentKey', 'page']);
  const source = input.sources.find(item => item.sourceKey === v.sourceKey);
  if (!source || typeof v.sourceKey !== 'string') throw new Error();
  if (v.documentKey === null) {
    if (v.page !== null) throw new Error();
    return { sourceKey: v.sourceKey, documentKey: null, page: null, ...quoteOf(v, [source.text], true) };
  }
  if (typeof v.documentKey !== 'string' || !source.documentKeys.includes(v.documentKey)) throw new Error();
  const doc = input.documents.find(item => item.documentKey === v.documentKey && item.sourceKeys.includes(v.sourceKey as string));
  if (!doc || (v.page !== null && (typeof v.page !== 'number' || !Number.isSafeInteger(v.page)
    || doc.pageCount === null || v.page < 1 || v.page > doc.pageCount))) throw new Error();
  const read = doc.document.kind === 'pdf' ? [] : [doc.document.text];
  return { sourceKey: v.sourceKey, documentKey: v.documentKey, page: v.page as number | null,
    ...quoteOf(v, [source.text, ...read], doc.document.kind !== 'pdf') };
}
/** F3: el material teórico docente llega como documento FoxMind; incumplir la guía de redacción lo rechaza. */
function materialMarkdown(document: unknown): { title: string; markdown: string } {
  const parsed = parseFoxMindDocument(document);
  if (!parsed.ok || foxMindWritingIssues(parsed.document).length) throw new Error();
  return { title: text(parsed.document.title, 200), markdown: text(foxMindDocumentToMarkdown(parsed.document), 50000) };
}
export const foxyMaterialRequested = (input: FoxyTextInput) => input.purpose === 'STUDY_MATERIAL' && foxyMaterialFormat(input.message) !== null;

function parse(value: unknown, input: FoxyTextInput, quizCount: number | null): FoxyTextResponse {
  const material = foxyMaterialRequested(input);
  const v = strictObject(value, ['schemaVersion', 'status', 'title', 'markdown', 'references', 'warnings', 'missingInformation',
    ...(quizCount ? ['quiz'] : []), ...(material ? ['document'] : [])]);
  if (v.schemaVersion !== 'foxy-text-response-v1' || (v.status !== 'READY' && v.status !== 'INSUFFICIENT_CONTENT')) throw new Error();
  const document = material && v.status === 'READY' ? materialMarkdown(v.document) : null;
  if (material && v.status === 'INSUFFICIENT_CONTENT' && v.document !== null) throw new Error();
  const title = document?.title ?? text(v.title, 200);
  const raw = text(v.markdown, 50000, v.status === 'INSUFFICIENT_CONTENT' || material);
  const markdown = document ? document.markdown
    : quizCount && v.status === 'READY' ? text(encodeFoxyQuiz(arrangeFoxyQuizOptions(parseFoxyQuiz(v.quiz, quizCount, foxyQuizFormat(input.message)))), 50000)
    : input.purpose === 'CHAT' || material ? raw : resourceMarkdown(raw);
  if (quizCount && v.status === 'INSUFFICIENT_CONTENT' && v.quiz !== null) throw new Error();
  if (v.status === 'READY' && !markdown.trim()) throw new Error();
  const references = list(v.references, 100, item => reference(item, input));
  const warnings = list(v.warnings, 10, item => text(item, 500)), missingInformation = list(v.missingInformation, 10, item => text(item, 500));
  if (v.status === 'READY' ? missingInformation.length !== 0 : markdown !== '' || references.length !== 0 || !missingInformation.length) throw new Error();
  return { schemaVersion: v.schemaVersion, status: v.status, title, markdown, references, warnings, missingInformation };
}
const usage = (value: unknown): number | null => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
export function foxyResponse(response: GenerateContentResponse | AiTextResult, input: FoxyTextInput, quizCount: number | null = null) {
  const result = 'finish' in response ? response : sdkTextResult(response);
  if (result.finish !== 'stop'
    || typeof result.text !== 'string' || Buffer.byteLength(result.text) > 262144) throw new AiError('INVALID_AI_OUTPUT');
  let json: FoxyTextResponse;
  try { json = parse(JSON.parse(result.text), input, quizCount); } catch { throw new AiError('INVALID_AI_OUTPUT'); }
  const output = result.usage.outputTokens;
  const thoughts = 0;
  return { json, inputTokens: result.usage.inputTokens,
    outputTokens: output === null || thoughts === null ? null : usage(output + thoughts) };
}
