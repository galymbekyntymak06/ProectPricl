import { describe, expect, it } from 'vitest';
import {
  clampDevicePixelRatio,
  clampDigitalRainOpacity,
  computeResponsiveParticleCount,
  createDigitalRainColumns,
  createParticles,
  stepDigitalRainColumns,
  stepParticles,
} from '@/components/background/utils/particles';

describe('particles utilities — шаг 11.2 и 11.3', () => {
  it('ограничивает devicePixelRatio диапазоном [1, 2]', () => {
    expect(clampDevicePixelRatio(0)).toBe(1);
    expect(clampDevicePixelRatio(1)).toBe(1);
    expect(clampDevicePixelRatio(1.5)).toBe(1.5);
    expect(clampDevicePixelRatio(3)).toBe(2);
    expect(clampDevicePixelRatio(Number.NaN)).toBe(1);
  });

  it('адаптивно масштабирует количество частиц по ширине экрана', () => {
    expect(computeResponsiveParticleCount(0, 1440)).toBe(0);
    expect(computeResponsiveParticleCount(132, 1440)).toBe(132);
    expect(computeResponsiveParticleCount(132, 900)).toBeLessThan(132);
    expect(computeResponsiveParticleCount(132, 390)).toBeLessThan(90);
    expect(computeResponsiveParticleCount(132, 390)).toBeGreaterThanOrEqual(16);
  });

  it('перемещает частицы вверх и отталкивает от курсора мыши', () => {
    const [particle] = createParticles(1, 1000, 800, () => 0.5);
    const startY = particle.y;

    stepParticles(
      [particle],
      1000,
      800,
      0.04,
      1,
      { active: false, x: 0, y: 0 },
      { active: false, tiltX: 0, tiltY: 0 },
    );

    expect(particle.y).toBeLessThan(startY);

    // Проверка отталкивания при близком курсоре слева
    const nearParticle = createParticles(1, 1000, 800, () => 0.5)[0];
    nearParticle.x = 200;
    nearParticle.y = 300;
    nearParticle.baseVx = 0;

    stepParticles(
      [nearParticle],
      1000,
      800,
      0.04,
      0,
      { active: true, x: 160, y: 300 },
      { active: false, tiltX: 0, tiltY: 0 },
    );

    expect(nearParticle.x).toBeGreaterThan(200);
  });

  it('учитывает наклон гироскопа на мобильных устройствах', () => {
    const [particle] = createParticles(1, 1000, 800, () => 0.5);
    particle.baseVx = 0;
    particle.x = 400;

    stepParticles(
      [particle],
      1000,
      800,
      0.04,
      0,
      { active: false, x: 0, y: 0 },
      { active: true, tiltX: 1, tiltY: 0 },
    );

    expect(particle.x).toBeGreaterThan(400);
  });

  it('ограничивает прозрачность цифрового дождя до 0.12 и плавно сдвигает колонки', () => {
    expect(clampDigitalRainOpacity(0.5)).toBe(0.12);
    expect(clampDigitalRainOpacity(0.08)).toBe(0.08);
    expect(clampDigitalRainOpacity(-1)).toBe(0);

    expect(createDigitalRainColumns(500, 800, 0.1, () => 0.5)).toHaveLength(0);
    const cols = createDigitalRainColumns(1440, 900, 0.1, () => 0.5);
    expect(cols.length).toBeGreaterThan(0);
    expect(cols.length).toBeLessThanOrEqual(15);

    const startY = cols[0].y;
    stepDigitalRainColumns(cols, 900, 0.04);
    expect(cols[0].y).toBeGreaterThan(startY);
  });
});
