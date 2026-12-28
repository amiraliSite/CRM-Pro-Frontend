"use client";

/**
 * تسک ۶۱ — «موتور CMS زنده»: ویرایش هر متن سایت با کلیک، در لحظه.
 *
 * چطور کار می‌کند:
 * - همه‌ی متن‌های ذخیره‌شده (GET /api/cms-overrides) بعد از هر رندر روی
 *   ریشه‌ی بخش فعلی + هدر سایت اعمال می‌شوند — برای «همه‌ی» کاربران.
 * - «حالت ویرایش» فقط از استودیو روشن می‌شود (لینک مخفی #/studio):
 *   هر کلیک روی متن ویرایشگر همان متن را باز می‌کند؛ تایپ همان لحظه روی
 *   صفحه اعمال می‌شود (پیش‌نمایش زنده) و «ذخیره‌ی همه» آن را ماندگار می‌کند
 *   (توکن استودیو لازم است).
 * - ناوبری در حالت ویرایش: Ctrl/Cmd+کلیک یا دکمه‌ی «ناوبری» (برای موبایل).
 * - گارد: اگر متن فعلی DOM نه متن اصلی باشد نه متن override (کد عوض شده)،
 *   اعمال رد می‌شود تا هیچ‌وقت متن اشتباهی جایگزین نشود. نوار «یادداشت مدیر»
 *   خارج از این موتور است (مدیریتش با استودیو).
 */

import * as React from "react";
import {
  MousePointerClick,
  Save,
  RotateCcw,
  X,
  SlidersHorizontal,
  Terminal,
  Lock,
  Eye,
} from "lucide-react";
import { useCrmStore } from "@/lib/crm/store";
import { authedFetch } from "@/lib/auth-client";
import { apiUrl } from "@/lib/api-base";
import {
  applyOverrides,
  cmsRoot,
  textAddr,
  type OverrideMap,
  type OverrideEntry,
} from "@/lib/cms/live";
import { sectionMeta } from "@/lib/crm/sections";
import { cn } from "@/lib/utils";

const EDIT_FLAG = "crm-cms-edit";
const STUDIO_TOKEN_KEY = "crm-studio-token";
/** ریشه‌ی هدر سایت — برچسب‌های منو و متن‌های ثابت هدر هم قابل ویرایش‌اند */
const SHELL_VIEW = "app-shell";

/**
 * تسک ۶۳ — کش محلی نقشه‌ی override ها: تغییرات ذخیره‌شده «هرگز» برنمی‌گردند.
 * قبل: نقشه فقط در حافظه بود و یک‌بار از سرور گرفته می‌شد — اگر سرور سرد بود
 * (استارت ۴۶ ثانیه‌ای Render) یا درخواست خطا می‌خورد، نقشه خالی می‌ماند و همه‌ی
 * متن‌های ویرایش‌شده روی صفحه به پیش‌فرض کد برمی‌گشتند (همان «برگشتن تغییرات
 * بعد از چند دقیقه»). حالا آخرین نقشه‌ی معتبر در localStorage می‌ماند:
 * لود هم‌زمان از کش → رندر درست از اولین فریم → به‌روزرسانی پس‌زمینه از سرور؛
 * و فقط «موفقیت» سرور کش را عوض می‌کند — خطای شبکه هیچ‌وقت نقشه را پاک نمی‌کند.
 */
const CMS_MAP_KEY = "crm-cms-map-v1";

function loadCachedMap(): OverrideMap {
  try {
    if (typeof window === "undefined") return {};
    const raw = window.localStorage.getItem(CMS_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as OverrideMap;
  } catch {
    return {};
  }
}

type Pending = Record<string, OverrideEntry | null>;

function readEditFlag(): boolean {
  try {
    return window.sessionStorage.getItem(EDIT_FLAG) === "1";
  } catch {
    return false;
  }
}

function studioToken(): string {
  try {
    return window.localStorage.getItem(STUDIO_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function textUnderPoint(x: number, y: number): Node | null {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
  };
  if (doc.caretRangeFromPoint) {
    return doc.caretRangeFromPoint(x, y)?.startContainer ?? null;
  }
  if (doc.caretPositionFromPoint) {
    return doc.caretPositionFromPoint(x, y)?.offsetNode ?? null;
  }
  return null;
}

export function CmsLiveEngine() {
  const { view } = useCrmStore();
  // تسک ۶۳ — شروع از کش محلی: متن‌های ویرایش‌شده از همان فریم اول درست‌اند
  const [overrides, setOverrides] = React.useState<OverrideMap>(loadCachedMap);
  const [editMode, setEditMode] = React.useState(false);
  const [navMode, setNavMode] = React.useState(false);
  const [dirtyCount, setDirtyCount] = React.useState(0);
  const [editing, setEditing] = React.useState<{
    addr: string;
    orig: string;
    text: string;
    node: Text;
    viewKey: string;
    isNew: boolean;
    dyn: boolean; // تسک ۶۴ — متن داینامیک (درصد/شمارنده/تاریخ)
  } | null>(null);
  const [status, setStatus] = React.useState<{ kind: "ok" | "err"; msg: string } | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [needPass, setNeedPass] = React.useState(false);
  const [pass, setPass] = React.useState("");

  const pendingByView = React.useRef<Record<string, Pending>>({});

  const flash = (kind: "ok" | "err", msg: string) => {
    setStatus({ kind, msg });
    window.setTimeout(() => setStatus(null), 4000);
  };

  /* ─── دریافت override های ذخیره‌شده ───
     تسک ۶۳: فقط موفقیتِ سرور کش را به‌روز می‌کند؛ خطا/تایم‌اوت = کش می‌ماند. */
  const loadOverrides = React.useCallback(async () => {
    try {
      const res = await authedFetch("/api/cms-overrides");
      if (!res.ok) return; // مثلا سرور در حال استارت — نقشه‌ی کش روی صفحه می‌ماند
      const map = (await res.json()) as OverrideMap;
      if (map && typeof map === "object") setOverrides(map);
    } catch {
      /* شبکه ناپایدار — کش قبلی معتبر می‌ماند؛ دفعه‌ی بعد دوباره تلاش می‌شود */
    }
  }, []);

  React.useEffect(() => {
    loadOverrides();
    setEditMode(readEditFlag());
  }, [loadOverrides]);

  // هر تغییر نقشه (از سرور، استودیو یا postMessage) فوراً در کش محلی ذخیره می‌شود
  React.useEffect(() => {
    try {
      window.localStorage.setItem(CMS_MAP_KEY, JSON.stringify(overrides));
    } catch {
      /* حافظه پر/خصوصی — بی‌اهمیت، کش فقط بهینه‌سازی است */
    }
  }, [overrides]);

  const totalPending = () =>
    Object.values(pendingByView.current).reduce((n, p) => n + Object.keys(p || {}).length, 0);

  const setPending = React.useCallback(
    (v: string, addr: string, entry: OverrideEntry | null) => {
      const cur = pendingByView.current[v] || {};
      if (entry === null) delete cur[addr];
      else cur[addr] = entry;
      pendingByView.current[v] = cur;
      setDirtyCount(totalPending());
    },
    []
  );

  /* ─── اعمال override ها (همیشه فعال — برای همه‌ی کاربران) ───
     state از ref خوانده می‌شود تا applyAll پایدار بماند و observer با
     closure کهنه، نقشه‌ی قدیمی را دوباره اعمال نکند (باگ ریست). */
  const overridesRef = React.useRef(overrides);
  overridesRef.current = overrides;
  const viewRef = React.useRef(view);
  viewRef.current = view;

  const applyAll = React.useCallback(() => {
    const map = overridesRef.current || {};
    for (const v of new Set([viewRef.current, SHELL_VIEW])) {
      const root = cmsRoot(v);
      if (!root) continue;
      applyOverrides(root, map[v] || {}, pendingByView.current[v] || {});
    }
  }, []);

  React.useEffect(() => {
    let timer: number | null = null;
    const obs = new MutationObserver(() => {
      obs.disconnect();
      if (timer !== null) window.clearTimeout(timer);
      // دو فریم صبر تا رندر React کامل شود، بعد اعمال و اتصال دوباره (ضد حلقه)
      timer = window.setTimeout(() => {
        timer = null;
        applyAll();
        connect();
      }, 90);
    });
    const connect = () => {
      for (const v of new Set([viewRef.current, SHELL_VIEW])) {
        const root = cmsRoot(v);
        if (root)
          obs.observe(root, { childList: true, subtree: true, characterData: true });
      }
    };
    const raf1 = requestAnimationFrame(() => {
      applyAll();
      connect();
    });
    const raf2 = requestAnimationFrame(() => {
      applyAll();
      connect();
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (timer !== null) window.clearTimeout(timer);
      obs.disconnect();
    };
    // وابستگی view: در تعویض بخش، observer به ریشه‌ی بخش جدید وصل شود
  }, [applyAll, view]);

  // با هر تغییر نقشه‌ی override ها (ذخیره‌ی جدید یا پیام استودیو) فوراً اعمال
  React.useEffect(() => {
    applyAll();
  }, [applyAll, overrides]);

  // تسک ۶۲ — استودیو بعد از هر ذخیره، نقشه‌ی تازه را با postMessage
  // به پیش‌نمایش زنده‌ی داخل iframe می‌فرستد تا همان لحظه اعمال شود.
  React.useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const data = e.data as { type?: string; map?: OverrideMap } | null;
      if (data?.type === "crm-cms-overrides" && data.map) setOverrides(data.map);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // تسک ۶۳ — در تعویض بخش و بعد از هر رندر، اگر نقشه از کش/سرور تازه رسیده
  // دوباره تلاش می‌کنیم (رندرهای دیرهنگام هم پوشش داده می‌شوند)
  // شمارنده‌ی تغییرات ذخیره‌نشده در تعویض بخش
  React.useEffect(() => {
    setDirtyCount(totalPending());
  }, [view]);

  /* ─── حالت ویرایش: ربودن کلیک روی متن‌ها ─── */
  React.useEffect(() => {
    if (!editMode || navMode) return;
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest?.("[data-cms-ui]")) return; // ابزارهای خود CMS
      if (e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+کلیک = ناوبری عادی
      const root = ((e.target as Element)?.closest?.("[data-cms-root]") as Element) || null;
      if (!root) return;
      let node = textUnderPoint(e.clientX, e.clientY);
      if (!node || node.nodeType !== Node.TEXT_NODE) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const first = el?.firstChild;
        node = first && first.nodeType === Node.TEXT_NODE ? first : null;
      }
      if (!node || node.nodeType !== Node.TEXT_NODE) return;
      const text = (node.nodeValue || "").trim();
      if (!text) return;
      const addr = textAddr(root, node);
      if (!addr) return;
      e.preventDefault();
      e.stopPropagation();
      const viewKey = root.getAttribute("data-cms-root") || view;
      const saved = overrides[viewKey]?.[addr];
      const pend = pendingByView.current[viewKey]?.[addr];
      // تسک ۶۴ — تشخیص متن داینامیک: اگر متنِ ذخیره‌شده‌ی اصلی با متنِ فعلیِ DOM
      // نخواند، یعنی این متن با داده عوض می‌شود (درصد/شمارنده/تاریخ). چنین متنی
      // با dyn ذخیره می‌شود تا تغییرِ کاربر با تغییر داده «هرگز» برنگردد.
      const effOrig = pend?.orig ?? saved?.orig ?? text;
      const isDyn = !!saved && saved.orig !== "" && saved.orig !== text;
      setEditing({
        addr,
        orig: effOrig,
        text: pend?.text ?? saved?.text ?? text,
        node: node as Text,
        viewKey,
        isNew: !saved && !pend,
        dyn: isDyn || !!saved?.dyn,
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [editMode, navMode, overrides, view]);

  // Escape = بستن ویرایشگر
  React.useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditing(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [editing]);

  /* ─── تایپ زنده در ویرایشگر: همان لحظه روی DOM ─── */
  const onType = (value: string) => {
    if (!editing) return;
    setEditing({ ...editing, text: value });
    if (editing.node.nodeValue !== value) editing.node.nodeValue = value;
    setPending(editing.viewKey, editing.addr, {
      text: value,
      orig: editing.orig,
      dyn: editing.dyn,
    });
  };

  const restoreEditor = () => {
    if (!editing) return;
    if (editing.node.isConnected && editing.node.nodeValue !== editing.orig) {
      editing.node.nodeValue = editing.orig;
    }
    // اگر override ذخیره‌شده یا در انتظار وجود دارد، «null» یعنی بازگشت به
    // پیش‌فرض — سرور با null ردیف را حذف می‌کند (کلید از pending پاک نمی‌شود!)
    const cur = pendingByView.current[editing.viewKey] || {};
    if (overrides[editing.viewKey]?.[editing.addr] || cur[editing.addr]) {
      cur[editing.addr] = null;
      pendingByView.current[editing.viewKey] = cur;
      setDirtyCount(totalPending());
    }
    setEditing(null);
  };

  /* ─── ذخیره‌ی همه‌ی تغییرات — همه‌ی بخش‌هایی که تغییر دارند (بخش فعلی + هدر) ─── */
  const save = React.useCallback(async () => {
    const viewsToSave = Object.keys(pendingByView.current).filter(
      (v) => Object.keys(pendingByView.current[v] || {}).length > 0
    );
    if (!viewsToSave.length) return;
    if (!studioToken()) {
      setNeedPass(true);
      flash("err", "برای ذخیره‌ی ماندگار، رمز استودیو لازم است");
      return;
    }
    setSaving(true);
    try {
      for (const v of viewsToSave) {
        const res = await fetch(apiUrl("/api/studio/overrides"), {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "x-studio-token": studioToken(),
          },
          body: JSON.stringify({ view: v, changes: pendingByView.current[v] }),
        });
        if (res.status === 401) {
          setNeedPass(true);
          flash("err", "دسترسی استودیو معتبر نیست — رمز را وارد کن");
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
          flash("err", data?.error || "ذخیره نشد — دوباره تلاش کن");
          return;
        }
        setOverrides((m) => ({ ...m, [v]: data.viewMap || {} }));
        pendingByView.current[v] = {};
      }
      setDirtyCount(0);
      setNeedPass(false);
      setPass("");
      flash("ok", "ذخیره شد ✓ — تغییرات برای همه‌ی کاربران سایت فعال است");
    } catch {
      flash("err", "ارتباط با سرور قطع شد — تغییرات ذخیره نشد");
    } finally {
      setSaving(false);
    }
  }, []);

  const submitPass = async () => {
    if (!pass.trim()) return;
    try {
      const res = await fetch(apiUrl("/api/studio/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pass }),
      });
      if (!res.ok) {
        flash("err", "رمز استودیو درست نیست");
        return;
      }
      const data = await res.json();
      window.localStorage.setItem(STUDIO_TOKEN_KEY, data.token);
      await save();
    } catch {
      flash("err", "ارتباط با سرور برقرار نشد");
    }
  };

  /* ─── بازنشانی کل بخش به پیش‌فرض کد ─── */
  const resetView = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    try {
      const res = await fetch(
        apiUrl(`/api/studio/overrides?view=${encodeURIComponent(view)}`),
        { method: "DELETE", headers: { "x-studio-token": studioToken() } }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        if (res.status === 401) setNeedPass(true);
        flash("err", data?.error || "بازنشانی نشد");
        return;
      }
      // برگرداندن متن‌های فعلی DOM به متن اصلی: همه‌ی آدرس‌های قدیمی = null
      // (شاخه‌ی null در applyOverrides متن orig را روی DOM برمی‌گرداند)
      const old = overrides[view] || {};
      const root = cmsRoot(view);
      if (root && Object.keys(old).length) {
        const nullPending: Pending = {};
        for (const addr of Object.keys(old)) nullPending[addr] = null;
        applyOverrides(root, old, nullPending);
      }
      setOverrides((m) => ({ ...m, [view]: {} }));
      pendingByView.current[view] = {};
      setDirtyCount(totalPending());
      flash("ok", "بازنشانی شد — همه‌ی متن‌های این بخش به پیش‌فرض کد برگشت");
    } catch {
      flash("err", "ارتباط با سرور قطع شد");
    }
  };

  const exitEditMode = () => {
    try {
      window.sessionStorage.removeItem(EDIT_FLAG);
    } catch {
      /* بی‌اهمیت */
    }
    setEditMode(false);
    setEditing(null);
  };

  const goStudio = () => {
    try {
      window.sessionStorage.removeItem(EDIT_FLAG);
    } catch {
      /* بی‌اهمیت */
    }
    window.location.hash = "#/studio";
  };

  const meta = sectionMeta(view);
  if (!editMode) return null;

  return (
    <>
      {/* نوار ابزار ویرایش زنده — بیرون از ریشه‌ها تا کلیک‌هایش ربوده نشود */}
      <div
        data-cms-ui
        className="fixed bottom-4 left-1/2 z-[100] w-[min(94vw,44rem)] -translate-x-1/2"
      >
        <div className="rounded-2xl border border-teal-500/30 bg-slate-950/95 p-3 shadow-2xl shadow-teal-900/40 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-emerald-600">
              <MousePointerClick className="h-4 w-4 text-white" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black text-white">
                حالت ویرایش زنده — روی هر متن کلیک کن
              </p>
              <p className="text-[10px] text-slate-400">
                بخش: {meta?.fa || view} · جابه‌جایی: Ctrl+کلیک
                {dirtyCount > 0 && (
                  <b className="mr-1 text-amber-300">· {dirtyCount} ذخیره‌نشده</b>
                )}
              </p>
            </div>
            <div className="ms-auto flex items-center gap-1.5">
              <button
                onClick={() => setNavMode((v) => !v)}
                title="کلیک‌ها موقتاً عادی شوند (برای موبایل)"
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-bold",
                  navMode
                    ? "border-indigo-500/50 bg-indigo-500/20 text-indigo-200"
                    : "border-white/10 bg-white/5 text-slate-300 hover:text-white"
                )}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden />
                {navMode ? "ناوبری" : "ویرایش"}
              </button>
              <button
                onClick={() => save()}
                disabled={saving || dirtyCount === 0}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-teal-500 to-emerald-600 px-3 py-2 text-[11px] font-black text-white shadow-md shadow-teal-500/25 disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5" aria-hidden />
                {saving ? "..." : "ذخیره‌ی همه"}
              </button>
              <button
                onClick={resetView}
                disabled={!Object.keys(overrides[view] || {}).length && !dirtyCount}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-bold",
                  confirmReset
                    ? "border-rose-500/50 bg-rose-500/20 text-rose-200"
                    : "border-white/10 bg-white/5 text-slate-300 hover:text-rose-300"
                )}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                {confirmReset ? "مطمئنی؟" : "بازنشانی"}
              </button>
              <button
                onClick={goStudio}
                title="استودیو — نوار یادداشت و عنوان بخش"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button
                onClick={exitEditMode}
                title="خروج از حالت ویرایش"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          {needPass && (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2">
              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden />
              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitPass()}
                placeholder="رمز استودیو"
                dir="ltr"
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-left font-mono text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
              />
              <button
                onClick={submitPass}
                className="rounded-lg bg-amber-500/90 px-3 py-1.5 text-[11px] font-black text-slate-900"
              >
                تأیید
              </button>
            </div>
          )}

          {status && (
            <p
              className={cn(
                "mt-2 rounded-lg border px-3 py-2 text-[11px] font-bold",
                status.kind === "ok"
                  ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-300"
              )}
            >
              {status.msg}
            </p>
          )}
        </div>
      </div>

      {/* ویرایشگر متن — پایین صفحه، موبایل‌فرندلی */}
      {editing && (
        <div
          data-cms-ui
          className="fixed inset-x-0 bottom-24 z-[100] mx-auto w-[min(94vw,44rem)] px-2"
        >
          <div className="rounded-2xl border border-indigo-500/40 bg-slate-950/97 p-4 shadow-2xl shadow-indigo-900/40 backdrop-blur-xl">
            <div className="mb-2 flex items-center gap-2">
              <Terminal className="h-4 w-4 shrink-0 text-indigo-300" aria-hidden />
              <p className="min-w-0 flex-1 text-[11px] font-bold text-slate-300">
                ویرایش متن {editing.isNew && <b className="text-teal-300">· جدید</b>}
                {editing.dyn && (
                  <b className="ms-1 text-amber-300">· داینامیک</b>
                )}
              </p>
              <code
                dir="ltr"
                className="hidden max-w-40 truncate rounded bg-slate-900 px-2 py-1 font-mono text-[9px] text-slate-500 sm:block"
              >
                {editing.addr}
              </code>
              <button
                onClick={() => setEditing(null)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400"
                aria-label="بستن ویرایشگر"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
            <textarea
              value={editing.text}
              onChange={(e) => onType(e.target.value)}
              rows={4}
              autoFocus
              className="w-full resize-y rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 text-sm leading-7 text-white focus:border-indigo-400/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg bg-gradient-to-l from-teal-500 to-emerald-600 px-4 py-2 text-xs font-black text-white"
              >
                اعمال شد ✓ بستن
              </button>
              <button
                onClick={restoreEditor}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-slate-300 hover:text-rose-300"
              >
                بازگردانی متن اصلی
              </button>
              <p className="text-[10px] leading-4 text-slate-500">
                {editing.dyn
                  ? "متن داینامیک است — قفل‌شده ذخیره می‌شود تا با تغییر داده هرگز برنگردد."
                  : "پیش‌نمایش زنده فعال است — برای ماندگاری، «ذخیره‌ی همه» را بزن"}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
