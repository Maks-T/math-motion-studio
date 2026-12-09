import {
  BaseToken,
  CompiledTimeline,
  EvaluatedCard,
  EvaluatedFrameState,
  getSubjectTheme,
  L1ArcTransfer,
  STYLEBOOK,
  SubjectTheme,
  TokenColor,
} from './dsl';
import { evaluateTimelineAt, subscriptToAscii } from './compiler';

const FONT_DISPLAY = 'Montserrat, "Plus Jakarta Sans", sans-serif';
const FONT_BODY = '"Plus Jakarta Sans", Montserrat, sans-serif';

const SUPERSCRIPT_MAP: Record<string, string> = {
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

interface TokenRect {
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  baselineY: number;
  valenceY?: number;
}

interface RichSegment {
  text: string;
  kind: 'normal' | 'sub' | 'sup';
}

function parseRichSegments(text: string): RichSegment[] {
  const segs: RichSegment[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/[₀₁₂₃₄₅₆₇₈₉]/.test(ch)) {
      let end = i;
      while (end < text.length && /[₀₁₂₃₄₅₆₇₈₉]/.test(text[end])) end++;
      segs.push({ text: subscriptToAscii(text.slice(i, end)), kind: 'sub' });
      i = end;
    } else if (ch in SUPERSCRIPT_MAP) {
      let end = i;
      let buf = '';
      while (end < text.length && text[end] in SUPERSCRIPT_MAP) {
        buf += SUPERSCRIPT_MAP[text[end]];
        end++;
      }
      segs.push({ text: buf, kind: 'sup' });
      i = end;
    } else {
      let end = i;
      while (
        end < text.length &&
        !/[₀₁₂₃₄₅₆₇₈₉]/.test(text[end]) &&
        !(text[end] in SUPERSCRIPT_MAP)
      ) {
        end++;
      }
      segs.push({ text: text.slice(i, end), kind: 'normal' });
      i = end;
    }
  }
  return segs;
}

function measureRichText(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize: number,
  weight: number = 800,
  fontFamily: string = FONT_DISPLAY
): number {
  const segs = parseRichSegments(text);
  let total = 0;
  for (const seg of segs) {
    const sz = seg.kind === 'normal' ? fontSize : Math.round(fontSize * 0.58);
    ctx.font = `${weight} ${sz}px ${fontFamily}`;
    total += ctx.measureText(seg.text).width;
  }
  return total;
}

/**
 * Draw crisp Montserrat text with native sub/superscript sizing & vertical offsets
 * (avoids mismatched system fallback fonts for Unicode ₂ ₃ ₄).
 */
function drawRichText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  align: 'left' | 'center' = 'center',
  weight: number = 800,
  fontFamily: string = FONT_DISPLAY
): number {
  const segs = parseRichSegments(text);
  const totalW = measureRichText(ctx, text, fontSize, weight, fontFamily);
  let cursorX = align === 'center' ? x - totalW / 2 : x;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (const seg of segs) {
    const sz = seg.kind === 'normal' ? fontSize : Math.round(fontSize * 0.58);
    const dy =
      seg.kind === 'sub'
        ? fontSize * 0.26
        : seg.kind === 'sup'
        ? -fontSize * 0.3
        : 0;
    ctx.font = `${weight} ${sz}px ${fontFamily}`;
    ctx.fillText(seg.text, cursorX, y + dy);
    cursorX += ctx.measureText(seg.text).width;
  }

  return totalW;
}

function getColorHex(color: TokenColor, theme: SubjectTheme): string {
  return theme.colors[color] ?? theme.colors.white;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * 1. Dark radial studio backdrop with subject-tinted architectural dot matrix.
 */
function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: SubjectTheme
) {
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    width * 0.05,
    width * 0.5,
    height * 0.46,
    height * 0.68
  );
  grad.addColorStop(0, theme.bgCenter);
  grad.addColorStop(0.58, theme.bgMid);
  grad.addColorStop(1, theme.bgEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural dot matrix
  ctx.fillStyle = theme.dotColor;
  const spacing = 46;
  const startX = 28;
  const startY = 180;
  for (let y = startY; y < height - 120; y += spacing) {
    for (let x = startX; x < width - 20; x += spacing) {
      ctx.fillRect(x, y, 3, 3);
    }
  }
}

/**
 * 2. Top-left subject category label ("ХИМИЯ" / "АЛГЕБРА") + top-right 3 slanted bars (///).
 */
function drawHeaderChrome(
  ctx: CanvasRenderingContext2D,
  category: string,
  accentHex: string,
  width: number
) {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 32px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(category.toUpperCase(), 76, 148);

  // 3 slanted parallelograms on top right
  const barW = 20;
  const barH = 44;
  const gap = 16;
  const skew = 13;
  const startX = width - 76 - (barW * 3 + gap * 2);
  const topY = 126;

  ctx.fillStyle = accentHex;
  for (let i = 0; i < 3; i++) {
    const x = startX + i * (barW + gap);
    ctx.beginPath();
    ctx.moveTo(x + skew, topY);
    ctx.lineTo(x + skew + barW, topY);
    ctx.lineTo(x + barW, topY + barH);
    ctx.lineTo(x, topY + barH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 3. Bold italic two-tone Russian headline.
 */
function drawHeadline(
  ctx: CanvasRenderingContext2D,
  lineWhite: string,
  lineAccent: string,
  accentHex: string,
  width: number,
  stepProgress: number
) {
  ctx.save();
  const entrance = Math.min(1, stepProgress / 0.16);
  const alpha = 0.65 + 0.35 * entrance;
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fitFontSize = (text: string, maxPx: number, basePx: number) => {
    let size = basePx;
    ctx.font = `italic 900 ${size}px ${FONT_DISPLAY}`;
    while (ctx.measureText(text).width > maxPx && size > 54) {
      size -= 4;
      ctx.font = `italic 900 ${size}px ${FONT_DISPLAY}`;
    }
    return size;
  };

  const formatHeadline = (raw: string) =>
    raw.replace(/[а-яё]/g, (ch) => ch.toUpperCase());

  const wText = formatHeadline(lineWhite);
  const aText = formatHeadline(lineAccent);
  const maxWidth = width - 110;

  const size1 = fitFontSize(wText, maxWidth, 108);
  ctx.font = `italic 900 ${size1}px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(wText, width / 2, 326);

  const size2 = fitFontSize(aText, maxWidth, 118);
  ctx.font = `italic 900 ${size2}px ${FONT_DISPLAY}`;
  ctx.fillStyle = accentHex;
  ctx.fillText(aText, width / 2, 456);
  ctx.restore();
}

/**
 * 4. Top Base Expression rendered token-by-token so arcs, underlines,
 * subscripts, and Roman numeral valences lock to exact bounds.
 */
function drawBaseExpression(
  ctx: CanvasRenderingContext2D,
  tokens: BaseToken[],
  width: number,
  centerY: number,
  theme: SubjectTheme,
  hasCrossArrows: boolean,
  stepProgress: number
): TokenRect[] {
  if (tokens.length === 0) return [];
  ctx.save();

  let fontSize = hasCrossArrows ? 148 : 158;
  const maxWidth = width - 90;

  const measureTokens = (size: number) => {
    const widths: number[] = [];
    const gaps: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const tokSize = tok.isSubscript
        ? Math.round(size * 0.58)
        : tok.isHiddenPlus
        ? Math.round(size * 0.78)
        : size;
      ctx.font = `800 ${tokSize}px ${FONT_DISPLAY}`;
      let w = ctx.measureText(tok.text).width;

      // Ensure wide valence numerals (e.g. "III", "IV") don't collide with neighbors
      if (tok.valence) {
        ctx.font = `800 ${Math.round(size * 0.42)}px ${FONT_DISPLAY}`;
        w = Math.max(w, ctx.measureText(tok.valence).width + 8);
      }
      widths.push(w);

      // Spacing between token i and i+1
      let g = Math.round(size * 0.16);
      const next = tokens[i + 1];
      if (next?.isSubscript) {
        g = Math.round(size * 0.02);
      } else if (tok.type === 'coefficient' && next?.type === 'element') {
        g = Math.round(size * 0.05);
      } else if (tok.text === 'Mr' || tok.text === 'Ar') {
        g = Math.round(size * 0.04);
      } else if (tok.text === '(' || next?.text === ')') {
        g = Math.round(size * 0.06);
      } else if (tok.type === 'element' && next?.type === 'element') {
        g = hasCrossArrows ? Math.round(size * 1.15) : Math.round(size * 0.08);
      } else if (tok.isSubscript && (next?.type === 'element' || next?.text === '(')) {
        g = hasCrossArrows ? Math.round(size * 0.85) : Math.round(size * 0.09);
      } else if (tok.isHiddenPlus) {
        g = Math.round(size * 0.06);
      } else if (tok.text === '·' || next?.text === '·') {
        g = Math.round(size * 0.07);
      }
      gaps.push(i < tokens.length - 1 ? g : 0);
    }
    const total =
      widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    return { widths, gaps, total };
  };

  let layout = measureTokens(fontSize);
  while (layout.total > maxWidth && fontSize > 50) {
    fontSize -= 4;
    layout = measureTokens(fontSize);
  }

  let cursorX = (width - layout.total) / 2;
  const rects: TokenRect[] = [];

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const valenceAlpha = Math.min(1, stepProgress / 0.25);

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const slotW = layout.widths[i];
    const tokSize = tok.isSubscript
      ? Math.round(fontSize * 0.58)
      : tok.isHiddenPlus
      ? Math.round(fontSize * 0.78)
      : fontSize;

    ctx.font = `800 ${tokSize}px ${FONT_DISPLAY}`;
    const glyphW = ctx.measureText(tok.text).width;
    const drawX = cursorX + (slotW - glyphW) / 2;
    const drawY = tok.isSubscript ? centerY + fontSize * 0.29 : centerY;

    ctx.fillStyle = getColorHex(tok.color, theme);
    ctx.fillText(tok.text, drawX, drawY);

    let valenceY: number | undefined;
    if (tok.valence) {
      valenceY = centerY - fontSize * 0.68;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.65 * valenceAlpha;
      const valSize = Math.round(fontSize * 0.44);
      ctx.font = `800 ${valSize}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = getColorHex(tok.valenceColor ?? 'orange', theme);
      ctx.fillText(tok.valence, cursorX + slotW / 2, valenceY);
      ctx.restore();
    }

    rects.push({
      x: cursorX,
      y: centerY - fontSize * 0.52,
      width: slotW,
      height: fontSize * 1.04,
      centerX: cursorX + slotW / 2,
      baselineY: tok.isSubscript ? drawY + tokSize * 0.56 : centerY + fontSize * 0.56,
      valenceY,
    });

    cursorX += slotW + layout.gaps[i];
  }

  ctx.restore();
  return rects;
}

/**
 * 5. Underlines & tilted handwritten-style annotations ("вот он", "скрытый +", "индекс ×3").
 */
function drawUnderlines(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  tokenRects: TokenRect[],
  theme: SubjectTheme
) {
  const { underlines } = frame.compiledStep;
  if (underlines.length === 0) return;

  ctx.save();
  const p = frame.underlineProgress;

  for (const ul of underlines) {
    const rect = tokenRects[ul.tokenIndex];
    if (!rect) continue;

    const lineW = Math.max(rect.width + 12, 54) * p;
    const cx = rect.centerX;
    const y = rect.baselineY + 12;

    ctx.strokeStyle = getColorHex(ul.color, theme);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - lineW / 2, y);
    ctx.lineTo(cx + lineW / 2, y);
    ctx.stroke();

    if (ul.annotation) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (p - 0.25) / 0.75));
      ctx.font = `italic 700 40px ${FONT_DISPLAY}`;
      const halfW = ctx.measureText(ul.annotation).width / 2;
      const safeMargin = 64;
      const clampedX = Math.max(
        safeMargin + halfW,
        Math.min(STYLEBOOK.canvasWidth - safeMargin - halfW, cx)
      );
      ctx.translate(clampedX, y + 62);
      ctx.rotate(-0.07);
      ctx.fillStyle = getColorHex(ul.annotationColor ?? ul.color, theme);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ul.annotation, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * 5b. Animated Cross-Over Valence X-Arrows ("Правило крест-накрест", §9 p. 56).
 */
function drawCrossArrows(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  tokenRects: TokenRect[],
  theme: SubjectTheme
) {
  const { crossArrows } = frame.compiledStep;
  if (crossArrows.length === 0) return;
  if (frame.crossArrowProgress <= 0.01) return;

  ctx.save();
  const ROMAN_TO_ARABIC: Record<string, string> = {
    I: '1',
    II: '2',
    III: '3',
    IV: '4',
    V: '5',
    VI: '6',
    VII: '7',
  };

  const nCross = crossArrows.length;
  for (let ai = 0; ai < nCross; ai++) {
    const arrow = crossArrows[ai];
    const src = tokenRects[arrow.fromTokenIndex];
    const dst = tokenRects[arrow.toTokenIndex];
    if (!src || !dst) continue;

    // Cross arrows are drawn one after another, not both at once
    const p =
      nCross > 1 ? Math.max(0, Math.min(1, frame.crossArrowProgress * nCross - ai)) : frame.crossArrowProgress;
    if (p <= 0.01) continue;

    const goingRight = dst.centerX > src.centerX;
    const startX = src.centerX + (goingRight ? 18 : -18);
    const startY = src.baselineY + 18;
    const endX = dst.centerX + (goingRight ? 42 : -42);
    const endY = src.baselineY + 148;

    const curX = startX + (endX - startX) * p;
    const curY = startY + (endY - startY) * p;

    const hex = getColorHex(arrow.color, theme);
    ctx.strokeStyle = hex;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(curX, curY);
    ctx.stroke();

    // Arrowhead at leading tip
    const angle = Math.atan2(endY - startY, endX - startX);
    const headLen = 22;
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.moveTo(curX, curY);
    ctx.lineTo(
      curX - headLen * Math.cos(angle - Math.PI / 6),
      curY - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      curX - headLen * Math.cos(angle + Math.PI / 6),
      curY - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();

    // Resulting arabic subscript pill badge near arrowhead once settled
    const arabic = arrow.label ? ROMAN_TO_ARABIC[arrow.label.toUpperCase()] ?? arrow.label : '';
    if (arabic && p > 0.6) {
      const badgeAlpha = Math.min(1, (p - 0.6) / 0.35);
      ctx.save();
      ctx.globalAlpha = badgeAlpha;
      const bx = endX + (goingRight ? 26 : -26);
      const by = endY + 12;
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(bx, by, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.colors.cardInk;
      ctx.font = `900 34px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(arabic, bx, by + 2);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * 6. Wrong-branch expression with animated thick coral red X over the erroneous part.
 */
function drawWrongBranch(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  width: number,
  theme: SubjectTheme
) {
  const wb = frame.compiledStep.wrongBranch;
  if (!wb) return;

  ctx.save();
  const y = wb.position === 'aboveCards' ? 985 : 1090;
  let fontSize = wb.position === 'aboveCards' ? 84 : 96;
  const maxW = width - 120;
  const expr = wb.expression;

  while (measureRichText(ctx, expr, fontSize) > maxW && fontSize > 48) {
    fontSize -= 4;
  }

  const totalW = measureRichText(ctx, expr, fontSize);
  const startX = (width - totalW) / 2;

  ctx.fillStyle = '#FFFFFF';
  drawRichText(ctx, expr, startX, y, fontSize, 'left', 800, FONT_DISPLAY);

  // Locate target X coordinate for the red X
  let crossCx = width / 2;
  if (wb.crossAt === 'last_minus') {
    let targetCharIdx = expr.lastIndexOf('−');
    if (targetCharIdx === -1) targetCharIdx = expr.lastIndexOf('-');
    if (targetCharIdx !== -1) {
      const beforeW = measureRichText(ctx, expr.slice(0, targetCharIdx), fontSize);
      const charW = measureRichText(ctx, expr[targetCharIdx], fontSize);
      crossCx = startX + beforeW + charW / 2;
    }
  } else if (wb.crossAt && wb.crossAt !== 'center' && wb.crossAt !== 'all') {
    const idx = expr.indexOf(wb.crossAt);
    if (idx !== -1) {
      const beforeW = measureRichText(ctx, expr.slice(0, idx), fontSize);
      const matchW = measureRichText(ctx, wb.crossAt, fontSize);
      crossCx = startX + beforeW + matchW / 2;
    }
  }

  const cp = frame.wrongCrossProgress;
  if (cp > 0.01) {
    const half = 44;
    ctx.strokeStyle = theme.colors.coral;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';

    const s1 = Math.min(1, cp * 2);
    ctx.beginPath();
    ctx.moveTo(crossCx - half, y - half);
    ctx.lineTo(crossCx - half + half * 2 * s1, y - half + half * 2 * s1);
    ctx.stroke();

    if (cp > 0.5) {
      const s2 = Math.min(1, (cp - 0.5) * 2);
      ctx.beginPath();
      ctx.moveTo(crossCx + half, y - half);
      ctx.lineTo(crossCx + half - half * 2 * s2, y - half + half * 2 * s2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * 7. Sub-equation helper line (e.g. "(+3x) × (−1)", "x · 1 = II · 3", or "=").
 */
function drawSubEquation(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  width: number
) {
  const sub = frame.compiledStep.subEquation;
  if (!sub) return;

  ctx.save();
  const isEquals = sub === '=';
  const hasCross = frame.compiledStep.crossArrows.length > 0;
  const y = hasCross ? 1020 : isEquals ? 980 : 975;
  let fontSize = isEquals ? 84 : 54;
  const maxW = width - 100;
  while (measureRichText(ctx, sub, fontSize, isEquals ? 800 : 700) > maxW && fontSize > 34) {
    fontSize -= 2;
  }
  ctx.fillStyle = isEquals ? '#FFFFFF' : '#E8F2F6';
  drawRichText(ctx, sub, width / 2, y, fontSize, 'center', isEquals ? 800 : 700, FONT_DISPLAY);
  ctx.restore();
}

/**
 * 8. L1 Token Cards (themed by subject, with rich subscript/superscript support).
 */
function drawCards(
  ctx: CanvasRenderingContext2D,
  cards: EvaluatedCard[],
  theme: SubjectTheme
) {
  for (const card of cards) {
    if (card.opacity <= 0.01) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, card.opacity));

    const cx = card.x + card.width / 2;
    const cy = card.y + card.height / 2;
    ctx.translate(cx, cy);
    ctx.scale(card.scale, card.scale);

    const w = card.width;
    const h = card.height;

    ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;

    ctx.fillStyle = getColorHex(card.color, theme);
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 24);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Fit card label font cleanly inside card width
    let fontSize = 118;
    while (measureRichText(ctx, card.text, fontSize, 800) > w - 42 && fontSize > 44) {
      fontSize -= 4;
    }

    ctx.fillStyle = theme.colors.cardInk;
    drawRichText(ctx, card.text, 0, 4, fontSize, 'center', 800, FONT_DISPLAY);

    // Diagonal dark slash + coral error label for crossed-out error card
    if (card.crossedOut && card.crossProgress > 0.01) {
      const p = card.crossProgress;
      ctx.strokeStyle = theme.colors.cardInk;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const x1 = -w * 0.36;
      const y1 = h * 0.36;
      const x2 = w * 0.36;
      const y2 = -h * 0.36;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
      ctx.stroke();

      if (card.errorLabel) {
        ctx.fillStyle = theme.colors.coral;
        ctx.font = `700 38px ${FONT_BODY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.errorLabel, 0, h / 2 + 44);
      }
    }

    ctx.restore();
  }
}

/**
 * 9. Curved distribution arcs (over-bracket arrows & under-arc sign transfer with traveling badge).
 */
function drawArcs(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  tokenRects: TokenRect[],
  theme: SubjectTheme
) {
  const { arcs } = frame.compiledStep;
  if (arcs.length === 0) return;

  const pAll = frame.arcProgress;
  if (pAll <= 0.01) return;
  const nArcs = arcs.length;

  ctx.save();
  for (let ai = 0; ai < nArcs; ai++) {
    const arc = arcs[ai];
    const src = tokenRects[arc.fromTokenIndex];
    if (!src) continue;

    // Arrows play one after another: arrow k starts when arrow k-1 is finished and stays on screen.
    let p = pAll;
    if (nArcs > 1) {
      const local = Math.max(0, Math.min(1, pAll * nArcs - ai));
      p = local * local * (3 - 2 * local);
    }
    if (p <= 0.01) continue;
    ctx.globalAlpha = 1;

    if (arc.toTarget === 'card') {
      const targetCard = frame.cards[arc.toIndex];
      if (!targetCard) continue;

      const x0 = src.centerX;
      const y0 = src.baselineY + 14;
      const x2 = targetCard.x + Math.min(54, targetCard.width * 0.24);
      const y2 = targetCard.y + 18;
      const cx = (x0 + x2) * 0.5 - 24;
      const cy = Math.min(y0, y2) + Math.abs(y2 - y0) * 0.55;

      ctx.strokeStyle = getColorHex(arc.color, theme);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      const t = Math.min(1, p * 1.15);
      const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x2;
      const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y2;

      if (arc.badgeText && p < 0.88) {
        ctx.globalAlpha = p > 0.72 ? (0.88 - p) / 0.16 : 1;
        ctx.fillStyle = getColorHex(arc.color, theme);
        ctx.beginPath();
        ctx.arc(bx, by, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = theme.colors.cardInk;
        ctx.font = `900 44px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(arc.badgeText, bx, by + 2);
      }
    } else if (arc.toTarget === 'topToken') {
      const dst = tokenRects[arc.toIndex];
      if (!dst) continue;

      const x0 = src.centerX;
      const y0 = src.y - 16;
      const x2 = dst.centerX;
      const y2 = dst.y - 16;
      const archHeight = Math.min(180, Math.max(95, Math.abs(x2 - x0) * 0.38));
      const cx = (x0 + x2) / 2;
      const cy = Math.min(y0, y2) - archHeight;

      drawQuadraticProgressArc(ctx, x0, y0, cx, cy, x2, y2, p, arc, theme);
    }
  }
  ctx.restore();
}

function drawQuadraticProgressArc(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  progress: number,
  arc: L1ArcTransfer,
  theme: SubjectTheme
) {
  const steps = 36;
  const maxStep = Math.max(1, Math.floor(steps * progress));
  const hex = getColorHex(arc.color, theme);
  ctx.strokeStyle = hex;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();

  let lastX = x0;
  let lastY = y0;
  let prevX = x0;
  let prevY = y0;

  for (let i = 0; i <= maxStep; i++) {
    const t = i / steps;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x2;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y2;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    prevX = lastX;
    prevY = lastY;
    lastX = x;
    lastY = y;
  }
  ctx.stroke();

  const angle = Math.atan2(lastY - prevY, lastX - prevX);
  const headLen = 22;
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(
    lastX - headLen * Math.cos(angle - Math.PI / 6),
    lastY - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    lastX - headLen * Math.cos(angle + Math.PI / 6),
    lastY - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
}

/**
 * 10. Below-cards helper formula (e.g. "(−) × (−) = (+)" or "Ar(Al)=27 · Ar(S)=32 · Ar(O)=16").
 */
function drawBelowCardsFormula(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  width: number,
  theme: SubjectTheme
) {
  const formula = frame.compiledStep.belowCardsFormula;
  if (!formula) return;

  ctx.save();
  let fontSize = 48;
  const maxW = width - 100;
  while (measureRichText(ctx, formula, fontSize, 800) > maxW && fontSize > 30) {
    fontSize -= 2;
  }
  ctx.fillStyle = theme.colors.purple;
  drawRichText(ctx, formula, width / 2, 1300, fontSize, 'center', 800, FONT_DISPLAY);
  ctx.restore();
}

/**
 * 11. Bottom caption block (2 centered lines with optional accent color on line 2).
 */
function drawCaptions(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  accentHex: string,
  width: number
) {
  const { caption, captionAccent, captionAccentColored } = frame.compiledStep.step;
  if (!caption && !captionAccent) return;

  ctx.save();
  const baseY = frame.compiledStep.belowCardsFormula ? 1485 : 1455;
  const maxW = width - 120;

  const drawFitted = (text: string, y: number, color: string) => {
    let size = 48;
    while (measureRichText(ctx, text, size, 700, FONT_BODY) > maxW && size > 30) {
      size -= 2;
    }
    ctx.fillStyle = color;
    drawRichText(ctx, text, width / 2, y, size, 'center', 700, FONT_BODY);
  };

  if (caption) {
    drawFitted(caption, baseY, '#F5F7FA');
  }
  if (captionAccent) {
    drawFitted(
      captionAccent,
      baseY + 72,
      captionAccentColored ? accentHex : '#F5F7FA'
    );
  }
  ctx.restore();
}

/**
 * Main deterministic 9:16 frame renderer.
 * Draws onto a 1080×1920 logical coordinate space (automatically scaled to ctx canvas size).
 */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  timeline: CompiledTimeline,
  timeSec: number,
  targetWidth?: number,
  targetHeight?: number
): EvaluatedFrameState {
  const W = STYLEBOOK.canvasWidth;
  const H = STYLEBOOK.canvasHeight;
  const canvasW = targetWidth ?? ctx.canvas.width;
  const canvasH = targetHeight ?? ctx.canvas.height;

  const theme = getSubjectTheme(timeline.manifest);
  const frame = evaluateTimelineAt(timeline, timeSec);
  const { step } = frame.compiledStep;
  const accentHex =
    step.accentMode === 'coral' ? theme.colors.coral : theme.colors.lime;

  ctx.save();
  ctx.scale(canvasW / W, canvasH / H);

  drawBackdrop(ctx, W, H, theme);
  drawHeaderChrome(
    ctx,
    timeline.manifest.category || theme.categoryLabel,
    accentHex,
    W
  );
  drawHeadline(
    ctx,
    step.headlineWhite,
    step.headlineAccent,
    accentHex,
    W,
    frame.stepProgress
  );

  const hasValence = frame.compiledStep.baseTokens.some((t) => Boolean(t.valence));
  const hasCross = frame.compiledStep.crossArrows.length > 0;
  const exprCenterY = hasCross
    ? 745
    : frame.cards.length > 0 || frame.compiledStep.wrongBranch
    ? hasValence
      ? 815
      : 805
    : 875;

  const tokenRects = drawBaseExpression(
    ctx,
    frame.compiledStep.baseTokens,
    W,
    exprCenterY,
    theme,
    hasCross,
    frame.stepProgress
  );

  drawUnderlines(ctx, frame, tokenRects, theme);
  drawCrossArrows(ctx, frame, tokenRects, theme);
  drawSubEquation(ctx, frame, W);
  drawWrongBranch(ctx, frame, W, theme);
  drawCards(ctx, frame.cards, theme);
  drawArcs(ctx, frame, tokenRects, theme);
  drawBelowCardsFormula(ctx, frame, W, theme);
  drawCaptions(ctx, frame, accentHex, W);

  ctx.restore();
  return frame;
}
