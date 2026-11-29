"use client";

import * as React from "react";
import { ChevronDown, Crown, Medal, Star, Trash2, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUpdateTask } from "@/hooks/use-crm-data";
import { toast } from "@/hooks/use-toast";
import type { Task } from "@/lib/crm/types";
import {
  avatarColor,
  formatFaDateTime,
  getInitials,
  toFaDigits,
} from "@/lib/crm/utils";
import { cn } from "@/lib/utils";

/* ─────────────── امتیازدهی مدیر به تسک + رتبه‌بندی کارمندان (تسک ۵۸) ───────────────
 *  مشترک بین «تسک‌ها» (تابلوی گیرنده‌ها) و «گزارش تسک‌ها» (تابلوی مدیریت) —
 *  امتیاز ۱ تا ۱۰ روی خودِ تسک در دیتابیس ذخیره می‌شود و میانگینش رتبه‌ی هر
 *  کارمند بین بقیه را می‌سازد. ثبت امتیاز فقط برای admin/manager است. */

/** برچسب فارسی هر نمره‌ی ۱ تا ۱۰ — اندیس ۰ بی‌استفاده */
export const SCORE_LABELS = [
  "",
  "نامطلوب",
  "خیلی ضعیف",
  "ضعیف",
  "نیاز به تلاش",
  "متوسط",
  "قابل قبول",
  "خوب",
  "خیلی خوب",
  "عالی",
  "فوق‌العاده",
];

/** گرادیان گوی‌ی هر نمره — قرمز پایین، سبز وسط، طلایی بالا */
const ORB_GRADIENT: Record<number, string> = {
  1: "from-rose-600 to-red-700",
  2: "from-rose-500 to-red-600",
  3: "from-orange-500 to-rose-600",
  4: "from-orange-400 to-orange-600",
  5: "from-amber-400 to-amber-600",
  6: "from-amber-300 to-yellow-500",
  7: "from-teal-400 to-emerald-500",
  8: "from-emerald-400 to-teal-600",
  9: "from-amber-300 to-amber-500",
  10: "from-yellow-300 to-yellow-500",
};

/** رنگ چیپ/نوار بر اساس باند امتیاز — چیپ ردیف، بج رتبه‌بندی و نوار پیشرفت */
export function scoreTone(score: number): { chip: string; bar: string } {
  if (score >= 9)
    return {
      chip: "border-yellow-400/70 bg-yellow-400/15 text-yellow-700 shadow-[0_0_10px_-2px] shadow-yellow-400/50 dark:text-yellow-300",
      bar: "from-yellow-400 to-amber-500",
    };
  if (score >= 7)
    return {
      chip: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      bar: "from-emerald-400 to-teal-500",
    };
  if (score >= 5)
    return {
      chip: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
      bar: "from-amber-400 to-orange-500",
    };
  if (score >= 3)
    return {
      chip: "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300",
      bar: "from-orange-400 to-red-500",
    };
  return {
    chip: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    bar: "from-rose-400 to-red-500",
  };
}

/** ── پاپ‌آپ امتیازدهی ── ده گوی‌ی سه‌بعدی از ۱ تا ۱۰ + یادداشت اختیاری؛
 *  با «حذف امتیاز» دومرحله‌ای، امتیاز به‌کلی پاک می‌شود. */
export function RatingDialog({
  task,
  onClose,
}: {
  task: Task | null;
  onClose: () => void;
}) {
  const updateTask = useUpdateTask();
  const [score, setScore] = React.useState<number | null>(null);
  const [note, setNote] = React.useState("");
  const [confirmClear, setConfirmClear] = React.useState(false);

  React.useEffect(() => {
    if (task) {
      setScore(task.rating ?? null);
      setNote(task.ratingNote ?? "");
      setConfirmClear(false);
    }
  }, [task]);

  const save = () => {
    if (!task || score === null) return;
    updateTask.mutate(
      { id: task.id, data: { rating: score, ratingNote: note.trim() || null } },
      {
        onSuccess: () => {
          toast({
            title: "امتیاز ثبت شد",
            description: `«${task.title}» — ${toFaDigits(score)} از ${toFaDigits(10)} (${SCORE_LABELS[score]})`,
          });
          onClose();
        },
      }
    );
  };

  /** حذف امتیاز — دومرحله‌ای: کلیک اول تأیید می‌خواهد */
  const clearRating = () => {
    if (!task) return;
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    updateTask.mutate(
      { id: task.id, data: { rating: null, ratingNote: null } },
      {
        onSuccess: () => {
          toast({
            title: "امتیاز حذف شد",
            description: `امتیاز «${task.title}» پاک شد.`,
          });
          onClose();
        },
      }
    );
  };

  return (
    <Dialog open={!!task} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-500" />
            امتیازدهی به تسک
          </DialogTitle>
          <DialogDescription>
            نمره‌ی {toFaDigits(1)} تا {toFaDigits(10)} بده — میانگین امتیازها
            رتبه‌ی هر کارمند بین بقیه را می‌سازد.
          </DialogDescription>
        </DialogHeader>

        {task && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3">
              <p className="text-sm font-bold leading-6">{task.title}</p>
              {task.assignee && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={cn("h-2 w-2 rounded-full", task.assignee.color)} />
                  گیرنده: {task.assignee.fullName}
                </p>
              )}
            </div>

            {/* گوی‌های امتیاز — دو ردیف پنج‌تایی */}
            <div
              className="grid grid-cols-5 gap-2 sm:gap-2.5"
              role="radiogroup"
              aria-label="امتیاز از ۱ تا ۱۰"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={score === v}
                  onClick={() => setScore(v)}
                  title={`${toFaDigits(v)} — ${SCORE_LABELS[v]}`}
                  className={cn(
                    "rate-orb bg-gradient-to-b",
                    ORB_GRADIENT[v],
                    score === v && "rate-orb-on"
                  )}
                >
                  {toFaDigits(v)}
                </button>
              ))}
            </div>

            {/* نمایش بزرگ نمره‌ی انتخاب‌شده */}
            <div className="rate-score-box" aria-live="polite">
              {score !== null ? (
                <>
                  <span className="rate-score-row">
                    <span className="rate-score-num">{toFaDigits(score)}</span>
                    <span className="rate-score-den">از {toFaDigits(10)}</span>
                  </span>
                  <span className="rate-score-label">{SCORE_LABELS[score]}</span>
                </>
              ) : (
                <span className="text-xs font-medium text-muted-foreground">
                  یکی از گوی‌های بالا را انتخاب کن
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rate-note">یادداشت مدیریت (اختیاری)</Label>
              <Textarea
                id="rate-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="مثلاً: سریع و دقیق انجام شد..."
              />
            </div>

            {task.rating != null && (
              <p className="text-[11px] text-muted-foreground">
                امتیاز فعلی: {toFaDigits(task.rating)} از {toFaDigits(10)}
                {task.ratedAt ? ` — ثبت در ${formatFaDateTime(task.ratedAt)}` : ""}
              </p>
            )}
          </div>
        )}

        <DialogFooter className="sm:justify-between">
          {task?.rating != null ? (
            <Button
              variant="outline"
              onClick={clearRating}
              disabled={updateTask.isPending}
              className={cn(
                "gap-1.5 border-rose-500/40 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400",
                confirmClear &&
                  "border-rose-500 bg-rose-500 text-white hover:bg-rose-600 hover:text-white"
              )}
            >
              <Trash2 className="h-4 w-4" />
              {confirmClear ? "مطمئنی؟ دوباره بزن" : "حذف امتیاز"}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              انصراف
            </Button>
            <Button
              onClick={save}
              disabled={score === null || updateTask.isPending}
              className="gap-1.5 bg-gradient-to-l from-amber-500 to-yellow-500 text-white shadow-md shadow-amber-500/25 hover:from-amber-600 hover:to-yellow-600"
            >
              <Star className="h-4 w-4" />
              {updateTask.isPending ? "در حال ثبت..." : "ثبت امتیاز"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** ── رتبه‌بندی کارمندان ── میانگین امتیازهایی که مدیریت به تسک‌های هر نفر
 *  داده — سکوی سه‌نفره‌ی اول (طلا/نقره/برنز) + لیست بقیه با نوار پیشرفت.
 *  فقط برای مدیریت نمایش داده می‌شود؛ داده‌اش فقط از امتیازهای واقعی می‌آید. */
export function EmployeeRanking({ tasks }: { tasks: Task[] }) {
  const [open, setOpen] = React.useState(true);
  const rated = tasks.filter((t) => typeof t.rating === "number");
  const byEmp = new Map<string, { name: string; color: string; scores: number[] }>();
  for (const t of rated) {
    const key = t.assignee?.id ?? t.assigneeId ?? "none";
    const entry = byEmp.get(key) ?? {
      name: t.assignee?.fullName ?? "بدون مسئول مشخص",
      color: t.assignee?.color ?? avatarColor(key),
      scores: [],
    };
    entry.scores.push(t.rating as number);
    byEmp.set(key, entry);
  }
  const rows = [...byEmp.entries()]
    .map(([id, e]) => ({
      id,
      name: e.name,
      color: e.color,
      count: e.scores.length,
      avg: e.scores.reduce((s, v) => s + v, 0) / e.scores.length,
    }))
    .sort((a, b) => b.avg - a.avg || b.count - a.count);

  const totalRated = rated.length;
  const overall = totalRated
    ? rated.reduce((s, t) => s + (t.rating ?? 0), 0) / totalRated
    : 0;
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);
  const MEDAL_CLASS = ["rank-step-gold", "rank-step-silver", "rank-step-bronze"];

  return (
    <Card className="border-amber-400/30 bg-amber-400/5 py-0">
      <CardContent className="p-4">
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex w-full flex-wrap items-center gap-2"
          aria-expanded={open}
        >
          <Trophy className="h-5 w-5 shrink-0 text-amber-500" />
          <h3 className="text-sm font-bold">رتبه‌بندی کارمندان</h3>
          <Badge
            variant="outline"
            className="border-amber-400/40 bg-amber-400/10 text-[10px] text-amber-700 dark:text-amber-300"
          >
            {totalRated > 0
              ? `میانگین تیم: ${toFaDigits(Number(overall.toFixed(1)))} از ${toFaDigits(10)}`
              : "منتظر اولین امتیاز"}
          </Badge>
          <span className="hidden text-[10px] text-muted-foreground sm:inline">
            بر اساس امتیازهای مدیر — از {toFaDigits(1)} تا {toFaDigits(10)}
          </span>
          <ChevronDown
            className={cn(
              "mr-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </button>

        {open &&
          (rows.length === 0 ? (
            <p className="mt-3 text-xs leading-6 text-muted-foreground">
              هنوز امتیازی ثبت نشده — روی دکمه‌ی «امتیاز» هر تسک بزن و نمره‌ی{" "}
              {toFaDigits(1)} تا {toFaDigits(10)} بده؛ رتبه‌ی هر نفر همین‌جا ساخته می‌شود.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {/* سکو — نفر دوم راست، قهرمان وسط، نفر سوم چپ */}
              <div className="grid grid-cols-3 items-end gap-2 sm:gap-3">
                {[podium[1], podium[0], podium[2]].map((p, i) => {
                  if (!p) return <div key={`podium-ph-${i}`} />;
                  // جای مدال بر اساس «رتبه» است نه موقعیت: وسط (i===1) همیشه قهرمان است
                  const rankIdx = i === 1 ? 0 : i === 0 ? 1 : 2;
                  return (
                    <div
                      key={p.id}
                      className={cn(
                        "rank-step",
                        MEDAL_CLASS[rankIdx],
                        i === 1 && "rank-step-first"
                      )}
                      style={{ animationDelay: `${i * 90}ms` }}
                    >
                      {i === 1 && <Crown className="rank-crown" aria-hidden />}
                      <span
                        className={cn(
                          "mx-auto flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-md",
                          p.color
                        )}
                      >
                        {getInitials(p.name)}
                      </span>
                      <p className="mt-1.5 truncate text-[11px] font-bold" title={p.name}>
                        {p.name}
                      </p>
                      <p className="rank-num">{toFaDigits(Number(p.avg.toFixed(1)))}</p>
                      <p className="rank-sub">
                        از {toFaDigits(10)} • {toFaDigits(p.count)} تسک
                      </p>
                      <Medal
                        className={cn(
                          "mx-auto mt-1 h-4 w-4",
                          i === 0
                            ? "text-slate-400"
                            : i === 2
                              ? "text-orange-400"
                              : "text-yellow-500"
                        )}
                        aria-hidden
                      />
                    </div>
                  );
                })}
              </div>

              {/* بقیه‌ی رتبه‌ها */}
              {rest.length > 0 && (
                <div className="space-y-2">
                  {rest.map((p, i) => {
                    const tone = scoreTone(p.avg);
                    return (
                      <div
                        key={p.id}
                        className="crm-fade-up flex items-center gap-2.5 rounded-xl border bg-background p-2.5"
                        style={{ animationDelay: `${i * 60}ms` }}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-muted-foreground">
                          {toFaDigits(i + 4)}
                        </span>
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white",
                            p.color
                          )}
                        >
                          {getInitials(p.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-xs font-semibold">{p.name}</p>
                            <Badge
                              variant="outline"
                              className={cn("shrink-0 text-[10px]", tone.chip)}
                            >
                              {toFaDigits(Number(p.avg.toFixed(1)))} از {toFaDigits(10)}
                            </Badge>
                          </div>
                          <div className="rank-bar mt-1.5">
                            <div
                              className={cn(
                                "rank-bar-fill h-full rounded-full bg-gradient-to-l",
                                tone.bar
                              )}
                              style={{ width: `${p.avg * 10}%`, animationDelay: `${i * 60}ms` }}
                            />
                          </div>
                        </div>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {toFaDigits(p.count)} تسک
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
      </CardContent>
    </Card>
  );
}
