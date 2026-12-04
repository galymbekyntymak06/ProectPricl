/**
 * Многослойный декоративный фон кибербезопасного интерфейса:
 * мягкое атмосферное свечение, перспективная сетка-чертёж, скан-линии и микрошум.
 * Полностью прозрачен для кликов (pointer-events-none) и скрыт от скринридеров.
 */
export function CyberBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Мягкое атмосферное свечение без резких границ */}
      <div
        className="absolute inset-0 opacity-75 dark:opacity-90"
        style={{
          background:
            'radial-gradient(circle at 76% 24%, var(--accent-cyan-soft) 0%, transparent 46%), radial-gradient(circle at 18% 78%, var(--accent-violet-soft) 0%, transparent 44%)',
        }}
      />

      {/* Перспективная чертёжная сетка в нижней половине экрана */}
      <div className="cyber-grid-plane absolute inset-x-[-20%] top-[36%] bottom-[-18%] opacity-80 dark:opacity-100" />

      {/* Ультралёгкие скан-линии */}
      <div className="cyber-scanlines absolute inset-0 opacity-60 dark:opacity-80" />

      {/* Локальная текстура микрошума без внешних изображений */}
      <div className="cyber-noise absolute inset-0 opacity-[0.025] dark:opacity-[0.035]" />
    </div>
  );
}
