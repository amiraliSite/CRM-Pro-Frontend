"use client";

import * as React from "react";
import { useCrmStore, type AuthUser } from "@/lib/crm/store";
import { apiUrl } from "@/lib/api-base";

export const TOKEN_KEY = "crm_token";
/**
 * تسک ۶۳ — کش کاربر: ورود آنی بدون انتظار برای سرور سرد.
 * اگر توکن و کاربرِ کش‌شده موجود باشد، همان لحظه «authed» می‌شود و /api/auth/me
 * در پس‌زمینه تأیید می‌شود؛ خطای شبکه (سرور در حال استارت) session را نمی‌شکند،
 * فقط ۴۰۱ واقعی (توکن باطل) کاربر را به مهمان برمی‌گرداند.
 */
const USER_KEY = "crm_user_v1";

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) || "";
}

function loadCachedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw) as AuthUser;
    return u && typeof u === "object" ? u : null;
  } catch {
    return null;
  }
}

function cacheUser(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    /* بی‌اهمیت */
  }
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function authedFetch(url: string, init?: RequestInit): Promise<Response> {
  const token = getToken();
  return fetch(apiUrl(url), {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
}

/** Boots the auth session once on app mount. */
export function useAuthBoot() {
  const { setAuthState, setUser } = useCrmStore();

  React.useEffect(() => {
    let cancelled = false;

    async function boot() {
      const token = getToken();
      if (!token) {
        if (!cancelled) setAuthState("guest");
        return;
      }
      // ورود آنی از کش — بدون منتظرِ ماندن برای استارت سرد سرور
      const cached = loadCachedUser();
      if (cached && !cancelled) {
        setUser(cached);
        setAuthState("authed");
      }
      try {
        const res = await fetch(apiUrl("/api/auth/me"), {
          headers: { Authorization: `Bearer ${token}` },
        });
        // ۴۰۱/۴۰۳ = توکن واقعاً باطل است؛ بقیه‌ی خطاها (مثلاً ۵۰۳ حین استارت
        // سرد) به معنی بی‌اعتباری session نیستند — کش می‌ماند و بعداً تلاش می‌شود
        if (res.status === 401 || res.status === 403) throw new Error("unauthorized");
        if (!res.ok) return;
        const data = (await res.json()) as { user: AuthUser };
        cacheUser(data.user);
        if (!cancelled) {
          setUser(data.user);
          setAuthState("authed");
        }
      } catch {
        if (cached) return; // سرور در دسترس نبود ولی session قبلی معتبر می‌ماند
        clearToken();
        cacheUser(null);
        if (!cancelled) {
          setUser(null);
          setAuthState("guest");
        }
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, [setAuthState, setUser]);
}

/** Handles a successful login response. */
export function completeLogin(token: string, user: AuthUser) {
  setToken(token);
  cacheUser(user);
  const { setUser, setAuthState } = useCrmStore.getState();
  setUser(user);
  setAuthState("authed");
}

/**
 * Full logout: closes the attendance session (check-out) on the server
 * (best-effort), then clears the local token. After this the guest flow
 * (welcome slides → login) takes over.
 */
export async function requestLogout(): Promise<void> {
  try {
    const token = getToken();
    if (token) {
      await fetch(apiUrl("/api/auth/logout"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        keepalive: true,
      }).catch(() => undefined);
    }
  } finally {
    clearToken();
    cacheUser(null);
    const { setUser, setAuthState } = useCrmStore.getState();
    setUser(null);
    setAuthState("guest");
  }
}
