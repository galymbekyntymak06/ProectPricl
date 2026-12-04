import { useRef, useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import type { ScannerCardDescriptor } from '@/features/scanner/formatScannerItems';

interface TiltDataCardProps {
  item: ScannerCardDescriptor;
}

/**
 * Карточка параметра браузера с плавным 3D-наклоном при наведении курсора.
 * Содержит значение, объяснение «Зачем это нужно сайтам» и «Чем это опасно».
 */
export function TiltDataCard({ item }: TiltDataCardProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = usePrefersReducedMotion();
  const cardRef = useRef<HTMLElement | null>(null);
  const [tilt, setTilt] = useState<{ rotateX: number; rotateY: number }>({
    rotateX: 0,
    rotateY: 0,
  });

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !cardRef.current) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const xRatio = (event.clientX - rect.left) / rect.width - 0.5;
    const yRatio = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-yRatio * 8).toFixed(2)),
      rotateY: Number((xRatio * 8).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    if (tilt.rotateX !== 0 || tilt.rotateY !== 0) {
      setTilt({ rotateX: 0, rotateY: 0 });
    }
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      data-testid={`scanner-card-${item.id}`}
      className="glass-panel flex flex-col justify-between rounded-2xl p-5 transition-transform duration-150 ease-out"
      style={
        prefersReducedMotion
          ? undefined
          : {
              transform: `perspective(900px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
              willChange: 'transform',
            }
      }
    >
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-secondary)]">
          {item.title}
        </h3>
        <p
          className={`mt-2 font-mono text-base font-medium [overflow-wrap:anywhere] ${
            item.isUnavailable ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
          }`}
        >
          {item.value}
        </p>
      </div>

      <div className="mt-5 space-y-3 border-t border-[var(--border-subtle)] pt-4 text-xs leading-relaxed">
        <div>
          <p className="font-semibold text-[var(--accent-cyan)]">
            {t('scanner.whySitesNeed')}
          </p>
          <p className="mt-0.5 text-[var(--text-secondary)]">{item.whySitesNeed}</p>
        </div>

        <div>
          <p className="font-semibold text-[var(--accent-violet)]">
            {t('scanner.privacyRisk')}
          </p>
          <p className="mt-0.5 text-[var(--text-secondary)]">{item.privacyRisk}</p>
        </div>
      </div>
    </article>
  );
}
