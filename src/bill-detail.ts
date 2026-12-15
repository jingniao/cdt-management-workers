import type { BillOverviewItem } from "./aliyun";

/** Parse the stored account-bill-detail JSON; garbage -> null, never throws. */
export function parseBillDetail(raw: string | null | undefined): BillOverviewItem[] | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const items: BillOverviewItem[] = [];
    for (const entry of parsed) {
      if (entry === null || typeof entry !== "object") continue;
      const rec = entry as Record<string, unknown>;
      const product = typeof rec["product"] === "string" ? rec["product"] : "";
      const amount = Number(rec["amount"]);
      if (product && Number.isFinite(amount)) items.push({ product, amount });
    }
    return items;
  } catch {
    return null;
  }
}
