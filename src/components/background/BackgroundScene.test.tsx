import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import '@/i18n';
import { DisplaySettingsControls } from '@/components/DisplaySettingsControls';
import { BackgroundScene } from '@/components/background/BackgroundScene';
import {
  BACKGROUND_PALETTES,
  resolveBackgroundMode,
  resolveBackgroundTone,
} from '@/components/background/config';
import {
  ANIMATIONS_STORAGE_KEY,
  BG_INTENSITY_STORAGE_KEY,
  useAppStore,
} from '@/store/useAppStore';
import { CHECKLIST_ITEMS } from '@/data/questData';
import { useQuestStore } from '@/store/useQuestStore';
import { useScannerStore } from '@/store/useScannerStore';

const ORIGINAL_MATCH_MEDIA = window.matchMedia;
const ORIGINAL_RAF = window.requestAnimationFrame;
const ORIGINAL_CANCEL_RAF = window.cancelAnimationFrame;

function mockReducedMotion(matches: boolean): void {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? matches : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function RouteSwitcher() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate('/login')}>
      switch-to-login
    </button>
  );
}

afterEach(() => {
  cleanup();
  window.matchMedia = ORIGINAL_MATCH_MEDIA;
  window.requestAnimationFrame = ORIGINAL_RAF;
  window.cancelAnimationFrame = ORIGINAL_CANCEL_RAF;
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  useAppStore.getState().setTheme('dark');
  useAppStore.getState().setAnimationsEnabled(true);
  useAppStore.getState().resetBackgroundIntensityAuto();
  window.localStorage.removeItem(ANIMATIONS_STORAGE_KEY);
  window.localStorage.removeItem(BG_INTENSITY_STORAGE_KEY);
  useScannerStore.getState().resetScan();
  useQuestStore.getState().resetQuest();
  useQuestStore.getState().resetChecklist();
});

describe('BackgroundScene — шаги 11.1–11.4', () => {
  it('выбирает режим фона в зависимости от маршрута', () => {
    expect(resolveBackgroundMode('/')).toBe('rich');
    expect(resolveBackgroundMode('/scanner')).toBe('stream');
    expect(resolveBackgroundMode('/simulator')).toBe('stream');
    expect(resolveBackgroundMode('/quest')).toBe('calm');
    expect(resolveBackgroundMode('/report')).toBe('minimal');
    expect(resolveBackgroundMode('/dashboard')).toBe('minimal');
    expect(resolveBackgroundMode('/admin')).toBe('minimal');
    expect(resolveBackgroundMode('/login')).toBe('minimal');
    expect(resolveBackgroundMode('/rights')).toBe('minimal');
    expect(resolveBackgroundMode('/sources')).toBe('minimal');
  });

  it('подбирает контекстный оттенок по индексу приватности (cyan / green / amber)', () => {
    expect(resolveBackgroundTone(0, false)).toBe('cyan');
    expect(resolveBackgroundTone(58, true)).toBe('cyan');
    expect(resolveBackgroundTone(82, true)).toBe('green');
    expect(resolveBackgroundTone(25, true)).toBe('amber');
  });

  it('рендерит контейнер с aria-hidden, pointer-events-none, fixed и print:hidden', () => {
    mockReducedMotion(false);
    render(
      <MemoryRouter initialEntries={['/']}>
        <BackgroundScene />
      </MemoryRouter>,
    );

    const container = screen.getByTestId('background-scene');
    expect(container).toHaveAttribute('aria-hidden', 'true');
    expect(container).toHaveClass('fixed', 'pointer-events-none', 'print:hidden');
    expect(container).toHaveAttribute('data-background-mode', 'rich');
    expect(container).toHaveAttribute('data-background-tone', 'cyan');
    expect(container).toHaveAttribute('data-theme-mode', 'dark');
    expect(screen.getByTestId('nebula-orb-primary')).toHaveClass(
      'bg-nebula-drift-primary',
    );
    const canvas = screen.getByTestId('background-canvas');
    expect(canvas).toHaveAttribute('data-particle-target', '132');
    expect(canvas).toHaveAttribute('data-grid-opacity', '0.9');
    expect(canvas).toHaveAttribute('data-rain-opacity', '0.1');
    expect(screen.getByTestId('background-radar-layer')).toHaveAttribute(
      'data-animated',
      'true',
    );
    expect(screen.getByTestId('background-scanlines')).toBeInTheDocument();
    expect(screen.getByTestId('background-noise')).toBeInTheDocument();
    expect(screen.getByTestId('background-vignette')).toBeInTheDocument();
  });

  it('переключает режимы при смене маршрута и использует отдельную светлую палитру', () => {
    useAppStore.getState().setTheme('light');

    render(
      <MemoryRouter initialEntries={['/scanner']}>
        <BackgroundScene />
        <RouteSwitcher />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('background-scene')).toHaveAttribute(
      'data-background-mode',
      'stream',
    );
    expect(screen.getByTestId('background-scene')).toHaveAttribute(
      'data-theme-mode',
      'light',
    );
    expect(screen.getByTestId('background-canvas')).toHaveAttribute(
      'data-particle-target',
      '108',
    );
    expect(screen.getByTestId('background-canvas')).toHaveAttribute(
      'data-rain-opacity',
      '0.06',
    );
    expect(screen.queryByTestId('background-radar-layer')).not.toBeInTheDocument();
    expect(BACKGROUND_PALETTES.light.cyan.baseGradient).not.toBe(
      BACKGROUND_PALETTES.dark.cyan.baseGradient,
    );

    fireEvent.click(screen.getByRole('button', { name: 'switch-to-login' }));

    expect(screen.getByTestId('background-scene')).toHaveAttribute(
      'data-background-mode',
      'minimal',
    );
    expect(screen.getByTestId('background-canvas')).toHaveAttribute(
      'data-particle-target',
      '0',
    );
    expect(screen.getByTestId('background-canvas')).toHaveAttribute(
      'data-rain-opacity',
      '0',
    );
  });

  it('отключает анимацию туманностей и радара при prefers-reduced-motion: reduce', () => {
    mockReducedMotion(true);

    render(
      <MemoryRouter initialEntries={['/']}>
        <BackgroundScene />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('background-scene')).toHaveAttribute(
      'data-reduced-motion',
      'true',
    );
    expect(screen.getByTestId('nebula-orb-primary')).not.toHaveClass(
      'bg-nebula-drift-primary',
    );
    expect(screen.getByTestId('background-radar-layer')).toHaveAttribute(
      'data-animated',
      'false',
    );
  });

  it('отключает анимацию при пользовательском переключателе «Анимации: выкл» и сохраняет выбор', () => {
    mockReducedMotion(false);

    render(
      <MemoryRouter initialEntries={['/']}>
        <DisplaySettingsControls />
        <BackgroundScene />
      </MemoryRouter>,
    );

    const animGroup = screen.getByRole('group', { name: 'Анимации' });
    const offAnimBtn = animGroup.querySelectorAll('button')[1];
    fireEvent.click(offAnimBtn);

    expect(window.localStorage.getItem(ANIMATIONS_STORAGE_KEY)).toBe('false');
    expect(screen.getByTestId('background-scene')).toHaveAttribute(
      'data-animations-enabled',
      'false',
    );
    expect(screen.getByTestId('nebula-orb-primary')).not.toHaveClass(
      'bg-nebula-drift-primary',
    );
    expect(screen.getByTestId('background-radar-layer')).toHaveAttribute(
      'data-animated',
      'false',
    );
  });

  it('переключает интенсивность фона (выкл / лёгкая / полная) и сохраняет в localStorage', () => {
    mockReducedMotion(false);
    useAppStore.getState().setBackgroundIntensity('full');

    render(
      <MemoryRouter initialEntries={['/']}>
        <DisplaySettingsControls />
        <BackgroundScene />
      </MemoryRouter>,
    );

    const intensityGroup = screen.getByRole('group', { name: 'Интенсивность фона' });
    const lightBtn = within(intensityGroup).getByRole('button', { name: 'Лёгкая' });
    fireEvent.click(lightBtn);

    expect(window.localStorage.getItem(BG_INTENSITY_STORAGE_KEY)).toBe('light');
    expect(screen.getByTestId('background-scene')).toHaveAttribute(
      'data-intensity',
      'light',
    );
    expect(screen.getByTestId('background-canvas')).toHaveAttribute(
      'data-rain-opacity',
      '0',
    );
    expect(screen.queryByTestId('background-radar-layer')).not.toBeInTheDocument();

    const offBtn = within(intensityGroup).getByRole('button', { name: 'Выкл' });
    fireEvent.click(offBtn);

    expect(window.localStorage.getItem(BG_INTENSITY_STORAGE_KEY)).toBe('off');
    expect(screen.getByTestId('background-scene')).toHaveAttribute(
      'data-intensity',
      'off',
    );
    expect(screen.queryByTestId('background-canvas')).not.toBeInTheDocument();
  });

  it('автоматически включает лёгкий режим при Save-Data и позволяет переопределить вручную', () => {
    mockReducedMotion(false);
    const originalConnection = (navigator as unknown as { connection?: unknown })
      .connection;
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { saveData: true },
    });

    try {
      render(
        <MemoryRouter initialEntries={['/']}>
          <DisplaySettingsControls />
          <BackgroundScene />
        </MemoryRouter>,
      );

      expect(screen.getByTestId('background-scene')).toHaveAttribute(
        'data-intensity',
        'light',
      );
      expect(screen.getByTestId('background-scene')).toHaveAttribute(
        'data-auto-light',
        'true',
      );

      const intensityGroup = screen.getByRole('group', { name: 'Интенсивность фона' });
      fireEvent.click(within(intensityGroup).getByRole('button', { name: 'Полная' }));

      expect(screen.getByTestId('background-scene')).toHaveAttribute(
        'data-intensity',
        'full',
      );
      expect(screen.getByTestId('background-scene')).toHaveAttribute(
        'data-auto-light',
        'false',
      );
    } finally {
      Object.defineProperty(navigator, 'connection', {
        configurable: true,
        value: originalConnection,
      });
    }
  });

  it('снижает плотность слоёв и частиц при падении FPS ниже 40 (мок rAF)', () => {
    mockReducedMotion(false);
    useAppStore.getState().setBackgroundIntensity('full');

    let rafCounter = 0;
    window.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      rafCounter += 1;
      const currentFrame = rafCounter;
      if (currentFrame <= 45) {
        queueMicrotask(() => cb(currentFrame * 40)); // шаг 40мс = 25 FPS (< 40 FPS)
      }
      return currentFrame;
    });
    window.cancelAnimationFrame = vi.fn();

    render(
      <MemoryRouter initialEntries={['/']}>
        <BackgroundScene />
      </MemoryRouter>,
    );

    return vi.waitFor(() => {
      expect(screen.getByTestId('background-scene')).toHaveAttribute(
        'data-fps-degraded',
        'true',
      );
      expect(
        Number(
          screen.getByTestId('background-canvas').getAttribute('data-particle-target'),
        ),
      ).toBeLessThan(132);
      expect(screen.queryByTestId('background-radar-layer')).not.toBeInTheDocument();
    });
  });

  it('ставит фон на паузу при скрытии вкладки (Page Visibility API)', () => {
    mockReducedMotion(false);
    useAppStore.getState().setBackgroundIntensity('full');

    render(
      <MemoryRouter initialEntries={['/']}>
        <BackgroundScene />
      </MemoryRouter>,
    );

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    fireEvent(document, new Event('visibilitychange'));

    expect(screen.getByTestId('background-scene')).toHaveAttribute('data-paused', 'true');
    expect(screen.getByTestId('background-radar-layer')).toHaveAttribute(
      'data-animated',
      'false',
    );
  });

  it('меняет контекстный оттенок фона (cyan -> green / amber) по индексу приватности и не получает фокус', async () => {
    mockReducedMotion(false);
    useAppStore.getState().setBackgroundIntensity('full');

    render(
      <MemoryRouter initialEntries={['/']}>
        <BackgroundScene />
      </MemoryRouter>,
    );

    const scene = screen.getByTestId('background-scene');
    expect(scene).toHaveAttribute('data-background-tone', 'cyan');
    expect(scene.querySelectorAll('a, button, input, select, [tabindex]')).toHaveLength(
      0,
    );

    // Высокий индекс приватности -> зелёный контекстный тон
    useScannerStore.setState({
      fingerprint: {
        hash: 'test-low',
        uniquenessPercent: 10,
        uniquenessLevel: 'low',
        detectedFontsCount: 2,
        detectedFontsSample: ['Arial', 'Verdana'],
        canvasSupported: true,
        webglSignatureLabel: 'Mesa',
      },
    });
    useQuestStore.setState({ isCompleted: true, score: 60, maxScore: 60 });
    CHECKLIST_ITEMS.forEach((item) => {
      useQuestStore.getState().toggleChecklistItem(item.id);
    });

    await vi.waitFor(() => {
      expect(screen.getByTestId('background-scene')).toHaveAttribute(
        'data-background-tone',
        'green',
      );
    });

    // Низкий индекс приватности -> янтарный контекстный тон
    useQuestStore.getState().resetQuest();
    useQuestStore.getState().resetChecklist();
    useScannerStore.setState({
      fingerprint: {
        hash: 'test-high',
        uniquenessPercent: 96,
        uniquenessLevel: 'high',
        detectedFontsCount: 20,
        detectedFontsSample: ['Arial'],
        canvasSupported: true,
        webglSignatureLabel: 'Custom GPU',
      },
    });

    await vi.waitFor(() => {
      expect(screen.getByTestId('background-scene')).toHaveAttribute(
        'data-background-tone',
        'amber',
      );
    });
  });
});
