import data from 'virtual:tools-data';
import type { Tool } from './tools.ts';

/**
 * The tools of the typology, parsed and validated at build time from
 * csv/final_resources_v2.csv by build/tools-data-plugin.ts.
 */
export const tools = data as readonly Tool[];
