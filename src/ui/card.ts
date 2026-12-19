import {
  CENTRE_PRINCIPLE,
  associatedLabel,
  getPrinciple,
  getStage,
  languageLabel,
  levelLabel,
  sectorById,
  taskById,
  typeLabel,
  type PrincipleId,
  type SectorId,
} from '../data/taxonomy.ts';
import type { Tool } from '../data/tools.ts';
import { lang } from '../i18n/lang.ts';
import { t } from '../i18n/ui.ts';
import { LANGUAGE_ICONS, TOOL_TYPE_ICONS, UI_ICONS } from './card-icons.ts';
import { copyText, h, s, svgFromMarkup, toast } from './dom.ts';
import { highlight } from './highlight.ts';

export interface CardOptions {
  /** Adds a close (×) button: dialogs and pinned cards. */
  onClose?: (tool: Tool) => void;
  closeLabel?: string;
  /** Adds the "Pin" toggle to the header. */
  pin?: { active: boolean; max: number; onToggle: (tool: Tool) => void };
  /** Prefix of the title id, so the same tool can be shown twice on a page. */
  idPrefix?: string;
  /** Search to highlight in the name. */
  query?: string;
}

/** Legend symbols of the sector that created a tool (circle, square, diamond, plus). */
export function sectorSymbol(sector: SectorId): SVGSVGElement {
  const shapes: Record<SectorId, SVGElement> = {
    private: s('circle', { cx: 8, cy: 8, r: 6 }),
    public: s('rect', { x: 2.5, y: 2.5, width: 11, height: 11, rx: 1 }),
    ngo: s('path', { d: 'M8 1.5 14.5 8 8 14.5 1.5 8Z' }),
    academic: s('path', { d: 'M6.2 1.5h3.6v4.7h4.7v3.6H9.8v4.7H6.2V9.8H1.5V6.2h4.7Z' }),
  };
  return s(
    'svg',
    { class: 'sector-symbol', viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': 'true', focusable: 'false' },
    shapes[sector],
  );
}

export function toolLink(id: number): string {
  const url = new URL(window.location.href);
  url.search = `?tool=${id}`;
  url.hash = '';
  return url.toString();
}

/** Five small segments filled up to the level of development (1–5). */
export function levelMeter(level: number): HTMLElement {
  return h(
    'span',
    { class: 'level-meter', 'aria-hidden': 'true' },
    [0, 1, 2, 3, 4].map((index) =>
      h('span', { style: `--fill:${Math.min(1, Math.max(0, level - index)).toFixed(2)}` }),
    ),
  );
}

export function principlePill(id: PrincipleId): HTMLElement {
  const principle = getPrinciple(id);
  return h('span', { class: 'principle-pill', style: `--c:${principle.ring}` }, principle.label);
}

/** A link as people read it: without the protocol, "www." or a trailing slash. */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}

function fact(label: string, ...value: (Node | string)[]): HTMLElement {
  return h('div', { class: 'tool-card__fact' }, h('dt', null, label), h('dd', null, ...value));
}

export function external(href: string, ...content: (Node | string)[]): HTMLAnchorElement {
  return h(
    'a',
    { href, target: '_blank', rel: 'noopener noreferrer' },
    ...content,
    h('span', { class: 'sr-only' }, t('newTab')),
  );
}

const ARROW =
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3h8v8M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const PIN_ICON =
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5.5 1.75h5M6.6 1.75v4.1L4.6 8.6h6.8l-2-2.75v-4.1M8 8.6v5.65" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PIN_FILLED =
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6.6 1.75h2.8v4.1l2 2.75H4.6l2-2.75z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.5 1.75h5M8 8.6v5.65" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

/** Updates the "Pin" toggles of the cards under `root`. */
export function syncPinToggles(root: ParentNode, isPinned: (id: number) => boolean): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-pin-toggle]')) {
    const active = isPinned(Number(button.dataset.pinToggle));
    if (button.getAttribute('aria-pressed') === String(active)) continue;
    button.setAttribute('aria-pressed', String(active));
    button.querySelector('svg')?.replaceWith(svgFromMarkup(active ? PIN_FILLED : PIN_ICON));
  }
}

/** Light card with every detail of a tool, as the cards of the original site. */
export function renderToolCard(tool: Tool, options: CardOptions = {}): HTMLElement {
  const { onClose, closeLabel, pin, idPrefix = 'card', query = '' } = options;
  const titleId = `${idPrefix}-title-${tool.id}`;
  const otherName = tool.otherName && tool.otherName !== tool.name ? tool.otherName : '';
  const none = () => h('span', { class: 'tool-card__none' }, t('na'));

  /* Header: ID, pin and close ----------------------------------------------------- */
  const tools: HTMLElement[] = [];
  if (pin) {
    const toggle = h(
      'button',
      {
        type: 'button',
        class: 'card-pin',
        'aria-pressed': String(pin.active),
        'data-pin-toggle': tool.id,
        title: t('card.pinTitle', { max: pin.max }),
      },
      svgFromMarkup(pin.active ? PIN_FILLED : PIN_ICON),
      t('card.pin'),
    );
    toggle.addEventListener('click', () => pin.onToggle(tool));
    tools.push(toggle);
  }
  if (onClose) {
    const label = closeLabel ?? t('card.close', { name: tool.name });
    const close = h(
      'button',
      { type: 'button', class: 'tool-card__close', 'aria-label': label, title: label },
      svgFromMarkup(UI_ICONS.close),
    );
    close.addEventListener('click', () => onClose(tool));
    tools.push(close);
  }

  /* Key facts ------------------------------------------------------------------ */
  const tasks =
    tool.tasks.length === 0
      ? [none()]
      : tool.tasks.map((id) => {
          const task = taskById.get(id)!;
          return h(
            'span',
            { class: 'task-pill', style: `--c:${task.color}`, title: task.label },
            h('span', { 'aria-hidden': 'true' }, id),
            h('span', { class: 'sr-only' }, task.label),
          );
        });

  const level =
    tool.level === null
      ? [none()]
      : [
          levelMeter(tool.level),
          h('span', null, tool.level.toLocaleString(lang), h('span', { class: 'sr-only' }, t('card.outOf5'))),
          h('span', { class: 'tool-card__level-label' }, levelLabel(tool.level)),
        ];

  /* Place in the typology: each stage with the principles it is paired with -------- */
  const placements = tool.stages.map((stageId) => {
    const stage = getStage(stageId);
    const principles = tool.placements.filter((p) => p.stage === stageId).map((p) => p.principle);
    return h(
      'li',
      null,
      h(
        'span',
        { class: 'placement__stage' },
        h('span', { class: 'swatch', style: `--c:${stage.color}`, 'aria-hidden': 'true' }),
        stage.label,
      ),
      h(
        'span',
        { class: 'placement__principles' },
        h('span', { class: 'sr-only' }, ': '),
        principles.map(principlePill),
      ),
    );
  });
  if (tool.principles.includes(CENTRE_PRINCIPLE)) {
    placements.push(
      h(
        'li',
        null,
        h('span', { class: 'placement__stage placement__stage--all' }, t('card.allStages')),
        h(
          'span',
          { class: 'placement__principles' },
          h('span', { class: 'sr-only' }, ': '),
          principlePill(CENTRE_PRINCIPLE),
        ),
      ),
    );
  }

  /* Actions ----------------------------------------------------------------------- */
  const open = external(tool.url, h('span', null, t('card.open')), svgFromMarkup(ARROW));
  open.className = 'card-btn card-btn--primary';

  const copy = h(
    'button',
    { type: 'button', class: 'card-btn card-btn--quiet', title: t('card.copyTitle') },
    svgFromMarkup(UI_ICONS.link),
    t('card.copy'),
  );
  copy.addEventListener('click', () => {
    void copyText(toolLink(tool.id)).then((ok) => ok && toast(t('card.copied', { id: tool.id })));
  });

  const links = [tool.url, ...tool.links];

  return h(
    'article',
    { class: 'tool-card', 'data-tool': tool.id, 'aria-labelledby': titleId },
    h(
      'header',
      { class: 'tool-card__header' },
      h('p', { class: 'tool-card__id' }, h('span', { class: 'sr-only' }, t('card.tool', { id: '' })), `#${tool.id}`),
      tools.length > 0 ? h('div', { class: 'tool-card__tools' }, tools) : null,
    ),
    h(
      'div',
      { class: 'tool-card__heading' },
      h('h3', { id: titleId, class: 'tool-card__title', tabindex: -1 }, highlight(tool.name, query)),
      otherName ? h('p', { class: 'tool-card__subtitle' }, highlight(otherName, query)) : null,
    ),
    h(
      'dl',
      { class: 'tool-card__facts' },
      fact(t('card.task'), ...tasks),
      fact(t('card.level'), ...level),
      fact(t('card.year'), String(tool.year)),
    ),
    h(
      'section',
      { class: 'tool-card__section' },
      h('h4', { class: 'tool-card__label' }, t('card.placements')),
      h('ul', { class: 'placements' }, placements),
      tool.associatedPrinciples.length > 0
        ? h(
            'p',
            { class: 'tool-card__associated' },
            h('span', { class: 'tool-card__label' }, t('card.associated')),
            tool.associatedPrinciples.map(associatedLabel).join(', '),
          )
        : null,
    ),
    h(
      'section',
      { class: 'tool-card__section tool-card__grid' },
      h(
        'div',
        null,
        h('h4', { class: 'tool-card__label' }, t('card.type')),
        h(
          'ul',
          { class: 'icon-list' },
          tool.types.map((type) =>
            h('li', null, TOOL_TYPE_ICONS[type] ? svgFromMarkup(TOOL_TYPE_ICONS[type]) : '', typeLabel(type)),
          ),
        ),
      ),
      tool.languages.length > 0
        ? h(
            'div',
            null,
            h('h4', { class: 'tool-card__label' }, t('card.language')),
            h(
              'ul',
              { class: 'icon-list' },
              tool.languages.map((language) =>
                h(
                  'li',
                  null,
                  LANGUAGE_ICONS[language] ? svgFromMarkup(LANGUAGE_ICONS[language]) : '',
                  languageLabel(language),
                ),
              ),
            ),
          )
        : null,
      h(
        'div',
        null,
        h('h4', { class: 'tool-card__label' }, t('card.sector')),
        h(
          'ul',
          { class: 'icon-list' },
          tool.sectors.map((id) => h('li', null, sectorSymbol(id), sectorById.get(id)!.label)),
        ),
      ),
    ),
    h(
      'section',
      { class: 'tool-card__section' },
      h('h4', { class: 'tool-card__label' }, links.length === 1 ? t('card.link') : t('card.links')),
      h(
        'ul',
        { class: 'tool-card__links' },
        links.map((link) => h('li', null, external(link, displayUrl(link)))),
      ),
    ),
    tool.authors
      ? h(
          'details',
          { class: 'tool-card__section tool-card__authors' },
          h(
            'summary',
            null,
            h('span', { class: 'tool-card__label' }, t('card.authors')),
            svgFromMarkup(UI_ICONS.chevron, 'chevron'),
          ),
          h('p', null, highlight(tool.authors, query)),
        )
      : null,
    h('footer', { class: 'tool-card__actions' }, open, copy),
  );
}
