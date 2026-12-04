import { useTranslation } from 'react-i18next';

/**
 * Небольшой помощник для подписей интерактивных инструментов: русский и английский текст
 * задаются рядом в компоненте. Длинные справочные материалы (инструкции, раздел о Казахстане)
 * пока доступны только на русском.
 */
export function useLocalText() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? i18n.language ?? 'ru';
  const isEn = language.startsWith('en');
  const tx = (ru: string, en: string): string => (isEn ? en : ru);
  return { isEn, tx };
}
