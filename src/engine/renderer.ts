import {
  BaseToken,
  CompiledTimeline,
  EvaluatedCard,
  EvaluatedFrameState,
  L1ArcTransfer,
  STYLEBOOK,
  TokenColor,
} from './dsl';
import { evaluateTimelineAt } from './compiler';

const FONT_DISPLAY = 'Montserrat, "Plus Jakarta Sans", sans-serif';
const FONT_BODY = '"Plus Jakarta Sans", Montserrat, sans-serif';

interface TokenRect {
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  baselineY: number;
}

function getColorHex(color: TokenColor): string {
  return STYLEBOOK.colors[color] ?? STYLEBOOK.colors.white;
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
 * 1. Dark radial studio backdrop with subtle architectural dot matrix
 * (faithful to reference videos algebra-01 and algebra-02).
 */
function drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    width * 0.05,
    width * 0.5,
    height * 0.46,
    height * 0.68
  );
  grad.addColorStop(0, STYLEBOOK.bgCenter);
  grad.addColorStop(0.58, STYLEBOOK.bgMid);
  grad.addColorStop(1, STYLEBOOK.bgEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle dot grid
  ctx.fillStyle = STYLEBOOK.dotColor;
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
 * 2. Top-left "АЛГЕБРА" category label + top-right 3 slanted bars (///).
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
    while (ctx.measureText(text).width > maxPx && size > 56) {
      size -= 4;
      ctx.font = `italic 900 ${size}px ${FONT_DISPLAY}`;
    }
    return size;
  };

  const wText = lineWhite.toUpperCase();
  const aText = lineAccent.toUpperCase();
  const maxWidth = width - 110;

  const size1 = fitFontSize(wText, maxWidth, 108);
  ctx.font = `italic 900 ${size1}px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(wText, width / 2, 330);

  const size2 = fitFontSize(aText, maxWidth, 118);
  ctx.font = `italic 900 ${size2}px ${FONT_DISPLAY}`;
  ctx.fillStyle = accentHex;
  ctx.fillText(aText, width / 2, 462);
  ctx.restore();
}

/**
 * 4. Top Base Expression rendered token-by-token so arcs and underlines lock to exact bounds.
 */
function drawBaseExpression(
  ctx: CanvasRenderingContext2D,
  tokens: BaseToken[],
  width: number,
  centerY: number
): TokenRect[] {
  if (tokens.length === 0) return [];
  ctx.save();

  // Compute adaptive font size so long expressions never clip horizontally
  let fontSize = 114;
  const maxWidth = width - 110;

  const measureTokens = (size: number) => {
    const widths: number[] = [];
    const gaps: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const tokSize = tok.isHiddenPlus ? Math.round(size * 0.78) : size;
      ctx.font = `800 ${tokSize}px ${FONT_DISPLAY}`;
      const w = ctx.measureText(tok.text).width;
      widths.push(w);

      // Spacing between token i and i+1
      let g = Math.round(size * 0.17);
      const next = tokens[i + 1];
      if (tok.text === '(' || next?.text === ')') g = Math.round(size * 0.08);
      if (tok.isHiddenPlus) g = Math.round(size * 0.06);
      if (tok.text === '·' || next?.text === '·') g = Math.round(size * 0.07);
      gaps.push(i < tokens.length - 1 ? g : 0);
    }
    const total =
      widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    return { widths, gaps, total };
  };

  let layout = measureTokens(fontSize);
  while (layout.total > maxWidth && fontSize > 52) {
    fontSize -= 4;
    layout = measureTokens(fontSize);
  }

  let cursorX = (width - layout.total) / 2;
  const rects: TokenRect[] = [];

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const w = layout.widths[i];
    const tokSize = tok.isHiddenPlus ? Math.round(fontSize * 0.78) : fontSize;
    ctx.font = `800 ${tokSize}px ${FONT_DISPLAY}`;
    ctx.fillStyle = getColorHex(tok.color);
    ctx.fillText(tok.text, cursorX, centerY);

    rects.push({
      x: cursorX,
      y: centerY - fontSize * 0.52,
      width: w,
      height: fontSize * 1.04,
      centerX: cursorX + w / 2,
      baselineY: centerY + fontSize * 0.56,
    });

    cursorX += w + layout.gaps[i];
  }

  ctx.restore();
  return rects;
}

/**
 * 5. Underlines & tilted handwritten-style annotations ("вот он", "скрытый +").
 */
function drawUnderlines(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  tokenRects: TokenRect[]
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

    ctx.strokeStyle = getColorHex(ul.color);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - lineW / 2, y);
    ctx.lineTo(cx + lineW / 2, y);
    ctx.stroke();

    if (ul.annotation) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (p - 0.25) / 0.75));
      ctx.translate(cx, y + 62);
      ctx.rotate(-0.08);
      ctx.fillStyle = getColorHex(ul.annotationColor ?? ul.color);
      ctx.font = `italic 700 40px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ul.annotation, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * 6. Wrong-branch expression with animated thick red X over the erroneous sign.
 */
function drawWrongBranch(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  width: number
) {
  const wb = frame.compiledStep.wrongBranch;
  if (!wb) return;

  ctx.save();
  const y = wb.position === 'aboveCards' ? 985 : 1090;
  const fontSize = wb.position === 'aboveCards' ? 84 : 96;
  ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const expr = wb.expression;
  const totalW = ctx.measureText(expr).width;
  const startX = (width - totalW) / 2;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(expr, startX, y);

  // Locate target sign for the red X (default: last minus sign in wrong expression)
  let targetCharIdx = expr.lastIndexOf('−');
  if (targetCharIdx === -1) targetCharIdx = expr.lastIndexOf('-');
  if (targetCharIdx === -1) targetCharIdx = Math.floor(expr.length / 2);

  const beforeW = ctx.measureText(expr.slice(0, targetCharIdx)).width;
  const charW = ctx.measureText(expr[targetCharIdx] ?? '−').width;
  const crossCx = startX + beforeW + charW / 2;

  const cp = frame.wrongCrossProgress;
  if (cp > 0.01) {
    const half = 42;
    ctx.strokeStyle = STYLEBOOK.colors.coral;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';

    // Stroke 1
    const s1 = Math.min(1, cp * 2);
    ctx.beginPath();
    ctx.moveTo(crossCx - half, y - half);
    ctx.lineTo(crossCx - half + half * 2 * s1, y - half + half * 2 * s1);
    ctx.stroke();

    // Stroke 2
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
 * 7. Sub-equation helper line (e.g. "(+3x) × (−1)" or "=").
 */
function drawSubEquation(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  width: number
) {
  const sub = frame.compiledStep.subEquation;
  if (!sub) return;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const isEquals = sub === '=';
  const y = isEquals ? 980 : 975;
  ctx.font = isEquals ? `800 84px ${FONT_DISPLAY}` : `700 56px ${FONT_DISPLAY}`;
  ctx.fillStyle = isEquals ? '#FFFFFF' : '#E8EAF4';
  ctx.fillText(sub, width / 2, y);
  ctx.restore();
}

/**
 * 8. L1 Token Cards (orange constants, purple variables, coral crossed-out error card).
 */
function drawCards(ctx: CanvasRenderingContext2D, cards: EvaluatedCard[]) {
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

    // Subtle soft glow/shadow under card
    ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;

    ctx.fillStyle = getColorHex(card.color);
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 24);
    ctx.fill();

    // Reset shadow for crisp text
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Fit card label font cleanly inside card width
    let fontSize = 86;
    ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
    while (ctx.measureText(card.text).width > w - 36 && fontSize > 44) {
      fontSize -= 4;
      ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
    }

    ctx.fillStyle = STYLEBOOK.colors.cardInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.text, 0, 4);

    // Diagonal dark slash + coral "ошибка" label for error card
    if (card.crossedOut && card.crossProgress > 0.01) {
      const p = card.crossProgress;
      ctx.strokeStyle = STYLEBOOK.colors.cardInk;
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
        ctx.fillStyle = STYLEBOOK.colors.coral;
        ctx.font = `700 38px ${FONT_BODY}`;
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
  tokenRects: TokenRect[]
) {
  const { arcs } = frame.compiledStep;
  if (arcs.length === 0) return;

  const p = frame.arcProgress;
  if (p <= 0.01) return;

  ctx.save();
  for (const arc of arcs) {
    const src = tokenRects[arc.fromTokenIndex];
    if (!src) continue;

    if (arc.toTarget === 'card') {
      const targetCard = frame.cards[arc.toIndex];
      if (!targetCard) continue;

      const x0 = src.centerX;
      const y0 = src.baselineY + 14;
      const x2 = targetCard.x + Math.min(54, targetCard.width * 0.24);
      const y2 = targetCard.y + 18;
      const cx = (x0 + x2) * 0.5 - 24;
      const cy = Math.min(y0, y2) + Math.abs(y2 - y0) * 0.55;

      // Draw curved guide line
      ctx.strokeStyle = getColorHex(arc.color);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      // Traveling lime circular badge ("−") along quadratic Bezier at parameter t
      const t = Math.min(1, p * 1.15);
      const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x2;
      const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y2;

      if (arc.badgeText && p < 0.88) {
        ctx.globalAlpha = p > 0.72 ? (0.88 - p) / 0.16 : 1;
        ctx.fillStyle = getColorHex(arc.color);
        ctx.beginPath();
        ctx.arc(bx, by, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = STYLEBOOK.colors.cardInk;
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
      const archHeight = Math.min(180, Math.max(95, Math.abs(x2 - x0) * 0.36));
      const cx = (x0 + x2) / 2;
      const cy = Math.min(y0, y2) - archHeight;

      drawQuadraticProgressArc(ctx, x0, y0, cx, cy, x2, y2, p, arc);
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
  arc: L1ArcTransfer
) {
  const steps = 36;
  const maxStep = Math.max(1, Math.floor(steps * progress));
  ctx.strokeStyle = getColorHex(arc.color);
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

  // Crisp arrowhead at leading tip
  const angle = Math.atan2(lastY - prevY, lastX - prevX);
  const headLen = 22;
  ctx.fillStyle = getColorHex(arc.color);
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
 * 10. Below-cards helper formula (e.g. "(−) × (−) = (+)").
 */
function drawBelowCardsFormula(
  ctx: CanvasRenderingContext2D,
  frame: EvaluatedFrameState,
  width: number
) {
  const formula = frame.compiledStep.belowCardsFormula;
  if (!formula) return;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 50px ${FONT_DISPLAY}`;
  ctx.fillStyle = STYLEBOOK.colors.purple;
  ctx.fillText(formula, width / 2, 1300);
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
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const baseY = frame.compiledStep.belowCardsFormula ? 1485 : 1455;
  const maxW = width - 120;

  const drawFitted = (text: string, y: number, color: string) => {
    let size = 48;
    ctx.font = `700 ${size}px ${FONT_BODY}`;
    while (ctx.measureText(text).width > maxW && size > 32) {
      size -= 2;
      ctx.font = `700 ${size}px ${FONT_BODY}`;
    }
    ctx.fillStyle = color;
    ctx.fillText(text, width / 2, y);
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

  const frame = evaluateTimelineAt(timeline, timeSec);
  const { step } = frame.compiledStep;
  const accentHex =
    step.accentMode === 'coral' ? STYLEBOOK.colors.coral : STYLEBOOK.colors.lime;

  ctx.save();
  ctx.scale(canvasW / W, canvasH / H);

  drawBackdrop(ctx, W, H);
  drawHeaderChrome(ctx, timeline.manifest.category || 'АЛГЕБРА', accentHex, W);
  drawHeadline(ctx, step.headlineWhite, step.headlineAccent, accentHex, W, frame.stepProgress);

  const exprCenterY = frame.cards.length > 0 || frame.compiledStep.wrongBranch ? 805 : 875;
  const tokenRects = drawBaseExpression(ctx, frame.compiledStep.baseTokens, W, exprCenterY);

  drawUnderlines(ctx, frame, tokenRects);
  drawSubEquation(ctx, frame, W);
  drawWrongBranch(ctx, frame, W);
  drawCards(ctx, frame.cards);
  drawArcs(ctx, frame, tokenRects);
  drawBelowCardsFormula(ctx, frame, W);
  drawCaptions(ctx, frame, accentHex, W);

  ctx.restore();
  return frame;
}
