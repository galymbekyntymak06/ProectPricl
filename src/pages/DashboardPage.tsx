import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Download,
  FileBarChart2,
  FileEdit,
  KeyRound,
  LogOut,
  Printer,
  RefreshCw,
  ScanLine,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { Can } from '@/components/Can';
import { PrintableReportModal } from '@/components/PrintableReportModal';
import { CyberButton, HudPanel, StatusBadge } from '@/components/ui';
import { CHECKLIST_ITEMS } from '@/data/questData';
import { DashboardChartsGrid } from '@/features/dashboard/DashboardChartsGrid';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/store/useAuthStore';
import { useQuestStore } from '@/store/useQuestStore';
import { useScannerStore } from '@/store/useScannerStore';
import { useToolsStore } from '@/store/useToolsStore';
import {
  ApiClientError,
  apiChangePassword,
  apiDeleteMe,
  apiGetMe,
  apiUpdateMe,
} from '@/utils/authApi';
import {
  downloadBlobFile,
  generatePrivacyPdfBlob,
  type PdfReportContent,
} from '@/utils/pdfReport';
import { downloadPrintableHtmlReport, triggerBrowserPrint } from '@/utils/printReport';
import { checkUserPermission } from '@/utils/permissions';
import { classifyOverallLevel, computePrivacyIndex } from '@/utils/privacyIndex';
import {
  apiCreateResult,
  apiDeleteResult,
  apiListResults,
  type CloudQuizResult,
  type CloudResultItem,
} from '@/utils/resultsApi';

function isPasswordValid(pw: string): boolean {
  if (pw.length < 8) {
    return false;
  }
  if (pw.length >= 12) {
    return true;
  }
  return /[A-Za-zА-Яа-яЁё]/.test(pw) && /\d/.test(pw);
}

/**
 * Личный кабинет пользователя (/dashboard, шаг 10.3):
 * - актуальный профиль и права из GET /me + редактирование имени (PATCH /me)
 * - смена собственного пароля (POST /auth/change-password)
 * - 4 графика динамики индекса приватности и квеста
 * - история отчётов, сохранение локального снимка, печать и PDF только своего отчёта
 * - удаление отдельной записи или всех своих облачных данных (DELETE /me)
 */
export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language.startsWith('en') ? 'en' : 'ru';

  const { user, permissions } = usePermissions();
  const accessToken = useAuthStore((s) => s.accessToken);
  const applySession = useAuthStore((s) => s.applySession);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const logout = useAuthStore((s) => s.logout);

  const browserInfo = useScannerStore((s) => s.browserInfo);
  const fingerprint = useScannerStore((s) => s.fingerprint);
  const questScore = useQuestStore((s) => s.score);
  const questMaxScore = useQuestStore((s) => s.maxScore);
  const questCompleted = useQuestStore((s) => s.isCompleted);
  const questLevel = useQuestStore((s) => s.level);
  const checkedChecklistIds = useQuestStore((s) => s.checkedChecklistIds);
  const completedToolIds = useToolsStore((s) => s.completedToolIds);

  const localReport = useMemo(
    () =>
      computePrivacyIndex({
        fingerprint,
        browserInfo,
        questScore,
        questMaxScore,
        questCompleted,
        checkedChecklistIds,
        totalChecklistCount: CHECKLIST_ITEMS.length,
        completedToolIds,
      }),
    [
      fingerprint,
      browserInfo,
      questScore,
      questMaxScore,
      questCompleted,
      checkedChecklistIds,
      completedToolIds,
    ],
  );

  const [items, setItems] = useState<CloudResultItem[]>([]);
  const [quizResults, setQuizResults] = useState<CloudQuizResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [displayNameInput, setDisplayNameInput] = useState(user?.display_name ?? '');
  const [savingName, setSavingName] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [printPreviewItem, setPrintPreviewItem] = useState<CloudResultItem | null>(null);
  const [printBlockedInIframe, setPrintBlockedInIframe] = useState(false);
  const [pendingAutoPrint, setPendingAutoPrint] = useState(false);

  const loadDashboardData = useCallback(async () => {
    if (!accessToken) {
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const me = await apiGetMe(accessToken);
      useAuthStore.getState().setUser(me);
      setDisplayNameInput(me.display_name ?? '');

      if (checkUserPermission(me, 'results:read_own')) {
        const res = await apiListResults(accessToken);
        setItems(res.items);
        setQuizResults(res.quiz_results);
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        setLoadError(error.message);
      } else {
        setLoadError(t('dashboard.errors.loadFailed'));
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken, t]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const formatDateTime = (iso: string | null | undefined) => {
    if (!iso) {
      return '—';
    }
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
      return '—';
    }
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ru-RU', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(parsed);
  };

  const buildPdfContentForItem = (item: CloudResultItem): PdfReportContent => {
    const overallLevel = classifyOverallLevel(item.privacy_index);
    const details = item.details ?? {};
    const fpScore =
      typeof details.fingerprintScore === 'number' ? details.fingerprintScore : 0;
    const qScore =
      typeof details.questScore === 'number'
        ? details.questScore
        : (item.quiz_result?.score ?? 0);
    const cScore =
      typeof details.checklistScore === 'number' ? details.checklistScore : 0;

    return {
      brandTitle: t('app.brand'),
      reportTitle: `${t('report.title')} (#${item.id})`,
      generatedAtLabel: `${t('report.pdf.generatedAt')}: ${formatDateTime(item.created_at)}`,
      privacyGuarantee: t('dashboard.exportOwnerNote', { email: user?.email ?? '' }),
      overallLabel: t('report.indexLabel'),
      overallScore: item.privacy_index,
      levelLabel: t(`report.levels.${overallLevel}.title`),
      breakdownHeading: t('report.breakdown.heading'),
      breakdownRows: [
        {
          label: t('report.breakdown.fingerprint.title'),
          score: fpScore,
          weightLabel: `${t('report.weightLabel')} 30%`,
          statusLabel:
            fpScore > 0 ? t('report.status.ready') : t('report.status.pending'),
        },
        {
          label: t('report.breakdown.quest.title'),
          score: qScore,
          weightLabel: `${t('report.weightLabel')} 35%`,
          statusLabel: item.quiz_result
            ? `${item.quiz_result.score}/100`
            : t('report.status.pending'),
        },
        {
          label: t('report.breakdown.checklist.title'),
          score: cScore,
          weightLabel: `${t('report.weightLabel')} 35%`,
          statusLabel:
            typeof details.checklistDone === 'number'
              ? `${details.checklistDone}/${CHECKLIST_ITEMS.length}`
              : `${cScore}%`,
        },
      ],
      scannerHeading: t('report.pdf.scannerSummaryHeading'),
      scannerLines: [
        `${t('dashboard.history.recordId', { id: item.id })}`,
        `${t('dashboard.profile.emailLabel')}: ${user?.email ?? ''}`,
      ],
      recommendationsHeading: t('report.recommendations.heading'),
      recommendations: [
        {
          priorityLabel: t('report.recommendations.priority.low'),
          title: t(`report.levels.${overallLevel}.title`),
          body: t(`report.levels.${overallLevel}.summary`),
        },
      ],
      footerNote: t(`report.levels.${overallLevel}.summary`),
    };
  };

  const handleDownloadOwnPdf = (item: CloudResultItem) => {
    const blob = generatePrivacyPdfBlob(buildPdfContentForItem(item));
    const dateStamp =
      item.created_at.slice(0, 10) || new Date().toISOString().slice(0, 10);
    downloadBlobFile(blob, `my-privacy-report-${item.id}-${dateStamp}.pdf`);
  };

  const handlePrintOwnItem = (item: CloudResultItem) => {
    setPrintPreviewItem(item);
    setPendingAutoPrint(true);
  };

  useEffect(() => {
    if (!printPreviewItem || !pendingAutoPrint) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      setPendingAutoPrint(false);
      const result = triggerBrowserPrint();
      setPrintBlockedInIframe(!result.nativeDialogOpened);
    });
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [printPreviewItem, pendingAutoPrint]);

  const handleSaveSnapshot = async () => {
    if (!accessToken) {
      return;
    }
    setSavingSnapshot(true);
    setActionMessage(null);
    setLoadError(null);
    try {
      const created = await apiCreateResult(accessToken, {
        privacy_index: localReport.overallScore,
        score: localReport.breakdown.quest.score,
        level: questLevel,
        details: {
          fingerprintScore: localReport.breakdown.fingerprint.score,
          questScore: localReport.breakdown.quest.score,
          checklistScore: localReport.breakdown.checklist.score,
          uniquenessPercent: fingerprint?.uniquenessPercent ?? undefined,
          checklistDone: checkedChecklistIds.length,
          checklistTotal: CHECKLIST_ITEMS.length,
          source: 'dashboard-sync',
        },
      });
      setItems((prev) => [created, ...prev]);
      if (created.quiz_result) {
        setQuizResults((prev) => [created.quiz_result!, ...prev]);
      }
      setActionMessage(t('dashboard.actions.snapshotSaved'));
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : t('dashboard.errors.saveFailed'),
      );
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleUpdateDisplayName = async (event: FormEvent) => {
    event.preventDefault();
    if (!accessToken) {
      return;
    }
    setSavingName(true);
    setActionMessage(null);
    try {
      const updated = await apiUpdateMe(accessToken, displayNameInput.trim() || null);
      setUser(updated);
      setActionMessage(t('dashboard.profile.nameSaved'));
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : t('dashboard.errors.loadFailed'),
      );
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordChange = async (event: FormEvent) => {
    event.preventDefault();
    if (!accessToken) {
      return;
    }
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword.trim() || !newPassword.trim()) {
      setPasswordError(t('auth.errors.emptyFields'));
      return;
    }
    if (!isPasswordValid(newPassword)) {
      setPasswordError(t('auth.errors.weakPassword'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('auth.errors.passwordMismatch'));
      return;
    }

    setChangingPassword(true);
    try {
      const freshSession = await apiChangePassword(
        accessToken,
        currentPassword,
        newPassword,
      );
      applySession(freshSession);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(t('dashboard.security.passwordChanged'));
    } catch (error) {
      setPasswordError(
        error instanceof ApiClientError ? error.message : t('auth.errors.unexpected'),
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeleteReport = async (resultId: number) => {
    if (!accessToken) {
      return;
    }
    try {
      await apiDeleteResult(accessToken, resultId);
      setItems((prev) => prev.filter((item) => item.id !== resultId));
      setConfirmDeleteId(null);
      setActionMessage(t('dashboard.history.deletedNotice'));
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : t('dashboard.errors.deleteFailed'),
      );
    }
  };

  const handleDeleteAllMyData = async () => {
    if (!accessToken) {
      return;
    }
    setDeletingAccount(true);
    try {
      await apiDeleteMe(accessToken);
      clearSession(null);
      navigate('/', { replace: true });
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : t('dashboard.errors.deleteFailed'),
      );
      setDeletingAccount(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <section
        className={`mx-auto max-w-7xl space-y-[var(--space-6)] px-[var(--space-4)] py-[var(--space-10)] sm:px-[var(--space-6)] ${printPreviewItem ? 'print:hidden' : ''}`}
      >
        {/* Шапка личного кабинета */}
        <div className="flex flex-wrap items-start justify-between gap-[var(--space-4)]">
          <div className="space-y-[var(--space-2)]">
            <StatusBadge
              tone="cyan"
              icon={<UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            >
              {user?.role ? t(`rbac.roles.${user.role}`) : t('dashboardShell.roleBadge')}
            </StatusBadge>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t('dashboardShell.title')}
            </h1>
            <p className="text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
              {t('dashboardShell.signedInAs', { email: user?.email ?? '' })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <Can permission="content:write">
              <CyberButton
                to="/moderator"
                variant="secondary"
                leftIcon={<FileEdit className="h-4 w-4" aria-hidden="true" />}
              >
                {t('nav.moderator')}
              </CyberButton>
            </Can>
            <Can permission="stats:read">
              <CyberButton
                to="/admin"
                variant="secondary"
                leftIcon={<Shield className="h-4 w-4" aria-hidden="true" />}
              >
                {t('nav.admin')}
              </CyberButton>
            </Can>
            <CyberButton
              variant="secondary"
              onClick={() => void loadDashboardData()}
              disabled={loading}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              {t('dashboard.actions.refresh')}
            </CyberButton>
            <CyberButton
              variant="ghost"
              onClick={() => void handleLogout()}
              leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
            >
              {t('auth.logoutButton')}
            </CyberButton>
          </div>
        </div>

        {loadError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--accent-red-border)] bg-[var(--accent-red-soft)] p-[var(--space-4)] text-sm text-[var(--text-primary)]"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-red)]"
              aria-hidden="true"
            />
            <span>{loadError}</span>
          </div>
        ) : null}

        {actionMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--accent-green-border)] bg-[var(--accent-green-soft)] p-[var(--space-3)] text-sm text-[var(--text-primary)]"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[var(--accent-green)]"
              aria-hidden="true"
            />
            <span>{actionMessage}</span>
          </div>
        ) : null}

        {/* Карточка профиля, прав и синхронизации текущего снимка */}
        <div className="grid grid-cols-1 gap-[var(--space-6)] lg:grid-cols-12">
          <div className="lg:col-span-7">
            <HudPanel accent="cyan" padding="lg">
              <div className="space-y-[var(--space-4)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                    {t('dashboard.profile.heading')}
                  </h2>
                  <span className="text-xs text-[var(--text-muted)]">
                    {t('dashboard.profile.lastLogin')}:{' '}
                    {formatDateTime(user?.last_login_at)}
                  </span>
                </div>

                <form
                  onSubmit={(e) => void handleUpdateDisplayName(e)}
                  className="flex flex-wrap items-end gap-[var(--space-3)]"
                >
                  <div className="min-w-[220px] flex-1 space-y-1.5">
                    <label
                      htmlFor="dashboard-display-name"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {t('dashboard.profile.displayNameLabel')}
                    </label>
                    <input
                      id="dashboard-display-name"
                      type="text"
                      maxLength={120}
                      value={displayNameInput}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      placeholder={t('dashboard.profile.displayNamePlaceholder')}
                      className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                    />
                  </div>
                  <CyberButton type="submit" variant="secondary" disabled={savingName}>
                    {savingName
                      ? t('dashboard.profile.savingName')
                      : t('dashboard.profile.saveName')}
                  </CyberButton>
                </form>

                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-[var(--space-3)]">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <ShieldCheck
                      className="h-4 w-4 text-[var(--accent-cyan)]"
                      aria-hidden="true"
                    />
                    <span>
                      {t('rbac.grantedPermissionsLabel', { count: permissions.length })}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {permissions.map((perm) => (
                      <code
                        key={perm}
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                      >
                        {perm}
                      </code>
                    ))}
                  </div>
                </div>

                {/* Смена собственного пароля (RBAC: profile:change_password) */}
                <Can permission="profile:change_password">
                  <div className="border-t border-[var(--border-subtle)] pt-[var(--space-4)]">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordForm((prev) => !prev);
                        setPasswordError(null);
                        setPasswordSuccess(null);
                      }}
                      className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[var(--accent-cyan)] hover:underline"
                    >
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                      <span>{t('dashboard.security.toggleChangePassword')}</span>
                    </button>

                    {showPasswordForm ? (
                      <form
                        onSubmit={(e) => void handlePasswordChange(e)}
                        className="mt-4 space-y-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-[var(--space-4)]"
                        noValidate
                      >
                        {passwordError ? (
                          <p
                            role="alert"
                            className="text-xs font-medium text-[var(--accent-red)]"
                          >
                            {passwordError}
                          </p>
                        ) : null}
                        {passwordSuccess ? (
                          <p
                            role="status"
                            className="text-xs font-medium text-[var(--accent-green)]"
                          >
                            {passwordSuccess}
                          </p>
                        ) : null}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label
                              htmlFor="current-pw"
                              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                            >
                              {t('dashboard.security.currentPassword')}
                            </label>
                            <input
                              id="current-pw"
                              type="password"
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                              className="min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="new-pw"
                              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                            >
                              {t('dashboard.security.newPassword')}
                            </label>
                            <input
                              id="new-pw"
                              type="password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              className="min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="confirm-new-pw"
                              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                            >
                              {t('dashboard.security.confirmNewPassword')}
                            </label>
                            <input
                              id="confirm-new-pw"
                              type="password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              className="min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                            />
                          </div>
                        </div>
                        <CyberButton type="submit" size="sm" disabled={changingPassword}>
                          {changingPassword
                            ? t('dashboard.security.submitting')
                            : t('dashboard.security.submit')}
                        </CyberButton>
                      </form>
                    ) : null}
                  </div>
                </Can>
              </div>
            </HudPanel>
          </div>

          {/* Текущий снимок браузера и сохранение в облако */}
          <div className="lg:col-span-5">
            <HudPanel accent="green" padding="lg">
              <div className="space-y-[var(--space-4)]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                    {t('dashboard.sync.heading')}
                  </h2>
                  <span
                    className="text-2xl font-bold text-[var(--accent-green)]"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {localReport.overallScore}/100
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t('dashboard.sync.consentNote')}
                </p>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-2.5">
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {t('nav.scanner')}
                    </p>
                    <p
                      className="mt-0.5 text-sm font-bold text-[var(--text-primary)]"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {localReport.breakdown.fingerprint.score}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-2.5">
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {t('nav.quest')}
                    </p>
                    <p
                      className="mt-0.5 text-sm font-bold text-[var(--text-primary)]"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {localReport.breakdown.quest.score}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-2.5">
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {t('dashboard.sync.checklistShort')}
                    </p>
                    <p
                      className="mt-0.5 text-sm font-bold text-[var(--text-primary)]"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {localReport.breakdown.checklist.score}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Can permission="results:write_own">
                    <CyberButton
                      variant="primary"
                      onClick={() => void handleSaveSnapshot()}
                      disabled={savingSnapshot}
                      leftIcon={<CloudUpload className="h-4 w-4" aria-hidden="true" />}
                    >
                      {savingSnapshot
                        ? t('dashboard.sync.saving')
                        : t('dashboard.sync.saveButton')}
                    </CyberButton>
                  </Can>
                  <CyberButton
                    to="/scanner"
                    variant="secondary"
                    leftIcon={<ScanLine className="h-4 w-4" aria-hidden="true" />}
                  >
                    {t('pages.goToScanner')}
                  </CyberButton>
                  <Can permission="report:export_own">
                    <CyberButton
                      to="/report"
                      variant="ghost"
                      leftIcon={<FileBarChart2 className="h-4 w-4" aria-hidden="true" />}
                    >
                      {t('nav.report')}
                    </CyberButton>
                  </Can>
                </div>
              </div>
            </HudPanel>
          </div>
        </div>

        {/* 4 графика динамики */}
        <Can permission="results:read_own">
          <div className="space-y-[var(--space-3)]">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              {t('dashboard.charts.sectionHeading')}
            </h2>
            <DashboardChartsGrid
              items={items}
              quizResults={quizResults}
              localBreakdown={localReport.breakdown}
            />
          </div>
        </Can>

        {/* История сохранённых отчётов и персональный экспорт (PDF / Печать) */}
        <Can permission="results:read_own">
          <HudPanel accent="cyan" padding="lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {t('dashboard.history.heading')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t('dashboard.history.subtitle', { count: items.length })}
                </p>
              </div>
            </div>

            {items.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--text-secondary)]">
                {t('dashboard.history.empty')}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {items.map((item) => {
                  const overallLevel = classifyOverallLevel(item.privacy_index);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="text-base font-bold text-[var(--text-primary)]"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {item.privacy_index}/100
                          </span>
                          <StatusBadge
                            tone={
                              overallLevel === 'protected'
                                ? 'green'
                                : overallLevel === 'moderate'
                                  ? 'cyan'
                                  : 'amber'
                            }
                          >
                            {t(`report.levels.${overallLevel}.title`)}
                          </StatusBadge>
                          {item.quiz_result ? (
                            <span className="text-xs text-[var(--text-secondary)]">
                              {t('nav.quest')}: {item.quiz_result.score}/100
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {t('dashboard.history.recordId', { id: item.id })} ·{' '}
                          {formatDateTime(item.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Can permission="report:export_own">
                          <button
                            type="button"
                            onClick={() => handleDownloadOwnPdf(item)}
                            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-accent)]"
                          >
                            <Download
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintOwnItem(item)}
                            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-accent)]"
                          >
                            <Printer
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{t('dashboard.history.printShort')}</span>
                          </button>
                        </Can>

                        <Can permission="results:delete_own">
                          {confirmDeleteId === item.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeleteReport(item.id)}
                                className="inline-flex min-h-10 items-center rounded-lg bg-[var(--cta-danger-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--cta-danger-text)]"
                              >
                                {t('dashboard.actions.confirm')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
                              >
                                {t('dashboard.actions.cancel')}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={t('dashboard.history.deleteItemAria', {
                                id: item.id,
                              })}
                              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[var(--accent-red-border)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-red)] transition-colors hover:bg-[var(--accent-red-soft)]"
                            >
                              <Trash2
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{t('dashboard.actions.delete')}</span>
                            </button>
                          )}
                        </Can>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </HudPanel>
        </Can>

        {/* Опасная зона: полное удаление своих данных (GDPR / 152-ФЗ) */}
        <Can permission="results:delete_own">
          <HudPanel accent="red" padding="md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {t('dashboard.dangerZone.heading')}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {t('dashboard.dangerZone.description')}
                </p>
              </div>

              {confirmDeleteAccount ? (
                <div className="flex flex-wrap items-center gap-2">
                  <CyberButton
                    variant="danger"
                    disabled={deletingAccount}
                    onClick={() => void handleDeleteAllMyData()}
                  >
                    {deletingAccount
                      ? t('dashboard.dangerZone.deleting')
                      : t('dashboard.dangerZone.confirmButton')}
                  </CyberButton>
                  <CyberButton
                    variant="ghost"
                    onClick={() => setConfirmDeleteAccount(false)}
                  >
                    {t('dashboard.actions.cancel')}
                  </CyberButton>
                </div>
              ) : (
                <CyberButton
                  variant="danger"
                  onClick={() => setConfirmDeleteAccount(true)}
                  leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                >
                  {t('dashboard.dangerZone.openConfirm')}
                </CyberButton>
              )}
            </div>
          </HudPanel>
        </Can>
      </section>

      <PrintableReportModal
        isOpen={printPreviewItem !== null}
        content={printPreviewItem ? buildPdfContentForItem(printPreviewItem) : null}
        blockedByIframe={printBlockedInIframe}
        onClose={() => {
          setPendingAutoPrint(false);
          setPrintPreviewItem(null);
        }}
        onRetryPrint={() => triggerBrowserPrint()}
        onDownloadPdf={() => {
          if (printPreviewItem) {
            handleDownloadOwnPdf(printPreviewItem);
          }
        }}
        onDownloadHtml={() => {
          if (printPreviewItem) {
            downloadPrintableHtmlReport(
              buildPdfContentForItem(printPreviewItem),
              t('report.printPreview.printNow'),
              `my-privacy-report-${printPreviewItem.id}.html`,
              lang,
            );
          }
        }}
      />
    </>
  );
}
