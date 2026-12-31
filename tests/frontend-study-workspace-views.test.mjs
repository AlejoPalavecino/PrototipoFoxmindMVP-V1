import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

const path = name => 'apps/web/src/features/study/' + name;
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : '';
const button = (tree, label) => descendants(tree, node => node.type === 'button' && text(node) === label)[0];
const generation = overrides => ({ local: undefined, requests: [], blocked: false, cancelling: '', submitting: false, error: '', stop: async () => {}, retry: async () => false, retryLocal: async () => false, ...overrides });
const chat = { pending: null, operation: '', cancelling: false, canStop: false, send: async () => {}, stop: async () => {} };

test('saved generation card opens its exact resource and forwards the cited sources', () => {
 const { StudyMessageList } = loadTsModule(path('conversations/presentation/study-message-list.tsx'));
 const chosen = [], sources = [], first = { id: 'exact', title: 'Exact', markdown: 'saved' }, last = { id: 'last', title: 'Unrelated' };
 const refs = [{ id: 'source', version: '1' }];
 const tree = StudyMessageList({ detail: { creations: [first, last], practices: [] }, messages: [{ id: 'message', role: 'assistant', creationId: 'exact', sourceRefs: refs }], generation: generation(), busy: false, active: true, onCreation: value => chosen.push(value), onPractice() {}, onSources: value => sources.push(value), onReload() {} });
 const [card] = descendants(tree, node => node.type?.name === 'ResultadoEstudio');
 assert.deepEqual([card.props.id, card.props.titulo, card.props.creation], ['exact', 'Exact', first]);
 card.props.onAbrir();
 assert.deepEqual(chosen, [first]);
 button(tree, 'Fuentes consultadas (1)').props.onClick(); assert.deepEqual(sources, [refs]);
 assert.equal(text(tree).includes('Unrelated'), false);
});

test('source dialog keeps exact source version and attachment fallback without exposing identities', () => {
 const { StudySourcesDialog } = loadTsModule(path('conversations/presentation/study-sources-dialog.tsx'));
 let closed = 0;
 const tree = StudySourcesDialog({ citedSources: [{ id: 's', version: 'old' }, { id: 'attachment', version: '1' }, { id: 'missing', version: '2' }], sources: [{ id: 's', version: 'new', title: 'Wrong version' }, { id: 's', version: 'old', title: 'Approved title' }], attachments: [{ id: 'attachment', name: 'Attached document' }], onClose() { closed++; } });
 assert.deepEqual(descendants(tree, node => node.type === 'li').map(text), ['Approved title', 'Attached document', 'Fuente no disponible']);
 tree.props.onClose(); assert.equal(closed, 1);
});

test('pending generation cancellation forwards the persisted request identity', async () => {
 const { StudyChatProgress } = loadTsModule(path('conversations/presentation/study-chat-progress.tsx'));
 const stops = [];
 const tree = StudyChatProgress({ generation: generation({ local: { requestId: 'saved-request', conversationId: 'chat', phase: 'SENDING', data: { message: 'My instruction' } }, stop: async id => stops.push(id) }), chat, current: { id: 'chat' }, busy: false, active: true });
 descendants(tree, node => node.type?.name === 'EsperaChat')[0].props.onDetener(); await Promise.resolve();
 assert.deepEqual(stops, ['saved-request']);
 assert.equal(descendants(tree, node => node.type?.name === 'PedidoEstudio')[0].props.pedido.message, 'My instruction');
});
