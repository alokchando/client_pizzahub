import { cn } from "@/lib/utils";
import { getOrderStatusLabel, ORDER_STATUS_META } from "@/lib/orders";
import type { OrderStatus } from "@/types/order";

export function OrderStatusBadge({
  status,
  rawStatus,
  className,
}: {
  status: OrderStatus;
  rawStatus?: string | null;
  className?: string;
}) {
  const meta = ORDER_STATUS_META[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide",
        meta.badgeClass,
        className
      )}
    >
      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {getOrderStatusLabel(status, rawStatus)}
    </span>
  );
}
