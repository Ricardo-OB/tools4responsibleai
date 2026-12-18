import { normalise } from '../state/filters.ts';
import { h } from './dom.ts';

/**
 * Splits `text` around the words of a search, which are wrapped in <mark>.
 * The match ignores case and accents, like the search itself; IDs are not
 * highlighted.
 */
export function highlight(text: string, query: string): (string | HTMLElement)[] {
  const words = normalise(query.trim())
    .split(/\s+/)
    .filter((word) => word.length > 1 && !/^#?\d+$/.test(word));
  if (words.length === 0) return [text];

  // Fold the text one code unit at a time, remembering where each folded character came from.
  let folded = '';
  const origin: number[] = [];
  for (let index = 0; index < text.length; index++) {
    for (const char of normalise(text[index]!)) {
      folded += char;
      origin.push(index);
    }
  }

  const ranges: [number, number][] = [];
  for (const word of words) {
    for (let at = folded.indexOf(word); at !== -1; at = folded.indexOf(word, at + word.length)) {
      ranges.push([origin[at]!, origin[at + word.length - 1]! + 1]);
    }
  }
  if (ranges.length === 0) return [text];
  ranges.sort((a, b) => a[0] - b[0]);

  const parts: (string | HTMLElement)[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (end <= cursor) continue;
    const from = Math.max(start, cursor);
    if (from > cursor) parts.push(text.slice(cursor, from));
    parts.push(h('mark', null, text.slice(from, end)));
    cursor = end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}
