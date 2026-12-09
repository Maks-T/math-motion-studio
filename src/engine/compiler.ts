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

const SUBSCRIPT_TO_ASCII: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

export function subscriptToAscii(raw: string): string {
  return raw.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (ch) => SUBSCRIPT_TO_ASCII[ch] ?? ch);
}

/**
 * Normalize typography symbols (hyphen -> unicode minus, * -> ·) for clean math/chem display.
 */
export function normalizeMathText(raw: string): string {
  return raw
    .replace(/-/g, '−')
    .replace(/\*/g, '·')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tokenize an algebraic expression into typed, semantically colored L1 BaseTokens
 * matching the reference Stylebook:
 *  - Constants: orange (#F6A665)
 *  - Variable terms: purple (#9F8DF7)
 *  - Leading/distributing minus or multiplier right before '(' : lime (#D4F32A)
 *  - Brackets: white (#FFFFFF)
 */
export function tokenizeExpression(rawExpr: string): BaseToken[] {
  const normalized = rawExpr.replace(/−/g, '-').replace(/×/g, '·').replace(/\*/g, '·').trim();
  const tokens: BaseToken[] = [];
  let i = 0;
  let insideBracket = false;
  let idCounter = 1;

  const isLetter = (ch: string) => /[a-zA-Zа-яА-ЯёЁ]/.test(ch);
  const isDigit = (ch: string) => /[0-9]/.test(ch);
  const isSuperscript = (ch: string) => /[²³⁴⁵⁶⁷⁸⁹]/.test(ch);

  while (i < normalized.length) {
    const ch = normalized[i];
    if (ch === ' ') {
      i++;
      continue;
    }

    if (ch === '(') {
      insideBracket = true;
      tokens.push({
        id: `t${idCounter++}`,
        text: '(',
        type: 'bracket',
        color: 'white',
        insideBracket: false,
      });
      i++;
      continue;
    }

    if (ch === ')') {
      insideBracket = false;
      tokens.push({
        id: `t${idCounter++}`,
        text: ')',
        type: 'bracket',
        color: 'white',
        insideBracket: false,
      });
      i++;
      continue;
    }

    if (ch === '·') {
      tokens.push({
        id: `t${idCounter++}`,
        text: '·',
        type: 'operator',
        color: 'lime',
        insideBracket,
      });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-') {
      const displaySign = ch === '-' ? '−' : '+';
      let nextIdx = i + 1;
      while (nextIdx < normalized.length && normalized[nextIdx] === ' ') nextIdx++;
      const nextCh = normalized[nextIdx] ?? '';

      const prevToken = tokens[tokens.length - 1];
      const isRightBeforeBracket = nextCh === '(';

      if (ch === '+' && prevToken?.text === '(') {
        tokens.push({
          id: `t${idCounter++}`,
          text: '+',
          type: 'sign',
          color: 'purple',
          insideBracket,
          isHiddenPlus: true,
        });
        i++;
        continue;
      }

      if (
        ch === '-' &&
        (!prevToken || prevToken.text === '(' || prevToken.type === 'sign') &&
        (isDigit(nextCh) || isLetter(nextCh))
      ) {
        let end = nextIdx;
        let hasVar = false;
        while (
          end < normalized.length &&
          (isDigit(normalized[end]) || isLetter(normalized[end]) || isSuperscript(normalized[end]))
        ) {
          if (isLetter(normalized[end])) hasVar = true;
          end++;
        }
        let afterEnd = end;
        while (afterEnd < normalized.length && normalized[afterEnd] === ' ') afterEnd++;
        const afterCh = normalized[afterEnd] ?? '';
        if (afterCh === '·' || afterCh === '(') {
          const multText = `−${normalized.slice(nextIdx, end)}`;
          tokens.push({
            id: `t${idCounter++}`,
            text: multText,
            type: 'multiplier',
            color: 'lime',
            insideBracket,
          });
          i = end;
          continue;
        }
        const termText = `−${normalized.slice(nextIdx, end)}`;
        tokens.push({
          id: `t${idCounter++}`,
          text: termText,
          type: hasVar ? 'variable' : 'constant',
          color: hasVar ? 'purple' : 'orange',
          insideBracket,
        });
        i = end;
        continue;
      }

      if (isRightBeforeBracket) {
        tokens.push({
          id: `t${idCounter++}`,
          text: displaySign,
          type: 'sign',
          color: 'lime',
          insideBracket,
        });
        i++;
        continue;
      }

      let lookEnd = nextIdx;
      let nextHasVar = false;
      while (
        lookEnd < normalized.length &&
        (isDigit(normalized[lookEnd]) ||
          isLetter(normalized[lookEnd]) ||
          isSuperscript(normalized[lookEnd]))
      ) {
        if (isLetter(normalized[lookEnd])) nextHasVar = true;
        lookEnd++;
      }

      tokens.push({
        id: `t${idCounter++}`,
        text: displaySign,
        type: 'sign',
        color: nextHasVar ? 'purple' : 'orange',
        insideBracket,
      });
      i++;
      continue;
    }

    if (isDigit(ch) || isLetter(ch)) {
      let end = i;
      let hasVar = false;
      while (
        end < normalized.length &&
        (isDigit(normalized[end]) ||
          isLetter(normalized[end]) ||
          isSuperscript(normalized[end]) ||
          normalized[end] === '^')
      ) {
        if (isLetter(normalized[end])) hasVar = true;
        end++;
      }
      const rawTerm = normalized
        .slice(i, end)
        .replace(/\^2/g, '²')
        .replace(/\^3/g, '³');

      let afterEnd = end;
      while (afterEnd < normalized.length && normalized[afterEnd] === ' ') afterEnd++;
      const isMultiplier = normalized[afterEnd] === '(' || normalized[afterEnd] === '·';

      tokens.push({
        id: `t${idCounter++}`,
        text: rawTerm,
        type: isMultiplier ? 'multiplier' : hasVar ? 'variable' : 'constant',
        color: isMultiplier ? 'lime' : hasVar ? 'purple' : 'orange',
        insideBracket,
      });
      i = end;
      continue;
    }

    tokens.push({
      id: `t${idCounter++}`,
      text: ch,
      type: 'operator',
      color: 'white',
      insideBracket,
    });
    i++;
  }

  return tokens;
}

/**
 * Tokenize a chemistry expression into typed L1 BaseTokens supporting:
 *  - Mr(...) / Ar(...) prefixes
 *  - Leading coefficients before formulas (e.g. "2" in "2H₂O" or "3" in "3H") -> lime
 *  - Chemical element symbols ("H", "O", "Al", "S", "P", "C", "Fe", ...) -> purple (Lab Sky in Chem theme)
 *  - Attached Roman numeral / unknown valence in brackets: "P[V]", "O[II]", "S[x]"
 *  - Subscripts after elements or ")": Unicode "₂₃₄", ASCII "Al2(SO4)3", or "_3"
 *    - Subscript after element -> orange (Amber Gold in Chem theme)
 *    - Subscript after ")" (group multiplier like ")₃") -> lime (Electric Mint in Chem theme)
 */
export function tokenizeChemistryExpression(rawExpr: string): BaseToken[] {
  const src = rawExpr.replace(/×/g, '·').replace(/\*/g, '·').trim();
  const tokens: BaseToken[] = [];
  let i = 0;
  let idCounter = 1;
  let groupDepth = 0;
  const openStack: Array<'func' | 'group'> = [];

  const isUpper = (ch: string) => /[A-Z]/.test(ch);
  const isLower = (ch: string) => /[a-z]/.test(ch);
  const isAsciiDigit = (ch: string) => /[0-9]/.test(ch);
  const isUnicodeSub = (ch: string) => /[₀₁₂₃₄₅₆₇₈₉]/.test(ch);

  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ') {
      i++;
      continue;
    }

    // Mr( or Ar( prefix
    if ((src.slice(i, i + 2) === 'Mr' || src.slice(i, i + 2) === 'Ar') && src[i + 2] === '(') {
      tokens.push({
        id: `t${idCounter++}`,
        text: src.slice(i, i + 2),
        type: 'operator',
        color: 'white',
        insideBracket: groupDepth > 0,
      });
      i += 2;
      continue;
    }

    if (ch === '(') {
      const prev = tokens[tokens.length - 1];
      const isFuncWrapper = prev?.text === 'Mr' || prev?.text === 'Ar';
      openStack.push(isFuncWrapper ? 'func' : 'group');
      if (!isFuncWrapper) groupDepth++;
      tokens.push({
        id: `t${idCounter++}`,
        text: '(',
        type: 'bracket',
        color: 'white',
        insideBracket: false,
      });
      i++;
      continue;
    }

    if (ch === ')') {
      const popped = openStack.pop();
      if (popped === 'group' && groupDepth > 0) groupDepth--;
      tokens.push({
        id: `t${idCounter++}`,
        text: ')',
        type: 'bracket',
        color: 'white',
        insideBracket: false,
      });
      i++;
      continue;
    }

    // Explicit subscript prefix "_" (e.g. "S[x]O[II]_3" or "(SO4)_3")
    if (ch === '_') {
      let end = i + 1;
      while (end < src.length && (isAsciiDigit(src[end]) || isUnicodeSub(src[end]) || /[xy]/i.test(src[end]))) {
        end++;
      }
      const subText = subscriptToAscii(src.slice(i + 1, end));
      const prev = tokens[tokens.length - 1];
      const isAfterCloseBracket = prev?.text === ')';
      if (subText) {
        tokens.push({
          id: `t${idCounter++}`,
          text: subText,
          type: 'subscript',
          color: isAfterCloseBracket ? 'lime' : 'orange',
          insideBracket: groupDepth > 0,
          isSubscript: true,
        });
      }
      i = end;
      continue;
    }

    // Unicode subscripts directly (e.g. "H₂SO₄", "Al₂(SO₄)₃")
    if (isUnicodeSub(ch)) {
      let end = i;
      while (end < src.length && isUnicodeSub(src[end])) end++;
      const subText = subscriptToAscii(src.slice(i, end));
      const prev = tokens[tokens.length - 1];
      const isAfterCloseBracket = prev?.text === ')';
      tokens.push({
        id: `t${idCounter++}`,
        text: subText,
        type: 'subscript',
        color: isAfterCloseBracket ? 'lime' : 'orange',
        insideBracket: groupDepth > 0,
        isSubscript: true,
      });
      i = end;
      continue;
    }

    // ASCII digits: subscript if directly following an element or ")", otherwise coefficient/constant
    if (isAsciiDigit(ch)) {
      let end = i;
      while (end < src.length && isAsciiDigit(src[end])) end++;
      const numText = src.slice(i, end);
      const prev = tokens[tokens.length - 1];
      const isAfterElement = prev?.type === 'element';
      const isAfterCloseBracket = prev?.text === ')';

      if (isAfterElement || isAfterCloseBracket) {
        tokens.push({
          id: `t${idCounter++}`,
          text: numText,
          type: 'subscript',
          color: isAfterCloseBracket ? 'lime' : 'orange',
          insideBracket: groupDepth > 0,
          isSubscript: true,
        });
      } else {
        // Check if followed by an element or '(' => stoichiometric coefficient (e.g. "2H2O", "3H")
        let nextIdx = end;
        while (nextIdx < src.length && src[nextIdx] === ' ') nextIdx++;
        const nextCh = src[nextIdx] ?? '';
        const isCoeff = isUpper(nextCh) || nextCh === '(';
        tokens.push({
          id: `t${idCounter++}`,
          text: numText,
          type: isCoeff ? 'coefficient' : 'constant',
          color: isCoeff ? 'lime' : 'orange',
          insideBracket: groupDepth > 0,
        });
      }
      i = end;
      continue;
    }

    // Chemical element symbol: Uppercase + optional lowercase (e.g. Al, Fe, Cl, H, O, S, P, C, N)
    if (isUpper(ch)) {
      let end = i + 1;
      if (end < src.length && isLower(src[end])) {
        end++;
      }
      const sym = src.slice(i, end);
      let valence: string | undefined;
      let valenceColor: BaseToken['valenceColor'];

      // Optional valence annotation right after element: P[V], O[II], S[x]
      if (src[end] === '[') {
        const closeBracket = src.indexOf(']', end + 1);
        if (closeBracket !== -1) {
          valence = src.slice(end + 1, closeBracket).trim();
          valenceColor =
            valence.toLowerCase() === 'x' || valence === '?' ? 'lime' : 'orange';
          end = closeBracket + 1;
        }
      }

      tokens.push({
        id: `t${idCounter++}`,
        text: sym,
        type: 'element',
        color: 'purple',
        insideBracket: groupDepth > 0,
        valence,
        valenceColor,
      });
      i = end;
      continue;
    }

    // Arrow "->"
    if (ch === '-' && src[i + 1] === '>') {
      tokens.push({
        id: `t${idCounter++}`,
        text: '→',
        type: 'operator',
        color: 'lime',
        insideBracket: groupDepth > 0,
      });
      i += 2;
      continue;
    }

    // Operators & punctuation (+, =, →, ·, :, vs, etc.)
    if (ch === '+' || ch === '=' || ch === '→' || ch === '·' || ch === ':' || ch === '≠') {
      tokens.push({
        id: `t${idCounter++}`,
        text: ch,
        type: 'operator',
        color: ch === '→' || ch === '≠' ? 'lime' : 'white',
        insideBracket: groupDepth > 0,
      });
      i++;
      continue;
    }

    // Word / Cyrillic / Latin lowercase token (e.g. "и", "vs")
    if (/[a-zа-яА-ЯёЁ]/.test(ch)) {
      let end = i;
      while (end < src.length && /[a-zа-яА-ЯёЁ]/.test(src[end])) end++;
      tokens.push({
        id: `t${idCounter++}`,
        text: src.slice(i, end),
        type: 'operator',
        color: 'white',
        insideBracket: groupDepth > 0,
      });
      i = end;
      continue;
    }

    tokens.push({
      id: `t${idCounter++}`,
      text: ch,
      type: 'operator',
      color: 'white',
      insideBracket: groupDepth > 0,
    });
    i++;
  }

  return tokens;
}

export function tokenizeForSubject(rawExpr: string, subject: SubjectId): BaseToken[] {
  if (subject === 'chemistry') {
    return tokenizeChemistryExpression(rawExpr);
  }
  return tokenizeExpression(rawExpr);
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
export function findBaseTokenIndex(tokens: BaseToken[], target?: string): number {
  if (!target || tokens.length === 0) return -1;
  const norm = subscriptToAscii(target).toLowerCase().replace(/−/g, '-').replace(/\s+/g, '');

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

  if (norm === 'bracket_subscript' || norm === 'outer_index') {
    const idx = tokens.findIndex(
      (t, i) => t.type === 'subscript' && i > 0 && tokens[i - 1]?.text === ')'
    );
    if (idx !== -1) return idx;
  }

  if (norm === 'coefficient' || norm === 'coeff') {
    const idx = tokens.findIndex((t) => t.type === 'coefficient');
    if (idx !== -1) return idx;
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

  // Match by valence label (e.g. target 'x' matches element with valence 'x')
  const byValence = tokens.findIndex(
    (t) => t.valence && t.valence.toLowerCase() === norm
  );
  if (byValence !== -1) return byValence;

  // Stripped sign match (e.g. target '-2' matches token '2' preceded by '−')
  const stripped = norm.replace(/^[+-]/, '');
  const byValue = tokens.findIndex(
    (t) => subscriptToAscii(t.text).toLowerCase().replace(/−/g, '-').replace(/\s+/g, '') === stripped
  );
  if (byValue !== -1) return byValue;

  return -1;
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
      const foundInExpr = findBaseTokenIndex(stepTokens, step.target) !== -1;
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
  baseTokens: BaseToken[]
): CardDescriptor[] {
  if (step.cards) {
    return step.cards.map((c) => ({
      ...c,
      color: step.cardColorOverrides?.[c.id] ?? c.color,
    }));
  }

  if (
    step.action === 'intro' ||
    step.action === 'highlight_sign' ||
    step.action === 'highlight_terms' ||
    step.action === 'show_wrong_branch' ||
    step.action === 'show_valence' ||
    step.action === 'cross_valence' ||
    step.action === 'expand_brackets'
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
  const compiledSteps: CompiledStep[] = [];

  let prevCards: CardDescriptor[] = [];
  let prevSlots: SlotRect[] = [];

  for (let idx = 0; idx < manifest.steps.length; idx++) {
    const step = manifest.steps[idx];
    const exprText = step.topExpressionOverride ?? manifest.baseExpression;
    const baseTokens = tokenizeForSubject(exprText, subject);

    const activeCards = inferCardsForStep(step, prevCards, baseTokens).map((c) => ({
      ...c,
      color: step.cardColorOverrides?.[c.id] ?? c.color,
    }));

    const rowY = step.subEquation && step.subEquation !== '=' ? 1150 : 1135;
    const targetSlots = computeCardSlots(activeCards, STYLEBOOK.canvasWidth, rowY);

    // Build L1 Underlines
    const underlines: L1Underline[] = [];
    if (step.action === 'highlight_sign' || step.action === 'reveal_hidden_factor') {
      const tIdx = findBaseTokenIndex(baseTokens, step.target ?? 'minus_bracket');
      if (tIdx !== -1) {
        underlines.push({
          tokenIndex: tIdx,
          color: 'lime',
          annotation: step.annotationText,
          annotationColor: 'lime',
        });
      }
    } else if (step.action === 'show_valence') {
      const tIdx = step.target ? findBaseTokenIndex(baseTokens, step.target) : -1;
      if (tIdx !== -1) {
        underlines.push({
          tokenIndex: tIdx,
          color: baseTokens[tIdx].valenceColor ?? 'lime',
          annotation: step.annotationText,
          annotationColor: baseTokens[tIdx].valenceColor ?? 'lime',
        });
      } else {
        baseTokens.forEach((t, ti) => {
          if (t.valence) {
            underlines.push({
              tokenIndex: ti,
              color: t.valenceColor ?? 'orange',
              annotation: ti === 0 ? step.annotationText : undefined,
              annotationColor: 'lime',
            });
          }
        });
      }
    } else if (step.action === 'expand_brackets') {
      const outerIdx = findBaseTokenIndex(baseTokens, step.target ?? 'bracket_subscript');
      if (outerIdx !== -1) {
        underlines.push({
          tokenIndex: outerIdx,
          color: 'lime',
          annotation: step.annotationText,
          annotationColor: 'lime',
        });
      }
    } else if (step.action === 'substitute_mass' || step.action === 'simplify_indices') {
      if (step.target) {
        const tIdx = findBaseTokenIndex(baseTokens, step.target);
        if (tIdx !== -1) {
          underlines.push({
            tokenIndex: tIdx,
            color: baseTokens[tIdx].color,
            annotation: step.annotationText,
            annotationColor: 'lime',
          });
        }
      } else {
        const indices = baseTokens
          .map((t, i) =>
            step.action === 'simplify_indices'
              ? t.type === 'subscript'
                ? i
                : -1
              : t.type === 'element'
              ? i
              : -1
          )
          .filter((i) => i !== -1);
        indices.forEach((ti, pos) => {
          underlines.push({
            tokenIndex: ti,
            color: step.action === 'simplify_indices' ? 'lime' : baseTokens[ti].color,
            annotation: pos === 0 ? step.annotationText : undefined,
            annotationColor: 'lime',
          });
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
    } else if (step.action === 'reveal_hidden_plus') {
      const insideTermIndices = baseTokens
        .map((t, i) => (t.insideBracket && (t.type === 'variable' || t.type === 'constant') ? i : -1))
        .filter((i) => i !== -1);
      insideTermIndices.forEach((ti, pos) => {
        underlines.push({
          tokenIndex: ti,
          color: baseTokens[ti].color,
          annotation: pos === 0 ? step.annotationText : undefined,
          annotationColor: 'purple',
        });
      });
    } else if (step.action === 'show_error_card') {
      const tIdx = findBaseTokenIndex(baseTokens, step.target);
      if (tIdx !== -1) {
        underlines.push({
          tokenIndex: tIdx,
          color: 'coral',
        });
      }
    } else if (step.target) {
      const tIdx = findBaseTokenIndex(baseTokens, step.target);
      if (tIdx !== -1 && (step.action === 'apply_distributive_multiply' || step.action === 'drop_term')) {
        underlines.push({
          tokenIndex: tIdx,
          color: baseTokens[tIdx].color,
          annotation: step.annotationText,
          annotationColor: baseTokens[tIdx].color,
        });
      }
    }

    // Build L1 Arcs (curved distribution arrows)
    const arcs: L1ArcTransfer[] = [];
    if (step.action === 'apply_distributive_minus') {
      const signIdx = findBaseTokenIndex(baseTokens, 'minus_bracket');
      let cardIdx = activeCards.findIndex((c) => c.id === step.target);
      if (cardIdx === -1) {
        cardIdx = activeCards.findIndex((c) => {
          const old = prevCards.find((p) => p.id === c.id);
          return !old || old.text !== c.text;
        });
      }
      if (cardIdx === -1) cardIdx = Math.max(0, activeCards.length - 1);
      if (signIdx !== -1 && activeCards.length > 0) {
        arcs.push({
          fromTokenIndex: signIdx,
          toTarget: 'card',
          toIndex: cardIdx,
          color: 'lime',
          badgeText: '−',
          direction: 'under',
        });
      }
    } else if (step.action === 'expand_brackets') {
      // Draw over-arcs from outer bracket subscript (e.g. 3 in Al₂(SO₄)₃) to every element inside brackets
      const outerIdx = findBaseTokenIndex(baseTokens, step.target ?? 'bracket_subscript');
      const insideElements = baseTokens
        .map((t, i) => (t.insideBracket && t.type === 'element' ? i : -1))
        .filter((i) => i !== -1);
      if (outerIdx !== -1) {
        insideElements.forEach((ti) => {
          arcs.push({
            fromTokenIndex: outerIdx,
            toTarget: 'topToken',
            toIndex: ti,
            color: 'lime',
            direction: 'over',
          });
        });
      }
    } else if (step.action === 'show_distribution_arcs') {
      const multIdx = findBaseTokenIndex(baseTokens, step.target ?? 'factor');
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
    } else if (step.action === 'apply_distributive_multiply') {
      const multIdx = findBaseTokenIndex(baseTokens, 'factor');
      const targetIdx = findBaseTokenIndex(baseTokens, step.target);
      if (multIdx !== -1 && targetIdx !== -1) {
        arcs.push({
          fromTokenIndex: multIdx,
          toTarget: 'topToken',
          toIndex: targetIdx,
          color: 'lime',
          direction: 'over',
        });
      }
    }

    // Build L1 Cross-Over Valence Arrows ("крест-накрест", e.g. P[V] O[II] -> P₂O₅)
    const crossArrows: L1CrossArrow[] = [];
    if (step.action === 'cross_valence') {
      const elemIndices = baseTokens
        .map((t, i) => (t.type === 'element' ? i : -1))
        .filter((i) => i !== -1);
      if (elemIndices.length >= 2) {
        const leftEl = elemIndices[0];
        const rightEl = elemIndices[1];
        crossArrows.push({
          fromTokenIndex: leftEl,
          toTokenIndex: rightEl,
          color: 'lime',
          label: baseTokens[leftEl].valence,
        });
        crossArrows.push({
          fromTokenIndex: rightEl,
          toTokenIndex: leftEl,
          color: 'orange',
          label: baseTokens[rightEl].valence,
        });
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

    compiledSteps.push({
      step,
      baseTokens,
      underlines,
      arcs,
      crossArrows,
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

  // One arrow: ramps over the first 55% of the step (as before). Several arrows are played one after
  // another by the renderer, so the ramp is stretched and left linear over the whole sequence.
  const nArcs = compiledStep.arcs.length;
  const arcProgress =
    nArcs > 1
      ? Math.min(1, stepProgress / Math.min(0.92, 0.18 + 0.34 * nArcs))
      : easeInOutCubic(Math.min(1, stepProgress / 0.55));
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
