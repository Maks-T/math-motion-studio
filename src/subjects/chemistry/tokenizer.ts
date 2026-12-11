import type { BaseToken } from '../../core/dsl';
import { subscriptToAscii } from '../../core/text';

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
