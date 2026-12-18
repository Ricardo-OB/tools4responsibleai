import { tools } from '../data/dataset.ts';
import {
  PRINCIPLES,
  STAGES,
  getPrinciple,
  getStage,
  typeLabel,
  type PrincipleId,
  type StageId,
} from '../data/taxonomy.ts';
import type { Tool } from '../data/tools.ts';
import { createDiagram, MAX_ZOOM } from '../diagram/diagram.ts';
import { lang } from '../i18n/lang.ts';
import { t, tools as toolCount } from '../i18n/ui.ts';
import {
  EMPTY_FILTERS,
  idRanges,
  inRange,
  isFiltering,
  readExplorerParams,
  replaceUrlParams,
  toolMatches,
  writeExplorerParams,
  type ExplorerFilters,
} from '../state/filters.ts';
import { renderToolCard, syncPinToggles } from '../ui/card.ts';
import { initCitation } from '../ui/citation.ts';
import { $, h, prefersReducedMotion, toast } from '../ui/dom.ts';
import { renderGlossary } from '../ui/glossary.ts';
import { highlight } from '../ui/highlight.ts';
import { createPinBoard } from '../ui/pins.ts';
import { initSite } from '../ui/site.ts';
import { initStars } from '../ui/stars.ts';
import { createToolDialog } from '../ui/tool-dialog.ts';
import { initWords } from '../ui/words.ts';
import '../styles/home.css';
import '../styles/diagram.css';
import '../styles/card.css';

initSite();
initWords(document.querySelector<HTMLElement>('[data-words]'));
initStars(document.querySelector<HTMLCanvasElement>('.stars'));
initCitation();
renderGlossary($('[data-glossary]'));

const years = tools.map((tool) => tool.year);
for (const element of document.querySelectorAll('[data-stat="tools"]')) element.textContent = String(tools.length);
for (const element of document.querySelectorAll('[data-stat="years"]')) {
  element.textContent = `${Math.min(...years)}–${Math.max(...years)}`;
}

const toolsById = new Map(tools.map((tool) => [tool.id, tool]));
/** The panel sits beside the diagram from this width; below it, cards open in a dialog. */
const wide = window.matchMedia('(min-width: 1180px)');
const behavior = (): ScrollBehavior => (prefersReducedMotion() ? 'auto' : 'smooth');
/** Tool opened by the example of "How to use it": Fairlearn, in Justice × Performance evaluation. */
const EXAMPLE_TOOL = 116;

const typology = $('#typology');
const figure = $('[data-figure]');
const form = $<HTMLFormElement>('[data-controls]');
const stageSelect = $<HTMLSelectElement>('#filter-stage');
const principleSelect = $<HTMLSelectElement>('#filter-principle');
const rangeSelect = $<HTMLSelectElement>('#filter-range');
const search = $<HTMLInputElement>('#filter-search');
const panel = $('.panel');
const summary = $('[data-summary]');
const clearButton = $<HTMLButtonElement>('[data-clear]');
const showAllButton = $<HTMLButtonElement>('[data-show-all]');
const panelBody = $('[data-panel-body]');
const listView = $('[data-list-view]');
const empty = $('[data-empty]');
const results = $<HTMLUListElement>('[data-results]');
const detailView = $('[data-detail-view]');
const detailBox = $('[data-detail]');
const overview = $('[data-overview]');

/* Stage names around the diagram ----------------------------------------------- */
figure.append(
  ...STAGES.map((stage) =>
    h(
      'p',
      {
        class: `stage-label stage-label--${stage.id}${stage.id === 'evaluation' || stage.id === 'deployment' ? ' stage-label--end' : ''}`,
      },
      h('span', { class: 'swatch', style: `--c:${stage.color}` }),
      h('span', { class: 'stage-label__long' }, stage.label),
      h('span', { class: 'stage-label__short', 'aria-hidden': 'true' }, stage.short),
    ),
  ),
);

/* Selectors ------------------------------------------------------------------ */
const option = (value: string, label: string) => h('option', { value }, label);
stageSelect.append(option('', t('all.stages')), ...STAGES.map((stage) => option(stage.id, stage.label)));
principleSelect.append(
  option('', t('all.principles')),
  ...PRINCIPLES.map((principle) => option(principle.id, principle.label)),
);
rangeSelect.append(
  option('', t('all.range', { n: tools.length })),
  ...idRanges(Math.max(...tools.map((tool) => tool.id))).map((range) => option(range.value, range.label)),
);

/* State ------------------------------------------------------------------------ */
const initial = readExplorerParams(new URLSearchParams(window.location.search));
let filters: ExplorerFilters = {
  ...initial.filters,
  range: [...rangeSelect.options].some((item) => item.value === initial.filters.range) ? initial.filters.range : null,
};
/** Whether the list shows every tool although nothing is selected. */
let showAll = false;
/** Tool whose card is shown, in the panel or in the dialog. */
let current: number | null = null;
let listScroll = 0;

function writeForm(): void {
  stageSelect.value = filters.stage ?? '';
  principleSelect.value = filters.principle ?? '';
  rangeSelect.value = filters.range ?? '';
  if (search.value !== filters.query) search.value = filters.query;
}

const pins = createPinBoard($('[data-pins]'), {
  onChange: () => {
    syncPinToggles(document, (id) => pins.has(id));
    renderState();
  },
});

const dialog = createToolDialog(() => {
  if (detailView.hidden) {
    current = null;
    renderState();
  }
});

/* Zoom controls ------------------------------------------------------------------ */
const zoomOut = $<HTMLButtonElement>('[data-zoom-out]');
const zoomIn = $<HTMLButtonElement>('[data-zoom-in]');
const zoomReset = $<HTMLButtonElement>('[data-zoom-reset]');
const zoomLevel = $<HTMLOutputElement>('[data-zoom-level]');

const diagram = createDiagram($('[data-diagram]'), tools, {
  onSelectTool: (id) => openTool(id),
  onSelectCell: (principle: PrincipleId, stage: StageId | null) => {
    const same = filters.principle === principle && filters.stage === stage;
    setFilters({ ...filters, principle: same ? null : principle, stage: same ? null : stage }, true);
  },
  onSelectPrinciple: (principle: PrincipleId) => {
    setFilters({ ...filters, principle: filters.principle === principle ? null : principle }, true);
  },
  onZoom: (zoom) => {
    zoomLevel.value = `${Math.round(zoom * 100)}%`;
    zoomOut.disabled = zoom <= 1;
    zoomReset.disabled = zoom <= 1;
    zoomIn.disabled = zoom >= MAX_ZOOM;
    figure.classList.toggle('is-zoomed', zoom > 1);
  },
});

zoomIn.addEventListener('click', () => diagram.zoomIn());
zoomOut.addEventListener('click', () => diagram.zoomOut());
zoomReset.addEventListener('click', () => diagram.resetZoom());

/* Full screen: the typology section with its panel and pinned cards. */
const fullscreenButton = $<HTMLButtonElement>('[data-fullscreen]');
const fullscreenLabel = $('[data-fullscreen-label]');
if (document.fullscreenEnabled) {
  fullscreenButton.hidden = false;
  fullscreenButton.addEventListener('click', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void typology.requestFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    const active = document.fullscreenElement === typology;
    fullscreenLabel.textContent = t(active ? 'fullscreen.exit' : 'fullscreen.enter');
    fullscreenButton.setAttribute('aria-pressed', String(active));
  });
}

/* Tool cards ------------------------------------------------------------------- */
function cardFor(tool: Tool, where: 'panel' | 'dialog'): HTMLElement {
  return renderToolCard(tool, {
    idPrefix: where,
    query: filters.query,
    pin: { active: pins.has(tool.id), max: pins.max, onToggle: (item) => pins.toggle(item) },
    onClose: where === 'dialog' ? () => dialog.close() : undefined,
  });
}

function openTool(id: number): void {
  const tool = toolsById.get(id);
  if (!tool) return;
  current = id;
  if (wide.matches) {
    if (detailView.hidden) listScroll = panelBody.scrollTop;
    detailBox.replaceChildren(cardFor(tool, 'panel'));
    listView.hidden = true;
    detailView.hidden = false;
    panelBody.scrollTop = 0;
    detailBox.querySelector<HTMLElement>('.tool-card__title')?.focus({ preventScroll: true });
  } else {
    dialog.open(cardFor(tool, 'dialog'));
  }
  renderState();
}

function closeDetail(restoreFocus = false): void {
  const id = current;
  current = null;
  detailView.hidden = true;
  listView.hidden = false;
  detailBox.replaceChildren();
  panelBody.scrollTop = listScroll;
  if (restoreFocus) {
    const row = id === null ? null : results.querySelector<HTMLElement>(`[data-open="${id}"]`);
    (row ?? stageSelect).focus({ preventScroll: true });
  }
  renderState();
}

/* Rendering -------------------------------------------------------------------- */
const rangeText = (range: string) => t('range', { range: range.replace('-', '–') });

function describe(): string {
  const parts: string[] = [];
  if (filters.principle) parts.push(getPrinciple(filters.principle).label);
  if (filters.stage) parts.push(getStage(filters.stage).label);
  if (filters.query.trim()) parts.push(`“${filters.query.trim()}”`);
  if (filters.range) parts.push(rangeText(filters.range));
  return parts.join(' · ');
}

function resultItem(tool: Tool): HTMLLIElement {
  return h(
    'li',
    null,
    h(
      'button',
      { type: 'button', class: 'result', 'data-open': tool.id },
      h('span', { class: 'result__id' }, `#${tool.id}`),
      h('span', { class: 'result__name' }, highlight(tool.name, filters.query)),
      h(
        'span',
        { class: 'result__meta' },
        h(
          'span',
          { class: 'result__stages', 'aria-hidden': 'true' },
          tool.stages.map((id) => h('span', { class: 'swatch', style: `--c:${getStage(id).color}` })),
        ),
        h('span', null, `${tool.types.slice(0, 2).map(typeLabel).join(', ')} · ${tool.year}`),
      ),
    ),
  );
}

/* Starting point of the empty panel: tools per principle and per stage (Table 5 of the article). */
function overviewRow(
  data: Record<string, string>,
  label: (Node | string)[],
  count: number,
  total: number,
  mark: Element,
): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: 'bar-row', style: `--v:${(count / total).toFixed(3)}`, ...data },
    mark,
    h('span', { class: 'bar-row__label' }, ...label),
    h(
      'span',
      { class: 'bar-row__count' },
      count.toLocaleString(lang),
      h('span', { class: 'sr-only' }, ` ${toolCount(count).replace(/^\S+\s/, '')}`),
    ),
  );
}

function renderOverview(): void {
  const pool = tools.filter((tool) => inRange(tool, filters.range));
  const total = Math.max(1, pool.length);
  const group = (id: string, title: string, rows: HTMLElement[]) =>
    h(
      'div',
      { class: 'overview__group' },
      h('p', { class: 'overview__title', id }, title),
      h('div', { class: 'overview__list', role: 'group', 'aria-labelledby': id }, rows),
    );
  overview.replaceChildren(
    group(
      'overview-principles',
      t('overview.principles'),
      PRINCIPLES.map((principle) =>
        overviewRow(
          { 'data-principle': principle.id },
          [principle.label],
          pool.filter((tool) => tool.principles.includes(principle.id)).length,
          total,
          h('span', { class: 'ring-mark', style: `--c:${principle.ring}`, 'aria-hidden': 'true' }),
        ),
      ),
    ),
    group(
      'overview-stages',
      t('overview.stages'),
      STAGES.map((stage) =>
        overviewRow(
          { 'data-stage': stage.id, title: stage.label },
          [h('span', { 'aria-hidden': 'true' }, stage.short), h('span', { class: 'sr-only' }, stage.label)],
          pool.filter((tool) => tool.stages.includes(stage.id)).length,
          total,
          h('span', { class: 'swatch', style: `--c:${stage.color}`, 'aria-hidden': 'true' }),
        ),
      ),
    ),
  );
}

/** Results are shown in pages, so long lists stay light on small screens. */
const PAGE = 50;
let limit = PAGE;
let matchCount = 0;

function renderList(resetPage = true): void {
  if (resetPage) limit = PAGE;
  const filtering = isFiltering(filters);
  const listing = filtering || showAll;
  const matches = listing ? tools.filter((tool) => toolMatches(tool, filters)) : [];
  matchCount = matches.length;

  if (listing) {
    summary.replaceChildren(h('strong', null, toolCount(matches.length)), ` · ${describe() || t('summary.all')}`);
  } else {
    const shown = tools.filter((tool) => inRange(tool, filters.range)).length;
    summary.textContent =
      t('summary.idle', { tools: toolCount(shown) }) + (filters.range ? ` (${rangeText(filters.range)})` : '');
  }
  clearButton.hidden = !listing && filters.range === null;
  showAllButton.hidden = listing;
  empty.hidden = listing;
  if (!listing) renderOverview();

  const items = matches.slice(0, limit).map(resultItem);
  const left = matches.length - limit;
  if (left > 0) {
    items.push(
      h(
        'li',
        { class: 'results__more' },
        h(
          'button',
          { type: 'button', class: 'btn btn--ghost btn--sm', 'data-more': '' },
          t('results.more', { n: left }),
        ),
      ),
    );
  }
  results.replaceChildren(
    ...(listing && matches.length === 0 ? [h('li', { class: 'results__none' }, t('results.none'))] : items),
  );
  if (resetPage) panelBody.scrollTop = 0;
}

function renderState(): void {
  for (const button of results.querySelectorAll<HTMLElement>('[data-open]')) {
    if (Number(button.dataset.open) === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  diagram.update({ filters, openTools: pins.ids, current });
  replaceUrlParams(writeExplorerParams(filters, current, pins.ids));
}

/** On narrow screens the list is under the diagram: say so when it is out of view. */
function announceList(): void {
  const rect = summary.getBoundingClientRect();
  if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
  const show = h('button', { type: 'button', class: 'toast__action' }, t('show'));
  show.addEventListener('click', () => panel.scrollIntoView({ behavior: behavior(), block: 'start' }));
  toast(t('listedBelow', { tools: toolCount(matchCount) }), show);
}

function setFilters(next: ExplorerFilters, fromDiagram = false): void {
  filters = next;
  writeForm();
  if (!detailView.hidden) closeDetail();
  renderList();
  renderState();
  if (fromDiagram && !wide.matches && isFiltering(filters)) announceList();
}

/* Events ------------------------------------------------------------------------ */
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('change', (event) => {
  if (!(event.target as Element).matches('select')) return;
  setFilters({
    ...filters,
    stage: (stageSelect.value || null) as StageId | null,
    principle: (principleSelect.value || null) as PrincipleId | null,
    range: rangeSelect.value || null,
  });
});

let searchTimer = 0;
search.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => setFilters({ ...filters, query: search.value }), 150);
});

clearButton.addEventListener('click', () => {
  showAll = false;
  setFilters(EMPTY_FILTERS);
  stageSelect.focus();
});

overview.addEventListener('click', (event) => {
  const row = (event.target as Element).closest<HTMLElement>('.bar-row');
  if (!row) return;
  const { principle, stage } = row.dataset;
  setFilters({
    ...filters,
    principle: (principle as PrincipleId | undefined) ?? filters.principle,
    stage: (stage as StageId | undefined) ?? filters.stage,
  });
  results.querySelector<HTMLElement>('[data-open]')?.focus({ preventScroll: true });
});

showAllButton.addEventListener('click', () => {
  showAll = true;
  renderList();
  renderState();
  results.querySelector<HTMLElement>('[data-open]')?.focus();
});

results.addEventListener('click', (event) => {
  const target = event.target as Element;
  if (target.closest('[data-more]')) {
    const first = limit;
    limit += PAGE;
    renderList(false);
    renderState();
    results.querySelectorAll<HTMLElement>('[data-open]')[first]?.focus();
    return;
  }
  const button = target.closest<HTMLElement>('[data-open]');
  if (button) openTool(Number(button.dataset.open));
});

const hint = (event: Event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-open]');
  diagram.highlight(button ? Number(button.dataset.open) : null);
};
results.addEventListener('pointerover', hint);
results.addEventListener('focusin', hint);
results.addEventListener('pointerleave', () => diagram.highlight(null));
results.addEventListener('focusout', () => diagram.highlight(null));

$('[data-back]').addEventListener('click', () => closeDetail(true));

// The example of "How to use it": Justice × Performance evaluation, then Fairlearn.
$('[data-example]').addEventListener('click', () => {
  showAll = false;
  setFilters({ ...EMPTY_FILTERS, stage: 'evaluation', principle: 'justice' });
  typology.scrollIntoView({ behavior: behavior() });
  openTool(EXAMPLE_TOOL);
});

/* Start --------------------------------------------------------------------------- */
writeForm();
renderList();
for (const id of initial.pinned) {
  const tool = toolsById.get(id);
  if (tool) pins.pin(tool, { quiet: true });
}
renderState();
if (initial.tool !== null && toolsById.has(initial.tool)) {
  typology.scrollIntoView();
  openTool(initial.tool);
} else if (initial.pinned.length > 0 || isFiltering(filters)) {
  typology.scrollIntoView();
}
