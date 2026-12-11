import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadTsModule } from "../../../../../tests/helpers/load-ts-module.mjs";

// 5i: Mis aulas y el aula usan el menú del rediseño; la colección ya no monta el menú anterior.
test('classroom navigation exposes and opens Foxy AI for teachers but not students',()=>{
  const {itemsMenu}=loadTsModule('apps/web/src/application/navigation/menu-rediseno-datos.ts');
  for(const role of ['teacher','student']) {
    const link=itemsMenu(role,0).find(x=>x.href==='/foxy-ai');
    if(role==='teacher') assert.equal(link?.label,'Foxy AI'); else assert.equal(link,undefined);
  }
  const app=readFileSync('apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx','utf8');
  assert.match(app,/<ArmazonRediseno user=\{rediseno\.user\}/); assert.doesNotMatch(app,/AppNavbar/);
});

test('login continuation accepts only exact local Foxy route and rejects redirect variants',()=>{
  const {classroomDestination,classroomAuthHref}=({...loadTsModule("apps/web/src/application/clients/classroom-client.ts"),classroomDestination:loadTsModule('apps/web/src/application/navigation/destinations.ts').safeDestination,classroomAuthHref:loadTsModule('apps/web/src/application/navigation/destinations.ts').authHref,classroomHomeHref:loadTsModule('apps/web/src/application/navigation/destinations.ts').classroomHomeHref,classroomHomeDestination:loadTsModule('apps/web/src/application/navigation/destinations.ts').classroomHomeDestination});
  assert.equal(classroomDestination('/foxy-ai'),'/foxy-ai'); assert.equal(classroomAuthHref('sign-in','/foxy-ai'),'/sign-in?next=%2Ffoxy-ai');
  for(const unsafe of ['//evil.test/foxy-ai','https://evil.test/foxy-ai','/foxy-ai?next=https://evil.test','/foxy-ai/../account','/foxy-ai#x','/foxy-ai%2f..'])
    assert.equal(classroomDestination(unsafe),null,unsafe);
});

test('Foxy route exports its dedicated screen', async()=>{
  const {existsSync,readFileSync}=await import('node:fs');
  const page='apps/web/pages/foxy-ai/[[...conversacion]].tsx',screen="apps/web/src/screens/foxy-screen.tsx";
  assert.equal(existsSync(page),true);assert.equal(existsSync(screen),true);
  assert.match(readFileSync(page,'utf8'),/foxy-screen/u);
});
