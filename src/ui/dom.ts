/**
 * Tiny helpers to build DOM nodes. Text is always inserted as text nodes, never
 * as HTML, so values coming from the spreadsheet cannot inject markup.
 */

export type Child = Node | string | number | false | null | undefined;
type AttrValue = string | number | boolean | null | undefined;
type Handler = (event: Event) => void;
export type Attrs = Record<string, AttrValue | Handler>;

const SVG_NS = 'http://www.w3.org/2000/svg';

function apply(element: Element, attrs: Attrs | null | undefined, children: (Child | Child[])[]): void {
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (typeof value === 'function') {
      element.addEventListener(key.slice(2).toLowerCase(), value);
    } else {
      element.setAttribute(key, value === true ? '' : String(value));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    element.append(child instanceof Node ? child : String(child));
  }
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Attrs | null,
  ...children: (Child | Child[])[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  apply(element, attrs, children);
  return element;
}

export function s<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Attrs | null,
  ...children: (Child | Child[])[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  apply(element, attrs, children);
  return element;
}

export function $<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

export function $$<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return [...root.querySelectorAll<T>(selector)];
}

export const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let toastTimer: number | undefined;

/**
 * Short, polite status message, optionally with an action button. While a
 * modal dialog is open the rest of the page is inert, so the message is shown
 * (and announced) inside the dialog.
 */
export function toast(message: string, action?: HTMLElement): void {
  const host = document.querySelector<HTMLDialogElement>('dialog[open]') ?? document.body;
  let region = [...host.children].find((child): child is HTMLElement => child.classList.contains('toast'));
  const created = !region;
  if (!region) {
    document.querySelector('.toast')?.remove();
    region = h('div', { class: 'toast', role: 'status' });
    host.append(region);
  }
  // The region stays in the page; only its text changes, so screen readers announce it.
  const box = region;
  const show = () => box.replaceChildren(h('span', null, message), action ?? '');
  action?.addEventListener('click', () => box.replaceChildren());
  // A new live region needs a moment in the page before its text is announced.
  if (created) window.setTimeout(show, 60);
  else show();
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => box.replaceChildren(), action ? 5000 : 2800);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = h('textarea', { readonly: true, style: 'position:fixed;opacity:0' });
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

const svgCache = new Map<string, SVGElement>();

/** Builds an SVG element from trusted, static markup (icons shipped with the site). */
export function svgFromMarkup(markup: string, className?: string): SVGElement {
  let template = svgCache.get(markup);
  if (!template) {
    const holder = document.createElement('template');
    holder.innerHTML = markup.trim();
    template = holder.content.firstElementChild as SVGElement;
    svgCache.set(markup, template);
  }
  const element = template.cloneNode(true) as SVGElement;
  if (className) element.setAttribute('class', className);
  return element;
}
