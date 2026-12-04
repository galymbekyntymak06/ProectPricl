import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowRight, Lock } from 'lucide-react';
import { CyberButton, StatusBadge } from '@/components/ui';
import { ORBIT_PACKETS } from '@/data/navigation';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { HeroVisualization } from '@/scenes/HeroVisualization';

/** Главная страница проекта с 3D-сценой цифрового двойника и переходом к сканеру */
export function HomePage() {
  const { t } = useTranslation();
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-[var(--space-10)] px-[var(--space-4)] py-[var(--space-10)] sm:px-[var(--space-6)] sm:py-14 lg:min-h-[calc(100vh-8.5rem)] lg:grid-cols-12 lg:gap-[var(--space-12)] lg:px-[var(--space-8)] lg:py-[var(--space-16)]">
        <motion.div
          className="lg:col-span-6"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          <StatusBadge
            tone="green"
            icon={<Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            className="mb-[var(--space-5)]"
          >
            {t('hero.eyebrow')}
          </StatusBadge>

          <h1
            className="max-w-2xl text-[length:var(--font-size-display)] leading-[1.1] font-bold tracking-tight text-[var(--text-primary)]"
            style={{ textWrap: 'balance' }}
          >
            {t('hero.title')}
          </h1>

          <p className="mt-[var(--space-5)] max-w-xl text-[length:var(--font-size-base)] leading-relaxed text-[var(--text-secondary)] sm:text-[length:var(--font-size-lg)]">
            {t('hero.description')}
          </p>

          <div className="mt-[var(--space-8)] flex flex-wrap items-center gap-[var(--space-4)]">
            <CyberButton
              to="/scanner"
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {t('hero.cta')}
            </CyberButton>
          </div>

          <p className="mt-[var(--space-4)] text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
            {t('hero.secondaryNote')}
          </p>

          {/* Короткий обзор 4 типов орбитальных данных под основным действием */}
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            {ORBIT_PACKETS.map((packet) => (
              <div key={packet.id} className="space-y-1">
                <dt className="flex items-center gap-2 font-mono text-xs font-semibold text-[var(--text-primary)]">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: packet.colorHex }}
                    aria-hidden="true"
                  />
                  <span>{t(packet.labelKey)}</span>
                </dt>
                <dd className="text-xs leading-snug text-[var(--text-secondary)]">
                  {t(packet.hintKey)}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>

        <motion.div
          className="lg:col-span-6"
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <HeroVisualization />
        </motion.div>
      </div>
    </section>
  );
}
