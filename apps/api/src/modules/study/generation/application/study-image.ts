import { studyRequestBrief } from '../../../../../../../src/core/domain/study/study-tool-lines.ts';
import { studyFail, studyId, studyText } from '../../../../../../../src/core/domain/study/folders.ts';
import type { FolderRow, StudyQuery, StudyImageRaster } from '../../application/contracts.ts';
import type { StudyCommandPorts } from '../../application/ports.ts';
import { studyStamp } from '../../domain/state.ts';
import { selectTopics } from '../../sources/public.ts';

export type PreparedStudyImage = {
    mode: 'image';
    conversationId: string;
    requestId: string;
    /** ES-9: «Tema al que pertenece», a lo sumo uno, del plan de la carpeta. */
    topicIds: string[];
    input: { message: string; topic?: string };
};

export function prepareStudyImage(row: FolderRow, command: Record<string, unknown>): PreparedStudyImage {
    if (row.status !== 'ACTIVE') studyFail('CONFLICT');
    if (command.sourceIds !== undefined) studyFail('INVALID_INPUT');
    const topics = command.topicIds === undefined ? [] : selectTopics(command.topicIds, row.state.fields.units.flatMap(unit => unit.topics));
    if (topics.length > 1) studyFail('INVALID_INPUT');
    const conversationId = studyId(command.conversationId), requestId = studyId(command.requestId);
    const conversation = row.state.conversations.find(item => item.id === conversationId);
    if (!conversation) studyFail('FORBIDDEN');
    const existing = conversation.turns.some(turn => turn.generation?.requestId === requestId);
    if (conversation.turns.length + (existing ? 1 : 2) > 200
        || row.state.creations.length + row.state.practices.length >= 500) studyFail('QUOTA_EXCEEDED');
    const message = studyText(command.message, 1500);
    return { mode: 'image', conversationId, requestId, topicIds: topics.map(topic => topic.id),
        input: topics[0] ? { message, topic: topics[0].title } : { message } };
}

export function reserveStudyImage(row: FolderRow, plan: PreparedStudyImage, ports: Pick<StudyCommandPorts, 'newId'>) {
    const conversation = row.state.conversations.find(item => item.id === plan.conversationId)!;
    conversation.turns.push({ id: ports.newId(), role: 'user', createdAt: studyStamp(), text: plan.input.message, sourceRefs: [],
        generation: { requestId: plan.requestId, kind: 'IMAGE', topicIds: plan.topicIds, questionCount: 5, difficulty: 'MEDIUM' } });
}

export async function applyStudyImage(tx: StudyQuery, row: FolderRow, plan: PreparedStudyImage, raster: StudyImageRaster,
    ports: Pick<StudyCommandPorts, 'newId' | 'images'>) {
    if (!ports.images) studyFail('AI_UNAVAILABLE');
    const conversation = row.state.conversations.find(item => item.id === plan.conversationId)!;
    const brief = studyRequestBrief(plan.input.message).replace(/\s+/gu, ' ');
    const title = [...brief].length > 80 ? `${[...brief].slice(0, 79).join('')}…` : brief;
    const creation = { id: ports.newId(), createdAt: studyStamp(), kind: 'IMAGE', title, markdown: '', sourceRefs: [],
        revision: 1, conversationId: conversation.id };
    await ports.images.store(tx, row.owner_id, row.id, creation.id, raster);
    row.state.creations.push(creation);
    conversation.turns.push({ id: ports.newId(), role: 'assistant', createdAt: studyStamp(), generationRequestId: plan.requestId, creationId: creation.id, sourceRefs: [] });
    return { creation };
}
