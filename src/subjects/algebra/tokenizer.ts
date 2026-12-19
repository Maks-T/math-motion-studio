import type { BaseToken } from '../../core/dsl';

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
  const isSuperscript = (ch: string) => /[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]/.test(ch);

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
        (!prevToken || prevToken.text === '(' || prevToken.text === ',' || prevToken.type === 'sign') &&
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
