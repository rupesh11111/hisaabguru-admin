'use client';

import { Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorNote,
  Input,
  Skeleton,
  useToast,
  type BadgeTone,
  type Column,
} from '@/components/ui';
import { referralsApi, type UserWallet } from '@/lib/api';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import { inr, parseRupees } from '@/lib/money';

type WalletEntry = UserWallet['transactions'][number];

const entryTone = (t: WalletEntry): BadgeTone =>
  t.amount > 0 ? 'ok' : t.type === 'EXPIRE' ? 'neutral' : 'accent';

const columns: Column<WalletEntry>[] = [
  {
    key: 'when',
    header: 'When',
    width: 'w-36',
    cell: (t) => (
      <span className="whitespace-nowrap text-muted" title={fmtDateTime(t.createdAt)}>
        {fmtRelative(t.createdAt)}
      </span>
    ),
  },
  {
    key: 'type',
    header: 'Type',
    width: 'w-28',
    cell: (t) => <Badge label={t.type} tone={entryTone(t)} />,
  },
  {
    key: 'amount',
    header: 'Amount',
    align: 'right',
    width: 'w-28',
    cell: (t) => (
      <span className={`tnum font-semibold ${t.amount < 0 ? 'text-danger' : 'text-ink'}`}>
        {inr(t.amount)}
      </span>
    ),
  },
  {
    key: 'detail',
    header: 'Detail',
    hideBelow: 'md',
    cell: (t) => (
      <span className="block max-w-72 truncate text-xs text-muted">
        {t.reason ?? ''}
        {t.paymentId ? ` · payment ${t.paymentId}` : ''}
      </span>
    ),
  },
];

/**
 * A user's referral wallet. The only write is a signed adjustment with a reason; the
 * API refuses a deduction larger than the balance rather than taking part of it.
 */
export function WalletCard({ userId }: { userId: string }) {
  const toast = useToast();
  // Each answer remembers the user it belongs to, so loading is derived: nothing
  // settled for this user yet.
  const [loaded, setLoaded] = useState<{ userId: string; wallet: UserWallet } | null>(null);
  const [failure, setFailure] = useState<{ userId: string; message: string } | null>(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    referralsApi
      .wallet(userId)
      .then((wallet) => {
        if (live) setLoaded({ userId, wallet });
      })
      .catch((err: unknown) => {
        if (live) {
          setFailure({
            userId,
            message: err instanceof Error ? err.message : 'Could not load the wallet',
          });
        }
      });
    return () => {
      live = false;
    };
  }, [userId]);

  const wallet = loaded?.userId === userId ? loaded.wallet : null;
  const error = failure?.userId === userId ? failure.message : null;

  const parsed = parseRupees(amount, { allowNegative: true });
  const amountError =
    amount.trim() === ''
      ? undefined
      : !parsed.ok
        ? 'Rupees, like 100, 49.50 or -50.'
        : parsed.paise === 0
          ? 'Enter an amount other than 0.'
          : undefined;
  const valid = parsed.ok && parsed.paise !== 0 && reason.trim().length >= 3;

  const adjust = async () => {
    if (!valid || !parsed.ok) return;
    const paise = parsed.paise;
    setSaving(true);
    try {
      setLoaded({ userId, wallet: await referralsApi.adjust(userId, parsed, reason.trim()) });
      toast.success(`${paise > 0 ? 'Added to' : 'Deducted from'} wallet: ${inr(Math.abs(paise))}`);
      setAmount('');
      setReason('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Adjustment failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      flush
      className="overflow-hidden"
      title="Referral wallet"
      subtitle="A discount applied when buying a plan. It is not money: no refunds or cash-out.">
      {error && !wallet ? (
        <div className="p-5">
          <ErrorNote message={error} />
        </div>
      ) : !wallet ? (
        <div className="flex flex-col gap-4 p-5" aria-busy="true">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-5 p-5">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-brand-tint p-2 text-brand-deep">
                <Wallet className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted uppercase">Balance</p>
                <p className="tnum text-2xl font-black text-ink">{inr(wallet.balance)}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
              <Input
                label="Amount (₹, negative = deduct)"
                value={amount}
                error={amountError}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="100 or -50"
                inputMode="decimal"
              />
              <Input
                label="Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="E.g. reversing a fake referral reward"
              />
              <Button onClick={() => void adjust()} loading={saving} disabled={!valid}>
                Adjust
              </Button>
            </div>
          </div>

          <div className="border-t border-line">
            <DataTable
              columns={columns}
              rows={wallet.transactions}
              getRowId={(t) => t.id}
              empty={<EmptyState icon={<Wallet />} title="No entries" />}
            />
          </div>
        </>
      )}
    </Card>
  );
}
