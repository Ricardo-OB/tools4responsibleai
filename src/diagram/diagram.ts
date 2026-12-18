import {
  CENTRE_PRINCIPLE,
  GOVERNANCE_DOT,
  PRINCIPLES,
  STAGE_IDS,
  getPrinciple,
  getStage,
  type PrincipleId,
  type StageId,
} from '../data/taxonomy.ts';
import type { Placement, Tool } from '../data/tools.ts';
import { t, tools as toolCount } from '../i18n/ui.ts';
import { inRange, isFiltering, placementMatches, type ExplorerFilters } from '../state/filters.ts';
import { h, prefersReducedMotion, s } from '../ui/dom.ts';
import {
  BADGE,
  GEOMETRY,
  RINGS_RADIUS,
  RING_PRINCIPLES,
  badgeCentre,
  badgeWidth,
  dividerAngles,
  polar,
  ringRadii,
  sectorPath,
  stageAngles,
  type Cell,
  type Point,
} from './geometry.ts';
import { layoutDiagram } from './layout.ts';

export interface DiagramCallbacks {
  onSelectTool(id: number): void;
  onSelectCell(principle: PrincipleId, stage: StageId | null): void;
  onSelectPrinciple(principle: PrincipleId): void;
  /** Called whenever the zoom level changes (1 = whole diagram). */
  onZoom?(zoom: number): void;
}

export interface DiagramState {
  filters: ExplorerFilters;
  /** Pinned tools: their dots stay enlarged, as on the original site. */
  openTools: readonly number[];
  /** Tool whose card is shown. */
  current: number | null;
}

export interface Diagram {
  readonly svg: SVGSVGElement;
  update(state: DiagramState): void;
  /** Enlarges the dots of a tool, e.g. while its row of the list is hovered. */
  highlight(id: number | null): void;
  zoomIn(): void;
  zoomOut(): void;
  resetZoom(): void;
}

interface DotRecord {
  element: SVGCircleElement;
  tool: Tool;
  placement: Placement;
  x: number;
  y: number;
  color: string;
}

interface View {
  /** Centre of the view, in diagram units. */
  x: number;
  y: number;
  /** Zoom factor: 1 shows the whole diagram. */
  k: number;
}

const V = GEOMETRY.viewRadius;
/** The original dots grew to three times their size on hover. */
const ENLARGED = GEOMETRY.dot * 3;
/** Dots of pinned tools stay enlarged, a little less so neighbours remain readable. */
const OPEN = GEOMETRY.dot * 2.4;
/**
 * Distance (in diagram units, at zoom 1) within which the pointer "catches" the
 * nearest dot. Dots are small on screen, so hovering does not need precision.
 */
const CATCH = 11;
export const MAX_ZOOM = 4;
const ZOOM_STEP = 1.6;
/** A pointer that moves more than this (px) is panning, not clicking. */
const DRAG_THRESHOLD = 4;

const cellKey = (principle: PrincipleId, stage: StageId | null) => `${principle}|${stage ?? '*'}`;

function cellLabel(cell: Cell, count: number): string {
  return t('diagram.cell', {
    principle: getPrinciple(cell.principle).label,
    stage: cell.stage ? getStage(cell.stage).label : t('diagram.allStages'),
    tools: toolCount(count),
  });
}

/** Middle point of a cell, used to zoom towards it. */
function cellCentre(principle: PrincipleId, stage: StageId | null): Point {
  if (principle === CENTRE_PRINCIPLE) return { x: 0, y: 0 };
  const { inner, outer } = ringRadii(principle);
  if (stage === null) return polar((inner + outer) / 2, 0);
  return polar((inner + outer) / 2, stageAngles(stage).mid);
}

export function createDiagram(container: HTMLElement, tools: readonly Tool[], callbacks: DiagramCallbacks): Diagram {
  const layout = layoutDiagram(tools);
  const toolsById = new Map(tools.map((tool) => [tool.id, tool]));

  const svg = s('svg', {
    class: 'diagram__svg',
    viewBox: `${-V} ${-V} ${2 * V} ${2 * V}`,
    role: 'group',
    'aria-labelledby': 'diagram-title',
    'aria-describedby': 'diagram-desc',
  });
  svg.append(
    s('title', { id: 'diagram-title' }, t('diagram.title')),
    s('desc', { id: 'diagram-desc' }, t('diagram.desc')),
  );

  /* Rings: filled circles stacked from the outside in, with their white
     borders drawn separately so they stay crisp over the selection veil. ---- */
  const ringsGroup = s('g', { class: 'rings', 'aria-hidden': 'true' });
  const bordersGroup = s('g', { class: 'ring-borders', 'aria-hidden': 'true' });
  const ringElements = new Map<PrincipleId, SVGCircleElement[]>();
  for (const principle of PRINCIPLES) {
    const { outer } = ringRadii(principle.id);
    const style = `--grow:${((outer + 5) / outer).toFixed(4)}`;
    const ring = s('circle', { class: 'ring', r: outer, fill: principle.ring, style });
    const border = s('circle', { class: 'ring ring--border', r: outer, style });
    ringElements.set(principle.id, [ring, border]);
    ringsGroup.append(ring);
    bordersGroup.append(border);
  }

  /* Interactive areas -------------------------------------------------------- */
  const cellsGroup = s('g', { class: 'cells' });
  const cellElements = new Map<string, SVGPathElement>();
  for (const { cell, dots } of layout) {
    const element = s('path', {
      class: 'cell',
      d: sectorPath(cell.inner, cell.outer, cell.start, cell.end),
      role: 'button',
      tabindex: -1,
      'aria-label': cellLabel(cell, dots.length),
      'aria-pressed': 'false',
      'data-principle': cell.principle,
      'data-stage': cell.stage ?? '',
    });
    cellElements.set(cellKey(cell.principle, cell.stage), element);
    cellsGroup.append(element);
  }
  cellElements.get(cellKey(RING_PRINCIPLES[0]!, STAGE_IDS[0]))!.setAttribute('tabindex', '0');

  /* White dividers between stages ------------------------------------------ */
  const dividers = s('g', { 'aria-hidden': 'true' });
  for (const angle of dividerAngles()) {
    const a = polar(GEOMETRY.centre, angle);
    const b = polar(RINGS_RADIUS, angle);
    dividers.append(s('line', { class: 'divider', x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
  }

  /* Dots --------------------------------------------------------------------- */
  const dotsGroup = s('g', { class: 'dots' });
  const records: DotRecord[] = [];
  const recordByElement = new Map<Element, DotRecord>();
  const recordsByTool = new Map<number, DotRecord[]>();
  for (const { dots } of layout) {
    for (const dot of dots) {
      const tool = toolsById.get(dot.toolId)!;
      const color = dot.stage ? getStage(dot.stage).color : GOVERNANCE_DOT;
      const element = s('circle', {
        class: 'dot',
        cx: dot.x,
        cy: dot.y,
        r: GEOMETRY.dot,
        style: `--dot:${color}`,
        'data-tool': dot.toolId,
        'data-principle': dot.principle,
        'data-stage': dot.stage ?? '',
        'aria-hidden': 'true',
      });
      dotsGroup.append(element);
      const record: DotRecord = {
        element,
        tool,
        placement: { principle: dot.principle, stage: dot.stage },
        x: dot.x,
        y: dot.y,
        color,
      };
      records.push(record);
      recordByElement.set(element, record);
      recordsByTool.set(dot.toolId, [...(recordsByTool.get(dot.toolId) ?? []), record]);
    }
  }

  /* Badges naming the rings, stacked at 12 o'clock ---------------------------- */
  const badgesGroup = s('g', { class: 'badges' });
  const badgeElements = new Map<PrincipleId, SVGGElement>();
  for (const principle of PRINCIPLES) {
    const y = -badgeCentre(principle.id);
    const width = badgeWidth(principle.abbr);
    const rect = s('rect', { x: -width / 2, y: y - BADGE.height / 2, width, height: BADGE.height, rx: 4 });
    const text = s('text', { x: 0, y }, principle.abbr);
    const badge = s('g', { class: 'badge', 'data-principle': principle.id, 'aria-hidden': 'true' }, rect, text);
    // Like the original badges, show the full name on hover.
    badge.addEventListener('pointerenter', () => {
      text.textContent = principle.label;
      const full = text.getComputedTextLength() + 2 * BADGE.paddingX + 4;
      rect.setAttribute('x', String(-full / 2));
      rect.setAttribute('width', String(full));
    });
    badge.addEventListener('pointerleave', () => {
      text.textContent = principle.abbr;
      rect.setAttribute('x', String(-width / 2));
      rect.setAttribute('width', String(width));
    });
    badgeElements.set(principle.id, badge);
    badgesGroup.append(badge);
  }

  /* Spotlight on the selection: everything else is veiled */
  const veil = s('path', { class: 'selection-veil', 'fill-rule': 'evenodd', 'aria-hidden': 'true', hidden: true });
  const openMarkers = s('g', { class: 'markers markers--open', 'aria-hidden': 'true' });
  const currentMarkers = s('g', { class: 'markers markers--current', 'aria-hidden': 'true' });
  const hintMarkers = s('g', { class: 'markers markers--hint', 'aria-hidden': 'true' });
  const hotMarker = s('g', { class: 'markers markers--hot', 'aria-hidden': 'true' });

  svg.append(
    ringsGroup,
    cellsGroup,
    veil,
    bordersGroup,
    dividers,
    dotsGroup,
    badgesGroup,
    openMarkers,
    currentMarkers,
    hintMarkers,
    hotMarker,
  );
  const tooltip = h('div', { class: 'tooltip', role: 'tooltip', hidden: true });
  container.append(svg, tooltip);

  let range: string | null = null;
  const visible = (record: DotRecord) => inRange(record.tool, range);

  /* Enlarged dots ---------------------------------------------------------- */
  function marker(record: DotRecord, radius = ENLARGED, halo = false): SVGGElement {
    return s(
      'g',
      {
        class: 'marker',
        style: `--dot:${record.color}`,
        'data-tool': record.tool.id,
        'data-principle': record.placement.principle,
      },
      halo ? s('circle', { class: 'halo', cx: record.x, cy: record.y, r: radius + 6 }) : null,
      s('circle', { cx: record.x, cy: record.y, r: radius }),
      s('text', { x: record.x, y: record.y }, String(record.tool.id)),
    );
  }

  const markersOf = (id: number, radius: number, halo = false) =>
    (recordsByTool.get(id) ?? []).filter(visible).map((record) => marker(record, radius, halo));

  /* Tooltip -------------------------------------------------------------------- */
  function showTooltip(target: Element, text: string): void {
    tooltip.textContent = text;
    tooltip.hidden = false;
    const box = container.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const half = tooltip.offsetWidth / 2;
    const x = rect.left + rect.width / 2 - box.left;
    tooltip.style.left = `${Math.min(Math.max(x, half), box.width - half)}px`;
    tooltip.style.top = `${Math.max(rect.top - box.top, tooltip.offsetHeight + 10)}px`;
  }

  const hideTooltip = () => (tooltip.hidden = true);

  /* Ring hover (the original rings grew a little) ------------------------------ */
  let hoveredRing: PrincipleId | null = null;
  function hoverRing(principle: PrincipleId | null): void {
    if (principle === hoveredRing) return;
    for (const element of hoveredRing ? (ringElements.get(hoveredRing) ?? []) : []) {
      element.classList.remove('is-hover');
    }
    for (const element of principle ? (ringElements.get(principle) ?? []) : []) element.classList.add('is-hover');
    hoveredRing = principle;
  }

  /* Zoom and pan: the view box moves over the diagram --------------------------- */
  let view: View = { x: 0, y: 0, k: 1 };
  let goal: View = view;
  let frame = 0;

  function clampView(next: View): View {
    const k = Math.min(MAX_ZOOM, Math.max(1, next.k));
    const limit = V - V / k;
    const clamp = (value: number) => Math.min(limit, Math.max(-limit, value));
    return { k, x: clamp(next.x), y: clamp(next.y) };
  }

  function applyView(next: View): void {
    view = next;
    const half = V / next.k;
    svg.setAttribute('viewBox', `${next.x - half} ${next.y - half} ${2 * half} ${2 * half}`);
    container.classList.toggle('is-zoomed', next.k > 1.001);
  }

  function setView(next: View, animate = true): void {
    const target = clampView(next);
    const changed = target.k !== goal.k;
    goal = target;
    window.cancelAnimationFrame(frame);
    if (changed) callbacks.onZoom?.(target.k);
    if (!animate || prefersReducedMotion()) {
      applyView(target);
      return;
    }
    const from = view;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / 240);
      const eased = 1 - (1 - progress) ** 3;
      applyView({
        x: from.x + (target.x - from.x) * eased,
        y: from.y + (target.y - from.y) * eased,
        k: from.k + (target.k - from.k) * eased,
      });
      if (progress < 1) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
  }

  /** Zooms by `factor`, keeping the diagram point `focus` where it is on screen. */
  function zoomAt(factor: number, focus: Point, animate = true): void {
    const k = Math.min(MAX_ZOOM, Math.max(1, goal.k * factor));
    const ratio = goal.k / k;
    setView({ k, x: focus.x + (goal.x - focus.x) * ratio, y: focus.y + (goal.y - focus.y) * ratio }, animate);
  }

  /** Units of the diagram per screen pixel at the current zoom. */
  const unitsPerPixel = () => (2 * V) / view.k / Math.max(1, svg.getBoundingClientRect().width);

  function toDiagram(clientX: number, clientY: number): Point | null {
    const matrix = svg.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  }

  /* Hovered dot: the nearest one to the pointer -------------------------------- */
  let hot: DotRecord | null = null;
  function setHot(record: DotRecord | null): void {
    if (record === hot) return;
    hot = record;
    if (record) {
      const enlarged = marker(record);
      hotMarker.replaceChildren(enlarged);
      showTooltip(enlarged, record.tool.name);
    } else {
      hotMarker.replaceChildren();
    }
  }

  function nearestDot(x: number, y: number): DotRecord | null {
    const reach = Math.max(GEOMETRY.dot + 1.5, CATCH / view.k);
    let best: DotRecord | null = null;
    let bestDistance = reach * reach;
    for (const record of records) {
      const dx = record.x - x;
      const dy = record.y - y;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance && visible(record)) {
        best = record;
        bestDistance = distance;
      }
    }
    return best;
  }

  function cellOf(target: Element): Element | null {
    const cell = target.closest('.cell');
    if (cell) return cell;
    const dot = target.closest('.dot');
    const record = dot ? recordByElement.get(dot) : undefined;
    return record ? (cellElements.get(cellKey(record.placement.principle, record.placement.stage)) ?? null) : null;
  }

  /* Pointer interaction ------------------------------------------------------------ */
  let pointerType = 'mouse';
  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; moved: boolean } | null = null;
  let suppressClick = false;

  svg.addEventListener('pointerdown', (event) => {
    pointerType = event.pointerType;
    if (event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      // A pinch never ends in a click: follow both fingers from now on.
      for (const id of pointers.keys()) if (!svg.hasPointerCapture(id)) svg.setPointerCapture(id);
      drag = { x: event.clientX, y: event.clientY, moved: true };
      return;
    }
    // On a zoomed diagram a press may become a pan; the pointer is captured
    // only once it moves, so a simple click still reaches the area under it.
    if (view.k > 1 && !(event.target as Element).closest('.badge')) {
      drag = { x: event.clientX, y: event.clientY, moved: false };
    }
  });

  const endPointer = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) {
      if (drag?.moved) suppressClick = true;
      drag = null;
      svg.classList.remove('is-dragging');
    }
  };
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);

  svg.addEventListener('pointermove', (event) => {
    pointerType = event.pointerType;
    const previous = pointers.get(event.pointerId);

    // Two fingers: pinch to zoom around their midpoint.
    if (previous && pointers.size === 2) {
      const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (!other) return;
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      const focus = toDiagram((event.clientX + other.x) / 2, (event.clientY + other.y) / 2);
      if (focus && before > 0) zoomAt(after / before, focus, false);
      if (drag) drag.moved = true;
      return;
    }

    // One pointer pressed on a zoomed diagram: pan.
    if (drag && previous) {
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (!drag.moved) {
        if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_THRESHOLD) return;
        drag.moved = true;
        svg.setPointerCapture(event.pointerId);
      }
      svg.classList.add('is-dragging');
      setHot(null);
      hideTooltip();
      const scale = unitsPerPixel();
      setView({ k: goal.k, x: goal.x - dx * scale, y: goal.y - dy * scale }, false);
      return;
    }

    if (event.pointerType === 'touch') return;
    const target = event.target as Element;
    const principle = target.closest('[data-principle]')?.getAttribute('data-principle') as PrincipleId | undefined;
    hoverRing(principle ?? null);
    if (target.closest('.badge')) {
      setHot(null);
      hideTooltip();
      return;
    }
    const point = toDiagram(event.clientX, event.clientY);
    const record = point ? nearestDot(point.x, point.y) : null;
    setHot(record);
    if (record) return;
    const cell = cellOf(target);
    if (cell) showTooltip(cell, cell.getAttribute('aria-label') ?? '');
    else hideTooltip();
  });

  svg.addEventListener('pointerleave', () => {
    if (drag) return;
    setHot(null);
    hoverRing(null);
    hideTooltip();
  });

  // Ctrl + wheel (and the pinch gesture of touchpads) zooms; a plain wheel scrolls the page.
  svg.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const focus = toDiagram(event.clientX, event.clientY);
      if (focus) zoomAt(Math.exp(-event.deltaY * 0.0025), focus, false);
    },
    { passive: false },
  );

  svg.addEventListener('click', (event) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const target = event.target as Element;
    const badge = target.closest('.badge');
    if (badge) {
      callbacks.onSelectPrinciple(badge.getAttribute('data-principle') as PrincipleId);
      return;
    }
    // Dots are too small to aim at with a finger: a tap selects the area.
    if (hot && pointerType !== 'touch') {
      callbacks.onSelectTool(hot.tool.id);
      return;
    }
    const cell = cellOf(target);
    if (cell) selectCell(cell);
  });

  function selectCell(cell: Element): void {
    callbacks.onSelectCell(
      cell.getAttribute('data-principle') as PrincipleId,
      (cell.getAttribute('data-stage') || null) as StageId | null,
    );
  }

  /* Keyboard: one tab stop, arrow keys move between areas, + and − zoom ----------- */
  function focusCell(principle: PrincipleId, stage: StageId | null): void {
    const target = cellElements.get(cellKey(principle, principle === CENTRE_PRINCIPLE ? null : stage));
    if (!target) return;
    for (const element of cellElements.values()) element.setAttribute('tabindex', '-1');
    target.setAttribute('tabindex', '0');
    target.focus();
    // Keep the focused area in view when zoomed in.
    if (goal.k > 1) {
      const centre = cellCentre(principle, principle === CENTRE_PRINCIPLE ? null : stage);
      const half = V / goal.k;
      if (Math.abs(centre.x - goal.x) > half * 0.7 || Math.abs(centre.y - goal.y) > half * 0.7) {
        setView({ k: goal.k, x: centre.x, y: centre.y });
      }
    }
  }

  let lastStage: StageId = STAGE_IDS[0];
  svg.addEventListener('keydown', (event) => {
    if (event.key === '+' || event.key === '=') {
      zoomAt(ZOOM_STEP, focusPoint());
      event.preventDefault();
      return;
    }
    if (event.key === '-' || event.key === '_') {
      zoomAt(1 / ZOOM_STEP, focusPoint());
      event.preventDefault();
      return;
    }
    if (event.key === '0') {
      setView({ x: 0, y: 0, k: 1 });
      event.preventDefault();
      return;
    }
    const cell = (event.target as Element).closest('.cell');
    if (!cell) return;
    const principle = cell.getAttribute('data-principle') as PrincipleId;
    const stage = (cell.getAttribute('data-stage') || null) as StageId | null;
    const ring = principle === CENTRE_PRINCIPLE ? RING_PRINCIPLES.length : RING_PRINCIPLES.indexOf(principle);
    const stageIndex = STAGE_IDS.indexOf(stage ?? lastStage);
    const ringAt = (index: number) => (index >= RING_PRINCIPLES.length ? CENTRE_PRINCIPLE : RING_PRINCIPLES[index]!);
    const step = (delta: number) => STAGE_IDS[(stageIndex + delta + STAGE_IDS.length) % STAGE_IDS.length]!;

    let handled = true;
    switch (event.key) {
      case 'ArrowRight':
        if (stage) focusCell(principle, step(1));
        break;
      case 'ArrowLeft':
        if (stage) focusCell(principle, step(-1));
        break;
      case 'ArrowUp':
        focusCell(ringAt(Math.max(0, ring - 1)), stage ?? lastStage);
        break;
      case 'ArrowDown':
        focusCell(ringAt(Math.min(RING_PRINCIPLES.length, ring + 1)), stage ?? lastStage);
        break;
      case 'Home':
        if (stage) focusCell(principle, STAGE_IDS[0]);
        break;
      case 'End':
        if (stage) focusCell(principle, STAGE_IDS[STAGE_IDS.length - 1]!);
        break;
      case 'Enter':
      case ' ':
        selectCell(cell);
        break;
      default:
        handled = false;
    }
    if (stage) lastStage = stage;
    if (handled) event.preventDefault();
  });
  svg.addEventListener('focusin', (event) => {
    const cell = (event.target as Element).closest('.cell');
    if (cell) showTooltip(cell, cell.getAttribute('aria-label') ?? '');
  });
  svg.addEventListener('focusout', hideTooltip);

  /* State ------------------------------------------------------------------------ */
  /** Where the zoom buttons zoom to: the focused or selected area, else the centre of the view. */
  let selectionFocus: Point | null = null;
  function focusPoint(): Point {
    const focused = document.activeElement;
    if (focused instanceof SVGElement && focused.classList.contains('cell') && svg.contains(focused)) {
      return cellCentre(
        focused.getAttribute('data-principle') as PrincipleId,
        (focused.getAttribute('data-stage') || null) as StageId | null,
      );
    }
    return selectionFocus ?? { x: goal.x, y: goal.y };
  }

  function update({ filters, openTools, current }: DiagramState): void {
    range = filters.range;
    const filtering = isFiltering(filters);
    svg.classList.toggle('is-filtering', filtering);
    for (const record of records) {
      record.element.classList.toggle('is-out', !visible(record));
      record.element.classList.toggle(
        'is-match',
        filtering && placementMatches(record.tool, record.placement, filters),
      );
    }
    if (hot && !visible(hot)) setHot(null);

    const { stage, principle } = filters;
    for (const [key, element] of cellElements) {
      const [cellPrinciple, cellStage] = key.split('|') as [PrincipleId, string];
      const pressed =
        principle !== null &&
        cellPrinciple === principle &&
        (principle === CENTRE_PRINCIPLE || (stage !== null && cellStage === stage));
      element.setAttribute('aria-pressed', String(pressed));
    }
    for (const [id, badge] of badgeElements) badge.classList.toggle('is-active', id === principle);

    let path = '';
    selectionFocus = null;
    if (principle === CENTRE_PRINCIPLE) {
      path = sectorPath(0, GEOMETRY.centre, 0, 2 * Math.PI);
      selectionFocus = { x: 0, y: 0 };
    } else if (principle !== null) {
      const { inner, outer } = ringRadii(principle);
      const angles = stage ? stageAngles(stage) : { start: 0, end: 2 * Math.PI };
      path = sectorPath(inner, outer, angles.start, angles.end);
      if (stage) selectionFocus = cellCentre(principle, stage);
    } else if (stage !== null) {
      const { start, end, mid } = stageAngles(stage);
      path = sectorPath(GEOMETRY.centre, RINGS_RADIUS, start, end);
      selectionFocus = polar((GEOMETRY.centre + RINGS_RADIUS) / 2, mid);
    }
    veil.setAttribute('d', path ? `${sectorPath(0, RINGS_RADIUS + 2, 0, 2 * Math.PI)} ${path}` : '');
    veil.toggleAttribute('hidden', path === '');

    openMarkers.replaceChildren(...openTools.filter((id) => id !== current).flatMap((id) => markersOf(id, OPEN)));
    currentMarkers.replaceChildren(...(current === null ? [] : markersOf(current, ENLARGED, true)));
  }

  function highlight(id: number | null): void {
    hintMarkers.replaceChildren(...(id === null ? [] : markersOf(id, ENLARGED)));
  }

  return {
    svg,
    update,
    highlight,
    zoomIn: () => zoomAt(ZOOM_STEP, focusPoint()),
    zoomOut: () => zoomAt(1 / ZOOM_STEP, focusPoint()),
    resetZoom: () => setView({ x: 0, y: 0, k: 1 }),
  };
}
