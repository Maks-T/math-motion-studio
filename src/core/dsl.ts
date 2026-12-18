import { z } from 'zod';
import { getTheme, THEMES, type Theme, type ThemeId } from '../themes';

export const SubjectIdSchema = z.enum(['chemistry', 'algebra', 'physics']);
export type SubjectId = z.infer<typeof SubjectIdSchema>;

export type SubjectTheme = Theme;

export const DEFAULT_THEME_BY_SUBJECT: Record<SubjectId, ThemeId> = {
  algebra: 'neon-lime',
  chemistry: 'neon-mint',
  physics: 'neon-blue',
};

/**
 * Subject-specific visual palettes so videos for Chemistry, Algebra, and future
 * subjects on the channel are instantly recognizable while sharing one brand DNA.
 */
export const SUBJECT_THEMES: Record<SubjectId, SubjectTheme> = {
  chemistry: THEMES[DEFAULT_THEME_BY_SUBJECT.chemistry],
  algebra: THEMES[DEFAULT_THEME_BY_SUBJECT.algebra],
  physics: THEMES[DEFAULT_THEME_BY_SUBJECT.physics],
};

/**
 * Resolve the visual theme for any manifest (backwards-compatible with older manifests
 * that only specify `category`).
 */
export function resolveManifestSubject(manifest: {
  subject?: SubjectId;
  category?: string;
}): SubjectId {
  if (manifest.subject && manifest.subject in SUBJECT_THEMES) {
    return manifest.subject;
  }
  const cat = (manifest.category ?? '').trim().toUpperCase();
  if (cat.includes('ХИМ') || cat.includes('CHEM')) return 'chemistry';
  if (cat.includes('ФИЗ') || cat.includes('PHYS')) return 'physics';
  return 'algebra';
}

export function getSubjectTheme(manifest: {
  subject?: SubjectId;
  category?: string;
  themeId?: ThemeId;
}): SubjectTheme {
  if (manifest.themeId && manifest.themeId in THEMES) {
    return getTheme(manifest.themeId);
  }
  return SUBJECT_THEMES[resolveManifestSubject(manifest)];
}

/**
 * Stylebook palette derived directly from the user's reference videos
 * (algebra-01 and algebra-02) plus shared 9:16 canvas dimensions.
 */
export const STYLEBOOK = {
  canvasWidth: 1080,
  canvasHeight: 1920,
  bgCenter: SUBJECT_THEMES.algebra.bgCenter,
  bgMid: SUBJECT_THEMES.algebra.bgMid,
  bgEdge: SUBJECT_THEMES.algebra.bgEdge,
  dotColor: SUBJECT_THEMES.algebra.dotColor,
  colors: SUBJECT_THEMES.algebra.colors,
} as const;

export const TokenColorSchema = z.enum(['orange', 'purple', 'lime', 'coral', 'white']);
export type TokenColor = z.infer<typeof TokenColorSchema>;

export const TransitionStyleSchema = z.enum(['morph', 'fade', 'slide', 'pop']);
export type TransitionStyle = z.infer<typeof TransitionStyleSchema>;

export const AccentModeSchema = z.enum(['lime', 'coral']);
export type AccentMode = z.infer<typeof AccentModeSchema>;

/**
 * L2 Tactic Engine macro actions (Algebra + Chemistry).
 */
export const MacroActionSchema = z.enum([
  'intro',
  'highlight_sign',
  'show_wrong_branch',
  'highlight_terms',
  'reveal_hidden_plus',
  'reveal_hidden_factor',
  'show_distribution_arcs',
  'drop_term',
  'apply_distributive_minus',
  'apply_distributive_multiply',
  'show_error_card',
  'group_terms',
  'collect_constants',
  'swap_terms',
  'show_final_answer',
  // Chemistry-specific L2 macros
  'show_valence',
  'cross_valence',
  'expand_brackets',
  'substitute_mass',
  'simplify_indices',
]);
export type MacroAction = z.infer<typeof MacroActionSchema>;

export const CardDescriptorSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  color: TokenColorSchema,
  crossedOut: z.boolean().optional(),
  errorLabel: z.string().optional(),
});
export type CardDescriptor = z.infer<typeof CardDescriptorSchema>;

export const HighlightCueSchema = z.object({
  /** Substring/token span in top expression (e.g. '(x - b + 1)²', '- b') or 'card:<id>' */
  match: z.string().min(1),
  /** 0-based occurrence index when match appears multiple times in top expression */
  occurrence: z.number().int().min(0).optional(),
  color: TokenColorSchema,
  /** Start progress within the step (0..1, defaults to 0) */
  atStart: z.number().min(0).max(1).optional(),
  /** End progress within the step (0..1, defaults to 1) */
  atEnd: z.number().min(0).max(1).optional(),
  /** Optional short tilted callout label above/below the highlight */
  label: z.string().optional(),
  labelPosition: z.enum(['top', 'bottom']).optional(),
});
export type HighlightCue = z.infer<typeof HighlightCueSchema>;

export const FocusArrowCueSchema = z.object({
  /** Source token span in top expression or 'card:<id>' */
  from: z.string().min(1),
  fromOccurrence: z.number().int().min(0).optional(),
  /** Destination token span in top expression or 'card:<id>' */
  to: z.string().min(1),
  toOccurrence: z.number().int().min(0).optional(),
  color: TokenColorSchema,
  /** Arrow geometry: arch over top, arch under bottom, or double-headed comparison arch */
  style: z.enum(['over', 'under', 'compare']).optional(),
  /** Optional short badge pill shown on the arch apex (e.g. '× (−1)', 'такая же!') */
  badge: z.string().optional(),
  /** Start progress within the step (0..1, defaults to 0) */
  atStart: z.number().min(0).max(1).optional(),
  /** End progress within the step (0..1, defaults to 1) */
  atEnd: z.number().min(0).max(1).optional(),
});
export type FocusArrowCue = z.infer<typeof FocusArrowCueSchema>;

/**
 * L3 Scenario Manifest Step (generated by LLM Director or edited in Inspector).
 */
export const ScenarioStepSchema = z.object({
  id: z.string().min(1),
  startTime: z.number().min(0),
  endTime: z.number().positive(),
  triggerWord: z.string().default(''),
  headlineWhite: z.string().min(1),
  headlineAccent: z.string().min(1),
  accentMode: AccentModeSchema.default('lime'),
  action: MacroActionSchema,
  /** Target expression token or role (e.g. 'minus_bracket', '3x', 'O', '3', 'Al') */
  target: z.string().optional(),
  /** Terms involved in grouping / collecting / swapping */
  terms: z.array(z.string()).optional(),
  /** Wrong expression shown in show_wrong_branch (e.g. '5 - 3x - 2' or 'C₂O₄') */
  wrongExpression: z.string().optional(),
  /** Token index or label to cross with red X in wrongExpression */
  crossAt: z.string().optional(),
  /** Optional explicit override of the top base expression text for this step (e.g. 'P[V] O[II]' or 'Al₂(SO₄)₃') */
  topExpressionOverride: z.string().optional(),
  /** Tilted annotation text below a highlighted top token (e.g. 'вот он', 'индекс ×3', 'постоянная II') */
  annotationText: z.string().optional(),
  /** Intermediate formula line between top expression and cards (e.g. 'x · 1 = II · 3' or '=') */
  subEquation: z.string().optional(),
  /** Optional formula hint shown right below the cards (e.g. 'Ar(H)=1 · Ar(S)=32 · Ar(O)=16') */
  belowCardsFormula: z.string().optional(),
  /** Explicit L1 card layout for this step (optional — compiler infers if omitted) */
  cards: z.array(CardDescriptorSchema).optional(),
  /** Optional card color overrides by card id */
  cardColorOverrides: z.record(z.string(), TokenColorSchema).optional(),
  /** Transition style for morphing/moving/spawning cards */
  transitionStyle: TransitionStyleSchema.default('morph'),
  /** Main caption line 1 (white) */
  caption: z.string().default(''),
  /** Second caption line or highlighted formula line */
  captionAccent: z.string().optional(),
  /** Whether captionAccent is rendered in accent color instead of white */
  captionAccentColored: z.boolean().optional(),
  /** Optional timed highlighter sweeps ("текстовыделитель") synced to voiceover beats */
  highlights: z.array(HighlightCueSchema).optional(),
  /** Optional timed animated comparison/transfer arrows synced to voiceover beats */
  focusArrows: z.array(FocusArrowCueSchema).optional(),
});
export type ScenarioStep = z.infer<typeof ScenarioStepSchema>;

/**
 * L3 Scenario Manifest (Top-Level JSON produced by LLM Director).
 */
export const ScenarioManifestSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subject: SubjectIdSchema.optional(),
  category: z.string().default('ХИМИЯ'),
  baseExpression: z.string().min(1),
  script: z.string().default(''),
  audioUrl: z.string().optional(),
  referenceVideoUrl: z.string().optional(),
  posterUrl: z.string().optional(),
  posterDurationSec: z.number().min(0).max(5).optional(),
  steps: z.array(ScenarioStepSchema).min(1),
});
export type ScenarioManifest = z.infer<typeof ScenarioManifestSchema>;

export const DEFAULT_POSTER_DURATION_SEC = 1.5;

/**
 * Effective poster intro duration in seconds (0 when no poster is set or disabled).
 */
export function getPosterIntroDuration(manifest: {
  posterUrl?: string;
  posterDurationSec?: number;
}): number {
  if (!manifest.posterUrl) return 0;
  if (typeof manifest.posterDurationSec === 'number') {
    return Math.max(0, Math.min(5, manifest.posterDurationSec));
  }
  return DEFAULT_POSTER_DURATION_SEC;
}

/**
 * L1 Low-level graphic primitives & tokenized base expression.
 */
export type BaseTokenType =
  | 'constant'
  | 'variable'
  | 'sign'
  | 'bracket'
  | 'multiplier'
  | 'operator'
  | 'element'
  | 'subscript'
  | 'coefficient';

export interface BaseToken {
  id: string;
  text: string;
  type: BaseTokenType;
  color: TokenColor;
  insideBracket: boolean;
  isHiddenPlus?: boolean;
  /** Optional Roman numeral or unknown valence rendered above a chemical element (e.g. 'II', 'V', 'x') */
  valence?: string;
  /** Optional valence label color override */
  valenceColor?: TokenColor;
  /** True when token is a subscript number right after an element or closing bracket */
  isSubscript?: boolean;
}

export interface SlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface L1CardKeyframe {
  id: string;
  text: string;
  fromText?: string;
  color: TokenColor;
  fromSlot: SlotRect;
  toSlot: SlotRect;
  /** Vertical arc height in px during move_slot / swap (negative = up, positive = down) */
  arcOffsetY: number;
  opacityFrom: number;
  opacityTo: number;
  scaleFrom: number;
  scaleTo: number;
  crossedOut?: boolean;
  errorLabel?: string;
  isMorphResult?: boolean;
  morphSourceIds?: string[];
  transitionStyle: TransitionStyle;
}

export interface L1Underline {
  tokenIndex: number;
  color: TokenColor;
  annotation?: string;
  annotationColor?: TokenColor;
}

export interface L1ArcTransfer {
  fromTokenIndex: number;
  toTarget: 'card' | 'topToken';
  toIndex: number;
  color: TokenColor;
  badgeText?: string;
  direction: 'over' | 'under';
}

export interface L1CrossArrow {
  fromTokenIndex: number;
  toTokenIndex: number;
  color: TokenColor;
  label?: string;
}

export interface L1WrongBranch {
  expression: string;
  crossAt: string;
  position: 'center' | 'aboveCards';
}

export interface L1Highlight {
  targetType: 'tokens' | 'card';
  startTokenIndex?: number;
  endTokenIndex?: number;
  cardIndex?: number;
  color: TokenColor;
  atStart: number;
  atEnd: number;
  label?: string;
  labelPosition: 'top' | 'bottom';
}

export interface L1FocusArrow {
  fromType: 'tokens' | 'card';
  fromStartToken?: number;
  fromEndToken?: number;
  fromCardIndex?: number;
  toType: 'tokens' | 'card';
  toStartToken?: number;
  toEndToken?: number;
  toCardIndex?: number;
  color: TokenColor;
  style: 'over' | 'under' | 'compare';
  badge?: string;
  atStart: number;
  atEnd: number;
}

export interface CompiledStep {
  step: ScenarioStep;
  baseTokens: BaseToken[];
  underlines: L1Underline[];
  arcs: L1ArcTransfer[];
  crossArrows: L1CrossArrow[];
  highlights?: L1Highlight[];
  focusArrows?: L1FocusArrow[];
  cards: L1CardKeyframe[];
  wrongBranch?: L1WrongBranch;
  subEquation?: string;
  belowCardsFormula?: string;
  showEqualsBeforeCards?: boolean;
  fadeOutMorphCards?: L1CardKeyframe[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  stepId?: string;
  message: string;
}

export interface CompiledTimeline {
  manifest: ScenarioManifest;
  duration: number;
  compiledSteps: CompiledStep[];
  validationIssues: ValidationIssue[];
  isValid: boolean;
}

export interface EvaluatedCard {
  id: string;
  text: string;
  color: TokenColor;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  scale: number;
  crossedOut?: boolean;
  crossProgress: number;
  errorLabel?: string;
}

export interface EvaluatedFrameState {
  timeSec: number;
  duration: number;
  stepIndex: number;
  stepProgress: number; // 0..1 within current step
  compiledStep: CompiledStep;
  cards: EvaluatedCard[];
  arcProgress: number;
  underlineProgress: number;
  wrongCrossProgress: number;
  crossArrowProgress: number;
}
