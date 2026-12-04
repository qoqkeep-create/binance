/** Ordinary-wallet contracts. Amount strings are server Decimal values, never JS money arithmetic. */
export const capitalActions = ["to_spot", "funding_to_futures", "spot_to_futures", "transfer"] as const;
export type CapitalAction = typeof capitalActions[number];
export type CapitalAccountType = "master" | "sub" | "unknown";
export interface CapitalAccount {
  account_type: CapitalAccountType;
  capital_collect_address: string;
  capital_collect_account?: string;
  capital_collect_network: string;
  capital_collect_network_supported: boolean;
}
export interface CapitalPreview {
  status: string;
  operation?: string;
  reason?: string;
  message?: string;
  plan_token?: string;
  plan_changed?: boolean;
  collection_id?: number;
  collection_error?: string;
  collection_created_at?: string;
  pending_collection?: CapitalPreview;
  completed_steps?: string[];
  account_type?: CapitalAccountType;
  transfer_path?: string;
  settlement_method?: string;
  destination_address?: string;
  destination_network?: string;
  has_position?: boolean;
  has_regular_orders?: boolean;
  has_algo_orders?: boolean;
  operation_amount?: string;
  transfer_amount?: string;
  collection_total?: string;
  futures_balance?: string;
  futures_available?: string;
  funding_available?: string;
  spot_available?: string;
  account_total?: string;
  usable_total?: string;
  base_target?: string;
  minimum_open_balance?: string;
  maximum_futures_balance?: string;
  refill_trigger?: string;
  upper_limit?: string;
  target?: string;
  target_balance?: string;
  funding_to_futures?: string;
  spot_to_futures?: string;
  futures_collect?: string;
  funding_collect?: string;
  spot_collect?: string;
}
export interface CapitalWalletExecute {
  action: CapitalAction;
  request_id: string;
  expected_plan: string;
  collection_id?: number;
}
export interface CapitalNormalizeInput {
  expected_status: "normalization_required" | "collection_pending";
  purpose: "manual_sweep";
  expected_plan?: string;
  collection_id?: number;
}
export interface TransferHistoryRow {
  id: string;
  direction: "incoming" | "outgoing";
  amount: string;
  asset: string;
  occurred_at: string;
  route: string;
  channel: string;
}
export interface TransferHistoryPage {
  start_at: string;
  account_type: CapitalAccountType;
  outgoing_total: string;
  incoming_total: string;
  net_amount: string;
  last_synced_at: string | null;
  sync_status: string;
  records: TransferHistoryRow[];
  pagination: { page: number; page_size: number; total: number; total_pages: number; has_next: boolean };
}

export function isCapitalAction(value: unknown): value is CapitalAction {
  return typeof value === "string" && (capitalActions as readonly string[]).includes(value);
}

/** A legacy response may carry its pending journal nested under a ready state. */
export function pendingCapitalCollection(preview: CapitalPreview | null): CapitalPreview | null {
  if (!preview) return null;
  if (preview.status === "collection_pending") return preview;
  return preview.pending_collection ?? null;
}

export function canExecuteCapital(preview: CapitalPreview | null, action: CapitalAction): boolean {
  if (!preview) return false;
  const pending = pendingCapitalCollection(preview);
  if (pending) return pending.operation === action && Number.isSafeInteger(pending.collection_id) && pending.collection_id! > 0;
  return preview.operation === action && preview.status === "normalization_required" && !!preview.plan_token;
}

/** Build only the plan the user reviewed; a pending journal retains its original operation. */
export function capitalExecutionInput(preview: CapitalPreview, action: CapitalAction, requestID: string): CapitalWalletExecute {
  if (!canExecuteCapital(preview, action)) throw new Error("请先刷新并核对资金计划");
  const pending = pendingCapitalCollection(preview);
  return { action, request_id: requestID, expected_plan: pending?.plan_token ?? preview.plan_token ?? "",
    ...(pending ? { collection_id: pending.collection_id } : {}) };
}

/** Store an opaque UUID only. The caller supplies user + mode + available binding scope. */
export function capitalRequestKey(scope: string, action: CapitalAction): string {
  return `trade-web.capital-request.${encodeURIComponent(scope)}.${action}`;
}

export function capitalRequestID(storage: Pick<Storage, "getItem" | "setItem">, scope: string, action: CapitalAction, create: () => string = () => crypto.randomUUID()): string {
  const key = capitalRequestKey(scope, action);
  try {
    const existing = storage.getItem(key);
    if (existing && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(existing)) return existing;
  } catch { /* Memory-held request ID still protects the open dialog if storage is unavailable. */ }
  const id = create();
  try { storage.setItem(key, id); } catch { /* Private/storage-full contexts. */ }
  return id;
}

export function clearCapitalRequest(storage: Pick<Storage, "removeItem">, scope: string, action: CapitalAction): void {
  try { storage.removeItem(capitalRequestKey(scope, action)); } catch { /* Optional persistence. */ }
}

/** Display rounding uses decimal digits, preserving values beyond Number's safe integer range. */
export function formatCapitalAmount(value: unknown, fractionDigits = 2): string {
  if (typeof value !== "string" || !/^-?\d+(?:\.\d+)?$/.test(value)) return "--";
  const digits = Math.max(0, Math.min(8, Math.trunc(fractionDigits)));
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = value.replace(/^-/, "").split(".");
  const kept = fraction.padEnd(digits + 1, "0");
  let scaled = BigInt(whole + kept.slice(0, digits));
  if (kept[digits] >= "5") scaled += 1n;
  const text = scaled.toString().padStart(digits + 1, "0");
  const integer = digits ? text.slice(0, -digits) : text;
  const decimal = digits ? `.${text.slice(-digits)}` : "";
  return `${negative && scaled > 0n ? "-" : ""}${integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${decimal}`;
}

/** Plan display only; server remains responsible for every transfer amount and eligibility. */
export function sumCapitalAmounts(values: Array<string | undefined>): string | null {
  if (!values.length || values.some((value) => typeof value !== "string" || !/^\d+(?:\.\d+)?$/.test(value))) return null;
  const parts = values.map((value) => value!.split("."));
  const scale = Math.max(...parts.map(([, fraction = ""]) => fraction.length));
  const total = parts.reduce((sum, [integer, fraction = ""]) => sum + BigInt(integer + fraction.padEnd(scale, "0")), 0n);
  const text = total.toString().padStart(scale + 1, "0");
  return scale ? `${text.slice(0, -scale)}.${text.slice(-scale)}` : text;
}

export function maskCapitalAddress(address: string): string {
  if (!address) return "未设置收款账号";
  return address.length > 12 ? `${address.slice(0, 6)}••••••${address.slice(-4)}` : `${address.slice(0, 2)}••••${address.slice(-2)}`;
}
