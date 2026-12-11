import test from 'node:test';
import assert from 'node:assert/strict';
import { getTheme, neonBlueTheme, neonLimeTheme, neonMintTheme, THEMES } from './index';

const REQUIRED_COLOR_KEYS = [
  'orange',
  'purple',
  'lime',
  'coral',
  'white',
  'muted',
  'cardInk',
  'ink',
  'caption',
] as const;

test('every theme provides all required color and swatch tokens', () => {
  for (const theme of Object.values(THEMES)) {
    assert.ok(theme.id);
    assert.ok(theme.label);
    assert.ok(theme.categoryLabel);
    assert.ok(theme.uiAccent.startsWith('#'));
    assert.ok(theme.bgCenter.startsWith('#'));
    assert.ok(theme.bgMid.startsWith('#'));
    assert.ok(theme.bgEdge.startsWith('#'));
    for (const key of REQUIRED_COLOR_KEYS) {
      assert.ok(
        typeof theme.colors[key] === 'string' && theme.colors[key].startsWith('#'),
        `Theme ${theme.id} missing hex color "${key}"`
      );
    }
    assert.ok(theme.swatchLabels.orange);
    assert.ok(theme.swatchLabels.purple);
    assert.ok(theme.swatchLabels.lime);
    assert.ok(theme.swatchLabels.coral);
  }
});

test('neon-lime preserves exact original algebra stylebook hex values', () => {
  assert.equal(neonLimeTheme.colors.lime, '#D4F32A');
  assert.equal(neonLimeTheme.colors.purple, '#9F8DF7');
  assert.equal(neonLimeTheme.colors.orange, '#F6A665');
  assert.equal(neonLimeTheme.colors.coral, '#F06464');
  assert.equal(neonLimeTheme.colors.white, '#FFFFFF');
  assert.equal(neonLimeTheme.colors.ink, '#E8F2F6');
  assert.equal(neonLimeTheme.colors.caption, '#F5F7FA');
});

test('getTheme returns distinct themes for algebra, chemistry, and blue physics', () => {
  assert.equal(getTheme('neon-lime'), neonLimeTheme);
  assert.equal(getTheme('neon-mint'), neonMintTheme);
  assert.equal(getTheme('neon-blue'), neonBlueTheme);
  assert.equal(neonMintTheme.colors.lime, '#2EE6B8');
  assert.equal(neonBlueTheme.colors.lime, '#38BDF8');
});
