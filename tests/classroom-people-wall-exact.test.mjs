import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const base = 'apps/web/src/features/classrooms/ui/';
const room = { id: 'room', name: 'Aula sintética', subject: 'Materia', division: 'A', academicYear: 2026,
  coverKey: 'biology', aiGradingEnabled: true, revision: '3', archived: false, role: 'teacher' };
const noop = () => {};
const props = { room, id: room.id, busy: false, teacher: true, tab: 'members', members: [], history: [],
  memberResource: {status:'ready'}, historyResource: {status:'ready'}, roster: {current:null},
  setInviting: noop, setSummary: noop, setConfirm: noop, action: task => task(), isCurrentRoom: () => true };

// 5j: Compañeros del estudiante e Historial del docente con el rediseño; el docente ve a su grupo en Estudiantes (rediseno-aulas-estudiantes).
test('people match role rows, hide incidental search/email, and mark self only from explicit identity', () => {
  const { GrupoRediseno } = loadTsModule('apps/web/src/features/classrooms/members/GrupoRediseno.tsx');
  const members = [{ firstName:'Alex', lastName:'Prueba', studentId:'one', email:'synthetic@example.test', isSelf:false },
    { firstName:'Alex', lastName:'Prueba', studentId:'two', isSelf:true }];
  const base = { aula:'Biología', personas:members, estado:'ready', onReintentar(){} };
  const student = renderToStaticMarkup(React.createElement(GrupoRediseno, {...base, modo:'companeros'}));
  assert.match(student, /2 estudiantes en Biología/); assert.equal((student.match(/>Vos<\/small>/g)||[]).length,1);
  assert.doesNotMatch(student, /type="search"|Ver ficha|Ver registros|Invitar estudiantes|synthetic@example/);
  const history = renderToStaticMarkup(React.createElement(GrupoRediseno, {...base, modo:'historial', onRegistros(){}}));
  assert.match(history, /Sus registros académicos se conservan/); assert.equal((history.match(/>Ver registros</g)||[]).length,2);
  assert.doesNotMatch(history, />Vos<|type="search"|synthetic@example/);
});

test('settings offer the full cover catalog, keep the read-only year and no longer send the AI switch', async () => {
  const { ClassroomSettings } = loadTsModule('apps/web/src/features/classrooms/settings/ClassroomSettings.tsx');
  const calls=[];
  const view=hookView(ClassroomSettings,{...props,settings:{name:room.name,subject:room.subject,division:room.division,academicYear:2026,coverKey:'math'},
    settingsRevision:'3',api:{call:async(...args)=>{calls.push(args);return {revision:'4'};}},setSettings:noop,
    setSettingsRevision:noop,setSettingsConflict:noop,setNotice:noop,load:async()=>{},reloadSettings:async()=>{}});
  try {
    await view.flush();
    const inputs=descendants(view.tree,node=>node.type==='input');
    assert.equal(inputs.filter(n=>n.props.type==='number'||n.props.type==='checkbox').length,0);
    // Decision of 2026-11-24: the full cover catalog, the same one the wizard offers.
    assert.deepEqual(inputs.filter(n=>n.props.type==='radio').map(n=>n.props.value),['literature','math','biology','society','science','creative','general']);
    descendants(view.tree,node=>node.type==='form')[0].props.onSubmit({preventDefault:noop}); await view.flush();
    assert.equal(calls[0][2].academicYear,2026); assert.equal(Object.hasOwn(calls[0][2],'aiGradingEnabled'),false); assert.equal(calls[0][2].coverKey,'math');
  } finally {view.close();}
});

test('sticky settings submit remains disabled outside the fieldset for archived rooms or pending saves', () => {
  const { ClassroomSettings }=loadTsModule('apps/web/src/features/classrooms/settings/ClassroomSettings.tsx');
  for(const state of [{busy:true,room},{busy:false,room:{...room,archived:true}}]) {
    const markup=renderToStaticMarkup(React.createElement(ClassroomSettings,{...props,...state,settings:room,settingsRevision:'3'}));
    assert.match(markup, /<button[^>]*type="submit"[^>]*disabled=""/);
    assert.match(markup, /<fieldset disabled=""/);
  }
});

test('members student projection distinguishes homonyms without leaking peer IDs, emails or periods', async () => {
  const { membersOperation }=loadTsModule('apps/api/src/bootstrap/academic-management-composition.ts');
  const rows=['self','other','former'].map((id,i)=>({student_id:id,enrollment_id:id,first_name:'Alex',last_name:'Prueba',email:id+'@example.test',active:i<2}));
  let queries=0;
  const capability={run:async(request,_write,fn)=>fn({query:async()=>{queries++;return rows;}},{id:request}),
    classroom:async(_tx,actor,_id,_write,history)=>{if(actor.id==='stranger'||history)throw Object.assign(new Error('Forbidden'),{code:'FORBIDDEN'});return {teacher_id:'teacher'};}};
  assert.deepEqual(await membersOperation(capability,'self','room'),[
    {firstName:'Alex',lastName:'Prueba',isSelf:true},{firstName:'Alex',lastName:'Prueba',isSelf:false}]);
  await assert.rejects(membersOperation(capability,'stranger','room'),{code:'FORBIDDEN'});
  await assert.rejects(membersOperation(capability,'self','room',true),{code:'FORBIDDEN'});
  assert.equal(queries,1);
});
