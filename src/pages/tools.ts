import { tools } from '../data/dataset.ts';
import {
  CATEGORIES,
  CENTRE_PRINCIPLE,
  LEVELS,
  PRINCIPLES,
  SECTORS,
  STAGES,
  TASKS,
  associatedLabel,
  categoryById,
  getPrinciple,
  getStage,
  languageLabel,
  levelLabel,
  principleById,
  sectorById,
  stageById,
  taskById,
  typeLabel,
} from '../data/taxonomy.ts';
import type { Tool } from '../data/tools.ts';
import { lang, locale } from '../i18n/lang.ts';
import { t, type MessageKey } from '../i18n/ui.ts';
import {
  DEFAULT_TABLE_FILTERS,
  SORT_KEYS,
  applyTableFilters,
  readTableParams,
  replaceUrlParams,
  writeTableParams,
  type SortKey,
  type TableFilters,
} from '../state/filters.ts';
import { displayUrl, external, levelMeter, renderToolCard } from '../ui/card.ts';
import { $, $$, h } from '../ui/dom.ts';
import { highlight } from '../ui/highlight.ts';
import { initSite } from '../ui/site.ts';
import { createToolDialog } from '../ui/tool-dialog.ts';
import '../styles/card.css';
import '../styles/table.css';

initSite();
for (const element of document.querySelectorAll('[data-stat="tools"]')) element.textContent = String(tools.length);

const collator = new Intl.Collator(locale, { sensitivity: 'base' });
const languages = [...new Set(tools.flatMap((tool) => tool.languages))].sort((a, b) =>
  a === 'Unknown' ? 1 : b === 'Unknown' ? -1 : collator.compare(a, b),
);
const toolsById = new Map(tools.map((tool) => [tool.id, tool]));

const form = $<HTMLFormElement>('[data-table-filters]');
const mainFilters = $('[data-filters-main]');
const extraFilters = $('[data-filters-extra]');
const moreButton = $<HTMLButtonElement>('[data-more-filters]');
const search = $<HTMLInputElement>('#table-search');
const summary = $('[data-table-summary]');
const chips = $('[data-chips]');
const table = $<HTMLTableElement>('[data-table]');
const scroller = $('[data-table-scroll]');
const body = $<HTMLTableSectionElement>('[data-table-body]');
const emptyState = $('[data-table-empty]');
const headers = $$<HTMLTableCellElement>('th[data-sort]');
const columnButtons = $$<HTMLButtonElement>('[data-columns]');
const sortSelect = $<HTMLSelectElement>('[data-sort-select]');

const initial = readTableParams(new URLSearchParams(window.location.search), languages);
let filters: TableFilters = initial.filters;
let selectedTool: number | null = null;

/* Filters --------------------------------------------------------------------- */
type FilterKey = 'stage' | 'principle' | 'task' | 'sector' | 'category' | 'language' | 'minLevel';
const EXTRA_KEYS: readonly FilterKey[] = ['sector', 'category', 'language', 'minLevel'];
const FILTER_LABEL: Record<FilterKey, MessageKey> = {
  stage: 'table.stage',
  principle: 'table.principle',
  task: 'table.task',
  sector: 'table.sector',
  category: 'table.category',
  language: 'table.language',
  minLevel: 'table.level',
};

function selectField(name: FilterKey, all: string, options: [string, string][]): HTMLDivElement {
  const id = `table-${name}`;
  return h(
    'div',
    { class: 'field' },
    h(
      'select',
      { class: 'field__control', id, name },
      h('option', { value: '' }, all),
      options.map(([value, text]) => h('option', { value }, text)),
    ),
    h('label', { class: 'field__label', for: id }, t(FILTER_LABEL[name])),
  );
}

const levelOption = (value: number) => t('table.levelOption', { n: value, label: LEVELS[value - 1]!.label });

mainFilters.append(
  selectField(
    'stage',
    t('all.stages'),
    STAGES.map((stage) => [stage.id, stage.label]),
  ),
  selectField(
    'principle',
    t('all.principles'),
    PRINCIPLES.map((principle) => [principle.id, principle.label]),
  ),
  selectField(
    'task',
    t('table.allTasks'),
    TASKS.map((task) => [task.id, task.label]),
  ),
);
extraFilters.append(
  selectField(
    'sector',
    t('table.allSectors'),
    SECTORS.map((sector) => [sector.id, sector.label]),
  ),
  selectField(
    'category',
    t('table.allTypes'),
    CATEGORIES.map((category) => [category.id, category.label]),
  ),
  selectField(
    'language',
    t('table.allLanguages'),
    languages.map((language) => [language, languageLabel(language)]),
  ),
  selectField(
    'minLevel',
    t('table.anyLevel'),
    LEVELS.filter((level) => level.value > 1).map((level) => [String(level.value), levelOption(level.value)]),
  ),
);

const select = (name: FilterKey) => form.elements.namedItem(name) as HTMLSelectElement;

function writeForm(): void {
  search.value = filters.query;
  select('stage').value = filters.stage ?? '';
  select('principle').value = filters.principle ?? '';
  select('task').value = filters.task ?? '';
  select('sector').value = filters.sector ?? '';
  select('category').value = filters.category ?? '';
  select('language').value = filters.language ?? '';
  select('minLevel').value = filters.minLevel === null ? '' : String(filters.minLevel);
  sortSelect.value = `${filters.sort}:${filters.descending ? 'desc' : 'asc'}`;
}

function readForm(): TableFilters {
  const value = (name: FilterKey) => select(name).value || null;
  return {
    ...filters,
    query: search.value,
    stage: value('stage') as TableFilters['stage'],
    principle: value('principle') as TableFilters['principle'],
    task: value('task') as TableFilters['task'],
    sector: value('sector') as TableFilters['sector'],
    category: value('category') as TableFilters['category'],
    language: value('language'),
    minLevel: value('minLevel') === null ? null : Number(value('minLevel')),
  };
}

const extraCount = () => EXTRA_KEYS.filter((key) => select(key).value !== '').length;

function setMoreFilters(open: boolean): void {
  extraFilters.hidden = !open;
  moreButton.setAttribute('aria-expanded', String(open));
}

/* Sorting menu, for the cards of small screens (the column headers sort on wide ones). */
const SORT_DEFAULT_DESC: Record<SortKey, boolean> = { id: false, name: false, level: true, year: true };
for (const key of SORT_KEYS) {
  for (const descending of [SORT_DEFAULT_DESC[key], !SORT_DEFAULT_DESC[key]]) {
    sortSelect.append(
      h(
        'option',
        { value: `${key}:${descending ? 'desc' : 'asc'}` },
        `${t(`sort.${key}`)} (${t(descending ? 'sort.desc' : 'sort.asc')})`,
      ),
    );
  }
}

/* Active filters, as chips that remove them --------------------------------------- */
function chipValue(key: FilterKey): string {
  switch (key) {
    case 'stage':
      return filters.stage ? stageById.get(filters.stage)!.label : '';
    case 'principle':
      return filters.principle ? principleById.get(filters.principle)!.label : '';
    case 'task':
      return filters.task ? taskById.get(filters.task)!.label : '';
    case 'sector':
      return filters.sector ? sectorById.get(filters.sector)!.label : '';
    case 'category':
      return filters.category ? categoryById.get(filters.category)!.label : '';
    case 'language':
      return filters.language ? languageLabel(filters.language) : '';
    case 'minLevel':
      return filters.minLevel === null ? '' : levelOption(filters.minLevel);
  }
}

const CHIP_CLOSE =
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

function chip(label: string, value: string, remove: () => void): HTMLButtonElement {
  const button = h(
    'button',
    { type: 'button', class: 'chip', 'aria-label': t('table.remove', { filter: `${label}: ${value}` }) },
    h('span', { class: 'chip__label' }, `${label}:`),
    ` ${value}`,
  );
  button.insertAdjacentHTML('beforeend', CHIP_CLOSE);
  button.addEventListener('click', () => {
    remove();
    // Keep the focus on the chips row (or the search) when a chip disappears.
    (chips.querySelector<HTMLElement>('.chip') ?? search).focus();
  });
  return button;
}

function renderChips(): void {
  const items: HTMLElement[] = [];
  if (filters.query.trim()) {
    items.push(
      chip(t('table.search'), `“${filters.query.trim()}”`, () => {
        search.value = '';
        update(readForm());
      }),
    );
  }
  for (const key of Object.keys(FILTER_LABEL) as FilterKey[]) {
    const value = chipValue(key);
    if (!value) continue;
    items.push(
      chip(t(FILTER_LABEL[key]), value, () => {
        select(key).value = '';
        update(readForm());
      }),
    );
  }
  if (items.length > 0) {
    const clear = h('button', { type: 'button', class: 'btn btn--quiet chips__clear' }, t('table.clear'));
    clear.addEventListener('click', clearFilters);
    items.push(clear);
  }
  chips.replaceChildren(...items);
  chips.hidden = items.length === 0;
}

/* Key of the task abbreviations used in the table ----------------------------------- */
$('[data-task-key]').append(
  h('span', { class: 'task-key__title' }, t('table.task')),
  ...TASKS.map((task) =>
    h(
      'span',
      { class: 'task-key__item' },
      h('span', { class: 'task-pill', style: `--c:${task.color}`, 'aria-hidden': 'true' }, task.id),
      task.label,
    ),
  ),
);

/* Rows (the columns of Appendix A) ---------------------------------------------- */
const list = (items: (Node | string)[], className = 'cell-list') =>
  h(
    'ul',
    { class: className },
    items.map((item) => h('li', null, item)),
  );

const muted = () => h('span', { class: 'muted' }, t('na'));

/** Stage and principle of each dot: the CSV lists them as parallel lists. */
function pairs(tool: Tool): HTMLElement {
  return list(
    tool.placements.map((placement) => {
      const principle = getPrinciple(placement.principle).label;
      if (placement.stage === null || placement.principle === CENTRE_PRINCIPLE) {
        return h(
          'span',
          { class: 'pair' },
          h('span', { class: 'pair__stage' }, t('all.stages')),
          h('span', null, `· ${principle}`),
        );
      }
      const stage = getStage(placement.stage);
      return h(
        'span',
        { class: 'pair', title: `${stage.label} · ${principle}` },
        h('span', { class: 'swatch', style: `--c:${stage.color}`, 'aria-hidden': 'true' }),
        h(
          'span',
          { class: 'pair__stage' },
          h('span', { 'aria-hidden': 'true' }, stage.short),
          h('span', { class: 'sr-only' }, stage.label),
        ),
        h('span', null, `· ${principle}`),
      );
    }),
    'cell-list cell-list--pairs',
  );
}

const cell = (className: string, ...content: (Node | string | null)[]) =>
  h('td', { class: className, role: 'cell' }, ...content);

/** A cell that names its column when the rows become cards on small screens. */
const labelled = (className: string, label: MessageKey, ...content: (Node | string | null)[]) =>
  h('td', { class: className, role: 'cell', 'data-label': t(label) }, ...content);

function row(tool: Tool): HTMLTableRowElement {
  const otherName = tool.otherName && tool.otherName !== tool.name ? tool.otherName : '';
  const tasks =
    tool.tasks.length === 0
      ? muted()
      : h(
          'span',
          { class: 'task-list' },
          tool.tasks.map((id) => {
            const task = taskById.get(id)!;
            return h(
              'span',
              { class: 'task-pill', style: `--c:${task.color}`, title: task.label },
              h('span', { 'aria-hidden': 'true' }, id),
              h('span', { class: 'sr-only' }, task.label),
            );
          }),
        );
  const level =
    tool.level === null
      ? muted()
      : h(
          'span',
          {
            class: 'level',
            title: t('table.levelTitle', { level: tool.level.toLocaleString(lang), label: levelLabel(tool.level) }),
          },
          levelMeter(tool.level),
          tool.level.toLocaleString(lang),
        );

  return h(
    'tr',
    { 'data-tool': tool.id, role: 'row' },
    cell('col-id', String(tool.id)),
    cell(
      'col-name',
      h(
        'button',
        { type: 'button', class: 'link-button tool-name', 'data-open': tool.id },
        highlight(tool.name, filters.query),
      ),
      otherName ? h('span', { class: 'other-name' }, highlight(otherName, filters.query)) : null,
    ),
    cell('col-pairs', pairs(tool)),
    cell('col-extra', list(tool.associatedPrinciples.map(associatedLabel))),
    labelled('col-task', 'table.task', tasks),
    labelled('col-level', 'table.level', level),
    cell('col-extra', list(tool.sectors.map((id) => sectorById.get(id)!.label))),
    labelled('col-type', 'table.category', list(tool.types.map(typeLabel))),
    labelled(
      'col-language',
      'table.language',
      tool.languages.length === 0 ? muted() : list(tool.languages.map(languageLabel)),
    ),
    cell('col-year', String(tool.year)),
    cell('col-extra', external(tool.url, displayUrl(tool.url))),
    cell('col-extra', h('span', null, highlight(tool.authors, filters.query))),
    cell('col-extra', tool.links.length === 0 ? '' : list(tool.links.map((link) => external(link, displayUrl(link))))),
  );
}

/** Rows are added in small batches, so the page stays responsive while the table fills. */
const FIRST_ROWS = 40;
const BATCH = 60;
let renderId = 0;

function appendRows(rows: Tool[], from: number, id: number): void {
  if (id !== renderId || from >= rows.length) return;
  body.append(...rows.slice(from, from + BATCH).map(row));
  window.setTimeout(() => appendRows(rows, from + BATCH, id), 0);
}

function render(): void {
  const rows = applyTableFilters(tools, filters);
  const id = ++renderId;
  body.replaceChildren(...rows.slice(0, FIRST_ROWS).map(row));
  window.setTimeout(() => appendRows(rows, FIRST_ROWS, id), 0);
  emptyState.hidden = rows.length > 0;
  scroller.hidden = rows.length === 0;

  summary.replaceChildren(
    h(
      'strong',
      null,
      rows.length === tools.length
        ? t('table.allTools', { n: tools.length })
        : t('table.matching', { n: rows.length, total: tools.length }),
    ),
  );

  for (const header of headers) {
    const key = header.dataset.sort as SortKey;
    if (key === filters.sort) header.setAttribute('aria-sort', filters.descending ? 'descending' : 'ascending');
    else header.removeAttribute('aria-sort');
  }
  sortSelect.value = `${filters.sort}:${filters.descending ? 'desc' : 'asc'}`;
  const extra = extraCount();
  moreButton.textContent = extra > 0 ? t('table.moreCount', { n: extra }) : t('table.more');
  renderChips();
  replaceUrlParams(writeTableParams(filters, selectedTool));
}

function update(next: TableFilters): void {
  filters = next;
  render();
}

function clearFilters(): void {
  filters = { ...DEFAULT_TABLE_FILTERS, sort: filters.sort, descending: filters.descending };
  writeForm();
  render();
  search.focus();
}

/* Tool card in a dialog --------------------------------------------------------------- */
const dialog = createToolDialog(() => {
  selectedTool = null;
  replaceUrlParams(writeTableParams(filters, null));
});

function openTool(id: number, opener: Element | null): void {
  const tool = toolsById.get(id);
  if (!tool) return;
  selectedTool = id;
  dialog.open(
    renderToolCard(tool, { idPrefix: 'dialog', query: filters.query, onClose: () => dialog.close() }),
    opener,
  );
  replaceUrlParams(writeTableParams(filters, selectedTool));
}

/* Events --------------------------------------------------------------------------- */
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('change', (event) => {
  if ((event.target as Element).matches('select')) update(readForm());
});
let searchTimer = 0;
search.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => update(readForm()), 150);
});
$('[data-clear-empty]').addEventListener('click', clearFilters);
moreButton.addEventListener('click', () => {
  const open = extraFilters.hidden !== false;
  setMoreFilters(open);
  if (open) extraFilters.querySelector('select')?.focus();
});
sortSelect.addEventListener('change', () => {
  const [key, order] = sortSelect.value.split(':') as [SortKey, string];
  update({ ...filters, sort: key, descending: order === 'desc' });
});
for (const button of columnButtons) {
  button.addEventListener('click', () => {
    const all = button.dataset.columns === 'all';
    table.classList.toggle('is-compact', !all);
    scroller.classList.toggle('is-wide', all);
    for (const other of columnButtons) other.setAttribute('aria-pressed', String(other === button));
  });
}
for (const header of headers) {
  header.querySelector('button')?.addEventListener('click', () => {
    const key = header.dataset.sort as SortKey;
    update({
      ...filters,
      sort: key,
      descending: key === filters.sort ? !filters.descending : SORT_DEFAULT_DESC[key],
    });
  });
}
// The whole row opens the card; the name is the button for keyboards and screen readers.
body.addEventListener('click', (event) => {
  const target = event.target as Element;
  if (target.closest('a') || window.getSelection()?.toString()) return;
  const button = target.closest('tr')?.querySelector<HTMLButtonElement>('[data-open]');
  if (button) openTool(Number(button.dataset.open), button);
});

/* Start ---------------------------------------------------------------------------- */
writeForm();
setMoreFilters(extraCount() > 0);
render();
if (initial.tool !== null) openTool(initial.tool, null);
