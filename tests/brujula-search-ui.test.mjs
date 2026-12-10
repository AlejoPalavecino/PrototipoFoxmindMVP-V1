import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrujulaSearchClient } from '../apps/shared-ui/brujula-search-client.ts';
import { brujulaSearchDestination, brujulaSearchHref } from '../src/core/domain/classrooms/brujula-search.ts';

const id='11111111-1111-4111-8111-111111111111';
const item=title=>({id,kind:'topic',title,classroomId:id,classroomName:'Biología',division:'A',target:{kind:'classroom',classroomId:id,section:'plan',topicId:id}});
test('cliente valida payload y construye destino canónico exacto sin URL remota', async () => {
  const calls=[],controller=new AbortController();
  const client=createBrujulaSearchClient({call:async(...args)=>{calls.push(args);return {items:[item('Célula')],nextCursor:null};}});
  const page=await client('Biología',null,controller.signal);
  assert.equal(calls[0][0],'/search?q=Biolog%C3%ADa');assert.equal(calls[0][1],'GET');assert.equal(calls[0][3],controller.signal);
  assert.deepEqual(brujulaSearchDestination(brujulaSearchHref(page.items[0].target)),page.items[0].target);
  assert.equal(brujulaSearchDestination('https://external.test'),null);
});