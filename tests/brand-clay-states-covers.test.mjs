import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';

// Estados y portadas clay (guía de marca v0.3, sección 4). Las rutas y tamaños son los del
// catálogo (apps/shared-ui/raster-catalog.ts), así que ningún consumidor cambia. La versión plana
// anterior usaba utilería y fondos lila; la paleta de marca no tiene violeta.
const ROOT = 'apps/web/public/foxmind-3d';
const STATES = ['empty', 'success', 'unavailable'];
const COVERS = ['literature', 'math', 'biology', 'society', 'science', 'creative', 'general'];
const STATE_SIZES = { '': 640, '-320': 320, '-160': 160 };
const COVER_SIZES = { '': [1200, 800], '-640': [640, 427], '-320': [320, 213] };

// Fracción de píxeles visibles en la franja violeta/lila (tono 250°–320°, con algo de saturación).
export async function lilacShare(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let visible = 0, lilac = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] < 128) continue;
    visible++;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]].map(v => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    if (delta < 0.08 || max === 0 || delta / max < 0.15) continue;
    let hue = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
    if (hue >= 250 && hue <= 320) lilac++;
  }
  return lilac / visible;
}

test('estados clay: tres tamaños cuadrados con fondo transparente', async () => {
  for (const name of STATES) for (const [suffix, size] of Object.entries(STATE_SIZES)) {
    const file = `${ROOT}/states/${name}${suffix}.webp`;
    const meta = await sharp(file).metadata();
    assert.deepEqual([meta.width, meta.height], [size, size], file);
    assert.equal(meta.hasAlpha, true, `${file} tiene canal alfa`);
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const [x, y] of [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]])
      assert.equal(data[(y * info.width + x) * 4 + 3], 0, `${file} es transparente en la esquina ${x},${y}`);
  }
});

test('portadas clay: tres tamaños 3:2 sin canal alfa', async () => {
  for (const name of COVERS) for (const [suffix, [width, height]] of Object.entries(COVER_SIZES)) {
    const file = `${ROOT}/covers/${name}${suffix}.webp`;
    const meta = await sharp(file).metadata();
    assert.deepEqual([meta.width, meta.height], [width, height], file);
    assert.equal(meta.hasAlpha, false, `${file} es opaca`);
  }
});

test('estados y portadas: sin el lila de la ilustración plana anterior', async () => {
  for (const file of [...STATES.map(name => `${ROOT}/states/${name}-320.webp`), ...COVERS.map(name => `${ROOT}/covers/${name}-320.webp`)]) {
    const share = await lilacShare(file);
    assert.ok(share < 0.01, `${file}: ${(share * 100).toFixed(1)} % de lila`);
  }
});
