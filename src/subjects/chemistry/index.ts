import { registerSubject } from '../../core/plugin';
import { tokenizeChemistryExpression } from './tokenizer';
import { chemistryActions, resolveChemistryTokenIndex } from './actions';
import { CHEMISTRY_MODULES } from './modules';

registerSubject({
  id: 'chemistry',
  label: 'Химия',
  defaultThemeId: 'neon-mint',
  tokenize: tokenizeChemistryExpression,
  modules: CHEMISTRY_MODULES,
  actions: chemistryActions,
  resolveTokenIndex: resolveChemistryTokenIndex,
});
