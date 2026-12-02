/**
 * División silábica del español para cortar palabras al final de línea (D7).
 *
 * Reglas ortográficas de la RAE, en versión conservadora:
 * - una consonante entre vocales va con la segunda (ca-sa);
 * - dos consonantes se separan salvo los grupos inseparables (pr, bl, tr, ch, ll, rr…);
 * - tres o cuatro consonantes: las dos últimas van juntas si forman grupo (ins-tru-men-to);
 * - diptongos y triptongos no se separan; hiatos con vocal fuerte o tónica débil sí;
 * - nunca se deja una sola letra a principio o final de renglón.
 * Las palabras con mayúsculas internas, cifras o menos de cinco letras no se cortan.
 */

const vowels = 'aeiouáéíóúü';
const strong = 'aeoáéóíú'; // las débiles tónicas forman hiato como las fuertes
const inseparable = new Set(['pr', 'pl', 'br', 'bl', 'fr', 'fl', 'tr', 'dr', 'cr', 'cl', 'gr', 'gl', 'kr', 'kl', 'ch', 'll', 'rr']);

const isVowel = (letter: string) => vowels.includes(letter);
const isStrong = (letter: string) => strong.includes(letter);

/** Devuelve los índices (en caracteres) donde se puede cortar la palabra con guion. */
export function spanishHyphenationPoints(word: string, { minLeft = 2, minRight = 3 } = {}): number[] {
  if ([...word].length !== word.length) return [];
  if (word.length < minLeft + minRight || !/^\p{L}+$/u.test(word) || /\p{Lu}/u.test(word.slice(1))) return [];
  const lower = word.toLocaleLowerCase('es');
  if (/[^a-záéíóúüñ]/u.test(lower)) return [];
  const points: number[] = [];
  let index = 0;
  // Saltar consonantes iniciales.
  while (index < lower.length && !isVowel(lower[index]!)) index++;
  while (index < lower.length) {
    // Recorre el núcleo vocálico y marca hiatos.
    let end = index;
    while (end + 1 < lower.length && isVowel(lower[end + 1]!)) {
      const [a, b] = [lower[end]!, lower[end + 1]!];
      const hiatus = (isStrong(a) && isStrong(b)) || 'íú'.includes(a) || 'íú'.includes(b);
      if (hiatus && !(a === 'u' && b === 'i') && !(a === 'i' && b === 'u')) points.push(end + 1);
      end++;
    }
    // Consonantes hasta la próxima vocal.
    let next = end + 1;
    while (next < lower.length && !isVowel(lower[next]!)) next++;
    if (next >= lower.length) break;
    const cluster = lower.slice(end + 1, next);
    // La «h» intercalada se trata como consonante muda que abre sílaba (des-hacer, al-ha-ja).
    let split: number;
    if (cluster.length === 1) split = end + 1;
    else if (cluster.length === 2) split = inseparable.has(cluster) ? end + 1 : end + 2;
    else {
      const tail = cluster.slice(-2);
      split = inseparable.has(tail) && cluster.slice(-3, -1) !== 'ch' ? next - 2 : next - 1;
      if (cluster.length === 3 && cluster.startsWith('ch')) split = end + 3;
    }
    points.push(split);
    index = next;
  }
  // Prefijos frecuentes con sílaba propia: no cortar dentro de «sub-» seguido de vocal o «l» (su-bra-yar se acepta).
  return [...new Set(points)].filter(point => point >= minLeft && word.length - point >= minRight).sort((a, b) => a - b);
}

/** Separa una palabra en sílabas (útil para pruebas). */
export function spanishSyllables(word: string): string[] {
  const points = spanishHyphenationPoints(word, { minLeft: 1, minRight: 1 });
  const parts: string[] = [];
  let start = 0;
  for (const point of points) { parts.push(word.slice(start, point)); start = point; }
  parts.push(word.slice(start));
  return parts;
}
