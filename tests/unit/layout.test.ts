import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRINCIPLES } from '../../src/data/taxonomy.ts';
import { parseTools, type Tool } from '../../src/data/tools.ts';
import {
  GEOMETRY,
  badgeObstacle,
  dividerAngles,
  ringRadii,
  sectorPath,
  stageAngles,
} from '../../src/diagram/geometry.ts';
import { distribute, layoutDiagram } from '../../src/diagram/layout.ts';

const { tools } = parseTools(readFileSync('csv/final_resources_v2.csv', 'utf8'));
const layout = layoutDiagram(tools);
const dots = layout.flatMap((cell) => cell.dots);
const EPS = 1e-6;

/** Angle clockwise from 12 o'clock, in [0, 2π). */
function angleOf(x: number, y: number): number {
  const angle = Math.atan2(x, -y);
  return angle < 0 ? angle + 2 * Math.PI : angle;
}

function insideArc(angle: number, start: number, end: number): boolean {
  const turn = 2 * Math.PI;
  const normalise = (value: number) => ((value % turn) + turn) % turn;
  return normalise(angle - start) <= normalise(end - start) + EPS;
}

describe('geometry', () => {
  it('keeps the proportions and the stage sectors of the original typology', () => {
    expect(ringRadii('explicability')).toEqual({ inner: 350, outer: 425 });
    expect(ringRadii('autonomy')).toEqual({ inner: 50, outer: 125 });
    expect(ringRadii('governance')).toEqual({ inner: 0, outer: 50 });
    const width = (stage: Parameters<typeof stageAngles>[0]) => {
      const { start, end } = stageAngles(stage);
      return Math.round(((end - start) * 180) / Math.PI);
    };
    expect([width('business'), width('planning'), width('data'), width('model')]).toEqual([70, 55, 55, 70]);
    expect(dividerAngles()).toHaveLength(6);
  });
});

describe('distribute', () => {
  it('splits proportionally and never exceeds a capacity', () => {
    expect(distribute(10, [5, 5])).toEqual([5, 5]);
    expect(distribute(7, [10, 4])).toEqual([5, 2]);
    expect(distribute(3, [1, 1, 10])).toEqual([0, 0, 3]);
    expect(distribute(4, [1, 1, 2])).toEqual([1, 1, 2]);
    expect(distribute(0, [3, 3])).toEqual([0, 0]);
  });
});

describe('layoutDiagram', () => {
  it('draws exactly one dot per (tool, principle, stage) placement', () => {
    expect(dots).toHaveLength(tools.reduce((sum, tool) => sum + tool.placements.length, 0));
    const keys = new Set(dots.map((dot) => `${dot.toolId}|${dot.principle}|${dot.stage}`));
    expect(keys.size).toBe(dots.length);
  });

  it('keeps every dot inside its ring and its stage sector, away from the borders', () => {
    for (const dot of dots) {
      const radius = Math.hypot(dot.x, dot.y);
      const { inner, outer } = ringRadii(dot.principle);
      expect(radius).toBeLessThanOrEqual(outer - GEOMETRY.ringEdge + 0.01);
      if (dot.stage === null) {
        expect(radius).toBeGreaterThanOrEqual(GEOMETRY.hole - 0.01);
        continue;
      }
      expect(radius).toBeGreaterThanOrEqual(inner + GEOMETRY.ringEdge - 0.01);
      const { start, end } = stageAngles(dot.stage);
      const margin = (GEOMETRY.edge - 0.02) / radius;
      expect(insideArc(angleOf(dot.x, dot.y), start + margin, end - margin)).toBe(true);
    }
  });

  it('never lets two dots overlap', () => {
    let minimum = Infinity;
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        minimum = Math.min(minimum, Math.hypot(dots[i]!.x - dots[j]!.x, dots[i]!.y - dots[j]!.y));
      }
    }
    expect(minimum).toBeGreaterThanOrEqual(2 * GEOMETRY.dot + 1 - 0.05);
  });

  it('keeps every dot clear of the badges that name the rings', () => {
    for (const principle of PRINCIPLES) {
      const badge = badgeObstacle(principle.id, principle.abbr);
      // The badges sit at 12 o'clock: an axis-aligned box above the centre.
      const box = {
        left: -badge.halfWidth,
        right: badge.halfWidth,
        top: -badge.radius - badge.halfHeight,
        bottom: -badge.radius + badge.halfHeight,
      };
      for (const dot of dots) {
        const dx = Math.max(box.left - dot.x, 0, dot.x - box.right);
        const dy = Math.max(box.top - dot.y, 0, dot.y - box.bottom);
        expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(GEOMETRY.dot);
      }
    }
  });

  it('is deterministic and independent of the input order', () => {
    expect(layoutDiagram([...tools].reverse())).toEqual(layout);
  });

  it('places a newly added tool without any manual coordinates', () => {
    const extra: Tool = { ...tools[0]!, id: 999, placements: [{ principle: 'autonomy', stage: 'evaluation' }] };
    const cell = layoutDiagram([...tools, extra]).find(
      (item) => item.cell.principle === 'autonomy' && item.cell.stage === 'evaluation',
    )!;
    expect(cell.dots.map((dot) => dot.toolId)).toEqual([999]);
  });
});

describe('sectorPath', () => {
  it('builds closed annular sectors and full rings', () => {
    expect(sectorPath(100, 200, 0, Math.PI / 3)).toMatch(/^M .* A 200 200 0 0 1 .* L .* A 100 100 0 0 0 .* Z$/);
    expect(sectorPath(0, 50, 0, 2 * Math.PI)).toMatch(/^M 0 -50 A 50 50 0 1 1 0 50/);
  });
});
