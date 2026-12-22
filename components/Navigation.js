"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useSitePreferences } from "@/components/SitePreferences";
import {
  ADMIN_ROLES,
  STAFF_ROLES,
  hasPermission,
} from "@/lib/permissions";

const LABELS = {
  en: {
    home: "Home",
    destinations: "Destinations",
    accommodation: "Accommodation",
    planTrip: "Plan a Trip",
    about: "About",
    login: "Login",
    register: "Register",
    dashboard: "My Dashboard",
    notifications: "Notifications",
    staff: "Staff Workspace",
    admin: "Admin",
    signOut: "Sign out",
    signingOut: "Signing outâ€¦",
    account: "Account",
    checking: "Checking accountâ€¦",
    accountError: "Account status could not be checked.",
    signOutError: "Sign out failed. Please try again.",
    signOutGeneric: "Unable to sign out. Please try again.",
    role: {
      admin: "admin",
      staff: "staff",
      reception: "reception",
    },
  },

  am: {
    home: "መነሻ",
    destinations: "መዳረሻዎች",
    accommodation: "ማረፊያዎች",
    planTrip: "ጉዞ ያቅዱ",
    about: "ስለ እኛ",
    login: "ግባ",
    register: "ይመዝገቡ",
    signingOut: "በመውጣት ላይ…",
    account: "መለያ",
    checking: "መለያን በመፈተሽ ላይ…",
    accountError: "የመለያ ሁኔታ ማረጋገጥ አልተቻለም።",
    signOutError: "መውጣት አልተሳካም። እባክዎ እንደገና ይሞክሩ።",
    signOutGeneric: "ከመለያ መውጣት አልተቻለም። እባክዎ እንደገና ይሞክሩ።",
    role: {
      admin: "አስተዳዳሪ",
      staff: "ሰራተኛ",
      reception: "ተቀባይ",
    },
  },
};

export default function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useSitePreferences();

  const t = LABELS[language] || LABELS.en;

  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const loadUser = useCallback(
    async (signal) => {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
          },
          signal,
        });

        if (response.status === 401) {
          setUser(null);
          setError("");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to check your account.");
        }

        const result = await response.json();

        setUser(result?.user ?? null);
        setError("");
      } catch (err) {
        if (err.name !== "AbortError") {
          setUser(null);
          setError(t.accountError);
        }
      } finally {
        if (!signal?.aborted) {
          setChecked(true);
        }
      }
    },
    [t.accountError],
  );

  useEffect(() => {
    const controller = new AbortController();

    // The sign-in page is intentionally public. Avoid making a session lookup
    // there when a signed-out visitor is expected, which otherwise produces
    // a noisy but harmless 401 in the browser Network/Console panels.
    if (pathname === "/login") {
      setUser(null);
      setError("");
      setChecked(true);
      return () => controller.abort();
    }

    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        void loadUser(controller.signal);
      }
    });

    return () => {
      controller.abort();
    };
  }, [loadUser, pathname]);

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);
    setError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));

        throw new Error(result.error || result.message || t.signOutError);
      }

      setUser(null);
      setChecked(true);

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.signOutGeneric);

      setSigningOut(false);
    }
  }

  const role = user?.role || "";
  const translatedRole = t.role[role] || role;

  return (
    <nav
      className="primary-navigation site-nav"
      aria-label={language === "am" ? "ዋና ማሰሻ" : "Main navigation"}
    >
      <Link href="/">{t.home}</Link>

      <Link href="/destinations">{t.destinations}</Link>

      <Link href="/accommodations">{t.accommodation}</Link>

      <Link href="/plan-trip">{t.planTrip}</Link>

      <Link href="/about">{t.about}</Link>

      {!checked ? (
        <span className="nav-status" role="status">
          {t.checking}
        </span>
      ) : !user ? (
        <>
          <Link href="/login">{t.login}</Link>
          <Link href="/register">{t.register}</Link>
        </>
      ) : (
        <>
          <Link href="/dashboard">{t.dashboard}</Link>

          <Link href="/notifications">{t.notifications}</Link>

          {(
            ADMIN_ROLES.includes(role) ||
            STAFF_ROLES.includes(role) ||
            ["staff", "reception"].includes(role)
          ) && <Link href="/staff">{t.staff}</Link>}

          {["admin", "super_admin"].includes(role) && (
            <Link href="/admin">{t.admin}</Link>
          )}

          {ADMIN_ROLES.includes(role) &&
            hasPermission(user, "organizations:read") && (
              <Link href="/admin/organizations">
                {t.organizations || "Organizations"}
              </Link>
            )}

          {(ADMIN_ROLES.includes(role) ||
            ["destination_manager", "tourism_manager"].includes(role)) &&
            hasPermission(user, "destinations:read") && (
              <Link href="/admin/destinations">
                {t.adminDestinations || "Manage destinations"}
              </Link>
            )}

          <span className="nav-user">
            {user.name || user.email || t.account}
            {" ("}
            {translatedRole}
            {")"}
          </span>

          <button
            className="nav-button"
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? t.signingOut : t.signOut}
          </button>
        </>
      )}

      {error && (
        <span
          className="error-message nav-error"
          role="alert"
          aria-live="polite"
        >
          {error}
        </span>
      )}
    </nav>
  );
}
