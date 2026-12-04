import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  RotateCcw,
  Shield,
} from 'lucide-react';
import { QUEST_QUESTIONS, type QuestOptionId } from '@/data/questData';
import { evaluateQuestAnswers } from '@/features/quest/questEngine';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useQuestStore } from '@/store/useQuestStore';

/**
 * Интерактивный квест из 15 жизненных ситуаций «Безопасный ли ты пользователь?».
 * Результат и выбранные ответы сохраняются в Zustand-хранилище.
 */
export function PrivacyQuestQuiz() {
  const { t } = useTranslation();
  const prefersReducedMotion = usePrefersReducedMotion();
  const quizSectionRef = useRef<HTMLElement>(null);
  const prevCompletedRef = useRef(false);

  const currentStep = useQuestStore((s) => s.currentStep);
  const answers = useQuestStore((s) => s.answers);
  const isCompleted = useQuestStore((s) => s.isCompleted);
  const selectAnswer = useQuestStore((s) => s.selectAnswer);
  const goToNextStep = useQuestStore((s) => s.goToNextStep);
  const goToPrevStep = useQuestStore((s) => s.goToPrevStep);
  const resetQuest = useQuestStore((s) => s.resetQuest);

  useEffect(() => {
    if (isCompleted && !prevCompletedRef.current) {
      quizSectionRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
    prevCompletedRef.current = isCompleted;
  }, [isCompleted, prefersReducedMotion]);

  const evaluation = evaluateQuestAnswers(answers);
  const question = QUEST_QUESTIONS[currentStep] ?? QUEST_QUESTIONS[0];
  const selectedOptionId = answers[question.id];
  const selectedOption = question.options.find((opt) => opt.id === selectedOptionId);

  const progressPercent = isCompleted
    ? 100
    : Math.round(
        ((currentStep + (selectedOption ? 1 : 0)) / QUEST_QUESTIONS.length) * 100,
      );

  const levelColor =
    evaluation.level === 'protected'
      ? 'var(--accent-green)'
      : evaluation.level === 'cautious'
        ? 'var(--accent-cyan)'
        : 'var(--accent-violet)';

  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    event.preventDefault();
    const nextIndex =
      event.key === 'ArrowDown'
        ? (index + 1) % question.options.length
        : (index - 1 + question.options.length) % question.options.length;
    const target =
      event.currentTarget.parentElement?.querySelectorAll('button')[nextIndex];
    target?.focus();
  };

  return (
    <section
      ref={quizSectionRef}
      id="privacy-quest-section"
      className="glass-panel scroll-mt-24 rounded-2xl p-6 sm:p-8"
      aria-labelledby="quest-quiz-heading"
      data-testid="privacy-quest-quiz"
    >
      {/* Шапка квеста со счётчиком и прогресс-баром */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Shield
              className="h-5 w-5 shrink-0 text-[var(--accent-cyan)]"
              aria-hidden="true"
            />
            <h2
              id="quest-quiz-heading"
              className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
            >
              {t('quest.quiz.heading')}
            </h2>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t('quest.quiz.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-[var(--text-muted)]">
              {t('quest.quiz.currentScoreLabel')}
            </p>
            <p
              className="font-mono text-lg font-bold text-[var(--accent-cyan)] tabular-nums"
              data-testid="quest-live-score"
            >
              {evaluation.score} / {evaluation.maxScore}
            </p>
          </div>

          {evaluation.answeredCount > 0 && (
            <button
              type="button"
              onClick={resetQuest}
              data-testid="quest-reset-button"
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold whitespace-nowrap text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('quest.quiz.restartButton')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Полоса прогресса прохождения всех ситуаций */}
      <div className="mt-5">
        <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
          <span data-testid="quest-step-counter">
            {isCompleted
              ? t('quest.quiz.completedCounter', { total: QUEST_QUESTIONS.length })
              : t('quest.quiz.stepCounter', {
                  current: currentStep + 1,
                  total: QUEST_QUESTIONS.length,
                })}
          </span>
          <span className="font-mono tabular-nums">{progressPercent}%</span>
        </div>

        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-elevated)]"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t('quest.quiz.progressLabel')}
        >
          <motion.div
            className="h-full rounded-full bg-[var(--accent-cyan)]"
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {isCompleted ? (
          <motion.div
            key="quest-summary"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 space-y-6"
            data-testid="quest-result-summary"
          >
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    style={{ color: levelColor }}
                  >
                    <Award className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      {t('quest.quiz.resultLevelLabel')}
                    </p>
                    <h3
                      className="text-2xl font-bold"
                      style={{ color: levelColor }}
                      data-testid="quest-result-level"
                    >
                      {t(`quest.levels.${evaluation.level}.title`)}
                    </h3>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-[var(--text-muted)]">
                    {t('quest.quiz.finalScoreLabel')}
                  </p>
                  <p
                    className="font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums"
                    data-testid="quest-final-score"
                  >
                    {evaluation.score} / {evaluation.maxScore}
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(`quest.levels.${evaluation.level}.summary`)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[var(--text-muted)]">
                {t('quest.quiz.savedToReportHint')}
              </p>

              <button
                type="button"
                onClick={resetQuest}
                data-testid="quest-play-again-button"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--cta-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('quest.quiz.restartButton')}</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={question.id}
            initial={prefersReducedMotion ? false : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, x: -14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 space-y-6"
          >
            <div>
              <p className="font-mono text-xs font-semibold text-[var(--accent-violet)]">
                {t(question.topicKey)}
              </p>
              <h3 className="mt-1.5 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                {t(question.titleKey)}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t(question.scenarioKey)}
              </p>
            </div>

            {/* 3 варианта ответа с управлением с клавиатуры */}
            <div
              className="space-y-3"
              role="radiogroup"
              aria-label={t(question.titleKey)}
            >
              {question.options.map((option, index) => {
                const isSelected = selectedOptionId === option.id;
                const toneBorder = isSelected
                  ? option.points === 10
                    ? 'border-[var(--accent-green)] bg-[var(--accent-green-soft)]'
                    : option.points === 5
                      ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]'
                      : 'border-[#fb923c] bg-[var(--bg-canvas-elevated)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] hover:bg-[var(--bg-glass-hover)]';

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => selectAnswer(question.id, option.id as QuestOptionId)}
                    onKeyDown={(event) => handleOptionKeyDown(event, index)}
                    data-testid={`quest-option-${option.id}`}
                    className={`flex w-full cursor-pointer items-start justify-between gap-4 rounded-xl border p-3.5 text-left transition-colors ${toneBorder}`}
                  >
                    <span className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                          isSelected
                            ? 'border-current text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {option.id.toUpperCase()}
                      </span>
                      <span className="text-sm leading-relaxed font-medium text-[var(--text-primary)]">
                        {t(option.labelKey)}
                      </span>
                    </span>

                    {isSelected && (
                      <span className="shrink-0 font-mono text-xs font-bold text-[var(--text-primary)]">
                        +{option.points}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Разбор ситуации сразу после ответа */}
            <AnimatePresence>
              {selectedOption && (
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  role="status"
                  aria-live="polite"
                  data-testid="quest-answer-explanation"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas-elevated)] p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-cyan)]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('quest.quiz.explanationHeading')}</span>
                    </span>
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {t('quest.quiz.pointsEarned', { points: selectedOption.points })}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {t(selectedOption.explanationKey)}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Навигация между вопросами */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
              <button
                type="button"
                onClick={goToPrevStep}
                disabled={currentStep === 0}
                data-testid="quest-prev-button"
                className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('quest.quiz.prevButton')}</span>
              </button>

              <button
                type="button"
                onClick={goToNextStep}
                disabled={!selectedOption}
                data-testid="quest-next-button"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--cta-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--cta-text)] transition-colors hover:bg-[var(--cta-bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>
                  {currentStep + 1 >= QUEST_QUESTIONS.length
                    ? t('quest.quiz.finishButton')
                    : t('quest.quiz.nextButton')}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
