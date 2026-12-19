import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { translateHtml, translationKeys } from '../../build/i18n.ts';
import spanish from '../../src/i18n/pages-es.ts';
import { catalogues } from '../../src/i18n/ui.ts';

const SOURCES = ['index.html', 'all-tools.html', 'about.html', 'src/partials/header.html', 'src/partials/footer.html'];
const read = (file: string) => readFileSync(file, 'utf8');

describe('static texts', () => {
  const used = new Set(SOURCES.flatMap((file) => translationKeys(read(file))));

  it('translates every marked text and has no unused translation', () => {
    const missing = [...used].filter((key) => !(key in spanish));
    const unused = Object.keys(spanish).filter((key) => !used.has(key));
    expect(missing).toEqual([]);
    expect(unused).toEqual([]);
  });

  it('replaces marked contents and attributes and removes the marks', () => {
    const html = '<p data-i18n="a">Hello <b>world</b></p><input placeholder="Name" data-i18n-attr="placeholder:b" />';
    const dictionary = { a: 'Hola <b>mundo</b>', b: 'Nombre “x”' };
    expect(translateHtml(html, dictionary)).toBe('<p>Hola <b>mundo</b></p><input placeholder="Nombre “x”" />');
    expect(translateHtml(html, null)).toBe('<p>Hello <b>world</b></p><input placeholder="Name" />');
  });

  it('refuses nested marks and missing translations', () => {
    expect(() => translateHtml('<p data-i18n="a"><span data-i18n="b">x</span></p>', { a: '', b: '' })).toThrow(
      /inside/,
    );
    expect(() => translateHtml('<p data-i18n="a">x</p>', {})).toThrow(/Missing translations: a/);
  });

  it('builds the Spanish pages without leaving marks or English placeholders', () => {
    for (const file of ['index.html', 'all-tools.html', 'about.html']) {
      const output = translateHtml(read(file), spanish);
      expect(output).not.toMatch(/data-i18n/);
    }
  });
});

describe('texts of the scripts', () => {
  it('uses the same placeholders in English and Spanish', () => {
    const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const [key, english] of Object.entries(catalogues.en)) {
      expect(names(catalogues.es[key as keyof typeof catalogues.en]), key).toEqual(names(english));
    }
  });
});
