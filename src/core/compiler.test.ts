import '../subjects/register';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  tokenizeExpression,
  validateManifest,
  compileManifest,
  evaluateTimelineAt,
  computeCardSlots,
  findTokenSpan,
} from './compiler';
import {
  PRESET_01_MINUS_BRACKET,
  PRESET_02_MINUS_START,
  SCRIPT_LIBRARY,
} from '../catalog';

test('tokenizeExpression assigns stylebook colors for 5 - (3x - 2)', () => {
  const tokens = tokenizeExpression('5 - (3x - 2)');
  assert.equal(tokens.length, 7);
  assert.equal(tokens[0].text, '5');
  assert.equal(tokens[0].color, 'orange');
  assert.equal(tokens[1].text, '−');
  assert.equal(tokens[1].color, 'lime');
  assert.equal(tokens[2].text, '(');
  assert.equal(tokens[2].color, 'white');
  assert.equal(tokens[3].text, '3x');
  assert.equal(tokens[3].color, 'purple');
  assert.equal(tokens[3].insideBracket, true);
  assert.equal(tokens[5].text, '2');
  assert.equal(tokens[5].color, 'orange');
});

test('tokenizeExpression recognizes hidden multiplier -1·(3x - 2)', () => {
  const tokens = tokenizeExpression('-1·(3x - 2)');
  assert.equal(tokens[0].text, '−1');
  assert.equal(tokens[0].type, 'multiplier');
  assert.equal(tokens[0].color, 'lime');
  assert.equal(tokens[1].text, '·');
  assert.equal(tokens[2].text, '(');
});

test('validateManifest passes both reference presets without errors', () => {
  const r1 = validateManifest(PRESET_01_MINUS_BRACKET);
  assert.ok(r1.manifest);
  assert.equal(
    r1.issues.filter((i) => i.severity === 'error').length,
    0,
    'Preset 01 should have zero validation errors'
  );

  const r2 = validateManifest(PRESET_02_MINUS_START);
  assert.ok(r2.manifest);
  assert.equal(
    r2.issues.filter((i) => i.severity === 'error').length,
    0,
    'Preset 02 should have zero validation errors'
  );
});

test('validateManifest detects invalid step timing and missing target tokens', () => {
  const broken = {
    ...PRESET_01_MINUS_BRACKET,
    steps: [
      {
        ...PRESET_01_MINUS_BRACKET.steps[0],
        startTime: 5,
        endTime: 3, // invalid: end <= start
        action: 'highlight_sign' as const,
        target: 'nonexistent_token_99z',
      },
    ],
  };
  const res = validateManifest(broken);
  assert.ok(res.issues.some((i) => i.severity === 'error'));
  assert.ok(res.issues.some((i) => i.severity === 'warning'));
});

test('compileManifest builds parabolic swap trajectory and morph merge for Preset 01', () => {
  const timeline = compileManifest(PRESET_01_MINUS_BRACKET);
  assert.equal(timeline.isValid, true);
  assert.ok(timeline.duration > 45);

  // Step 10: group_terms moves +2 left and -3x right with opposite vertical arcs
  const groupStep = timeline.compiledSteps.find((cs) => cs.step.id === 's10');
  assert.ok(groupStep);
  const c2 = groupStep.cards.find((c) => c.id === 'c2');
  const c3x = groupStep.cards.find((c) => c.id === 'c3x');
  assert.ok(c2 && c3x);
  assert.ok(c2.arcOffsetY < 0, '+2 card should lift upward while moving left');
  assert.ok(c3x.arcOffsetY > 0, '-3x card should drop downward while moving right');

  // Step 11: collect_constants merges 5 and +2 into 7 with fadeOutMorphCards
  const collectStep = timeline.compiledSteps.find((cs) => cs.step.id === 's11');
  assert.ok(collectStep);
  assert.ok(
    collectStep.fadeOutMorphCards && collectStep.fadeOutMorphCards.length === 2,
    'collect_constants should retain 2 fading morph source cards'
  );
  const c7 = collectStep.cards.find((c) => c.id === 'c7');
  assert.ok(c7?.isMorphResult);
});

test('evaluateTimelineAt returns deterministic interpolated state across scrubbing', () => {
  const timeline = compileManifest(PRESET_01_MINUS_BRACKET);

  // Midpoint of parabolic swap step (s10: 31.6..35.6)
  const frame = evaluateTimelineAt(timeline, 31.92);
  assert.equal(frame.compiledStep.step.id, 's10');
  const c2 = frame.cards.find((c) => c.id === 'c2');
  const c3x = frame.cards.find((c) => c.id === 'c3x');
  assert.ok(c2 && c3x);
  assert.ok(c2.y < c3x.y, 'Mid-swap +2 should be visually higher than -3x');

  // Final answer step (s14: 43.0..46.2)
  const finalFrame = evaluateTimelineAt(timeline, 45.0);
  assert.equal(finalFrame.compiledStep.step.id, 's14');
  assert.equal(finalFrame.cards.length, 2);
  assert.equal(finalFrame.cards[0].text, '− 3x');
  assert.equal(finalFrame.cards[1].text, '+ 7');
});

test('computeCardSlots centers cards symmetrically within 1080px canvas', () => {
  const slots = computeCardSlots([
    { id: 'a', text: '− 3x', color: 'purple' },
    { id: 'b', text: '+ 7', color: 'orange' },
  ]);
  assert.equal(slots.length, 2);
  const leftMargin = slots[0].x;
  const rightMargin = 1080 - (slots[1].x + slots[1].width);
  assert.ok(Math.abs(leftMargin - rightMargin) < 1, 'Slots must be horizontally centered');
});

test('findTokenSpan matches multi-token spans and occurrences cleanly', () => {
  const tokens = tokenizeExpression('(x - b + 1)² + 2(b - x - 1)(x + b + 1) + (x + b + 1)²');
  const leftSq = findTokenSpan(tokens, '(x - b + 1)²');
  assert.ok(leftSq && leftSq.start === 0);
  const midSecond = findTokenSpan(tokens, '(x + b + 1)', 0);
  const rightBracket = findTokenSpan(tokens, '(x + b + 1)', 1);
  assert.ok(midSecond && rightBracket && rightBracket.start > midSecond.end);
});

test('Lesson 14 compiles every declared highlight and focusArrow without silent drops', () => {
  const item14 = SCRIPT_LIBRARY.find((i) => i.manifest.id === '14-kvadrat-raznosti-lovushka');
  assert.ok(item14, 'Lesson 14 should exist in catalog');
  const timeline = compileManifest(item14.manifest);
  assert.equal(timeline.isValid, true);

  for (const cs of timeline.compiledSteps) {
    const expectedH = cs.step.highlights?.length ?? 0;
    const actualH = cs.highlights?.length ?? 0;
    assert.equal(
      actualH,
      expectedH,
      `Step ${cs.step.id}: expected ${expectedH} highlights, compiled ${actualH}`
    );
    const expectedA = cs.step.focusArrows?.length ?? 0;
    const actualA = cs.focusArrows?.length ?? 0;
    assert.equal(
      actualA,
      expectedA,
      `Step ${cs.step.id}: expected ${expectedA} focusArrows, compiled ${actualA}`
    );
  }
});
