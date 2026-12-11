import type { ActionHandler } from '../../core/plugin';
import type { MacroAction } from '../../core/dsl';

export const algebraActions: Partial<Record<MacroAction, ActionHandler>> = {
  reveal_hidden_factor: {
    compile({ step, underlines, findTokenIndex }) {
      const tIdx = findTokenIndex(step.target ?? 'minus_bracket');
      if (tIdx !== -1) {
        underlines.push({
          tokenIndex: tIdx,
          color: 'lime',
          annotation: step.annotationText,
          annotationColor: 'lime',
        });
      }
    },
  },
  reveal_hidden_plus: {
    compile({ step, baseTokens, underlines }) {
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
    },
  },
  apply_distributive_minus: {
    compile({ step, prevCards, activeCards, arcs, findTokenIndex }) {
      const signIdx = findTokenIndex('minus_bracket');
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
    },
  },
  apply_distributive_multiply: {
    compile({ step, baseTokens, underlines, arcs, findTokenIndex }) {
      if (step.target) {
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
      const multIdx = findTokenIndex('factor');
      const targetIdx = findTokenIndex(step.target);
      if (multIdx !== -1 && targetIdx !== -1) {
        arcs.push({
          fromTokenIndex: multIdx,
          toTarget: 'topToken',
          toIndex: targetIdx,
          color: 'lime',
          direction: 'over',
        });
      }
    },
  },
};
