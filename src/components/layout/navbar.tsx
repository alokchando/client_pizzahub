"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCog,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { useAuth } from "@/components/providers/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  authLinks,
  getDashboardHref,
  getRoleLinks,
  isLinkActive,
  publicLinks,
  roleLabels,
  routes,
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

function RoleBadge({ role, className }: { role: UserRole; className?: string }) {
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

function UserAvatar({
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

const sheetNavItemClass =
  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const role = normalizeUserRole(user?.role);
  const displayName = user ? getDisplayName(user) : "";
  const navLinks = user ? getRoleLinks(role) : publicLinks;
  const dashboardHref = getDashboardHref(role);
  const dashboardActive = isLinkActive(pathname, dashboardHref);
  const profileSettingsActive = isLinkActive(pathname, routes.profileSettings);
  const showDashboardInSheet = !navLinks.some(
    (link) => link.href === dashboardHref
  );

  const closeMobile = () => setMobileOpen(false);
  const signInActive = pathname === routes.signIn;
  const signUpActive = pathname === routes.signUp;

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logout();
      setMobileOpen(false);
      toast.success("Signed out", {
        description: "See you again soon — come back hungry!",
      });
      router.push(routes.home);
      router.refresh();
    } catch {
      toast.error("Couldn't sign you out", {
        description: "Please check your connection and try again.",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />

        {/* Desktop primary navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-pizza-red/10 font-semibold text-pizza-red"
                    : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            /* Signed-in profile dropdown */
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="group flex cursor-pointer items-center gap-2 rounded-full border border-border bg-card py-1 pr-2.5 pl-1 text-left shadow-sm transition-colors hover:border-pizza-orange/40 hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=open]:border-pizza-orange/50"
                >
                  <UserAvatar user={user} />
                  <span className="hidden max-w-28 truncate text-sm font-semibold text-foreground lg:block">
                    {displayName}
                  </span>
                  <ChevronDown
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
                    aria-hidden
                  />
                  <span className="sr-only">Open profile menu</span>
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={10}
                className="w-64 rounded-2xl p-2 shadow-xl shadow-pizza-charcoal/10 ring-1 ring-border"
              >
                <DropdownMenuLabel className="p-2 font-normal">
                  <span className="flex items-center gap-3">
                    <UserAvatar user={user} className="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-heading text-sm font-bold text-foreground">
                        {displayName}
                      </span>
                      <span className="block truncate text-xs font-normal text-muted-foreground">
                        {user.email}
                      </span>
                      <RoleBadge role={role} className="mt-1.5" />
                    </span>
                  </span>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="my-1.5" />

                <DropdownMenuGroup>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2.5 rounded-xl px-2.5 py-2 font-medium focus:bg-pizza-orange/10 focus:text-foreground"
                  >
                    <Link href={dashboardHref}>
                      <LayoutDashboard className="text-pizza-orange" aria-hidden />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-2.5 rounded-xl px-2.5 py-2 font-medium focus:bg-pizza-orange/10 focus:text-foreground"
                  >
                    <Link href={routes.profileSettings}>
                      <UserCog className="text-pizza-orange" aria-hidden />
                      Profile Settings
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1.5" />

                <DropdownMenuItem
                  variant="destructive"
                  disabled={isLoggingOut}
                  onSelect={() => void handleLogout()}
                  className="cursor-pointer gap-2.5 rounded-xl px-2.5 py-2 font-medium"
                >
                  <LogOut aria-hidden />
                  {isLoggingOut ? "Signing out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            /* Guest auth actions (desktop) */
            <div className="hidden items-center gap-2 md:flex">
              <Button
                asChild
                variant="ghost"
                size="lg"
                className={cn(
                  "h-10 rounded-full px-4 font-semibold text-foreground hover:bg-secondary",
                  signInActive && "bg-secondary"
                )}
              >
                <Link
                  href={authLinks.signIn.href}
                  aria-current={signInActive ? "page" : undefined}
                >
                  {authLinks.signIn.label}
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                className="h-10 rounded-full px-5 font-semibold shadow-md shadow-pizza-red/20"
              >
                <Link
                  href={authLinks.signUp.href}
                  aria-current={signUpActive ? "page" : undefined}
                >
                  {authLinks.signUp.label}
                </Link>
              </Button>
            </div>
          )}

          {/* Mobile navigation sheet */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 rounded-full text-foreground hover:bg-secondary md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" aria-hidden />
              </Button>
            </SheetTrigger>

            <SheetContent side="right" className="gap-0 p-0">
              <SheetHeader className="border-b border-border/70 p-5 pr-14 text-left">
                <SheetTitle className="sr-only">PizzaHub navigation</SheetTitle>
                <SheetDescription className="sr-only">
                  Browse PizzaHub pages and manage your account.
                </SheetDescription>
                <Logo />
              </SheetHeader>

              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                <div className="flex-1 p-4">
                  {user ? (
                    <div className="mb-5 flex items-center gap-3 rounded-2xl bg-muted/70 p-3">
                      <UserAvatar user={user} className="size-11" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-heading text-sm font-bold text-foreground">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        <RoleBadge role={role} className="mt-1.5" />
                      </div>
                    </div>
                  ) : null}

                  <nav aria-label="Mobile primary" className="flex flex-col gap-1">
                    {navLinks.map((link) => {
                      const active = isLinkActive(pathname, link.href);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={closeMobile}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            sheetNavItemClass,
                            active
                              ? "bg-pizza-red/10 font-semibold text-pizza-red"
                              : "text-foreground hover:bg-muted"
                          )}
                        >
                          <link.icon
                            className={cn(
                              "size-5 shrink-0",
                              active ? "text-pizza-red" : "text-muted-foreground"
                            )}
                            aria-hidden
                          />
                          {link.label}
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                {user ? (
                  <SheetFooter className="mt-auto gap-1 border-t border-border/70 p-4">
                    {showDashboardInSheet ? (
                      <Link
                        href={dashboardHref}
                        onClick={closeMobile}
                        aria-current={dashboardActive ? "page" : undefined}
                        className={cn(
                          sheetNavItemClass,
                          dashboardActive
                            ? "bg-pizza-red/10 font-semibold text-pizza-red"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        <LayoutDashboard
                          className={cn(
                            "size-5 shrink-0",
                            dashboardActive ? "text-pizza-red" : "text-muted-foreground"
                          )}
                          aria-hidden
                        />
                        Dashboard
                      </Link>
                    ) : null}
                    <Link
                      href={routes.profileSettings}
                      onClick={closeMobile}
                      aria-current={profileSettingsActive ? "page" : undefined}
                      className={cn(
                        sheetNavItemClass,
                        profileSettingsActive
                          ? "bg-pizza-red/10 font-semibold text-pizza-red"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <UserCog
                        className={cn(
                          "size-5 shrink-0",
                          profileSettingsActive ? "text-pizza-red" : "text-muted-foreground"
                        )}
                        aria-hidden
                      />
                      Profile Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      disabled={isLoggingOut}
                      className={cn(
                        sheetNavItemClass,
                        "text-destructive hover:bg-destructive/10 disabled:pointer-events-none disabled:opacity-60"
                      )}
                    >
                      <LogOut className="size-5 shrink-0" aria-hidden />
                      {isLoggingOut ? "Signing out..." : "Logout"}
                    </button>
                  </SheetFooter>
                ) : (
                  <SheetFooter className="mt-auto gap-2.5 border-t border-border/70 p-4">
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className="h-11 w-full rounded-full border-border bg-card text-base font-semibold text-foreground hover:bg-secondary"
                    >
                      <Link
                        href={routes.signIn}
                        onClick={closeMobile}
                        aria-current={signInActive ? "page" : undefined}
                      >
                        Sign In
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      className="h-11 w-full rounded-full text-base font-semibold shadow-md shadow-pizza-red/20"
                    >
                      <Link
                        href={routes.signUp}
                        onClick={closeMobile}
                        aria-current={signUpActive ? "page" : undefined}
                      >
                        <UserPlus className="size-4" aria-hidden />
                        Sign Up
                      </Link>
                    </Button>
                  </SheetFooter>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
