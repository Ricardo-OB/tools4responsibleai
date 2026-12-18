import { describe, expect, it } from 'vitest';
import { levelLabel } from '../../src/data/taxonomy.ts';
import { CSV_COLUMNS, parseLevel, parseTools, splitList } from '../../src/data/tools.ts';

const HEADER = CSV_COLUMNS.join(',');

function csvRow(overrides: Partial<Record<(typeof CSV_COLUMNS)[number], string>> = {}): string {
  const values: Record<string, string> = {
    ID: '1',
    Name: 'Tool',
    'Article / Other Name': '',
    Description: '',
    'AI Life Cycle Stage': 'Planning and design',
    'High Level Principle': 'Justice',
    'Associated Principles': 'Fairness; Equity',
    Task: 'Does not apply',
    'Level of Development': '4,2',
    Sector: 'Academic',
    'Tool Type': 'Code',
    'Programming Language': 'Python',
    'DOI / URL': 'https://example.org/tool',
    Year: '2020',
    'Authors / Owners': 'Jane Doe ',
    'Other Links': '',
    ...overrides,
  };
  return CSV_COLUMNS.map((column) => `"${values[column]!.replaceAll('"', '""')}"`).join(',');
}

function parse(...rows: string[]) {
  return parseTools([HEADER, ...rows].join('\n'));
}

describe('helpers', () => {
  it('splitList trims and drops empty values', () => {
    expect(splitList(' Privacy;  Security ;; ')).toEqual(['Privacy', 'Security']);
  });

  it('parseLevel accepts decimal commas and "Does not apply"', () => {
    expect(parseLevel('4,7')).toBe(4.7);
    expect(parseLevel('4.7')).toBe(4.7);
    expect(parseLevel('4')).toBe(4);
    expect(parseLevel('Does not apply')).toBeNull();
    expect(parseLevel('high')).toBeUndefined();
  });

  it('levelLabel names ranks and ranges between ranks', () => {
    expect(levelLabel(4)).toBe('High');
    expect(levelLabel(4.7)).toBe('High–Advanced');
    expect(levelLabel(3.5)).toBe('Intermediate–High');
    expect(levelLabel(5)).toBe('Advanced');
  });
});

describe('parseTools', () => {
  it('normalises a valid row', () => {
    const { tools, issues } = parse(csvRow());
    expect(issues).toEqual([]);
    expect(tools[0]).toMatchObject({
      id: 1,
      name: 'Tool',
      stages: ['planning'],
      principles: ['justice'],
      placements: [{ principle: 'justice', stage: 'planning' }],
      associatedPrinciples: ['Fairness', 'Equity'],
      tasks: [],
      level: 4.2,
      sectors: ['academic'],
      types: ['Code'],
      languages: ['Python'],
      year: 2020,
      authors: 'Jane Doe',
      links: [],
    });
  });

  it('pairs principles with stages in order and keeps Governance stage-less', () => {
    const { tools, issues } = parse(
      csvRow({
        'High Level Principle': 'Beneficence; Non-Maleficence; Justice; Governance',
        'AI Life Cycle Stage': 'Businness and problem understanding; Planning and design; Planning and design',
      }),
    );
    expect(issues).toEqual([]);
    expect(tools[0]!.placements).toEqual([
      { principle: 'beneficence', stage: 'business' },
      { principle: 'non-maleficence', stage: 'planning' },
      { principle: 'justice', stage: 'planning' },
      { principle: 'governance', stage: null },
    ]);
    expect(tools[0]!.stages).toEqual(['business', 'planning']);
    expect(tools[0]!.principles).toEqual(['justice', 'non-maleficence', 'beneficence', 'governance']);
  });

  it('accepts both spellings of time series and splits links on blank lines', () => {
    const { tools, issues } = parse(
      csvRow({
        Task: 'Regression; Time Series; Times Series',
        'Other Links': 'https://a.example/x\n\nhttps://b.example/y',
      }),
    );
    expect(issues).toEqual([]);
    expect(tools[0]!.tasks).toEqual(['R', 'TS']);
    expect(tools[0]!.links).toEqual(['https://a.example/x', 'https://b.example/y']);
  });

  it('reports a principle/stage count mismatch as an error', () => {
    const { issues } = parse(csvRow({ 'High Level Principle': 'Justice; Autonomy' }));
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ level: 'error', row: 2, id: 1 });
  });

  it('reports unknown stages, invalid levels, years and URLs', () => {
    const { issues } = parse(
      csvRow({ 'AI Life Cycle Stage': 'Testing', 'Level of Development': '7', Year: 'n/a', 'DOI / URL': 'not a url' }),
    );
    const messages = issues.filter((issue) => issue.level === 'error').map((issue) => issue.message);
    expect(messages.some((message) => message.includes('Unknown AI life cycle stage'))).toBe(true);
    expect(messages.some((message) => message.includes('Invalid level'))).toBe(true);
    expect(messages.some((message) => message.includes('Invalid year'))).toBe(true);
    expect(messages.some((message) => message.includes('Invalid DOI'))).toBe(true);
  });

  it('reports duplicated ids and missing columns', () => {
    expect(parse(csvRow(), csvRow()).issues.some((issue) => issue.message === 'Duplicated ID 1')).toBe(true);
    expect(parseTools('ID,Name\n1,x').issues[0]).toMatchObject({ level: 'error', row: 1 });
  });

  it('warns about unknown tool types and invalid links but keeps the tool', () => {
    const { tools, issues } = parse(csvRow({ 'Tool Type': 'Code; Hologram', 'Other Links': 'ftp://x.example' }));
    expect(tools).toHaveLength(1);
    expect(issues.map((issue) => issue.level)).toEqual(['warning', 'warning']);
    expect(tools[0]!.links).toEqual([]);
  });
});
