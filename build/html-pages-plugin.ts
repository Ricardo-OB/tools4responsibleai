import { readFileSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';
import spanish from '../src/i18n/pages-es.ts';
import { translateHtml } from './i18n.ts';

const ROOT = resolve('.');
const PARTIALS_DIR = resolve('src/partials');
const DICTIONARY = resolve('src/i18n/pages-es.ts');
const INCLUDE = /<!--\s*@include\s+([\w-]+)\s*-->/g;
const SOURCE = /<!--\s*@source\s+([\w./-]+)\s*-->/;

/** Address of the published site, for canonical links and alternates. */
export const SITE = 'https://ricardo-ob.github.io/tools4responsibleai/';

/** Path of each page inside a language folder. */
const PAGE_PATH: Readonly<Record<string, string>> = { index: '', 'all-tools': 'all-tools.html', about: 'about.html' };

interface PageContext {
  page: string;
  lang: 'en' | 'es';
}

function placeholders({ page, lang }: PageContext): Record<string, string> {
  const path = PAGE_PATH[page] ?? `${page}.html`;
  const here = (target: 'en' | 'es') => {
    if (target === lang) return path || './';
    return lang === 'en' ? `es/${path}` : `../${path}`;
  };
  return {
    lang,
    root: lang === 'es' ? '../' : '',
    'href.en': here('en'),
    'href.es': here('es'),
    url: `${SITE}${lang === 'es' ? 'es/' : ''}${path}`,
    'url.en': `${SITE}${path}`,
    'url.es': `${SITE}es/${path}`,
    ogLocale: lang === 'es' ? 'es_LA' : 'en_US',
    ogLocaleAlternate: lang === 'es' ? 'en_US' : 'es_LA',
  };
}

/**
 * Builds the pages of both languages from the same HTML:
 *
 * - `<!-- @include name -->` inserts `src/partials/name.html` (header, footer);
 * - the Spanish pages in `es/` only contain `<!-- @source ../page.html -->` and
 *   get the English page with its marked texts translated (see build/i18n.ts);
 * - `{{name}}` placeholders are filled per page and language (relative root,
 *   language switcher, canonical and alternate URLs);
 * - the current page is marked in the navigation and in the language switcher.
 */
export function htmlPagesPlugin(): Plugin {
  return {
    name: 'html-pages',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const file = context.filename;
        const lang = relative(ROOT, file).startsWith('es/') ? 'es' : 'en';
        const page = basename(file, '.html');
        const source = SOURCE.exec(html);
        let output = source ? readFileSync(resolve(dirname(file), source[1]!), 'utf8') : html;
        output = output.replace(INCLUDE, (_match, name: string) =>
          readFileSync(resolve(PARTIALS_DIR, `${name}.html`), 'utf8'),
        );
        output = translateHtml(output, lang === 'es' ? spanish : null);
        const values = placeholders({ page, lang });
        output = output.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, name: string) => values[name] ?? match);
        return output
          .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
          .replaceAll(`data-nav="${page}"`, `data-nav="${page}" aria-current="page"`)
          .replaceAll(`data-lang-link="${lang}"`, `data-lang-link="${lang}" aria-current="true"`);
      },
    },
    configureServer(server) {
      server.watcher.add([PARTIALS_DIR, DICTIONARY]);
      server.watcher.on('change', (file) => {
        if (file.startsWith(PARTIALS_DIR) || file === DICTIONARY) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
