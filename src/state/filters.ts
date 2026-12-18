import {
  CATEGORY_IDS,
  CENTRE_PRINCIPLE,
  PRINCIPLE_IDS,
  SECTOR_IDS,
  STAGE_IDS,
  TASK_IDS,
  TOOL_TYPES,
  associatedLabel,
  typeLabel,
  type CategoryId,
  type PrincipleId,
  type SectorId,
  type StageId,
  type TaskId,
} from '../data/taxonomy.ts';
import type { Placement, Tool } from '../data/tools.ts';

/* ------------------------------------------------------------------ */
/* Text search                                                         */
/* ------------------------------------------------------------------ */

export function normalise(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

const haystacks = new WeakMap<Tool, string>();

function haystack(tool: Tool): string {
  let text = haystacks.get(tool);
  if (text === undefined) {
    text = normalise(
      [
        tool.name,
        tool.otherName,
        tool.authors,
        tool.types.join(' '),
        tool.languages.join(' '),
        tool.associatedPrinciples.join(' '),
        // The same values in the page language, so a search in Spanish finds them too.
        tool.types.map(typeLabel).join(' '),
        tool.associatedPrinciples.map(associatedLabel).join(' '),
      ].join(' '),
    );
    haystacks.set(tool, text);
  }
  return text;
}

/** "12" or "#12" matches the tool id; otherwise every word must appear in the tool's text fields. */
export function matchesQuery(tool: Tool, query: string): boolean {
  const trimmed = query.trim();
  if (trimmed === '') return true;
  const idMatch = /^#?(\d+)$/.exec(trimmed);
  if (idMatch) return tool.id === Number(idMatch[1]);
  const text = haystack(tool);
  return normalise(trimmed)
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/* ------------------------------------------------------------------ */
/* Typology explorer (home page)                                       */
/* ------------------------------------------------------------------ */

export interface ExplorerFilters {
  stage: StageId | null;
  principle: PrincipleId | null;
  query: string;
  /** "Number of tools" of the original site: a range of ids such as "1-150". */
  range: string | null;
}

export const EMPTY_FILTERS: ExplorerFilters = { stage: null, principle: null, query: '', range: null };

/** Whether a selection (stage, principle or search) is active; the range only hides dots. */
export function isFiltering(filters: ExplorerFilters): boolean {
  return filters.stage !== null || filters.principle !== null || filters.query.trim() !== '';
}

export interface IdRange {
  value: string;
  label: string;
  from: number;
  to: number;
}

/** Ranges of 150 ids, as in the original "Number of Tools" selector. */
export function idRanges(maxId: number, size = 150): IdRange[] {
  const ranges: IdRange[] = [];
  for (let from = 1; from <= maxId; from += size) {
    const to = Math.min(maxId, from + size - 1);
    ranges.push({ value: `${from}-${to}`, label: `${from} - ${to}`, from, to });
  }
  return ranges;
}

export function inRange(tool: Tool, range: string | null): boolean {
  if (range === null) return true;
  const [from, to] = range.split('-').map(Number) as [number, number];
  return tool.id >= from && tool.id <= to;
}

/**
 * Whether a dot matches the selection. Governance dots are not tied to a stage:
 * they match a stage when their tool works in that stage.
 */
export function placementMatches(tool: Tool, placement: Placement, filters: ExplorerFilters): boolean {
  if (filters.principle !== null && placement.principle !== filters.principle) return false;
  if (filters.stage !== null) {
    const inStage =
      placement.stage === filters.stage ||
      (placement.principle === CENTRE_PRINCIPLE && tool.stages.includes(filters.stage));
    if (!inStage) return false;
  }
  return matchesQuery(tool, filters.query);
}

export function toolMatches(tool: Tool, filters: ExplorerFilters): boolean {
  return (
    inRange(tool, filters.range) && tool.placements.some((placement) => placementMatches(tool, placement, filters))
  );
}

const oneOf = <T extends string>(values: readonly T[], value: string | null): T | null =>
  value !== null && (values as readonly string[]).includes(value) ? (value as T) : null;

const ids = (value: string | null): number[] => [
  ...new Set(
    (value ?? '')
      .split(',')
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0),
  ),
];

export interface ExplorerParams {
  filters: ExplorerFilters;
  /** Tool whose card is shown. */
  tool: number | null;
  /** Pinned tools. */
  pinned: number[];
}

export function readExplorerParams(params: URLSearchParams): ExplorerParams {
  const range = params.get('range');
  return {
    filters: {
      stage: oneOf(STAGE_IDS, params.get('stage')),
      principle: oneOf(PRINCIPLE_IDS, params.get('principle')),
      query: params.get('q') ?? '',
      range: range !== null && /^\d+-\d+$/.test(range) ? range : null,
    },
    tool: ids(params.get('tool'))[0] ?? null,
    pinned: ids(params.get('pinned')),
  };
}

export function writeExplorerParams(
  filters: ExplorerFilters,
  tool: number | null,
  pinned: readonly number[],
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.stage) params.set('stage', filters.stage);
  if (filters.principle) params.set('principle', filters.principle);
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.range) params.set('range', filters.range);
  if (tool !== null) params.set('tool', String(tool));
  if (pinned.length > 0) params.set('pinned', pinned.join(','));
  return params;
}

/* ------------------------------------------------------------------ */
/* Table of all tools                                                  */
/* ------------------------------------------------------------------ */

export const SORT_KEYS = ['id', 'name', 'level', 'year'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface TableFilters {
  query: string;
  stage: StageId | null;
  principle: PrincipleId | null;
  task: TaskId | null;
  sector: SectorId | null;
  category: CategoryId | null;
  language: string | null;
  minLevel: number | null;
  sort: SortKey;
  descending: boolean;
}

export const DEFAULT_TABLE_FILTERS: TableFilters = {
  query: '',
  stage: null,
  principle: null,
  task: null,
  sector: null,
  category: null,
  language: null,
  minLevel: null,
  sort: 'id',
  descending: false,
};

export function toolCategories(tool: Tool): CategoryId[] {
  const categories = new Set<CategoryId>();
  for (const type of tool.types) {
    const category = TOOL_TYPES[type];
    if (category) categories.add(category);
  }
  return CATEGORY_IDS.filter((id) => categories.has(id));
}

export function tableMatches(tool: Tool, filters: TableFilters): boolean {
  return (
    matchesQuery(tool, filters.query) &&
    (filters.stage === null || tool.stages.includes(filters.stage)) &&
    (filters.principle === null || tool.principles.includes(filters.principle)) &&
    (filters.task === null || tool.tasks.includes(filters.task)) &&
    (filters.sector === null || tool.sectors.includes(filters.sector)) &&
    (filters.category === null || toolCategories(tool).includes(filters.category)) &&
    (filters.language === null || tool.languages.includes(filters.language)) &&
    (filters.minLevel === null || (tool.level !== null && tool.level >= filters.minLevel))
  );
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

export function sortTools(tools: readonly Tool[], key: SortKey, descending: boolean): Tool[] {
  const direction = descending ? -1 : 1;
  const compare = (a: Tool, b: Tool): number => {
    switch (key) {
      case 'name':
        return collator.compare(a.name, b.name);
      case 'year':
        return a.year - b.year;
      case 'level':
        // Tools without a level always go last.
        if (a.level === null || b.level === null) return a.level === b.level ? 0 : a.level === null ? 1 : -1;
        return a.level - b.level;
      default:
        return a.id - b.id;
    }
  };
  return [...tools].sort((a, b) => {
    const nullLevel = key === 'level' && (a.level === null || b.level === null);
    const primary = nullLevel ? compare(a, b) : direction * compare(a, b);
    return primary || a.id - b.id;
  });
}

export function applyTableFilters(tools: readonly Tool[], filters: TableFilters): Tool[] {
  return sortTools(
    tools.filter((tool) => tableMatches(tool, filters)),
    filters.sort,
    filters.descending,
  );
}

export function activeFilterCount(filters: TableFilters): number {
  return [
    filters.stage,
    filters.principle,
    filters.task,
    filters.sector,
    filters.category,
    filters.language,
    filters.minLevel,
  ].filter((value) => value !== null).length;
}

export function readTableParams(
  params: URLSearchParams,
  languages: readonly string[],
): { filters: TableFilters; tool: number | null } {
  const minLevel = Number(params.get('level'));
  const sort = oneOf(SORT_KEYS, params.get('sort')) ?? 'id';
  const tool = Number(params.get('tool'));
  return {
    filters: {
      query: params.get('q') ?? '',
      stage: oneOf(STAGE_IDS, params.get('stage')),
      principle: oneOf(PRINCIPLE_IDS, params.get('principle')),
      task: oneOf(TASK_IDS, params.get('task')),
      sector: oneOf(SECTOR_IDS, params.get('sector')),
      category: oneOf(CATEGORY_IDS, params.get('category')),
      language: oneOf(languages, params.get('language')),
      minLevel: [1, 2, 3, 4, 5].includes(minLevel) ? minLevel : null,
      sort,
      descending: params.get('order') === 'desc',
    },
    tool: Number.isInteger(tool) && tool > 0 ? tool : null,
  };
}

export function writeTableParams(filters: TableFilters, tool: number | null): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.stage) params.set('stage', filters.stage);
  if (filters.principle) params.set('principle', filters.principle);
  if (filters.task) params.set('task', filters.task);
  if (filters.sector) params.set('sector', filters.sector);
  if (filters.category) params.set('category', filters.category);
  if (filters.language) params.set('language', filters.language);
  if (filters.minLevel !== null) params.set('level', String(filters.minLevel));
  if (filters.sort !== 'id') params.set('sort', filters.sort);
  if (filters.descending) params.set('order', 'desc');
  if (tool !== null) params.set('tool', String(tool));
  return params;
}

/** Replaces the query string without adding a history entry. */
export function replaceUrlParams(params: URLSearchParams): void {
  const query = params.toString();
  const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
  window.history.replaceState(window.history.state, '', url);
}
