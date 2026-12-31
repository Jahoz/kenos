import { describe, expect, it, vi } from 'vitest';
import { shareOrCopy, type ShareHost } from './share';

describe('the share door', () => {
  it('hands the link to the system sheet where the device has one', async () => {
    const share = vi.fn<NonNullable<ShareHost['share']>>(async () => {});
    const copy = vi.fn<ShareHost['copy']>(async () => {});
    expect(await shareOrCopy({ share, copy }, 'https://kenos.example/#/c/abc', 'KENOS')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: 'KENOS', url: 'https://kenos.example/#/c/abc' });
    expect(copy).not.toHaveBeenCalled();
  });

  it('copies where there is no sheet — and says so when the clipboard refuses', async () => {
    const copy = vi.fn<ShareHost['copy']>(async () => {});
    expect(await shareOrCopy({ copy }, 'https://kenos.example/#/ciel/0.50/0.50', 'KENOS')).toBe('copied');
    expect(copy).toHaveBeenCalledWith('https://kenos.example/#/ciel/0.50/0.50');
    expect(await shareOrCopy({ copy: async () => Promise.reject(new Error('denied')) }, 'x', 'KENOS')).toBe('refused');
  });

  it('copies when the sheet fails otherwise, and stays silent when the traveller closes it', async () => {
    const copy = vi.fn<ShareHost['copy']>(async () => {});
    const cancelled = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    expect(await shareOrCopy({ share: async () => Promise.reject(cancelled), copy }, 'x', 'KENOS')).toBe('cancelled');
    expect(copy).not.toHaveBeenCalled();
    expect(await shareOrCopy({ share: async () => Promise.reject(new Error('NotAllowed')), copy }, 'x', 'KENOS')).toBe('copied');
    expect(copy).toHaveBeenCalledWith('x');
  });
});
