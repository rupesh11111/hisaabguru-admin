/**
 * API response shapes, mirroring the NestJS backend.
 *
 * Kept standalone rather than shared with the mobile app: the two clients ship on
 * different release cycles, and a shared package would couple an Expo build to a
 * Next.js one for no real benefit at this size.
 */

export type PlatformRole = 'SUPER_ADMIN' | 'ADMIN' | 'USER';
export type ShopRole = 'OWNER' | 'EMPLOYEE';
export type SubscriptionTier = string;
export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'TRIAL';

// ----- Auth -----

export type OtpRequestResponse = {
  phoneNumber: string;
  /** Only present when the backend runs with SMS disabled (dev/staging). */
  debugCode?: string;
};

export type AuthResponse = {
  accessToken: string;
  user: {
    id: string;
    phoneNumber: string;
    platformRole: PlatformRole;
    subscription: {
      tier: SubscriptionTier;
      status: SubscriptionStatus;
      expiresAt: string | null;
    };
  };
  activeShopId: string | null;
};

export type CurrentUser = {
  userId: string;
  phoneNumber: string;
  shopId: string | null;
  roleKey: string;
  platformRole: PlatformRole;
  permissions: string[];
};

// ----- Dashboard -----

/** `GET /admin/signups`: accounts made in a period, by the website page they came from. */
export type SignupPeriod = 7 | 30 | 90;
export type SignupSourceRow = {
  /** `website`, or null: opened the app directly, or made before sources were kept. */
  from: string | null;
  page: string | null;
  signups: number;
  openedShop: number;
  madeBill: number;
};
export type SignupSources = {
  days: SignupPeriod;
  since: string;
  totals: { signups: number; openedShop: number; madeBill: number; fromWebsite: number };
  rows: SignupSourceRow[];
};

export type AdminStats = {
  totals: {
    users: number;
    shops: number;
    bills: number;
    products: number;
    /** Active rows still awaiting approval. */
    pendingProducts: number;
  };
  byTier: Partial<Record<SubscriptionTier, number>>;
  byRole: Partial<Record<PlatformRole, number>>;
};

// ----- Products catalog -----

export type ProductSource =
  | 'openfoodfacts'
  | 'barcodereport'
  | 'upcitemdb'
  | 'shop'
  | 'admin'
  | 'import';
/** Only `verified` rows are ever prefilled into a shop that doesn't stock the item. */
export type ProductVerification = 'provisional' | 'verified' | 'rejected';

export type ProductListItem = {
  id: string;
  name: string;
  category: string;
  unit: string;
  /** Free text such as "100 g". What a pack holds; `unit` is how it is counted. */
  packSize: string | null;
  barcodes: string[];
  shopsStockingCount: number;
  source: ProductSource;
  verification: ProductVerification;
  /** Published by the upstream quality check, not by an admin. */
  autoVerified: boolean;
  imageUrl: string | null;
  /** Every photo, first shown first; `imageUrl` is the first of these. Absent from an older API. */
  imageUrls?: string[];
  /** How many distinct shops independently typed the same name. Ranking only. */
  consensusShops: number;
  archivedAt: string | null;
  /** Set when this row was merged into another; it is then archived for good. */
  mergedIntoId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductDetail = ProductListItem & {
  /** Absent from an older API. */
  defaultShelfLifeDays?: number | null;
  /** "Ek piece me kitna" (300, ml). The API writes `packSize` from it. Absent from an older API. */
  contentQty?: number | null;
  contentUnit?: string | null;
  /** What a shop adopting this product starts with as its pack (Bori, 50). Never propagated. */
  defaultPackName?: string | null;
  defaultPackQty?: number | null;
  mergedInto: { id: string; name: string } | null;
  /** Every photo, first shown first; `imageUrl` is the first of these. */
  imageUrls: string[];
  openFoodFactsData: Record<string, unknown> | null;
  verifiedAt: string | null;
  createdByShopId: string | null;
  consensusName: string | null;
  /**
   * Each shop's OWN snapshot plus its per-field customised flags. This is what lets
   * the admin see "Uncle Chiprs" beside "Uncle Chips" and judge typo vs rename — a
   * call no flag can make for them.
   */
  stockedBy: Array<{
    shopId: string;
    shopName: string;
    city: string;
    stockQuantity: number;
    name: string;
    category: string;
    unit: string;
    nameCustomized: boolean;
    categoryCustomized: boolean;
    unitCustomized: boolean;
    /** The shop's own photos of this item; seen by that shop only, until copied. */
    imageUrls: string[];
  }>;
};

/** What a save actually did to the shops stocking the product. */
export type CorrectionOutcome = {
  changedFields: string[];
  propagatedCount: number;
  skippedCount: number;
};

export type ProductCorrection = {
  id: string;
  before: Record<string, string>;
  after: Record<string, string>;
  changedFields: string[];
  propagatedCount: number;
  skippedCount: number;
  forced: boolean;
  reason: string | null;
  /** Null when a machine made the change — rendered as "system". */
  correctedByPhone: string | null;
  createdAt: string;
};

export type UpsertProductInput = {
  name: string;
  category: string;
  unit: string;
  /** Omit to leave it as it is; `null` clears it. Parsed into the pair below by the API. */
  packSize?: string | null;
  /** Wins over `packSize` when given. */
  contentQty?: number | null;
  contentUnit?: string | null;
  /** Both or neither; `null` clears. */
  defaultPackName?: string | null;
  defaultPackQty?: number | null;
  /** Suggested shelf life for shops, in days. Omit to leave it; `null` clears it. */
  defaultShelfLifeDays?: number | null;
  barcodes?: string[];
  /** Stored on the audit row. */
  reason?: string;
  /** Rewrite even shops that customised the field. Recorded as `forced`. */
  overrideCustomized?: boolean;
  /**
   * Cached Open*Facts record. Omit to leave whatever is stored untouched;
   * pass `null` to clear it.
   */
  openFoodFactsData?: Record<string, unknown> | null;
};

/** Server-paginated page. `total` counts every match, not just this page. */
export type ProductListPage = {
  items: Array<
    ProductListItem & {
      /** The shop whose typing created the row; null for upstream, admin, or a deleted shop. */
      createdByShop: { id: string; shopName: string } | null;
    }
  >;
  total: number;
  /** Per-tab counts under the same filters, ignoring the tab itself. */
  scopeCounts: { global: number; local: number; rejected: number; all: number };
  limit: number;
  offset: number;
};

/** global = verified (prefilled for every shop), local = pending + rejected. */
export type ProductScope = 'global' | 'local' | 'rejected';

export type ProductListParams = {
  /** Matches name, category, or an exact barcode. */
  query?: string;
  limit?: number;
  offset?: number;
  includeArchived?: boolean;
  verification?: ProductVerification;
  scope?: ProductScope;
  /** `upstream` = any third-party database (Open*Facts, barcodereport, upcitemdb). */
  source?: ProductSource | 'upstream';
  /** Wins over `includeArchived`. */
  archived?: 'active' | 'archived' | 'all';
  category?: string;
  hasBarcode?: boolean;
  hasPhoto?: boolean;
  sort?: ProductSort;
};

export type ProductSort = 'name' | 'newest' | 'shops' | 'updated';

export type MergePreview = {
  target: Pick<ProductListItem, 'id' | 'name' | 'category' | 'unit' | 'verification'>;
  /** Barcode claims that will move to the target. */
  barcodes: string[];
  shopsToMove: number;
  /** Shops stocking both: their source row stays on the archived source. */
  conflictShops: Array<{ shopId: string; shopName: string; itemName: string }>;
  openReports: number;
  newPhotos: number;
};

export type MergeResult = {
  targetId: string;
  movedBarcodes: number;
  movedShops: number;
  movedReports: number;
  conflictShops: MergePreview['conflictShops'];
};

/**
 * Bulk import reports per row rather than all-or-nothing, so one bad row in a
 * 200-row paste never blocks the other 199.
 */
export type BulkImportRowResult = {
  index: number;
  name: string;
  status: 'created' | 'updated' | 'failed';
  message?: string;
  productId?: string;
  /** Only what changed from the sheet. `packSize` is unit text moved there. */
  mapped?: {
    category?: { from: string; to: string };
    unit?: { from: string; to: string };
    packSize?: string;
  };
};

export type BulkImportResult = {
  summary: { total: number; created: number; updated: number; failed: number };
  results: BulkImportRowResult[];
};

// ----- Catalog options -----

export type CatalogOptionKind = 'CATEGORY' | 'UNIT' | 'PACK' | 'SIZE' | 'COLOUR';

/** Tol (weight), naap (volume) or gin (count). */
export type SaleStyle = 'WEIGHT' | 'VOLUME' | 'COUNT';

export type CatalogOption = {
  id: string;
  kind: CatalogOptionKind;
  /** What gets stored on items, so it is immutable once created. */
  value: string;
  labelHinglish: string;
  labelHindi: string;
  labelEnglish: string;
  sortOrder: number;
  isSystem: boolean;
  /** Added by a barcode lookup with English labels only; cleared once its labels are edited. */
  autoAdded: boolean;
  /** A unit's kind; for a category or pack, the hint that pre-picks the app's first question. */
  saleStyle: SaleStyle | null;
  /** Unit only: may an item of it hold part of one (0.78 kg)? */
  allowsFraction: boolean;
  /** Unit only: its small part and how many make one (kg → gram × 1000). */
  smallUnit: string | null;
  smallPer: number | null;
  /** Unit: sale-sheet chips. Pack: usual sizes. */
  amounts: number[];
  /** Shop type or group keys it is offered to; empty is every shop. */
  shopTypes: string[];
  /** Category only: the app turns expiry tracking on for new items of it. */
  trackExpiryDefault: boolean;
  /** Category only: the app asks IMEI / serial numbers for new items of it. */
  trackSerialDefault: boolean;
  /** Categories: the GST the app suggests for its items. The shopkeeper still confirms it. */
  gstRate: number | null;
  /** Clothes and shoes: 5% or 18% by the price of the piece; `gstRate` is then null. */
  gstByPrice: boolean;
  hsn: string | null;
  /** Units: the government's unit code (KGS, PCS) the GST Excel writes. */
  uqc: string | null;
  archivedAt: string | null;
  usage: { inventory: number; products: number };
};

export type LooseOptionFields = {
  saleStyle?: SaleStyle | null;
  allowsFraction?: boolean;
  smallUnit?: string | null;
  smallPer?: number | null;
  amounts?: number[];
};

export type CreateCatalogOptionInput = {
  kind: CatalogOptionKind;
  value: string;
  labelHinglish: string;
  labelHindi: string;
  labelEnglish: string;
  sortOrder?: number;
  shopTypes?: string[];
  /** Category only: the API refuses these two on any other kind. */
  trackExpiryDefault?: boolean;
  trackSerialDefault?: boolean;
  gstRate?: number | null;
  gstByPrice?: boolean;
  hsn?: string | null;
  uqc?: string | null;
} & LooseOptionFields;

export type UpdateCatalogOptionInput = Partial<
  Omit<CreateCatalogOptionInput, 'kind' | 'value'>
>;

// ----- Shop types -----

/** A kind of shop. No `parentKey` = our own grouping, which shopkeepers never see. */
export type ShopType = {
  key: string;
  parentKey: string | null;
  labelHinglish: string;
  labelHindi: string;
  labelEnglish: string;
  icon: string;
  features: string[];
  sortOrder: number;
  archivedAt: string | null;
  shops: number;
};

export type ShopTypeInput = Partial<Omit<ShopType, 'key' | 'archivedAt' | 'shops' | 'parentKey'>> & {
  parentKey?: string;
};

// ----- Users -----

/**
 * Who a person is. Optional because an API older than these fields leaves them out;
 * `name` and `email` are also optional in the app itself.
 */
export type PersonFields = {
  name?: string | null;
  email?: string | null;
  photoUrl?: string | null;
  /** `en`, `hi` or `hi-Latn` (Hinglish). */
  language?: string;
  /** Last sign-in or app open; null when not seen since the field existed. */
  lastActiveAt?: string | null;
  hasPassword?: boolean;
};

/** An owner or member as the shop pages show them. */
export type PersonRef = {
  id: string;
  phoneNumber: string;
  name?: string | null;
  photoUrl?: string | null;
};

export type UserListItem = PersonFields & {
  id: string;
  phoneNumber: string;
  /** First shop owned, else the first one joined. */
  primaryShop?: { id: string; shopName: string } | null;
  /** What their own first shop prints on bills; shown only when `name` is blank. */
  billName?: string | null;
  /** Null when the user row has no Role attached — the API models roles as optional. */
  platformRole: PlatformRole | null;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt: string | null;
  shopsOwned: number;
  memberships: number;
  createdAt: string;
};

export type UserDetail = Omit<UserListItem, 'memberships'> & {
  defaultShopId: string | null;
  referralCode?: string | null;
  /** Who brought this user in, when they came through a referral. */
  referredBy?: {
    id: string;
    phoneNumber: string;
    name?: string | null;
    code: string;
    status: string;
    claimedAt: string;
  } | null;
  /** Printed on their plan invoices. */
  billingName?: string | null;
  billingGstin?: string | null;
  /** When the one free autopay month was taken. */
  trialUsedAt?: string | null;
  /** Set only while password sign-in is locked after wrong tries; OTP still works. */
  passwordLockedUntil?: string | null;
  /** Phones that registered for push; the token itself is never sent. */
  devices?: Array<{ platform: 'ANDROID' | 'IOS' | string; lastSeenAt: string }>;
  memberships: Array<{
    id: string;
    shopId: string;
    shopName: string;
    city: string;
    role: ShopRole | null;
    permissions: string[];
    invitedAt: string;
    acceptedAt: string | null;
  }>;
  ownedShops: Array<{ id: string; shopName: string; city: string; createdAt: string }>;
  /** What their own first shop prints on bills; shown only when `name` is blank. */
  billName?: string | null;
};

// ----- Shops -----

export type ShopListItem = {
  id: string;
  shopName: string;
  ownerName: string;
  city: string;
  owner: PersonRef | null;
  /** Absent from an older API. */
  shopType?: { key: string; label: string };
  members: number;
  bills: number;
  items: number;
  /** Newest bill that was not cancelled; absent from an older API. */
  lastBillAt?: string | null;
  createdAt: string;
};

export type ShopDetail = {
  id: string;
  shopName: string;
  ownerName: string;
  city: string;
  /** Absent from API builds older than the shop address. */
  addressLine?: string | null;
  area?: string | null;
  state?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  upiId: string | null;
  owner: PersonRef | null;
  /** The fields below are absent from an older API. */
  shopType?: { key: string; label: string };
  gstScheme?: 'NONE' | 'COMPOSITION' | 'REGULAR' | string;
  gstin?: string | null;
  billLanguage?: string;
  billPrefix?: string;
  coverPhotoUrl?: string | null;
  timezone?: string;
  lastBillAt?: string | null;
  createdAt: string;
  counts: { bills: number; inventory: number; customers: number; suppliers: number };
  memberships: Array<{
    id: string;
    userId: string;
    phoneNumber: string;
    name?: string | null;
    photoUrl?: string | null;
    role: ShopRole | null;
    permissions: string[];
    invitedAt: string;
    acceptedAt: string | null;
  }>;
};

// ----- RBAC -----

export type ApiPermission = {
  id: string;
  key: string;
  label: string;
  description: string | null;
  category: string;
};

export type PermissionCatalog = {
  permissions: ApiPermission[];
  groups: { category: string; permissions: ApiPermission[] }[];
};

export type ApiRole = {
  id: string;
  key: string;
  label: string;
  description: string | null;
  isSystem: boolean;
  priority: number;
  permissions: string[];
  usersCount: number;
  membershipsCount: number;
};

export type CreateRoleInput = {
  key: string;
  label: string;
  description?: string;
  priority?: number;
  permissions?: string[];
};

export type UpdateRoleInput = {
  label?: string;
  description?: string;
  priority?: number;
};

// ----- Subscription plans -----

export type SubscriptionPlan = {
  id: string;
  key: string;
  label: string;
  description: string | null;
  isSystem: boolean;
  priority: number;
  maxShops: number;
  maxItemsPerShop: number;
  maxBillsPerMonth: number;
  maxEmployeesPerShop: number;
  permissions: string[];
  /** Paise, INR only (shown via `lib/money.ts`). Null = "contact us" pricing. */
  priceMonthly: number | null;
  priceYearly: number | null;
  /** The API's newer name for the same paise; `plansApi` folds it into the field above. */
  priceMonthlyPaise?: number | null;
  priceYearlyPaise?: number | null;
  /** Always INR; not used for display. */
  currency: string;
  archivedAt: string | null;
  subscribersCount: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateSubscriptionPlanInput = {
  key: string;
  label: string;
  description?: string;
  priority?: number;
  maxShops?: number;
  maxItemsPerShop?: number;
  maxBillsPerMonth?: number;
  maxEmployeesPerShop?: number;
  permissions?: string[];
  priceMonthly?: number | null;
  priceYearly?: number | null;
  currency?: string;
};

export type UpdateSubscriptionPlanInput = Partial<
  Omit<CreateSubscriptionPlanInput, 'key'>
>;

// ----- Per-user subscription -----

/** A user's current plan. Null when they've never been assigned one. */
export type UserSubscription = {
  id: string;
  userId: string;
  planId: string;
  planKey: string;
  planLabel: string;
  status: SubscriptionStatus;
  startedAt: string;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Append-only audit row. Every plan change writes one. */
export type SubscriptionHistoryEntry = {
  id: string;
  userId: string;
  planId: string;
  planKey: string;
  planLabel: string;
  status: SubscriptionStatus;
  startedAt: string;
  endedAt: string | null;
  changedById: string | null;
  changedByPhone: string | null;
  reason: string | null;
  /** Paise. */
  priceSnapshot: number | null;
  priceSnapshotPaise?: number | null;
  currencySnapshot: string | null;
  paymentRef: string | null;
  createdAt: string;
};

export type ChangeSubscriptionInput = {
  /** Either planId or planKey is required by the API. */
  planId?: string;
  planKey?: string;
  status?: SubscriptionStatus;
  /** ISO date string. `null` clears the expiry; omit to keep the current one. */
  expiresAt?: string | null;
  reason?: string;
  paymentRef?: string;
};

// ----- Database schema (SUPER_ADMIN) -----

export type SchemaColumn = {
  name: string;
  /** Physical column name; differs from `name` only under `@map`. */
  column: string;
  type: string;
  kind: 'scalar' | 'enum';
  isList: boolean;
  nullable: boolean;
  isId: boolean;
  isUnique: boolean;
  isUpdatedAt: boolean;
  default: string | null;
  references: { model: string; table: string; column: string; onDelete: string } | null;
  documentation: string | null;
};

export type SchemaRelation = {
  name: string;
  model: string;
  table: string;
  cardinality: 'many-to-one' | 'one-to-one' | 'one-to-many';
  fields: string[];
  references: string[];
  onDelete: string | null;
};

export type SchemaIndex = {
  name: string;
  unique: boolean;
  primary: boolean;
  method: string;
  definition: string;
};

export type SchemaTable = {
  model: string;
  table: string;
  documentation: string | null;
  /** Exact for small never-analysed tables (`rowCountExact`), else Postgres's estimate. */
  rowEstimate: number | null;
  rowCountExact: boolean;
  totalBytes: number | null;
  primaryKey: string[];
  columns: SchemaColumn[];
  relations: SchemaRelation[];
  indexes: SchemaIndex[];
};

export type SchemaEnum = { name: string; values: string[]; documentation: string | null };

export type DatabaseSchema = {
  generatedAt: string;
  tables: SchemaTable[];
  enums: SchemaEnum[];
};

export type TableRowsColumn = {
  column: string;
  type: string;
  kind: 'scalar' | 'enum';
  isList: boolean;
  isId: boolean;
  /** Key, foreign key or unique: a search on it is an exact, index-served match. */
  exact: boolean;
  /** Leading column of an index: searching or sorting it stays fast on big tables. */
  indexed: boolean;
  /** Secret: the cell is always `{ redacted: true }`, never the value. */
  redacted: boolean;
  sortable: boolean;
};

export type TableRowsPage = {
  table: string;
  columns: TableRowsColumn[];
  rows: Record<string, unknown>[];
  pageSize: number;
  hasMore: boolean;
  /** Pass back as `cursor` for the next page; null on the last page. */
  nextCursor: string | null;
  /** Sent on the first page only. Null when counting took too long. */
  total: number | null;
  /** `total` is Postgres's estimate (large unfiltered table). */
  totalIsEstimate: boolean;
};

export type TableRowsParams = {
  pageSize?: number;
  /** Keyset cursor from the previous page's `nextCursor`. */
  cursor?: string;
  q?: string;
  /** Search one column; all text columns when omitted. */
  column?: string;
  sort?: string;
  dir?: 'asc' | 'desc';
};

export type SqlStatus = { enabled: true } | { enabled: false; reason: string };

export type SqlResult = {
  /** In result order; names may repeat (`SELECT a.id, b.id`). */
  columns: Array<{ name: string; type: string }>;
  /** One array per row, aligned with `columns`. */
  rows: unknown[][];
  rowCount: number;
  /** More rows existed than `maxRows`; add a LIMIT or narrow the query. */
  truncated: boolean;
  maxRows: number;
  durationMs: number;
};

// ----- A shop's own business (admin, read-only) -----

/**
 * Shop money is `Decimal(12,2)` rupees in the API, sent as a number or a numeric string:
 * never paise. Show it only through `rupees()` in `lib/money.ts`.
 */
export type ShopMoney = number | string;

export type ShopPage<T, S = never> = {
  items: T[];
  nextCursor: string | null;
  /** Only on the first page: totals over everything the filter matches. */
  summary?: S;
};

export type ShopBillLine = {
  id: string;
  itemName: string;
  quantity: number;
  unit: string | null;
  packCount: number | null;
  packName: string | null;
  unitPrice: ShopMoney;
  unitBuyingPrice: ShopMoney | null;
  lineTotal: ShopMoney;
  lineProfit: ShopMoney | null;
  mrp: ShopMoney | null;
  discountShare: ShopMoney;
  gstRate: ShopMoney | null;
  hsn: string | null;
  batchNo: string | null;
  serials: string[];
};

export type ShopBill = {
  id: string;
  number: number;
  numberPrefix: string;
  customerName: string;
  customerId: string | null;
  paymentMethod: 'CASH' | 'UPI' | 'CREDIT';
  total: ShopMoney;
  totalItems: number;
  profit: ShopMoney | null;
  discount: ShopMoney;
  paidAtSale: ShopMoney;
  createdAt: string;
  cancelledAt: string | null;
  gstScheme: 'NONE' | 'REGULAR' | 'COMPOSITION';
  buyerGstin: string | null;
  taxable: ShopMoney;
  cgst: ShopMoney;
  sgst: ShopMoney;
  igst: ShopMoney;
  items: ShopBillLine[];
  returns?: Array<{
    id: string;
    number: number;
    numberPrefix: string;
    createdAt: string;
    total: ShopMoney;
    refundMethod: string;
  }>;
};

export type ShopCustomer = {
  id: string;
  name: string;
  phoneNumber: string | null;
  gstin: string | null;
  outstandingBalance: number;
  createdAt: string;
};

export type ShopLedgerEntry = {
  id: string;
  type: 'CREDIT_GIVEN' | 'REPAYMENT';
  amount: ShopMoney;
  notes: string | null;
  entryDate: string;
  paymentMode: 'CASH' | 'UPI' | null;
  billId: string | null;
};

export type ShopItem = {
  id: string;
  name: string;
  category: string;
  unit: string;
  stockQuantity: number;
  lowStockThreshold: number;
  sellingPrice: ShopMoney;
  buyingPrice: ShopMoney | null;
  mrp: ShopMoney | null;
  barcodes: string[];
};

export type ShopSupplier = {
  id: string;
  name: string;
  phoneNumber: string | null;
  gstin: string | null;
  balance: number;
};

export type ShopSupplierEntry = {
  kind: 'PURCHASE' | 'PAYMENT' | 'RETURN';
  id: string;
  at: string;
  amount: number;
  paid?: number;
  paymentMode?: 'CASH' | 'UPI' | null;
  totalItems?: number;
  quantity?: number;
  itemName?: string | null;
  note: string | null;
};

export type ShopPurchase = {
  id: string;
  purchaseDate: string;
  totalAmount: ShopMoney;
  amountPaid: ShopMoney;
  totalItems: number;
  invoiceNo: string | null;
  paymentMode: 'CASH' | 'UPI' | null;
  supplier: { id: string; name: string } | null;
};

export type ShopExpense = {
  id: string;
  category: string;
  amount: ShopMoney;
  paymentMode: 'CASH' | 'UPI';
  note: string | null;
  spentOn: string;
};

export type DayBookEntry = {
  kind:
    | 'SALE'
    | 'RETURN'
    | 'REPAYMENT'
    | 'PURCHASE'
    | 'SUPPLIER_PAYMENT'
    | 'EXPENSE'
    | 'CASH_IN'
    | 'CASH_OUT';
  id: string;
  at: string;
  amount: number;
  paid: number;
  mode: string | null;
  party: string | null;
  category: string | null;
  note: string | null;
  cashEffect: number;
};

export type CashBook = {
  hasAnchor: boolean;
  opening: number;
  flow: {
    in: { sales: number; repayments: number; ownerIn: number; total: number };
    out: {
      expenses: number;
      purchases: number;
      supplierPayments: number;
      ownerOut: number;
      returns: number;
      total: number;
    };
    net: number;
  };
  expectedClosing: number;
  counted: number | null;
  difference: number | null;
  closingNote: string | null;
};
