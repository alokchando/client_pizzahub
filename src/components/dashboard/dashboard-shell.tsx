"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, UserCog } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getDashboardLinks,
  isLinkActive,
  roleLabels,
  routes,
  type NavLink,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";
import {
  getDisplayName,
  getInitials,
  normalizeUserRole,
  type AuthUser,
  type UserRole,
} from "@/types/auth";

const roleBadgeStyles: Record<UserRole, string> = {
  customer: "bg-pizza-orange/15 text-[#b45309]",
  vendor: "bg-pizza-basil/12 text-[#276749]",
  admin: "bg-pizza-red/10 text-pizza-red-dark",
};

const navItemBase =
  "group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60";

function isDashboardLinkActive(
  pathname: string | null,
  href: string
): boolean {
  // Overview links live at the dashboard root and must not stay active on
  // nested pages like /dashboard/customer/orders.
  const overviewHrefs: string[] = [
    routes.customerDashboard,
    routes.vendorDashboard,
    routes.adminDashboard,
  ];
  if (overviewHrefs.includes(href)) return pathname === href;
  return isLinkActive(pathname, href);
}
const navItemActive = "bg-pizza-red/10 text-pizza-red";
const navItemInactive =
  "text-muted-foreground hover:bg-secondary/80 hover:text-pizza-charcoal";

function RoleBadge({
  role,
  className,
}: {
  role: UserRole;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] leading-4 font-bold tracking-wider uppercase",
        roleBadgeStyles[role],
        className
      )}
    >
      {roleLabels[role]}
    </span>
  );
}

function DashboardAvatar({
  user,
  className,
}: {
  user: AuthUser;
  className?: string;
}) {
  const name = getDisplayName(user);

  return (
    <Avatar className={cn("size-8 ring-2 ring-pizza-orange/25", className)}>
      {user.image ? (
        <AvatarImage src={user.image} alt={name} referrerPolicy="no-referrer" />
      ) : null}
      <AvatarFallback className="bg-pizza-red text-xs font-bold text-white">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

interface DashboardSidebarContentProps {
  user: AuthUser;
  displayName: string;
  role: UserRole;
  links: NavLink[];
  pathname: string | null;
  profileActive: boolean;
  isLoggingOut: boolean;
  onLogout: () => void;
  onNavigate: () => void;
}

function DashboardSidebarContent({
  user,
  displayName,
  role,
  links,
  pathname,
  profileActive,
  isLoggingOut,
  onLogout,
  onNavigate,
}: DashboardSidebarContentProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Workspace heading + signed-in profile */}
      <div className="border-b border-border/70 p-5 pr-12 lg:pr-5">
        <p className="text-[0.6875rem] font-bold tracking-[0.18em] text-pizza-orange uppercase">
          Workspace
        </p>
        <h2 className="mt-1 font-heading text-xl font-extrabold tracking-tight text-pizza-charcoal">
          {roleLabels[role]} Dashboard
        </h2>

        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border/80 bg-gradient-to-br from-pizza-orange/12 via-background to-pizza-red/8 p-3">
          <DashboardAvatar
            user={user}
            className="size-11 ring-2 ring-white shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <p
              title={displayName}
              className="truncate font-heading text-sm font-bold text-pizza-charcoal"
            >
              {displayName}
            </p>
            <p
              title={user.email}
              className="mt-0.5 truncate text-xs text-muted-foreground"
            >
              {user.email}
            </p>
            <RoleBadge role={role} className="mt-1.5" />
          </div>
        </div>
      </div>

      {/* Role-based navigation */}
      <nav
        aria-label={`${roleLabels[role]} dashboard navigation`}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-5"
      >
        <p className="px-3 pb-2 text-[0.6875rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
          Navigation
        </p>
        <ul className="space-y-1">
          {links.map((link) => {
            const active = isDashboardLinkActive(pathname, link.href);
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    navItemBase,
                    active ? navItemActive : navItemInactive
                  )}
                >
                  <Icon
                    className={cn(
                      "size-5 shrink-0 transition-colors",
                      active
                        ? "text-pizza-red"
                        : "text-muted-foreground group-hover:text-pizza-orange"
                    )}
                    aria-hidden
                  />
                  <span className="truncate">{link.label}</span>
                  {active ? (
                    <span
                      aria-hidden
                      className="ml-auto size-1.5 shrink-0 rounded-full bg-pizza-red"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Account actions */}
      <div className="mt-auto space-y-1 border-t border-border/70 bg-muted/30 p-4">
        <Link
          href={routes.profileSettings}
          onClick={onNavigate}
          aria-current={profileActive ? "page" : undefined}
          className={cn(
            navItemBase,
            profileActive ? navItemActive : navItemInactive
          )}
        >
          <UserCog
            className={cn(
              "size-5 shrink-0 transition-colors",
              profileActive
                ? "text-pizza-red"
                : "text-muted-foreground group-hover:text-pizza-orange"
            )}
            aria-hidden
          />
          <span className="truncate">Profile Settings</span>
        </Link>
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className={cn(
            navItemBase,
            "w-full text-left text-destructive hover:bg-destructive/10 focus-visible:ring-destructive/30 disabled:pointer-events-none disabled:opacity-60"
          )}
        >
          <LogOut className="size-5 shrink-0" aria-hidden />
          <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // ProtectedRoute only renders this shell for a signed-in user.
  if (!user) return null;

  const role = normalizeUserRole(user.role);
  const displayName = getDisplayName(user);
  const links = getDashboardLinks(role);
  const profileActive = isLinkActive(pathname, routes.profileSettings);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logout(routes.home);
      setMobileOpen(false);
      toast.success("Signed out", {
        description: "See you again soon — come back hungry!",
      });
      router.refresh();
    } catch {
      toast.error("Couldn't sign you out", {
        description: "Please check your connection and try again.",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const sidebarProps: DashboardSidebarContentProps = {
    user,
    displayName,
    role,
    links,
    pathname,
    profileActive,
    isLoggingOut,
    onLogout: () => void handleLogout(),
    onNavigate: () => setMobileOpen(false),
  };

  return (
    <div className="relative flex flex-1 flex-col bg-background">
      {/* Soft brand ambience behind dashboard content */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 right-0 size-80 rounded-full bg-pizza-orange/8 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 size-72 rounded-full bg-pizza-red/6 blur-3xl" />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-1 items-start">
        {/* Desktop sidebar */}
        <aside
          aria-label="Dashboard sidebar"
          className="sticky top-18 hidden h-[calc(100dvh-4.5rem)] w-72 shrink-0 flex-col overflow-hidden border-r border-border/70 bg-card/85 backdrop-blur-md lg:flex"
        >
          <DashboardSidebarContent {...sidebarProps} />
        </aside>

        {/* Mobile drawer + main content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="sticky top-18 z-30 flex h-14 items-center gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/80 lg:hidden">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Open dashboard navigation"
                  className="size-10 rounded-xl border-border bg-card text-foreground hover:bg-secondary"
                >
                  <Menu className="size-5" aria-hidden />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[19.5rem] max-w-[88vw] gap-0 border-r border-border/70 bg-card p-0 sm:max-w-[19.5rem]"
              >
                <SheetHeader className="sr-only">
                  <SheetTitle>Dashboard navigation</SheetTitle>
                  <SheetDescription>
                    Browse your {roleLabels[role].toLowerCase()} dashboard links
                    and account actions.
                  </SheetDescription>
                </SheetHeader>
                <DashboardSidebarContent {...sidebarProps} />
              </SheetContent>
            </Sheet>

            <span className="font-heading text-base font-extrabold tracking-tight text-pizza-charcoal">
              Dashboard
            </span>

            <span className="ml-auto flex min-w-0 items-center gap-2">
              <DashboardAvatar
                user={user}
                className="size-8 shrink-0 ring-2 ring-pizza-orange/25"
              />
              <span className="hidden max-w-32 truncate text-sm font-semibold text-foreground min-[380px]:block">
                {displayName}
              </span>
            </span>
          </div>

          <main
            id="dashboard-content"
            className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
