import { LAYOUT_BADGE, type PrincipleId, type StageId } from '../data/taxonomy.ts';
import type { Tool } from '../data/tools.ts';
import { GEOMETRY, allCells, badgeObstacle, polar, type Cell, type Obstacle } from './geometry.ts';

/**
 * Automatic placement of the dots.
 *
 * Each (principle, stage) cell is an annular sector (Governance is a disc).
 * Its dots, ordered by tool id, are laid out on concentric rows, outer row
 * first and clockwise. The spacing is the largest one that still fits every
 * dot, and the rows skip the badge that names each ring, so dots never overlap
 * each other or the badges and always stay inside their cell: adding a row to
 * the CSV is enough to place a new tool.
 */

export interface Dot {
  toolId: number;
  principle: PrincipleId;
  stage: StageId | null;
  x: number;
  y: number;
}

export interface CellLayout {
  cell: Cell;
  dots: Dot[];
  /** Minimum centre-to-centre distance guaranteed between the cell's dots. */
  spacing: number;
}

type Interval = [number, number];

const TURN = 2 * Math.PI;
const MIN_SPACING = 2 * GEOMETRY.dot + 1;
const MAX_SPACING = 120;
const STEP = 0.25;
/** Extra clearance around a badge. */
const BADGE_MARGIN = 3;

/** Splits `total` items over slots proportionally to their capacity (largest remainder). */
export function distribute(total: number, capacities: number[]): number[] {
  const capacity = capacities.reduce((sum, value) => sum + value, 0);
  if (total === 0 || capacity === 0) return capacities.map(() => 0);
  const exact = capacities.map((value) => (total * value) / capacity);
  const counts = exact.map(Math.floor);
  let left = total - counts.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  while (left > 0) {
    let progressed = false;
    for (const { index } of order) {
      if (left === 0) break;
      if (counts[index]! < capacities[index]!) {
        counts[index]!++;
        left--;
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  return counts;
}

const isFullTurn = ([start, end]: Interval) => end - start >= TURN - 1e-9;

function subtract(intervals: Interval[], from: number, to: number, circular: boolean): Interval[] {
  const windows: Interval[] = circular
    ? [
        [from, to],
        [from + TURN, to + TURN],
        [from - TURN, to - TURN],
      ]
    : [[from, to]];
  let result = intervals;
  for (const [a, b] of windows) {
    result = result.flatMap(([start, end]): Interval[] => {
      if (b <= start || a >= end) return [[start, end]];
      const parts: Interval[] = [];
      if (a > start) parts.push([start, a]);
      if (b < end) parts.push([b, end]);
      return parts;
    });
  }
  return result;
}

/** Angular intervals where dots of a row at `radius` may go. */
export function rowIntervals(cell: Cell, radius: number, obstacles: readonly Obstacle[]): Interval[] {
  const disc = cell.stage === null;
  const margin = GEOMETRY.edge / radius;
  let intervals: Interval[] = disc ? [[0, TURN]] : [[cell.start + margin, cell.end - margin]];
  for (const obstacle of obstacles) {
    if (Math.abs(radius - obstacle.radius) >= obstacle.halfHeight + GEOMETRY.dot + BADGE_MARGIN) continue;
    const half = (obstacle.halfWidth + GEOMETRY.dot + BADGE_MARGIN) / radius;
    intervals = subtract(intervals, obstacle.angle - half, obstacle.angle + half, disc);
  }
  return intervals.filter(([start, end]) => end > start);
}

function capacityOf(interval: Interval, radius: number, spacing: number): number {
  const length = isFullTurn(interval) ? TURN * radius : (interval[1] - interval[0]) * radius;
  return Math.max(0, Math.floor(length / spacing));
}

interface Row {
  radius: number;
  intervals: Interval[];
  capacities: number[];
}

function layoutRows(
  cell: Cell,
  count: number,
  obstacles: readonly Obstacle[],
): { rows: Row[]; counts: number[]; spacing: number } {
  const rMin = cell.stage === null ? GEOMETRY.hole : cell.inner + GEOMETRY.ringEdge;
  const rMax = cell.outer - GEOMETRY.ringEdge;

  for (let spacing = MAX_SPACING; spacing >= MIN_SPACING; spacing -= STEP) {
    const rowCount = Math.max(1, Math.floor((rMax - rMin) / spacing) + 1);
    const radii =
      rowCount === 1
        ? [(rMin + rMax) / 2]
        : Array.from({ length: rowCount }, (_, i) => rMax - (i * (rMax - rMin)) / (rowCount - 1));
    const rows = radii.map((radius) => {
      const intervals = rowIntervals(cell, radius, obstacles);
      return { radius, intervals, capacities: intervals.map((interval) => capacityOf(interval, radius, spacing)) };
    });
    const rowCapacities = rows.map((row) => row.capacities.reduce((sum, value) => sum + value, 0));
    if (rowCapacities.reduce((sum, value) => sum + value, 0) >= count) {
      return { rows, counts: distribute(count, rowCapacities), spacing };
    }
  }
  throw new Error(`Cannot fit ${count} dots in ${cell.principle} × ${cell.stage ?? 'centre'} without overlapping`);
}

function positionsInCell(
  cell: Cell,
  count: number,
  obstacles: readonly Obstacle[],
): { points: { x: number; y: number }[]; spacing: number } {
  if (count === 0) return { points: [], spacing: Infinity };
  const { rows, counts, spacing } = layoutRows(cell, count, obstacles);
  const points: { x: number; y: number }[] = [];
  rows.forEach((row, rowIndex) => {
    const perInterval = distribute(counts[rowIndex]!, row.capacities);
    row.intervals.forEach((interval, intervalIndex) => {
      const n = perInterval[intervalIndex]!;
      if (n === 0) return;
      const [start, end] = interval;
      if (isFullTurn(interval)) {
        const offset = rowIndex % 2 === 0 ? 0 : 0.5;
        for (let j = 0; j < n; j++) points.push(polar(row.radius, start + ((j + offset) * TURN) / n));
      } else {
        for (let j = 0; j < n; j++) points.push(polar(row.radius, start + ((j + 0.5) * (end - start)) / n));
      }
    });
  });
  return { points, spacing };
}

export function layoutDiagram(tools: readonly Tool[]): CellLayout[] {
  const key = (principle: PrincipleId, stage: StageId | null) => `${principle}|${stage}`;
  const members = new Map<string, { toolId: number; principle: PrincipleId; stage: StageId | null }[]>();
  for (const tool of tools) {
    for (const { principle, stage } of tool.placements) {
      const list = members.get(key(principle, stage)) ?? [];
      list.push({ toolId: tool.id, principle, stage });
      members.set(key(principle, stage), list);
    }
  }

  const round = (value: number) => Math.round(value * 100) / 100;
  return allCells().map((cell) => {
    const list = (members.get(key(cell.principle, cell.stage)) ?? []).sort((a, b) => a.toolId - b.toolId);
    const obstacles = [badgeObstacle(cell.principle, LAYOUT_BADGE[cell.principle])];
    const { points, spacing } = positionsInCell(cell, list.length, obstacles);
    return {
      cell,
      spacing,
      dots: list.map((member, index) => ({ ...member, x: round(points[index]!.x), y: round(points[index]!.y) })),
    };
  });
}
