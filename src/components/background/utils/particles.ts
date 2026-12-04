import {
  CANVAS_PHYSICS_CONFIG,
  type CanvasLayerPalette,
} from '@/components/background/config';

export interface DataParticle {
  x: number;
  y: number;
  baseVx: number;
  vy: number;
  radius: number;
  alpha: number;
  toneMix: number;
  phase: number;
}

export interface PointerForceState {
  active: boolean;
  x: number;
  y: number;
}

export interface GyroOffsetState {
  active: boolean;
  tiltX: number;
  tiltY: number;
}

/**
 * Ограничивает devicePixelRatio до 2 для стабильной производительности на Retina/HiDPI экранах.
 */
export function clampDevicePixelRatio(rawDpr: number): number {
  if (!Number.isFinite(rawDpr) || rawDpr <= 0) {
    return 1;
  }
  return Math.min(Math.max(rawDpr, 1), CANVAS_PHYSICS_CONFIG.maxDevicePixelRatio);
}

/**
 * Адаптивно масштабирует плотность частиц по ширине экрана,
 * сохраняя диапазон 80–150 точек для десктопных режимов и плавный запас FPS на мобильных.
 */
export function computeResponsiveParticleCount(
  baseCount: number,
  viewportWidth: number,
): number {
  if (baseCount <= 0) {
    return 0;
  }
  if (viewportWidth >= 1280) {
    return baseCount;
  }
  if (viewportWidth >= 768) {
    return Math.max(24, Math.round(baseCount * 0.78));
  }
  return Math.max(16, Math.round(baseCount * 0.52));
}

/**
 * Создаёт набор частиц данных для 2D-канваса.
 * Принимает опциональный генератор случайных чисел для детерминированного тестирования.
 */
export function createParticles(
  count: number,
  width: number,
  height: number,
  rng: () => number = Math.random,
): DataParticle[] {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const particles: DataParticle[] = [];

  for (let i = 0; i < count; i += 1) {
    const speedRange =
      CANVAS_PHYSICS_CONFIG.particleMaxSpeedY - CANVAS_PHYSICS_CONFIG.particleMinSpeedY;
    particles.push({
      x: rng() * safeWidth,
      y: rng() * safeHeight,
      baseVx: (rng() - 0.5) * CANVAS_PHYSICS_CONFIG.particleDriftAmplitudeX * 2,
      vy: -(CANVAS_PHYSICS_CONFIG.particleMinSpeedY + rng() * speedRange),
      radius: 1.05 + rng() * 1.25,
      alpha: 0.24 + rng() * 0.44,
      toneMix: rng(),
      phase: rng() * Math.PI * 2,
    });
  }

  return particles;
}

/**
 * Обновляет позиции частиц за шаг dtSeconds:
 * плавный дрейф вверх, мягкое отталкивание от курсора мыши и лёгкий отклик на гироскоп.
 */
export function stepParticles(
  particles: DataParticle[],
  width: number,
  height: number,
  dtSeconds: number,
  elapsedSeconds: number,
  pointer: PointerForceState,
  gyro: GyroOffsetState,
): void {
  const safeDt = Math.min(Math.max(dtSeconds, 0), 0.05);
  const pad = 16;
  const repulsionRadius = CANVAS_PHYSICS_CONFIG.mouseRepulsionRadius;
  const repulsionRadiusSq = repulsionRadius * repulsionRadius;

  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    const sway = Math.sin(elapsedSeconds * 0.8 + p.phase) * 4.5;
    const gyroVx = gyro.active ? gyro.tiltX * CANVAS_PHYSICS_CONFIG.gyroShiftStrength : 0;
    const gyroVy = gyro.active
      ? gyro.tiltY * CANVAS_PHYSICS_CONFIG.gyroShiftStrength * 0.55
      : 0;

    p.x += (p.baseVx + sway + gyroVx) * safeDt;
    p.y += (p.vy + gyroVy) * safeDt;

    if (pointer.active) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const distSq = dx * dx + dy * dy;

      if (distSq > 0.0001 && distSq < repulsionRadiusSq) {
        const dist = Math.sqrt(distSq);
        const falloff = 1 - dist / repulsionRadius;
        const push =
          falloff * falloff * CANVAS_PHYSICS_CONFIG.mouseRepulsionStrength * safeDt;
        p.x += (dx / dist) * push;
        p.y += (dy / dist) * push;
      }
    }

    if (p.y < -pad) {
      p.y = height + pad;
      p.x = ((p.x % width) + width) % width;
    } else if (p.y > height + pad) {
      p.y = -pad;
    }

    if (p.x < -pad) {
      p.x = width + pad;
    } else if (p.x > width + pad) {
      p.x = -pad;
    }
  }
}

/**
 * Слой 2: перспективная сетка-пол («чертёж») с линией горизонта и плавным движением вперёд.
 * Использует батчинг путей и вертикальный градиент без тяжёлого shadowBlur.
 */
export function drawPerspectiveFloorGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scrollPhase: number,
  palette: CanvasLayerPalette,
  gridOpacity: number,
): void {
  if (gridOpacity <= 0 || width <= 0 || height <= 0) {
    return;
  }

  const horizonY = height * CANVAS_PHYSICS_CONFIG.gridHorizonRatio;
  const floorHeight = height - horizonY;
  if (floorHeight <= 10) {
    return;
  }

  const centerX = width * 0.5;
  const baseAlpha = palette.gridLineAlpha * gridOpacity;

  ctx.save();

  // Мягкая линия уходящего горизонта (один градиент вместо десятков на кадр)
  const horizonGrad = ctx.createLinearGradient(0, horizonY, width, horizonY);
  horizonGrad.addColorStop(0, `rgba(${palette.gridHorizonRgb}, 0)`);
  horizonGrad.addColorStop(0.22, `rgba(${palette.gridHorizonRgb}, ${baseAlpha * 0.7})`);
  horizonGrad.addColorStop(0.5, `rgba(${palette.gridStrokeRgb}, ${baseAlpha * 1.4})`);
  horizonGrad.addColorStop(0.78, `rgba(${palette.gridHorizonRgb}, ${baseAlpha * 0.7})`);
  horizonGrad.addColorStop(1, `rgba(${palette.gridHorizonRgb}, 0)`);

  ctx.strokeStyle = horizonGrad;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width, horizonY);
  ctx.stroke();

  // Все перспективные лучи одним батчем с общим вертикальным градиентом затухания у горизонта
  const cols = CANVAS_PHYSICS_CONFIG.gridRadialColumns;
  const spreadWidth = width * 1.45;
  const radialGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  radialGrad.addColorStop(0, `rgba(${palette.gridStrokeRgb}, ${baseAlpha * 0.14})`);
  radialGrad.addColorStop(0.55, `rgba(${palette.gridStrokeRgb}, ${baseAlpha * 0.62})`);
  radialGrad.addColorStop(1, `rgba(${palette.gridStrokeRgb}, ${baseAlpha * 0.96})`);

  ctx.strokeStyle = radialGrad;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = -cols / 2; i <= cols / 2; i += 1) {
    const ratio = i / (cols / 2);
    const startX = centerX + ratio * (width * 0.14);
    const bottomX = centerX + ratio * spreadWidth;
    ctx.moveTo(startX, horizonY);
    ctx.lineTo(bottomX, height);
  }
  ctx.stroke();

  // Горизонтальные линии глубины, разбитые на 3 диапазона прозрачности
  const rows = CANVAS_PHYSICS_CONFIG.gridDepthRows;
  const normalizedOffset = ((scrollPhase % 1) + 1) % 1;
  const bands = [
    { minDepth: 0, maxDepth: 0.25, alpha: baseAlpha * 0.28 },
    { minDepth: 0.25, maxDepth: 0.65, alpha: baseAlpha * 0.62 },
    { minDepth: 0.65, maxDepth: 1.05, alpha: baseAlpha * 0.98 },
  ];

  for (let b = 0; b < bands.length; b += 1) {
    const band = bands[b];
    ctx.strokeStyle = `rgba(${palette.gridStrokeRgb}, ${band.alpha})`;
    ctx.beginPath();
    for (let r = 0; r < rows; r += 1) {
      const tLinear = (r + normalizedOffset) / rows;
      const depth = tLinear * tLinear;
      if (depth >= band.minDepth && depth < band.maxDepth) {
        const y = horizonY + depth * floorHeight;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Слой 3: светящиеся частицы данных и тонкие линии связи при сближении.
 * Использует группировку в батчи вместо сотен одиночных draw calls и без shadowBlur.
 */
export function drawParticlesAndNetwork(
  ctx: CanvasRenderingContext2D,
  particles: readonly DataParticle[],
  palette: CanvasLayerPalette,
  linksEnabled: boolean,
): void {
  if (particles.length === 0) {
    return;
  }

  ctx.save();

  if (linksEnabled) {
    const maxDist = CANVAS_PHYSICS_CONFIG.particleLinkDistance;
    const maxDistSq = maxDist * maxDist;
    const nearSegments: number[] = [];
    const farSegments: number[] = [];

    for (let i = 0; i < particles.length; i += 1) {
      const a = particles[i];
      let linksCount = 0;

      for (let j = i + 1; j < particles.length; j += 1) {
        if (linksCount >= CANVAS_PHYSICS_CONFIG.particleMaxLinksPerNode) {
          break;
        }
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < maxDistSq) {
          if (distSq < maxDistSq * 0.36) {
            nearSegments.push(a.x, a.y, b.x, b.y);
          } else {
            farSegments.push(a.x, a.y, b.x, b.y);
          }
          linksCount += 1;
        }
      }
    }

    ctx.lineWidth = 0.85;

    if (farSegments.length > 0) {
      ctx.strokeStyle = `rgba(${palette.linkStrokeRgb}, ${palette.linkMaxAlpha * 0.42})`;
      ctx.beginPath();
      for (let k = 0; k < farSegments.length; k += 4) {
        ctx.moveTo(farSegments[k], farSegments[k + 1]);
        ctx.lineTo(farSegments[k + 2], farSegments[k + 3]);
      }
      ctx.stroke();
    }

    if (nearSegments.length > 0) {
      ctx.strokeStyle = `rgba(${palette.linkStrokeRgb}, ${palette.linkMaxAlpha * 0.88})`;
      ctx.beginPath();
      for (let k = 0; k < nearSegments.length; k += 4) {
        ctx.moveTo(nearSegments[k], nearSegments[k + 1]);
        ctx.lineTo(nearSegments[k + 2], nearSegments[k + 3]);
      }
      ctx.stroke();
    }
  }

  // Лёгкий ореол вокруг крупных частиц в тёмной теме без использования дорогого shadowBlur
  if (palette.glowBlurPx > 0) {
    ctx.fillStyle = `rgba(${palette.particlePrimaryRgb}, ${palette.particleAlphaScale * 0.14})`;
    ctx.beginPath();
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.radius > 1.55) {
        const glowR = p.radius * 2.5;
        ctx.moveTo(p.x + glowR, p.y);
        ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  // Два быстрых батча точек: основной и вторичный акцент
  ctx.fillStyle = `rgba(${palette.particlePrimaryRgb}, ${palette.particleAlphaScale * 0.56})`;
  ctx.beginPath();
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.toneMix <= 0.62) {
      ctx.moveTo(p.x + p.radius, p.y);
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    }
  }
  ctx.fill();

  ctx.fillStyle = `rgba(${palette.particleSecondaryRgb}, ${palette.particleAlphaScale * 0.52})`;
  ctx.beginPath();
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    if (p.toneMix > 0.62) {
      ctx.moveTo(p.x + p.radius, p.y);
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    }
  }
  ctx.fill();

  ctx.restore();
}

const DIGITAL_RAIN_TOKENS = [
  '0',
  '1',
  '0x',
  'F4',
  '9A',
  '7C',
  'E2',
  '3D',
  'B8',
  'A1',
  'k:',
  '4F',
] as const;

export interface DigitalRainColumn {
  x: number;
  y: number;
  speedY: number;
  glyphs: string[];
  lineHeight: number;
}

/**
 * Гарантирует, что прозрачность «цифрового дождя» не превышает допустимый предел 0.12.
 */
export function clampDigitalRainOpacity(opacity: number): number {
  if (!Number.isFinite(opacity) || opacity <= 0) {
    return 0;
  }
  return Math.min(opacity, CANVAS_PHYSICS_CONFIG.maxDigitalRainOpacity);
}

/**
 * Создаёт редкие колонки символов (0, 1, hex, фрагменты ключей) для слоя 4.
 */
export function createDigitalRainColumns(
  width: number,
  height: number,
  opacity: number,
  rng: () => number = Math.random,
): DigitalRainColumn[] {
  if (clampDigitalRainOpacity(opacity) <= 0 || width < 640 || height <= 0) {
    return [];
  }

  const count = Math.min(
    CANVAS_PHYSICS_CONFIG.rainMaxColumns,
    Math.max(4, Math.floor(width / CANVAS_PHYSICS_CONFIG.rainColumnSpacingPx)),
  );
  const stepX = width / count;
  const columns: DigitalRainColumn[] = [];

  for (let i = 0; i < count; i += 1) {
    const length = 5 + Math.floor(rng() * 4);
    const glyphs: string[] = [];
    for (let g = 0; g < length; g += 1) {
      const tokenIdx = Math.floor(rng() * DIGITAL_RAIN_TOKENS.length);
      glyphs.push(DIGITAL_RAIN_TOKENS[tokenIdx]);
    }
    columns.push({
      x: stepX * (i + 0.25 + rng() * 0.5),
      y: rng() * height,
      speedY: 28 + rng() * 24,
      glyphs,
      lineHeight: 16,
    });
  }

  return columns;
}

/**
 * Плавно сдвигает колонки «цифрового дождя» вниз.
 */
export function stepDigitalRainColumns(
  columns: DigitalRainColumn[],
  height: number,
  dtSeconds: number,
): void {
  const safeDt = Math.min(Math.max(dtSeconds, 0), 0.05);
  for (let i = 0; i < columns.length; i += 1) {
    const col = columns[i];
    col.y += col.speedY * safeDt;
    const tailHeight = col.glyphs.length * col.lineHeight;
    if (col.y - tailHeight > height + 20) {
      col.y = -20;
    }
  }
}

/**
 * Слой 4: редкий, очень тихий «цифровой дождь» (прозрачность строго <= 0.12).
 */
export function drawDigitalRain(
  ctx: CanvasRenderingContext2D,
  columns: readonly DigitalRainColumn[],
  palette: CanvasLayerPalette,
  opacity: number,
): void {
  const safeMaxOpacity = clampDigitalRainOpacity(opacity);
  if (safeMaxOpacity <= 0 || columns.length === 0) {
    return;
  }

  ctx.save();
  ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'top';

  for (let i = 0; i < columns.length; i += 1) {
    const col = columns[i];
    const len = col.glyphs.length;
    for (let g = 0; g < len; g += 1) {
      const gy = col.y - g * col.lineHeight;
      if (gy < -20 || gy > ctx.canvas.height) {
        continue;
      }
      const fade = 1 - g / len;
      const alpha = safeMaxOpacity * (0.35 + fade * 0.65);
      ctx.fillStyle = `rgba(${palette.rainRgb}, ${alpha})`;
      ctx.fillText(col.glyphs[g], col.x, gy);
    }
  }

  ctx.restore();
}
