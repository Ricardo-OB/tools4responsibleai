import { LEVELS, PRINCIPLES, SECTORS, STAGES, TASKS } from '../data/taxonomy.ts';
import { sectorSymbol } from './card.ts';
import { t } from '../i18n/ui.ts';
import { h } from './dom.ts';

function group(title: string, id: string, content: HTMLElement): HTMLElement {
  return h(
    'section',
    { class: 'glossary__group', 'aria-labelledby': id },
    h('h3', { id, class: 'glossary__title' }, title),
    content,
  );
}

/**
 * "Reading the typology": what the rings, the sections and the symbols of the
 * cards mean. Rendered from the taxonomy, so it always matches the diagram.
 */
export function renderGlossary(root: HTMLElement): void {
  const principles = h(
    'dl',
    { class: 'glossary__list' },
    PRINCIPLES.map((principle) =>
      h(
        'div',
        { class: 'glossary__item' },
        h('span', { class: 'glossary__mark ring-mark', style: `--c:${principle.ring}`, 'aria-hidden': 'true' }),
        h('dt', null, principle.label, h('span', { class: 'abbr-pill', title: t('glossary.badge') }, principle.abbr)),
        h('dd', null, principle.description),
      ),
    ),
  );

  const stages = h(
    'dl',
    { class: 'glossary__list' },
    STAGES.map((stage) =>
      h(
        'div',
        { class: 'glossary__item' },
        h('span', { class: 'glossary__mark swatch stage-mark', style: `--c:${stage.color}`, 'aria-hidden': 'true' }),
        h('dt', null, stage.label),
        h('dd', null, stage.description),
      ),
    ),
  );

  const tasks = h(
    'ul',
    { class: 'key-list key-list--columns' },
    TASKS.map((task) =>
      h(
        'li',
        null,
        h('span', { class: 'task-pill', style: `--c:${task.color}`, 'aria-hidden': 'true' }, task.id),
        task.label,
      ),
    ),
  );

  const sectors = h(
    'ul',
    { class: 'key-list' },
    SECTORS.map((sector) => h('li', null, sectorSymbol(sector.id), sector.label)),
  );

  const levels = h(
    'ul',
    { class: 'key-list' },
    LEVELS.map((level) =>
      h('li', null, h('span', { class: 'level-number', 'aria-hidden': 'true' }, String(level.value)), level.label),
    ),
  );

  root.replaceChildren(
    group(t('glossary.principles'), 'glossary-principles', principles),
    group(t('glossary.stages'), 'glossary-stages', stages),
    h(
      'div',
      { class: 'glossary__keys' },
      group(t('glossary.task'), 'glossary-tasks', tasks),
      group(t('glossary.sector'), 'glossary-sectors', sectors),
      group(t('glossary.level'), 'glossary-levels', levels),
    ),
  );
}
