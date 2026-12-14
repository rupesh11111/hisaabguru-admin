'use client';

import { CalendarClock, Infinity as InfinityIcon, Repeat, Save } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Badge, Button, Card, ConfirmDialog, Input, useToast } from '@/components/ui';
import { autopayApi, subscriptionsApi, type UserAutopay } from '@/lib/api';
import { inr } from '@/lib/money';
import type { SubscriptionPlan, SubscriptionStatus, UserSubscription } from '@/lib/types';

import { endOfTodayPlusDays, toLocalInputValue } from '../_lib/datetime';
import { STATUS_LABEL } from '../_lib/tones';

const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = ['ACTIVE', 'TRIAL', 'EXPIRED', 'CANCELLED'];

const SELECT =
  'h-9 rounded-lg border border-line bg-surface px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:opacity-50';

/**
 * Plan editor. Everything is one PATCH — the API updates the current row and appends
 * the audit entry in a single transaction, so there is no half-applied state to undo.
 */
export function SubscriptionCard({
  userId,
  subscription,
  plans,
  disabled,
  onChanged,
}: {
  userId: string;
  subscription: UserSubscription | null;
  plans: SubscriptionPlan[];
  disabled: boolean;
  onChanged: (next: UserSubscription) => void;
}) {
  const toast = useToast();
  const [planKey, setPlanKey] = useState(subscription?.planKey ?? '');
  const [status, setStatus] = useState<SubscriptionStatus>(subscription?.status ?? 'ACTIVE');
  const [expiresAt, setExpiresAt] = useState(toLocalInputValue(subscription?.expiresAt));
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [autopay, setAutopay] = useState<UserAutopay | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    void autopayApi
      .get(userId)
      .then(setAutopay)
      .catch(() => undefined);
  }, [userId]);

  const stopAutopay = async () => {
    setStopping(true);
    try {
      await autopayApi.cancel(userId);
      setAutopay(null);
      toast.success('Autopay stopped. No further debits will be made.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not stop Autopay');
    } finally {
      setStopping(false);
      setConfirmStop(false);
    }
  };

  const save = async () => {
    if (!planKey) {
      toast.error('Select a plan');
      return;
    }
    setSaving(true);
    try {
      onChanged(
        await subscriptionsApi.change(userId, {
          planKey,
          status,
          // Empty date means "no expiry"; the API models that as an explicit null.
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          reason: reason.trim() || undefined,
        }),
      );
      setReason('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not change the plan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="Subscription plan"
      subtitle={
        disabled
          ? 'You cannot change your own plan — the API blocks this too.'
          : 'Change the plan, status and expiry. The change is recorded in the audit log.'
      }
      actions={
        <Button onClick={() => void save()} loading={saving} disabled={disabled}>
          <Save />
          Update plan
        </Button>
      }>
      {autopay ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-tint px-4 py-3 text-sm">
          <span className="flex min-w-0 items-start gap-2.5 text-ink">
            <Repeat className="mt-0.5 size-4 shrink-0 text-accent-deep" />
            <span>
              <span className="mr-2 inline-flex align-middle">
                <Badge dot label={`Autopay ${autopay.status}`} tone="accent" />
              </span>
              {autopay.planLabel}, {autopay.period === 'YEARLY' ? 'yearly' : 'monthly'},{' '}
              <span className="tnum">{inr(autopay.amount)}</span>
              {autopay.nextChargeAt
                ? `, next debit ${new Date(autopay.nextChargeAt).toLocaleDateString('en-IN')}`
                : ''}
              . <span className="font-semibold">Stop Autopay before changing the plan.</span>
            </span>
          </span>
          <Button size="sm" variant="danger" onClick={() => setConfirmStop(true)} disabled={disabled}>
            Stop Autopay
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">Plan</span>
          <select
            value={planKey}
            onChange={(e) => setPlanKey(e.target.value)}
            disabled={disabled}
            className={SELECT}>
            <option value="">— select —</option>
            {plans.map((p) => (
              <option key={p.id} value={p.key}>
                {p.label} ({p.key})
              </option>
            ))}
          </select>
          <span className="text-xs text-muted">
            Archived plans are not listed — the API does not allow assigning them.
          </span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
            disabled={disabled}
            className={SELECT}>
            {SUBSCRIPTION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-2">
          <Input
            label="Expires on"
            type="datetime-local"
            value={expiresAt}
            disabled={disabled}
            onChange={(e) => setExpiresAt(e.target.value)}
            hint="In your own timezone. Leave blank to remove the expiry (lifetime)."
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={() => setExpiresAt(endOfTodayPlusDays(30))}>
              <CalendarClock />
              +30 days
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={() => setExpiresAt(endOfTodayPlusDays(365))}>
              <CalendarClock />
              +1 year
            </Button>
            <Button size="sm" variant="secondary" disabled={disabled} onClick={() => setExpiresAt('')}>
              <InfinityIcon />
              Lifetime
            </Button>
          </div>
        </div>

        <Input
          label="Reason"
          value={reason}
          disabled={disabled}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Payment received, manual upgrade…"
          hint="Shown in the audit log."
        />
      </div>

      <ConfirmDialog
        open={confirmStop}
        title="Stop Autopay for this user now?"
        message="No further debits will be made."
        confirmLabel="Stop Autopay"
        loading={stopping}
        onConfirm={() => void stopAutopay()}
        onCancel={() => setConfirmStop(false)}
      />
    </Card>
  );
}
