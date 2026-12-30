// The guardian's archive (lib/features/observatory/presentation/
// ledger_csv.dart, V3.56): the whole fetched ledger as CSV. One row per
// day, contentless counters only — the wire's own names. Built on the
// device from what the eye already saw; the ether is not asked again,
// and never learns the register left.

import { shareOrCopy, type ShareHost, type ShareOutcome } from '../app/share';
import type { DailyPoint } from './metrics';

// The columns in the wire's order — `day`, then the FIFTEEN counters of
// `admin_fetch_metrics`. The Dart's header carried thirteen (S6:
// vestiges_published and braises_passed were missing, and the omission
// was pinned by a test); the port's carries the whole series.
const LEDGER_COLUMNS = Object.freeze([
  ['echoes_launched', 'launched'],
  ['echoes_consumed', 'consumed'],
  ['echoes_rebound', 'rebound'],
  ['traces_left', 'traces'],
  ['reports_filed', 'reports'],
  ['corpses_seeded', 'corpsesSeeded'],
  ['corpses_closed', 'corpsesClosed'],
  ['lines_contributed', 'lines'],
  ['new_users', 'newUsers'],
  ['active_readers', 'activeReaders'],
  ['salons_seeded', 'salonsSeeded'],
  ['corpses_reported', 'corpsesReported'],
  ['corpses_retracted', 'corpsesRetracted'],
  ['vestiges_published', 'vestigesPublished'],
  ['braises_passed', 'braisesPassed'],
] as const);

export const LEDGER_COUNTERS: readonly string[] = Object.freeze(LEDGER_COLUMNS.map(([wire]) => wire));

/** The CSV: a header, one row per day in the series' order, a final newline — nothing but dates and integers. An empty sky archives its header, honestly. */
export function buildLedgerCsv(series: readonly DailyPoint[]): string {
  const out = [`day,${LEDGER_COUNTERS.join(',')}\n`];
  for (const day of series) {
    const cells: string[] = [day.day];
    for (const [, field] of LEDGER_COLUMNS) cells.push(String(day[field]));
    out.push(`${cells.join(',')}\n`);
  }
  return out.join('');
}

/** `kenos-registre-AAAAMMJJ.csv` — the day the guardian archives, the device's own. */
export function ledgerFileName(nowMs: number): string {
  const now = new Date(nowMs);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `kenos-registre-${now.getFullYear()}${month}${day}.csv`;
}

// The system share sheet, as far as the archive needs it: a file where
// the device takes one (Web Share, level 2), the text otherwise.
export interface ShareApi {
  share(data: { title?: string; text?: string; files?: File[] }): Promise<void>;
  canShare(data: { title?: string; text?: string; files?: File[] }): boolean;
}

/**
 * The register leaves through the share door (app/share.ts): the
 * system sheet where the device has one — carrying the file when it
 * can, the text otherwise — the clipboard, honestly, everywhere else.
 * A sheet the traveller closes copies nothing.
 */
export async function archiveLedger(csv: string, name: string, base: ShareHost, api: ShareApi | null): Promise<ShareOutcome> {
  if (base.share === undefined || api === null) return shareOrCopy(base, csv, name);
  const host: ShareHost = {
    copy: base.copy,
    share: async ({ title }) => {
      const file = new File([csv], name, { type: 'text/csv' });
      const withFile = { title, files: [file] };
      await api.share(api.canShare(withFile) ? withFile : { title, text: csv });
    },
  };
  return shareOrCopy(host, csv, name);
}
