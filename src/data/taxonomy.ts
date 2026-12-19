/**
 * Vocabularies used by the typology, as defined in
 * Ortega-Bolaños et al. (2024), Artificial Intelligence Review 57:110.
 *
 * The CSV values are mapped to stable ids here, so the rest of the code never
 * depends on the exact spelling used in the spreadsheet (e.g. the CSV spells
 * "Businness and problem understanding"). Labels are given in English and
 * Spanish; the page language picks one (see src/i18n/lang.ts).
 */
import { lang, pick, type Localized } from '../i18n/lang.ts';

/* ------------------------------------------------------------------ */
/* AI life-cycle stages (Fig. 1 of the paper), in life-cycle order.    */
/* The diagram draws them clockwise starting at 12 o'clock.            */
/* ------------------------------------------------------------------ */

export const STAGE_IDS = ['business', 'planning', 'data', 'model', 'evaluation', 'deployment'] as const;
export type StageId = (typeof STAGE_IDS)[number];

export interface Stage {
  id: StageId;
  label: string;
  short: string;
  description: string;
  /** Colour of the dots of this stage (palette of the original typology). */
  color: string;
  csv: readonly string[];
}

interface StageSource extends Omit<Stage, 'label' | 'short' | 'description'> {
  label: Localized;
  short: Localized;
  description: Localized;
}

const STAGE_SOURCE: readonly StageSource[] = [
  {
    id: 'business',
    label: { en: 'Business and problem understanding', es: 'Comprensión del negocio y del problema' },
    short: { en: 'Business', es: 'Negocio' },
    description: {
      en: 'Define the objectives, scope and approach of the AI-based solution.',
      es: 'Definir los objetivos, el alcance y el enfoque de la solución basada en IA.',
    },
    color: '#FCBF49',
    csv: ['Business and problem understanding', 'Businness and problem understanding'],
  },
  {
    id: 'planning',
    label: { en: 'Planning and design', es: 'Planificación y diseño' },
    short: { en: 'Planning', es: 'Planificación' },
    description: {
      en: 'Plan the project and design the system and its requirements.',
      es: 'Planificar el proyecto y diseñar el sistema y sus requisitos.',
    },
    color: '#E29578',
    csv: ['Planning and design'],
  },
  {
    id: 'data',
    label: {
      en: 'Collection, understanding and preparation of data',
      es: 'Recolección, comprensión y preparación de los datos',
    },
    short: { en: 'Data', es: 'Datos' },
    description: {
      en: 'Collect, explore, clean and prepare the datasets.',
      es: 'Recolectar, explorar, limpiar y preparar los conjuntos de datos.',
    },
    color: '#53B93F',
    csv: ['Collection, understanding and preparation of data'],
  },
  {
    id: 'model',
    label: { en: 'Model setup and training', es: 'Configuración y entrenamiento del modelo' },
    short: { en: 'Model', es: 'Modelo' },
    description: {
      en: 'Select, configure and train the ML / DL models.',
      es: 'Seleccionar, configurar y entrenar los modelos de ML / DL.',
    },
    color: '#DB7807',
    csv: ['Model setup and training'],
  },
  {
    id: 'evaluation',
    label: { en: 'Performance evaluation', es: 'Evaluación del desempeño' },
    short: { en: 'Evaluation', es: 'Evaluación' },
    description: {
      en: 'Assess how the model performs and behaves before it is released.',
      es: 'Evaluar cómo se desempeña y se comporta el modelo antes de ponerlo en producción.',
    },
    color: '#83C5BE',
    csv: ['Performance evaluation'],
  },
  {
    id: 'deployment',
    label: { en: 'Deployment and monitoring', es: 'Despliegue y monitoreo' },
    short: { en: 'Deployment', es: 'Despliegue' },
    description: {
      en: 'Put the system into production and monitor it over time.',
      es: 'Poner el sistema en producción y monitorearlo en el tiempo.',
    },
    color: '#B4505C',
    csv: ['Deployment and monitoring'],
  },
];

export const STAGES: readonly Stage[] = STAGE_SOURCE.map((stage) => ({
  ...stage,
  label: pick(stage.label),
  short: pick(stage.short),
  description: pick(stage.description),
}));

/* ------------------------------------------------------------------ */
/* High-level principles, from the outer ring to the centre.           */
/* Definitions: Table 2 of the paper (after Floridi & Cowls, 2019);    */
/* Governance: section 3 of the paper (after Floridi, 2018).           */
/* ------------------------------------------------------------------ */

export const PRINCIPLE_IDS = [
  'explicability',
  'justice',
  'non-maleficence',
  'beneficence',
  'autonomy',
  'governance',
] as const;
export type PrincipleId = (typeof PRINCIPLE_IDS)[number];

export interface Principle {
  id: PrincipleId;
  label: string;
  /** Text of the badge that names the ring in the diagram. */
  abbr: string;
  /** Fill of the ring (palette of the original typology). */
  ring: string;
  description: string;
  csv: readonly string[];
}

interface PrincipleSource extends Omit<Principle, 'label' | 'abbr' | 'description'> {
  label: Localized;
  abbr: Localized;
  description: Localized;
}

const PRINCIPLE_SOURCE: readonly PrincipleSource[] = [
  {
    id: 'explicability',
    label: { en: 'Explicability', es: 'Explicabilidad' },
    abbr: { en: 'E', es: 'E' },
    ring: '#0D4A64',
    description: {
      en: 'Enabling the other principles through intelligibility and accountability.',
      es: 'Hacer posibles los demás principios mediante la inteligibilidad y la rendición de cuentas.',
    },
    csv: ['Explicability'],
  },
  {
    id: 'justice',
    label: { en: 'Justice', es: 'Justicia' },
    abbr: { en: 'J', es: 'J' },
    ring: '#134C7E',
    description: {
      en: 'Promoting prosperity, preserving solidarity, avoiding unfairness.',
      es: 'Promover la prosperidad, preservar la solidaridad y evitar la injusticia.',
    },
    csv: ['Justice'],
  },
  {
    id: 'non-maleficence',
    label: { en: 'Non-maleficence', es: 'No maleficencia' },
    abbr: { en: 'Non M', es: 'No M' },
    ring: '#2D90A8',
    description: {
      en: 'Privacy, security and “capability caution”.',
      es: 'Privacidad, seguridad y “cautela ante las capacidades”.',
    },
    csv: ['Non-Maleficence', 'Non-maleficence'],
  },
  {
    id: 'beneficence',
    label: { en: 'Beneficence', es: 'Beneficencia' },
    abbr: { en: 'B', es: 'B' },
    ring: '#90E0EF',
    description: {
      en: 'Promoting well-being, preserving dignity, and sustaining the planet.',
      es: 'Promover el bienestar, preservar la dignidad y sostener el planeta.',
    },
    csv: ['Beneficence'],
  },
  {
    id: 'autonomy',
    label: { en: 'Autonomy', es: 'Autonomía' },
    abbr: { en: 'A', es: 'A' },
    ring: '#CAF0F8',
    description: {
      en: 'The power to decide (to decide): people keep control over which decisions are delegated to AI.',
      es: 'El poder de decidir (qué decidir): las personas conservan el control sobre qué decisiones se delegan a la IA.',
    },
    csv: ['Autonomy'],
  },
  {
    id: 'governance',
    label: { en: 'Governance', es: 'Gobernanza' },
    abbr: { en: 'G', es: 'G' },
    ring: '#FFFFFF',
    description: {
      en: 'Establishing and implementing policies, procedures and standards for the proper development, use and management of the infosphere. It sits at the centre because it unifies the resources of the other five principles across every stage.',
      es: 'Establecer e implementar políticas, procedimientos y estándares para el desarrollo, el uso y la gestión adecuados de la infosfera. Está en el centro porque unifica los recursos de los otros cinco principios en todas las etapas.',
    },
    csv: ['Governance'],
  },
];

export const PRINCIPLES: readonly Principle[] = PRINCIPLE_SOURCE.map((principle) => ({
  ...principle,
  label: pick(principle.label),
  abbr: pick(principle.abbr),
  description: pick(principle.description),
}));

/**
 * Badge text used to lay out the dots. It does not depend on the language, so
 * every dot keeps the same position in English and in Spanish.
 */
export const LAYOUT_BADGE: Readonly<Record<PrincipleId, string>> = Object.fromEntries(
  PRINCIPLE_SOURCE.map((principle) => [principle.id, principle.abbr.en]),
) as Record<PrincipleId, string>;

/** The principle drawn in the centre of the diagram, not tied to a stage. */
export const CENTRE_PRINCIPLE: PrincipleId = 'governance';

/** Colour of the Governance dots (they have no stage). */
export const GOVERNANCE_DOT = '#3157D5';

/* ------------------------------------------------------------------ */
/* ML tasks                                                            */
/* ------------------------------------------------------------------ */

export const TASK_IDS = ['R', 'BC', 'MC', 'NLP', 'CV', 'C', 'DR', 'TS'] as const;
export type TaskId = (typeof TASK_IDS)[number];

export interface Task {
  id: TaskId;
  label: string;
  /** Badge colours, shared by the legend and the tool cards. */
  color: string;
  text: string;
  csv: readonly string[];
}

const TASK_SOURCE: readonly (Omit<Task, 'label'> & { label: Localized })[] = [
  { id: 'R', label: { en: 'Regression', es: 'Regresión' }, color: '#F7D78E', text: '#1D3246', csv: ['Regression'] },
  {
    id: 'BC',
    label: { en: 'Binary Classification', es: 'Clasificación binaria' },
    color: '#C3DEA3',
    text: '#1D3246',
    csv: ['Binary Classification'],
  },
  {
    id: 'MC',
    label: { en: 'Multi-class Classification', es: 'Clasificación multiclase' },
    color: '#9FD5C0',
    text: '#1D3246',
    csv: ['Multi-class Classification', 'Multiclass Classification'],
  },
  {
    id: 'NLP',
    label: { en: 'Natural Language Processing', es: 'Procesamiento de lenguaje natural' },
    color: '#A9D0CD',
    text: '#1D3246',
    csv: ['Natural Language Processing'],
  },
  {
    id: 'CV',
    label: { en: 'Computer Vision', es: 'Visión por computador' },
    color: '#B7C8D9',
    text: '#1D3246',
    csv: ['Computer Vision'],
  },
  { id: 'C', label: { en: 'Clustering', es: 'Agrupamiento' }, color: '#F6C79A', text: '#1D3246', csv: ['Clustering'] },
  {
    id: 'DR',
    label: { en: 'Dimensionality Reduction', es: 'Reducción de dimensionalidad' },
    color: '#A9CBE5',
    text: '#1D3246',
    csv: ['Dimensionality Reduction'],
  },
  {
    id: 'TS',
    label: { en: 'Time Series', es: 'Series de tiempo' },
    color: '#F4B39A',
    text: '#1D3246',
    csv: ['Time Series', 'Times Series'],
  },
];

export const TASKS: readonly Task[] = TASK_SOURCE.map((task) => ({ ...task, label: pick(task.label) }));

/* ------------------------------------------------------------------ */
/* Sector that created the tool                                        */
/* ------------------------------------------------------------------ */

export const SECTOR_IDS = ['academic', 'private', 'public', 'ngo'] as const;
export type SectorId = (typeof SECTOR_IDS)[number];

export interface Sector {
  id: SectorId;
  label: string;
  /** Legend symbol inherited from the original typology. */
  symbol: 'plus' | 'circle' | 'square' | 'diamond';
  csv: readonly string[];
}

const SECTOR_SOURCE: readonly (Omit<Sector, 'label'> & { label: Localized })[] = [
  { id: 'academic', label: { en: 'Academic', es: 'Académico' }, symbol: 'plus', csv: ['Academic'] },
  { id: 'private', label: { en: 'Private', es: 'Privado' }, symbol: 'circle', csv: ['Private'] },
  { id: 'public', label: { en: 'Public', es: 'Público' }, symbol: 'square', csv: ['Public'] },
  { id: 'ngo', label: { en: 'NGO', es: 'ONG' }, symbol: 'diamond', csv: ['NGO'] },
];

export const SECTORS: readonly Sector[] = SECTOR_SOURCE.map((sector) => ({ ...sector, label: pick(sector.label) }));

/* ------------------------------------------------------------------ */
/* Resource types and their three macro categories (section 3).        */
/* ------------------------------------------------------------------ */

export const CATEGORY_IDS = ['technical', 'hybrid', 'non-technical'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface Category {
  id: CategoryId;
  label: string;
  description: string;
}

const CATEGORY_SOURCE: readonly { id: CategoryId; label: Localized; description: Localized }[] = [
  {
    id: 'technical',
    label: { en: 'Technical', es: 'Técnico' },
    description: {
      en: 'Code, apps, datasets, programs and voice assistants: concrete, applicable solutions.',
      es: 'Código, aplicaciones, conjuntos de datos, programas y asistentes de voz: soluciones concretas y aplicables.',
    },
  },
  {
    id: 'hybrid',
    label: { en: 'Hybrid', es: 'Híbrido' },
    description: {
      en: 'Books, checklists, courses, examples, guides, compendiums, tutorials and websites that blend theory with practice.',
      es: 'Libros, listas de verificación, cursos, ejemplos, guías, compendios, tutoriales y sitios web que combinan teoría y práctica.',
    },
  },
  {
    id: 'non-technical',
    label: { en: 'Non-technical', es: 'No técnico' },
    description: {
      en: 'Articles, frameworks, guidelines, standards, laws and other documents that give conceptual, ethical and legal guidance.',
      es: 'Artículos, marcos, lineamientos, estándares, leyes y otros documentos que dan orientación conceptual, ética y legal.',
    },
  },
];

export const CATEGORIES: readonly Category[] = CATEGORY_SOURCE.map((category) => ({
  ...category,
  label: pick(category.label),
  description: pick(category.description),
}));

/** Every resource type found in the review, keyed by its CSV spelling. */
export const TOOL_TYPES: Readonly<Record<string, CategoryId>> = {
  // Technical
  App: 'technical',
  Code: 'technical',
  Dataset: 'technical',
  Program: 'technical',
  'Voice Assistant': 'technical',
  // Hybrid
  Book: 'hybrid',
  Checklist: 'hybrid',
  Course: 'hybrid',
  Examples: 'hybrid',
  Guide: 'hybrid',
  'Resource Compendium': 'hybrid',
  'Tool Compendium': 'hybrid',
  Tutorial: 'hybrid',
  Website: 'hybrid',
  // Non-technical
  Article: 'non-technical',
  'Case Studies': 'non-technical',
  Certification: 'non-technical',
  'Code of Ethics': 'non-technical',
  'Code of Practice': 'non-technical',
  'Contractual Terms': 'non-technical',
  Guidelines: 'non-technical',
  Law: 'non-technical',
  License: 'non-technical',
  Playbook: 'non-technical',
  'Practical Framework': 'non-technical',
  Principles: 'non-technical',
  Report: 'non-technical',
  Standard: 'non-technical',
  'Theoretical Framework': 'non-technical',
  'Theory Document': 'non-technical',
  'White Paper': 'non-technical',
};

/* ------------------------------------------------------------------ */
/* Spanish names of the free values of the spreadsheet. Values that   */
/* are not listed keep their English spelling.                         */
/* ------------------------------------------------------------------ */

const TYPE_ES: Readonly<Record<string, string>> = {
  App: 'Aplicación',
  Code: 'Código',
  Dataset: 'Conjunto de datos',
  Program: 'Programa',
  'Voice Assistant': 'Asistente de voz',
  Book: 'Libro',
  Checklist: 'Lista de verificación',
  Course: 'Curso',
  Examples: 'Ejemplos',
  Guide: 'Guía',
  'Resource Compendium': 'Compendio de recursos',
  'Tool Compendium': 'Compendio de herramientas',
  Tutorial: 'Tutorial',
  Website: 'Sitio web',
  Article: 'Artículo',
  'Case Studies': 'Estudios de caso',
  Certification: 'Certificación',
  'Code of Ethics': 'Código de ética',
  'Code of Practice': 'Código de buenas prácticas',
  'Contractual Terms': 'Cláusulas contractuales',
  Guidelines: 'Lineamientos',
  Law: 'Ley',
  License: 'Licencia',
  Playbook: 'Manual de prácticas',
  'Practical Framework': 'Marco práctico',
  Principles: 'Principios',
  Report: 'Informe',
  Standard: 'Estándar',
  'Theoretical Framework': 'Marco teórico',
  'Theory Document': 'Documento teórico',
  'White Paper': 'Libro blanco',
};

const ASSOCIATED_ES: Readonly<Record<string, string>> = {
  Fairness: 'Equidad',
  Interpretability: 'Interpretabilidad',
  Explicability: 'Explicabilidad',
  Auditability: 'Auditabilidad',
  Reliability: 'Fiabilidad',
  'Social Good': 'Bien social',
  Privacy: 'Privacidad',
  Responsibility: 'Responsabilidad',
  Accountability: 'Rendición de cuentas',
  Transparency: 'Transparencia',
  Security: 'Seguridad',
  Safety: 'Protección',
  'Well-being': 'Bienestar',
  Prevention: 'Prevención',
  Agency: 'Agencia',
  Trust: 'Confianza',
  'Quality Data': 'Calidad de los datos',
  Inclusion: 'Inclusión',
  Sustainability: 'Sostenibilidad',
  'Human Rights': 'Derechos humanos',
  'Trade-offs': 'Compensaciones',
  Traceability: 'Trazabilidad',
  Reproducibility: 'Reproducibilidad',
  Diversity: 'Diversidad',
  Literacy: 'Alfabetización',
  'Non-Maleficence': 'No maleficencia',
  Autonomy: 'Autonomía',
  Beneficence: 'Beneficencia',
  'Human Oversight': 'Supervisión humana',
  Justice: 'Justicia',
};

const LANGUAGE_ES: Readonly<Record<string, string>> = { Unknown: 'Desconocido' };

const translate = (table: Readonly<Record<string, string>>) => (value: string) =>
  lang === 'es' ? (table[value] ?? value) : value;

/** Name of a resource type in the page language. */
export const typeLabel = translate(TYPE_ES);
/** Name of an associated principle in the page language. */
export const associatedLabel = translate(ASSOCIATED_ES);
/** Name of a programming language ("Unknown" is translated). */
export const languageLabel = translate(LANGUAGE_ES);

/* ------------------------------------------------------------------ */
/* Level of development (section 3): functionality, documentation and  */
/* examples, updates and requirements. Continuous scores from 1 to 5.  */
/* ------------------------------------------------------------------ */

const LEVEL_SOURCE = [
  { value: 1, label: { en: 'Insufficient', es: 'Insuficiente' } },
  { value: 2, label: { en: 'Basic', es: 'Básico' } },
  { value: 3, label: { en: 'Intermediate', es: 'Intermedio' } },
  { value: 4, label: { en: 'High', es: 'Alto' } },
  { value: 5, label: { en: 'Advanced', es: 'Avanzado' } },
] as const;

export const LEVELS: readonly { value: number; label: string }[] = LEVEL_SOURCE.map((level) => ({
  value: level.value,
  label: pick(level.label),
}));

/** Value used in the CSV when a field does not apply to a resource. */
export const NOT_APPLICABLE = 'Does not apply';

/* ------------------------------------------------------------------ */
/* Lookup helpers                                                      */
/* ------------------------------------------------------------------ */

function byId<T extends { id: string }>(items: readonly T[]): ReadonlyMap<T['id'], T> {
  return new Map(items.map((item) => [item.id, item]));
}

function byCsv<T extends { id: string; csv: readonly string[] }>(items: readonly T[]): ReadonlyMap<string, T['id']> {
  const map = new Map<string, T['id']>();
  for (const item of items) for (const value of item.csv) map.set(value.toLowerCase(), item.id);
  return map;
}

export const stageById = byId(STAGES);
export const principleById = byId(PRINCIPLES);
export const taskById = byId(TASKS);
export const sectorById = byId(SECTORS);
export const categoryById = byId(CATEGORIES);

export const stageFromCsv = byCsv(STAGES);
export const principleFromCsv = byCsv(PRINCIPLES);
export const taskFromCsv = byCsv(TASKS);
export const sectorFromCsv = byCsv(SECTORS);

export function getStage(id: StageId): Stage {
  return stageById.get(id)!;
}
export function getPrinciple(id: PrincipleId): Principle {
  return principleById.get(id)!;
}

/**
 * Human label for a continuous level score. Scores between two ranks are
 * described as a range, as the paper does (e.g. 4.7 → "High–Advanced").
 */
export function levelLabel(value: number): string {
  const clamp = (n: number) => Math.min(5, Math.max(1, n));
  const low = clamp(Math.floor(value));
  const high = clamp(Math.ceil(value));
  const lowLabel = LEVELS[low - 1]!.label;
  return low === high ? lowLabel : `${lowLabel}–${LEVELS[high - 1]!.label}`;
}
