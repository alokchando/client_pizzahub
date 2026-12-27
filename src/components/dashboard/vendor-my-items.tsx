"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  CircleAlert,
  DollarSign,
  ImagePlus,
  LoaderCircle,
  MapPin,
  Pencil,
  Pizza,
  Plus,
  RefreshCw,
  Search,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { FieldError } from "@/components/auth/field-error";
import { MenuItemStatusBadge } from "@/components/dashboard/menu-item-status-badge";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api";
import { pizzaCategories, type CategorySlug } from "@/lib/categories";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  ImgBbError,
  MAX_IMAGE_BYTES,
  uploadImageToImgBB,
  validateImageFile,
} from "@/lib/imgbb";
import { formatCategoryLabel, formatMenuPrice } from "@/lib/menu";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import {
  formatMenuItemDate,
  getVendorMenuStatusCounts,
  MENU_ITEM_LIMITS,
  normalizeVendorMenuItem,
  normalizeVendorMenuItemList,
  validateMenuItemDescription,
  validateMenuItemLocation,
  validateMenuItemName,
  validateMenuItemPrice,
} from "@/lib/vendor";
import { getDisplayName } from "@/types/auth";
import type {
  UpdateMenuItemInput,
  VendorMenuItem,
  VendorMenuItemStatus,
} from "@/types/vendor";

type LoadStatus = "loading" | "success" | "error";
type StatusFilter = "all" | Exclude<VendorMenuItemStatus, "unknown">;

type EditTextField = "name" | "category" | "description" | "price" | "location";
type EditFieldName = EditTextField | "image";
type EditFieldErrors = Partial<Record<EditFieldName, string>>;
type EditTouchedFields = Partial<Record<EditFieldName, boolean>>;
type SaveStage = "idle" | "uploading" | "saving";

interface UploadedImage {
  file: File;
  url: string;
}

const CATEGORY_OPTIONS: Array<{ value: CategorySlug; label: string }> =
  pizzaCategories.map(({ slug, label }) => ({ value: slug, label }));

const EDIT_FIELD_IDS: Record<EditFieldName, string> = {
  name: "edit-item-name",
  category: "edit-item-category",
  description: "edit-item-description",
  price: "edit-item-price",
  location: "edit-item-location",
  image: "edit-item-image-button",
};

const primaryActionClass =
  "h-11 rounded-full bg-pizza-red px-5 text-sm font-semibold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const inputClass =
  "h-10 rounded-xl border-input bg-background/70 px-3.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 disabled:cursor-not-allowed disabled:opacity-60";

const selectClass = cn(
  inputClass,
  "w-full appearance-none pr-10 font-medium aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
);

const textareaClass =
  "w-full min-h-[5.5rem] resize-y rounded-xl border border-input bg-background/70 px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground/60 hover:border-pizza-orange/45 focus-visible:border-pizza-orange focus-visible:ring-2 focus-visible:ring-pizza-orange/25 disabled:cursor-not-allowed disabled:opacity-60";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getEditTextFieldError(
  field: EditTextField,
  value: string
): string | undefined {
  if (field === "name") return validateMenuItemName(value);
  if (field === "category") {
    if (!value) return "Category is required.";
    if (!CATEGORY_OPTIONS.some((option) => option.value === value)) {
      return "Choose one of the six menu categories.";
    }
    return undefined;
  }
  if (field === "description") return validateMenuItemDescription(value);
  if (field === "price") return validateMenuItemPrice(value).error;
  return validateMenuItemLocation(value);
}

function resolveInitialCategory(item: VendorMenuItem): string {
  const match = CATEGORY_OPTIONS.find(
    (option) => option.value === item.categoryKey
  );
  return match ? match.value : "";
}

/* -------------------------------------------------------------------------- */
/*                                Main view                                   */
/* -------------------------------------------------------------------------- */

export function VendorMyItems() {
  const { user } = useAuth();
  const [items, setItems] = useState<VendorMenuItem[] | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [editTarget, setEditTarget] = useState<VendorMenuItem | null>(null);
  const [isEditBusy, setIsEditBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<VendorMenuItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadItems() {
      try {
        const payload = await api.get<unknown>("/api/vendor/menu", {
          signal: controller.signal,
        });
        if (!active) return;

        setItems(normalizeVendorMenuItemList(payload));
        setStatus("success");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      }
    }

    void loadItems();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  const safeItems = useMemo(() => items ?? [], [items]);
  const counts = useMemo(
    () => getVendorMenuStatusCounts(safeItems),
    [safeItems]
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return safeItems.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!query) return true;

      return (
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    });
  }, [safeItems, searchQuery, statusFilter]);

  const hasActiveFilters = statusFilter !== "all" || searchQuery.trim() !== "";

  const clearFilters = useCallback(() => {
    setStatusFilter("all");
    setSearchQuery("");
  }, []);

  const openEditDialog = useCallback((item: VendorMenuItem) => {
    setIsEditBusy(false);
    setEditTarget(item);
  }, []);

  const closeEditDialog = useCallback(() => {
    if (isEditBusy) return;
    setEditTarget(null);
  }, [isEditBusy]);

  const handleItemUpdated = useCallback((updated: VendorMenuItem) => {
    setItems((current) =>
      current
        ? current.map((item) => (item.id === updated.id ? updated : item))
        : current
    );
    setEditTarget(null);
    setIsEditBusy(false);
  }, []);

  const openDeleteDialog = useCallback((item: VendorMenuItem) => {
    setDeleteError(null);
    setDeleteTarget(item);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (isDeleting) return;
    setDeleteTarget(null);
    setDeleteError(null);
  }, [isDeleting]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await api.delete(`/api/vendor/menu/${encodeURIComponent(deleteTarget.id)}`);

      setItems((current) =>
        current ? current.filter((item) => item.id !== deleteTarget.id) : current
      );

      toast.success("Menu item deleted", {
        description: `${deleteTarget.name} has been removed from your menu.`,
      });
      setDeleteTarget(null);
      setDeleteError(null);
    } catch (error) {
      let message =
        "We couldn't delete this menu item right now. Check your connection and try again.";

      if (error instanceof ApiError) {
        if (error.isUnauthorized) {
          message =
            "Your session has expired. Please sign in again to manage your menu.";
        } else if (error.isForbidden) {
          message =
            error.message || "You don't have permission to delete this item.";
        } else if (error.status === 404) {
          message = "This menu item no longer exists.";
        } else {
          message = error.message || message;
        }
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }

      setDeleteError(message);
      toast.error("Couldn't delete menu item", { description: message });
    } finally {
      setIsDeleting(false);
    }
  }, [deleteTarget, isDeleting]);

  const displayName = user ? getDisplayName(user) : "";
  const kitchenName =
    user?.businessName?.trim() || displayName || "your kitchen";

  const filterTabs: Array<{
    key: StatusFilter;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "All", count: counts.total },
    { key: "approved", label: "Approved", count: counts.approved },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "rejected", label: "Rejected", count: counts.rejected },
    { key: "inactive", label: "Inactive", count: counts.inactive },
  ];

  return (
    <div>
      {/* Page heading */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
            <Store className="size-3.5 text-pizza-orange" aria-hidden />
            Vendor Dashboard
          </p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            My Menu Items
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Review every dish submitted by {kitchenName}, check approval
            statuses, and update or remove items anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <Button asChild variant="outline" className={secondaryActionClass}>
            <Link href={routes.vendorDashboard}>Overview</Link>
          </Button>
          <Button asChild className={primaryActionClass}>
            <Link href={routes.vendorAddItem}>
              <Plus className="size-4" aria-hidden />
              Add Menu Item
            </Link>
          </Button>
        </div>
      </header>

      {status === "loading" ? (
        <MyItemsLoadingSkeleton />
      ) : status === "error" ? (
        <MyItemsError onRetry={retry} />
      ) : safeItems.length === 0 ? (
        <MyItemsEmptyState />
      ) : (
        <>
          {/* Filter + search toolbar */}
          <section
            aria-label="Filter menu items"
            className="mt-7 rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04]"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="Filter items by status"
                className="flex flex-wrap items-center gap-2"
              >
                {filterTabs.map((tab) => {
                  const selected = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setStatusFilter(tab.key)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60",
                        selected
                          ? "border-pizza-red bg-pizza-red text-white shadow-sm shadow-pizza-red/20"
                          : "border-border bg-background/60 text-muted-foreground hover:border-pizza-orange/40 hover:text-pizza-charcoal"
                      )}
                    >
                      {tab.label}
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums",
                          selected
                            ? "bg-white/20 text-white"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search items, category, location…"
                  aria-label="Search your menu items"
                  className={cn(inputClass, "pl-10 pr-9")}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                ) : null}
              </div>
            </div>
          </section>

          <p className="mt-5 text-sm text-muted-foreground">
            Showing{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {filteredItems.length}
            </strong>{" "}
            of{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {safeItems.length}
            </strong>{" "}
            {safeItems.length === 1 ? "item" : "items"}
            {counts.pending > 0 ? (
              <>
                {" · "}
                <strong className="font-semibold text-pizza-charcoal">
                  {counts.pending}
                </strong>{" "}
                pending review
              </>
            ) : null}
          </p>

          {filteredItems.length === 0 ? (
            <section
              role="status"
              className="mt-4 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
            >
              <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
                <Search className="size-6" aria-hidden />
              </span>
              <h2 className="mt-4 font-heading text-xl font-extrabold tracking-tight text-pizza-charcoal">
                No items match your filters
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                Try a different status tab or clear your search to see all{" "}
                {safeItems.length} menu {safeItems.length === 1 ? "item" : "items"}.
              </p>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearFilters}
                  className={cn(secondaryActionClass, "mt-5")}
                >
                  Clear filters
                </Button>
              ) : null}
            </section>
          ) : (
            <>
              {/* Desktop table view */}
              <div className="mt-4 hidden overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/[0.04] lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/80 bg-muted/40 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                        <th scope="col" className="py-3.5 pr-4 pl-5">
                          Item
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Category
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Price
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Location
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Status
                        </th>
                        <th scope="col" className="py-3.5 pr-5 pl-4 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {filteredItems.map((item) => {
                        const createdDate = formatMenuItemDate(item.createdAt);
                        return (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-muted/25"
                          >
                            <td className="py-4 pr-4 pl-5 align-middle">
                              <div className="flex items-center gap-3.5">
                                <MenuItemThumb
                                  item={item}
                                  className="size-14 rounded-2xl"
                                  sizes="56px"
                                />
                                <div className="min-w-0 max-w-xs">
                                  <p className="truncate font-heading text-sm font-extrabold text-pizza-charcoal">
                                    {item.name}
                                  </p>
                                  {item.description ? (
                                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                      {item.description}
                                    </p>
                                  ) : null}
                                  {createdDate ? (
                                    <p className="mt-0.5 text-[0.6875rem] text-muted-foreground/80">
                                      Added {createdDate}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 align-middle whitespace-nowrap">
                              <span className="inline-flex rounded-full border border-border/80 bg-background/70 px-2.5 py-1 text-xs font-semibold text-pizza-charcoal">
                                {item.category}
                              </span>
                            </td>
                            <td className="px-4 py-4 align-middle font-heading text-sm font-extrabold whitespace-nowrap text-pizza-charcoal tabular-nums">
                              {formatMenuPrice(item.price)}
                            </td>
                            <td className="max-w-[11rem] px-4 py-4 align-middle text-xs text-muted-foreground">
                              <span className="flex items-center gap-1.5">
                                <MapPin
                                  className="size-3.5 shrink-0 text-pizza-orange"
                                  aria-hidden
                                />
                                <span className="truncate">
                                  {item.location || "—"}
                                </span>
                              </span>
                            </td>
                            <td className="px-4 py-4 align-middle whitespace-nowrap">
                              <MenuItemStatusBadge
                                status={item.status}
                                rawStatus={item.rawStatus}
                              />
                            </td>
                            <td className="py-4 pr-5 pl-4 align-middle whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openEditDialog(item)}
                                  aria-label={`Update ${item.name}`}
                                  className="h-9 rounded-full border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary"
                                >
                                  <Pencil className="size-3.5" aria-hidden />
                                  Update
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openDeleteDialog(item)}
                                  aria-label={`Delete ${item.name}`}
                                  className="h-9 rounded-full border-destructive/30 bg-card px-3.5 text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="size-3.5" aria-hidden />
                                  Delete
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile / tablet card view */}
              <section
                aria-label="Your menu items"
                className="mt-4 grid gap-4 sm:grid-cols-2 lg:hidden"
              >
                {filteredItems.map((item) => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    onEdit={openEditDialog}
                    onDelete={openDeleteDialog}
                  />
                ))}
              </section>
            </>
          )}
        </>
      )}

      {/* Update item modal */}
      <Dialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeEditDialog();
        }}
      >
        <DialogContent
          showCloseButton={!isEditBusy}
          className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto p-5 sm:p-6"
        >
          {editTarget ? (
            <EditMenuItemForm
              key={editTarget.id}
              item={editTarget}
              onCancel={closeEditDialog}
              onSaved={handleItemUpdated}
              onBusyChange={setIsEditBusy}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation modal */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeDeleteDialog();
        }}
      >
        <DialogContent showCloseButton={!isDeleting} className="max-w-md">
          <DialogHeader>
            <span className="mb-1 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
              <AlertTriangle className="size-6" aria-hidden />
            </span>
            <DialogTitle>Delete this menu item?</DialogTitle>
            <DialogDescription>
              {deleteTarget ? (
                <>
                  You&apos;re about to permanently remove{" "}
                  <strong className="font-semibold text-pizza-charcoal">
                    {deleteTarget.name}
                  </strong>
                  {deleteTarget.price !== null ? (
                    <>
                      {" "}
                      ({formatMenuPrice(deleteTarget.price)})
                    </>
                  ) : null}{" "}
                  from your menu. This can&apos;t be undone.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {deleteTarget ? (
            <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-muted/40 p-3">
              <MenuItemThumb
                item={deleteTarget}
                className="size-12 rounded-xl"
                sizes="48px"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading text-sm font-extrabold text-pizza-charcoal">
                  {deleteTarget.name}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {deleteTarget.category}
                  {deleteTarget.location ? ` · ${deleteTarget.location}` : ""}
                </p>
              </div>
              <MenuItemStatusBadge
                status={deleteTarget.status}
                rawStatus={deleteTarget.rawStatus}
              />
            </div>
          ) : null}

          {deleteError ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden
              />
              <span>{deleteError}</span>
            </p>
          ) : null}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={closeDeleteDialog}
              disabled={isDeleting}
              className={secondaryActionClass}
            >
              Keep Item
            </Button>
            <Button
              type="button"
              size="lg"
              onClick={() => void confirmDelete()}
              disabled={isDeleting}
              className="h-11 rounded-full bg-destructive px-5 text-sm font-bold text-white shadow-md shadow-destructive/20 hover:bg-destructive/90 focus-visible:ring-destructive/30"
            >
              {isDeleting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden
                />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              {isDeleting ? "Deleting…" : "Yes, Delete Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Update item modal                              */
/* -------------------------------------------------------------------------- */

function EditMenuItemForm({
  item,
  onCancel,
  onSaved,
  onBusyChange,
}: {
  item: VendorMenuItem;
  onCancel: () => void;
  onSaved: (updated: VendorMenuItem) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(() => resolveInitialCategory(item));
  const [description, setDescription] = useState(item.description);
  const [price, setPrice] = useState(
    item.price !== null ? String(item.price) : ""
  );
  const [location, setLocation] = useState(item.location);

  const [errors, setErrors] = useState<EditFieldErrors>({});
  const [touched, setTouched] = useState<EditTouchedFields>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newPreviewUrl, setNewPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | undefined>();
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(
    null
  );

  const [stage, setStage] = useState<SaveStage>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const isBusy = stage !== "idle";

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!newPreviewUrl) return;
    return () => URL.revokeObjectURL(newPreviewUrl);
  }, [newPreviewUrl]);

  useEffect(() => {
    onBusyChange(isBusy);
  }, [isBusy, onBusyChange]);

  const fieldValues: Record<EditTextField, string> = {
    name,
    category,
    description,
    price,
    location,
  };
  const setFieldValue: Record<
    EditTextField,
    React.Dispatch<React.SetStateAction<string>>
  > = {
    name: setName,
    category: setCategory,
    description: setDescription,
    price: setPrice,
    location: setLocation,
  };

  const handleTextChange =
    (field: EditTextField) =>
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => {
      const value = event.target.value;
      setFieldValue[field](value);
      if (formError) setFormError(null);

      if (touched[field] || errors[field]) {
        setErrors((previous) => ({
          ...previous,
          [field]: getEditTextFieldError(field, value),
        }));
      }
    };

  const handleBlur = (field: EditTextField) => () => {
    setTouched((previous) => ({ ...previous, [field]: true }));
    setErrors((previous) => ({
      ...previous,
      [field]: getEditTextFieldError(field, fieldValues[field]),
    }));
  };

  const handleImageSelect = (file: File | null | undefined) => {
    if (!file || isBusy) return;
    setTouched((previous) => ({ ...previous, image: true }));

    const fileError = validateImageFile(file);
    if (fileError) {
      setImageError(fileError);
      setErrors((previous) => ({ ...previous, image: fileError }));
      toast.error("That image won't work", { description: fileError });
      return;
    }

    setImageError(undefined);
    setErrors((previous) => ({ ...previous, image: undefined }));
    setFormError(null);
    setNewImageFile(file);
    setNewPreviewUrl(URL.createObjectURL(file));
    setUploadedImage(null);
    setUploadProgress(0);
    setIsDragging(false);
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    handleImageSelect(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) return;
    handleImageSelect(event.dataTransfer.files?.[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isBusy) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const revertImage = () => {
    if (isBusy) return;
    setNewImageFile(null);
    setNewPreviewUrl(null);
    setImageError(undefined);
    setUploadedImage(null);
    setUploadProgress(0);
    setErrors((previous) => ({ ...previous, image: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const validateAll = (): EditFieldErrors => {
    const nextErrors: EditFieldErrors = {};

    for (const field of [
      "name",
      "category",
      "description",
      "price",
      "location",
    ] as const) {
      const error = getEditTextFieldError(field, fieldValues[field]);
      if (error) nextErrors[field] = error;
    }

    if (newImageFile) {
      const fileError = validateImageFile(newImageFile);
      if (fileError) nextErrors.image = fileError;
    } else if (!item.image) {
      nextErrors.image = "Item image is required.";
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors = validateAll();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setImageError(nextErrors.image);
      setTouched({
        name: true,
        category: true,
        description: true,
        price: true,
        location: true,
        image: true,
      });
      setFormError(null);
      const firstInvalid = (
        ["name", "category", "description", "price", "location", "image"] as const
      ).find((field) => nextErrors[field]);
      if (firstInvalid) {
        document.getElementById(EDIT_FIELD_IDS[firstInvalid])?.focus();
      }
      return;
    }

    const parsedPrice = validateMenuItemPrice(price).value;
    if (parsedPrice === undefined) return;

    setErrors({});
    setImageError(undefined);
    setFormError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let imageUrl = item.image ?? undefined;

      if (newImageFile) {
        if (uploadedImage && uploadedImage.file === newImageFile) {
          imageUrl = uploadedImage.url;
          setStage("saving");
        } else {
          setStage("uploading");
          setUploadProgress(0);
          const hostedUrl = await uploadImageToImgBB(newImageFile, {
            signal: controller.signal,
            onProgress: (percent) => {
              if (mountedRef.current) setUploadProgress(percent);
            },
          });
          if (!mountedRef.current) return;
          setUploadedImage({ file: newImageFile, url: hostedUrl });
          setUploadProgress(100);
          imageUrl = hostedUrl;
          setStage("saving");
        }
      } else {
        setStage("saving");
      }

      const payload: UpdateMenuItemInput = {
        name: name.trim(),
        category,
        description: description.trim(),
        price: parsedPrice,
        location: location.trim(),
        ...(imageUrl ? { image: imageUrl } : {}),
      };

      const response = await api.patch<unknown>(
        `/api/vendor/menu/${encodeURIComponent(item.id)}`,
        payload,
        { signal: controller.signal }
      );
      if (!mountedRef.current) return;

      const normalized = normalizeVendorMenuItem(response);
      const selectedOption = CATEGORY_OPTIONS.find(
        (option) => option.value === category
      );

      const updatedItem: VendorMenuItem = normalized ?? {
        ...item,
        name: payload.name,
        category: selectedOption?.label ?? formatCategoryLabel(category),
        categoryKey: category,
        description: payload.description,
        price: payload.price,
        location: payload.location,
        image: payload.image ?? item.image,
        updatedAt: new Date().toISOString(),
      };

      toast.success("Menu item updated", {
        description: `${updatedItem.name} has been saved.`,
      });
      onSaved(updatedItem);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (!mountedRef.current) return;

      if (error instanceof ImgBbError) {
        setImageError(error.message);
        setErrors((previous) => ({ ...previous, image: error.message }));
        toast.error("Couldn't upload the new image", {
          description: error.message,
        });
      } else {
        let message =
          "We couldn't update this menu item right now. Please try again.";
        if (error instanceof ApiError) {
          if (error.isUnauthorized) {
            message =
              "Your session has expired. Please sign in again to save changes.";
          } else if (error.isForbidden) {
            message =
              error.message || "You don't have permission to update this item.";
          } else if (error.status === 404) {
            message = "This menu item no longer exists.";
          } else {
            message = error.message || message;
          }
        } else if (error instanceof Error && error.message) {
          message = error.message;
        }
        setFormError(message);
        toast.error("Couldn't update menu item", { description: message });
      }
    } finally {
      abortRef.current = null;
      if (mountedRef.current) {
        setStage("idle");
        setUploadProgress(0);
      }
    }
  };

  const activePreview = newPreviewUrl ?? item.image;
  const submitLabel =
    stage === "uploading"
      ? `Uploading image… ${uploadProgress}%`
      : stage === "saving"
        ? "Saving changes…"
        : "Save Changes";

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-pizza-orange/12 text-pizza-orange ring-1 ring-pizza-orange/25">
            <Pencil className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <DialogTitle>Update Menu Item</DialogTitle>
            <DialogDescription>
              Edit details for{" "}
              <strong className="font-semibold text-pizza-charcoal">
                {item.name}
              </strong>
              . Leave the image unchanged to keep the current photo.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{formError}</span>
          </div>
        ) : null}

        {/* Name */}
        <div>
          <Label
            htmlFor="edit-item-name"
            className="mb-1.5 text-sm font-semibold text-foreground"
          >
            Item Name <span className="text-pizza-red">*</span>
          </Label>
          <div className="relative">
            <UtensilsCrossed
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="edit-item-name"
              name="name"
              type="text"
              value={name}
              onChange={handleTextChange("name")}
              onBlur={handleBlur("name")}
              maxLength={MENU_ITEM_LIMITS.name}
              required
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "edit-item-name-error" : undefined}
              disabled={isBusy}
              className={cn(inputClass, "pl-10")}
            />
          </div>
          <FieldError id="edit-item-name-error" message={errors.name} />
        </div>

        {/* Category + Price */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label
              htmlFor="edit-item-category"
              className="mb-1.5 text-sm font-semibold text-foreground"
            >
              Category <span className="text-pizza-red">*</span>
            </Label>
            <div className="relative">
              <Pizza
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <select
                id="edit-item-category"
                name="category"
                value={category}
                onChange={handleTextChange("category")}
                onBlur={handleBlur("category")}
                required
                aria-invalid={errors.category ? true : undefined}
                aria-describedby={
                  errors.category ? "edit-item-category-error" : undefined
                }
                disabled={isBusy}
                className={cn(selectClass, "pl-10")}
              >
                <option value="" disabled>
                  Select a category
                </option>
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
            <FieldError
              id="edit-item-category-error"
              message={errors.category}
            />
          </div>

          <div>
            <Label
              htmlFor="edit-item-price"
              className="mb-1.5 text-sm font-semibold text-foreground"
            >
              Price <span className="text-pizza-red">*</span>
            </Label>
            <div className="relative">
              <DollarSign
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                id="edit-item-price"
                name="price"
                type="number"
                inputMode="decimal"
                min="0.01"
                max={MENU_ITEM_LIMITS.price}
                step="0.01"
                value={price}
                onChange={handleTextChange("price")}
                onBlur={handleBlur("price")}
                onWheel={(event) => event.currentTarget.blur()}
                required
                aria-invalid={errors.price ? true : undefined}
                aria-describedby={
                  errors.price ? "edit-item-price-error" : undefined
                }
                disabled={isBusy}
                className={cn(inputClass, "pl-10")}
              />
            </div>
            <FieldError id="edit-item-price-error" message={errors.price} />
          </div>
        </div>

        {/* Description */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <Label
              htmlFor="edit-item-description"
              className="text-sm font-semibold text-foreground"
            >
              Description <span className="text-pizza-red">*</span>
            </Label>
            <span
              className="text-xs text-muted-foreground tabular-nums"
              aria-hidden
            >
              {description.length}/{MENU_ITEM_LIMITS.description}
            </span>
          </div>
          <textarea
            id="edit-item-description"
            name="description"
            rows={3}
            value={description}
            onChange={handleTextChange("description")}
            onBlur={handleBlur("description")}
            maxLength={MENU_ITEM_LIMITS.description}
            required
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={
              errors.description ? "edit-item-description-error" : undefined
            }
            disabled={isBusy}
            className={cn(
              textareaClass,
              errors.description && "border-destructive"
            )}
          />
          <FieldError
            id="edit-item-description-error"
            message={errors.description}
          />
        </div>

        {/* Location */}
        <div>
          <Label
            htmlFor="edit-item-location"
            className="mb-1.5 text-sm font-semibold text-foreground"
          >
            Location <span className="text-pizza-red">*</span>
          </Label>
          <div className="relative">
            <MapPin
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="edit-item-location"
              name="location"
              type="text"
              value={location}
              onChange={handleTextChange("location")}
              onBlur={handleBlur("location")}
              maxLength={MENU_ITEM_LIMITS.location}
              required
              aria-invalid={errors.location ? true : undefined}
              aria-describedby={
                errors.location ? "edit-item-location-error" : undefined
              }
              disabled={isBusy}
              className={cn(inputClass, "pl-10")}
            />
          </div>
          <FieldError
            id="edit-item-location-error"
            message={errors.location}
          />
        </div>

        {/* Image */}
        <div>
          <Label
            htmlFor="edit-item-image"
            className="mb-1.5 text-sm font-semibold text-foreground"
          >
            Item Image {item.image ? null : <span className="text-pizza-red">*</span>}
          </Label>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "rounded-2xl border border-dashed p-3.5 transition-all",
              isDragging
                ? "border-pizza-orange bg-pizza-orange/5 ring-2 ring-pizza-orange/15"
                : "border-input bg-muted/30",
              (imageError || errors.image) && "border-destructive/60"
            )}
          >
            <input
              ref={fileInputRef}
              id="edit-item-image"
              name="image"
              type="file"
              accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
              onChange={handleFileInputChange}
              disabled={isBusy}
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />

            <div className="flex items-center gap-3.5">
              {activePreview ? (
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted sm:size-20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePreview}
                    alt="Menu item preview"
                    className="size-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-pizza-orange/10 text-pizza-orange sm:size-20">
                  <ImagePlus className="size-6" aria-hidden />
                </div>
              )}

              <div className="min-w-0 flex-1">
                {newImageFile ? (
                  <>
                    <p
                      title={newImageFile.name}
                      className="truncate text-sm font-semibold text-foreground"
                    >
                      {newImageFile.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatFileSize(newImageFile.size)}
                      {uploadedImage?.file === newImageFile ? (
                        <>
                          {" · "}
                          <span className="inline-flex items-center gap-1 font-semibold text-pizza-basil">
                            <Check className="size-3" aria-hidden />
                            Uploaded to ImgBB
                          </span>
                        </>
                      ) : (
                        " · Ready to upload"
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-foreground">
                      {item.image ? "Current photo" : "No photo selected"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      JPG, PNG, WEBP or GIF · up to{" "}
                      {Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB
                    </p>
                  </>
                )}

                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    id="edit-item-image-button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isBusy}
                    aria-describedby={
                      errors.image ? "edit-item-image-error" : undefined
                    }
                    className="h-8 rounded-full border-border bg-card px-3 text-xs font-semibold"
                  >
                    <RefreshCw className="size-3.5" aria-hidden />
                    {activePreview ? "Replace image" : "Upload image"}
                  </Button>
                  {newImageFile ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={revertImage}
                      disabled={isBusy}
                      className="h-8 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      Undo
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <FieldError id="edit-item-image-error" message={errors.image} />

          {stage === "uploading" ? (
            <div className="mt-2.5 rounded-xl border border-pizza-orange/25 bg-pizza-orange/[0.06] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-pizza-charcoal">
                <span className="flex items-center gap-1.5">
                  <LoaderCircle
                    className="size-3.5 animate-spin text-pizza-orange"
                    aria-hidden
                  />
                  Uploading image to ImgBB
                </span>
                <span className="tabular-nums">{uploadProgress}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Updated image upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={uploadProgress}
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-pizza-orange/15"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-pizza-orange to-pizza-red transition-[width] duration-200 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="border-t border-border/70 pt-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={isBusy}
            className={secondaryActionClass}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={isBusy}
            className={primaryActionClass}
          >
            {isBusy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Check className="size-4" aria-hidden />
            )}
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Card & helpers                               */
/* -------------------------------------------------------------------------- */

function MenuItemCard({
  item,
  onEdit,
  onDelete,
}: {
  item: VendorMenuItem;
  onEdit: (item: VendorMenuItem) => void;
  onDelete: (item: VendorMenuItem) => void;
}) {
  const createdDate = formatMenuItemDate(item.createdAt);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <MenuItemThumb
          item={item}
          className="size-full rounded-none"
          sizes="(max-width: 640px) 100vw, 50vw"
        />
        <MenuItemStatusBadge
          status={item.status}
          rawStatus={item.rawStatus}
          className="absolute top-3 right-3 shadow-sm backdrop-blur-sm"
        />
        <span className="absolute top-3 left-3 inline-flex max-w-[60%] truncate rounded-full border border-white/40 bg-card/90 px-2.5 py-1 text-[0.6875rem] font-bold text-pizza-red shadow-sm backdrop-blur-sm">
          {item.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 font-heading text-lg leading-snug font-extrabold tracking-tight break-words text-pizza-charcoal">
            {item.name}
          </h2>
          <span className="shrink-0 font-heading text-base font-extrabold text-pizza-charcoal tabular-nums">
            {formatMenuPrice(item.price)}
          </span>
        </div>

        {item.description ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {item.location ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin
                className="size-3.5 shrink-0 text-pizza-orange"
                aria-hidden
              />
              <span className="truncate">{item.location}</span>
            </span>
          ) : null}
          {createdDate ? <span>Added {createdDate}</span> : null}
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-border/70 pt-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => onEdit(item)}
            className="h-9 flex-1 rounded-full border-border bg-card text-xs font-semibold text-foreground hover:bg-secondary"
          >
            <Pencil className="size-3.5" aria-hidden />
            Update
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onDelete(item)}
            className="h-9 flex-1 rounded-full border-destructive/30 bg-card text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Delete
          </Button>
        </div>
      </div>
    </article>
  );
}

function MenuItemThumb({
  item,
  className,
  sizes,
}: {
  item: VendorMenuItem;
  className?: string;
  sizes: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!item.image || failed) {
    return (
      <div
        role="img"
        aria-label={`${item.name} — image unavailable`}
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-pizza-red/20 via-pizza-orange/15 to-pizza-cheese/25",
          className
        )}
      >
        <Pizza
          className="size-6 text-pizza-orange/65"
          strokeWidth={1.5}
          aria-hidden
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden bg-pizza-charcoal",
        className
      )}
    >
      <Image
        src={item.image}
        alt={item.name}
        fill
        unoptimized
        sizes={sizes}
        onError={() => setFailed(true)}
        className="object-cover"
      />
    </div>
  );
}

function MyItemsLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mt-7 space-y-5"
    >
      <span className="sr-only">Loading your menu items…</span>

      <div
        aria-hidden
        className="h-16 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
      />

      {/* Desktop skeleton rows */}
      <div
        aria-hidden
        className="hidden overflow-hidden rounded-3xl border border-border/70 bg-card lg:block"
      >
        <div className="divide-y divide-border/60">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 px-5 py-4">
              <div className="size-14 shrink-0 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-44 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                <div className="h-3 w-64 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              </div>
              <div className="h-6 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="h-5 w-16 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="flex gap-2">
                <div className="h-9 w-20 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                <div className="h-9 w-20 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile skeleton cards */}
      <div aria-hidden className="grid gap-4 sm:grid-cols-2 lg:hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-3xl border border-border/70 bg-card"
          >
            <div className="aspect-[16/10] animate-pulse bg-muted motion-reduce:animate-none" />
            <div className="space-y-3 p-4">
              <div className="h-5 w-2/3 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="h-3 w-full animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="h-9 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MyItemsEmptyState() {
  return (
    <section
      role="status"
      className="mt-8 flex flex-col items-center rounded-3xl border border-border/80 bg-card px-6 py-14 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
        <UtensilsCrossed className="size-8" aria-hidden />
      </span>
      <h2 className="mt-5 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        No menu items yet
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        Add your first dish to get started. Once submitted, you can track its
        approval status and edit or remove it here.
      </p>
      <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button asChild className={primaryActionClass}>
          <Link href={routes.vendorAddItem}>
            <Plus className="size-4" aria-hidden />
            Add Menu Item
          </Link>
        </Button>
        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.vendorDashboard}>Back to Overview</Link>
        </Button>
      </div>
    </section>
  );
}

function MyItemsError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        We couldn&apos;t load your menu items
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        We couldn&apos;t reach your vendor menu right now. Check your connection
        and try again in a moment.
      </p>
      <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button type="button" onClick={onRetry} className={primaryActionClass}>
          <RefreshCw className="size-4" aria-hidden />
          Try Again
        </Button>
        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.vendorDashboard}>Back to Overview</Link>
        </Button>
      </div>
    </section>
  );
}
