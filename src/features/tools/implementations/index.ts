import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ToolId } from '@/features/tools/config';

/**
 * Реестр интерактивных реализаций инструментов. Каждый модуль грузится лениво,
 * чтобы страница одного инструмента не тянула код остальных.
 */
export const TOOL_IMPLEMENTATIONS: Record<ToolId, LazyExoticComponent<ComponentType>> = {
  'exif-cleaner': lazy(() =>
    import('./ExifCleanerTool').then((m) => ({ default: m.ExifCleanerTool })),
  ),
  'phishing-link': lazy(() =>
    import('./PhishingLinkTool').then((m) => ({ default: m.PhishingLinkTool })),
  ),
  'message-analyzer': lazy(() =>
    import('./MessageAnalyzerTool').then((m) => ({ default: m.MessageAnalyzerTool })),
  ),
  'password-generator': lazy(() =>
    import('./PasswordGeneratorTool').then((m) => ({ default: m.PasswordGeneratorTool })),
  ),
  'text-encryption': lazy(() =>
    import('./TextEncryptionTool').then((m) => ({ default: m.TextEncryptionTool })),
  ),
  'permissions-audit': lazy(() =>
    import('./PermissionsAuditTool').then((m) => ({ default: m.PermissionsAuditTool })),
  ),
  'pwned-check': lazy(() =>
    import('./PwnedCheckTool').then((m) => ({ default: m.PwnedCheckTool })),
  ),
  'headers-check': lazy(() =>
    import('./HeadersCheckTool').then((m) => ({ default: m.HeadersCheckTool })),
  ),
  'protection-plan': lazy(() =>
    import('./ProtectionPlanTool').then((m) => ({ default: m.ProtectionPlanTool })),
  ),
  'deletion-request': lazy(() =>
    import('./DeletionRequestTool').then((m) => ({ default: m.DeletionRequestTool })),
  ),
  'privacy-guides': lazy(() =>
    import('./PrivacyGuidesTool').then((m) => ({ default: m.PrivacyGuidesTool })),
  ),
  'hacked-wizard': lazy(() =>
    import('./HackedWizardTool').then((m) => ({ default: m.HackedWizardTool })),
  ),
  'parents-mode': lazy(() =>
    import('./ParentsModeTool').then((m) => ({ default: m.ParentsModeTool })),
  ),
  'privacy-comparison': lazy(() =>
    import('./PrivacyComparisonTool').then((m) => ({ default: m.PrivacyComparisonTool })),
  ),
};
