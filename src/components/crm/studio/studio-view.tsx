"use client";

/**
 * تسک ۶۰ — «استودیوی محتوا»: رابط CMS مخفی مخصوص کدنویس پروژه.
 *
 * - جای آن در هیچ منویی نیست؛ فقط با لینک مخفی #/studio باز می‌شود
 *   (صفحه‌ی اصلی app/page.tsx هش آدرس را چک می‌کند و به‌جای کل CRM این را می‌گذارد).
 * - دروازه‌ی رمز: رمز در سرور (env: STUDIO_SECRET) است؛ توکن یک‌ساله در
 *   localStorage می‌ماند — با ری‌استارت لپ‌تاپ هم لازم نیست دوباره رمز بزنی.
 * - محتوا در دیتابیس سرور ذخیره می‌شود (نه مرورگر) — پس تغییرات با ری‌استارت
 *   لپ‌تاپ/مرورگر پاک نمی‌شوند و چرخه‌ی بکاپ Render هم آن‌ها را به GitHub می‌برد.
 * - تم استودیو همیشه تیره است — مستقل از تم سایت؛ ظاهر «ابزار کدنویس».
 */

import * as React from "react";
import {
  StickyNote,
  Lock,
  LogOut,
  ExternalLink,
  Save,
  RotateCcw,
  Search,
  Terminal,
  Eye,
  EyeOff,
  Braces,
  MousePointerClick,
  ListTree,
  ScanLine,
  RefreshCw,
  DatabaseBackup,
  FolderUp,
} from "lucide-react";
import { SECTIONS, sectionMeta } from "@/lib/crm/sections";
import { apiUrl } from "@/lib/api-base";
import { cn } from "@/lib/utils";
import { collectTexts, type OverrideMap } from "@/lib/cms/live";

type Entry = {
  key: string;
  title: string | null;
  body: string | null;
  enabled: boolean;
  updatedAt: string;
};
type ContentMap = Record<string, Entry>;

const TOKEN_KEY = "crm-studio-token";

type Draft = { title: string; body: string; enabled: boolean };

function readToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

async function studioFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(apiUrl(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-studio-token": readToken(),
      ...(init?.headers || {}),
    },
  });
}

function faDate(iso: string | undefined): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/* ─────────────── دروازه‌ی رمز ─────────────── */

function Gate({ onOpen }: { onOpen: (token: string) => void }) {
  const [pass, setPass] = React.useState("");
  const [show, setShow] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [shake, setShake] = React.useState(0);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!pass.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(apiUrl("/api/studio/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pass }),
      });
      if (!res.ok) {
        setError("رمز استودیو درست نیست — دوباره تلاش کن");
        setShake((s) => s + 1);
        return;
      }
      const data = await res.json();
      window.localStorage.setItem(TOKEN_KEY, data.token);
      onOpen(data.token);
    } catch {
      setError("ارتباط با سرور برقرار نشد — اینترنت/سرور را چک کن");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      {/* هاله‌های نوری پس‌زمینه */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 right-1/4 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      <form
        key={shake}
        onSubmit={submit}
        className={cn(
          "relative w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.04] p-7 shadow-2xl backdrop-blur-xl",
          shake && "studio-shake"
        )}
      >
        <div className="mb-5 flex items-center justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-lg shadow-teal-500/30">
            <Terminal className="h-7 w-7 text-white" aria-hidden />
          </div>
        </div>
        <h1 className="text-center text-xl font-black text-white">استودیوی محتوا</h1>
        <p className="mt-1.5 text-center text-xs leading-5 text-slate-400">
          ابزار خصوصی کدنویس پروژه — در هیچ منویی نیست.
          <br />
          رمز ورود فقط دست خود کدنویس است.
        </p>

        <div className="relative mt-6">
          <input
            type={show ? "text" : "password"}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="رمز استودیو"
            dir="ltr"
            autoFocus
            className="w-full rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-left font-mono text-sm text-white placeholder:text-slate-500 focus:border-teal-400/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}
            className="absolute inset-y-0 left-3 my-auto h-6 w-6 text-slate-500 hover:text-slate-300"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-xs font-bold text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !pass.trim()}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-teal-500 to-emerald-600 py-3 text-sm font-black text-white shadow-lg shadow-teal-500/25 transition hover:shadow-xl hover:shadow-teal-500/35 disabled:opacity-40"
        >
          <Lock className="h-4 w-4" aria-hidden />
          {busy ? "در حال بررسی..." : "ورود به استودیو"}
        </button>
      </form>
    </div>
  );
}

/* ─────────────── پیش‌نمایش زنده‌ی نوار و عنوان ─────────────── */

function LivePreview({ draft, meta }: { draft: Draft; meta: (typeof SECTIONS)[number] }) {
  const body = draft.enabled ? draft.body.trim() : "";
  const title = draft.enabled ? draft.title.trim() : "";
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
      <div className="mb-3 flex items-center gap-2 text-[11px] font-bold text-slate-400">
        <Eye className="h-3.5 w-3.5" aria-hidden />
        پیش‌نمایش زنده — همان چیزی که کاربران سایت می‌بینند
      </div>
      <div className="rounded-xl bg-white/[0.03] p-4">
        {body ? (
          <div className="mb-3 rounded-2xl border border-amber-500/30 bg-gradient-to-l from-amber-950/40 via-yellow-950/30 to-orange-950/40 p-4">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-amber-300">
              <StickyNote className="h-4 w-4" aria-hidden />
              یادداشت مدیر
            </div>
            <div className="whitespace-pre-wrap text-sm leading-7 text-amber-100">{body}</div>
          </div>
        ) : (
          <p className="mb-3 text-xs text-slate-500">— بدون نوار «یادداشت مدیر» (متنی ثبت نشده) —</p>
        )}
        <div className="text-center">
          <p className="text-[10px] font-bold text-teal-300/70">{title ? "شرکت هلدینگ مهر" : "شرکت هلدینگ مهر"}</p>
          <h2 className="mt-1 text-lg font-black text-white">
            {title || <span className="text-slate-500">{meta.defaultTitle}</span>}
          </h2>
          {!title && <p className="mt-1 text-[10px] text-slate-500">عنوان پیش‌فرض کد</p>}
        </div>
      </div>
    </div>
  );
}

/* ─────────────── استودیوی اصلی ─────────────── */

/** تسک ۶۲ — کلید ریشه‌ی هدر سایت (برچسب‌های منو و متن‌های ثابت هدر) */
const SHELL_KEY = "app-shell";

type ElementItem = {
  addr: string;
  domText: string; // متن فعلی DOM هنگام اسکن
  orig: string; // متن پیش‌فرض کد
  saved: string | null; // override ذخیره‌شده (null = پیش‌فرض)
  stale?: boolean; // در آخرین اسکن در صفحه پیدا نشد
};

/**
 * تسک ۶۲ — پنل «عناصر صفحه»: همه‌ی متن‌های هر بخش، مورد به مورد.
 * یک iframe پیش‌نمایش زنده‌ی همان سایت را باز می‌کند، با __crmSetView بین
 * بخش‌ها پیمایش می‌کند و موجودی متن‌ها را با همان الگوریتم آدرس‌دهی موتور
 * CMS برمی‌دارد. هر مورد یک فیلد ویرایش دارد؛ ذخیره = فعال برای همه‌ی کاربران
 * (پیش‌نمایش همان لحظه با postMessage تازه می‌شود).
 */
function ElementsPane({
  selected,
  siteUrl,
  ovFull,
  setOvFull,
  flash,
}: {
  selected: string;
  siteUrl: string;
  ovFull: OverrideMap;
  setOvFull: React.Dispatch<React.SetStateAction<OverrideMap>>;
  flash: (kind: "ok" | "err", msg: string) => void;
}) {
  const [scope, setScope] = React.useState<"section" | "shell">("section");
  const [inventory, setInventory] = React.useState<Record<string, ElementItem[]>>({});
  const [scanning, setScanning] = React.useState(false);
  const [progress, setProgress] = React.useState<{ done: number; total: number } | null>(null);
  const [elQuery, setElQuery] = React.useState("");
  const [draftsEl, setDraftsEl] = React.useState<Record<string, string>>({});
  const [rowBusy, setRowBusy] = React.useState<string | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);

  const view = scope === "shell" ? SHELL_KEY : selected;
  const viewMeta = scope === "shell" ? null : sectionMeta(view);
  const ovRef = React.useRef(ovFull);
  ovRef.current = ovFull;
  const invRef = React.useRef(inventory);
  invRef.current = inventory;

  const iframeDoc = () => iframeRef.current?.contentDocument ?? null;
  const iframeWin = () =>
    iframeRef.current?.contentWindow as (Window & { __crmSetView?: (v: string) => void }) | null;

  const waitUntil = async (fn: () => boolean, timeout: number) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      if (fn()) return true;
      await new Promise((r) => setTimeout(r, 120));
    }
    return fn();
  };

  /** پیمایش به یک بخش داخل iframe و برداشت کامل متن‌هایش */
  const scanOne = React.useCallback(
    async (viewKey: string) => {
      const w = iframeWin();
      if (!w) return;
      const booted = await waitUntil(
        () =>
          typeof w.__crmSetView === "function" &&
          !!iframeDoc()?.querySelector("[data-cms-root]"),
        20000
      );
      if (!booted) return;
      if (viewKey !== SHELL_KEY) w.__crmSetView?.(viewKey);
      const ready = await waitUntil(
        () => !!iframeDoc()?.querySelector(`[data-cms-root="${viewKey}"]`),
        6000
      );
      if (!ready) return;
      await new Promise((r) => setTimeout(r, 500)); // صبر برای داده‌های async
      const doc = iframeDoc();
      const root = doc?.querySelector(`[data-cms-root="${viewKey}"]`);
      if (!doc || !root) return;
      const texts = collectTexts(root);
      const ov = ovRef.current[viewKey] || {};
      const items: ElementItem[] = texts.map((t) => ({
        addr: t.addr,
        domText: t.text,
        orig: ov[t.addr]?.orig ?? t.text,
        saved: ov[t.addr]?.text ?? null,
      }));
      // تسک ۶۳/۶۴ — بازساخت خطِ پایه (rebase): اگر متنِ فعلیِ کد با «orig» ثبت‌شده
      // نخواند (کد بعداً عوض شده یا متن داینامیک است)، override گاردِ اطمینان را
      // از دست می‌داد و متنِ ویرایش‌شده «برمی‌گشت». حالا علاوه بر به‌روزرسانیِ
      // orig، فلگ dyn هم فعال می‌شود تا با تغییر داده/کد «هرگز» برنگردد —
      // فقط متنِ ذخیره‌شده دست نمی‌خورد.
      const rebase: Record<string, { text: string; orig: string; dyn: boolean }> = {};
      for (const it of items) {
        if (!it.saved || it.stale) continue;
        if (it.domText !== it.orig && it.domText !== it.saved) {
          rebase[it.addr] = { text: it.saved, orig: it.domText, dyn: true };
          it.orig = it.domText;
        }
      }
      if (Object.keys(rebase).length) {
        try {
          const res = await studioFetch("/api/studio/overrides", {
            method: "PUT",
            body: JSON.stringify({ view: viewKey, changes: rebase }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data?.ok && data.viewMap) {
            const nextMap = { ...ovRef.current, [viewKey]: data.viewMap };
            setOvFull(nextMap);
            pushMapToPreview(nextMap);
          }
        } catch {
          /* شبکه ناپایدار — دفعه‌ی بعد دوباره تلاش می‌شود */
        }
      }
      // override های قدیمی که دیگر در صفحه نیستند — برای بازگردانی نگه داشته می‌شوند
      for (const [addr, v] of Object.entries(ov)) {
        if (!items.some((i) => i.addr === addr)) {
          items.push({ addr, domText: v.text, orig: v.orig, saved: v.text, stale: true });
        }
      }
      setInventory((prev) => ({ ...prev, [viewKey]: items }));
    },
    []
  );

  const scanAll = async () => {
    setScanning(true);
    const views = [SHELL_KEY, ...SECTIONS.map((s) => s.key)];
    setProgress({ done: 0, total: views.length });
    for (let i = 0; i < views.length; i++) {
      setProgress({ done: i + 1, total: views.length });
      try {
        await scanOne(views[i]);
      } catch {
        /* این بخش رد شد — بقیه ادامه */
      }
    }
    setScanning(false);
    window.setTimeout(() => setProgress(null), 1500);
  };

  // اسکن اولیه: هدر + بخش انتخاب‌شده؛ و با تعویض بخش از سایدبار، اسکن همان بخش
  React.useEffect(() => {
    void scanOne(SHELL_KEY);
    void scanOne(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (scope !== "section" || scanning) return;
    if (!invRef.current[selected]) void scanOne(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, scope]);

  const pushMapToPreview = (nextMap: OverrideMap) => {
    iframeWin()?.postMessage({ type: "crm-cms-overrides", map: nextMap }, "*");
  };

  const saveRow = async (item: ElementItem) => {
    const key = `${view}||${item.addr}`;
    const text = (draftsEl[key] ?? item.saved ?? "").trim();
    if (!text) return;
    setRowBusy(key);
    try {
      // تسک ۶۴ — اگر متنِ پیش‌فرض با متنِ فعلیِ DOM نخواند، یعنی متنِ داینامیک است
      // (درصد/شمارنده/تاریخ) → dyn=true تا تغییر با تغییر داده «هرگز» برنگردد.
      const dyn = item.domText !== item.orig;
      const res = await studioFetch("/api/studio/overrides", {
        method: "PUT",
        body: JSON.stringify({ view, changes: { [item.addr]: { text, orig: item.orig, dyn } } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        flash("err", data?.error || "ذخیره نشد — دوباره تلاش کن");
        return;
      }
      const nextMap = { ...ovRef.current, [view]: data.viewMap || {} };
      setOvFull(nextMap);
      setInventory((p) => ({
        ...p,
        [view]: (p[view] || []).map((i) => (i.addr === item.addr ? { ...i, saved: text, stale: false } : i)),
      }));
      pushMapToPreview(nextMap);
      flash("ok", "ذخیره شد ✓ — همین حالا برای همه‌ی کاربران سایت فعال است");
    } catch {
      flash("err", "ارتباط با سرور قطع شد — تغییرات ذخیره نشد");
    } finally {
      setRowBusy(null);
    }
  };

  const resetRow = async (item: ElementItem) => {
    const key = `${view}||${item.addr}`;
    setRowBusy(key);
    try {
      const res = await studioFetch("/api/studio/overrides", {
        method: "PUT",
        body: JSON.stringify({ view, changes: { [item.addr]: null } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        flash("err", data?.error || "بازگردانی نشد");
        return;
      }
      const nextMap = { ...ovRef.current, [view]: data.viewMap || {} };
      setOvFull(nextMap);
      setInventory((p) => ({
        ...p,
        [view]: (p[view] || []).map((i) =>
          i.addr === item.addr ? { ...i, saved: null, stale: false } : i
        ),
      }));
      pushMapToPreview(nextMap);
      flash("ok", "این عنصر به پیش‌فرض کد برگشت");
    } catch {
      flash("err", "ارتباط با سرور قطع شد");
    } finally {
      setRowBusy(null);
    }
  };

  const items = invRef.current[view] || [];
  const filtered = items.filter(
    (i) =>
      !elQuery.trim() ||
      i.orig.includes(elQuery) ||
      (i.saved || "").includes(elQuery) ||
      i.addr.toLowerCase().includes(elQuery.toLowerCase())
  );
  const editedCount = items.filter((i) => i.saved).length;

  return (
    <div className="space-y-4">
      {/* پیش‌نمایش زنده — همان سایت واقعی؛ اسکن‌گر بین بخش‌ها پیمایش می‌کند */}
      <div className="overflow-hidden rounded-2xl border border-indigo-500/25 bg-slate-950">
        <div className="flex items-center gap-2 border-b border-white/10 bg-white/[0.03] px-3 py-2">
          <ScanLine className={cn("h-3.5 w-3.5 text-indigo-300", scanning && "animate-pulse")} aria-hidden />
          <p className="text-[11px] font-bold text-slate-300">
            پیش‌نمایش زنده سایت {scanning && progress && (
              <b className="text-indigo-300">— اسکن خودکار: {progress.done} از {progress.total} بخش…</b>
            )}
          </p>
          <span className="ms-auto font-mono text-[9px] text-slate-500" dir="ltr">
            {view}
          </span>
        </div>
        <iframe
          ref={iframeRef}
          src={siteUrl}
          title="پیش‌نمایش زنده برای اسکن عناصر"
          className="h-72 w-full bg-white sm:h-80"
        />
      </div>

      {/* کنترل‌ها */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-900/60 p-1">
          <button
            onClick={() => setScope("section")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[11px] font-bold",
              scope === "section" ? "bg-teal-500/20 text-teal-200" : "text-slate-400 hover:text-white"
            )}
          >
            عناصر بخش: {viewMeta?.fa || "—"}
          </button>
          <button
            onClick={() => setScope("shell")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[11px] font-bold",
              scope === "shell" ? "bg-teal-500/20 text-teal-200" : "text-slate-400 hover:text-white"
            )}
          >
            هدر و منوی سایت
          </button>
        </div>
        <button
          onClick={() => void scanOne(view)}
          disabled={scanning}
          className="flex items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3.5 py-2 text-[11px] font-black text-teal-200 disabled:opacity-40"
        >
          <ScanLine className="h-3.5 w-3.5" aria-hidden />
          اسکن این صفحه
        </button>
        <button
          onClick={() => void scanAll()}
          disabled={scanning}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-indigo-500 to-violet-600 px-3.5 py-2 text-[11px] font-black text-white shadow-md shadow-indigo-500/20 disabled:opacity-40"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", scanning && "animate-spin")} aria-hidden />
          اسکن همه‌ی بخش‌ها
        </button>
        <div className="relative min-w-36 flex-1">
          <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" aria-hidden />
          <input
            value={elQuery}
            onChange={(e) => setElQuery(e.target.value)}
            placeholder="جست‌وجو در متن‌ها..."
            className="w-full rounded-xl border border-white/10 bg-slate-900/80 py-2 pe-3 ps-8 text-xs text-white placeholder:text-slate-500 focus:border-teal-400/50 focus:outline-none"
          />
        </div>
      </div>

      {/* خلاصه + فهرست عناصر */}
      {items.length > 0 && (
        <p className="text-[11px] text-slate-400">
          <b className="text-white">{items.length}</b> عنصر پیدا شد —{" "}
          <b className="text-teal-300">{editedCount}</b> مورد ویرایش‌شده
          {scope === "shell" && " (برچسب‌های منو و متن‌های هدر در همه‌ی صفحه‌ها مشترک است)"}
        </p>
      )}
      {progress && (
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-l from-indigo-500 to-teal-400 transition-all"
            style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
          />
        </div>
      )}

      <div className="space-y-2.5">
        {filtered.map((item) => {
          const key = `${view}||${item.addr}`;
          const draftVal = draftsEl[key] ?? item.saved ?? "";
          const changed = draftVal !== (item.saved ?? "");
          return (
            <div key={item.addr} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <code
                  dir="ltr"
                  className="max-w-44 truncate rounded bg-slate-900 px-2 py-1 font-mono text-[9px] text-slate-500 sm:max-w-56"
                >
                  {item.addr}
                </code>
                {item.saved ? (
                  <span className="rounded-md bg-teal-500/15 px-2 py-0.5 text-[9px] font-black text-teal-300">ویرایش‌شده</span>
                ) : (
                  <span className="text-[9px] text-slate-500">پیش‌فرض</span>
                )}
                {item.stale && (
                  <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[9px] font-bold text-amber-300">
                    در آخرین اسکن پیدا نشد
                  </span>
                )}
                <div className="ms-auto flex items-center gap-1.5">
                  <button
                    onClick={() => void saveRow(item)}
                    disabled={!changed || rowBusy === key || !draftVal.trim()}
                    className="flex items-center gap-1 rounded-lg bg-gradient-to-l from-teal-500 to-emerald-600 px-3 py-1.5 text-[10px] font-black text-white disabled:opacity-40"
                  >
                    <Save className="h-3 w-3" aria-hidden />
                    {rowBusy === key ? "..." : "ذخیره"}
                  </button>
                  <button
                    onClick={() => void resetRow(item)}
                    disabled={!item.saved || rowBusy === key}
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-bold text-slate-300 hover:text-rose-300 disabled:opacity-40"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden />
                    بازگردانی
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                پیش‌فرض کد: <b className="text-slate-400">{item.orig.slice(0, 90)}</b>
              </p>
              <textarea
                value={draftVal}
                onChange={(e) => setDraftsEl((d) => ({ ...d, [key]: e.target.value }))}
                rows={2}
                placeholder={item.orig}
                className="mt-1.5 w-full resize-y rounded-lg border border-white/10 bg-slate-900/80 px-3 py-2 text-xs leading-6 text-white placeholder:text-slate-600 focus:border-teal-400/60 focus:outline-none focus:ring-2 focus:ring-teal-500/15"
              />
            </div>
          );
        })}
        {!filtered.length && (
          <div className="rounded-xl border border-dashed border-white/15 p-6 text-center">
            <ListTree className="mx-auto mb-2 h-6 w-6 text-slate-600" aria-hidden />
            <p className="text-xs font-bold text-slate-400">
              {items.length
                ? "چیزی مطابق جست‌وجو پیدا نشد"
                : "این صفحه هنوز اسکن نشده — دکمه‌ی «اسکن این صفحه» را بزن"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function StudioView() {
  const [phase, setPhase] = React.useState<"boot" | "gate" | "ready">("boot");
  const [map, setMap] = React.useState<ContentMap>({});
  const [selected, setSelected] = React.useState("rules");
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({});
  const [query, setQuery] = React.useState("");
  const [onlyCustom, setOnlyCustom] = React.useState(false);
  const [status, setStatus] = React.useState<{ kind: "ok" | "err"; msg: string } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [bootError, setBootError] = React.useState("");
  // تسک ۶۲ — حالت ویرایش: محتوای بخش یا عناصر صفحه (مورد به مورد)
  const [mode, setMode] = React.useState<"content" | "elements">("content");
  const [ovFull, setOvFull] = React.useState<OverrideMap>({});

  const loadMap = React.useCallback(async (): Promise<boolean> => {
    // دو تلاش: سرویس رایگان Render گاهی اولین اتصال را می‌پراند (تسک ۶۰)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await studioFetch("/api/studio/content");
        if (res.status === 401) return false;
        if (!res.ok) throw new Error("bad response");
        setMap(await res.json());
        return true;
      } catch {
        if (attempt === 0) await new Promise((r) => setTimeout(r, 1500));
      }
    }
    setBootError("ارتباط با سرور برقرار نشد — یک بار دیگر تلاش کن");
    return false;
  }, []);

  // بوت: اگر توکن معتبری در localStorage هست مستقیم وارد شو (حتی بعد از ری‌استارت لپ‌تاپ)
  React.useEffect(() => {
    (async () => {
      if (!readToken()) {
        setPhase("gate");
        return;
      }
      const ok = await loadMap();
      setPhase(ok ? "ready" : "gate");
      if (ok) {
        try {
          const r = await studioFetch("/api/studio/overrides");
          if (r.ok) setOvFull(await r.json());
        } catch {
          /* نقشه خالی می‌ماند — دوباره بعد از اولین ذخیره تازه می‌شود */
        }
      }
    })();
  }, [loadMap]);

  const meta = sectionMeta(selected) || SECTIONS[0];
  const entry = map[selected];
  const draft = drafts[selected] || {
    title: entry?.title || "",
    body: entry?.body || "",
    enabled: entry?.enabled ?? true,
  };
  const dirty =
    draft.title !== (entry?.title || "") ||
    draft.body !== (entry?.body || "") ||
    draft.enabled !== (entry?.enabled ?? true);
  const isCustom = !!entry && (!!entry.title?.trim() || !!entry.body?.trim());

  const setDraft = (patch: Partial<Draft>) =>
    setDrafts((d) => ({ ...d, [selected]: { ...draft, ...patch } }));

  const flash = (kind: "ok" | "err", msg: string) => {
    setStatus({ kind, msg });
    window.setTimeout(() => setStatus(null), 4500);
  };

  /* تسک ۶۵ — پشتیبان‌گیری کامل CMS: کل محتوای بخش‌ها + همه‌ی عناصر ویرایش‌شده
     در یک فایل JSON دانلود می‌شود (حتی اگر دیتابیس/مرورگر عوض شود قابل بازیابی است) */
  const backupCms = React.useCallback(async () => {
    try {
      const [contentRes, ovRes] = await Promise.all([
        studioFetch("/api/studio/content"),
        studioFetch("/api/studio/overrides"),
      ]);
      if (!contentRes.ok || !ovRes.ok) throw new Error("bad response");
      const payload = {
        kind: "crm-pro-cms-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        content: await contentRes.json(),
        overrides: await ovRes.json(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `crm-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      flash("ok", "فایل پشتیبان کامل CMS دانلود شد ✓");
    } catch {
      flash("err", "ساخت پشتیبان ناموفق بود — دوباره تلاش کن");
    }
  }, []);

  /* بازیابی از فایل پشتیبان — همه‌ی بخش‌ها و عناصر به سرور برگردانده می‌شوند */
  const restoreCms = React.useCallback(
    async (file: File) => {
      try {
        const parsed = JSON.parse(await file.text()) as {
          kind?: string;
          content?: Record<string, { title?: string; body?: string; enabled?: boolean }>;
          overrides?: OverrideMap;
        };
        if (parsed?.kind !== "crm-pro-cms-backup") throw new Error("bad file");
        let contentCount = 0;
        for (const [key, v] of Object.entries(parsed.content ?? {})) {
          const res = await studioFetch("/api/studio/content", {
            method: "PUT",
            body: JSON.stringify({
              key,
              title: v.title ?? "",
              body: v.body ?? "",
              enabled: v.enabled ?? true,
            }),
          });
          if (res.ok) contentCount++;
        }
        let viewCount = 0;
        for (const [view, changes] of Object.entries(parsed.overrides ?? {})) {
          const res = await studioFetch("/api/studio/overrides", {
            method: "PUT",
            body: JSON.stringify({ view, changes }),
          });
          if (res.ok) viewCount++;
        }
        const ok = await loadMap();
        if (ok) {
          const r = await studioFetch("/api/studio/overrides");
          if (r.ok) setOvFull(await r.json());
        }
        flash(
          "ok",
          `بازیابی کامل شد ✓ — ${contentCount} بخش محتوا و ${viewCount} بخش عناصر`
        );
      } catch {
        flash("err", "فایل پشتیبان معتبر نیست یا بازیابی انجام نشد");
      }
    },
    [loadMap]
  );

  const save = React.useCallback(async () => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await studioFetch("/api/studio/content", {
        method: "PUT",
        body: JSON.stringify({ key: selected, title: draft.title.trim(), body: draft.body, enabled: draft.enabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash("err", data?.error || "ذخیره نشد — دوباره تلاش کن");
        return;
      }
      setMap((m) => ({ ...m, [selected]: data }));
      setDrafts((d) => {
        const next = { ...d };
        delete next[selected];
        return next;
      });
      flash("ok", "ذخیره شد ✓ — همین حالا برای همه‌ی کاربران سایت فعال است");
    } catch {
      flash("err", "ارتباط با سرور قطع شد — تغییرات ذخیره نشد");
    } finally {
      setSaving(false);
    }
  }, [draft, saving, selected]);

  // Ctrl+S / Cmd+S = ذخیره (حس ابزار کدنویس)
  React.useEffect(() => {
    if (phase !== "ready") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, dirty, save]);

  const reset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    try {
      const res = await studioFetch(`/api/studio/content?key=${encodeURIComponent(selected)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        flash("err", "بازنشانی نشد — دوباره تلاش کن");
        return;
      }
      setMap((m) => {
        const next = { ...m };
        delete next[selected];
        return next;
      });
      setDrafts((d) => {
        const next = { ...d };
        delete next[selected];
        return next;
      });
      flash("ok", "بازنشانی شد — بخش به پیش‌فرض کد برگشت");
    } catch {
      flash("err", "ارتباط با سرور قطع شد");
    }
  };

  const logout = () => {
    window.localStorage.removeItem(TOKEN_KEY);
    setPhase("gate");
  };

  const siteUrl = React.useMemo(() => {
    // لینک «نمایش سایت»: همان آدرس، بدون هش استودیو
    if (typeof window === "undefined") return "/";
    return window.location.origin + window.location.pathname;
  }, []);

  const shown = SECTIONS.filter((s) => {
    if (onlyCustom && !map[s.key]) return false;
    const q = query.trim().toLowerCase();
    return !q || s.fa.includes(query.trim()) || s.key.includes(q);
  });
  const customCount = SECTIONS.filter((s) => !!map[s.key]).length;

  if (phase === "boot") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <p className="animate-pulse text-sm text-slate-400">{bootError || "در حال باز کردن استودیو..."}</p>
        {bootError && (
          <button onClick={() => setPhase("gate")} className="mr-3 text-xs text-teal-300 underline">
            ورود با رمز
          </button>
        )}
      </div>
    );
  }
  if (phase === "gate")
    return (
      <Gate
        onOpen={async () => {
          setPhase((await loadMap()) ? "ready" : "gate");
        }}
      />
    );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      {/* هاله‌های نوری */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 right-10 h-[28rem] w-[28rem] rounded-full bg-teal-500/[0.07] blur-3xl" />
        <div className="absolute bottom-0 left-10 h-[28rem] w-[28rem] rounded-full bg-indigo-500/[0.07] blur-3xl" />
      </div>

      {/* هدر استودیو */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-md shadow-teal-500/25">
            <Terminal className="h-5 w-5 text-white" aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-black text-white sm:text-base">استودیوی محتوا</h1>
            <p className="hidden text-[10px] text-slate-400 sm:block">
              هلدینگ مهر · ابزار خصوصی کدنویس — خارج از منوهای CRM
            </p>
          </div>
          <span className="ms-2 hidden rounded-full border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 text-[10px] font-bold text-teal-300 md:inline">
            دسترسی کدنویس
          </span>
          <div className="ms-auto flex items-center gap-2">
            <a
              href={siteUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">نمایش سایت</span>
            </a>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* بنر ویرایش زنده (تسک ۶۱) — ورود به سایت در حالت کلیک‌ویرایش */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-indigo-500/30 bg-gradient-to-l from-indigo-950/60 via-slate-950 to-slate-950 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-600 shadow-md shadow-indigo-500/25">
            <MousePointerClick className="h-5 w-5 text-white" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-black text-white">ویرایش زنده روی سایت</h2>
            <p className="mt-0.5 text-[11px] leading-5 text-slate-400">
              وارد سایت می‌شوی و روی «هر متنی» — در همه‌ی پنل‌ها و حتی برچسب‌های منو — که
              کلیک کنی، همان لحظه ویرایشش می‌کنی؛ ذخیره که بزنی برای همه‌ی کاربران ماندگار
              می‌شود. جابه‌جایی بین صفحه‌ها: Ctrl+کلیک یا دکمه‌ی «ناوبری».
            </p>
          </div>
          <button
            onClick={() => {
              try {
                window.sessionStorage.setItem("crm-cms-edit", "1");
              } catch {
                /* بی‌اهمیت */
              }
              window.location.href = siteUrl;
            }}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-l from-indigo-500 to-violet-600 px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-indigo-500/25 transition hover:shadow-xl"
          >
            <MousePointerClick className="h-4 w-4" aria-hidden />
            شروع ویرایش زنده
          </button>
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[290px_1fr]">
        {/* ستون بخش‌ها — موبایل: ردیف اسکرول‌شو، لپ‌تاپ: ستون */}
        <aside className="lg:sticky lg:top-[4.5rem] lg:self-start">
          <div className="mb-2.5 flex items-center gap-2 lg:hidden">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جست‌وجو..."
                className="w-full rounded-lg border border-white/10 bg-slate-900/80 py-2 pe-3 ps-8 text-xs text-white placeholder:text-slate-500 focus:border-teal-400/50 focus:outline-none"
              />
            </div>
            <button
              onClick={() => setOnlyCustom((v) => !v)}
              className={cn(
                "shrink-0 rounded-lg border px-2.5 py-2 text-[11px] font-bold",
                onlyCustom
                  ? "border-teal-500/40 bg-teal-500/15 text-teal-300"
                  : "border-white/10 bg-white/5 text-slate-400"
              )}
            >
              سفارشی {customCount}
            </button>
          </div>

          <div className="hidden lg:block">
            <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="relative mb-2">
                <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جست‌وجوی بخش..."
                  className="w-full rounded-lg border border-white/10 bg-slate-900/80 py-2 pe-3 ps-8 text-xs text-white placeholder:text-slate-500 focus:border-teal-400/50 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <button
                  onClick={() => setOnlyCustom(false)}
                  className={cn("rounded-md px-2 py-1 font-bold", !onlyCustom ? "bg-white/10 text-white" : "text-slate-400 hover:text-slate-200")}
                >
                  همه ({SECTIONS.length})
                </button>
                <button
                  onClick={() => setOnlyCustom(true)}
                  className={cn("rounded-md px-2 py-1 font-bold", onlyCustom ? "bg-teal-500/15 text-teal-300" : "text-slate-400 hover:text-slate-200")}
                >
                  سفارشی‌شده ({customCount})
                </button>
              </div>
            </div>

            <nav className="max-h-[60vh] space-y-1 overflow-y-auto pe-1">
              {shown.map((s) => {
                const e = map[s.key];
                const d = drafts[s.key];
                const isDirty = d && (d.title !== (e?.title || "") || d.body !== (e?.body || "") || d.enabled !== (e?.enabled ?? true));
                return (
                  <button
                    key={s.key}
                    onClick={() => setSelected(s.key)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-right text-[13px] font-bold transition",
                      selected === s.key
                        ? "border-teal-500/40 bg-teal-500/10 text-white"
                        : "border-transparent bg-white/[0.02] text-slate-300 hover:bg-white/[0.06]"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        isDirty ? "bg-amber-400 animate-pulse" : e ? "bg-teal-400" : "bg-slate-600"
                      )}
                    />
                    <span className="truncate">{s.fa}</span>
                    {isDirty && <span className="ms-auto text-[9px] font-bold text-amber-300">ذخیره‌نشده</span>}
                    {!isDirty && e && <span className="ms-auto text-[9px] text-teal-400/80">سفارشی</span>}
                  </button>
                );
              })}
              {!shown.length && <p className="p-4 text-center text-xs text-slate-500">بخشی پیدا نشد</p>}
            </nav>
          </div>

          {/* موبایل: لیست افقی */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {shown.map((s) => {
              const e = map[s.key];
              return (
                <button
                  key={s.key}
                  onClick={() => setSelected(s.key)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold",
                    selected === s.key
                      ? "border-teal-500/40 bg-teal-500/15 text-white"
                      : "border-white/10 bg-white/5 text-slate-300"
                  )}
                >
                  {s.fa}
                  {e && <span aria-hidden className="ms-1 text-teal-400">•</span>}
                </button>
              );
            })}
          </div>
        </aside>

        {/* ویرایشگر */}
        <section className="min-w-0 space-y-4">
          {/* تسک ۶۲ — دو حالت ویرایش: نوار/عنوان بخش یا عناصر صفحه مورد به مورد */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
            <button
              onClick={() => setMode("content")}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black",
                mode === "content" ? "bg-teal-500/20 text-teal-200" : "text-slate-400 hover:text-white"
              )}
            >
              <StickyNote className="h-3.5 w-3.5" aria-hidden />
              نوار و عنوان بخش
            </button>
            <button
              onClick={() => setMode("elements")}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black",
                mode === "elements" ? "bg-indigo-500/25 text-indigo-200" : "text-slate-400 hover:text-white"
              )}
            >
              <ListTree className="h-3.5 w-3.5" aria-hidden />
              عناصر صفحه — مورد به مورد
            </button>
            <span className="ms-auto hidden px-2 text-[10px] text-slate-500 sm:block">
              هر دو حالت بلافاصله برای همه‌ی کاربران فعال می‌شوند
            </span>
          </div>
          {mode === "content" ? (
          <>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-md shadow-teal-500/20">
                <Braces className="h-5 w-5 text-white" aria-hidden />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-black text-white">{meta.fa}</h2>
                <p className="text-[11px] text-slate-400">{meta.hint}</p>
              </div>
              <code
                dir="ltr"
                className="ms-auto rounded-md border border-white/10 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-400"
              >
                {meta.key}
              </code>
            </div>

            <label className="mb-1.5 block text-xs font-bold text-slate-300">
              عنوان بخش <span className="font-normal text-slate-500">(خالی = پیش‌فرض: «{meta.defaultTitle}»)</span>
            </label>
            <input
              value={draft.title}
              onChange={(e) => setDraft({ title: e.target.value })}
              placeholder={meta.defaultTitle}
              className="mb-4 w-full rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-teal-400/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />

            <label className="mb-1.5 block text-xs font-bold text-slate-300">
              متن نوار «یادداشت مدیر» <span className="font-normal text-slate-500">(چندخطی — خط‌ها همان‌طور که نوشته‌ای می‌مانند)</span>
            </label>
            <textarea
              value={draft.body}
              onChange={(e) => setDraft({ body: e.target.value })}
              rows={7}
              placeholder="مثلاً: اهداف این هفته، اطلاعیه‌ها یا هر چیزی که همه باید ببینند..."
              className="mb-4 w-full resize-y rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm leading-7 text-white placeholder:text-slate-500 focus:border-teal-400/60 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />

            <label className="mb-4 flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ enabled: e.target.checked })}
                className="h-4 w-4 rounded accent-teal-500"
              />
              نمایش این محتوا برای همه (خاموش = موقتاً پنهان، حذف نمی‌شود)
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={save}
                disabled={saving || !dirty}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-teal-500 to-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-teal-500/25 transition hover:shadow-xl disabled:opacity-40"
              >
                <Save className="h-4 w-4" aria-hidden />
                {saving ? "در حال ذخیره..." : "ذخیره"}
                <kbd className="hidden rounded bg-white/20 px-1.5 py-0.5 font-mono text-[9px] sm:inline">Ctrl+S</kbd>
              </button>
              <button
                onClick={reset}
                disabled={!isCustom && !dirty}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition",
                  confirmReset
                    ? "border-rose-500/50 bg-rose-500/20 text-rose-200"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-rose-300"
                )}
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                {confirmReset ? "مطمئنی؟ دوباره بزن" : "بازنشانی به پیش‌فرض"}
              </button>
              {status && (
                <p
                  className={cn(
                    "rounded-lg border px-3 py-2 text-xs font-bold",
                    status.kind === "ok"
                      ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  )}
                >
                  {status.msg}
                </p>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
              <span>
                وضعیت:{" "}
                <b className={isCustom ? "text-teal-400" : "text-slate-400"}>
                  {isCustom ? "سفارشی‌شده" : "پیش‌فرض کد"}
                </b>
              </span>
              {entry?.updatedAt && <span>آخرین ذخیره: {faDate(entry.updatedAt)}</span>}
              {dirty && <span className="font-bold text-amber-300">● تغییرات ذخیره‌نشده</span>}
              <span className="ms-auto flex items-center gap-2">
                <button
                  onClick={() => void backupCms()}
                  className="flex items-center gap-1.5 rounded-lg border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 font-bold text-teal-300 transition hover:bg-teal-500/20"
                  title="دانلود فایل پشتیبان همه‌ی محتواها و عناصر CMS"
                >
                  <DatabaseBackup className="h-3.5 w-3.5" aria-hidden />
                  پشتیبان‌گیری CMS
                </button>
                <label
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-bold text-slate-300 transition hover:bg-white/10"
                  title="بازیابی همه‌ی محتواها و عناصر از فایل پشتیبان"
                >
                  <FolderUp className="h-3.5 w-3.5" aria-hidden />
                  بازیابی پشتیبان
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void restoreCms(f);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              </span>
            </div>
          </div>

          <LivePreview draft={draft} meta={meta} />
          </>
          ) : (
            <ElementsPane
              selected={selected}
              siteUrl={siteUrl}
              ovFull={ovFull}
              setOvFull={setOvFull}
              flash={flash}
            />
          )}
        </section>
      </main>
    </div>
  );
}
