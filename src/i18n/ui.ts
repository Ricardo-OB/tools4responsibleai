import { lang } from './lang.ts';

/**
 * Texts written by the scripts (the static texts of the pages are translated
 * at build time, see build/i18n.ts). `{name}` marks a value filled in by `t`.
 */
const en = {
  // Site
  'menu.open': 'Open menu',
  'menu.close': 'Close menu',
  'tool.one': '{n} tool',
  'tool.other': '{n} tools',
  show: 'Show',
  na: 'Does not apply',
  newTab: ' (opens in a new tab)',

  // Explorer
  'all.stages': 'All stages',
  'all.principles': 'All principles',
  'all.range': 'All ({n})',
  range: 'IDs {range}',
  'summary.all': 'all stages and principles',
  'summary.idle': '{tools} in the typology',
  'results.none': 'No tools match this selection.',
  'results.more': 'Show more ({n} left)',
  'overview.principles': 'Tools per principle',
  'overview.stages': 'Tools per stage',
  listedBelow: '{tools} listed below the diagram.',

  // Diagram
  'diagram.title': 'Typology diagram',
  'diagram.desc':
    'Rings are the high-level principles, from Explicability (outer ring) to Autonomy, with Governance at the centre. Sections are the stages of the AI life cycle, clockwise from the top. Each dot is a tool. Use the arrow keys to move between areas, Enter to list their tools, and + or − to zoom.',
  'diagram.cell': '{principle} in {stage}: {tools}',
  'diagram.allStages': 'all stages',
  'zoom.in': 'Zoom in',
  'zoom.out': 'Zoom out',
  'zoom.reset': 'Reset the view',
  'zoom.hint': 'Ctrl + scroll or pinch to zoom; drag to move',
  'zoom.level': 'Zoom: {n}%',
  'fullscreen.enter': 'Full screen',
  'fullscreen.exit': 'Exit full screen',

  // Tool card
  'card.tool': 'Tool {id}',
  'card.close': 'Close the card of {name}',
  'card.closeShort': 'Close',
  'card.task': 'Task',
  'card.level': 'Level of development',
  'card.outOf5': ' out of 5',
  'card.year': 'Year',
  'card.placements': 'Life cycle stage and principles',
  'card.allStages': 'Across the life cycle',
  'card.associated': 'Associated principles',
  'card.type': 'Type of resource',
  'card.language': 'Language',
  'card.sector': 'Sector',
  'card.link': 'Link',
  'card.links': 'Links',
  'card.authors': 'Authors / owners',
  'card.open': 'Open resource',
  'card.pin': 'Pin',
  'card.pinTitle': 'Pin this card below the diagram (up to {max})',
  'card.copy': 'Copy link',
  'card.copyTitle': 'Copy a link to this tool',
  'card.copied': 'Link to tool {id} copied',

  // Pinned cards
  'pins.count': '({n} of {max})',
  'pins.added': 'Tool {id} pinned below the diagram ({n} of {max}).',
  'pins.replaced': ' Up to {max} cards can be pinned: tool {old} was unpinned.',
  'pins.removed': 'Tool {id} unpinned',
  'pins.cleared': 'All cards unpinned',
  'pins.unpin': 'Unpin {name}',

  // Glossary
  'glossary.principles': 'Principles, from the outer ring to the centre',
  'glossary.stages': 'Life cycle stages, clockwise from the top',
  'glossary.task': 'Task',
  'glossary.sector': 'Sector',
  'glossary.level': 'Level of development',
  'glossary.badge': 'Label in the diagram',

  // Citation
  'cite.copied': '{format} citation copied',
  'cite.copy': 'Copy',
  'cite.done': 'Copied',

  // Table
  'table.stage': 'Life cycle stage',
  'table.principle': 'Principle',
  'table.task': 'Task',
  'table.sector': 'Sector',
  'table.category': 'Type of resource',
  'table.language': 'Language',
  'table.level': 'Level of development',
  'table.allTasks': 'All tasks',
  'table.allSectors': 'All sectors',
  'table.allTypes': 'All types',
  'table.allLanguages': 'All languages',
  'table.anyLevel': 'Any level',
  'table.levelOption': '{n} or more ({label})',
  'table.search': 'Search',
  'table.allTools': '{n} tools',
  'table.matching': '{n} of {total} tools',
  'table.more': 'More filters',
  'table.moreCount': 'More filters ({n})',
  'table.none': 'No tools match these filters.',
  'table.clear': 'Clear filters',
  'table.remove': 'Remove filter: {filter}',
  'table.levelTitle': '{level} / 5 · {label}',
  'table.sortBy': 'Sort by',
  'sort.id': 'ID',
  'sort.name': 'Name',
  'sort.level': 'Level of development',
  'sort.year': 'Year',
  'sort.asc': 'ascending',
  'sort.desc': 'descending',
} as const;

export type MessageKey = keyof typeof en;

const es: Record<MessageKey, string> = {
  'menu.open': 'Abrir menú',
  'menu.close': 'Cerrar menú',
  'tool.one': '{n} herramienta',
  'tool.other': '{n} herramientas',
  show: 'Ver',
  na: 'No aplica',
  newTab: ' (se abre en una pestaña nueva)',

  'all.stages': 'Todas las etapas',
  'all.principles': 'Todos los principios',
  'all.range': 'Todas ({n})',
  range: 'IDs {range}',
  'summary.all': 'todas las etapas y principios',
  'summary.idle': '{tools} en la tipología',
  'results.none': 'Ninguna herramienta coincide con esta selección.',
  'results.more': 'Ver más ({n} restantes)',
  'overview.principles': 'Herramientas por principio',
  'overview.stages': 'Herramientas por etapa',
  listedBelow: '{tools} en la lista bajo el diagrama.',

  'diagram.title': 'Diagrama de la tipología',
  'diagram.desc':
    'Los anillos son los principios de alto nivel, de Explicabilidad (anillo exterior) a Autonomía, con Gobernanza en el centro. Las secciones son las etapas del ciclo de vida de la IA, en el sentido de las agujas del reloj desde arriba. Cada punto es una herramienta. Usa las flechas para moverte entre áreas, Enter para ver sus herramientas y + o − para acercar o alejar.',
  'diagram.cell': '{principle} en {stage}: {tools}',
  'diagram.allStages': 'todas las etapas',
  'zoom.in': 'Acercar',
  'zoom.out': 'Alejar',
  'zoom.reset': 'Restablecer la vista',
  'zoom.hint': 'Ctrl + rueda o pellizca para hacer zoom; arrastra para moverte',
  'zoom.level': 'Zoom: {n} %',
  'fullscreen.enter': 'Pantalla completa',
  'fullscreen.exit': 'Salir de pantalla completa',

  'card.tool': 'Herramienta {id}',
  'card.close': 'Cerrar la tarjeta de {name}',
  'card.closeShort': 'Cerrar',
  'card.task': 'Tarea',
  'card.level': 'Nivel de desarrollo',
  'card.outOf5': ' de 5',
  'card.year': 'Año',
  'card.placements': 'Etapa del ciclo de vida y principios',
  'card.allStages': 'En todo el ciclo de vida',
  'card.associated': 'Principios asociados',
  'card.type': 'Tipo de recurso',
  'card.language': 'Lenguaje',
  'card.sector': 'Sector',
  'card.link': 'Enlace',
  'card.links': 'Enlaces',
  'card.authors': 'Autores / propietarios',
  'card.open': 'Abrir recurso',
  'card.pin': 'Fijar',
  'card.pinTitle': 'Fijar esta tarjeta bajo el diagrama (hasta {max})',
  'card.copy': 'Copiar enlace',
  'card.copyTitle': 'Copiar un enlace a esta herramienta',
  'card.copied': 'Enlace a la herramienta {id} copiado',

  'pins.count': '({n} de {max})',
  'pins.added': 'Herramienta {id} fijada bajo el diagrama ({n} de {max}).',
  'pins.replaced': ' Se pueden fijar hasta {max} tarjetas: se quitó la herramienta {old}.',
  'pins.removed': 'Herramienta {id} quitada',
  'pins.cleared': 'Se quitaron todas las tarjetas',
  'pins.unpin': 'Quitar {name}',

  'glossary.principles': 'Principios, del anillo exterior al centro',
  'glossary.stages': 'Etapas del ciclo de vida, desde arriba en el sentido del reloj',
  'glossary.task': 'Tarea',
  'glossary.sector': 'Sector',
  'glossary.level': 'Nivel de desarrollo',
  'glossary.badge': 'Etiqueta en el diagrama',

  'cite.copied': 'Cita en {format} copiada',
  'cite.copy': 'Copiar',
  'cite.done': 'Copiada',

  'table.stage': 'Etapa del ciclo de vida',
  'table.principle': 'Principio',
  'table.task': 'Tarea',
  'table.sector': 'Sector',
  'table.category': 'Tipo de recurso',
  'table.language': 'Lenguaje',
  'table.level': 'Nivel de desarrollo',
  'table.allTasks': 'Todas las tareas',
  'table.allSectors': 'Todos los sectores',
  'table.allTypes': 'Todos los tipos',
  'table.allLanguages': 'Todos los lenguajes',
  'table.anyLevel': 'Cualquier nivel',
  'table.levelOption': '{n} o más ({label})',
  'table.search': 'Buscar',
  'table.allTools': '{n} herramientas',
  'table.matching': '{n} de {total} herramientas',
  'table.more': 'Más filtros',
  'table.moreCount': 'Más filtros ({n})',
  'table.none': 'Ninguna herramienta coincide con estos filtros.',
  'table.clear': 'Limpiar filtros',
  'table.remove': 'Quitar filtro: {filter}',
  'table.levelTitle': '{level} / 5 · {label}',
  'table.sortBy': 'Ordenar por',
  'sort.id': 'ID',
  'sort.name': 'Nombre',
  'sort.level': 'Nivel de desarrollo',
  'sort.year': 'Año',
  'sort.asc': 'ascendente',
  'sort.desc': 'descendente',
};

const messages: Record<MessageKey, string> = lang === 'es' ? es : en;

/** Text of `key` in the page language, with `{name}` replaced by `values.name`. */
export function t(key: MessageKey, values: Record<string, string | number> = {}): string {
  return messages[key].replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}

/** "1 tool", "58 tools" (or "1 herramienta", "58 herramientas"). */
export function tools(count: number): string {
  return t(count === 1 ? 'tool.one' : 'tool.other', { n: count.toLocaleString(lang) });
}

/** For tests: the two catalogues must have the same keys. */
export const catalogues = { en, es } as const;
