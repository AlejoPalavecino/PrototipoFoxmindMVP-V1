import type { StudyCommandPorts } from '../../application/ports.ts';
import type { FolderRow, StudyQuery } from '../../application/contracts.ts';
import { studyFail, studyId, studyText } from '../../../../../../../src/core/domain/study/folders.ts';
import { studyStamp } from '../../domain/state.ts';
import { noteFromTurn } from '../domain/turn-note.ts';
export async function runConversationsCommand(tx: StudyQuery, r: FolderRow, p: Record<string, unknown>, options: StudyCommandPorts): Promise<unknown> {
    const action = String(p.action), s = r.state, topics = s.fields.units.flatMap(u => u.topics);
    if (action === 'NEW_CONVERSATION') {
        if (s.conversations.length >= 100)
            studyFail('QUOTA_EXCEEDED');
        const conversation = { id: options.newId(), title: studyText(p.title ?? 'Nueva conversación'), turns: [] };
        s.conversations.push(conversation);
        return { conversation };
    }
    if (action === 'RENAME_CONVERSATION') {
        const id = studyId(p.conversationId), title = studyText(p.title);
        const conversation = s.conversations.find(c => c.id === id);
        if (!conversation) studyFail('FORBIDDEN');
        conversation.title = title;
        return { conversation: { id, title } };
    }
    if (action === 'SAVE_TURN_AS_NOTE') {
        // ES-10 (11l): una respuesta del chat o una explicación pasa a ser un apunte editable, sin IA.
        const conversation = s.conversations.find(c => c.id === studyId(p.conversationId));
        if (!conversation) studyFail('FORBIDDEN');
        const turn = conversation.turns.find(t => t.id === studyId(p.turnId));
        if (!turn) studyFail('FORBIDDEN');
        const saved = turn.noteId && s.creations.find(c => c.id === turn.noteId);
        if (saved) return { creation: saved };
        const note = noteFromTurn(turn, s.creations);
        if (!note) studyFail('INVALID_INPUT');
        if (s.creations.length + s.practices.length >= 500) studyFail('QUOTA_EXCEEDED');
        const creation = { id: options.newId(), createdAt: studyStamp(), kind: 'NOTE', title: note.title, markdown: note.markdown,
            sourceRefs: structuredClone(note.sourceRefs), revision: 1, conversationId: conversation.id };
        s.creations.push(creation);
        turn.noteId = creation.id;
        return { creation };
    }
    studyFail('INVALID_INPUT');
}
