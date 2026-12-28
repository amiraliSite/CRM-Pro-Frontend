"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { printSheet, type PrintSheetInput } from "@/lib/crm/print";
import { useCrmStore } from "@/lib/crm/store";
import { cn } from "@/lib/utils";

/**
 * تسک ۶۵ — دکمه چاپ رسمی برای همه‌ی صفحات.
 *
 * یک دکمه‌ی کلاسیک و هماهنگ با طراحی CRM: آیکون چاپگر با استایل سه‌بعدیِ
 * سبز-آبیِ سامانه. با کلیک، یک «برگه‌ی رسمی A4 فارسی» (مثل برگه‌های اداری،
 * با سربرگ CRM Pro، تاریخ فارسی، جدول مرتب و جای امضا) ساخته و پنجره‌ی
 * چاپ مرورگر باز می‌شود — ذخیره PDF هم از همان‌جا ممکن است.
 *
 * هر صفحه تابع buildSheet خودش را می‌دهد (داده‌های واقعی همان صفحه)؛
 * اگر داده‌ای برای چاپ نیست، دکمه غیرفعال می‌شود.
 */
export function PrintButton({
  buildSheet,
  label = "چاپ صفحه",
  disabled,
  className,
  title,
}: {
  buildSheet: () => PrintSheetInput | null;
  label?: string;
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  const user = useCrmStore((s) => s.user);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled}
      title={title ?? "چاپ رسمی A4 — با سربرگ، تاریخ و جای امضا"}
      onClick={() => {
        const sheet = buildSheet();
        if (sheet) {
          printSheet({ issuedBy: user?.fullName, ...sheet });
        }
      }}
      className={cn(
        "no-print shrink-0 gap-1.5 border-teal-500/40 bg-gradient-to-b from-teal-50 to-teal-100/70 font-bold text-teal-700 shadow-sm shadow-teal-500/20 transition-all hover:-translate-y-0.5 hover:from-teal-100 hover:to-teal-200/80 hover:text-teal-800 hover:shadow-md dark:from-teal-500/10 dark:to-teal-500/5 dark:text-teal-300 dark:hover:from-teal-500/20 dark:hover:text-teal-200",
        className
      )}
    >
      <Printer className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}
