import { CENTRE_PRINCIPLE, PRINCIPLES, STAGE_IDS, type PrincipleId, type StageId } from '../data/taxonomy.ts';

/**
 * Geometry of the typology diagram in SVG user units, with the proportions of
 * the original website: a 425-unit circle, five 75-unit rings and a 50-unit
 * Governance core. The view box is centred on the origin; angles are measured
 * clockwise from 12 o'clock, in radians.
 */
export const GEOMETRY = {
  /** Radius of the Governance core. */
  centre: 50,
  /** Width of each principle ring. */
  band: 75,
  /** Radius of a dot (10 px dots on the original 850 px circle). */
  dot: 5,
  /** Minimum distance between a dot centre and a stage divider. */
  edge: 10,
  /** Minimum distance between a dot centre and a ring border. */
  ringEdge: 9,
  /** Clear radius at the very centre of the Governance core. */
  hole: 8,
  /** Half the size of the (square) view box, with room for the hover effect. */
  viewRadius: 435,
} as const;

/** Principles drawn as rings, from the outer ring inwards. */
export const RING_PRINCIPLES = PRINCIPLES.map((p) => p.id).filter((id) => id !== CENTRE_PRINCIPLE);

/** Outer radius of the diagram. */
export const RINGS_RADIUS = GEOMETRY.centre + RING_PRINCIPLES.length * GEOMETRY.band;

const degrees = (value: number) => (value * Math.PI) / 180;

/**
 * Stage sectors of the original typology: the dividers are the horizontal
 * axis and two lines at ±55° from it, so the top and bottom sectors are 70°
 * wide and the side sectors 55°.
 */
const STAGE_SECTORS: Record<StageId, [number, number]> = {
  business: [-35, 35],
  planning: [35, 90],
  data: [90, 145],
  model: [145, 215],
  evaluation: [215, 270],
  deployment: [270, 325],
};

export interface Point {
  x: number;
  y: number;
}

/** A region of the diagram: an annular sector, or the central disc. */
export interface Cell {
  principle: PrincipleId;
  stage: StageId | null;
  inner: number;
  outer: number;
  start: number;
  end: number;
}

/** A label drawn on the diagram that dots must keep clear of. */
export interface Obstacle {
  angle: number;
  radius: number;
  halfWidth: number;
  halfHeight: number;
}

export function polar(radius: number, angle: number): Point {
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}

export function ringRadii(principle: PrincipleId): { inner: number; outer: number } {
  if (principle === CENTRE_PRINCIPLE) return { inner: 0, outer: GEOMETRY.centre };
  const index = RING_PRINCIPLES.indexOf(principle);
  if (index < 0) throw new Error(`Unknown principle ${principle}`);
  const outer = RINGS_RADIUS - index * GEOMETRY.band;
  return { inner: outer - GEOMETRY.band, outer };
}

export function stageAngles(stage: StageId): { start: number; end: number; mid: number } {
  const sector = STAGE_SECTORS[stage];
  if (!sector) throw new Error(`Unknown stage ${stage}`);
  const [start, end] = sector.map(degrees) as [number, number];
  return { start, end, mid: (start + end) / 2 };
}

/** Angles of the six dividers between stages. */
export function dividerAngles(): number[] {
  return STAGE_IDS.map((stage) => stageAngles(stage).start);
}

/* Badges naming the rings, stacked at 12 o'clock like the original ones. */
export const BADGE = {
  height: 18,
  /** Distance from the outer border of the ring to the badge centre. */
  inset: 20,
  paddingX: 5,
  charWidth: 7.6,
} as const;

export function badgeWidth(text: string): number {
  return 2 * BADGE.paddingX + Math.max(1, text.length) * BADGE.charWidth;
}

export function badgeCentre(principle: PrincipleId): number {
  return ringRadii(principle).outer - BADGE.inset;
}

/** Obstacle formed by the badge of a ring (dots are laid out around it). */
export function badgeObstacle(principle: PrincipleId, text: string): Obstacle {
  return { angle: 0, radius: badgeCentre(principle), halfWidth: badgeWidth(text) / 2, halfHeight: BADGE.height / 2 };
}

export function cellFor(principle: PrincipleId, stage: StageId | null): Cell {
  const { inner, outer } = ringRadii(principle);
  if (principle === CENTRE_PRINCIPLE || stage === null) {
    return { principle, stage: null, inner, outer, start: 0, end: 2 * Math.PI };
  }
  const { start, end } = stageAngles(stage);
  return { principle, stage, inner, outer, start, end };
}

/** Every cell of the diagram: 5 rings × 6 stages, plus the Governance core. */
export function allCells(): Cell[] {
  const cells = RING_PRINCIPLES.flatMap((principle) => STAGE_IDS.map((stage) => cellFor(principle, stage)));
  cells.push(cellFor(CENTRE_PRINCIPLE, null));
  return cells;
}

const round = (value: number) => Math.round(value * 100) / 100;

/** SVG path of an annular sector (or of a full disc / ring). */
export function sectorPath(inner: number, outer: number, start: number, end: number): string {
  if (end - start >= 2 * Math.PI - 1e-9) {
    const ring = (r: number) => `M 0 ${round(-r)} A ${r} ${r} 0 1 1 0 ${round(r)} A ${r} ${r} 0 1 1 0 ${round(-r)} Z`;
    return inner > 0 ? `${ring(outer)} ${ring(inner)}` : ring(outer);
  }
  const large = end - start > Math.PI ? 1 : 0;
  const p1 = polar(outer, start);
  const p2 = polar(outer, end);
  const p3 = polar(inner, end);
  const p4 = polar(inner, start);
  return [
    `M ${round(p1.x)} ${round(p1.y)}`,
    `A ${outer} ${outer} 0 ${large} 1 ${round(p2.x)} ${round(p2.y)}`,
    `L ${round(p3.x)} ${round(p3.y)}`,
    inner > 0 ? `A ${inner} ${inner} 0 ${large} 0 ${round(p4.x)} ${round(p4.y)}` : '',
    'Z',
  ]
    .filter(Boolean)
    .join(' ');
}
