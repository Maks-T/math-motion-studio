import { z } from 'zod';

export const SubjectIdSchema = z.enum(['chemistry', 'algebra', 'physics']);
export type SubjectId = z.infer<typeof SubjectIdSchema>;

export interface SubjectTheme {
  id: SubjectId;
  label: string;
  categoryLabel: string;
  uiAccent: string;
  uiAccentHover: string;
  uiSecondary: string;
  bgCenter: string;
  bgMid: string;
  bgEdge: string;
  dotColor: string;
  colors: {
    orange: string;
    purple: string;
    lime: string;
    coral: string;
    white: string;
    muted: string;
    cardInk: string;
  };
  swatchLabels: {
    orange: string;
    purple: string;
    lime: string;
    coral: string;
  };
}

/**
 * Subject-specific visual palettes so videos for Chemistry, Algebra, and future
 * subjects on the channel are instantly recognizable while sharing one brand DNA.
 */
export const SUBJECT_THEMES: Record<SubjectId, SubjectTheme> = {
  chemistry: {
    id: 'chemistry',
    label: 'Химия',
    categoryLabel: 'ХИМИЯ',
    uiAccent: '#2EE6B8',
    uiAccentHover: '#22D3A6',
    uiSecondary: '#4CC9F0',
    bgCenter: '#0F2630',
    bgMid: '#0A1A22',
    bgEdge: '#060F14',
    dotColor: 'rgba(46, 230, 184, 0.075)',
    colors: {
      orange: '#FFBE42', // Atomic masses (Ar), subscripts, valence numerals, numeric totals
      purple: '#4CC9F0', // Chemical elements & formula groups (H, O, S, Al, SO₄)
      lime: '#2EE6B8', // Primary chemistry accent (brackets multiplier, active valence, bars ///)
      coral: '#FF5D6C', // Common mistake contrast & cross-out X
      white: '#FFFFFF',
      muted: '#94AAB8',
      cardInk: '#07131A',
    },
    swatchLabels: {
      orange: 'Масса / число / индекс (янтарный)',
      purple: 'Элемент / формула (бирюзовый)',
      lime: 'Акцент / множитель (мята)',
      coral: 'Ошибка (коралловый)',
    },
  },
  algebra: {
    id: 'algebra',
    label: 'Алгебра',
    categoryLabel: 'АЛГЕБРА',
    uiAccent: '#D4F32A',
    uiAccentHover: '#C5E41F',
    uiSecondary: '#9F8DF7',
    bgCenter: '#181628',
    bgMid: '#11101D',
    bgEdge: '#090812',
    dotColor: 'rgba(190, 198, 255, 0.065)',
    colors: {
      orange: '#F6A665',
      purple: '#9F8DF7',
      lime: '#D4F32A',
      coral: '#F06464',
      white: '#FFFFFF',
      muted: '#9AA0B4',
      cardInk: '#11101C',
    },
    swatchLabels: {
      orange: 'Константа (оранжевый)',
      purple: 'Переменная (фиолетовый)',
      lime: 'Акцент (лайм)',
      coral: 'Ошибка (коралловый)',
    },
  },
  physics: {
    id: 'physics',
    label: 'Физика',
    categoryLabel: 'ФИЗИКА',
    uiAccent: '#FFB703',
    uiAccentHover: '#EAA600',
    uiSecondary: '#38BDF8',
    bgCenter: '#101E33',
    bgMid: '#0B1526',
    bgEdge: '#060B14',
    dotColor: 'rgba(56, 189, 248, 0.075)',
    colors: {
      orange: '#FB923C',
      purple: '#38BDF8',
      lime: '#FFB703',
      coral: '#F43F5E',
      white: '#FFFFFF',
      muted: '#94A3B8',
      cardInk: '#08101C',
    },
    swatchLabels: {
      orange: 'Число / единица (оранжевый)',
      purple: 'Величина (голубой)',
      lime: 'Акцент / закон (янтарь)',
      coral: 'Ошибка (розовый)',
    },
  },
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
}): SubjectTheme {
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
  steps: z.array(ScenarioStepSchema).min(1),
});
export type ScenarioManifest = z.infer<typeof ScenarioManifestSchema>;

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

export interface CompiledStep {
  step: ScenarioStep;
  baseTokens: BaseToken[];
  underlines: L1Underline[];
  arcs: L1ArcTransfer[];
  crossArrows: L1CrossArrow[];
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
