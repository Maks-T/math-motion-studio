import type { ActionHandler, TokenIndexResolver } from '../../core/plugin';
import type { MacroAction } from '../../core/dsl';

export const resolveChemistryTokenIndex: TokenIndexResolver = (tokens, norm, stage) => {
  if (stage === 'beforeExact') {
    if (norm === 'bracket_subscript' || norm === 'outer_index') {
      return tokens.findIndex(
        (t, i) => t.type === 'subscript' && i > 0 && tokens[i - 1]?.text === ')'
      );
    }
    if (norm === 'coefficient' || norm === 'coeff') {
      return tokens.findIndex((t) => t.type === 'coefficient');
    }
    return -1;
  }

  // Match by valence label (e.g. target 'x' matches element with valence 'x')
  return tokens.findIndex((t) => t.valence && t.valence.toLowerCase() === norm);
};

export const chemistryActions: Partial<Record<MacroAction, ActionHandler>> = {
  cross_valence: {
    emptyCardsWhenOmitted: true,
    compile({ baseTokens, crossArrows }) {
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
    },
  },
  show_valence: {
    emptyCardsWhenOmitted: true,
    compile({ step, baseTokens, underlines, findTokenIndex }) {
      const tIdx = step.target ? findTokenIndex(step.target) : -1;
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
    },
  },
  expand_brackets: {
    emptyCardsWhenOmitted: true,
    compile({ step, baseTokens, underlines, arcs, findTokenIndex }) {
      const outerIdx = findTokenIndex(step.target ?? 'bracket_subscript');
      if (outerIdx !== -1) {
        underlines.push({
          tokenIndex: outerIdx,
          color: 'lime',
          annotation: step.annotationText,
          annotationColor: 'lime',
        });
        const insideElements = baseTokens
          .map((t, i) => (t.insideBracket && t.type === 'element' ? i : -1))
          .filter((i) => i !== -1);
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
    },
  },
  substitute_mass: {
    compile({ step, baseTokens, underlines, findTokenIndex }) {
      if (step.target) {
        const tIdx = findTokenIndex(step.target);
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
          .map((t, i) => (t.type === 'element' ? i : -1))
          .filter((i) => i !== -1);
        indices.forEach((ti, pos) => {
          underlines.push({
            tokenIndex: ti,
            color: baseTokens[ti].color,
            annotation: pos === 0 ? step.annotationText : undefined,
            annotationColor: 'lime',
          });
        });
      }
    },
  },
  simplify_indices: {
    compile({ step, baseTokens, underlines, findTokenIndex }) {
      if (step.target) {
        const tIdx = findTokenIndex(step.target);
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
          .map((t, i) => (t.type === 'subscript' ? i : -1))
          .filter((i) => i !== -1);
        indices.forEach((ti, pos) => {
          underlines.push({
            tokenIndex: ti,
            color: 'lime',
            annotation: pos === 0 ? step.annotationText : undefined,
            annotationColor: 'lime',
          });
        });
      }
    },
  },
};
