import { useEffect, useRef } from 'react';
import {
  CANVAS_LAYER_PALETTES,
  CANVAS_PHYSICS_CONFIG,
  type BackgroundTheme,
  type BackgroundTone,
} from '@/components/background/config';
import {
  clampDevicePixelRatio,
  clampDigitalRainOpacity,
  computeResponsiveParticleCount,
  createDigitalRainColumns,
  createParticles,
  drawDigitalRain,
  drawParticlesAndNetwork,
  drawPerspectiveFloorGrid,
  stepDigitalRainColumns,
  stepParticles,
  type DataParticle,
  type DigitalRainColumn,
  type GyroOffsetState,
  type PointerForceState,
} from '@/components/background/utils/particles';

export interface CanvasNetworkLayerProps {
  theme: BackgroundTheme;
  tone: BackgroundTone;
  gridOpacity: number;
  particleCount: number;
  networkLinksEnabled: boolean;
  digitalRainOpacity: number;
  animate: boolean;
}

/**
 * Объединённый Canvas 2D для слоёв 2, 3 и 4:
 * перспективная сетка-пол («чертёж»), частицы данных с сетевыми связями и редкий «цифровой дождь».
 * Один <canvas> и единый цикл requestAnimationFrame исключают лишние WebGL-контексты.
 */
export function CanvasNetworkLayer({
  theme,
  tone,
  gridOpacity,
  particleCount,
  networkLinksEnabled,
  digitalRainOpacity,
  animate,
}: CanvasNetworkLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<DataParticle[]>([]);
  const rainColumnsRef = useRef<DigitalRainColumn[]>([]);
  const scrollPhaseRef = useRef(0.25);
  const pointerRef = useRef<PointerForceState>({ active: false, x: 0, y: 0 });
  const gyroRef = useRef<GyroOffsetState>({ active: false, tiltX: 0, tiltY: 0 });
  const sizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  const safeRainOpacity = clampDigitalRainOpacity(digitalRainOpacity);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const palette = CANVAS_LAYER_PALETTES[theme][tone];
    let resizeTimerId: number | null = null;
    let rafId: number | null = null;
    let lastTimestamp = 0;
    let elapsedSeconds = 0;

    const isCoarsePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    const syncCanvasSizeAndEntities = () => {
      const prevWidth = sizeRef.current.width;
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const dpr = clampDevicePixelRatio(window.devicePixelRatio || 1);

      sizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = computeResponsiveParticleCount(particleCount, width);
      if (particlesRef.current.length !== targetCount) {
        particlesRef.current = createParticles(targetCount, width, height);
      }

      if (safeRainOpacity <= 0 || width < 640) {
        rainColumnsRef.current = [];
      } else if (
        rainColumnsRef.current.length === 0 ||
        (prevWidth > 0 && Math.abs(width - prevWidth) > 120)
      ) {
        rainColumnsRef.current = createDigitalRainColumns(width, height, safeRainOpacity);
      }
    };

    const renderFrame = () => {
      const { width, height } = sizeRef.current;
      if (width <= 0 || height <= 0) {
        return;
      }

      ctx.clearRect(0, 0, width, height);
      drawPerspectiveFloorGrid(
        ctx,
        width,
        height,
        scrollPhaseRef.current,
        palette,
        gridOpacity,
      );
      if (safeRainOpacity > 0) {
        drawDigitalRain(ctx, rainColumnsRef.current, palette, safeRainOpacity);
      }
      drawParticlesAndNetwork(ctx, particlesRef.current, palette, networkLinksEnabled);
    };

    syncCanvasSizeAndEntities();
    renderFrame();

    const handleResize = () => {
      if (resizeTimerId !== null) {
        window.clearTimeout(resizeTimerId);
      }
      resizeTimerId = window.setTimeout(() => {
        syncCanvasSizeAndEntities();
        renderFrame();
      }, CANVAS_PHYSICS_CONFIG.resizeDebounceMs);
    };

    window.addEventListener('resize', handleResize, { passive: true });

    const handlePointerMove = (event: PointerEvent) => {
      if (isCoarsePointer || event.pointerType === 'touch') {
        return;
      }
      pointerRef.current.active = true;
      pointerRef.current.x = event.clientX;
      pointerRef.current.y = event.clientY;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (!isCoarsePointer) {
        return;
      }
      const gamma = typeof event.gamma === 'number' ? event.gamma : 0;
      const beta = typeof event.beta === 'number' ? event.beta : 0;
      gyroRef.current.active = true;
      gyroRef.current.tiltX = Math.max(-1, Math.min(1, gamma / 35));
      gyroRef.current.tiltY = Math.max(-1, Math.min(1, (beta - 35) / 35));
    };

    if (animate) {
      if (!isCoarsePointer) {
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        document.addEventListener('mouseleave', handlePointerLeave);
      } else if ('DeviceOrientationEvent' in window) {
        window.addEventListener('deviceorientation', handleDeviceOrientation, {
          passive: true,
        });
      }

      const tick = (timestamp: number) => {
        if (lastTimestamp === 0) {
          lastTimestamp = timestamp;
        }
        const dtSeconds = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
        lastTimestamp = timestamp;
        elapsedSeconds += dtSeconds;

        scrollPhaseRef.current =
          (scrollPhaseRef.current + dtSeconds * CANVAS_PHYSICS_CONFIG.gridScrollSpeed) %
          1;

        const { width, height } = sizeRef.current;
        stepParticles(
          particlesRef.current,
          width,
          height,
          dtSeconds,
          elapsedSeconds,
          pointerRef.current,
          gyroRef.current,
        );
        if (safeRainOpacity > 0 && rainColumnsRef.current.length > 0) {
          stepDigitalRainColumns(rainColumnsRef.current, height, dtSeconds);
        }
        renderFrame();

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      if (resizeTimerId !== null) {
        window.clearTimeout(resizeTimerId);
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      pointerRef.current.active = false;
      gyroRef.current.active = false;
    };
  }, [
    theme,
    tone,
    gridOpacity,
    particleCount,
    networkLinksEnabled,
    safeRainOpacity,
    animate,
  ]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="background-canvas"
      data-grid-opacity={String(gridOpacity)}
      data-particle-target={String(particleCount)}
      data-rain-opacity={String(safeRainOpacity)}
      className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ease-out"
    />
  );
}
