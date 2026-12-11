import { registerSubject } from '../../core/plugin';
import { tokenizeExpression } from './tokenizer';
import { algebraActions } from './actions';
import { ALGEBRA_MODULES } from './modules';

registerSubject({
  id: 'algebra',
  label: 'Алгебра',
  defaultThemeId: 'neon-lime',
  tokenize: tokenizeExpression,
  modules: ALGEBRA_MODULES,
  actions: algebraActions,
});
