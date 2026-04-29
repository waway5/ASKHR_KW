"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const MIN_VISIBLE_MS = 350;

export function RouteTransitionLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const startedAtRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleNavigationStart = () => {
      startedAtRef.current = Date.now();
      setActive(true);
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (anchor.target === "_blank") return;
      if (anchor.hasAttribute("download")) return;

      const nextUrl = new URL(anchor.href, window.location.href);
      if (nextUrl.origin !== window.location.origin) return;

      const currentPath = `${window.location.pathname}${window.location.search}`;
      const nextPath = `${nextUrl.pathname}${nextUrl.search}`;
      if (currentPath === nextPath) return;

      handleNavigationStart();
    };

    document.addEventListener("app:navigation-start", handleNavigationStart as EventListener);
    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("app:navigation-start", handleNavigationStart as EventListener);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, []);

  useEffect(() => {
    if (!active) return;

    const elapsed = Date.now() - startedAtRef.current;
    const remaining = Math.max(MIN_VISIBLE_MS - elapsed, 0);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setActive(false);
      timeoutRef.current = null;
    }, remaining);
  }, [pathname, searchParams, active]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={
        "pointer-events-none fixed left-0 right-0 top-0 z-[100] transition-opacity duration-200 " +
        (active ? "opacity-100" : "opacity-0")
      }
    >
      <div className="h-1 w-full overflow-hidden bg-purple-200/70">
        <div className="route-loader-bar h-full w-1/3 rounded-r-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600" />
      </div>
    </div>
  );
}
