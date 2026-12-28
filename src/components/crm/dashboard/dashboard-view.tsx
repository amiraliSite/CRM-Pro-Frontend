"use client";

import { useStats } from "@/hooks/use-crm-data";
import { KpiCards, OverdueHint } from "@/components/crm/dashboard/kpi-cards";
import { RevenueChart } from "@/components/crm/dashboard/revenue-chart";
import { PipelineFunnel } from "@/components/crm/dashboard/pipeline-funnel";
import { TopDeals } from "@/components/crm/dashboard/top-deals";
import { RecentFeed } from "@/components/crm/dashboard/recent-feed";
import { StatusDonut } from "@/components/crm/dashboard/status-donut";
import { UpcomingTasks } from "@/components/crm/dashboard/upcoming-tasks";
import { PrintButton } from "@/components/crm/shared/print-button";
import { formatShortToman, toFaDigits } from "@/lib/crm/utils";

export function DashboardView() {
  const { data: stats, isLoading } = useStats();

  /* تسک ۶۵ — چاپ رسمی گزارش مدیریتی داشبورد (A4 فارسی) */
  const handlePrint = () => {
    if (!stats) return null;
    const k = stats.kpis;
    return {
      title: "گزارش مدیریتی داشبورد",
      subtitle: `کل مشتریان: ${toFaDigits(k.totalCustomers)} • معاملات در جریان: ${toFaDigits(k.openDealsCount)} • نرخ برد: ${toFaDigits(k.winRate)}٪`,
      sections: [
        {
          heading: "شاخص‌های کلیدی",
          columns: [{ header: "شاخص", width: "50%" }, { header: "مقدار", width: "50%" }],
          rows: [
            ["کل مشتریان", `${toFaDigits(k.totalCustomers)} نفر`],
            ["مشتریان جدید این ماه", `${toFaDigits(k.newCustomersThisMonth)} نفر`],
            ["ارزش پایپ‌لاین فعال", formatShortToman(k.openPipelineValue)],
            ["تعداد معاملات در جریان", `${toFaDigits(k.openDealsCount)} معامله`],
            ["فروش موفق (برنده‌شده)", formatShortToman(k.wonValue)],
            ["نرخ برد", `${toFaDigits(k.winRate)}٪`],
            ["وظایف باز", `${toFaDigits(k.openTasksCount)} وظیفه`],
            ["وظایف عقب‌افتاده", `${toFaDigits(k.overdueTasks)} وظیفه`],
          ],
        },
        {
          heading: "مشتریان به تفکیک وضعیت",
          columns: [{ header: "وضعیت", width: "50%" }, { header: "تعداد", width: "50%" }],
          rows: stats.customersByStatus.map((s) => [s.label, toFaDigits(s.count)]),
        },
        {
          heading: "فانل معاملات",
          columns: [
            { header: "مرحله", width: "34%" },
            { header: "تعداد", width: "22%" },
            { header: "ارزش", width: "44%" },
          ],
          rows: stats.pipeline.map((p) => [
            p.label,
            toFaDigits(p.count),
            formatShortToman(p.value),
          ]),
        },
      ],
      signatures: ["امضای مدیریت شرکت", "مهر شرکت"],
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">سلام! 👋 خوش برگشتی</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            خلاصه وضعیت فروش و مشتریان شرکت در یک نگاه
          </p>
        </div>
        <PrintButton buildSheet={handlePrint} disabled={!stats} label="چاپ گزارش" />
      </div>

      <KpiCards stats={stats} loading={isLoading} />
      <OverdueHint stats={stats} />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <RevenueChart data={stats?.monthlyRevenue} loading={isLoading} />
          <div className="grid gap-4 md:grid-cols-2">
            <TopDeals deals={stats?.topOpportunities} loading={isLoading} />
            <UpcomingTasks tasks={stats?.upcomingTasks} loading={isLoading} />
          </div>
        </div>
        <div className="space-y-4">
          <PipelineFunnel pipeline={stats?.pipeline} loading={isLoading} />
          <StatusDonut data={stats?.customersByStatus} loading={isLoading} />
          <RecentFeed activities={stats?.recentActivities} loading={isLoading} />
        </div>
      </div>
    </div>
  );
}
