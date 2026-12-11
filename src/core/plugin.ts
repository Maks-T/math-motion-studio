import type {
  BaseToken,
  CardDescriptor,
  L1ArcTransfer,
  L1CrossArrow,
  L1Underline,
  MacroAction,
  ScenarioStep,
  SubjectId,
} from './dsl';
import type { ThemeId } from '../themes';

export interface ModuleDef {
  id: string;
  title: string;
  order: number;
  textbookRef?: string;
}

export interface ActionCompileContext {
  step: ScenarioStep;
  baseTokens: BaseToken[];
  prevCards: CardDescriptor[];
  activeCards: CardDescriptor[];
  underlines: L1Underline[];
  arcs: L1ArcTransfer[];
  crossArrows: L1CrossArrow[];
  findTokenIndex: (target?: string) => number;
}

export interface ActionHandler {
  /** If true and step.cards is omitted, step renders with no bottom cards instead of inheriting prevCards. */
  emptyCardsWhenOmitted?: boolean;
  /** Populate subject-specific underlines, arcs, and crossArrows for this step. */
  compile(ctx: ActionCompileContext): void;
}

export type TokenIndexResolver = (
  tokens: BaseToken[],
  normalizedTarget: string,
  stage: 'beforeExact' | 'afterExact'
) => number;

export interface SubjectPlugin {
  id: SubjectId;
  label: string;
  defaultThemeId: ThemeId;
  tokenize(expr: string): BaseToken[];
  modules: ModuleDef[];
  actions?: Partial<Record<MacroAction, ActionHandler>>;
  resolveTokenIndex?: TokenIndexResolver;
}

const registry = new Map<SubjectId, SubjectPlugin>();

export function registerSubject(plugin: SubjectPlugin): void {
  registry.set(plugin.id, plugin);
}

export function getSubject(id: SubjectId): SubjectPlugin {
  const plugin = registry.get(id);
  if (!plugin) {
    throw new Error(
      `Subject plugin "${id}" is not registered. Import "src/subjects/register" before compiling timelines.`
    );
  }
  return plugin;
}

export function listSubjects(): SubjectPlugin[] {
  return Array.from(registry.values());
}
