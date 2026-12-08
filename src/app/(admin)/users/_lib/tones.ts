import type { BadgeTone } from '@/components/ui';
import type { PlatformRole, SubscriptionStatus } from '@/lib/types';

/** One tone per subscription state, on the list and the detail page alike. */
export const STATUS_TONE: Record<SubscriptionStatus, BadgeTone> = {
  ACTIVE: 'ok',
  TRIAL: 'accent',
  EXPIRED: 'danger',
  CANCELLED: 'neutral',
};

export const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  ACTIVE: 'Active',
  TRIAL: 'Trial',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
};

/** SUPER_ADMIN holds the `*` wildcard, so it reads as the loudest. */
export function roleBadge(role: PlatformRole | null): { label: string; tone: BadgeTone } {
  if (role === 'SUPER_ADMIN') return { label: 'Super admin', tone: 'danger' };
  if (role === 'ADMIN') return { label: 'Admin', tone: 'accent' };
  if (role === 'USER') return { label: 'User', tone: 'neutral' };
  return { label: 'No role', tone: 'neutral' };
}
