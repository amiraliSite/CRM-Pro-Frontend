"use client";

import * as React from "react";
import { StickyNote } from "lucide-react";
import { useSiteContent } from "@/hooks/use-crm-data";
import { sectionMeta } from "@/lib/crm/sections";
import { cn } from "@/lib/utils";

/**
 * تسک ۵۹ — پنل محتوای سفارشی: کامپوننت تزریقی دور هر بخش (view).
 *
 * کارها:
 * 1. نوار «یادداشت مدیر» — اگر برای این بخش متن سفارشی ثبت شده باشد، بالای
 *    بخش به‌صورت کارت شیشه‌ای نمایش داده می‌شود (مثل یادداشت ورد، با حفظ خط‌ها).
 * 2. عنوان سفارشی — اگر عنوان سفارشی ثبت شده باشد، متنِ h2ِ خودِ بخش (بدون
 *    شکستن آیکن‌های داخلش) در محل اجرا با متن جدید جابه‌جا می‌شود؛ هیچ‌وقت
 *    ساختار و استایل خود بخش دست نمی‌خورد.
 *
 * ایمنی: اگر محتوا لود نشود یا چیزی ثبت نشده باشد، همه‌چیز مثل قبل است
 * (fallback = عنوان پیش‌فرض کد و بدون نوار) — یعنی صفر ریسک برای بخش‌های موجود.
 */
export function SectionHeader({
  sectionKey,
  children,
}: {
  sectionKey: string;
  children: React.ReactNode;
}) {
  const { data } = useSiteContent();
  const entry = data?.[sectionKey];
  const active = entry?.enabled !== false;
  const customTitle = active ? entry?.title?.trim() || "" : "";
  const customBody = active ? entry?.body?.trim() || "" : "";
  const meta = sectionMeta(sectionKey);
  const fallbackTitle = meta?.defaultTitle || "";

  // عنوان سفارشی: جایگزینی متنِ درون h2ِ بخش — فقط گره‌های متنی، آیکن‌ها می‌مانند
  const hostRef = React.useRef<HTMLDivElement>(null);
  const titleRef = React.useRef(customTitle);

  React.useEffect(() => {
    titleRef.current = customTitle;
    if (!customTitle) return;

    const host = hostRef.current;
    if (!host) return;

    const apply = () => {
      const h2 = host.querySelector<HTMLElement>("h2");
      if (!h2) return;
      const walker = document.createTreeWalker(h2, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      const texts = nodes.filter((n) => n.nodeValue?.trim());
      if (!texts.length) {
        // h2 فقط آیکن دارد — یک گره متنی اضافه می‌کنیم (فقط اگر از قبل نیست)
        if (h2.textContent?.trim() !== titleRef.current) {
          const span = document.createElement("span");
          span.textContent = titleRef.current;
          h2.appendChild(span);
        }
        return;
      }
      // گاردِ حلقه: تغییر فقط وقتی مقدار واقعاً عوض شده تا observer بی‌نهایت نشود
      if (texts[0].nodeValue !== titleRef.current) texts[0].nodeValue = titleRef.current;
      for (let i = 1; i < texts.length; i++) {
        if (texts[i].nodeValue) texts[i].nodeValue = "";
      }
    };

    // چند فریم صبر تا رندر اولیه‌ی بخش کامل شود، بعد observer برای رندرهای بعدی
    const raf1 = requestAnimationFrame(apply);
    const raf2 = requestAnimationFrame(() => requestAnimationFrame(apply));
    const obs = new MutationObserver(apply);
    obs.observe(host, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      obs.disconnect();
    };
  }, [customTitle]);

  return (
    <div>
      {customBody && (
        <div
          data-testid={`section-note-${sectionKey}`}
          className="section-note mb-4 rounded-2xl border border-amber-300/50 bg-gradient-to-l from-amber-50 via-yellow-50 to-orange-50 p-4 shadow-sm dark:border-amber-500/30 dark:from-amber-950/40 dark:via-yellow-950/30 dark:to-orange-950/40"
        >
          <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
            <StickyNote className="h-4 w-4" aria-hidden />
            یادداشت مدیر
          </div>
          <div className="whitespace-pre-wrap text-sm leading-7 text-amber-900 dark:text-amber-100">
            {customBody}
          </div>
        </div>
      )}
      <div ref={hostRef}>{children}</div>
    </div>
  );
}

/**
 * نسخه‌ی سبک برای بخش‌هایی که فقط نوارِ متن می‌خواهند و عنوانشان نباید عوض شود
 * (مثلاً صفحاتی که عنوانشان بخشی از کارت‌های گرافیکی است).
 */
export function SectionNote({ sectionKey }: { sectionKey: string }) {
  const { data } = useSiteContent();
  const entry = data?.[sectionKey];
  const body = entry?.enabled !== false ? entry?.body?.trim() || "" : "";
  if (!body) return null;
  return (
    <div
      data-testid={`section-note-${sectionKey}`}
      className={cn(
        "section-note mb-4 rounded-2xl border border-amber-300/50 bg-gradient-to-l from-amber-50 via-yellow-50 to-orange-50 p-4 shadow-sm",
        "dark:border-amber-500/30 dark:from-amber-950/40 dark:via-yellow-950/30 dark:to-orange-950/40"
      )}
    >
      <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
        <StickyNote className="h-4 w-4" aria-hidden />
        یادداشت مدیر
      </div>
      <div className="whitespace-pre-wrap text-sm leading-7 text-amber-900 dark:text-amber-100">
        {body}
      </div>
    </div>
  );
}
