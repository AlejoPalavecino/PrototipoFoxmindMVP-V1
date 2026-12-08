import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const helper = () => loadTsModule('apps/web/src/features/home/model/home-presentation.ts');
const names = ['pending', 'review', 'feedback', 'agenda', 'queries', 'materials', 'classrooms'];
const empty = { status: 'ready', items: [], totalItems: null, nextCursor: null };

test('Home greeting follows the response display zone across UTC midnight', () => {
  const { homeGreetingDate } = helper();
  const value = homeGreetingDate('2026-10-26T01:30:00.000Z', 'America/Argentina/Buenos_Aires');
  assert.match(value.toLowerCase(), /domingo/);
  assert.match(value, /25/);
  assert.match(value.toLowerCase(), /octubre/);
});
