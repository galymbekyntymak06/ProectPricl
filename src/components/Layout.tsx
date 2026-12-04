import { Suspense, lazy, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { BackgroundStaticFallback } from '@/components/background';

const LazyBackgroundScene = lazy(() =>
  import('@/components/background/BackgroundScene').then((m) => ({
    default: m.BackgroundScene,
  })),
);

interface LayoutProps {
  children: ReactNode;
}

/** Базовый семантический каркас страниц: фоновая HUD-подложка, пропуск к контенту, шапка, основная область и подвал */
export function Layout({ children }: LayoutProps) {
  const { t } = useTranslation();

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Suspense fallback={<BackgroundStaticFallback />}>
        <LazyBackgroundScene />
      </Suspense>

      <div className="relative z-10 flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--cta-bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--cta-text)]"
        >
          {t('app.skipToContent')}
        </a>

        <Header />
        <OfflineIndicator />

        <main id="main-content" className="flex-1">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
