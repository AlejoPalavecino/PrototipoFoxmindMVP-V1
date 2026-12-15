// Corte 12, partes 12a.1, 12a.2, 12b, 12c y 12d: la agenda nueva en la aplicación real, con cuentas sintéticas. Mes, Semana y Día a
// 390, 768 y 1280 px sin desborde horizontal para ambos roles; y el día completo, el detalle, el editor y la
// confirmación de eliminar a 390 px. Con la 12b, la API y la base migrada aceptan los tipos nuevos, la leyenda los nombra
// y un evento nuevo nace como Reunión (docente) o Estudio (estudiante). Con la 12c, el rojo se guarda como color propio y
// «Cambiar colores» pinta la leyenda con lo elegido, que sobrevive a recargar. Con la 12d, la API acepta las repeticiones nuevas
// y rechaza un inicio fuera del patrón, y «Personalizado» se arma desde el editor y se lee en el detalle. Las capturas quedan
// en la carpeta de evidencia del recorrido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { withJourney } from './p9-journey-helpers-current.mjs';
import { request } from './p9-journey-helpers.mjs';

const EVENTOS = [['Clase de Historia con un título bastante largo para probar', '09:00', '10:00', 'CLASS'],
  ['Entrega de práctico', '11:00', '12:00', 'ACTIVITY'], ['Parcial', '14:00', '15:00', 'EVALUATION'],
  ['Reunión de área', '16:00', '17:00', 'MEETING'], ['Repasar fracciones', '18:00', '19:00', 'STUDY']];

test('Agenda: Mes, Semana y Día no se desbordan a 390, 768 y 1280 px; día completo, detalle y editor entran a 390 px', { timeout: 300000 }, async () => {
  await withJourney('agenda-ancho', async ({ T, S, runtime, scratch }) => {
    const hoy = new Date().toISOString().slice(0, 10);
    for (const [rol, actor] of [['docente', T], ['estudiante', S]]) {
      for (const [title, inicio, fin, category] of EVENTOS) {
        const creado = await request(actor.page, 'PUT', `/agenda/events/${randomUUID()}`, { title, description: '', category,
          schedule: { kind: 'TIMED', timeZone: 'UTC', startLocal: `${hoy}T${inicio}`, endLocal: `${hoy}T${fin}` }, repeat: { kind: 'NONE' } });
        assert.equal(creado.status, 201, `${rol}: ${title}`);
      }
      const page = actor.page;
      // Semana no tiene dirección propia: se elige con su pestaña.
      for (const [vista, direccion] of [['mes', ''], ['semana', ''], ['dia', `?date=${hoy}&view=day`]]) {
        for (const ancho of [390, 768, 1280]) {
          await page.setViewportSize({ width: ancho, height: 900 });
          await page.goto(`${runtime.origin}/agenda${direccion}`);
          if (vista === 'semana') await page.getByRole('tab', { name: 'Semana', exact: true }).click();
          await page.getByRole('heading', { name: 'Agenda', exact: true }).waitFor();
          await page.getByRole('heading', { name: 'Lo que viene', exact: true }).waitFor();
          await page.locator('.fmr-ag-lado').getByText('Parcial', { exact: true }).waitFor();
          await page.evaluate(() => document.fonts.ready);
          const desborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          assert.ok(desborde <= 0, `${rol} · ${vista} · ${ancho} px: ${desborde} px de desborde`);
          await page.screenshot({ path: join(scratch, `agenda-${rol}-${vista}-${ancho}.png`), fullPage: true });
        }
      }
      await page.setViewportSize({ width: 390, height: 900 });
      await page.goto(`${runtime.origin}/agenda`);
      await page.locator(`.fmr-ag-celda[data-dia="${hoy}"]`).click();
      const dia = page.getByRole('dialog');
      await dia.getByText('Parcial', { exact: true }).waitFor();
      await dia.getByRole('button', { name: 'Crear evento este día', exact: true }).waitFor();
      await page.waitForTimeout(400); // el diálogo entra con una animación de 0,24 s
      const [contenido, visible] = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); return [d.scrollWidth, d.clientWidth]; });
      assert.ok(contenido <= visible, `${rol}: el diálogo del día se desborda (${contenido} > ${visible})`);
      await page.screenshot({ path: join(scratch, `agenda-${rol}-dia-completo-390.png`) });

      // 12a.2: el detalle, la confirmación de eliminar y el editor, a 390 px y sin el tema anterior.
      const entra = async (nombre, captura) => {
        const dialogo = page.getByRole('dialog', { name: nombre, exact: true });
        await dialogo.waitFor();
        await page.waitForTimeout(400);
        const [ancho, visible] = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); return [d.scrollWidth, d.clientWidth]; });
        assert.ok(ancho <= visible, `${rol}: «${nombre}» se desborda (${ancho} > ${visible})`);
        assert.equal(await page.locator('#agenda-main, .fmr-ag-isla').count(), 0, 'sin la isla del tema anterior');
        await page.screenshot({ path: join(scratch, `agenda-${rol}-${captura}-390.png`) });
        return dialogo;
      };
      await dia.getByRole('button', { name: 'Ver Parcial', exact: true }).click();
      const detalle = await entra('Tu evento', 'detalle');
      await detalle.getByText('Sólo lo ves vos', { exact: false }).waitFor();
      await detalle.getByRole('button', { name: 'Eliminar', exact: true }).click();
      const confirmar = await entra('¿Eliminar este evento?', 'eliminar');
      await confirmar.getByRole('button', { name: 'Conservar evento', exact: true }).click();
      await page.getByRole('dialog', { name: 'Tu evento', exact: true }).getByRole('button', { name: 'Editar evento', exact: true }).click();
      const editor = await entra('Editar evento', 'editor');
      await editor.getByLabel('Título', { exact: true }).fill('Parcial de Biología');
      await editor.getByRole('button', { name: 'Cancelar', exact: true }).click();
      const descarte = await entra('¿Descartás los cambios?', 'descartar');
      await descarte.getByRole('button', { name: 'Seguir editando', exact: true }).click();
      assert.equal(await page.getByRole('dialog', { name: 'Editar evento', exact: true }).getByLabel('Título', { exact: true }).inputValue(), 'Parcial de Biología');

      // 12b: la leyenda nombra los tipos y «Crear evento» propone el tipo del rol, con el color de ese tipo.
      await page.goto(`${runtime.origin}/agenda`);
      await page.locator('.fmr-ag-leyenda li', { hasText: 'Cierre de actividad' }).waitFor();
      const leyenda = (await page.locator('.fmr-ag-leyenda li').allInnerTexts()).map(texto => texto.trim());
      for (const tipo of ['Reunión', 'Tarea', 'Evaluación', 'Estudio', 'Recordatorio', 'Otro', 'Cierre de actividad']) assert.ok(leyenda.includes(tipo), `${rol}: ${tipo} en ${leyenda}`);
      await page.getByRole('button', { name: 'Crear evento', exact: true }).first().click();
      const nuevo = await entra('Crear evento', 'crear');
      assert.equal(await nuevo.locator('input[type="hidden"][name="category"]').inputValue(), rol === 'docente' ? 'MEETING' : 'STUDY');
      assert.equal(await nuevo.getByRole('radio', { name: 'Automático', exact: true }).isChecked(), true);
      await nuevo.getByLabel('Título', { exact: true }).fill(`Evento nuevo de ${rol}`);
      await nuevo.getByRole('button', { name: 'Crear evento', exact: true }).click();
      await page.getByRole('region', { name: 'Avisos' }).getByText('Evento creado.', { exact: true }).waitFor(); // aviso común, arriba a la derecha
      await page.screenshot({ path: join(scratch, `agenda-${rol}-creado-390.png`) });

      // 12c: la API real y la base migrada aceptan el rojo; «Tipos y colores» guarda en el navegador.
      const valido = await request(page, 'PUT', `/agenda/events/${randomUUID()}`, { title: 'Recuperatorio', description: '', category: 'OTHER', color: 'RED',
        schedule: { kind: 'TIMED', timeZone: 'UTC', startLocal: `${hoy}T20:00`, endLocal: `${hoy}T21:00` }, repeat: { kind: 'NONE' } });
      assert.equal(valido.status, 201, `${rol}: el rojo como color propio`);
      const punto = nombre => page.locator('.fmr-ag-leyenda li', { hasText: nombre }).locator('i');
      assert.match(await punto('Reunión').getAttribute('class'), /fmr-ag-violeta/);
      await page.getByRole('button', { name: 'Cambiar colores', exact: true }).click();
      const colores = await entra('Tipos y colores', 'colores');
      await colores.getByRole('group', { name: /^Reunión/ }).getByRole('radio', { name: 'Rojo', exact: true }).check();
      await colores.getByRole('group', { name: /^Reunión/ }).getByText('Color cambiado', { exact: true }).waitFor();
      await colores.getByRole('button', { name: 'Listo', exact: true }).click();
      await page.getByRole('dialog', { name: 'Tipos y colores', exact: true }).waitFor({ state: 'detached' });
      assert.match(await punto('Reunión').getAttribute('class'), /fmr-ag-rojo/);
      await page.reload();
      await page.locator('.fmr-ag-leyenda li', { hasText: 'Cierre de actividad' }).waitFor();
      // Lo guardado se lee después del primer dibujo, que usa los originales como el servidor.
      await page.waitForFunction(() => [...document.querySelectorAll('.fmr-ag-leyenda li')].find(li => li.textContent.trim() === 'Reunión')
        ?.querySelector('i')?.className.includes('fmr-ag-rojo'));
      await page.getByRole('button', { name: 'Cambiar colores', exact: true }).click();
      const otra = page.getByRole('dialog', { name: 'Tipos y colores', exact: true });
      await otra.getByRole('button', { name: 'Volver a los colores originales', exact: true }).click();
      await otra.getByRole('button', { name: 'Listo', exact: true }).click();
      assert.match(await punto('Reunión').getAttribute('class'), /fmr-ag-violeta/);

      // 12d: la API real y la base migrada aceptan las repeticiones nuevas; «Personalizado» se arma desde el editor.
      // El lunes 1 de marzo de 2027 es fijo para que el día de la semana no dependa de la fecha de la corrida.
      const serie = (repeat, inicio = '2027-03-01') => request(page, 'PUT', `/agenda/events/${randomUUID()}`, { title: 'Serie', description: '',
        category: 'OTHER', schedule: { kind: 'ALL_DAY', startDate: inicio, endDateExclusive: `${inicio.slice(0, 8)}${String(Number(inicio.slice(8)) + 1).padStart(2, '0')}` }, repeat });
      for (const [repeat, inicio, estado] of [
        [{ kind: 'WEEKDAYS', untilDate: '2027-03-12' }, '2027-03-01', 201], [{ kind: 'WEEKDAYS', untilDate: '2027-03-12' }, '2027-03-06', 400],
        [{ kind: 'MONTHLY_WEEKDAY', untilDate: '2027-12-31' }, '2027-03-01', 201],
        [{ kind: 'CUSTOM', untilDate: '2027-03-12', weekdays: [1, 3] }, '2027-03-01', 201],
        [{ kind: 'CUSTOM', untilDate: '2027-03-12', weekdays: [3] }, '2027-03-01', 400],
      ]) assert.equal((await serie(repeat, inicio)).status, estado, `${rol}: ${repeat.kind} desde el ${inicio}`);
      await page.getByRole('button', { name: 'Crear evento', exact: true }).first().click();
      const taller = page.getByRole('dialog', { name: 'Crear evento', exact: true });
      await taller.getByLabel('Título', { exact: true }).fill(`Taller de ${rol}`);
      await taller.getByLabel('Fecha', { exact: true }).fill('2027-03-01');
      await taller.getByRole('combobox', { name: 'Repetición', exact: true }).click();
      await taller.getByRole('option', { name: 'Personalizado: elegís los días', exact: true }).click();
      const dias = taller.getByRole('group', { name: 'Qué días', exact: true });
      assert.equal(await dias.getByRole('button', { name: 'Lunes', exact: true }).getAttribute('aria-pressed'), 'true');
      assert.equal(await dias.getByRole('button', { name: 'Lunes', exact: true }).isDisabled(), true);
      await dias.getByRole('button', { name: 'Miércoles', exact: true }).click();
      assert.equal(await dias.getByRole('button', { name: 'Miércoles', exact: true }).getAttribute('aria-pressed'), 'true');
      await taller.getByLabel('Repetir hasta (incluido)', { exact: true }).fill('2027-03-10');
      await taller.getByText('4 fechas', { exact: true }).waitFor();
      await dias.scrollIntoViewIfNeeded();
      await entra('Crear evento', 'repeticion');
      await taller.getByRole('button', { name: 'Crear evento', exact: true }).click();
      await page.getByRole('region', { name: 'Avisos' }).getByText('Evento creado.', { exact: true }).waitFor(); // aviso común, arriba a la derecha
      await page.goto(`${runtime.origin}/agenda?date=2027-03-08`);
      await page.locator('.fmr-ag-celda[data-dia="2027-03-08"]').click();
      await page.getByRole('dialog').getByRole('button', { name: `Ver Taller de ${rol}`, exact: true }).click();
      const repetido = await entra('Tu evento', 'detalle-serie');
      await repetido.getByText(/Los lunes y miércoles, hasta el miércoles,? 10 de marzo/).waitFor();

      // H9: guardar sobre una serie pregunta con un diálogo propio (no el del navegador). Escape cierra sólo la pregunta,
      // el editor conserva lo escrito y el foco queda adentro; «Continuar» escribe.
      let dialogoNativo = 0;
      page.on('dialog', async nativo => { dialogoNativo++; await nativo.dismiss(); });
      await repetido.getByRole('button', { name: 'Editar evento', exact: true }).click();
      await page.getByRole('dialog', { name: 'Editar evento recurrente', exact: true }).getByRole('button', { name: 'Toda la serie', exact: true }).click();
      const serieEditor = await entra('Editar evento', 'editar-serie');
      await serieEditor.getByLabel('Título', { exact: true }).fill(`Taller largo de ${rol}`);
      await serieEditor.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
      const pregunta = await entra('¿Querés continuar?', 'confirmar-serie');
      await pregunta.getByText('Guardar estos cambios afecta toda la serie, incluidas las fechas pasadas. ¿Continuar?', { exact: true }).waitFor();
      await page.keyboard.press('Escape');
      await pregunta.waitFor({ state: 'detached' });
      assert.equal(await page.getByRole('dialog', { name: 'Editar evento', exact: true }).getByLabel('Título', { exact: true }).inputValue(), `Taller largo de ${rol}`);
      assert.equal(await page.evaluate(() => !!document.activeElement?.closest('dialog[aria-labelledby]')), true, 'el foco sigue dentro del editor');
      await serieEditor.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
      await (await entra('¿Querés continuar?', 'confirmar-serie-2')).getByRole('button', { name: 'Continuar', exact: true }).click();
      await page.getByRole('region', { name: 'Avisos' }).getByText(/guardado|actualizado/i).first().waitFor();
      assert.equal(dialogoNativo, 0, 'ningún diálogo nativo del navegador');
    }
  });
});
