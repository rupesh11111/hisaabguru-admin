'use client';

import { Save, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Badge, Button, Card, ConfirmDialog, Input, useToast } from '@/components/ui';
import { plansApi, type GrandfatheredMandates } from '@/lib/api';
import { paiseToInput, parseRupees } from '@/lib/money';
import { isSuperAdmin, useSession } from '@/lib/session';
import type { SubscriptionPlan } from '@/lib/types';

const nf = new Intl.NumberFormat('en-IN');

type Draft = {
  label: string;
  description: string;
  priority: string;
  maxShops: string;
  maxItemsPerShop: string;
  maxBillsPerMonth: string;
  maxEmployeesPerShop: string;
  priceMonthly: string;
  priceYearly: string;
};

function toDraft(p: SubscriptionPlan): Draft {
  return {
    label: p.label,
    description: p.description ?? '',
    priority: String(p.priority),
    maxShops: String(p.maxShops),
    maxItemsPerShop: String(p.maxItemsPerShop),
    maxBillsPerMonth: String(p.maxBillsPerMonth),
    maxEmployeesPerShop: String(p.maxEmployeesPerShop),
    priceMonthly: p.priceMonthly === null ? '' : paiseToInput(p.priceMonthly),
    priceYearly: p.priceYearly === null ? '' : paiseToInput(p.priceYearly),
  };
}

const INT = /^\d+$/;

const intError = (v: string) => (INT.test(v.trim()) ? undefined : 'Whole number, 0 or more.');
// Blank is valid: it means "contact us" pricing.
const priceError = (v: string) =>
  v.trim() === '' || parseRupees(v).ok ? undefined : 'Amount in rupees, e.g. 199 or 199.50.';

/** Blank is "contact us" pricing, which the API models as null; otherwise paise. */
function toPaise(v: string): number | null {
  if (v.trim() === '') return null;
  const parsed = parseRupees(v);
  // Unreachable: save is disabled while priceError reports this field.
  if (!parsed.ok) throw new Error('Invalid price');
  return parsed.paise;
}

const plural = (n: number) => `${nf.format(n)} autopay customer${n === 1 ? '' : 's'}`;

/** The API keeps running autopay mandates on their old price after a price change. */
function grandfatherNotice(g: GrandfatheredMandates | undefined): string | null {
  if (!g || (g.monthly <= 0 && g.yearly <= 0)) return null;
  const parts = [
    g.monthly > 0 ? `${plural(g.monthly)} on monthly` : null,
    g.yearly > 0 ? `${plural(g.yearly)} on yearly` : null,
  ].filter(Boolean);
  const total = Math.max(g.monthly, 0) + Math.max(g.yearly, 0);
  return `${plural(total)} stay on their old price; new buyers pay the new price.\n${parts.join(', ')}. Their running Autopay keeps charging what they signed up for.`;
}

/**
 * Edits one plan. Changes reach clients through `/auth/me` (see "Plans are served, never
 * mirrored" in the root CLAUDE.md), so a save is live for every subscriber at once.
 */
export function PlanEditor({
  plan,
  onClose,
  onSaved,
}: {
  plan: SubscriptionPlan;
  onClose: () => void;
  /** `notice` is set when the save left autopay customers on their old price. */
  onSaved: (notice: string | null) => void;
}) {
  const toast = useToast();
  const { state } = useSession();
  // The API refuses a price change to anyone without `*`, whatever else they hold.
  const canPrice = state.status === 'authenticated' && isSuperAdmin(state.user);
  const [draft, setDraft] = useState<Draft>(() => toDraft(plan));
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  const errors: Partial<Record<keyof Draft, string>> = {
    label: draft.label.trim() ? undefined : 'Required.',
    priority: intError(draft.priority),
    maxShops: intError(draft.maxShops),
    maxItemsPerShop: intError(draft.maxItemsPerShop),
    maxBillsPerMonth: intError(draft.maxBillsPerMonth),
    maxEmployeesPerShop: intError(draft.maxEmployeesPerShop),
    priceMonthly: priceError(draft.priceMonthly),
    priceYearly: priceError(draft.priceYearly),
  };
  const priceHint = canPrice
    ? "Leave blank for 'Custom / contact us'."
    : '🔒 Only Super Admin can change the price.';
  const valid = Object.values(errors).every((e) => !e);
  const original = toDraft(plan);
  const dirty = (Object.keys(draft) as Array<keyof Draft>).some((k) => draft[k] !== original[k]);

  const save = async () => {
    setSaving(true);
    try {
      // A price goes up only when it changed: an unchanged one is not ours to resend,
      // and the API refuses any price change without `*`.
      const price = (key: 'priceMonthly' | 'priceYearly') =>
        draft[key] === original[key] ? undefined : toPaise(draft[key]);
      const saved = await plansApi.update(plan.id, {
        label: draft.label.trim(),
        description: draft.description.trim() || undefined,
        priority: Number(draft.priority),
        maxShops: Number(draft.maxShops),
        maxItemsPerShop: Number(draft.maxItemsPerShop),
        maxBillsPerMonth: Number(draft.maxBillsPerMonth),
        maxEmployeesPerShop: Number(draft.maxEmployeesPerShop),
        priceMonthly: price('priceMonthly'),
        priceYearly: price('priceYearly'),
      });
      toast.success(`"${draft.label.trim()}" saved.`);
      setConfirming(false);
      onSaved(grandfatherNotice(saved.grandfatheredMandates));
    } catch (err) {
      setConfirming(false);
      toast.error(err instanceof Error ? err.message : 'Could not save the plan');
    } finally {
      setSaving(false);
    }
  };

  const onSave = () => {
    // A live plan's subscribers get the new limits immediately: make that explicit.
    if (plan.subscribersCount > 0) setConfirming(true);
    else void save();
  };

  return (
    <div className="flex flex-col gap-6 pb-24">
      <Card title={plan.label} subtitle="The plan key cannot be changed — existing subscriptions are tied to it.">
        <dl className="grid gap-4 text-sm sm:grid-cols-4">
          <Fact label="Key">
            <span className="font-mono">{plan.key}</span>
          </Fact>
          <Fact label="Status">
            {plan.archivedAt ? (
              <Badge dot tone="danger" label="Archived" />
            ) : (
              <Badge dot tone="ok" label="Active" />
            )}
          </Fact>
          <Fact label="Subscribers">
            <span className="tnum">{nf.format(plan.subscribersCount)}</span>
          </Fact>
          <Fact label="Permissions">
            <span className="tnum">{plan.permissions.length}</span> granted by this plan
          </Fact>
        </dl>
      </Card>

      <Section title="Details" hint="What shopkeepers see on the upgrade screen. Not localized.">
        <Input label="Label" value={draft.label} onChange={set('label')} error={errors.label} />
        <Input
          label="Priority"
          value={draft.priority}
          inputMode="numeric"
          onChange={set('priority')}
          error={errors.priority}
          hint="Sort order of plans."
        />
        <div className="sm:col-span-2">
          <Input label="Description" value={draft.description} onChange={set('description')} />
        </div>
      </Section>

      <Section title="Pricing" hint="In rupees. Stored in paise; what an order charges comes from the API.">
        <Input
          label="Price monthly (₹)"
          value={draft.priceMonthly}
          inputMode="decimal"
          error={errors.priceMonthly}
          hint={priceHint}
          disabled={!canPrice}
          onChange={set('priceMonthly')}
        />
        <Input
          label="Price yearly (₹)"
          value={draft.priceYearly}
          inputMode="decimal"
          error={errors.priceYearly}
          hint={priceHint}
          disabled={!canPrice}
          onChange={set('priceYearly')}
        />
      </Section>

      <Section title="Limits" hint="Enforced by the API on every request, for every subscriber of this plan.">
        <Input
          label="Max shops"
          value={draft.maxShops}
          inputMode="numeric"
          error={errors.maxShops}
          onChange={set('maxShops')}
        />
        <Input
          label="Max items / shop"
          value={draft.maxItemsPerShop}
          inputMode="numeric"
          error={errors.maxItemsPerShop}
          onChange={set('maxItemsPerShop')}
        />
        <Input
          label="Max bills / month"
          value={draft.maxBillsPerMonth}
          inputMode="numeric"
          error={errors.maxBillsPerMonth}
          onChange={set('maxBillsPerMonth')}
        />
        <Input
          label="Max employees / shop"
          value={draft.maxEmployeesPerShop}
          inputMode="numeric"
          error={errors.maxEmployeesPerShop}
          onChange={set('maxEmployeesPerShop')}
        />
      </Section>

      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-3 shadow-lg">
        <p className="text-sm text-muted">
          {!dirty
            ? 'No changes'
            : !valid
              ? 'Fix the highlighted fields to save.'
              : plan.subscribersCount > 0
                ? `Applies to ${nf.format(plan.subscribersCount)} subscriber${plan.subscribersCount === 1 ? '' : 's'} immediately.`
                : 'Unsaved changes'}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            <X />
            {dirty ? 'Discard' : 'Close'}
          </Button>
          <Button onClick={onSave} loading={saving} disabled={!dirty || !valid}>
            {saving ? null : <Save />}
            Save plan
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Save "${draft.label.trim()}"?`}
        message={`${nf.format(plan.subscribersCount)} subscriber${plan.subscribersCount === 1 ? '' : 's'} on this plan get the new limits right away. New prices apply to orders placed from now on.`}
        confirmLabel="Save plan"
        tone="primary"
        loading={saving}
        onConfirm={() => void save()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <Card title={title} subtitle={hint}>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </Card>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-ink">{children}</dd>
    </div>
  );
}
