import type { Tool } from '../data/tools.ts';
import { t } from '../i18n/ui.ts';
import { renderToolCard } from './card.ts';
import { $, h, prefersReducedMotion, toast } from './dom.ts';

export interface PinBoard {
  /** Pins the tool, or unpins it when it is already pinned. */
  toggle(tool: Tool): void;
  pin(tool: Tool, options?: { quiet?: boolean }): void;
  unpin(id: number): void;
  has(id: number): boolean;
  readonly ids: readonly number[];
  readonly max: number;
}

interface Options {
  max?: number;
  onChange: (ids: readonly number[]) => void;
}

const isVisible = (element: Element) => {
  const rect = element.getBoundingClientRect();
  return rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0;
};

/**
 * Up to four tool cards side by side under the diagram, as on the original
 * site: pinning a fifth one unpins the oldest. When nothing is pinned the board
 * shows how to use it.
 */
export function createPinBoard(root: HTMLElement, { max = 4, onChange }: Options): PinBoard {
  const cardsBox = $('[data-pins-cards]', root);
  const count = $('[data-pins-count]', root);
  const empty = $('[data-pins-empty]', root);
  const clear = $<HTMLButtonElement>('[data-pins-clear]', root);
  const cards = new Map<number, HTMLElement>();

  function changed(notify = true): void {
    root.classList.toggle('is-empty', cards.size === 0);
    empty.hidden = cards.size > 0;
    clear.hidden = cards.size === 0;
    count.textContent = t('pins.count', { n: cards.size, max });
    if (notify) onChange([...cards.keys()]);
  }

  function unpin(id: number): void {
    const card = cards.get(id);
    if (!card) return;
    const order = [...cards.keys()];
    const index = order.indexOf(id);
    const hadFocus = card.contains(document.activeElement);
    card.remove();
    cards.delete(id);
    changed();
    if (hadFocus) {
      const neighbour = cards.get(order[index + 1] ?? order[index - 1] ?? -1);
      (
        neighbour?.querySelector<HTMLElement>('.tool-card__close') ?? root.querySelector<HTMLElement>('h2, h3')
      )?.focus();
    }
  }

  function pin(tool: Tool, { quiet = false } = {}): void {
    const existing = cards.get(tool.id);
    if (existing) {
      existing.classList.remove('is-flash');
      void existing.offsetWidth;
      existing.classList.add('is-flash');
      return;
    }
    let note = '';
    if (cards.size >= max) {
      const oldest = cards.keys().next().value as number;
      unpin(oldest);
      note = t('pins.replaced', { max, old: oldest });
    }
    const card = renderToolCard(tool, {
      idPrefix: 'pinned',
      onClose: (closed) => unpin(closed.id),
      closeLabel: t('pins.unpin', { name: tool.name }),
    });
    cardsBox.append(card);
    cards.set(tool.id, card);
    changed();
    if (quiet) return;

    const message = t('pins.added', { id: tool.id, n: cards.size, max }) + note;
    if (isVisible(card)) {
      toast(message);
      return;
    }
    const show = h('button', { type: 'button', class: 'toast__action' }, t('show'));
    show.addEventListener('click', () => {
      card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
      card.querySelector<HTMLElement>('.tool-card__title')?.focus({ preventScroll: true });
    });
    toast(message, show);
  }

  clear.addEventListener('click', () => {
    for (const card of cards.values()) card.remove();
    cards.clear();
    changed();
    toast(t('pins.cleared'));
  });

  changed(false);

  return {
    toggle(tool) {
      if (cards.has(tool.id)) {
        unpin(tool.id);
        toast(t('pins.removed', { id: tool.id }));
      } else {
        pin(tool);
      }
    },
    pin,
    unpin,
    has: (id) => cards.has(id),
    get ids() {
      return [...cards.keys()];
    },
    max,
  };
}
