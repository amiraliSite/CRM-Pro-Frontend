"use client";

import {
  QueryClient,
  QueryClientProvider,
  hydrate,
  dehydrate,
  type DehydratedState,
} from "@tanstack/react-query";
import * as React from "react";

/**
 * تسک ۶۳ — پایداری داده‌ها + سرعت:
 *
 * قبل: کش React Query فقط در حافظه بود؛ با هر رفرش صفحه همه‌چیز خالی می‌شد و
 * تا آماده‌شدن سرور (استارت سرد تا ۴۶ ثانیه‌ای Render) کاربر به اسکلت خالی
 * نگاه می‌کرد و نوارهای «یادداشت مدیر» هم غیب می‌شدند.
 *
 * حالا: آخرین وضعیت موفق همه‌ی query ها هر بار در localStorage ذخیره می‌شود و
 * موقع باز شدن سایت بلافاصله hydrate می‌شود — داده‌ها از «اولین فریم» روی صفحه‌اند
 * و در پس‌زمینه از سرور تازه می‌شوند (stale-while-revalidate). یعنی:
 * - سرعت احساس‌شده تقریباً آنی است حتی وقتی سرور سرد است؛
 * - هیچ داده‌ای «برنمی‌گردد» یا خالی نمی‌شود چون کش فقط با پاسخ موفق عوض می‌شود؛
 * - کلید کش تاریخ‌دار است (۷ روز) تا داده‌ی خیلی کهنه هم نشان داده نشود.
 */

const CACHE_KEY = "crm-query-cache-v1";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // یک هفته

function readCache(): DehydratedState | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DehydratedState & { timestamp?: number };
    if (!parsed || !Array.isArray(parsed.queries)) return null;
    if (parsed.timestamp && Date.now() - parsed.timestamp > MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistCache(client: QueryClient) {
  try {
    if (typeof window === "undefined") return;
    const state = dehydrate(client, {
      shouldDehydrateQuery: (q) => q.state.status === "success",
    });
    const payload = JSON.stringify({ ...state, timestamp: Date.now() });
    // سقف محافظتی ~۲ مگابایت — اگر کش بیش از حد بزرگ شد همان بار ذخیره نمی‌کنیم
    if (payload.length <= 2_000_000) window.localStorage.setItem(CACHE_KEY, payload);
  } catch {
    /* حافظه پر/خصوصی — بی‌اهمیت */
  }
}

export function CrmQueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(() => {
    const c = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 15_000,
          refetchOnWindowFocus: false,
          retry: 1,
        },
      },
    });
    // بازگردانی آنی از کش — قبل از اینکه اولین query سوار شود
    const cached = readCache();
    if (cached) {
      try {
        hydrate(c, cached);
      } catch {
        /* کش خراب — نادیده گرفته می‌شود */
      }
    }
    return c;
  });

  // ذخیره‌ی خودکار با debounce — بعد از هر به‌روزرسانی موفق query ها
  // (در React Query v5 اشتراک روی QueryCache است نه روی خود client)
  React.useEffect(() => {
    const cache = client.getQueryCache();
    let timer: number | null = null;
    const scheduleSave = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        persistCache(client);
      }, 800);
    };
    const unsubscribe = cache.subscribe((event) => {
      if (event?.type === "updated") scheduleSave();
    });
    // ذخیره‌ی اولیه‌ی کش hydrate-شده هم لازم نیست — همان داده است
    return () => {
      unsubscribe();
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [client]);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
