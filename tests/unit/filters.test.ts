import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseTools } from '../../src/data/tools.ts';
import {
  DEFAULT_TABLE_FILTERS,
  EMPTY_FILTERS,
  applyTableFilters,
  idRanges,
  matchesQuery,
  readExplorerParams,
  readTableParams,
  toolCategories,
  toolMatches,
  writeExplorerParams,
  writeTableParams,
  type ExplorerFilters,
} from '../../src/state/filters.ts';

const { tools } = parseTools(readFileSync('csv/final_resources_v2.csv', 'utf8'));
const byId = new Map(tools.map((tool) => [tool.id, tool]));
const count = (filters: Partial<ExplorerFilters>) =>
  tools.filter((tool) => toolMatches(tool, { ...EMPTY_FILTERS, ...filters })).length;

describe('matchesQuery', () => {
  it('matches ids exactly', () => {
    expect(matchesQuery(byId.get(12)!, '12')).toBe(true);
    expect(matchesQuery(byId.get(12)!, '#12')).toBe(true);
    expect(matchesQuery(byId.get(112)!, '12')).toBe(false);
  });

  it('ignores case and accents and requires every word', () => {
    const tool = { ...byId.get(1)!, name: 'Guía de Ética', authors: 'Ana Pérez' };
    expect(matchesQuery(tool, 'guia etica')).toBe(true);
    expect(matchesQuery(tool, 'PEREZ')).toBe(true);
    expect(matchesQuery(tool, 'guia fairness')).toBe(false);
  });
});

describe('id ranges ("Number of tools")', () => {
  it('splits the ids in groups of 150 like the original selector', () => {
    expect(idRanges(352).map((range) => range.value)).toEqual(['1-150', '151-300', '301-352']);
    expect(count({ range: '301-352' })).toBe(52);
    expect(count({ range: '1-150', principle: 'governance' })).toBe(15);
  });
});

describe('toolMatches (typology explorer)', () => {
  it('reproduces the counts of the paper for stage × principle', () => {
    expect(count({ stage: 'evaluation', principle: 'explicability' })).toBe(92);
    expect(count({ stage: 'evaluation', principle: 'justice' })).toBe(58);
    expect(count({ stage: 'planning' })).toBe(113);
    expect(count({ principle: 'autonomy' })).toBe(36);
    expect(count({})).toBe(352);
  });

  it('matches governance tools through the stages they work in', () => {
    expect(count({ principle: 'governance' })).toBe(26);
    expect(count({ principle: 'governance', stage: 'business' })).toBe(18);
  });

  it('combines the search with the selection', () => {
    const name = byId.get(143)!.name;
    expect(count({ stage: 'evaluation', principle: 'justice', query: name })).toBe(1);
    expect(count({ stage: 'planning', principle: 'justice', query: name })).toBe(0);
  });
});

describe('URL state', () => {
  it('round-trips the explorer state and ignores invalid values', () => {
    const params = writeExplorerParams(
      { stage: 'data', principle: 'justice', query: ' bias ', range: '151-300' },
      12,
      [42, 7],
    );
    expect(params.toString()).toBe('stage=data&principle=justice&q=bias&range=151-300&tool=12&pinned=42%2C7');
    expect(readExplorerParams(params)).toEqual({
      filters: { stage: 'data', principle: 'justice', query: 'bias', range: '151-300' },
      tool: 12,
      pinned: [42, 7],
    });
    expect(readExplorerParams(new URLSearchParams('stage=nope&tool=-1&pinned=x,3,3&range=x'))).toEqual({
      filters: EMPTY_FILTERS,
      tool: null,
      pinned: [3],
    });
  });

  it('round-trips the table state', () => {
    const filters = {
      ...DEFAULT_TABLE_FILTERS,
      task: 'NLP' as const,
      minLevel: 4,
      sort: 'year' as const,
      descending: true,
    };
    const params = writeTableParams(filters, null);
    expect(params.toString()).toBe('task=NLP&level=4&sort=year&order=desc');
    expect(readTableParams(params, ['Python']).filters).toEqual(filters);
  });
});

describe('applyTableFilters', () => {
  it('filters by resource category using the classification of the paper', () => {
    expect(toolCategories({ ...byId.get(1)!, types: ['Article', 'Code'] })).toEqual(['technical', 'non-technical']);
    const technical = applyTableFilters(tools, { ...DEFAULT_TABLE_FILTERS, category: 'technical' });
    expect(technical.length).toBeGreaterThan(0);
    expect(technical.every((tool) => toolCategories(tool).includes('technical'))).toBe(true);
  });

  it('sorts by level keeping tools without a level last in both directions', () => {
    for (const descending of [false, true]) {
      const sorted = applyTableFilters(tools, { ...DEFAULT_TABLE_FILTERS, sort: 'level', descending });
      const levels = sorted.map((tool) => tool.level);
      const firstNull = levels.indexOf(null);
      expect(levels.slice(firstNull).every((level) => level === null)).toBe(true);
      const numbers = levels.slice(0, firstNull) as number[];
      expect(numbers).toEqual([...numbers].sort((a, b) => (descending ? b - a : a - b)));
    }
  });

  it('applies the minimum level of development', () => {
    const advanced = applyTableFilters(tools, { ...DEFAULT_TABLE_FILTERS, minLevel: 4 });
    expect(advanced.every((tool) => tool.level !== null && tool.level >= 4)).toBe(true);
  });
});
