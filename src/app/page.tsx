"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AppShell } from "@/components/crm/app-shell";
import { CrmQueryProvider } from "@/components/crm/query-provider";
import { useCrmStore } from "@/lib/crm/store";
import { useAuthBoot, getToken } from "@/lib/auth-client";
import { LoginView } from "@/components/crm/auth/login-view";
import { OnboardingView } from "@/components/crm/onboarding/onboarding-view";
import { SectionHeader } from "@/components/crm/shared/section-header";
import { CmsLiveEngine } from "@/components/crm/cms/live-engine";
import { apiUrl } from "@/lib/api-base";
import { sectionMeta } from "@/lib/crm/sections";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * تسک ۶۵ — سرعت (code-splitting):
 *
 * قبلاً «هر ۱۸ بخش» در یک باندل واحد بیلد می‌شد؛ اولین باز شدن سایت باید کلِ
 * جاوااسکریپت همه‌ی صفحات را دانلود می‌کرد — حتی کاربری که فقط داشبورد را می‌بیند.
 *
 * حالا هر بخش در chunk جداگانه بیلد می‌شود و فقط «وقتی باز می‌شود» دانلود می‌شود؛
 * لود اول سایت چند برابر سبک‌تر است و بقیه‌ی بخش‌ها در پس‌زمینه و بی‌درنگ می‌آیند.
 * هنگام دانلودِ لحظه‌ای، اسکلت ظریف همان بخش نمایش داده می‌شود (بدون پرش چیدمان).
 */
function ViewSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-8 w-56 rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

const dynamicView = (loader: () => Promise<{ [k: string]: unknown }>, exportName: string) =>
  dynamic(async () => {
    const mod = await loader();
    return { default: (mod[exportName] ?? mod.default) as React.ComponentType };
  }, { ssr: false, loading: () => <ViewSkeleton /> });

const DashboardView = dynamicView(
  () => import("@/components/crm/dashboard/dashboard-view"), "DashboardView"
);
const CustomersView = dynamicView(
  () => import("@/components/crm/customers/customers-view"), "CustomersView"
);
const CallsTodayView = dynamicView(
  () => import("@/components/crm/calls/calls-today-view"), "CallsTodayView"
);
const CallsMonthView = dynamicView(
  () => import("@/components/crm/calls/calls-month-view"), "CallsMonthView"
);
const MeetingsView = dynamicView(
  () => import("@/components/crm/meetings/meetings-view"), "MeetingsView"
);
const TasksView = dynamicView(
  () => import("@/components/crm/tasks/tasks-view"), "TasksView"
);
const TaskAssignmentView = dynamicView(
  () => import("@/components/crm/task-assignment/task-assignment-view"), "TaskAssignmentView"
);
const TaskReportsView = dynamicView(
  () => import("@/components/crm/task-reports/task-reports-view"), "TaskReportsView"
);
const CallsView = dynamicView(
  () => import("@/components/crm/calls/calls-view"), "CallsView"
);
const ActivitiesView = dynamicView(
  () => import("@/components/crm/activities/activities-view"), "ActivitiesView"
);
const ChatView = dynamicView(
  () => import("@/components/crm/chat/chat-view"), "ChatView"
);
const AttendanceView = dynamicView(
  () => import("@/components/crm/attendance/attendance-view"), "AttendanceView"
);
const MyBoxView = dynamicView(
  () => import("@/components/crm/mybox/my-box-view"), "MyBoxView"
);
const ReportsView = dynamicView(
  () => import("@/components/crm/reports/reports-view"), "ReportsView"
);
const UsersView = dynamicView(
  () => import("@/components/crm/users/users-view"), "UsersView"
);
const SettingsView = dynamicView(
  () => import("@/components/crm/settings/settings-view"), "SettingsView"
);
const RulesView = dynamicView(
  () => import("@/components/crm/rules/rules-view"), "RulesView"
);
const ProcurementView = dynamicView(
  () => import("@/components/crm/procurement/procurement-view"), "ProcurementView"
);
/* استودیو هم سنگین‌ترین بخش است (ویرایشگر محتوا) — فقط از مسیر مخفی لود می‌شود */
const StudioView = dynamicView(
  () => import("@/components/crm/studio/studio-view"), "StudioView"
);

/**
 * تسک ۵۷ — لودینگ شروع سایت: همان صحنه‌ی سه‌بعدی سینمایی لودینگ ورود (تسک ۵۶)
 * با حلقه‌های مداری + مکعب چرخان؛ متن طبق درخواست مدیر: «در حال بارگذاری دوست عزیز»
 * (قبلاً «در حال بررسی نشست...» بود). فقط استایل/متن — منطق auth دست نخورده.
 */
function Splash() {
  return (
    <div className="login3d-loader" role="status" aria-live="polite">
      <div className="login3d-loader-box">
        <div className="login3d-orbit" aria-hidden>
          <i />
          <i />
          <i />
          <div className="login3d-cube3d">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
        <p className="login3d-loader-title login3d-display">
          در حال بارگذاری دوست عزیز
        </p>
        <p className="login3d-loader-sub">
          هلدینگ مهر — داریم محیط کار رو برات آماده می‌کنیم...
        </p>
        <div className="login3d-bar">
          <i />
        </div>
      </div>
    </div>
  );
}

/**
 * Guest flow: welcome slides first, then the login page.
 * Runs for ANY visitor without a valid session — a fresh browser/copy
 * AND every time a user (admin or agent) logs out — exactly as requested.
 * The internal state resets on remount, so after each logout the slides
 * are shown from the beginning again.
 */
function GuestFlow() {
  const [showLogin, setShowLogin] = React.useState(false);
  return showLogin ? (
    <LoginView />
  ) : (
    <OnboardingView onFinish={() => setShowLogin(true)} />
  );
}

function CrmContent() {
  const { view, authState, user, logout } = useCrmStore();
  useAuthBoot();

  // React to session expiry triggered anywhere in the app
  React.useEffect(() => {
    const onExpired = () => logout();
    window.addEventListener("crm-session-expired", onExpired);
    return () => window.removeEventListener("crm-session-expired", onExpired);
  }, [logout]);

  // تسک ۶۴ — سئو/UX: عنوان تب مرورگر همیشه نام بخشِ فعلی است
  React.useEffect(() => {
    if (authState !== "authed") return;
    const m = sectionMeta(view);
    document.title = `${m?.defaultTitle || m?.fa || "پنل مدیریت"} | CRM Pro`;
  }, [view, authState]);

  if (authState === "loading") return <Splash />;
  if (authState === "guest" || !getToken()) return <GuestFlow />;

  return (
    <>
    <AppShell>
      {/* تسک ۵۹ — هر بخش داخل SectionHeader: نوار «یادداشت مدیر» + عنوان سفارشی
          از پنل محتوا. بدون محتوا = همان حالت قبلی (صفر تغییر ظاهری/رفتاری). */}
      <div key={view} data-cms-root={view} className="crm-fade-up mx-auto max-w-7xl">
        <SectionHeader sectionKey={view}>
          {view === "dashboard" && <DashboardView />}
          {view === "customers" && <CustomersView />}
          {view === "calls-today" && <CallsTodayView />}
          {view === "calls-month" && <CallsMonthView />}
          {view === "meetings" && <MeetingsView />}
          {view === "tasks" && <TasksView />}
          {view === "task-assignment" && <TaskAssignmentView />}
          {view === "task-reports" && <TaskReportsView />}
          {view === "calls" && <CallsView />}
          {view === "chat" && <ChatView />}
          {view === "attendance" && <AttendanceView />}
          {view === "mybox" && <MyBoxView />}
          {view === "activities" && <ActivitiesView />}
          {view === "reports" && <ReportsView />}
          {view === "users" && user?.role === "admin" && <UsersView />}
          {view === "settings" && <SettingsView />}
          {view === "rules" && <RulesView />}
          {view === "procurement" && <ProcurementView />}
        </SectionHeader>
      </div>
    </AppShell>
      {/* تسک ۶۱ — موتور CMS زنده: اعمال override ها + حالت ویرایش با کلیک
          (فقط وقتی از استودیو روشن شده باشد؛ برای کاربران عادی هیچ ردی ندارد) */}
      <CmsLiveEngine />
    </>
  );
}

/**
 * تسک ۶۳ — گرم‌نگه‌داشتن سرور (Keep-alive).
 *
 * اصلی‌ترین دلیل کندی سایت این بود: پلن رایگان Render بعد از ~۱۵ دقیقه بی‌کاری
 * خاموش می‌شود و کاربرِ بعدی تا ۴۶ ثانیه منتظر استارت سرد می‌ماند. حالا تا وقتی
 * سایت در یک تب باز است، هر ۴ دقیقه یک ping سبک به /api/health می‌رود؛ یعنی در
 * ساعات کاری سرور همیشه بیدار است و پاسخ‌ها در حد چند صد میلی‌ثانیه‌اند.
 * همچنین با خودِ باز شدن سایت یک ping زده می‌شود تا سرور قبل از ورود کاربر گرم شود.
 */
function useBackendKeepAlive() {
  React.useEffect(() => {
    const url = apiUrl("/api/health");
    const ping = () => {
      try {
        fetch(url, { cache: "no-store" }).catch(() => undefined);
      } catch {
        /* بی‌اهمیت */
      }
    };
    ping();
    const id = window.setInterval(ping, 4 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);
}

/**
 * تسک ۶۰ — مسیر مخفی استودیو: اگر هش آدرس #/studio باشد، به‌جای کل CRM
 * فقط استودیوی محتوا (مخصوص کدنویس، با رمز مستقل) رندر می‌شود؛ در هیچ منویی
 * لینک به آن نیست و هیچ بخش دیگری از برنامه لمس نمی‌شود.
 */
function isStudioRoute(): boolean {
  if (typeof window === "undefined") return false;
  const slug = window.location.hash.replace(/^#\/?/, "").replace(/\/+$/, "");
  return slug === "studio";
}

export default function Home() {
  const [studio, setStudio] = React.useState(false);
  useBackendKeepAlive();
  React.useEffect(() => {
    const sync = () => setStudio(isStudioRoute());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  if (studio) return <StudioView />;

  return (
    <CrmQueryProvider>
      <CrmContent />
    </CrmQueryProvider>
  );
}
