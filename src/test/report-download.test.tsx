import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ReportDownload } from '@/components/ReportDownload';

const mocks = vi.hoisted(() => ({ create: vi.fn(), deliver: vi.fn() }));
vi.mock('@/lib/informe', () => ({ crearInforme: mocks.create }));
vi.mock('@/lib/file-delivery', () => ({ deliverFile: mocks.deliver }));
vi.mock('@/components/ReportPreview', () => ({ ReportPreview: () => null }));
afterEach(() => vi.clearAllMocks());

it('prepares the report before the click and delivers that exact PDF synchronously', async () => {
  const blob = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
  mocks.create.mockReturnValue(blob);
  mocks.deliver.mockResolvedValue(undefined);
  render(<ReportDownload fecha="2026-11-12" clientes={[]} repartos={[]} jornada={{ fecha: '2026-11-12', hora_salida: null, hora_llegada: null, matricula: null, chofer: null }} />);
  expect(mocks.create).toHaveBeenCalledTimes(1);
  expect(mocks.deliver).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Descargar informe PDF' }));
    expect(mocks.deliver).toHaveBeenCalledWith(blob, 'reparto-2026-11-12.pdf');
  });
  expect(mocks.create).toHaveBeenCalledTimes(1);
});