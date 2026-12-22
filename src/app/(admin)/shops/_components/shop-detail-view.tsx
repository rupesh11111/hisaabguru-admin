'use client';

import { ExternalLink, Package, Receipt, Trash2, Truck, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorNote,
  PageHeader,
  Person,
  Skeleton,
  StatTile,
  useToast,
} from '@/components/ui';
import { adminApi } from '@/lib/api';
import { fmtDateTime, fmtLanguage, fmtRelative } from '@/lib/format';
import { canSeeShopData, useSession } from '@/lib/session';
import type { ShopDetail } from '@/lib/types';

import { ShopMembersCard } from './shop-members-card';
import { ShopTabs } from './shop-tabs';

const nf = new Intl.NumberFormat('en-IN');

export function ShopDetailView({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { state } = useSession();

  // Each settled response remembers which shop it answered, so "loading" is derived:
  // nothing settled yet for this id.
  const [loaded, setLoaded] = useState<{ id: string; shop: ShopDetail } | null>(null);
  const [failure, setFailure] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let live = true;
    adminApi
      .getShop(id)
      .then((shop) => {
        if (live) setLoaded({ id, shop });
      })
      .catch((err: unknown) => {
        if (live) {
          setFailure({
            id,
            message: err instanceof Error ? err.message : 'Could not load the shop',
          });
        }
      });
    return () => {
      live = false;
    };
  }, [id]);

  const shop = loaded?.id === id ? loaded.shop : null;
  const error = failure?.id === id ? failure.message : null;

  const isSuper = state.status === 'authenticated' && state.user.platformRole === 'SUPER_ADMIN';
  const seesData = state.status === 'authenticated' && canSeeShopData(state.user);

  const remove = async () => {
    setDeleting(true);
    try {
      await adminApi.deleteShop(id);
      toast.success(`"${shop?.shopName ?? 'Shop'}" deleted.`);
      router.replace('/shops');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (!shop) {
    return error ? (
      <div className="flex flex-col gap-6">
        <PageHeader title="Shop" description={<BackLink />} />
        <ErrorNote message={error} />
      </div>
    ) : (
      <DetailSkeleton />
    );
  }

  const address = [
    shop.addressLine,
    shop.area,
    [shop.state, shop.pincode].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ');
  const hasMap = shop.latitude != null && shop.longitude != null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={shop.shopName}
        leading={<Avatar name={shop.shopName} photoUrl={shop.coverPhotoUrl} size="lg" />}
        description={
          <>
            <BackLink /> · {shop.shopType ? `${shop.shopType.label} · ` : ''}
            {shop.city || 'No city'} · owner {shop.ownerName}
          </>
        }
        actions={
          hasMap ? (
            <a
              href={`https://www.google.com/maps?q=${shop.latitude},${shop.longitude}`}
              target="_blank"
              rel="noreferrer">
              <Button variant="secondary" tabIndex={-1}>
                <ExternalLink />
                View on map
              </Button>
            </a>
          ) : null
        }
      />

      <ShopTabs
        shop={shop}
        canSeeData={seesData}
        overview={
          <div className="flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile label="Bills" value={nf.format(shop.counts.bills)} icon={<Receipt />} />
              <StatTile
                label="Inventory"
                value={nf.format(shop.counts.inventory)}
                icon={<Package />}
              />
              <StatTile
                label="Customers"
                value={nf.format(shop.counts.customers)}
                icon={<Users />}
              />
              <StatTile
                label="Suppliers"
                value={nf.format(shop.counts.suppliers)}
                icon={<Truck />}
              />
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-3">
              <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
                <ShopMembersCard members={shop.memberships} />
              </div>

              <div className="flex min-w-0 flex-col gap-6">
                <Card title="Details">
                  <dl className="flex flex-col gap-3 text-sm">
                    <Fact label="Owner">
                      {shop.owner ? (
                        <Link
                          href={`/users/${shop.owner.id}`}
                          className="group block hover:text-brand-deep">
                          <Person
                            name={shop.owner.name}
                            photoUrl={shop.owner.photoUrl}
                            sub={
                              <span className="tnum group-hover:underline">
                                {shop.owner.phoneNumber}
                              </span>
                            }
                          />
                        </Link>
                      ) : (
                        <span className="text-muted">No owner account</span>
                      )}
                    </Fact>
                    <Fact label="Name on bills">{shop.ownerName || '—'}</Fact>
                    <Fact label="Type">{shop.shopType?.label ?? '—'}</Fact>
                    <Fact label="GST">
                      {shop.gstScheme === undefined ? (
                        '—'
                      ) : (
                        <span className="flex flex-col items-start gap-0.5">
                          <Badge
                            label={GST_LABEL[shop.gstScheme] ?? shop.gstScheme}
                            tone={shop.gstScheme === 'NONE' ? 'neutral' : 'ok'}
                          />
                          {shop.gstin ? (
                            <span className="font-mono text-xs">{shop.gstin}</span>
                          ) : null}
                        </span>
                      )}
                    </Fact>
                    <Fact label="Bill language">{fmtLanguage(shop.billLanguage)}</Fact>
                    {shop.billPrefix ? (
                      <Fact label="Bill prefix">
                        <span className="font-mono text-xs">{shop.billPrefix}</span>
                      </Fact>
                    ) : null}
                    <Fact label="Last bill">
                      {shop.lastBillAt ? (
                        <span title={fmtDateTime(shop.lastBillAt)}>
                          {fmtRelative(shop.lastBillAt)}
                        </span>
                      ) : (
                        <span className="text-muted">No bills yet</span>
                      )}
                    </Fact>
                    <Fact label="City">{shop.city || '—'}</Fact>
                    <Fact label="Address">{address || '—'}</Fact>
                    <Fact label="UPI ID">
                      {shop.upiId ? <span className="font-mono text-xs">{shop.upiId}</span> : '—'}
                    </Fact>
                    <Fact label="Created">{fmtDateTime(shop.createdAt)}</Fact>
                    <Fact label="Shop ID">
                      <span className="font-mono text-xs break-all text-muted">{shop.id}</span>
                    </Fact>
                  </dl>
                </Card>

                <Card
                  title="Danger zone"
                  subtitle="Deleting a shop also cascades to its bills, inventory and customers.">
                  {isSuper ? (
                    <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                      <Trash2 />
                      Delete shop
                    </Button>
                  ) : (
                    <p className="text-sm text-muted">Only a SUPER_ADMIN can delete a shop.</p>
                  )}
                </Card>
              </div>
            </div>
          </div>
        }
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this shop?"
        message={`"${shop.shopName}" and all its data (${shop.counts.bills} bills, ${shop.counts.inventory} items) will be permanently deleted.`}
        confirmLabel="Delete shop"
        loading={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

const GST_LABEL: Record<string, string> = {
  NONE: 'No GST',
  COMPOSITION: 'Composition',
  REGULAR: 'Regular',
};

function BackLink() {
  return (
    <Link href="/shops" className="font-semibold text-muted hover:text-ink hover:underline">
      Shops
    </Link>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
