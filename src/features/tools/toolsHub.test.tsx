import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import '@/i18n';
import {
  TOOLS_CATALOG,
  computeToolsPrivacyBonus,
  createDefaultToolFlags,
  filterToolsCatalog,
} from '@/features/tools/config';
import { ToolDetailPage } from '@/pages/ToolDetailPage';
import { ToolsHubPage } from '@/pages/ToolsHubPage';
import { useQuestStore } from '@/store/useQuestStore';
import { useToolsStore } from '@/store/useToolsStore';

describe('Шаг 12.1 — Хаб /tools, ToolShell, feature-флаги и индекс приватности', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    useQuestStore.getState().resetChecklist();
    useToolsStore.setState({
      featureFlags: createDefaultToolFlags(),
      flagsLoaded: true,
      flagsLoading: false,
      completedToolIds: [],
      usageCounts: {},
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('корректно фильтрует 14 инструментов по категории и поисковой строке', () => {
    const resolver = {
      getTitle: (tool: (typeof TOOLS_CATALOG)[number]) => tool.id,
      getDescription: (tool: (typeof TOOLS_CATALOG)[number]) => tool.targetStage,
    };

    expect(TOOLS_CATALOG).toHaveLength(14);
    expect(filterToolsCatalog(TOOLS_CATALOG, 'local', '', resolver)).toHaveLength(6);
    expect(filterToolsCatalog(TOOLS_CATALOG, 'server', '', resolver)).toHaveLength(3);
    expect(filterToolsCatalog(TOOLS_CATALOG, 'materials', '', resolver)).toHaveLength(5);
    expect(filterToolsCatalog(TOOLS_CATALOG, 'all', 'pwned', resolver)).toHaveLength(1);
    expect(computeToolsPrivacyBonus(['exif-cleaner', 'phishing-link'])).toBe(5);
  });

  it('отрисовывает хаб /tools с фильтрами, поиском и отображением отключённых флагом карточек', () => {
    useToolsStore.getState().setToolFlagLocal('pwned-check', false);

    render(
      <MemoryRouter initialEntries={['/tools']}>
        <Routes>
          <Route path="/tools" element={<ToolsHubPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /Инструменты защиты|Everyday Privacy Tools/i,
    );
    expect(screen.getByText(/Отключено администратором|Disabled by admin/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /С сервером|With server/i }));
    expect(
      screen.getByText(/Проверка пароля по утечкам|Breach Check/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Очистка метаданных фото|Photo Metadata Cleaner/i),
    ).not.toBeInTheDocument();

    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'headers' } });
    expect(
      screen.getByText(/Проверка заголовков безопасности|Site Security Headers Check/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Проверка пароля по утечкам|Breach Check/i),
    ).not.toBeInTheDocument();
  });

  it('оборачивает инструмент в ToolShell, открывает помощника, засчитывает практику и синхронизирует чек-лист', () => {
    render(
      <MemoryRouter initialEntries={['/tools/password-generator']}>
        <Routes>
          <Route path="/tools/:toolSlug" element={<ToolDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Что делает инструмент|What it does/i)).toBeInTheDocument();
    expect(screen.getByText(/Куда уходят данные|Where your data goes/i)).toBeInTheDocument();

    const askBtn = screen.getByRole('button', {
      name: /Спросить помощника|Ask assistant/i,
    });
    fireEvent.click(askBtn);
    expect(
      screen.getByRole('region', {
        name: /Помощник по приватности|Privacy Assistant/i,
      }),
    ).toBeInTheDocument();

    const markButtons = screen.getAllByRole('button', {
      name: /Отметить практику выполненной|Mark practice completed/i,
    });
    fireEvent.click(markButtons[0]);

    expect(useToolsStore.getState().completedToolIds).toContain('password-generator');
    expect(useQuestStore.getState().checkedChecklistIds).toContain('passwordManager');
  });

  it('показывает сообщение об отключении администратором на маршруте отключённого инструмента', () => {
    useToolsStore.getState().setToolFlagLocal('headers-check', false);

    render(
      <MemoryRouter initialEntries={['/tools/headers-check']}>
        <Routes>
          <Route path="/tools/:toolSlug" element={<ToolDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Отключено администратором|Disabled by admin/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Администратор временно отключил|temporarily disabled this tool/i),
    ).toBeInTheDocument();
  });
});
