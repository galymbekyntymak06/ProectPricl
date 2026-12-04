import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { GLOBE_NODES, type GlobeNodeConfig } from '@/data/simulatorData';
import type { ThemeMode } from '@/store/useAppStore';
import { latLonToSpherePosition, sampleGlobeArcPoint } from '@/utils/globeGeometry';

export interface DataPathGlobeSceneProps {
  theme: ThemeMode;
  isSoftwareGl: boolean;
  isPaused: boolean;
  activeNodeIds: readonly string[];
  onTogglePause: () => void;
  onContextLost: () => void;
}

type QualityTier = 'high' | 'low';

const GLOBE_RADIUS = 1.65;
const _projVec = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _worldNormal = new THREE.Vector3();

// Предвыделенные массивы для безаллокационного разведения экранных подписей в каждом кадре
const MAX_GLOBE_LABELS = 16;
const _labelX = new Float32Array(MAX_GLOBE_LABELS);
const _labelY = new Float32Array(MAX_GLOBE_LABELS);
const _labelOp = new Float32Array(MAX_GLOBE_LABELS);
const _visibleIndices = new Int32Array(MAX_GLOBE_LABELS);

/** Объёмная дуга передачи данных (TubeGeometry) и движущийся пакет данных от пользователя к серверу */
function DataArcWithPacket({
  startPos,
  endPos,
  colorHex,
  speed,
  phaseOffset,
  isPaused,
  isActive,
  quality,
  theme,
}: {
  startPos: { x: number; y: number; z: number };
  endPos: { x: number; y: number; z: number };
  colorHex: string;
  speed: number;
  phaseOffset: number;
  isPaused: boolean;
  isActive: boolean;
  quality: QualityTier;
  theme: ThemeMode;
}) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef<number>(phaseOffset);

  const tubeGeometry = useMemo(() => {
    const sampleCount = 12;
    const curvePoints: THREE.Vector3[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const p = sampleGlobeArcPoint(startPos, endPos, GLOBE_RADIUS, i / sampleCount);
      curvePoints.push(new THREE.Vector3(p.x, p.y, p.z));
    }
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const tubularSegments = quality === 'high' ? 28 : 16;
    const tubeRadius = isActive ? 0.015 : 0.007;
    return new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, 5, false);
  }, [endPos, isActive, quality, startPos]);

  useEffect(() => {
    return () => {
      tubeGeometry.dispose();
    };
  }, [tubeGeometry]);

  useFrame((_, delta) => {
    if (!pulseRef.current || !isActive) {
      return;
    }
    if (!isPaused) {
      progressRef.current = (progressRef.current + Math.min(delta, 0.1) * speed) % 1;
    }
    const pos = sampleGlobeArcPoint(startPos, endPos, GLOBE_RADIUS, progressRef.current);
    pulseRef.current.position.set(pos.x, pos.y, pos.z);
  });

  const initialPoint = useMemo(
    () => sampleGlobeArcPoint(startPos, endPos, GLOBE_RADIUS, phaseOffset),
    [endPos, phaseOffset, startPos],
  );

  return (
    <group>
      <mesh geometry={tubeGeometry}>
        <meshBasicMaterial
          color={colorHex}
          transparent
          opacity={isActive ? (theme === 'dark' ? 0.85 : 0.92) : 0.16}
        />
      </mesh>
      {isActive && (
        <mesh ref={pulseRef} position={[initialPoint.x, initialPoint.y, initialPoint.z]}>
          <sphereGeometry args={[0.052, 12, 12]} />
          <meshBasicMaterial color={colorHex} />
        </mesh>
      )}
    </group>
  );
}

/** Внутренняя 3D-сцена глобуса, узлов и проекции экранных подписей */
function GlobeRig({
  theme,
  isSoftwareGl,
  isPaused,
  activeNodeIds,
  quality,
  onTogglePause,
  labelRefs,
}: {
  theme: ThemeMode;
  isSoftwareGl: boolean;
  isPaused: boolean;
  activeNodeIds: readonly string[];
  quality: QualityTier;
  onTogglePause: () => void;
  labelRefs: MutableRefObject<Array<HTMLDivElement | null>>;
}) {
  const globeGroupRef = useRef<THREE.Group>(null);
  const nodeMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const invalidate = useThree((state) => state.invalidate);

  const nodePositions = useMemo(() => {
    return GLOBE_NODES.map((node) =>
      latLonToSpherePosition(node.lat, node.lon, GLOBE_RADIUS + 0.03),
    );
  }, []);

  const userPos = nodePositions[0];

  useEffect(() => {
    invalidate();
  }, [activeNodeIds, isPaused, quality, theme, invalidate]);

  useEffect(() => {
    if (!isSoftwareGl || isPaused) {
      return;
    }
    // Плавный контролируемый тик на программном WebGL без перегрузки основного потока
    const timer = window.setInterval(() => {
      invalidate();
    }, 120);
    return () => {
      window.clearInterval(timer);
    };
  }, [isPaused, isSoftwareGl, invalidate]);

  useFrame((state, delta) => {
    const group = globeGroupRef.current;
    if (!group) {
      return;
    }

    if (!isPaused) {
      group.rotation.y += Math.min(delta, 0.1) * 0.18;
    }
    group.updateMatrixWorld();

    const nodeCount = Math.min(GLOBE_NODES.length, MAX_GLOBE_LABELS);
    let visibleCount = 0;

    // 1. Проецируем узлы на экран и скрываем обратную сторону сферы
    for (let i = 0; i < nodeCount; i++) {
      const nodeMesh = nodeMeshRefs.current[i];
      const labelEl = labelRefs.current[i];
      if (!nodeMesh || !labelEl) {
        _labelOp[i] = 0;
        continue;
      }

      const node = GLOBE_NODES[i];
      const isNodeEnabled = node.kind === 'user' || activeNodeIds.includes(node.id);
      if (!isNodeEnabled) {
        _labelOp[i] = 0;
        labelEl.style.opacity = '0';
        continue;
      }

      nodeMesh.getWorldPosition(_projVec);
      _worldNormal.copy(_projVec).normalize();
      _camDir.copy(state.camera.position).sub(_projVec).normalize();
      const facing = _worldNormal.dot(_camDir);

      // Узлы на обратной стороне глобуса плавно скрываются, чтобы не создавать визуальный шум
      if (facing < -0.12) {
        _labelOp[i] = 0;
        labelEl.style.opacity = '0';
        continue;
      }

      _projVec.project(state.camera);
      _labelX[i] = THREE.MathUtils.clamp((_projVec.x * 0.5 + 0.5) * 100, 15, 85);
      _labelY[i] = THREE.MathUtils.clamp((-_projVec.y * 0.5 + 0.5) * 100 - 7, 10, 90);
      _labelOp[i] = THREE.MathUtils.clamp((facing + 0.12) * 1.4, 0.45, 1);
      _visibleIndices[visibleCount++] = i;
    }

    // 2. Сортируем видимые подписи сверху вниз и разводим перекрывающиеся плашки
    for (let a = 1; a < visibleCount; a++) {
      const key = _visibleIndices[a];
      let b = a - 1;
      while (b >= 0 && _labelY[_visibleIndices[b]] > _labelY[key]) {
        _visibleIndices[b + 1] = _visibleIndices[b];
        b--;
      }
      _visibleIndices[b + 1] = key;
    }

    const minDx = 24;
    const minDy = 9.5;
    for (let pass = 0; pass < 2; pass++) {
      for (let a = 0; a < visibleCount; a++) {
        const idxA = _visibleIndices[a];
        for (let b = a + 1; b < visibleCount; b++) {
          const idxB = _visibleIndices[b];
          const dx = _labelX[idxB] - _labelX[idxA];
          const dy = _labelY[idxB] - _labelY[idxA];
          if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
            const pushY = (minDy - Math.abs(dy)) * 0.55;
            _labelY[idxA] = THREE.MathUtils.clamp(_labelY[idxA] - pushY, 9, 91);
            _labelY[idxB] = THREE.MathUtils.clamp(_labelY[idxB] + pushY, 9, 91);
            if (Math.abs(dx) < 12) {
              const dirX = dx >= 0 ? 1 : -1;
              _labelX[idxA] = THREE.MathUtils.clamp(_labelX[idxA] - dirX * 3.5, 15, 85);
              _labelX[idxB] = THREE.MathUtils.clamp(_labelX[idxB] + dirX * 3.5, 15, 85);
            }
          }
        }
      }
    }

    // 3. Применяем итоговые координаты к DOM-элементам
    for (let a = 0; a < visibleCount; a++) {
      const i = _visibleIndices[a];
      const labelEl = labelRefs.current[i];
      if (!labelEl) {
        continue;
      }
      labelEl.style.left = `${_labelX[i].toFixed(2)}%`;
      labelEl.style.top = `${_labelY[i].toFixed(2)}%`;
      labelEl.style.opacity = _labelOp[i].toFixed(2);
    }
  });

  const sphereSegments = quality === 'high' ? 36 : 20;

  return (
    <group
      ref={globeGroupRef}
      rotation={[0.24, -1.85, 0]}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 4) {
          onTogglePause();
        }
      }}
    >
      {/* Основная сфера глобуса */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, sphereSegments, sphereSegments]} />
        <meshStandardMaterial
          color={theme === 'dark' ? '#0c162b' : '#e2e8f0'}
          roughness={0.65}
          metalness={0.2}
          transparent
          opacity={theme === 'dark' ? 0.94 : 0.9}
        />
      </mesh>

      {/* Координатная сетка глобуса */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS + 0.012, 20, 14]} />
        <meshBasicMaterial
          color={theme === 'dark' ? '#22d3ee' : '#0284c7'}
          wireframe
          transparent
          opacity={theme === 'dark' ? 0.2 : 0.26}
        />
      </mesh>

      {/* Внешнее орбитальное кольцо */}
      {quality === 'high' && (
        <mesh rotation={[Math.PI / 2.2, 0.2, 0]}>
          <torusGeometry args={[GLOBE_RADIUS + 0.42, 0.008, 8, 72]} />
          <meshBasicMaterial
            color={theme === 'dark' ? '#a78bfa' : '#7c3aed'}
            transparent
            opacity={0.3}
          />
        </mesh>
      )}

      {/* Узлы серверов и пользователя */}
      {GLOBE_NODES.map((node: GlobeNodeConfig, index: number) => {
        const pos = nodePositions[index];
        const isActive = node.kind === 'user' || activeNodeIds.includes(node.id);
        return (
          <mesh
            key={node.id}
            ref={(el) => {
              nodeMeshRefs.current[index] = el;
            }}
            position={[pos.x, pos.y, pos.z]}
          >
            <sphereGeometry args={[node.kind === 'user' ? 0.078 : 0.06, 14, 14]} />
            <meshStandardMaterial
              color={node.colorHex}
              emissive={node.colorHex}
              emissiveIntensity={isActive ? 1.2 : 0.15}
              transparent
              opacity={isActive ? 1 : 0.35}
            />
          </mesh>
        );
      })}

      {/* Анимированные дуги передачи данных от пользователя к трекерам */}
      {GLOBE_NODES.slice(1).map((node, index) => {
        const destPos = nodePositions[index + 1];
        const isActive = activeNodeIds.includes(node.id);
        return (
          <DataArcWithPacket
            key={node.id}
            startPos={userPos}
            endPos={destPos}
            colorHex={node.colorHex}
            speed={0.32 + index * 0.05}
            phaseOffset={(index * 0.19) % 1}
            isPaused={isPaused}
            isActive={isActive}
            quality={quality}
            theme={theme}
          />
        );
      })}
    </group>
  );
}

/**
 * 3D-глобус передачи данных на React Three Fiber с адаптивным качеством PerformanceMonitor.
 */
export default function DataPathGlobeScene({
  theme,
  isSoftwareGl,
  isPaused,
  activeNodeIds,
  onTogglePause,
  onContextLost,
}: DataPathGlobeSceneProps) {
  const { t } = useTranslation();
  const labelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [quality, setQuality] = useState<QualityTier>(isSoftwareGl ? 'low' : 'high');

  return (
    <div
      className="relative h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)]"
      role="img"
      aria-label={t('simulator.globe.sceneAriaLabel')}
      data-testid="globe-3d-scene"
    >
      <Canvas
        dpr={isSoftwareGl || quality === 'low' ? 1 : [1, 2]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        camera={{ position: [0, 0.65, 4.75], fov: 42 }}
        gl={{
          antialias: !isSoftwareGl && quality === 'high',
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = theme === 'dark' ? 1.12 : 1.0;

          const handleLost = (event: Event) => {
            event.preventDefault();
            onContextLost();
          };
          gl.domElement.addEventListener('webglcontextlost', handleLost, false);
        }}
      >
        <PerformanceMonitor
          onDecline={() => setQuality('low')}
          onIncline={() => {
            if (!isSoftwareGl) {
              setQuality('high');
            }
          }}
        />

        <ambientLight intensity={theme === 'dark' ? 0.45 : 0.85} />
        <hemisphereLight
          args={[
            theme === 'dark' ? '#38bdf8' : '#7dd3fc',
            theme === 'dark' ? '#1e1b4b' : '#cbd5e1',
            theme === 'dark' ? 0.6 : 0.85,
          ]}
        />
        <directionalLight position={[4, 5, 4]} intensity={1.1} color="#e0f2fe" />
        <pointLight position={[-4, -2, 3]} intensity={0.75} color="#a78bfa" />

        <GlobeRig
          theme={theme}
          isSoftwareGl={isSoftwareGl}
          isPaused={isPaused}
          activeNodeIds={activeNodeIds}
          quality={quality}
          onTogglePause={onTogglePause}
          labelRefs={labelRefs}
        />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          enableDamping={!isSoftwareGl}
          dampingFactor={0.08}
        />
      </Canvas>

      {/* Слой подписей узлов поверх 3D-глобуса */}
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
        {GLOBE_NODES.map((node, index) => (
          <div
            key={node.id}
            ref={(el) => {
              labelRefs.current[index] = el;
            }}
            className="scene-label-chip absolute -translate-x-1/2 -translate-y-1/2 rounded-lg bg-[var(--bg-surface)]/95 px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-[var(--text-primary)] transition-opacity duration-150"
            style={{ left: '50%', top: '50%', opacity: 0 }}
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: node.colorHex }}
              />
              <span className="font-mono">{t(node.labelKey)}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
