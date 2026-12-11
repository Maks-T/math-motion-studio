const SUBSCRIPT_TO_ASCII: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

export function subscriptToAscii(raw: string): string {
  return raw.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (ch) => SUBSCRIPT_TO_ASCII[ch] ?? ch);
}

/**
 * Normalize typography symbols (hyphen -> unicode minus, * -> ·) for clean math/chem display.
 */
export function normalizeMathText(raw: string): string {
  return raw
    .replace(/-/g, '−')
    .replace(/\*/g, '·')
    .replace(/\s+/g, ' ')
    .trim();
}
