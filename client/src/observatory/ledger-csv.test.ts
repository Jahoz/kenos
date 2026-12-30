import { describe, expect, it, vi } from 'vitest';
import type { ShareHost } from '../app/share';
import { archiveLedger, buildLedgerCsv, LEDGER_COUNTERS, ledgerFileName, type ShareApi } from './ledger-csv';
import type { DailyPoint } from './metrics';

function day(stamp: string, launched: number, published = 0, passed = 0): DailyPoint {
  return {
    day: stamp,
    launched,
    consumed: launched - 2,
    rebound: 1,
    traces: 3,
    reports: 0,
    corpsesSeeded: 2,
    corpsesClosed: 1,
    lines: 9,
    newUsers: 5,
    activeReaders: 6,
    salonsSeeded: 1,
    corpsesReported: 2,
    corpsesRetracted: 0,
    vestigesPublished: published,
    braisesPassed: passed,
  };
}

const HEADER = 'day,echoes_launched,echoes_consumed,echoes_rebound,traces_left,reports_filed,corpses_seeded,corpses_closed,lines_contributed,new_users,active_readers,salons_seeded,corpses_reported,corpses_retracted,vestiges_published,braises_passed';

describe('the guardian’s archive', () => {
  it('wears the wire’s vocabulary — day and the FIFTEEN counters, sixteen columns', () => {
    const csv = buildLedgerCsv([day('2026-12-29', 10), day('2026-12-30', 12, 1, 1)]);
    const lines = csv.split('\n');
    expect(lines[0]).toBe(HEADER);
    expect(HEADER.split(',')).toHaveLength(16);
    expect(LEDGER_COUNTERS).toHaveLength(15);
    expect(lines[1]).toBe('2026-12-29,10,8,1,3,0,2,1,9,5,6,1,2,0,0,0');
    expect(lines[2]).toBe('2026-12-30,12,10,1,3,0,2,1,9,5,6,1,2,0,1,1');
    // A final newline, and nothing after it.
    expect(csv.endsWith('\n')).toBe(true);
    expect(lines).toHaveLength(4);
    expect(lines[3]).toBe('');
  });

  it('archives an empty sky as its header, honestly', () => {
    expect(buildLedgerCsv([])).toBe(`${HEADER}\n`);
  });

  it('holds a date and integers only — never a text, never a name', () => {
    const lines = buildLedgerCsv(Array.from({ length: 90 }, (_, i) => day(`2026-10-${String((i % 28) + 1).padStart(2, '0')}`, 10 + (i % 7)))).trim().split('\n');
    expect(lines).toHaveLength(91);
    expect(lines[1]?.startsWith('2026-10-')).toBe(true);
    expect(lines[1]).not.toMatch(/[A-Za-z]/);
  });

  it('is named for the day it leaves, the device’s own', () => {
    expect(ledgerFileName(new Date(2026, 11, 30).getTime())).toBe('kenos-registre-20261230.csv');
    expect(ledgerFileName(new Date(2027, 0, 5).getTime())).toBe('kenos-registre-20270105.csv');
  });
});

describe('the register leaves through the share door', () => {
  const csv = `${HEADER}\n`;
  const name = 'kenos-registre-20261230.csv';

  function sheet(canShare: ShareApi['canShare'] = () => true): { share: ReturnType<typeof vi.fn<ShareApi['share']>>; copy: ReturnType<typeof vi.fn<ShareHost['copy']>>; base: ShareHost; api: ShareApi } {
    const share = vi.fn<ShareApi['share']>(async () => {});
    const copy = vi.fn<ShareHost['copy']>(async () => {});
    return { share, copy, base: { share, copy }, api: { share, canShare } };
  }

  it('is taken by the system sheet as a file where the device can', async () => {
    const { share, copy, base, api } = sheet();
    expect(await archiveLedger(csv, name, base, api)).toBe('shared');
    expect(copy).not.toHaveBeenCalled();
    expect(share).toHaveBeenCalledTimes(1);
    const data = share.mock.calls[0]?.[0];
    expect(data?.title).toBe(name);
    expect(data?.files?.[0]?.name).toBe(name);
    expect(data?.files?.[0]?.type).toBe('text/csv');
    expect(await data?.files?.[0]?.text()).toBe(csv);
  });

  it('is handed over as text where the device cannot take a file', async () => {
    const { share, base, api } = sheet(() => false);
    expect(await archiveLedger(csv, name, base, api)).toBe('shared');
    expect(share.mock.calls[0]?.[0]).toEqual({ title: name, text: csv });
  });

  it('falls to the clipboard — the text, honestly — where there is no sheet', async () => {
    const copy = vi.fn<ShareHost['copy']>(async () => {});
    expect(await archiveLedger(csv, name, { copy }, null)).toBe('copied');
    expect(copy).toHaveBeenCalledWith(csv);
    expect(await archiveLedger(csv, name, { copy: async () => Promise.reject(new Error('denied')) }, null)).toBe('refused');
  });

  it('copies nothing when the traveller closes the system sheet', async () => {
    const { share, copy, base, api } = sheet();
    const closed = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    share.mockRejectedValue(closed);
    expect(await archiveLedger(csv, name, base, api)).toBe('cancelled');
    expect(copy).not.toHaveBeenCalled();
    // A sheet that fails otherwise hands the text to the clipboard.
    share.mockRejectedValue(Object.assign(new Error('not allowed'), { name: 'NotAllowedError' }));
    expect(await archiveLedger(csv, name, base, api)).toBe('copied');
    expect(copy).toHaveBeenCalledWith(csv);
  });
});
