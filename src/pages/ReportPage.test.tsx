import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@/i18n';
import { ReportPage } from '@/pages/ReportPage';

describe('ReportPage — кнопки скачивания и печати', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('отображает кнопку «Печать отчёта» рядом с «Скачать отчёт в PDF» и вызывает window.print()', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });

    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );

    const downloadBtn = screen.getByRole('button', {
      name: /скачать отчёт в pdf|download pdf report/i,
    });
    const printBtn = screen.getByRole('button', {
      name: /печать отчёта|print report/i,
    });

    expect(downloadBtn).toBeInTheDocument();
    expect(printBtn).toBeInTheDocument();
    expect(downloadBtn.parentElement).toBe(printBtn.parentElement);

    fireEvent.click(printBtn);
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('открывает предпросмотр листа A4 и запускает резервный экспорт HTML при нажатии «Печатать сейчас» в заблокированном iframe', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-print-html');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /печать отчёта|print report/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('dialog', { name: /версия для печати|print preview/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /печатать сейчас|print now/i }));
    expect(printSpy).toHaveBeenCalledTimes(2);
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent(
      /заблокировало прямой диалог печати|blocked the system print dialog/i,
    );
  });

  it('вызывает window.print без резервного скачивания при нажатии «Печатать сейчас», если печать разрешена', () => {
    let allowPrint = false;
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {
      if (allowPrint) {
        window.dispatchEvent(new Event('beforeprint'));
      }
    });
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL');

    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /печать отчёта|print report/i }));
    allowPrint = true;

    fireEvent.click(screen.getByRole('button', { name: /печатать сейчас|print now/i }));
    expect(printSpy).toHaveBeenCalledTimes(2);
    expect(createObjectUrlSpy).not.toHaveBeenCalled();
  });
});
