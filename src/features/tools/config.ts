/**
 * Конфигурация раздела /tools: 14 инструментов приватности, категории,
 * правила отображения бейджей и веса влияния на индекс приватности.
 */

export type ToolCategory = 'local' | 'server' | 'materials';

export type ToolProcessingMode = 'browser' | 'consent';

export type ToolId =
  | 'exif-cleaner'
  | 'phishing-link'
  | 'message-analyzer'
  | 'password-generator'
  | 'text-encryption'
  | 'permissions-audit'
  | 'pwned-check'
  | 'headers-check'
  | 'protection-plan'
  | 'deletion-request'
  | 'privacy-guides'
  | 'hacked-wizard'
  | 'parents-mode'
  | 'privacy-comparison';

export type ToolIconKey =
  | 'imageOff'
  | 'link2'
  | 'messageWarning'
  | 'keyRound'
  | 'lock'
  | 'sliders'
  | 'shieldAlert'
  | 'globeLock'
  | 'calendarCheck'
  | 'fileSignature'
  | 'bookOpen'
  | 'lifeBuoy'
  | 'baby'
  | 'scale';

export interface ToolDefinition {
  id: ToolId;
  slug: ToolId;
  route: `/tools/${ToolId}`;
  category: ToolCategory;
  processingMode: ToolProcessingMode;
  requiresConsent: boolean;
  iconKey: ToolIconKey;
  privacyWeight: number;
  checklistLinkId?: string;
  targetStage: '12.2' | '12.3' | '12.4' | '12.5' | '12.6' | '12.7';
}

/**
 * Веса и параметры бонуса инструментов для расчёта общего индекса приватности.
 * Базовые три модуля (fingerprint + quest + checklist) сохраняют сумму весов 1.0,
 * а практическое использование инструментов добавляет до +15 бонусных баллов (итого 0–100).
 */
export const TOOLS_PRIVACY_CONFIG = {
  maxBonusPoints: 15,
  defaultToolWeight: 2,
} as const;

export const TOOLS_CATALOG: readonly ToolDefinition[] = [
  // Группа A. Локальные инструменты (без отправки данных)
  {
    id: 'exif-cleaner',
    slug: 'exif-cleaner',
    route: '/tools/exif-cleaner',
    category: 'local',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'imageOff',
    privacyWeight: 3,
    checklistLinkId: 'socialPrivacy',
    targetStage: '12.2',
  },
  {
    id: 'phishing-link',
    slug: 'phishing-link',
    route: '/tools/phishing-link',
    category: 'local',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'link2',
    privacyWeight: 2,
    targetStage: '12.2',
  },
  {
    id: 'message-analyzer',
    slug: 'message-analyzer',
    route: '/tools/message-analyzer',
    category: 'local',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'messageWarning',
    privacyWeight: 2,
    targetStage: '12.2',
  },
  {
    id: 'password-generator',
    slug: 'password-generator',
    route: '/tools/password-generator',
    category: 'local',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'keyRound',
    privacyWeight: 3,
    checklistLinkId: 'passwordManager',
    targetStage: '12.3',
  },
  {
    id: 'text-encryption',
    slug: 'text-encryption',
    route: '/tools/text-encryption',
    category: 'local',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'lock',
    privacyWeight: 2,
    checklistLinkId: 'backupRecovery',
    targetStage: '12.3',
  },
  {
    id: 'permissions-audit',
    slug: 'permissions-audit',
    route: '/tools/permissions-audit',
    category: 'local',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'sliders',
    privacyWeight: 3,
    checklistLinkId: 'appPermissions',
    targetStage: '12.3',
  },

  // Группа B. С контролируемым обращением к серверу (только по явному согласию)
  {
    id: 'pwned-check',
    slug: 'pwned-check',
    route: '/tools/pwned-check',
    category: 'server',
    processingMode: 'consent',
    requiresConsent: true,
    iconKey: 'shieldAlert',
    privacyWeight: 3,
    checklistLinkId: 'passwordManager',
    targetStage: '12.4',
  },
  {
    id: 'headers-check',
    slug: 'headers-check',
    route: '/tools/headers-check',
    category: 'server',
    processingMode: 'consent',
    requiresConsent: true,
    iconKey: 'globeLock',
    privacyWeight: 2,
    targetStage: '12.5',
  },
  {
    id: 'protection-plan',
    slug: 'protection-plan',
    route: '/tools/protection-plan',
    category: 'server',
    processingMode: 'consent',
    requiresConsent: true,
    iconKey: 'calendarCheck',
    privacyWeight: 3,
    targetStage: '12.6',
  },

  // Группа C. Материалы, конструкторы и чек-листы (работают локально в браузере)
  {
    id: 'deletion-request',
    slug: 'deletion-request',
    route: '/tools/deletion-request',
    category: 'materials',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'fileSignature',
    privacyWeight: 2,
    targetStage: '12.7',
  },
  {
    id: 'privacy-guides',
    slug: 'privacy-guides',
    route: '/tools/privacy-guides',
    category: 'materials',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'bookOpen',
    privacyWeight: 2,
    checklistLinkId: 'socialPrivacy',
    targetStage: '12.7',
  },
  {
    id: 'hacked-wizard',
    slug: 'hacked-wizard',
    route: '/tools/hacked-wizard',
    category: 'materials',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'lifeBuoy',
    privacyWeight: 2,
    checklistLinkId: 'twoFactorAuth',
    targetStage: '12.7',
  },
  {
    id: 'parents-mode',
    slug: 'parents-mode',
    route: '/tools/parents-mode',
    category: 'materials',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'baby',
    privacyWeight: 2,
    targetStage: '12.7',
  },
  {
    id: 'privacy-comparison',
    slug: 'privacy-comparison',
    route: '/tools/privacy-comparison',
    category: 'materials',
    processingMode: 'browser',
    requiresConsent: false,
    iconKey: 'scale',
    privacyWeight: 2,
    checklistLinkId: 'trackerBlocker',
    targetStage: '12.7',
  },
] as const;

export const TOOLS_BY_ID: Record<ToolId, ToolDefinition> = TOOLS_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ToolId, ToolDefinition>,
);

export function createDefaultToolFlags(): Record<ToolId, boolean> {
  return TOOLS_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = true;
      return acc;
    },
    {} as Record<ToolId, boolean>,
  );
}

export function isValidToolId(value: string): value is ToolId {
  return Object.prototype.hasOwnProperty.call(TOOLS_BY_ID, value);
}

export function getToolBySlug(slug: string | undefined): ToolDefinition | null {
  if (!slug) {
    return null;
  }
  const normalized = slug.trim().toLowerCase();
  return isValidToolId(normalized) ? TOOLS_BY_ID[normalized] : null;
}

/**
 * Рассчитывает бонусные баллы (0..TOOLS_PRIVACY_CONFIG.maxBonusPoints) за использование инструментов.
 */
export function computeToolsPrivacyBonus(
  completedToolIds: readonly string[] | undefined,
): number {
  if (!completedToolIds || completedToolIds.length === 0) {
    return 0;
  }
  const uniqueValid = new Set<ToolId>();
  for (const id of completedToolIds) {
    if (isValidToolId(id)) {
      uniqueValid.add(id);
    }
  }
  let rawSum = 0;
  for (const id of uniqueValid) {
    rawSum += TOOLS_BY_ID[id]?.privacyWeight ?? TOOLS_PRIVACY_CONFIG.defaultToolWeight;
  }
  return Math.min(TOOLS_PRIVACY_CONFIG.maxBonusPoints, Math.max(0, rawSum));
}

export interface FilterToolsTextResolver {
  getTitle: (tool: ToolDefinition) => string;
  getDescription: (tool: ToolDefinition) => string;
}

/**
 * Фильтрует каталог инструментов по категории и поисковому запросу без побочных эффектов.
 */
export function filterToolsCatalog(
  tools: readonly ToolDefinition[],
  category: ToolCategory | 'all',
  query: string,
  textResolver: FilterToolsTextResolver,
): ToolDefinition[] {
  const normalizedQuery = query.trim().toLowerCase();
  return tools.filter((tool) => {
    if (category !== 'all' && tool.category !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const title = textResolver.getTitle(tool).toLowerCase();
    const description = textResolver.getDescription(tool).toLowerCase();
    return (
      title.includes(normalizedQuery) ||
      description.includes(normalizedQuery) ||
      tool.slug.includes(normalizedQuery)
    );
  });
}
