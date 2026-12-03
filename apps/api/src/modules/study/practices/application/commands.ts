import type { StudyCommandPorts } from '../../application/ports.ts';
import type { FolderRow, StudyQuery } from '../../application/contracts.ts';
import { studyFail, studyId, studyObject, studyText } from '../../../../../../../src/core/domain/study/folders.ts';
import { checkPracticeMarks, finalizePractice, topicEvidence, type StudyPractice, type PracticeResult, type StudyAnswers } from '../../../../../../../src/core/domain/study/engine.ts';
import { refsAvailable, conversationSources } from '../../sources/public.ts';
import { practiceView } from './projections.ts';
import { practiceAttemptFamily } from '../../../../../../../src/core/domain/study/practice-attempts.ts';

function sameOptions(a: string | string[] | undefined, b: string | string[] | undefined) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(id => b.includes(id));
}
type StoredPractice = FolderRow['state']['practices'][number];
/** Respuestas en las dos formas aceptadas; desde F1, con justificación de verdadero o falso y «no estoy seguro». */
function savedAnswers(p: Record<string, unknown>) {
    const answers: StudyAnswers = {};
    const justifications: Record<string, unknown> = {}, unsureQuestionIds: string[] = [];
    if (Array.isArray(p.answers)) {
        for (const raw of p.answers) {
            const a = studyObject(raw);
            const id = studyText(a.questionId, 120);
            if (Object.hasOwn(answers, id) || (a.unsure !== undefined && typeof a.unsure !== 'boolean'))
                studyFail('INVALID_INPUT');
            answers[id] = (a.text ?? a.selectedOptionIds ?? []) as string | string[];
            if (a.justification !== undefined) justifications[id] = a.justification;
            if (a.unsure === true) unsureQuestionIds.push(id);
        }
    }
    else
        Object.assign(answers, studyObject(p.answers));
    // F1: en la forma de objeto, las marcas llegan como campos propios del comando.
    if (p.justifications !== undefined) {
        if (Array.isArray(p.answers)) studyFail('INVALID_INPUT');
        Object.assign(justifications, studyObject(p.justifications));
    }
    if (p.unsureQuestionIds !== undefined) {
        if (Array.isArray(p.answers) || !Array.isArray(p.unsureQuestionIds)) studyFail('INVALID_INPUT');
        unsureQuestionIds.push(...p.unsureQuestionIds as string[]);
    }
    return { answers, justifications, unsureQuestionIds };
}
function saveAnswers(practice: StoredPractice, p: Record<string, unknown>) {
    const { answers, justifications, unsureQuestionIds } = savedAnswers(p);
    let marks: ReturnType<typeof checkPracticeMarks> | undefined;
    try {
        finalizePractice(practice.privatePractice as StudyPractice, answers, true);
        marks = checkPracticeMarks(practice.privatePractice as StudyPractice, { justifications: justifications as Record<string, string>, unsureQuestionIds });
    }
    catch {
        studyFail('INVALID_INPUT');
    }
    if (practice.confirmedQuestionIds?.some(id => !sameOptions(practice.answers[id], answers[id]))) studyFail('CONFLICT');
    practice.answers = answers;
    if (Object.keys(marks!.justifications).length) practice.justifications = marks!.justifications;
    else delete practice.justifications;
    if (marks!.unsureQuestionIds.length) practice.unsureQuestionIds = marks!.unsureQuestionIds;
    else delete practice.unsureQuestionIds;
}
export async function runPracticesCommand(tx: StudyQuery, r: FolderRow, p: Record<string, unknown>, options: StudyCommandPorts): Promise<unknown> {
    const action = String(p.action), s = r.state, topics = s.fields.units.flatMap(u => u.topics);
    if (action === 'NEW_ATTEMPT') {
        const previous = s.practices.find(x => x.id === studyId(p.practiceId));
        if (!previous) studyFail('FORBIDDEN');
        if (previous.status !== 'FINALIZED') studyFail('CONFLICT');
        if (s.practices.length + s.creations.length >= 500) studyFail('QUOTA_EXCEEDED');
        const sources = await conversationSources(tx, r, options, previous.conversationId);
        if (!refsAvailable(previous, sources)) studyFail('SOURCE_UNAVAILABLE');
        const family = practiceAttemptFamily(previous, s.practices);
        const practice = {
            id: options.newId(), kind: previous.kind, title: previous.title, version: previous.version,
            previousPracticeId: previous.id, attemptNumber: Math.max(...family.map(attempt => Number(attempt.attemptNumber ?? 1))) + 1,
            status: 'ACTIVE', sourceRefs: structuredClone(previous.sourceRefs),
            privatePractice: structuredClone(previous.privatePractice), answers: {},
            ...(previous.settings ? { settings: structuredClone(previous.settings) } : {}),
            ...(previous.conversationId ? { conversationId: previous.conversationId } : {})
        };
        s.practices.push(practice);
        return {practice: practiceView(practice)};
    }
    if (action === 'SAVE_ANSWERS' || action === 'CONFIRM_PRACTICE_ANSWER' || action === 'FINALIZE_PRACTICE') {
        const practice = s.practices.find(x => x.id === studyId(p.practiceId));
        if (!practice)
            studyFail('FORBIDDEN');
        if (practice.status === 'FINALIZED') {
            if (action !== 'FINALIZE_PRACTICE')
                studyFail('CONFLICT');
            return { practice: practiceView(practice) };
        }
        if (action === 'CONFIRM_PRACTICE_ANSWER') {
            const questionId = studyText(p.questionId, 120);
            const question = practice.privatePractice.questions.find(item => item.id === questionId);
            // F1: corrige al momento la práctica configurada así; las prácticas anteriores conservan la regla por tipo.
            const immediate = practice.settings ? practice.settings.correctionMode === 'IMMEDIATE' : practice.kind === 'QUIZ';
            if (!immediate || !question || question.type === 'DEVELOPMENT') studyFail('INVALID_INPUT');
            const optionIds = p.optionIds as string[];
            try {
                finalizePractice({ title: practice.title, questions: [question] }, { [questionId]: optionIds });
            }
            catch {
                studyFail('INVALID_INPUT');
            }
            const checked = practice.confirmedQuestionIds ?? [];
            if (checked.includes(questionId)) {
                if (!sameOptions(practice.answers[questionId], optionIds)) studyFail('CONFLICT');
                return { practice: practiceView(practice) };
            }
            practice.answers = { ...practice.answers, [questionId]: optionIds };
            practice.confirmedQuestionIds = [...checked, questionId];
        }
        else if (action === 'SAVE_ANSWERS')
            saveAnswers(practice, p);
        else {
            let result: PracticeResult;
            try {
                result = finalizePractice(practice.privatePractice as StudyPractice, practice.answers as StudyAnswers, p.confirmedEmpty === true);
            }
            catch (error) {
                studyFail(error instanceof Error && error.message === 'EMPTY_ANSWERS' ? 'EMPTY_ANSWERS' : 'INVALID_INPUT');
            }
            practice.result = result;
            practice.status = 'FINALIZED';
            practice.feedback = { status: 'PENDING' };
            practice.finalizedAt = new Date().toISOString();
            s.memory = { ...s.memory, topics: topicEvidence(topics, s.practices.filter(x => x.status === 'FINALIZED').map(x => x.result as PracticeResult)) };
        }
        return { practice: practiceView(practice) };
    }
    studyFail('INVALID_INPUT');
}
