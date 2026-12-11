import '../register';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compileManifest,
  evaluateTimelineAt,
  tokenizeChemistryExpression,
  tokenizeForSubject,
  validateManifest,
} from '../../core/compiler';
import { getSubjectTheme, resolveManifestSubject, SUBJECT_THEMES } from '../../core/dsl';
import {
  CHEM_01_FORMULA_COEFF,
  CHEM_02_BRACKETS_ATOMS,
  CHEM_03_MR_H2SO4,
  CHEM_04_MR_AL2SO43,
  CHEM_05_VALENCE_FIND,
  CHEM_06_VALENCE_CROSS,
  CHEMISTRY_LIBRARY,
  ALGEBRA_LIBRARY,
  SCRIPT_LIBRARY,
} from '../../catalog';

const ALL_CHEMISTRY_PRESETS = [
  CHEM_01_FORMULA_COEFF,
  CHEM_02_BRACKETS_ATOMS,
  CHEM_03_MR_H2SO4,
  CHEM_04_MR_AL2SO43,
  CHEM_05_VALENCE_FIND,
  CHEM_06_VALENCE_CROSS,
];

test('getSubjectTheme distinguishes chemistry palette from algebra palette', () => {
  const chemTheme = getSubjectTheme(CHEM_04_MR_AL2SO43);
  const algTheme = SUBJECT_THEMES.algebra;

  assert.equal(chemTheme.id, 'neon-mint');
  assert.equal(resolveManifestSubject(CHEM_04_MR_AL2SO43), 'chemistry');
  assert.notEqual(chemTheme.uiAccent, algTheme.uiAccent);
  assert.notEqual(chemTheme.bgCenter, algTheme.bgCenter);
  assert.notEqual(chemTheme.colors.lime, algTheme.colors.lime);
  assert.notEqual(chemTheme.colors.purple, algTheme.colors.purple);
  assert.notEqual(chemTheme.colors.orange, algTheme.colors.orange);
});

test('tokenizeChemistryExpression parses Mr(Al₂(SO₄)₃) with outer bracket index in lime', () => {
  const tokens = tokenizeChemistryExpression('Mr(Al₂(SO₄)₃)');
  const texts = tokens.map((t) => t.text);
  assert.deepEqual(texts, ['Mr', '(', 'Al', '2', '(', 'S', 'O', '4', ')', '3', ')']);

  const mrToken = tokens[0];
  assert.equal(mrToken.color, 'white');

  const alToken = tokens.find((t) => t.text === 'Al');
  assert.equal(alToken?.color, 'purple');
  assert.equal(alToken?.isSubscript, undefined);

  const innerSub = tokens.find((t) => t.text === '4');
  assert.equal(innerSub?.isSubscript, true);
  assert.equal(innerSub?.color, 'orange');

  const outerBracketSub = tokens.find((t) => t.text === '3');
  assert.equal(outerBracketSub?.isSubscript, true);
  assert.equal(outerBracketSub?.color, 'lime');
});

test('tokenizeChemistryExpression parses stoichiometric coefficients and valences', () => {
  const waterTokens = tokenizeChemistryExpression('2H₂O');
  assert.deepEqual(
    waterTokens.map((t) => ({ text: t.text, color: t.color, sub: Boolean(t.isSubscript) })),
    [
      { text: '2', color: 'lime', sub: false },
      { text: 'H', color: 'purple', sub: false },
      { text: '2', color: 'orange', sub: true },
      { text: 'O', color: 'purple', sub: false },
    ]
  );

  const crossTokens = tokenizeChemistryExpression('P[V] O[II]');
  assert.equal(crossTokens.length, 2);
  assert.equal(crossTokens[0].text, 'P');
  assert.equal(crossTokens[0].valence, 'V');
  assert.equal(crossTokens[0].valenceColor, 'orange');
  assert.equal(crossTokens[1].text, 'O');
  assert.equal(crossTokens[1].valence, 'II');
  assert.equal(crossTokens[1].valenceColor, 'orange');

  const findTokens = tokenizeChemistryExpression('S[x]O[II]₃');
  assert.equal(findTokens[0].text, 'S');
  assert.equal(findTokens[0].valence, 'x');
  assert.equal(findTokens[0].valenceColor, 'lime');
  assert.equal(findTokens[1].text, 'O');
  assert.equal(findTokens[1].valence, 'II');
  assert.equal(findTokens[2].text, '3');
  assert.equal(findTokens[2].isSubscript, true);
});

test('tokenizeForSubject routes chemistry vs algebra expressions cleanly', () => {
  const chem = tokenizeForSubject('H2SO4', 'chemistry');
  assert.equal(chem.find((t) => t.text === '2')?.isSubscript, true);

  const alg = tokenizeForSubject('5 - (3x - 2)', 'algebra');
  assert.equal(alg.some((t) => t.isSubscript), false);
  assert.equal(alg.find((t) => t.text === '3x')?.color, 'purple');
});

test('All 6 chemistry presets pass manifest validation with zero errors and zero warnings', () => {
  assert.equal(ALL_CHEMISTRY_PRESETS.length, 6);
  for (const preset of ALL_CHEMISTRY_PRESETS) {
    const { manifest, issues } = validateManifest(preset);
    assert.ok(manifest, `Expected ${preset.id} to validate`);
    assert.equal(
      issues.length,
      0,
      `Expected zero validation issues for ${preset.id}, got: ${JSON.stringify(issues)}`
    );
  }
});

test('CHEM_04_MR_AL2SO43 compiles expand_brackets arcs and collect_constants merge', () => {
  const timeline = compileManifest(CHEM_04_MR_AL2SO43);
  const expandStep = timeline.compiledSteps.find((s) => s.step.id === 'c4_3');
  assert.ok(expandStep, 'Expected expand_brackets step c4_3');
  assert.equal(expandStep.arcs.length, 2, 'Outer index 3 should arc to both S and O inside (SO₄)');
  assert.equal(expandStep.arcs[0].direction, 'over');

  const mergeStep = timeline.compiledSteps.find((s) => s.step.id === 'c4_7');
  assert.ok(mergeStep, 'Expected collect_constants step c4_7');
  assert.ok(
    (mergeStep.fadeOutMorphCards?.length ?? 0) >= 3,
    '3 partial mass cards should merge into 342'
  );
  assert.equal(mergeStep.cards[0].text, '342');
});

test('CHEM_06_VALENCE_CROSS compiles cross_valence diagonal arrows and C₂O₄ error card', () => {
  const timeline = compileManifest(CHEM_06_VALENCE_CROSS);
  const crossStep = timeline.compiledSteps.find((s) => s.step.id === 'c6_2');
  assert.ok(crossStep, 'Expected cross_valence step c6_2');
  assert.equal(crossStep.crossArrows.length, 2, 'cross_valence must emit 2 diagonal arrows');
  assert.equal(crossStep.crossArrows[0].label, 'V');
  assert.equal(crossStep.crossArrows[1].label, 'II');

  const trapCrossStep = timeline.compiledSteps.find((s) => s.step.id === 'c6_4');
  assert.ok(trapCrossStep, 'Expected trap cross_valence step c6_4');
  assert.equal(trapCrossStep.crossArrows.length, 2);
  assert.equal(trapCrossStep.crossArrows[0].label, 'IV');
  assert.equal(trapCrossStep.crossArrows[1].label, 'II');

  const errorStep = timeline.compiledSteps.find((s) => s.step.id === 'c6_5');
  assert.ok(errorStep, 'Expected show_error_card step c6_5');
  assert.equal(errorStep.cards[0].crossedOut, true);
  assert.equal(errorStep.cards[0].text, 'C₂O₄');

  // Verify crossArrowProgress animates smoothly during c6_2
  const midFrame = evaluateTimelineAt(timeline, 4.5);
  assert.equal(midFrame.compiledStep.step.id, 'c6_2');
  assert.ok(midFrame.crossArrowProgress > 0.5 && midFrame.crossArrowProgress <= 1);
});

test('All chemistry presets evaluate smoothly across their full duration', () => {
  for (const preset of [
    CHEM_01_FORMULA_COEFF,
    CHEM_02_BRACKETS_ATOMS,
    CHEM_03_MR_H2SO4,
    CHEM_04_MR_AL2SO43,
    CHEM_05_VALENCE_FIND,
    CHEM_06_VALENCE_CROSS,
  ]) {
    const timeline = compileManifest(preset);
    assert.ok(timeline.duration > 15);
    assert.equal(timeline.isValid, true);
    for (const frac of [0, 0.25, 0.5, 0.75, 0.99]) {
      const state = evaluateTimelineAt(timeline, timeline.duration * frac);
      assert.ok(state.compiledStep.step, `Missing step for ${preset.id} at ${frac}`);
      assert.ok(state.compiledStep.baseTokens.length > 0, `Missing tokens for ${preset.id} at ${frac}`);
    }
  }
});

test('Script library exposes 6 chemistry items and 13 algebra items with subject tags', () => {
  assert.equal(CHEMISTRY_LIBRARY.length, 6);
  assert.equal(ALGEBRA_LIBRARY.length, 13);
  assert.equal(SCRIPT_LIBRARY.length, 19);
  assert.equal(SCRIPT_LIBRARY[0].subject, 'chemistry');
  assert.ok(CHEMISTRY_LIBRARY.every((item) => item.subject === 'chemistry'));
  assert.ok(ALGEBRA_LIBRARY.every((item) => item.subject === 'algebra'));
});
