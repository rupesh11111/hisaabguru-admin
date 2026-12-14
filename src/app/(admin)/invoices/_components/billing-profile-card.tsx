'use client';

import { Save } from 'lucide-react';
import { useState } from 'react';

import { Badge, Button, Card, Input, Textarea, useToast } from '@/components/ui';
import { invoicesApi, type BillingProfile } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';

const toDateInput = (iso: string | undefined) => (iso ? iso.slice(0, 10) : '');
/** SAC 998314 (SaaS) is 18% today. Seeds only a first save; afterwards the stored rate is sent back. */
const FIRST_SETUP_GST_RATE = 18;

/**
 * The seller block on every invoice. Until it is saved the API issues none. Only a
 * super admin may save (the API checks `*`); others see it read-only.
 */
export function BillingProfileCard({
  current,
  canEdit,
  onSaved,
}: {
  current: BillingProfile | null;
  canEdit: boolean;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [legalName, setLegalName] = useState(current?.legalName ?? '');
  const [gstin, setGstin] = useState(current?.gstin ?? '');
  const [address, setAddress] = useState(current?.address ?? '');
  const [email, setEmail] = useState(current?.email ?? '');
  const [phone, setPhone] = useState(current?.phone ?? '');
  const [prefix, setPrefix] = useState(current?.invoicePrefix ?? 'HG');
  const [sac, setSac] = useState(current?.sacCode ?? '998314');
  const [from, setFrom] = useState(
    toDateInput(current?.invoicesFrom) || new Date().toISOString().slice(0, 10),
  );
  const [saving, setSaving] = useState(false);
  const gstRate = current?.gstRate ?? FIRST_SETUP_GST_RATE;

  const gstinShape = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin);
  const ready = legalName.trim() && address.trim() && gstinShape && /^[A-Z]{1,3}$/.test(prefix);

  const save = async () => {
    setSaving(true);
    try {
      await invoicesApi.saveProfile({
        legalName,
        gstin,
        address,
        email: email.trim() || null,
        phone: phone.trim() || null,
        invoicePrefix: prefix,
        sacCode: sac,
        // Kept as stored; the default only seeds the very first save.
        gstRate,
        // Midnight India time on the chosen day.
        invoicesFrom: new Date(`${from}T00:00:00+05:30`).toISOString(),
      });
      toast.success('Seller details saved. Invoices are issued from now on.');
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="Seller details (GST registration)"
      subtitle={
        current
          ? `Last changed ${fmtDateTime(current.updatedAt)}. A change applies to invoices issued after it; issued ones never change.`
          : 'Not set: no invoice is issued until these are saved.'
      }
      actions={
        current ? <Badge dot tone="ok" label="Invoicing on" /> : <Badge dot tone="danger" label="Invoicing off" />
      }>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Legal name" value={legalName} disabled={!canEdit} onChange={(e) => setLegalName(e.target.value)} />
        <Input
          label="GSTIN"
          value={gstin}
          disabled={!canEdit}
          maxLength={15}
          onChange={(e) => setGstin(e.target.value.toUpperCase().replace(/\s/g, ''))}
          error={gstin && !gstinShape ? '15 characters, like 27ABCDE1234F1Z5' : undefined}
          hint="Its first two digits are your state; CGST+SGST or IGST follows from them."
        />
        <div className="sm:col-span-2">
          <Textarea label="Registered address" rows={3} value={address} disabled={!canEdit} onChange={(e) => setAddress(e.target.value)} />
        </div>
        <Input label="Email on invoice (optional)" value={email} disabled={!canEdit} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Phone on invoice (optional)" value={phone} disabled={!canEdit} onChange={(e) => setPhone(e.target.value)} />
        <Input
          label="Invoice prefix"
          value={prefix}
          disabled={!canEdit}
          maxLength={3}
          onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
          hint={`Numbers read ${prefix || 'HG'}/26-27/0001; credit notes ${prefix || 'HG'}C/26-27/0001. Changing it starts a new series.`}
        />
        <Input label="SAC code" value={sac} disabled={!canEdit} onChange={(e) => setSac(e.target.value.trim())} hint={`998314: IT services (SaaS). GST ${gstRate}%, included in plan prices.`} />
        <Input
          label="Invoice payments from"
          type="date"
          value={from}
          disabled={!canEdit}
          onChange={(e) => setFrom(e.target.value)}
          hint="The GST registration date. Payments before it get no invoice."
        />
      </div>
      {canEdit ? (
        <div className="mt-5 flex justify-end">
          <Button onClick={() => void save()} loading={saving} disabled={!ready}>
            <Save /> Save
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">Only a super admin can change these.</p>
      )}
    </Card>
  );
}
