export interface TwinParticleBuffer {
  positions: Float32Array;
  colors: Float32Array;
  count: number;
}

export interface OrbitPosition {
  x: number;
  y: number;
  z: number;
}

/** Простой детерминированный генератор псевдослучайных чисел (Mulberry32) */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Линейная интерполяция двух RGB-цветов (в диапазоне 0..1) */
function lerpRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const DARK_CYAN_RGB: readonly [number, number, number] = [0.13, 0.83, 0.93];
const DARK_VIOLET_RGB: readonly [number, number, number] = [0.65, 0.55, 0.98];
const DARK_GREEN_RGB: readonly [number, number, number] = [0.2, 0.83, 0.6];

const LIGHT_CYAN_RGB: readonly [number, number, number] = [0.03, 0.48, 0.62];
const LIGHT_VIOLET_RGB: readonly [number, number, number] = [0.38, 0.22, 0.78];
const LIGHT_GREEN_RGB: readonly [number, number, number] = [0.03, 0.52, 0.38];

/**
 * Генерирует буферы координат и цветов для 3D-силуэта «цифрового двойника»
 * (голова, шея, плечи, корпус и внешняя аура данных).
 */
export function generateDigitalTwinParticles(
  totalCount = 2600,
  seed = 202611,
  tone: 'dark' | 'light' = 'dark',
): TwinParticleBuffer {
  const safeCount = Math.max(120, Math.floor(totalCount));
  const positions = new Float32Array(safeCount * 3);
  const colors = new Float32Array(safeCount * 3);
  const rand = createSeededRandom(seed);

  const c1 = tone === 'dark' ? DARK_CYAN_RGB : LIGHT_CYAN_RGB;
  const c2 = tone === 'dark' ? DARK_VIOLET_RGB : LIGHT_VIOLET_RGB;
  const c3 = tone === 'dark' ? DARK_GREEN_RGB : LIGHT_GREEN_RGB;

  for (let i = 0; i < safeCount; i++) {
    const ratio = i / safeCount;
    let x = 0;
    let y = 0;
    let z = 0;
    let colorT = 0;

    if (ratio < 0.24) {
      // Голова: слегка вытянутый по вертикали эллипсоид
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 0.36 + (rand() - 0.5) * 0.05;
      x = r * Math.sin(phi) * Math.cos(theta) * 0.88;
      y = 0.92 + r * Math.cos(phi) * 1.12;
      z = r * Math.sin(phi) * Math.sin(theta) * 0.92;
      colorT = 0.15 + rand() * 0.25;
    } else if (ratio < 0.31) {
      // Шея: цилиндрический переход
      const theta = rand() * Math.PI * 2;
      const h = rand();
      const r = 0.14 + (rand() - 0.5) * 0.03;
      x = Math.cos(theta) * r;
      y = 0.38 + h * 0.22;
      z = Math.sin(theta) * r * 0.9;
      colorT = 0.35 + rand() * 0.2;
    } else if (ratio < 0.82) {
      // Плечи и торс: анатомический контур (сужение к талии, расширение к плечам)
      const h = rand(); // 0 = низ торса, 1 = верх плеч
      const theta = rand() * Math.PI * 2;
      const shoulderProfile =
        h > 0.72
          ? 0.62 * Math.sin(((1 - h) / 0.28) * (Math.PI / 2)) + 0.22
          : 0.34 + h * 0.34;
      const depthProfile = 0.24 + Math.sin(h * Math.PI) * 0.08;
      const shellJitter = 0.86 + rand() * 0.18;

      x = Math.cos(theta) * shoulderProfile * shellJitter;
      y = -0.78 + h * 1.18;
      z = Math.sin(theta) * depthProfile * shellJitter;
      colorT = 0.3 + h * 0.5;
    } else {
      // Внешнее облако цифрового следа вокруг фигуры
      const theta = rand() * Math.PI * 2;
      const yPos = -0.95 + rand() * 2.35;
      const radius = 0.88 + rand() * 0.62;
      x = Math.cos(theta) * radius;
      y = yPos;
      z = Math.sin(theta) * radius;
      colorT = 0.75 + rand() * 0.25;
    }

    const offset = i * 3;
    positions[offset] = x;
    positions[offset + 1] = y;
    positions[offset + 2] = z;

    const rgb =
      colorT < 0.5 ? lerpRgb(c1, c2, colorT * 2) : lerpRgb(c2, c3, (colorT - 0.5) * 2);

    colors[offset] = rgb[0];
    colors[offset + 1] = rgb[1];
    colors[offset + 2] = rgb[2];
  }

  return { positions, colors, count: safeCount };
}

/**
 * Вычисляет 3D-координаты орбитального пакета данных в заданный момент времени.
 */
export function computeOrbitPosition(params: {
  radius: number;
  angle: number;
  tiltX: number;
  tiltZ: number;
  yOffset: number;
}): OrbitPosition {
  const { radius, angle, tiltX, tiltZ, yOffset } = params;
  // Базовая точка в плоскости XZ
  const baseX = Math.cos(angle) * radius;
  const baseZ = Math.sin(angle) * radius;

  // Поворот вокруг оси X (наклон орбиты)
  const cosX = Math.cos(tiltX);
  const sinX = Math.sin(tiltX);
  const y1 = -baseZ * sinX;
  const z1 = baseZ * cosX;

  // Поворот вокруг оси Z
  const cosZ = Math.cos(tiltZ);
  const sinZ = Math.sin(tiltZ);
  const x2 = baseX * cosZ - y1 * sinZ;
  const y2 = baseX * sinZ + y1 * cosZ;

  return {
    x: x2,
    y: y2 + yOffset,
    z: z1,
  };
}
