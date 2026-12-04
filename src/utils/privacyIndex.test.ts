import { describe, expect, it } from 'vitest';
import { CHECKLIST_ITEMS } from '@/data/questData';
import type { BrowserInfoSnapshot } from '@/utils/browserInfo';
import type { FingerprintReport } from '@/utils/fingerprint';
import {
  PRIVACY_INDEX_WEIGHTS,
  computeFingerprintPrivacyScore,
  computePrivacyIndex,
} from '@/utils/privacyIndex';
import { generatePrivacyPdfBlob } from '@/utils/pdfReport';

function makeFingerprint(overrides: Partial<FingerprintReport> = {}): FingerprintReport {
  return {
    hash: 'AABBCCDD-11223344',
    uniquenessPercent: 60,
    uniquenessLevel: 'medium',
    detectedFontsCount: 5,
    detectedFontsSample: ['Arial', 'Roboto'],
    canvasSupported: true,
    webglSignatureLabel: 'ANGLE Mock GPU',
    ...overrides,
  };
}

function makeBrowserInfo(
  overrides: Partial<BrowserInfoSnapshot> = {},
): BrowserInfoSnapshot {
  return {
    browserName: 'Google Chrome',
    osName: 'Linux',
    language: 'ru-RU',
    timezone: 'Europe/Moscow',
    screenWidth: 1920,
    screenHeight: 1080,
    pixelRatio: 1,
    deviceKind: 'desktop',
    cpuCores: 8,
    deviceMemoryGb: 8,
    battery: null,
    connectionType: '4g',
    cookiesEnabled: true,
    doNotTrack: 'unspecified',
    webgl: { supported: true, renderer: 'ANGLE Mock GPU', vendor: 'Google' },
    systemTheme: 'dark',
    platform: 'Linux x86_64',
    maxTouchPoints: 0,
    ...overrides,
  };
}

describe('privacyIndex', () => {
  it('имеет веса компонентов, суммирующиеся строго в 1.0', () => {
    const sum =
      PRIVACY_INDEX_WEIGHTS.fingerprint +
      PRIVACY_INDEX_WEIGHTS.quest +
      PRIVACY_INDEX_WEIGHTS.checklist;
    expect(sum).toBeCloseTo(1, 5);
  });

  it('возвращает 0 и базовые рекомендации при отсутствии данных во всех модулях', () => {
    const result = computePrivacyIndex({
      fingerprint: null,
      browserInfo: null,
      questScore: 0,
      questMaxScore: 100,
      questCompleted: false,
      checkedChecklistIds: [],
    });

    expect(result.overallScore).toBe(0);
    expect(result.level).toBe('vulnerable');
    expect(result.completedModulesCount).toBe(0);
    expect(result.recommendations.map((r) => r.id)).toContain('runScanner');
    expect(result.recommendations.map((r) => r.id)).toContain('completeQuest');
  });

  it('учитывает защитные сигналы браузера при расчёте оценки отпечатка', () => {
    const base = computeFingerprintPrivacyScore(
      makeFingerprint({ uniquenessPercent: 50, canvasSupported: true }),
      makeBrowserInfo({ cookiesEnabled: true, doNotTrack: 'unspecified' }),
    );
    const hardened = computeFingerprintPrivacyScore(
      makeFingerprint({ uniquenessPercent: 50, canvasSupported: false }),
      makeBrowserInfo({ cookiesEnabled: false, doNotTrack: 'enabled' }),
    );

    expect(base).toBe(50);
    expect(hardened).toBe(65);
  });

  it('вычисляет взвешенный индекс, уровень protected и итоговые рекомендации при высоких баллах', () => {
    const allIds = CHECKLIST_ITEMS.map((item) => item.id);
    const result = computePrivacyIndex({
      fingerprint: makeFingerprint({ uniquenessPercent: 20, canvasSupported: false }),
      browserInfo: makeBrowserInfo({ cookiesEnabled: false, doNotTrack: 'enabled' }),
      questScore: 90,
      questMaxScore: 100,
      questCompleted: true,
      checkedChecklistIds: allIds,
    });

    // fingerprintScore = min(100, (100 - 20) + 15) = 95 -> 95*0.30 = 28.5
    // questScore = 90 -> 90*0.35 = 31.5
    // checklistScore = 100 -> 100*0.35 = 35
    // overall = round(28.5 + 31.5 + 35) = 95
    expect(result.overallScore).toBe(95);
    expect(result.level).toBe('protected');
    expect(result.completedModulesCount).toBe(3);
    expect(result.breakdown.checklist.score).toBe(100);
    expect(result.recommendations[0]?.id).toBe('maintainHabits');
  });

  it('игнорирует неизвестные id в чек-листе и добавляет рекомендацию при высокой уникальности отпечатка', () => {
    const result = computePrivacyIndex({
      fingerprint: makeFingerprint({ uniquenessPercent: 86 }),
      browserInfo: makeBrowserInfo(),
      questScore: 60,
      questMaxScore: 100,
      questCompleted: true,
      checkedChecklistIds: ['passwordManager', 'unknown_id', 'passwordManager'],
    });

    expect(result.breakdown.checklist.score).toBe(
      Math.round((1 / CHECKLIST_ITEMS.length) * 100),
    );
    expect(result.recommendations.map((r) => r.id)).toContain('reduceFingerprint');
    expect(result.recommendations.map((r) => r.id)).toContain('reviewQuestMistakes');
    expect(result.recommendations.map((r) => r.id)).toContain('checklist_twoFactorAuth');
  });

  it('формирует локальный PDF-отчёт формата application/pdf с заголовком %PDF-1.4', async () => {
    const blob = generatePrivacyPdfBlob({
      brandTitle: 'Цифровой след',
      reportTitle: 'Личный отчёт приватности',
      generatedAtLabel: '2026-11-30',
      privacyGuarantee: 'Локально в браузере',
      overallLabel: 'Индекс приватности',
      overallScore: 78,
      levelLabel: 'Защищённый уровень',
      breakdownHeading: 'Разбивка',
      breakdownRows: [
        {
          label: 'Сканер',
          score: 70,
          weightLabel: '30%',
          statusLabel: 'Выполнено',
        },
      ],
      scannerHeading: 'Параметры',
      scannerLines: ['Chrome / Linux'],
      recommendationsHeading: 'Рекомендации',
      recommendations: [
        {
          priorityLabel: 'Высокий',
          title: 'Включить 2FA',
          body: 'Защитите почту и банк.',
        },
      ],
      footerNote: 'Образовательный отчёт.',
    });

    expect(blob.type).toBe('application/pdf');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('добавляет настраиваемый бонус инструментов в индекс и ограничивает его максимумом конфига', () => {
    const withOneTool = computePrivacyIndex({
      fingerprint: null,
      browserInfo: null,
      questScore: 0,
      questMaxScore: 100,
      questCompleted: false,
      checkedChecklistIds: [],
      completedToolIds: ['exif-cleaner'],
    });
    expect(withOneTool.tools.bonusPoints).toBe(3);
    expect(withOneTool.overallScore).toBe(3);
    expect(withOneTool.tools.completedCount).toBe(1);

    const capped = computePrivacyIndex({
      fingerprint: null,
      browserInfo: null,
      questScore: 0,
      questMaxScore: 100,
      questCompleted: false,
      checkedChecklistIds: [],
      completedToolIds: [
        'exif-cleaner',
        'phishing-link',
        'message-analyzer',
        'password-generator',
        'text-encryption',
        'permissions-audit',
        'pwned-check',
        'unknown-tool',
      ],
    });
    expect(capped.tools.bonusPoints).toBe(15);
    expect(capped.overallScore).toBe(15);
    expect(capped.tools.completedCount).toBe(7);
  });

  it('предлагает раздел /tools при низком индексе и отсутствии пройденных инструментов', () => {
    const result = computePrivacyIndex({
      fingerprint: null,
      browserInfo: null,
      questScore: 0,
      questMaxScore: 100,
      questCompleted: false,
      checkedChecklistIds: [],
      completedToolIds: [],
    });
    expect(result.recommendations.map((r) => r.id)).toContain('usePrivacyTools');
  });
});
