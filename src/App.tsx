import { Suspense, lazy, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { HomePage } from '@/pages/HomePage';
import { StubPage } from '@/pages/StubPage';
import {
  applyAnimationsToDocument,
  applyLanguageToDocument,
  applyThemeToDocument,
  useAppStore,
} from '@/store/useAppStore';
import { hasSessionHint, useAuthStore } from '@/store/useAuthStore';

// Разделение кода по маршрутам (Code Splitting) для быстрой загрузки первого экрана
const ScannerPage = lazy(() =>
  import('@/pages/ScannerPage').then((m) => ({ default: m.ScannerPage })),
);
const SimulatorPage = lazy(() =>
  import('@/pages/SimulatorPage').then((m) => ({ default: m.SimulatorPage })),
);
const QuestPage = lazy(() =>
  import('@/pages/QuestPage').then((m) => ({ default: m.QuestPage })),
);
const ReportPage = lazy(() =>
  import('@/pages/ReportPage').then((m) => ({ default: m.ReportPage })),
);
const RightsPage = lazy(() =>
  import('@/pages/RightsPage').then((m) => ({ default: m.RightsPage })),
);
const SourcesPage = lazy(() =>
  import('@/pages/SourcesPage').then((m) => ({ default: m.SourcesPage })),
);
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })),
);
const ModeratorPage = lazy(() =>
  import('@/pages/ModeratorPage').then((m) => ({ default: m.ModeratorPage })),
);
const ToolsHubPage = lazy(() =>
  import('@/pages/ToolsHubPage').then((m) => ({ default: m.ToolsHubPage })),
);
const KazakhstanPage = lazy(() =>
  import('@/pages/KazakhstanPage').then((m) => ({ default: m.KazakhstanPage })),
);
const ToolDetailPage = lazy(() =>
  import('@/pages/ToolDetailPage').then((m) => ({ default: m.ToolDetailPage })),
);

function RouteLoadingFallback() {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[45vh] max-w-7xl items-center justify-center px-4 py-12"
    >
      <div className="glass-panel rounded-xl px-5 py-3 text-sm font-medium text-[var(--text-secondary)]">
        {t('app.loadingRoute')}
      </div>
    </div>
  );
}

/** Корневой компонент приложения с маршрутизацией, lazy-разделением и синхронизацией темы/языка */
export default function App() {
  const theme = useAppStore((s) => s.theme);
  const language = useAppStore((s) => s.language);
  const animationsEnabled = useAppStore((s) => s.animationsEnabled);
  const ensureSessionChecked = useAuthStore((s) => s.ensureSessionChecked);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    applyLanguageToDocument(language);
  }, [language]);

  useEffect(() => {
    applyAnimationsToDocument(animationsEnabled);
  }, [animationsEnabled]);

  useEffect(() => {
    // Тихо восстанавливаем access JWT из httpOnly cookie только если в текущей вкладке уже был вход
    if (hasSessionHint()) {
      void ensureSessionChecked();
    }
  }, [ensureSessionChecked]);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Layout>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/scanner" element={<ScannerPage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/tools" element={<ToolsHubPage />} />
            <Route path="/tools/:toolSlug" element={<ToolDetailPage />} />
            <Route path="/quest" element={<QuestPage />} />
            <Route path="/kz" element={<KazakhstanPage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/rights" element={<RightsPage />} />
            <Route path="/sources" element={<SourcesPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/moderator"
              element={
                <ProtectedRoute requiredPermission="content:write">
                  <ModeratorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin" requiredPermission="stats:read">
                  <AdminPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<StubPage pageKey="notFound" />} />
          </Routes>
        </Suspense>
      </Layout>
    </BrowserRouter>
  );
}
