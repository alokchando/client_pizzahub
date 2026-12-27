"use client";

import { useCallback, useEffect, useRef, type MouseEvent } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/providers/auth-provider";
import { getMenuItemHref } from "@/lib/menu";
import { routes } from "@/lib/navigation";

/**
 * Wires a menu item's "View Details" link.
 *
 * Signed-in visitors go straight to the item's details page. Guests are sent
 * to `/sign-in` instead. If the initial session check is still in flight when
 * the link is clicked, the navigation waits for it to settle so a signed-in
 * visitor is never bounced to the sign-in screen.
 */
export function useMenuItemLink(id: string) {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const href = getMenuItemHref(id);
  const pendingHrefRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    const pendingHref = pendingHrefRef.current;
    if (!pendingHref) return;

    pendingHrefRef.current = null;
    router.push(user ? pendingHref : routes.signIn);
  }, [isLoading, router, user]);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      // Let browser / OS shortcuts (new tab, copy link, etc.) behave normally.
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      if (isLoading) {
        event.preventDefault();
        pendingHrefRef.current = href;
        return;
      }

      if (!user) {
        event.preventDefault();
        router.push(routes.signIn);
      }
    },
    [href, isLoading, router, user]
  );

  return {
    href,
    onClick: handleClick,
    isSignedIn: Boolean(user),
  };
}
