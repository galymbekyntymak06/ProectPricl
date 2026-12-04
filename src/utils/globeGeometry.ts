export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Преобразует географические координаты (широта/долгота в градусах) в точку на сфере радиуса radius.
 */
export function latLonToSpherePosition(
  latDeg: number,
  lonDeg: number,
  radius: number,
): Point3D {
  const phi = ((90 - latDeg) * Math.PI) / 180;
  const theta = ((lonDeg + 180) * Math.PI) / 180;

  return {
    x: -radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

/**
 * Вычисляет точку на приподнятой дуге (квадратичная кривая Безье) между двумя узлами на сфере.
 */
export function sampleGlobeArcPoint(
  start: Point3D,
  end: Point3D,
  radius: number,
  t: number,
  arcLift = 0.48,
): Point3D {
  const midX = (start.x + end.x) * 0.5;
  const midY = (start.y + end.y) * 0.5;
  const midZ = (start.z + end.z) * 0.5;
  const midLen = Math.hypot(midX, midY, midZ) || 1;
  const dist = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
  const peakRadius = radius + arcLift * Math.min(1.4, dist / (radius * 1.4));

  const ctrlX = (midX / midLen) * peakRadius;
  const ctrlY = (midY / midLen) * peakRadius;
  const ctrlZ = (midZ / midLen) * peakRadius;

  const inv = 1 - t;
  return {
    x: inv * inv * start.x + 2 * inv * t * ctrlX + t * t * end.x,
    y: inv * inv * start.y + 2 * inv * t * ctrlY + t * t * end.y,
    z: inv * inv * start.z + 2 * inv * t * ctrlZ + t * t * end.z,
  };
}

/**
 * Строит плоский массив координат Float32Array для линии дуги между двумя узлами глобуса.
 */
export function buildGlobeArcVertices(
  start: Point3D,
  end: Point3D,
  radius: number,
  segments = 32,
): Float32Array {
  const vertices = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = sampleGlobeArcPoint(start, end, radius, t);
    vertices[i * 3] = p.x;
    vertices[i * 3 + 1] = p.y;
    vertices[i * 3 + 2] = p.z;
  }
  return vertices;
}
