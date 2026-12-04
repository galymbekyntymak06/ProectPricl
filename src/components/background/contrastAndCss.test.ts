import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

type RgbTuple = readonly [number, number, number];

function parseHexColor(hex: string): RgbTuple {
  const clean = hex.trim().replace('#', '');
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function srgbChannelToLinear(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance([r, g, b]: RgbTuple): number {
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

function blendRgbaOver(fg: RgbTuple, alpha: number, bg: RgbTuple): RgbTuple {
  return [
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ];
}

function contrastRatio(a: RgbTuple, b: RgbTuple): number {
  const lumA = relativeLuminance(a);
  const lumB = relativeLuminance(b);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssVar(cssBlock: string, varName: string): string {
  const regex = new RegExp(`${varName}\\s*:\\s*([^;]+);`);
  const match = cssBlock.match(regex);
  if (!match) {
    throw new Error(`CSS token ${varName} not found`);
  }
  return match[1].trim();
}

describe('Background CSS & WCAG 2.2 AA контраст — шаг 11.5', () => {
  const cssPath = path.resolve(process.cwd(), 'src/index.css');
  const cssSource = fs.readFileSync(cssPath, 'utf8');

  it('гарантирует контраст текста >= 4.5:1 поверх тёмного и светлого фона (включая пик туманностей)', () => {
    const darkBlock = cssSource.split('.dark {')[1]?.split('@theme inline')[0] ?? '';
    const lightBlock = cssSource.split(':root {')[1]?.split('.dark {')[0] ?? '';

    const darkBg = parseHexColor(extractCssVar(darkBlock, '--bg-canvas'));
    const darkPrimary = parseHexColor(extractCssVar(darkBlock, '--text-primary'));
    const darkSecondary = parseHexColor(extractCssVar(darkBlock, '--text-secondary'));
    const darkMuted = parseHexColor(extractCssVar(darkBlock, '--text-muted'));

    const darkOrbHotspots: RgbTuple[] = [
      darkBg,
      blendRgbaOver([34, 211, 238], 0.22, darkBg),
      blendRgbaOver([52, 211, 153], 0.23, parseHexColor('#061116')),
      blendRgbaOver([251, 191, 36], 0.19, parseHexColor('#100d14')),
    ];

    for (const bg of darkOrbHotspots) {
      expect(contrastRatio(darkPrimary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(darkSecondary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(darkMuted, bg)).toBeGreaterThanOrEqual(4.5);
    }

    const lightBg = parseHexColor(extractCssVar(lightBlock, '--bg-canvas'));
    const lightElev = parseHexColor(extractCssVar(lightBlock, '--bg-canvas-elevated'));
    const lightPrimary = parseHexColor(extractCssVar(lightBlock, '--text-primary'));
    const lightSecondary = parseHexColor(extractCssVar(lightBlock, '--text-secondary'));
    const lightMuted = parseHexColor(extractCssVar(lightBlock, '--text-muted'));

    const lightOrbHotspots: RgbTuple[] = [
      lightBg,
      lightElev,
      blendRgbaOver([14, 116, 144], 0.14, lightElev),
      blendRgbaOver([4, 120, 87], 0.15, parseHexColor('#e5f0ec')),
      blendRgbaOver([180, 83, 9], 0.13, parseHexColor('#f1ece2')),
    ];

    for (const bg of lightOrbHotspots) {
      expect(contrastRatio(lightPrimary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(lightSecondary, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(lightMuted, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('содержит print-правила скрытия фона (.background-scene) на белом листе', () => {
    const printSection = cssSource.split('@media print {')[1] ?? '';
    expect(printSection).toContain('.background-scene');
    expect(printSection).toContain('display: none !important');
    expect(printSection).toContain('background: #ffffff !important');
  });

  it('анимирует фон только через GPU-свойства transform и opacity (без width/height/top/left)', () => {
    const nebulaAndRadarBlock =
      cssSource
        .split('/* Медленный дрейф цветных туманностей фона')[1]
        ?.split('/* Защита для пользователей')[0] ?? '';

    expect(nebulaAndRadarBlock).toContain('transform:');
    expect(nebulaAndRadarBlock).toContain('opacity:');
    expect(nebulaAndRadarBlock).not.toMatch(/\b(width|height|top|left)\s*:/);
  });
});
