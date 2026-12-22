// Corte 10, parte 10g (DO-2, como D7): el color de la materia llega a la hoja FoxMind desde la portada del aula
// o de la carpeta de Mi estudio. Sin red ni proveedores: funciones puras, la traza del PDF y el código fuente.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createFoxMindPdf } from '../apps/shared-ui/foxmind-pdf.ts';
import { COVER_COLORS, contrastRatio, coverSubjectColor, sheetSubjectInk } from '../apps/shared-ui/subject-color.ts';
import { foxMindPalette } from '../src/core/domain/documents/foxmind-docx.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const source = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const asset = name => new Uint8Array(readFileSync(new URL(`../apps/web/public/foxmind/${name}`, import.meta.url)));
const assets = () => ({
  nunitoRegular: asset('nunito-regular.woff'), nunitoHeavy: asset('nunito-extrabold.woff'),
  literataRegular: asset('literata-regular.woff'), literataSemibold: asset('literata-semibold.woff'),
  literataItalic: asset('literata-italic.woff'),
});
const hue = hex => {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

test('the cover gives the subject color, with the same equivalences as the classroom header', () => {
  const { colorAula } = loadTsModule('apps/web/src/features/classrooms/workspace/cabecera-aula.ts');
  for (const key of [...Object.keys(COVER_COLORS), 'create', 'discover', 'explore', 'desconocida', undefined]) {
    assert.equal(coverSubjectColor(key), colorAula(key).fondo, String(key));
  }
});

test('on the sheet every cover color reads on white without changing its hue, and pine stays as is', () => {
  for (const [key, color] of Object.entries(COVER_COLORS)) {
    const ink = sheetSubjectInk(color, foxMindPalette.pine);
    assert.ok(contrastRatio(ink, '#ffffff') >= 4.5, `${key}: ${ink}`);
    assert.ok(Math.abs(hue(ink) - hue(color)) < 3, `${key}: mismo tono`);
    if (contrastRatio(color, '#ffffff') >= 4.5) assert.equal(ink, color.toLowerCase(), `${key}: ya se leía`);
  }
  assert.equal(sheetSubjectInk(foxMindPalette.pine, foxMindPalette.pine), foxMindPalette.pine.toLowerCase());
  assert.equal(sheetSubjectInk(undefined, foxMindPalette.pine), foxMindPalette.pine);
  assert.equal(sheetSubjectInk('rojo', foxMindPalette.pine), foxMindPalette.pine);
});

test('the PDF writes the subject in the darkened color, and pine without a subject', async () => {
  const document = { title: 'Fotosíntesis', dek: '', objectives: ['Explicar la fotosíntesis.'], checks: [], sources: [],
    sections: [{ heading: 'Idea', notes: [], blocks: [{ type: 'paragraph', text: 'Las plantas hacen **fotosíntesis** con la luz.' }] }] };
  const subjectOf = async meta => {
    const trace = [];
    await createFoxMindPdf(document, { kindLabel: 'Apunte', trail: ['Biología', 'Plantas'], ...meta }, assets(), trace);
    return trace.find(entry => entry.text === 'Biología').color;
  };
  assert.equal(await subjectOf({ subjectColor: COVER_COLORS.biology }), sheetSubjectInk(COVER_COLORS.biology, foxMindPalette.pine));
  assert.notEqual(await subjectOf({ subjectColor: COVER_COLORS.biology }), COVER_COLORS.biology);
  assert.equal(await subjectOf({}), foxMindPalette.pine);
});

test('the screens provide the color and the PDF downloads read it', () => {
  const { SubjectColorProvider, useSubjectColor } = loadTsModule('apps/shared-ui/subject-color-context.tsx');
  const Probe = () => createElement('i', null, useSubjectColor() ?? 'sin color');
  assert.equal(renderToStaticMarkup(createElement(SubjectColorProvider, { color: '#1D6B57' }, createElement(Probe))), '<i>#1D6B57</i>');
  assert.equal(renderToStaticMarkup(createElement(Probe)), '<i>sin color</i>');
  const downloads = source('apps/shared-ui/document-downloads.tsx');
  assert.equal(downloads.match(/useSubjectColor\(\)/gu)?.length, 2, 'DocumentDownloads y SheetPdfButton');
  assert.match(downloads, /\.\.\.\(subjectColor \? \{ subjectColor \} : \{\}\), \.\.\.meta/u, 'un color explícito del documento gana');
  assert.match(source('apps/shared-ui/typed-diagram-export.tsx'), /createDiagramPdfBytes\(diagram, subjectColor\)/u);
  assert.match(source('apps/web/src/screens/study-screen.tsx'), /<SubjectColorProvider color=\{coverSubjectColor\(detail\.folder\.bannerKey\)\}>/u);
  const foxy = source('apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx');
  assert.match(foxy, /chatContext\?\.kind === 'CLASSROOM' \? chatContext\.classroomId : undefined/u);
  assert.match(foxy, /<SubjectColorProvider color=\{roomId \? coverSubjectColor\(/u);
});
