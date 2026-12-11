import { registerSubject } from '../../core/plugin';
import { tokenizeExpression } from '../algebra/tokenizer';
import { PHYSICS_MODULES } from './modules';

registerSubject({
  id: 'physics',
  label: 'Физика',
  defaultThemeId: 'neon-blue',
  tokenize: tokenizeExpression,
  modules: PHYSICS_MODULES,
});
