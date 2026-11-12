import { afterEach, describe, expect, it, vi } from 'vitest';
import { deliverFile } from '../lib/file-delivery';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('File delivery', () => {
  it('shares the prepared PDF on touch devices directly from the click', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const share = vi.fn<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { canShare: () => true, share });
    const result = deliverFile(new Blob(['%PDF-'], { type: 'application/pdf' }), 'nomina.pdf');
    expect(share).toHaveBeenCalledTimes(1);
    const file = share.mock.calls[0]?.[0].files?.[0];
    if (!file) throw new Error('No shared file');
    expect(file.name).toBe('nomina.pdf');
    expect(file.type).toBe('application/pdf');
    await result;
  });
  it('uses an attached download link and retains the URL for 30 seconds', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:download', revokeObjectURL: revoke });
    let attached = false;
    let filename = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      attached = this.isConnected; filename = this.download;
    });
    await deliverFile(new Blob(['%PDF-'], { type: 'application/pdf' }), 'nomina.pdf');
    expect(attached).toBe(true); expect(filename).toBe('nomina.pdf');
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    expect(revoke).toHaveBeenCalledWith('blob:download');
  });
});