import { parseCsv } from './csv.ts';
import {
  CENTRE_PRINCIPLE,
  NOT_APPLICABLE,
  PRINCIPLE_IDS,
  STAGE_IDS,
  TOOL_TYPES,
  principleFromCsv,
  sectorFromCsv,
  stageFromCsv,
  taskFromCsv,
  type PrincipleId,
  type SectorId,
  type StageId,
  type TaskId,
} from './taxonomy.ts';

/** One dot of the diagram: a (principle, stage) pair addressed by a tool. */
export interface Placement {
  principle: PrincipleId;
  /** `null` only for Governance, which is not tied to a stage. */
  stage: StageId | null;
}

export interface Tool {
  id: number;
  name: string;
  otherName: string;
  description: string;
  /** Unique stages, in life-cycle order. */
  stages: StageId[];
  /** Unique principles, from the outer ring to the centre. */
  principles: PrincipleId[];
  /** Dots of the diagram. The CSV lists principles and stages as parallel lists. */
  placements: Placement[];
  associatedPrinciples: string[];
  tasks: TaskId[];
  /** Level of development, 1–5, or `null` when it does not apply. */
  level: number | null;
  sectors: SectorId[];
  types: string[];
  languages: string[];
  url: string;
  year: number;
  authors: string;
  links: string[];
}

export interface DataIssue {
  level: 'error' | 'warning';
  /** 1-based line of the record in the spreadsheet (the header is row 1). */
  row: number;
  id?: number;
  message: string;
}

export const CSV_COLUMNS = [
  'ID',
  'Name',
  'Article / Other Name',
  'Description',
  'AI Life Cycle Stage',
  'High Level Principle',
  'Associated Principles',
  'Task',
  'Level of Development',
  'Sector',
  'Tool Type',
  'Programming Language',
  'DOI / URL',
  'Year',
  'Authors / Owners',
  'Other Links',
] as const;

type Column = (typeof CSV_COLUMNS)[number];

/** Splits a `;`-separated cell into trimmed, non-empty values. */
export function splitList(value: string): string[] {
  return value
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part !== '');
}

export function unique<T>(values: Iterable<T>): T[] {
  return [...new Set(values)];
}

/** Parses "4,7" / "4.7" / "4" into a number; `null` for "Does not apply". */
export function parseLevel(value: string): number | null | undefined {
  const text = value.trim();
  if (text === '' || text.toLowerCase() === NOT_APPLICABLE.toLowerCase()) return null;
  if (!/^\d+([.,]\d+)?$/.test(text)) return undefined;
  return Number(text.replace(',', '.'));
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function isNotApplicable(value: string): boolean {
  return value.trim().toLowerCase() === NOT_APPLICABLE.toLowerCase();
}

const stageOrder = new Map(STAGE_IDS.map((id, index) => [id, index]));
const principleOrder = new Map(PRINCIPLE_IDS.map((id, index) => [id, index]));

/**
 * Parses and validates the spreadsheet of resources (Appendix A of the paper).
 * Errors make the data unusable (the build fails); warnings are reported but the
 * affected value is dropped or kept as-is.
 */
export function parseTools(csvText: string): { tools: Tool[]; issues: DataIssue[] } {
  const issues: DataIssue[] = [];
  const records = parseCsv(csvText);
  const header = records.shift() ?? [];

  const missing = CSV_COLUMNS.filter((column) => !header.includes(column));
  if (missing.length > 0) {
    issues.push({ level: 'error', row: 1, message: `Missing column(s): ${missing.join(', ')}` });
    return { tools: [], issues };
  }
  const columnIndex = new Map(header.map((name, index) => [name, index]));

  const tools: Tool[] = [];
  const seenIds = new Set<number>();

  records.forEach((record, index) => {
    const row = index + 2;
    const cell = (column: Column) => (record[columnIndex.get(column)!] ?? '').trim();
    const report = (level: DataIssue['level'], message: string, id?: number) =>
      issues.push(id === undefined ? { level, row, message } : { level, row, id, message });

    if (record.length !== header.length) {
      report('error', `Expected ${header.length} fields but found ${record.length}`);
      return;
    }

    const id = Number(cell('ID'));
    if (!Number.isInteger(id) || id <= 0) {
      report('error', `Invalid ID "${cell('ID')}"`);
      return;
    }
    if (seenIds.has(id)) report('error', `Duplicated ID ${id}`, id);
    seenIds.add(id);

    const name = cell('Name');
    if (name === '') report('error', 'Empty name', id);

    // --- Stages and principles: two parallel lists --------------------------
    const stageList: StageId[] = [];
    for (const value of splitList(cell('AI Life Cycle Stage'))) {
      const stage = stageFromCsv.get(value.toLowerCase());
      if (stage) stageList.push(stage);
      else report('error', `Unknown AI life cycle stage "${value}"`, id);
    }
    const principleList: PrincipleId[] = [];
    for (const value of splitList(cell('High Level Principle'))) {
      const principle = principleFromCsv.get(value.toLowerCase());
      if (principle) principleList.push(principle);
      else report('error', `Unknown high level principle "${value}"`, id);
    }
    if (principleList.length === 0) report('error', 'No high level principle', id);

    const staged = principleList.filter((principle) => principle !== CENTRE_PRINCIPLE);
    if (staged.length !== stageList.length) {
      report(
        'error',
        `The ${staged.length} principle(s) other than Governance must pair one-to-one with the ${stageList.length} stage(s)`,
        id,
      );
    }

    const placements: Placement[] = [];
    const seenPairs = new Set<string>();
    let stageCursor = 0;
    for (const principle of principleList) {
      const stage = principle === CENTRE_PRINCIPLE ? null : (stageList[stageCursor++] ?? null);
      if (principle !== CENTRE_PRINCIPLE && stage === null) continue;
      const key = `${principle}|${stage}`;
      if (seenPairs.has(key)) {
        report('warning', `Repeated pair ${principle} × ${stage ?? 'all stages'} (ignored)`, id);
        continue;
      }
      seenPairs.add(key);
      placements.push({ principle, stage });
    }

    // --- Other categorical fields ---------------------------------------------
    const tasks: TaskId[] = [];
    if (!isNotApplicable(cell('Task'))) {
      for (const value of splitList(cell('Task'))) {
        const task = taskFromCsv.get(value.toLowerCase());
        if (task) tasks.push(task);
        else report('warning', `Unknown task "${value}" (ignored)`, id);
      }
    }

    const sectors: SectorId[] = [];
    for (const value of splitList(cell('Sector'))) {
      const sector = sectorFromCsv.get(value.toLowerCase());
      if (sector) sectors.push(sector);
      else report('warning', `Unknown sector "${value}" (ignored)`, id);
    }
    if (sectors.length === 0) report('warning', 'No sector', id);

    const types = unique(splitList(cell('Tool Type')));
    for (const type of types) {
      if (!(type in TOOL_TYPES)) report('warning', `Unknown tool type "${type}" (shown without category)`, id);
    }
    if (types.length === 0) report('warning', 'No tool type', id);

    const languages = isNotApplicable(cell('Programming Language'))
      ? []
      : unique(splitList(cell('Programming Language')));

    const level = parseLevel(cell('Level of Development'));
    if (level === undefined || (level !== null && (level < 1 || level > 5))) {
      report(
        'error',
        `Invalid level of development "${cell('Level of Development')}" (expected 1–5 or "${NOT_APPLICABLE}")`,
        id,
      );
    }

    const year = Number(cell('Year'));
    if (!Number.isInteger(year) || year < 1900 || year > 2100) report('error', `Invalid year "${cell('Year')}"`, id);

    const url = cell('DOI / URL');
    if (!isHttpUrl(url)) report('error', `Invalid DOI / URL "${url}"`, id);

    const links: string[] = [];
    for (const link of cell('Other Links').split(/\s+/).filter(Boolean)) {
      if (isHttpUrl(link)) links.push(link);
      else report('warning', `Invalid link "${link}" (ignored)`, id);
    }

    tools.push({
      id,
      name,
      otherName: cell('Article / Other Name'),
      description: cell('Description'),
      stages: unique(stageList).sort((a, b) => stageOrder.get(a)! - stageOrder.get(b)!),
      principles: unique(principleList).sort((a, b) => principleOrder.get(a)! - principleOrder.get(b)!),
      placements,
      associatedPrinciples: unique(splitList(cell('Associated Principles'))),
      tasks: unique(tasks),
      level: level ?? null,
      sectors: unique(sectors),
      types,
      languages,
      url,
      year,
      authors: cell('Authors / Owners').replace(/\s+/g, ' '),
      links: unique(links.filter((link) => link !== url)),
    });
  });

  tools.sort((a, b) => a.id - b.id);
  return { tools, issues };
}
