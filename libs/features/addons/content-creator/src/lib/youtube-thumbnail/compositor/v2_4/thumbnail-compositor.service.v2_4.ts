import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import type {
  PercentBox,
  RenderedTextLayerMetaV24,
  ThumbnailCompositeRequest,
  ThumbnailCompositeResult,
  ThumbnailTextRole,
} from './thumbnail-compositor.types.v2_4';
import { resolveThumbnailTextV24 } from './thumbnail-text-resolver.service.v2_4';
import {
  findLayerPlan,
  maxLinesForRoleV24,
  normalizeHeadline,
  resolveHeadlineBoxV24,
  resolveSecondaryBoxV24,
  resolveTextStyleV24,
} from './thumbnail-typography-policy.v2_4';

type LineLayout = { lines: string[]; fontSize: number; lineWidths: number[] };

function pct(value: number, total: number): number {
  return (value / 100) * total;
}
function tokenize(s: string): string[] {
  return s.trim().split(/\s+/).filter(Boolean);
}
function normalizeWord(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .toLowerCase();
}

function enumeratePartitions(words: string[], lineCount: number): string[][] {
  const out: string[][] = [];
  const cutsNeeded = lineCount - 1;
  const n = words.length;
  if (cutsNeeded === 0) return [[words.join(' ')]];
  function walk(start: number, cutsLeft: number, cuts: number[]) {
    if (cutsLeft === 0) {
      const allCuts = [...cuts, n];
      const lines: string[] = [];
      let prev = 0;
      for (const c of allCuts) {
        lines.push(words.slice(prev, c).join(' '));
        prev = c;
      }
      out.push(lines);
      return;
    }
    const max = n - cutsLeft;
    for (let i = start; i < max; i += 1)
      walk(i + 1, cutsLeft - 1, [...cuts, i]);
  }
  walk(1, cutsNeeded, []);
  return out;
}

function lineWidth(
  ctx: SKRSContext2D,
  line: string,
  letterSpacing: number,
): number {
  const words = tokenize(line);
  let width = 0;
  for (let i = 0; i < words.length; i += 1) {
    width += ctx.measureText(words[i]).width;
    if (i < words.length - 1) width += ctx.measureText(' ').width;
  }
  width += Math.max(0, line.length - 1) * letterSpacing;
  return width;
}

function chooseLines(
  ctx: SKRSContext2D,
  text: string,
  maxLines: number,
  boxWidth: number,
  letterSpacing: number,
): string[] {
  const words = tokenize(text);
  if (!words.length) return [];
  if (words.length === 1) return [text];
  const cappedMax = Math.min(maxLines, words.length);
  let best: { lines: string[]; score: number } | null = null;
  for (let count = 1; count <= cappedMax; count += 1) {
    for (const lines of enumeratePartitions(words, count)) {
      const widths = lines.map((l) => lineWidth(ctx, l, letterSpacing));
      const maxWidth = Math.max(...widths);
      const minWidth = Math.min(...widths);
      const overflow = Math.max(0, maxWidth - boxWidth);
      const raggedness = maxWidth > 0 ? (maxWidth - minWidth) / maxWidth : 0;
      const orphanPenalty = lines.some(
        (l) => tokenize(l).length === 1 && words.length > 3,
      )
        ? 0.18
        : 0;
      const linePenalty = count * 0.018;
      const score = overflow * 1000 + raggedness + orphanPenalty + linePenalty;
      if (!best || score < best.score) best = { lines, score };
    }
  }
  return best?.lines || [text];
}

function buildLayout(params: {
  ctx: SKRSContext2D;
  text: string;
  fontFamily: string;
  fontWeight: number;
  maxLines: number;
  boxWidth: number;
  boxHeight: number;
  minFont: number;
  maxFont: number;
  lineHeightRatio: number;
  letterSpacingRatio: number;
  explicitLines?: string[];
}): LineLayout | null {
  const p = params;
  let low = p.minFont;
  let high = p.maxFont;
  let best: LineLayout | null = null;
  for (let i = 0; i < 18 && low <= high; i += 1) {
    const size = Math.floor((low + high) / 2);
    p.ctx.font = `${p.fontWeight} ${size}px "${p.fontFamily}"`;
    const letterSpacing = size * p.letterSpacingRatio;
    const lines = p.explicitLines?.length
      ? p.explicitLines
      : chooseLines(p.ctx, p.text, p.maxLines, p.boxWidth, letterSpacing);
    if (lines.length > p.maxLines) {
      high = size - 1;
      continue;
    }
    const widths = lines.map((l) => lineWidth(p.ctx, l, letterSpacing));
    const maxWidth = Math.max(...widths, 0);
    const totalHeight = lines.length * size * p.lineHeightRatio;
    if (maxWidth <= p.boxWidth && totalHeight <= p.boxHeight) {
      best = { lines, fontSize: size, lineWidths: widths };
      low = size + 1;
    } else high = size - 1;
  }
  return best;
}

function drawPanel(
  ctx: SKRSContext2D,
  boxPx: { x: number; y: number; width: number; height: number },
  radius: number,
  from: string,
  to: string,
) {
  const g = ctx.createLinearGradient(
    boxPx.x,
    boxPx.y,
    boxPx.x + boxPx.width,
    boxPx.y,
  );
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  ctx.fillStyle = g;
  ctx.beginPath();
  const anyCtx = ctx as unknown as { roundRect?: (...args: any[]) => void };
  if (typeof anyCtx.roundRect === 'function')
    anyCtx.roundRect(boxPx.x, boxPx.y, boxPx.width, boxPx.height, radius);
  else ctx.rect(boxPx.x, boxPx.y, boxPx.width, boxPx.height);
  ctx.fill();
}

function drawWordLine(params: {
  ctx: SKRSContext2D;
  line: string;
  startX: number;
  baselineY: number;
  fontSize: number;
  letterSpacing: number;
  highlights: Set<string>;
  fill: string;
  highlightFill: string;
  strokeColor: string;
  strokeWidth: number;
}) {
  const p = params;
  const words = tokenize(p.line);
  let x = p.startX;
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    p.ctx.lineJoin = 'round';
    p.ctx.miterLimit = 2;
    p.ctx.lineWidth = p.strokeWidth;
    p.ctx.strokeStyle = p.strokeColor;
    if (p.strokeWidth > 0) p.ctx.strokeText(word, x, p.baselineY);
    p.ctx.fillStyle = p.highlights.has(normalizeWord(word))
      ? p.highlightFill
      : p.fill;
    p.ctx.fillText(word, x, p.baselineY);
    x += p.ctx.measureText(word).width;
    if (i < words.length - 1) x += p.ctx.measureText(' ').width;
    x += Math.max(0, word.length) * p.letterSpacing;
  }
}

function fingerprint(parts: unknown[]): string {
  return createHash('sha256')
    .update(JSON.stringify(parts))
    .digest('hex')
    .slice(0, 24);
}

function layerContent(
  role: ThumbnailTextRole,
  resolved: ReturnType<typeof resolveThumbnailTextV24>,
): string | null {
  if (role === 'headline') return resolved.headline;
  if (role === 'subheadline') return resolved.subheadline;
  if (role === 'byline') return resolved.byline;
  if (role === 'roleTag') return resolved.roleTag;
  return resolved.badge;
}

export class ThumbnailCompositorServiceV24 {
  async compose(
    request: ThumbnailCompositeRequest,
  ): Promise<ThumbnailCompositeResult> {
    const warnings: string[] = [];
    const meta = await sharp(request.artwork).metadata();
    if (!meta.width || !meta.height)
      throw new Error('COMPOSITOR_INVALID_ARTWORK_DIMENSIONS');
    const width = meta.width;
    const height = meta.height;
    const resolved = resolveThumbnailTextV24(request);

    const planned = request.compositorPlan.headline
      ? normalizeHeadline(request.compositorPlan.headline)
      : null;
    if (
      resolved.headline &&
      planned &&
      planned !== normalizeHeadline(resolved.headline)
    ) {
      warnings.push(
        'DIRECTOR_HEADLINE_MISMATCH_OVERRIDDEN_WITH_SELECTED_HEADLINE',
      );
    }

    const roles: ThumbnailTextRole[] = [
      'headline',
      'subheadline',
      'byline',
      'roleTag',
      'badge',
    ];
    const visibleRoles = roles.filter((role) =>
      Boolean(layerContent(role, resolved)),
    );
    if (!visibleRoles.length) {
      return {
        image: request.artwork,
        textApplied: false,
        expectedHeadline: resolved.headline,
        renderedHeadline: null,
        renderedLines: [],
        fontKey: null,
        fontFamily: null,
        fontSizePx: null,
        textBox: null,
        expectedByline: resolved.byline,
        renderedByline: null,
        renderedTextLayers: [],
        warnings,
        typographyFingerprint: null,
      };
    }

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    const renderedTextLayers: RenderedTextLayerMetaV24[] = [];
    const headlineBox = resolveHeadlineBoxV24(
      request.compositorPlan,
      request.outputStyle,
      request.aspectRatio,
    );

    for (const role of visibleRoles) {
      const originalText = layerContent(role, resolved)!;
      const layerPlan = findLayerPlan(request.compositorPlan, role);
      const style = resolveTextStyleV24({
        role,
        plan: request.compositorPlan,
        style: request.outputStyle,
        brand: request.brand,
      });
      let text = originalText;
      const allowUppercase = layerPlan?.allowUppercase;
      if (
        allowUppercase === true ||
        (allowUppercase !== false && style.transform === 'uppercase')
      )
        text = text.toUpperCase();

      const box: PercentBox =
        role === 'headline'
          ? headlineBox
          : resolveSecondaryBoxV24({
              role,
              plan: request.compositorPlan,
              headlineBox,
              aspectRatio: request.aspectRatio,
            });
      const boxPx = {
        x: pct(box.x, width),
        y: pct(box.y, height),
        width: pct(box.width, width),
        height: pct(box.height, height),
      };
      const paddingX = Math.max(
        8,
        width * (role === 'headline' ? 0.012 : 0.008),
      );
      const paddingY = Math.max(6, height * 0.008);
      const usableWidth = Math.max(20, boxPx.width - paddingX * 2);
      const usableHeight = Math.max(16, boxPx.height - paddingY * 2);
      const maxLines = maxLinesForRoleV24(
        role,
        request.compositorPlan,
        request.outputStyle,
      );

      const maxFontRatio =
        role === 'headline'
          ? request.outputStyle === 'bold_viral'
            ? 0.2
            : 0.16
          : role === 'subheadline'
            ? 0.075
            : role === 'badge'
              ? 0.06
              : 0.055;
      const minFontRatio = role === 'headline' ? 0.05 : 0.028;
      const maxFont = Math.floor(height * maxFontRatio);
      const minFont = Math.max(
        role === 'headline' ? 26 : 16,
        Math.floor(height * minFontRatio),
      );
      const explicitLines =
        role === 'headline'
          ? request.compositorPlan.lineBreaks?.filter(Boolean)
          : undefined;

      let layout = buildLayout({
        ctx,
        text,
        fontFamily: style.fontFamily,
        fontWeight: style.fontWeight,
        maxLines,
        boxWidth: usableWidth,
        boxHeight: usableHeight,
        minFont,
        maxFont,
        lineHeightRatio: style.lineHeight,
        letterSpacingRatio: style.letterSpacingRatio,
        explicitLines: explicitLines?.length ? explicitLines : undefined,
      });
      // Director lineBreaks can be too aggressive — retry with automatic wrapping.
      if (!layout && explicitLines?.length) {
        warnings.push(
          `COMPOSITOR_${role.toUpperCase()}_EXPLICIT_LINES_IGNORED`,
        );
        layout = buildLayout({
          ctx,
          text,
          fontFamily: style.fontFamily,
          fontWeight: style.fontWeight,
          maxLines,
          boxWidth: usableWidth,
          boxHeight: usableHeight,
          minFont,
          maxFont,
          lineHeightRatio: style.lineHeight,
          letterSpacingRatio: style.letterSpacingRatio,
        });
      }
      // Emergency fit: widen the usable box and allow a smaller floor so compose still succeeds.
      if (!layout) {
        warnings.push(`COMPOSITOR_${role.toUpperCase()}_EMERGENCY_FIT`);
        const emergencyWidth = Math.max(
          usableWidth,
          width * (role === 'headline' ? 0.88 : 0.7),
        );
        const emergencyHeight = Math.max(
          usableHeight,
          height * (role === 'headline' ? 0.55 : 0.18),
        );
        layout = buildLayout({
          ctx,
          text,
          fontFamily: style.fontFamily,
          fontWeight: style.fontWeight,
          maxLines: Math.max(maxLines, role === 'headline' ? 3 : maxLines),
          boxWidth: emergencyWidth,
          boxHeight: emergencyHeight,
          minFont: Math.max(14, Math.floor(minFont * 0.55)),
          maxFont,
          lineHeightRatio: style.lineHeight,
          letterSpacingRatio: style.letterSpacingRatio,
        });
      }
      if (!layout)
        throw new Error(`COMPOSITOR_${role.toUpperCase()}_DOES_NOT_FIT`);

      if (style.panel.enabled) {
        drawPanel(
          ctx,
          boxPx,
          layout.fontSize * style.panel.radiusRatio,
          style.panel.from,
          style.panel.to,
        );
      }

      ctx.font = `${style.fontWeight} ${layout.fontSize}px "${style.fontFamily}"`;
      ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = style.shadowColor;
      ctx.shadowBlur = layout.fontSize * style.shadowBlurRatio;
      ctx.shadowOffsetX = layout.fontSize * style.shadowOffsetXRatio;
      ctx.shadowOffsetY = layout.fontSize * style.shadowOffsetYRatio;
      const lineHeight = layout.fontSize * style.lineHeight;
      const totalTextHeight = layout.lines.length * lineHeight;
      let y =
        boxPx.y +
        Math.max(paddingY, (boxPx.height - totalTextHeight) / 2) +
        layout.fontSize;

      const highlights = new Set(
        (
          layerPlan?.highlightWords ||
          (role === 'headline' ? request.compositorPlan.highlightWords : []) ||
          []
        )
          .map(normalizeWord)
          .filter(Boolean),
      );
      if (
        role === 'headline' &&
        !highlights.size &&
        request.outputStyle === 'bold_viral'
      ) {
        const candidates = tokenize(text).filter(
          (w) =>
            /^\d+$/.test(w) ||
            /^(ai|error|errors|money|costly|cost|stop|warning|warnings)$/i.test(
              w,
            ),
        );
        for (const c of candidates.slice(0, 2))
          highlights.add(normalizeWord(c));
      }

      for (let i = 0; i < layout.lines.length; i += 1) {
        const line = layout.lines[i];
        const lineW = layout.lineWidths[i];
        let x = boxPx.x + paddingX;
        const alignment =
          layerPlan?.alignment ||
          (role === 'headline' ? request.compositorPlan.alignment : 'left') ||
          'left';
        if (alignment === 'center') x = boxPx.x + (boxPx.width - lineW) / 2;
        if (alignment === 'right') x = boxPx.x + boxPx.width - paddingX - lineW;
        drawWordLine({
          ctx,
          line,
          startX: x,
          baselineY: y,
          fontSize: layout.fontSize,
          letterSpacing: layout.fontSize * style.letterSpacingRatio,
          highlights,
          fill: style.fill,
          highlightFill: style.highlightFill,
          strokeColor: style.strokeColor,
          strokeWidth: layout.fontSize * style.strokeWidthRatio,
        });
        y += lineHeight;
      }

      renderedTextLayers.push({
        role,
        expectedText: originalText,
        renderedText: originalText,
        renderedLines: layout.lines,
        fontKey: style.fontKey,
        fontFamily: style.fontFamily,
        fontSizePx: layout.fontSize,
        textBox: box,
      });
    }

    const overlay = canvas.toBuffer('image/png');
    const output = await sharp(request.artwork)
      .composite([{ input: overlay, top: 0, left: 0 }])
      .png()
      .toBuffer();
    const headlineMeta = renderedTextLayers.find((l) => l.role === 'headline');
    const bylineMeta = renderedTextLayers.find((l) => l.role === 'byline');

    return {
      image: output,
      textApplied: renderedTextLayers.length > 0,
      expectedHeadline: resolved.headline,
      renderedHeadline: headlineMeta?.renderedText || null,
      renderedLines: headlineMeta?.renderedLines || [],
      fontKey: headlineMeta?.fontKey || null,
      fontFamily: headlineMeta?.fontFamily || null,
      fontSizePx: headlineMeta?.fontSizePx || null,
      textBox: headlineMeta?.textBox || null,
      expectedByline: resolved.byline,
      renderedByline: bylineMeta?.renderedText || null,
      renderedTextLayers,
      warnings,
      typographyFingerprint: fingerprint([
        request.variationId,
        renderedTextLayers.map((l) => ({
          role: l.role,
          text: l.renderedText,
          lines: l.renderedLines,
          fontKey: l.fontKey,
          size: l.fontSizePx,
          box: l.textBox,
        })),
        request.brand?.enabled !== false
          ? request.brand?.preferredHeadlineFontKey
          : 'DAI_FALLBACK',
      ]),
    };
  }
}
