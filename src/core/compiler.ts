import {
  BaseToken,
  CardDescriptor,
  CompiledStep,
  CompiledTimeline,
  EvaluatedCard,
  EvaluatedFrameState,
  L1ArcTransfer,
  L1CardKeyframe,
  L1CrossArrow,
  L1FocusArrow,
  L1Highlight,
  L1Underline,
  resolveManifestSubject,
  ScenarioManifest,
  ScenarioManifestSchema,
  ScenarioStep,
  SlotRect,
  STYLEBOOK,
  SubjectId,
  ValidationIssue,
} from './dsl';
import { ActionHandler, getSubject } from './plugin';
import { normalizeMathText, subscriptToAscii } from './text';
import { tokenizeExpression } from '../subjects/algebra/tokenizer';
import { tokenizeChemistryExpression } from '../subjects/chemistry/tokenizer';

export { normalizeMathText, subscriptToAscii, tokenizeExpression, tokenizeChemistryExpression };

/**
 * Cubic ease-out for crisp motion graphics settling.
 */
export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Smooth ease-in-out for parabolic slot swaps and merges.
 */
export function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function tokenizeForSubject(rawExpr: string, subject: SubjectId): BaseToken[] {
  return getSubject(subject).tokenize(rawExpr);
}

/**
 * Compute centered horizontal SlotRects for a row of L1 token cards on the 1080×1920 Canvas.
 * Card widths adapt smoothly to text length while keeping generous padding and balanced gaps.
 */
export function computeCardSlots(
  cards: CardDescriptor[],
  canvasWidth: number = STYLEBOOK.canvasWidth,
  rowCenterY: number = 1135
): SlotRect[] {
  if (cards.length === 0) return [];

  const cardHeight = cards.length >= 4 ? 172 : 204;
  const gap = cards.length >= 4 ? 22 : 30;

  const widths = cards.map((card) => {
    const cleanLen = card.text.replace(/\s+/g, '').length;
    if (cleanLen <= 1) return 190;
    if (cleanLen === 2) return 250;
    if (cleanLen === 3) return 312;
    if (cleanLen === 4) return 350;
    return Math.min(440, 150 + cleanLen * 44);
  });

  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + gap * Math.max(0, cards.length - 1);
  const maxAllowed = canvasWidth - 96;
  const scaleFactor = totalWidth > maxAllowed ? maxAllowed / totalWidth : 1;

  const scaledWidths = widths.map((w) => Math.round(w * scaleFactor));
  const scaledGap = Math.round(gap * scaleFactor);
  const scaledHeight = Math.round(cardHeight * Math.min(1, scaleFactor + 0.08));
  const finalTotalWidth =
    scaledWidths.reduce((acc, w) => acc + w, 0) +
    scaledGap * Math.max(0, cards.length - 1);

  let cursorX = (canvasWidth - finalTotalWidth) / 2;
  const topY = rowCenterY - scaledHeight / 2;

  return scaledWidths.map((w) => {
    const rect: SlotRect = {
      x: cursorX,
      y: topY,
      width: w,
      height: scaledHeight,
    };
    cursorX += w + scaledGap;
    return rect;
  });
}

/**
 * Find the best matching BaseToken index for a symbolic target descriptor
 * (e.g. 'minus_bracket', 'factor', '3x', '-2', 'bracket_subscript', 'O', '3').
 */
export function findBaseTokenIndex(
  tokens: BaseToken[],
  target?: string,
  subject?: SubjectId
): number {
  if (!target || tokens.length === 0) return -1;
  const norm = subscriptToAscii(target).toLowerCase().replace(/−/g, '-').replace(/\s+/g, '');
  const resolver = subject ? getSubject(subject).resolveTokenIndex : undefined;

  if (norm === 'minus_bracket' || norm === 'leading_minus' || norm === 'sign') {
    const idx = tokens.findIndex(
      (t, idx) =>
        (t.type === 'sign' || t.type === 'multiplier' || t.type === 'coefficient') &&
        !t.insideBracket &&
        (tokens[idx + 1]?.text === '(' ||
          tokens[idx + 1]?.text === '·' ||
          tokens[idx + 1]?.type === 'element')
    );
    if (idx !== -1) return idx;
    return tokens.findIndex((t) => t.color === 'lime');
  }

  if (resolver) {
    const before = resolver(tokens, norm, 'beforeExact');
    if (before !== -1) return before;
  }

  if (norm === 'factor' || norm === 'multiplier' || norm === '-1') {
    const idx = tokens.findIndex(
      (t) => t.type === 'multiplier' || t.type === 'coefficient' || t.color === 'lime'
    );
    if (idx !== -1) return idx;
  }

  // Exact match on normalized text
  const exact = tokens.findIndex(
    (t) => subscriptToAscii(t.text).toLowerCase().replace(/−/g, '-').replace(/\s+/g, '') === norm
  );
  if (exact !== -1) return exact;

  if (resolver) {
    const after = resolver(tokens, norm, 'afterExact');
    if (after !== -1) return after;
  }

  // Stripped sign match (e.g. target '-2' matches token '2' preceded by '−')
  const stripped = norm.replace(/^[+-]/, '');
  const byValue = tokens.findIndex(
    (t) => subscriptToAscii(t.text).toLowerCase().replace(/−/g, '-').replace(/\s+/g, '') === stripped
  );
  if (byValue !== -1) return byValue;

  return -1;
}

/**
 * Find a contiguous span of BaseTokens matching a normalized expression substring
 * (e.g. '(x - b + 1)²', '(b - x - 1)', '- b', '+ 1', '2AB').
 */
export function findTokenSpan(
  tokens: BaseToken[],
  match: string,
  occurrence: number = 0
): { start: number; end: number } | null {
  if (!match || tokens.length === 0) return null;
  const norm = (s: string) =>
    subscriptToAscii(s)
      .toLowerCase()
      .replace(/−/g, '-')
      .replace(/×/g, '·')
      .replace(/\*/g, '·')
      .replace(/\s+/g, '');

  const target = norm(match);
  if (!target) return null;

  const normTokens = tokens.map((t) => norm(t.text));
  let seen = 0;

  for (let start = 0; start < normTokens.length; start++) {
    let acc = '';
    for (let end = start; end < normTokens.length; end++) {
      acc += normTokens[end];
      if (acc === target) {
        if (seen === occurrence) {
          return { start, end };
        }
        seen++;
        break;
      }
      if (!target.startsWith(acc)) {
        break;
      }
    }
  }

  return null;
}

/**
 * Validate an L3 ScenarioManifest using Zod + semantic AST token checks.
 * Ensures the LLM never references non-existent tokens or broken time ranges.
 */
export function validateManifest(input: unknown): {
  manifest: ScenarioManifest | null;
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const parsed = ScenarioManifestSchema.safeParse(input);

  if (!parsed.success) {
    for (const err of parsed.error.issues) {
      issues.push({
        severity: 'error',
        message: `Схема JSON (${err.path.join('.')}): ${err.message}`,
      });
    }
    return { manifest: null, issues };
  }

  const manifest = parsed.data;
  const subject = resolveManifestSubject(manifest);
  const baseTokens = tokenizeForSubject(manifest.baseExpression, subject);

  if (baseTokens.length === 0) {
    issues.push({
      severity: 'error',
      message: 'Базовое выражение не содержит распознаваемых токенов.',
    });
  }

  let prevEnd = 0;
  for (let i = 0; i < manifest.steps.length; i++) {
    const step = manifest.steps[i];
    if (step.endTime <= step.startTime) {
      issues.push({
        severity: 'error',
        stepId: step.id,
        message: `Шаг ${i + 1}: время окончания (${step.endTime}с) должно быть больше начала (${step.startTime}с).`,
      });
    }
    if (i > 0 && step.startTime < prevEnd - 0.05) {
      issues.push({
        severity: 'warning',
        stepId: step.id,
        message: `Шаг ${i + 1}: перекрывается по времени с предыдущим шагом.`,
      });
    }
    prevEnd = step.endTime;

    if (step.target && step.action !== 'show_final_answer' && step.action !== 'intro') {
      const stepTokens = step.topExpressionOverride
        ? tokenizeForSubject(step.topExpressionOverride, subject)
        : baseTokens;
      const foundInExpr = findBaseTokenIndex(stepTokens, step.target, subject) !== -1;
      const foundInCards = Boolean(step.cards?.some((c) => c.id === step.target));
      if (!foundInExpr && !foundInCards) {
        issues.push({
          severity: 'warning',
          stepId: step.id,
          message: `Шаг ${i + 1}: целевой токен «${step.target}» не найден в выражении «${step.topExpressionOverride ?? manifest.baseExpression}».`,
        });
      }
    }
  }

  return { manifest, issues };
}

/**
 * Infer default cards if an L3 step doesn't explicitly list cards.
 */
function inferCardsForStep(
  step: ScenarioStep,
  prevCards: CardDescriptor[],
  baseTokens: BaseToken[],
  actionHandler?: ActionHandler
): CardDescriptor[] {
  if (step.cards) {
    return step.cards.map((c) => ({
      ...c,
      color: step.cardColorOverrides?.[c.id] ?? c.color,
    }));
  }

  if (
    actionHandler?.emptyCardsWhenOmitted ||
    step.action === 'intro' ||
    step.action === 'highlight_sign' ||
    step.action === 'highlight_terms' ||
    step.action === 'show_wrong_branch'
  ) {
    return [];
  }

  if (step.action === 'group_terms' && step.terms && step.terms.length >= 2 && prevCards.length >= 2) {
    const norm = (s: string) => s.replace(/−/g, '-').replace(/\s+/g, '');
    const wanted = new Set(step.terms.map(norm));
    const grouped = prevCards.filter((c) => wanted.has(norm(c.text)));
    const others = prevCards.filter((c) => !wanted.has(norm(c.text)));
    if (grouped.length > 0) return [...grouped, ...others];
  }

  if (step.action === 'swap_terms' && prevCards.length === 2) {
    return [prevCards[1], prevCards[0]];
  }

  if (prevCards.length > 0) {
    return prevCards.map((c) => ({
      ...c,
      color: step.cardColorOverrides?.[c.id] ?? c.color,
    }));
  }

  const derived: CardDescriptor[] = [];
  for (let i = 0; i < baseTokens.length; i++) {
    const t = baseTokens[i];
    if (t.type === 'constant' || t.type === 'variable' || t.type === 'element') {
      const prev = baseTokens[i - 1];
      const prefix = prev && prev.type === 'sign' ? `${prev.text} ` : '';
      derived.push({
        id: `c_${t.id}`,
        text: `${prefix}${t.text}`.trim(),
        color: t.color,
      });
    }
  }
  return derived;
}

/**
 * Compile an L3 ScenarioManifest into a deterministic L1 CompiledTimeline.
 */
export function compileManifest(manifest: ScenarioManifest): CompiledTimeline {
  const { issues } = validateManifest(manifest);
  const subject = resolveManifestSubject(manifest);
  const subjectPlugin = getSubject(subject);
  const compiledSteps: CompiledStep[] = [];

  let prevCards: CardDescriptor[] = [];
  let prevSlots: SlotRect[] = [];

  for (let idx = 0; idx < manifest.steps.length; idx++) {
    const step = manifest.steps[idx];
    const exprText = step.topExpressionOverride ?? manifest.baseExpression;
    const baseTokens = tokenizeForSubject(exprText, subject);
    const actionHandler = subjectPlugin.actions?.[step.action];

    const activeCards = inferCardsForStep(step, prevCards, baseTokens, actionHandler).map((c) => ({
      ...c,
      color: step.cardColorOverrides?.[c.id] ?? c.color,
    }));

    const rowY = step.subEquation && step.subEquation !== '=' ? 1150 : 1135;
    const targetSlots = computeCardSlots(activeCards, STYLEBOOK.canvasWidth, rowY);

    const underlines: L1Underline[] = [];
    const arcs: L1ArcTransfer[] = [];
    const crossArrows: L1CrossArrow[] = [];

    const findTokenIndex = (target?: string) => findBaseTokenIndex(baseTokens, target, subject);

    if (actionHandler) {
      actionHandler.compile({
        step,
        baseTokens,
        prevCards,
        activeCards,
        underlines,
        arcs,
        crossArrows,
        findTokenIndex,
      });
    } else {
      // Build universal L1 Underlines
      if (step.action === 'highlight_sign') {
        const tIdx = findTokenIndex(step.target ?? 'minus_bracket');
        if (tIdx !== -1) {
          underlines.push({
            tokenIndex: tIdx,
            color: 'lime',
            annotation: step.annotationText,
            annotationColor: 'lime',
          });
        }
      } else if (step.action === 'highlight_terms' || step.action === 'show_distribution_arcs') {
        const insideTermIndices = baseTokens
          .map((t, i) =>
            t.insideBracket &&
            (t.type === 'variable' || t.type === 'constant' || t.type === 'element')
              ? i
              : -1
          )
          .filter((i) => i !== -1);
        const chosen =
          insideTermIndices.length > 0
            ? insideTermIndices
            : baseTokens
                .map((t, i) => (t.type === 'element' || t.type === 'subscript' ? i : -1))
                .filter((i) => i !== -1);
        chosen.forEach((ti, pos) => {
          underlines.push({
            tokenIndex: ti,
            color: baseTokens[ti].color,
            annotation: pos === 0 ? step.annotationText : undefined,
            annotationColor: baseTokens[ti].color,
          });
        });
      } else if (step.action === 'show_error_card') {
        const tIdx = findTokenIndex(step.target);
        if (tIdx !== -1) {
          underlines.push({
            tokenIndex: tIdx,
            color: 'coral',
          });
        }
      } else if (step.target && step.action === 'drop_term') {
        const tIdx = findTokenIndex(step.target);
        if (tIdx !== -1) {
          underlines.push({
            tokenIndex: tIdx,
            color: baseTokens[tIdx].color,
            annotation: step.annotationText,
            annotationColor: baseTokens[tIdx].color,
          });
        }
      }

      // Build universal L1 Arcs (shared distribution arrows across subjects)
      if (step.action === 'show_distribution_arcs') {
        const multIdx = findTokenIndex(step.target ?? 'factor');
        const insideIndices = baseTokens
          .map((t, i) =>
            t.insideBracket &&
            (t.type === 'variable' || t.type === 'constant' || t.type === 'element')
              ? i
              : -1
          )
          .filter((i) => i !== -1);
        const targets =
          insideIndices.length > 0
            ? insideIndices
            : baseTokens
                .map((t, i) => (t.type === 'element' && i !== multIdx ? i : -1))
                .filter((i) => i !== -1);
        if (multIdx !== -1) {
          targets.forEach((ti) => {
            arcs.push({
              fromTokenIndex: multIdx,
              toTarget: 'topToken',
              toIndex: ti,
              color: baseTokens[ti].color,
              direction: 'over',
            });
          });
        }
      }
    }

    // Build L1 Card Keyframes
    const cardKeyframes: L1CardKeyframe[] = [];
    const fadeOutMorphCards: L1CardKeyframe[] = [];

    const prevMap = new Map<string, { card: CardDescriptor; slot: SlotRect; index: number }>();
    prevCards.forEach((c, i) => {
      if (prevSlots[i]) {
        prevMap.set(c.id, { card: c, slot: prevSlots[i], index: i });
      }
    });

    const activeIdSet = new Set(activeCards.map((c) => c.id));
    const disappearedPrev = prevCards
      .map((c, i) => ({ card: c, slot: prevSlots[i], index: i }))
      .filter((entry) => !activeIdSet.has(entry.card.id) && entry.slot);

    activeCards.forEach((card, newIndex) => {
      const toSlot = targetSlots[newIndex];
      const existing = prevMap.get(card.id);

      if (existing) {
        const movedHorizontally = Math.abs(existing.slot.x - toSlot.x) > 12;
        const orderChanged = existing.index !== newIndex;
        let arcOffsetY = 0;

        if (
          movedHorizontally &&
          orderChanged &&
          (step.action === 'group_terms' || step.action === 'swap_terms')
        ) {
          arcOffsetY = toSlot.x < existing.slot.x ? -135 : 135;
        }

        cardKeyframes.push({
          id: card.id,
          text: normalizeMathText(card.text),
          fromText:
            existing.card.text !== card.text
              ? normalizeMathText(existing.card.text)
              : undefined,
          color: card.color,
          fromSlot: existing.slot,
          toSlot,
          arcOffsetY,
          opacityFrom: 1,
          opacityTo: 1,
          scaleFrom: 1,
          scaleTo: 1,
          crossedOut: card.crossedOut,
          errorLabel: card.errorLabel,
          transitionStyle: step.transitionStyle,
        });
      } else if (
        step.action === 'collect_constants' &&
        disappearedPrev.length >= 2 &&
        step.transitionStyle !== 'fade'
      ) {
        const lastDisappeared = disappearedPrev[disappearedPrev.length - 1];
        const mergedCenterX =
          (disappearedPrev[0].slot.x + lastDisappeared.slot.x + lastDisappeared.slot.width) / 2;
        const fromSlot: SlotRect = {
          x: mergedCenterX - toSlot.width / 2,
          y: toSlot.y,
          width: toSlot.width,
          height: toSlot.height,
        };
        cardKeyframes.push({
          id: card.id,
          text: normalizeMathText(card.text),
          color: card.color,
          fromSlot,
          toSlot,
          arcOffsetY: 0,
          opacityFrom: 0,
          opacityTo: 1,
          scaleFrom: 0.72,
          scaleTo: 1,
          isMorphResult: true,
          morphSourceIds: disappearedPrev.map((d) => d.card.id),
          transitionStyle: step.transitionStyle,
        });
        for (const dp of disappearedPrev) {
          fadeOutMorphCards.push({
            id: dp.card.id,
            text: normalizeMathText(dp.card.text),
            color: dp.card.color,
            fromSlot: dp.slot,
            toSlot,
            arcOffsetY: 0,
            opacityFrom: 1,
            opacityTo: 0,
            scaleFrom: 1,
            scaleTo: 0.85,
            transitionStyle: step.transitionStyle,
          });
        }
      } else {
        const startYOffset = step.transitionStyle === 'fade' ? 0 : -110;
        cardKeyframes.push({
          id: card.id,
          text: normalizeMathText(card.text),
          color: card.color,
          fromSlot: {
            ...toSlot,
            y: toSlot.y + startYOffset,
          },
          toSlot,
          arcOffsetY: 0,
          opacityFrom: 0,
          opacityTo: 1,
          scaleFrom: step.transitionStyle === 'pop' ? 0.65 : 0.9,
          scaleTo: 1,
          crossedOut: card.crossedOut,
          errorLabel: card.errorLabel,
          transitionStyle: step.transitionStyle,
        });
      }
    });

    const wrongBranch =
      step.action === 'show_wrong_branch' && step.wrongExpression
        ? {
            expression: normalizeMathText(step.wrongExpression),
            crossAt: step.crossAt ?? 'last_minus',
            position: activeCards.length > 0 ? ('aboveCards' as const) : ('center' as const),
          }
        : undefined;

    // Compile opt-in timed highlighter cues ("текстовыделитель")
    const highlights: L1Highlight[] = [];
    if (step.highlights && step.highlights.length > 0) {
      for (const cue of step.highlights) {
        const atStart = cue.atStart ?? 0;
        const atEnd = cue.atEnd ?? 1;
        const labelPosition = cue.labelPosition ?? 'top';
        if (cue.match.startsWith('card:')) {
          const cardId = cue.match.slice(5);
          const cardIndex = activeCards.findIndex((c) => c.id === cardId);
          if (cardIndex !== -1) {
            highlights.push({
              targetType: 'card',
              cardIndex,
              color: cue.color,
              atStart,
              atEnd,
              label: cue.label,
              labelPosition,
            });
          }
        } else {
          const span = findTokenSpan(baseTokens, cue.match, cue.occurrence ?? 0);
          if (span) {
            highlights.push({
              targetType: 'tokens',
              startTokenIndex: span.start,
              endTokenIndex: span.end,
              color: cue.color,
              atStart,
              atEnd,
              label: cue.label,
              labelPosition,
            });
          }
        }
      }
    }

    // Compile opt-in timed focus/comparison arrows
    const focusArrows: L1FocusArrow[] = [];
    if (step.focusArrows && step.focusArrows.length > 0) {
      const resolveEndpoint = (
        spec: string,
        occurrence: number = 0
      ):
        | { type: 'card'; cardIndex: number }
        | { type: 'tokens'; start: number; end: number }
        | null => {
        if (spec.startsWith('card:')) {
          const cardId = spec.slice(5);
          const cardIndex = activeCards.findIndex((c) => c.id === cardId);
          return cardIndex !== -1 ? { type: 'card', cardIndex } : null;
        }
        const span = findTokenSpan(baseTokens, spec, occurrence);
        return span ? { type: 'tokens', start: span.start, end: span.end } : null;
      };

      for (const cue of step.focusArrows) {
        const fromEp = resolveEndpoint(cue.from, cue.fromOccurrence ?? 0);
        const toEp = resolveEndpoint(cue.to, cue.toOccurrence ?? 0);
        if (!fromEp || !toEp) continue;
        focusArrows.push({
          fromType: fromEp.type,
          fromStartToken: fromEp.type === 'tokens' ? fromEp.start : undefined,
          fromEndToken: fromEp.type === 'tokens' ? fromEp.end : undefined,
          fromCardIndex: fromEp.type === 'card' ? fromEp.cardIndex : undefined,
          toType: toEp.type,
          toStartToken: toEp.type === 'tokens' ? toEp.start : undefined,
          toEndToken: toEp.type === 'tokens' ? toEp.end : undefined,
          toCardIndex: toEp.type === 'card' ? toEp.cardIndex : undefined,
          color: cue.color,
          style: cue.style ?? 'over',
          badge: cue.badge,
          atStart: cue.atStart ?? 0,
          atEnd: cue.atEnd ?? 1,
        });
      }
    }

    compiledSteps.push({
      step,
      baseTokens,
      underlines,
      arcs,
      crossArrows,
      ...(highlights.length > 0 ? { highlights } : {}),
      ...(focusArrows.length > 0 ? { focusArrows } : {}),
      cards: cardKeyframes,
      wrongBranch,
      subEquation: step.subEquation ? normalizeMathText(step.subEquation) : undefined,
      belowCardsFormula: step.belowCardsFormula
        ? normalizeMathText(step.belowCardsFormula)
        : undefined,
      showEqualsBeforeCards: step.subEquation === '=',
      fadeOutMorphCards: fadeOutMorphCards.length > 0 ? fadeOutMorphCards : undefined,
    });

    prevCards = activeCards;
    prevSlots = targetSlots;
  }

  const duration =
    manifest.steps.length > 0
      ? Math.max(...manifest.steps.map((s) => s.endTime))
      : 1;

  return {
    manifest,
    duration,
    compiledSteps,
    validationIssues: issues,
    isValid: !issues.some((i) => i.severity === 'error'),
  };
}

/**
 * Pure frame state evaluator at timestamp `timeSec`.
 * Used identically by interactive Canvas preview and headless/WebCodecs MP4 export.
 */
export function evaluateTimelineAt(
  timeline: CompiledTimeline,
  timeSec: number
): EvaluatedFrameState {
  const clampedTime = Math.max(0, Math.min(timeline.duration, timeSec));
  let stepIndex = timeline.compiledSteps.findIndex(
    (cs) => clampedTime >= cs.step.startTime && clampedTime < cs.step.endTime
  );
  if (stepIndex === -1) {
    stepIndex = Math.max(0, timeline.compiledSteps.length - 1);
  }

  const compiledStep = timeline.compiledSteps[stepIndex];
  const stepDur = Math.max(0.05, compiledStep.step.endTime - compiledStep.step.startTime);
  const stepProgress = Math.max(
    0,
    Math.min(1, (clampedTime - compiledStep.step.startTime) / stepDur)
  );

  const motionNorm = Math.min(1, (clampedTime - compiledStep.step.startTime) / Math.min(0.65, stepDur * 0.65));
  const moveT = easeInOutCubic(motionNorm);
  const popT = easeOutCubic(Math.min(1, motionNorm * 1.25));

  const evaluatedCards: EvaluatedCard[] = [];

  if (compiledStep.fadeOutMorphCards) {
    const mergeT = easeInOutCubic(Math.min(1, stepProgress / 0.42));
    if (mergeT < 0.99) {
      for (const kf of compiledStep.fadeOutMorphCards) {
        evaluatedCards.push({
          id: `${kf.id}_out`,
          text: kf.text,
          color: kf.color,
          x: lerp(kf.fromSlot.x, kf.toSlot.x, mergeT),
          y: lerp(kf.fromSlot.y, kf.toSlot.y, mergeT),
          width: lerp(kf.fromSlot.width, kf.toSlot.width, mergeT),
          height: lerp(kf.fromSlot.height, kf.toSlot.height, mergeT),
          opacity: lerp(1, 0, mergeT),
          scale: lerp(1, 0.86, mergeT),
          crossProgress: 0,
        });
      }
    }
  }

  for (const kf of compiledStep.cards) {
    let displayText = kf.text;
    let flipScale = 1;
    if (kf.fromText && kf.fromText !== kf.text) {
      const flipPoint = 0.46;
      if (stepProgress < flipPoint) {
        displayText = kf.fromText;
      } else {
        displayText = kf.text;
        const post = Math.min(1, (stepProgress - flipPoint) / 0.16);
        flipScale = 1 + Math.sin(post * Math.PI) * 0.08;
      }
    }

    const t = kf.isMorphResult
      ? easeOutCubic(Math.max(0, Math.min(1, (stepProgress - 0.28) / 0.28)))
      : moveT;

    const parabolicLift =
      kf.arcOffsetY !== 0 ? Math.sin(Math.PI * moveT) * kf.arcOffsetY : 0;

    evaluatedCards.push({
      id: kf.id,
      text: displayText,
      color: kf.color,
      x: lerp(kf.fromSlot.x, kf.toSlot.x, t),
      y: lerp(kf.fromSlot.y, kf.toSlot.y, t) + parabolicLift,
      width: lerp(kf.fromSlot.width, kf.toSlot.width, t),
      height: lerp(kf.fromSlot.height, kf.toSlot.height, t),
      opacity: kf.isMorphResult
        ? t
        : lerp(kf.opacityFrom, kf.opacityTo, popT),
      scale: lerp(kf.scaleFrom, kf.scaleTo, popT) * flipScale,
      crossedOut: kf.crossedOut,
      crossProgress: kf.crossedOut
        ? easeOutCubic(Math.max(0, Math.min(1, (stepProgress - 0.18) / 0.25)))
        : 0,
      errorLabel: kf.errorLabel,
    });
  }

  const arcProgress = easeInOutCubic(Math.min(1, stepProgress / 0.55));
  const underlineProgress = easeOutCubic(Math.min(1, stepProgress / 0.28));
  const wrongCrossProgress = easeOutCubic(Math.max(0, Math.min(1, (stepProgress - 0.22) / 0.28)));
  const crossArrowProgress = easeInOutCubic(Math.min(1, stepProgress / 0.58));

  return {
    timeSec: clampedTime,
    duration: timeline.duration,
    stepIndex,
    stepProgress,
    compiledStep,
    cards: evaluatedCards,
    arcProgress,
    underlineProgress,
    wrongCrossProgress,
    crossArrowProgress,
  };
}
