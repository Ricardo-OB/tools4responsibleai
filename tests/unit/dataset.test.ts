/**
 * Invariants of the real dataset (csv/final_resources_v2.csv, Appendix A of
 * the paper). The expected numbers are the ones published in the article, so
 * these tests also guard the interpretation of the spreadsheet.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRINCIPLE_IDS, STAGE_IDS, TOOL_TYPES } from '../../src/data/taxonomy.ts';
import { parseTools } from '../../src/data/tools.ts';

const { tools, issues } = parseTools(readFileSync('csv/final_resources_v2.csv', 'utf8'));
const byId = new Map(tools.map((tool) => [tool.id, tool]));

describe('dataset', () => {
  it('parses without errors or warnings', () => {
    expect(issues).toEqual([]);
  });

  it('contains the 352 resources of the review with ids 1–352', () => {
    expect(tools).toHaveLength(352);
    expect(tools.map((tool) => tool.id)).toEqual(Array.from({ length: 352 }, (_, index) => index + 1));
  });

  it('matches Table 5 of the paper (tools per life-cycle stage)', () => {
    const count = (stage: string) => tools.filter((tool) => tool.stages.includes(stage as never)).length;
    expect(Object.fromEntries(STAGE_IDS.map((stage) => [stage, count(stage)]))).toEqual({
      business: 101,
      planning: 113,
      data: 93,
      model: 89,
      evaluation: 159,
      deployment: 72,
    });
  });

  it('matches Table 5 of the paper (tools per high-level principle)', () => {
    const count = (principle: string) => tools.filter((tool) => tool.principles.includes(principle as never)).length;
    expect(Object.fromEntries(PRINCIPLE_IDS.map((principle) => [principle, count(principle)]))).toEqual({
      explicability: 124,
      justice: 167,
      'non-maleficence': 159,
      beneficence: 95,
      autonomy: 36,
      governance: 26,
    });
  });

  it('matches the example of Fig. 5: 92 tools for Explicability in Performance evaluation', () => {
    const matches = tools.filter((tool) =>
      tool.placements.some((p) => p.principle === 'explicability' && p.stage === 'evaluation'),
    );
    expect(matches).toHaveLength(92);
  });

  it('produces one dot per principle occurrence (741 dots)', () => {
    const placements = tools.flatMap((tool) => tool.placements);
    expect(placements).toHaveLength(741);
    const perPrinciple = Object.fromEntries(
      PRINCIPLE_IDS.map((principle) => [principle, placements.filter((p) => p.principle === principle).length]),
    );
    expect(perPrinciple).toEqual({
      explicability: 160,
      justice: 212,
      'non-maleficence': 198,
      beneficence: 106,
      autonomy: 39,
      governance: 26,
    });
    expect(placements.every((p) => (p.principle === 'governance') === (p.stage === null))).toBe(true);
  });

  it('only uses resource types with a known category', () => {
    expect(tools.flatMap((tool) => tool.types).filter((type) => !(type in TOOL_TYPES))).toEqual([]);
  });

  it('covers 2015–2022 with levels between 1 and 5', () => {
    expect(Math.min(...tools.map((tool) => tool.year))).toBe(2015);
    expect(Math.max(...tools.map((tool) => tool.year))).toBe(2022);
    const levels = tools.flatMap((tool) => (tool.level === null ? [] : [tool.level]));
    expect(levels.every((level) => level >= 1 && level <= 5)).toBe(true);
    expect(byId.get(1)!.level).toBe(4.7);
  });

  describe('regressions found in the original website', () => {
    it('tool 345 has its own dot (it was mislabelled as 344)', () => {
      expect(byId.get(345)!.placements).toEqual([{ principle: 'justice', stage: 'data' }]);
      expect(byId.get(344)!.placements.filter((p) => p.principle === 'justice')).toHaveLength(1);
    });

    it('dots drawn in the wrong stage follow the dataset', () => {
      expect(byId.get(143)!.placements).toEqual([{ principle: 'justice', stage: 'evaluation' }]);
      expect(byId.get(161)!.placements).toContainEqual({ principle: 'beneficence', stage: 'business' });
      expect(byId.get(272)!.placements).toContainEqual({ principle: 'explicability', stage: 'evaluation' });
      for (const id of [101, 102]) {
        expect(byId.get(id)!.placements).toContainEqual({ principle: 'non-maleficence', stage: 'planning' });
      }
    });

    it('"Time Series" tasks are recognised (they rendered as "undefined")', () => {
      expect(tools.filter((tool) => tool.tasks.includes('TS'))).toHaveLength(2);
    });

    it('multiple links are split (they rendered as a single broken link)', () => {
      expect(byId.get(6)!.links).toEqual([
        'https://sci-hub.ru/10.1007/s10676-018-9447-7',
        'https://markriedl.github.io/big-red-button/',
      ]);
    });
  });
});
