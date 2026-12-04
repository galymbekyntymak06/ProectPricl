import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { ORBIT_PACKETS, type OrbitPacketConfig } from '@/data/navigation';
import type { ThemeMode } from '@/store/useAppStore';
import {
  computeOrbitPosition,
  generateDigitalTwinParticles,
} from '@/utils/digitalTwinGeometry';

interface DigitalTwinSceneProps {
  theme: ThemeMode;
  isSoftwareGl: boolean;
  onContextLost: () => void;
}

// Предварительно выделенный вектор для проецирования координат без аллокаций в цикле рендера
const _projVec = new THREE.Vector3();

/** Создаёт процедурную текстуру мягкой светящейся частицы без внешних файлов */
function createParticleGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.82)');
    gradient.addColorStop(0.72, 'rgba(255, 255, 255, 0.2)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Частичный силуэт цифрового двойника */
function ParticleTwinBody({ theme }: { theme: ThemeMode }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, spriteTexture } = useMemo(() => {
    const buffer = generateDigitalTwinParticles(2600, 202611, theme);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(buffer.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(buffer.colors, 3));
    return {
      geometry: geo,
      spriteTexture: createParticleGlowTexture(),
    };
  }, [theme]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      spriteTexture.dispose();
    };
  }, [geometry, spriteTexture]);

  useFrame((state, delta) => {
    const points = pointsRef.current;
    if (!points) {
      return;
    }
    points.rotation.y += Math.min(delta, 0.1) * 0.24;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.4) * 0.018;
    points.scale.setScalar(pulse);
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={theme === 'dark' ? 0.062 : 0.085}
        map={spriteTexture}
        vertexColors
        transparent
        opacity={theme === 'dark' ? 0.92 : 0.94}
        depthWrite={false}
        blending={theme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending}
        sizeAttenuation
      />
    </points>
  );
}

/** Орбитальный светящийся пакет данных */
function OrbitingPacket({
  packet,
  theme,
  groupRef,
}: {
  packet: OrbitPacketConfig;
  theme: ThemeMode;
  groupRef: (node: THREE.Group | null) => void;
}) {
  const localGroupRef = useRef<THREE.Group | null>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const angleRef = useRef<number>(packet.initialAngle);

  const ringGeometry = useMemo(() => {
    return new THREE.TorusGeometry(packet.orbitRadius, 0.008, 8, 72);
  }, [packet.orbitRadius]);

  useEffect(() => {
    return () => {
      ringGeometry.dispose();
    };
  }, [ringGeometry]);

  useFrame((_, delta) => {
    const clampedDelta = Math.min(delta, 0.1);
    angleRef.current += clampedDelta * packet.orbitSpeed;

    const pos = computeOrbitPosition({
      radius: packet.orbitRadius,
      angle: angleRef.current,
      tiltX: packet.tiltX,
      tiltZ: packet.tiltZ,
      yOffset: packet.yOffset,
    });

    if (localGroupRef.current) {
      localGroupRef.current.position.set(pos.x, pos.y, pos.z);
    }

    if (coreMeshRef.current) {
      coreMeshRef.current.rotation.y += clampedDelta * 1.1;
      coreMeshRef.current.rotation.x += clampedDelta * 0.7;
    }
  });

  const initialPos = useMemo(
    () =>
      computeOrbitPosition({
        radius: packet.orbitRadius,
        angle: packet.initialAngle,
        tiltX: packet.tiltX,
        tiltZ: packet.tiltZ,
        yOffset: packet.yOffset,
      }),
    [packet],
  );

  return (
    <group>
      {/* Наклонная орбитальная траектория */}
      <mesh
        geometry={ringGeometry}
        position={[0, packet.yOffset, 0]}
        rotation={[Math.PI / 2 + packet.tiltX, 0, packet.tiltZ]}
      >
        <meshBasicMaterial
          color={packet.colorHex}
          transparent
          opacity={theme === 'dark' ? 0.22 : 0.34}
        />
      </mesh>

      {/* Пакет данных: светящееся ядро + ореол */}
      <group
        ref={(node) => {
          localGroupRef.current = node;
          groupRef(node);
        }}
        position={[initialPos.x, initialPos.y, initialPos.z]}
      >
        <mesh ref={coreMeshRef}>
          <octahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial
            color={packet.colorHex}
            emissive={packet.colorHex}
            emissiveIntensity={theme === 'dark' ? 2.0 : 0.9}
            roughness={0.22}
            metalness={0.3}
          />
        </mesh>

        <mesh rotation={[Math.PI / 4, 0, Math.PI / 4]}>
          <torusGeometry args={[0.17, 0.012, 8, 32]} />
          <meshBasicMaterial
            color={packet.colorHex}
            transparent
            opacity={theme === 'dark' ? 0.78 : 0.9}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Контроллер параллакса от положения курсора и проецирования подписей пакетов */
function SceneRig({
  theme,
  isSoftwareGl,
  labelRefs,
}: {
  theme: ThemeMode;
  isSoftwareGl: boolean;
  labelRefs: MutableRefObject<Array<HTMLDivElement | null>>;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const packetNodesRef = useRef<Array<THREE.Group | null>>([]);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (!isSoftwareGl) {
      return;
    }
    // Для программного WebGL ограничиваем частоту кадров, чтобы не блокировать поток браузера
    const timer = window.setInterval(() => {
      invalidate();
    }, 110);
    return () => {
      window.clearInterval(timer);
    };
  }, [isSoftwareGl, invalidate]);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) {
      return;
    }
    const targetRotY = state.pointer.x * 0.22;
    const targetRotX = -state.pointer.y * 0.13;
    rig.rotation.y = THREE.MathUtils.damp(rig.rotation.y, targetRotY, 3.5, delta);
    rig.rotation.x = THREE.MathUtils.damp(rig.rotation.x, targetRotX, 3.5, delta);
    rig.updateMatrixWorld();

    // Проецируем 3D-позиции пакетов в экранные координаты DOM-подписей
    for (let i = 0; i < ORBIT_PACKETS.length; i++) {
      const node = packetNodesRef.current[i];
      const labelEl = labelRefs.current[i];
      if (!node || !labelEl) {
        continue;
      }
      node.getWorldPosition(_projVec);
      _projVec.project(state.camera);

      const pctX = THREE.MathUtils.clamp((_projVec.x * 0.5 + 0.5) * 100, 14, 86);
      const pctY = THREE.MathUtils.clamp((-_projVec.y * 0.5 + 0.5) * 100 - 7, 10, 90);
      const depthAlpha = THREE.MathUtils.clamp(1.15 - _projVec.z * 0.35, 0.72, 1);

      labelEl.style.left = `${pctX.toFixed(2)}%`;
      labelEl.style.top = `${pctY.toFixed(2)}%`;
      labelEl.style.opacity = depthAlpha.toFixed(2);
    }
  });

  return (
    <group ref={rigRef} position={[0, -0.06, 0]}>
      <ParticleTwinBody theme={theme} />
      {ORBIT_PACKETS.map((packet, index) => (
        <OrbitingPacket
          key={packet.id}
          packet={packet}
          theme={theme}
          groupRef={(node) => {
            packetNodesRef.current[index] = node;
          }}
        />
      ))}
    </group>
  );
}

/** Основная 3D-сцена цифрового двойника на React Three Fiber */
export default function DigitalTwinScene({
  theme,
  isSoftwareGl,
  onContextLost,
}: DigitalTwinSceneProps) {
  const { t } = useTranslation();
  const labelRefs = useRef<Array<HTMLDivElement | null>>([]);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      role="img"
      aria-label={t('hero.sceneAriaLabel')}
      data-testid="digital-twin-3d"
    >
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 2]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        camera={{ position: [0, 0.18, 6.2], fov: 42 }}
        gl={{
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = theme === 'dark' ? 1.15 : 1.0;

          const handleLost = (event: Event) => {
            event.preventDefault();
            onContextLost();
          };
          gl.domElement.addEventListener('webglcontextlost', handleLost, false);
        }}
      >
        <ambientLight intensity={theme === 'dark' ? 0.35 : 0.75} />
        <hemisphereLight
          args={[
            theme === 'dark' ? '#38bdf8' : '#7dd3fc',
            theme === 'dark' ? '#1e1b4b' : '#cbd5e1',
            theme === 'dark' ? 0.65 : 0.9,
          ]}
        />
        <directionalLight position={[4, 5, 4]} intensity={1.1} color="#e0f2fe" />
        <pointLight position={[-3, -2, 3]} intensity={0.8} color="#a78bfa" />

        <SceneRig theme={theme} isSoftwareGl={isSoftwareGl} labelRefs={labelRefs} />

        {!isSoftwareGl && (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={theme === 'dark' ? 0.5 : 0.22}
              luminanceThreshold={0.45}
              luminanceSmoothing={0.35}
              mipmapBlur
            />
          </EffectComposer>
        )}
      </Canvas>

      {/* Слой экранных подписей орбитальных пакетов поверх 3D-холста */}
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
        {ORBIT_PACKETS.map((packet, index) => (
          <div
            key={packet.id}
            ref={(el) => {
              labelRefs.current[index] = el;
            }}
            className="scene-label-chip absolute -translate-x-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[var(--text-primary)]"
            style={{ left: '50%', top: '50%' }}
          >
            <span className="flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: packet.colorHex }}
              />
              <span className="font-mono text-[11px] font-medium">
                {t(packet.labelKey)}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
