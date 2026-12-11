import type { ScenarioManifest, SubjectId } from './core/dsl';
import type { LessonDefinition } from './core/metaSchema';
import { GENERATED_LESSONS } from './catalog.generated';

export type { LessonDefinition } from './core/metaSchema';

export interface ScriptLibraryItem {
  code: string;
  subject: SubjectId;
  module: string;
  slug: string;
  fileName: string;
  title: string;
  expression: string;
  topic: string;
  durationSec: number;
  hasReferenceVideo: boolean;
  manifest: ScenarioManifest;
}

const SUBJECT_SORT_ORDER: Record<SubjectId, number> = {
  chemistry: 1,
  algebra: 2,
  physics: 3,
};

export const ALL_LESSONS: LessonDefinition[] = [...GENERATED_LESSONS].sort((a, b) => {
  const sDiff = (SUBJECT_SORT_ORDER[a.subject] ?? 99) - (SUBJECT_SORT_ORDER[b.subject] ?? 99);
  if (sDiff !== 0) return sDiff;
  if (a.order !== b.order) return a.order - b.order;
  return a.slug.localeCompare(b.slug);
});

export function toLibraryItem(def: LessonDefinition): ScriptLibraryItem {
  return {
    code: def.code,
    subject: def.subject,
    module: def.module,
    slug: def.slug,
    fileName: def.fileName,
    title: def.meta.title,
    expression: def.meta.expression,
    topic: def.meta.topic,
    durationSec: def.durationSec,
    hasReferenceVideo: def.meta.video !== null,
    manifest: def.manifest,
  };
}

export const CHEMISTRY_LIBRARY: ScriptLibraryItem[] = ALL_LESSONS
  .filter((l) => l.subject === 'chemistry')
  .map(toLibraryItem);

export const ALGEBRA_LIBRARY: ScriptLibraryItem[] = ALL_LESSONS
  .filter((l) => l.subject === 'algebra')
  .map(toLibraryItem);

export const PHYSICS_LIBRARY: ScriptLibraryItem[] = ALL_LESSONS
  .filter((l) => l.subject === 'physics')
  .map(toLibraryItem);

export const SCRIPT_LIBRARY: ScriptLibraryItem[] = [
  ...CHEMISTRY_LIBRARY,
  ...ALGEBRA_LIBRARY,
  ...PHYSICS_LIBRARY,
];

export function getLessonsBySubject(subject: SubjectId): LessonDefinition[] {
  return ALL_LESSONS.filter((l) => l.subject === subject);
}

export function getLessonsByModule(subject: SubjectId, moduleId: string): LessonDefinition[] {
  return ALL_LESSONS.filter((l) => l.subject === subject && l.module === moduleId);
}

export function findLessonsByQuery(idOrCode: string): LessonDefinition[] {
  const q = idOrCode.trim();
  const byId = ALL_LESSONS.filter((l) => l.manifest.id === q || l.slug === q);
  if (byId.length > 0) return byId;
  return ALL_LESSONS.filter((l) => l.code === q);
}

function mustFindManifest(id: string): ScenarioManifest {
  const found = ALL_LESSONS.find((l) => l.manifest.id === id);
  if (!found) {
    throw new Error(`Required lesson "${id}" not found in catalog.`);
  }
  return found.manifest;
}

export const PRESET_01_MINUS_BRACKET = mustFindManifest('03-minus-pered-skobkoy');
export const PRESET_02_MINUS_START = mustFindManifest('02-minus-v-nachale-skobki');
export const CHEM_01_FORMULA_COEFF = mustFindManifest('chem-01-formula-coeff');
export const CHEM_02_BRACKETS_ATOMS = mustFindManifest('chem-02-brackets-atoms');
export const CHEM_03_MR_H2SO4 = mustFindManifest('chem-03-mr-h2so4');
export const CHEM_04_MR_AL2SO43 = mustFindManifest('chem-04-mr-al2so43');
export const CHEM_05_VALENCE_FIND = mustFindManifest('chem-05-valence-find');
export const CHEM_06_VALENCE_CROSS = mustFindManifest('chem-06-valence-cross');
