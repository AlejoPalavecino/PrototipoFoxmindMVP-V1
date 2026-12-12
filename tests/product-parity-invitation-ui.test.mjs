import test from 'node:test';
import assert from 'node:assert/strict';
import { useState } from 'react';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// Las reglas de la colección y de las invitaciones viven en tests/rediseno-aulas-coleccion-reglas.test.mjs (parte 5b.2).
const invitation = {
  id: 'a1111111-1111-4111-8111-111111111111', name: 'Ciencias', teacher: 'Docente QA', subject: 'Ciencias',
  division: 'A', academicYear: 2026, expiresAt: '2026-12-01T12:00:00Z',
};
const acceptedMessage = 'Ya sos parte de Ciencias. La encontrás en tus aulas.';
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node) :
  Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const element = (view, predicate) => descendants(view.tree, predicate)[0];
const component = (view, name) => element(view, node => node.type?.name === name);

test('La pantalla resuelve el enlace con reemplazo de la ruta, no con una segunda entrada de historial', async () => {
  const routeCalls = [];
  const router = { isReady: true, asPath: `/mis-aulas?invitacion=${invitation.id}`,
    replace: async href => { routeCalls.push(['replace', href]); return true; },
    push: async href => { routeCalls.push(['push', href]); return true; },
  };
  const { ClassroomsScreen } = loadTsModule('apps/web/src/screens/classrooms-screen.tsx', { stubs: {
    'next/router': { useRouter: () => router },
    '../features/identity/index.ts': { createAccountClient: () => ({ session: async () => ({
      authenticated: true, user: { id: 'student', emailVerified: true, accountRole: 'student' },
    }) }) },
    '../application/navigation/use-agenda-target.ts': { useAgendaTarget: () => ({}) },
  } });
  let refresh;
  const view = hookView(() => {
    const [, redraw] = useState(0);
    refresh = () => redraw(value => value + 1);
    return ClassroomsScreen({});
  }, {});
  try {
    await view.flush();
    const props = component(view, 'ClassroomsApp').props;
    await props.onResolveInvitation(acceptedMessage);
    assert.deepEqual(routeCalls, [['replace', '/mis-aulas']]);
    router.asPath = '/mis-aulas';
    refresh(); await view.flush();
    assert.equal(component(view, 'ClassroomsApp').props.navigationNotice, acceptedMessage);
    assert.equal(component(view, 'ClassroomsApp').props.requestedInvitation, undefined);
    assert.equal(await props.onResolveInvitation('Una respuesta anterior'), false);
    assert.deepEqual(routeCalls, [['replace', '/mis-aulas']]);
  } finally { view.close(); }
});

test('navegar desde Inicio conserva Borradores y el tipo de aviso sin filtrar a otra cuenta', async () => {
 let accountId='teacher';const routes=[];
 const router={isReady:true,asPath:'/inicio',replace:async()=>true,push:async href=>{routes.push(href);return true;}};
 const {ClassroomsScreen}=loadTsModule('apps/web/src/screens/classrooms-screen.tsx',{stubs:{
  'next/router':{useRouter:()=>router},
  '../features/identity/index.ts':{createAccountClient:()=>({session:async()=>({authenticated:true,user:{id:accountId,emailVerified:true,accountRole:'teacher'}})})},
  '../application/navigation/use-agenda-target.ts':{useAgendaTarget:()=>({})},
 }});
 let view=hookView(ClassroomsScreen,{initialPresentation:'home'});
 try {await view.flush();component(view,'ClassroomsApp').props.onNavigate('classrooms','Borrador guardado',{kind:'success',collectionState:'pending'});await view.flush();assert.deepEqual(routes,['/mis-aulas']);}
 finally{view.close();}
 router.asPath='/mis-aulas';view=hookView(ClassroomsScreen,{});
 try {await view.flush();const props=component(view,'ClassroomsApp').props;assert.equal(props.navigationNotice,'Borrador guardado');assert.deepEqual(props.navigationFeedback,{kind:'success',collectionState:'pending'});
 props.onNavigate('classrooms','Privado',{kind:'success',collectionState:'pending'});await view.flush();}
 finally{view.close();}
 accountId='other-teacher';view=hookView(ClassroomsScreen,{});
 try {await view.flush();const props=component(view,'ClassroomsApp').props;assert.equal(props.navigationNotice,'');assert.equal(props.navigationFeedback,undefined);}
 finally{view.close();}
});
