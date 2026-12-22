'use client';

import type { ReactNode } from 'react';

import { Badge, ErrorNote, SidePanel, Skeleton } from '@/components/ui';
import { shopDataApi } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { rupees } from '@/lib/money';
import type { ShopBill } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

import { billNo, MODE_LABEL, Money } from './shared';

/** One bill as the shop printed it, with cost and profit beside each line. */
export function BillPanel({
  shopId,
  billId,
  onClose,
}: {
  shopId: string;
  billId: string | null;
  onClose: () => void;
}) {
  return (
    <SidePanel open={billId !== null} title="Bill" onClose={onClose}>
      {billId ? <BillBody shopId={shopId} billId={billId} /> : null}
    </SidePanel>
  );
}

const n = (v: unknown) => (v == null || v === '' ? 0 : Number(v));

function BillBody({ shopId, billId }: { shopId: string; billId: string }) {
  const { data: bill, error } = useFetch(
    `shop-bill:${shopId}:${billId}`,
    () => shopDataApi.bill(shopId, billId),
    'Could not load the bill',
  );
  if (error) return <ErrorNote message={error} />;
  if (!bill) return <Skeleton className="h-64" />;

  const tax = n(bill.cgst) + n(bill.sgst) + n(bill.igst);
  return (
    <div className="flex flex-col gap-5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-base font-black">Bill {billNo(bill)}</span>
        <Badge
          tone={bill.paymentMethod === 'CREDIT' ? 'accent' : 'neutral'}
          label={MODE_LABEL[bill.paymentMethod] ?? bill.paymentMethod}
        />
        {bill.cancelledAt ? <Badge tone="danger" label="Radd" /> : null}
      </div>
      <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5">
        <Row label="Date">{fmtDateTime(bill.createdAt)}</Row>
        <Row label="Customer">
          {bill.customerName || <span className="text-muted">Walk-in</span>}
        </Row>
        {bill.cancelledAt ? <Row label="Cancelled">{fmtDateTime(bill.cancelledAt)}</Row> : null}
        {bill.buyerGstin ? (
          <Row label="Buyer GSTIN">
            <span className="font-mono text-xs">{bill.buyerGstin}</span>
          </Row>
        ) : null}
      </dl>

      <Lines bill={bill} />

      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 border-t border-line pt-3">
        {n(bill.discount) > 0 ? (
          <Row end label="Discount">
            <Money value={-n(bill.discount)} />
          </Row>
        ) : null}
        {bill.gstScheme !== 'NONE' ? (
          <>
            <Row end label="Taxable value">
              <Money value={bill.taxable} />
            </Row>
            <Row end label={bill.gstScheme === 'COMPOSITION' ? 'GST (composition)' : 'GST'}>
              <Money value={tax} />
            </Row>
          </>
        ) : null}
        <Row end label={<span className="font-bold text-ink">Total</span>}>
          <span className="font-black">
            <Money value={bill.total} />
          </span>
        </Row>
        {bill.paymentMethod === 'CREDIT' && n(bill.paidAtSale) > 0 ? (
          <>
            <Row end label="Paid at the counter">
              <Money value={bill.paidAtSale} />
            </Row>
            <Row end label="Left on udhaar">
              <Money value={n(bill.total) - n(bill.paidAtSale)} tone="danger" />
            </Row>
          </>
        ) : null}
        <Row end label="Profit">
          <Money value={bill.profit} tone="ok" />
        </Row>
      </dl>

      {bill.returns && bill.returns.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="font-bold text-ink">Returns</h3>
          {bill.returns.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between rounded-lg bg-ground px-3 py-2">
              <span>
                <span className="font-mono font-semibold">CN-{billNo(r)}</span>
                <span className="ml-2 text-muted">{fmtDateTime(r.createdAt)}</span>
              </span>
              <Money value={-n(r.total)} tone="danger" />
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}

function Lines({ bill }: { bill: ShopBill }) {
  return (
    <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
      {bill.items.map((line) => (
        <li key={line.id} className="flex items-start justify-between gap-3 px-3 py-2">
          <div className="min-w-0">
            <p className="font-semibold text-ink">{line.itemName}</p>
            <p className="text-xs text-muted">
              {line.packCount && line.packName
                ? `${line.packCount} × ${line.packName}`
                : `${line.quantity} ${line.unit ?? ''}`}{' '}
              @ {rupees(line.unitPrice)}
              {line.unitBuyingPrice != null ? ` · cost ${rupees(line.unitBuyingPrice)}` : ''}
              {line.mrp != null ? ` · MRP ${rupees(line.mrp)}` : ''}
              {line.gstRate != null ? ` · GST ${Number(line.gstRate)}%` : ''}
            </p>
            {line.batchNo || (line.serials?.length ?? 0) > 0 ? (
              <p className="text-xs text-muted">
                {line.batchNo ? `Batch ${line.batchNo}` : ''}
                {(line.serials?.length ?? 0) > 0 ? ` ${line.serials?.join(', ')}` : ''}
              </p>
            ) : null}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-semibold">
              <Money value={line.lineTotal} />
            </p>
            {line.lineProfit != null ? (
              <p className="text-xs text-brand-deep">+{rupees(line.lineProfit)}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A label and its value; `end` puts the value on the right, as in a sum. */
function Row({
  label,
  end = false,
  children,
}: {
  label: ReactNode;
  end?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className={`min-w-0 text-ink ${end ? 'text-right' : ''}`}>{children}</dd>
    </>
  );
}
