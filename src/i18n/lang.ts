/**
 * Language of the page. The Spanish pages are generated at build time with
 * <html lang="es">; scripts read it once. In Node (tests and the build) it is
 * English, the language of the data.
 */
export const LANGS = ['en', 'es'] as const;
export type Lang = (typeof LANGS)[number];

export const lang: Lang =
  typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('es') ? 'es' : 'en';

export type Localized = Readonly<Record<Lang, string>>;

export const pick = (text: Localized): string => text[lang];

/** Locale for numbers and sorting. */
export const locale = lang === 'es' ? 'es' : 'en';
