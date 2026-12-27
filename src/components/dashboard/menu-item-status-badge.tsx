import { cn } from "@/lib/utils";
import {
  getVendorMenuItemStatusLabel,
  VENDOR_MENU_ITEM_STATUS_META,
} from "@/lib/vendor";
import type { VendorMenuItemStatus } from "@/types/vendor";

export function MenuItemStatusBadge({
  status,
  rawStatus,
  className,
}: {
  status: VendorMenuItemStatus;
  rawStatus?: string | null;
  className?: string;
}) {
  const meta = VENDOR_MENU_ITEM_STATUS_META[status];

  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide whitespace-nowrap",
        meta.badgeClass,
        className
      )}
    >
      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {getVendorMenuItemStatusLabel(status, rawStatus)}
    </span>
  );
}
