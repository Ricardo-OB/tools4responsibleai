import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { parseTools, type DataIssue } from '../src/data/tools.ts';

export const DATA_FILE = 'csv/final_resources_v2.csv';

const VIRTUAL_ID = 'virtual:tools-data';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

function formatIssue(issue: DataIssue): string {
  const where = issue.id === undefined ? `row ${issue.row}` : `row ${issue.row} (ID ${issue.id})`;
  return `${DATA_FILE} ${where}: ${issue.message}`;
}

/**
 * Exposes the spreadsheet of tools as `import tools from 'virtual:tools-data'`.
 *
 * The CSV stays the single source of truth: it is parsed and validated at build
 * time (invalid data fails the build with the offending rows) and the original
 * file is also published next to the site so it can be downloaded.
 */
export function toolsDataPlugin(): Plugin {
  const csvPath = resolve(DATA_FILE);

  return {
    name: 'tools-data',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      this.addWatchFile(csvPath);
      const { tools, issues } = parseTools(readFileSync(csvPath, 'utf8'));
      for (const issue of issues.filter((item) => item.level === 'warning')) this.warn(formatIssue(issue));
      const errors = issues.filter((item) => item.level === 'error');
      if (errors.length > 0) {
        this.error(`Invalid data in ${DATA_FILE}:\n${errors.map(formatIssue).join('\n')}`);
      }
      return `export default ${JSON.stringify(tools)};`;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: DATA_FILE, source: readFileSync(csvPath) });
    },
  };
}
