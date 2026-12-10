import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';
import {loadTsModule} from './helpers/load-ts-module.mjs';import {hookView,deferred} from './agenda-ui-helpers.test.mjs';
const text=n=>typeof n==='string'?n:Array.isArray(n)?n.map(text).join(' '):text(n?.props?.children??'');
test('after-day query reads its entire selected future range with pagination, independently from visible calendar',async()=>{
 const previous=globalThis.window;globalThis.window=new EventTarget();const calls=[];
 const api={list:async(range,cursor)=>{calls.push({range,cursor});return {items:[],nextCursor:!cursor&&range.startDate==='2026-11-06'?'next':null};},upcoming:async()=>({items:[]})};
 const {useAgenda}=loadTsModule('apps/web/src/features/agenda/calendar/useAgenda.ts');function Harness(){return React.createElement('output',{state:useAgenda(api,{startDate:'2026-11-05',endDateExclusive:'2026-11-06',timeZone:'UTC'},true,'2026-11-05')});}
 const view=hookView(Harness,{});try{await view.flush();assert.ok(view.tree.props.state.afterDay);assert.deepEqual(calls.filter(c=>c.range.startDate==='2026-11-06').map(c=>({range:c.range,cursor:c.cursor})),[{range:{startDate:'2026-11-06',endDateExclusive:'2026-12-07',timeZone:'UTC'},cursor:null},{range:{startDate:'2026-11-06',endDateExclusive:'2026-12-07',timeZone:'UTC'},cursor:'next'}]);}finally{view.close();globalThis.window=previous;}
});
test('changing selected day aborts prior future query and never reveals its delayed private items',async()=>{
 const previous=globalThis.window;globalThis.window=new EventTarget();const pending=deferred();let oldSignal;
 const api={list:async(range,cursor,signal)=>{if(range.startDate==='2026-11-06'){oldSignal=signal;return pending.promise;}return {items:range.startDate==='2026-11-08'?[{id:'new'}]:[],nextCursor:null};},upcoming:async()=>({items:[]})};
 const {useAgenda}=loadTsModule('apps/web/src/features/agenda/calendar/useAgenda.ts');function Harness(){const [day,setDay]=React.useState('2026-11-05');return React.createElement('output',{setDay,state:useAgenda(api,{startDate:day,endDateExclusive:'2026-11-10',timeZone:'UTC'},true,day)});}
 const view=hookView(Harness,{});try{await view.flush();view.tree.props.setDay('2026-11-07');await view.flush();assert.ok(oldSignal.aborted);pending.resolve({items:[{id:'old-private'}],nextCursor:null});await view.flush();assert.deepEqual(view.tree.props.state.afterDay.items,[{id:'new'}]);}finally{pending.resolve({items:[],nextCursor:null});view.close();globalThis.window=previous;}
});
