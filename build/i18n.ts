import { parse, type DefaultTreeAdapterMap } from 'parse5';

type ParseNode = DefaultTreeAdapterMap['node'];
type ParseElement = DefaultTreeAdapterMap['element'];

/**
 * Static texts are written in English in the HTML and marked for translation:
 *
 * - `data-i18n="key"` replaces the content of the element (HTML allowed);
 * - `data-i18n-attr="attribute:key attribute:key"` replaces attribute values.
 *
 * The marks are removed from the output. Elements marked with `data-i18n`
 * cannot contain other marked elements.
 */
export type Dictionary = Readonly<Record<string, string>>;

interface Edit {
  start: number;
  end: number;
  text: string;
}

const isElement = (node: ParseNode): node is ParseElement => 'tagName' in node;

const escapeAttribute = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function attribute(element: ParseElement, name: string): string | undefined {
  return element.attrs.find((item) => item.name === name)?.value;
}

function attributePairs(spec: string): [string, string][] {
  return spec
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((pair) => {
      const [name, key] = pair.split(':');
      if (!name || !key) throw new Error(`Invalid data-i18n-attr pair "${pair}"`);
      return [name, key];
    });
}

function walk(
  node: ParseNode,
  visit: (element: ParseElement, translatedAncestor: string | null) => void,
  inside: string | null = null,
): void {
  let marked = inside;
  if (isElement(node)) {
    visit(node, inside);
    marked = attribute(node, 'data-i18n') ?? inside;
  }
  if ('childNodes' in node) for (const child of node.childNodes) walk(child, visit, marked);
}

/** Every translation key used by a page. */
export function translationKeys(html: string): string[] {
  const keys: string[] = [];
  walk(parse(html, { scriptingEnabled: false }), (element) => {
    const key = attribute(element, 'data-i18n');
    if (key) keys.push(key);
    const spec = attribute(element, 'data-i18n-attr');
    if (spec) keys.push(...attributePairs(spec).map(([, name]) => name));
  });
  return keys;
}

/**
 * Applies `dictionary` to the marked texts (or keeps the English ones when it
 * is null) and removes the marks. Only the marked ranges change: the rest of
 * the document is kept byte for byte.
 */
export function translateHtml(html: string, dictionary: Dictionary | null): string {
  // Scripting off: the content of <noscript> is parsed as HTML, so it can be translated.
  const document = parse(html, { sourceCodeLocationInfo: true, scriptingEnabled: false });
  const edits: Edit[] = [];
  const missing: string[] = [];
  const translate = (key: string) => {
    const text = dictionary?.[key];
    if (dictionary && text === undefined) missing.push(key);
    return text;
  };
  // Removes a mark with the white space before it, so no blank line is left.
  const remove = (start: number, end: number) => {
    let from = start;
    while (from > 0 && /\s/.test(html[from - 1]!)) from--;
    edits.push({ start: from, end, text: '' });
  };

  walk(document, (element, translatedAncestor) => {
    const location = element.sourceCodeLocation;
    if (!location) return;
    const key = attribute(element, 'data-i18n');
    const spec = attribute(element, 'data-i18n-attr');

    if (key) {
      if (translatedAncestor) throw new Error(`data-i18n="${key}" is inside data-i18n="${translatedAncestor}"`);
      const text = translate(key);
      if (text !== undefined) {
        if (!location.startTag || !location.endTag) {
          throw new Error(`data-i18n="${key}" is on an element without content`);
        }
        edits.push({ start: location.startTag.endOffset, end: location.endTag.startOffset, text });
      }
      const mark = location.attrs?.['data-i18n'];
      if (mark) remove(mark.startOffset, mark.endOffset);
    }

    if (spec) {
      for (const [name, attributeKey] of attributePairs(spec)) {
        const text = translate(attributeKey);
        const range = location.attrs?.[name];
        if (!range) throw new Error(`data-i18n-attr names "${name}", which <${element.tagName}> does not have`);
        if (text !== undefined) {
          edits.push({ start: range.startOffset, end: range.endOffset, text: `${name}="${escapeAttribute(text)}"` });
        }
      }
      const mark = location.attrs?.['data-i18n-attr'];
      if (mark) remove(mark.startOffset, mark.endOffset);
    }
  });

  if (missing.length > 0) throw new Error(`Missing translations: ${[...new Set(missing)].join(', ')}`);

  edits.sort((a, b) => b.start - a.start);
  let output = html;
  let limit = Infinity;
  for (const edit of edits) {
    if (edit.end > limit) throw new Error('Overlapping translation marks');
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.end);
    limit = edit.start;
  }
  return output;
}
