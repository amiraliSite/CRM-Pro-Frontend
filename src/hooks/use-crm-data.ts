"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  UseMutationResult,
  type QueryKey,
} from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { apiUrl } from "@/lib/api-base";
import type {
  Activity,
  AttendanceRow,
  CallLog,
  ChatMessage,
  ChatThread,
  Colleague,
  Customer,
  CustomerDetail,
  Deal,
  Meeting,
  PersonalNote,
  SiteContentEntry,
  Stats,
  Task,
} from "@/lib/crm/types";

/* ─────────────── تسک ۶۵ — به‌روزرسانی خوش‌بینانه (Optimistic) ───────────────
 *
 * گزارش مدیر: بعد از حذف عضو از باشگاه مشتریان باید صفحه را رفرش می‌کرد تا رکورد
 * حذف‌شده از لیست برود، و شمارنده‌ی داشبورد (۶) با صفحه‌ی باشگاه (۵) یکی نبود.
 *
 * ریشه: قبلاً بعد از هر mutation فقط invalidate می‌کردیم و UI به رفت‌وبرگشتِ
 * سرور گره خورده بود — وقتی سرور Render سرد/کند بود یا refetch خطا می‌خورد،
 * رکورد حذف‌شده تا دقایق روی صفحه می‌ماند و شمارنده‌ها هماهنگ نمی‌شدند.
 *
 * راه‌حل: تغییر «همان لحظه» و قبل از پاسخ سرور روی کش React Query اعمال می‌شود
 * (همه‌ی کلیدهای ["customers", ...] و آمار ["stats"]) — بدون هیچ رفرشی؛
 * اگر سرور خطا داد، وضعیت قبلی برمی‌گردد و پیام خطا نمایش داده می‌شود.
 * کش localStorage محلی هم همین وضعیت به‌روز را ذخیره می‌کند (query-provider).
 */

/** همه‌ی کش‌های لیست مشتریان با هر کلیدی (["customers", q, status]) به‌روزرسانی می‌شوند */
function setEveryCustomersCache(
  qc: QueryClient,
  updater: (list: Customer[]) => Customer[]
) {
  qc.setQueriesData<Customer[]>({ queryKey: ["customers"] }, (list) =>
    list ? updater(list) : list
  );
}

/** پیدا کردن یک مشتری از هر کش لیست موجود (برای شناخت وضعیت/منبعش) */
function findCachedCustomer(qc: QueryClient, id: string): Customer | undefined {
  for (const [, list] of qc.getQueriesData<Customer[]>({ queryKey: ["customers"] })) {
    const hit = list?.find((c) => c.id === id);
    if (hit) return hit;
  }
  return undefined;
}

/** کش آمار داشبورد را هم «همان لحظه» با تغییر مشتری هماهنگ می‌کند */
function adjustStatsForCustomer(
  qc: QueryClient,
  action: "delete" | "create" | "update",
  prev?: Customer,
  patch?: Partial<CustomerInput>
) {
  qc.setQueriesData<Stats>({ queryKey: ["stats"] }, (s) => {
    if (!s) return s;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const next: Stats = {
      ...s,
      kpis: { ...s.kpis },
      customersByStatus: s.customersByStatus.map((x) => ({ ...x })),
      customersBySource: s.customersBySource.map((x) => ({ ...x })),
    };
    if (action === "delete") {
      if (!prev) return s;
      next.kpis.totalCustomers = Math.max(0, next.kpis.totalCustomers - 1);
      if (prev.createdAt && new Date(prev.createdAt) >= monthStart) {
        next.kpis.newCustomersThisMonth = Math.max(0, next.kpis.newCustomersThisMonth - 1);
      }
      const st = next.customersByStatus.find((x) => x.key === prev.status);
      if (st) st.count = Math.max(0, st.count - 1);
      const src = next.customersBySource.find((x) => x.source === prev.source);
      if (src) src.count = Math.max(0, src.count - 1);
    } else if (action === "create") {
      next.kpis.totalCustomers += 1;
      next.kpis.newCustomersThisMonth += 1;
      const status = patch?.status || "lead";
      const st = next.customersByStatus.find((x) => x.key === status);
      if (st) st.count += 1;
      const source = patch?.source || "other";
      const src = next.customersBySource.find((x) => x.source === source);
      if (src) src.count += 1;
    } else if (action === "update" && prev && patch) {
      if (patch.status && patch.status !== prev.status) {
        const from = next.customersByStatus.find((x) => x.key === prev.status);
        if (from) from.count = Math.max(0, from.count - 1);
        const to = next.customersByStatus.find((x) => x.key === patch.status);
        if (to) to.count += 1;
      }
    }
    return next;
  });
}

/** بازگردانی وضعیت قبلی کش‌ها در صورت خطای سرور */
type CustomerCacheSnapshot = {
  lists: [QueryKey, Customer[] | undefined][];
  stats: [QueryKey, Stats | undefined][];
};

function rollbackCustomerCaches(qc: QueryClient, snap: CustomerCacheSnapshot) {
  for (const [key, data] of snap.lists) qc.setQueryData(key, data);
  for (const [key, data] of snap.stats) qc.setQueryData(key, data);
}

function snapshotCustomerCaches(qc: QueryClient): CustomerCacheSnapshot {
  return {
    lists: qc.getQueriesData<Customer[]>({ queryKey: ["customers"] }),
    stats: qc.getQueriesData<Stats>({ queryKey: ["stats"] }),
  };
}

/** بعد از هر mutation مشتری — همه‌جای اپ با سرور تازه می‌شود (حتی query های غیرفعال) */
function invalidateAfterCustomerMutation(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["customers"] }, { refetchType: "all" });
  qc.invalidateQueries({ queryKey: ["stats"] }, { refetchType: "all" });
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("crm_token") || "" : "";
  const res = await fetch(apiUrl(url), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (res.status === 401 && typeof window !== "undefined") {
    localStorage.removeItem("crm_token");
    window.dispatchEvent(new CustomEvent("crm-session-expired"));
    throw new Error("نشست شما منقضی شده — دوباره وارد شوید");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || "خطای ناشناخته");
  }
  return data as T;
}

/* ---------------- Customers ---------------- */

export function useCustomers(q?: string, status?: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  const qs = params.toString();
  return useQuery<Customer[]>({
    queryKey: ["customers", q ?? "", status ?? ""],
    queryFn: () => fetchJson(`/api/customers${qs ? `?${qs}` : ""}`),
  });
}

export function useCustomerDetail(id: string | null) {
  return useQuery<CustomerDetail>({
    queryKey: ["customer", id],
    queryFn: () => fetchJson(`/api/customers/${id}`),
    enabled: !!id,
  });
}

export type CustomerInput = {
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  status?: string;
  source?: string;
  address?: string;
  notes?: string;
};

export function useCreateCustomer(): UseMutationResult<
  Customer,
  Error,
  CustomerInput
> {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CustomerInput) =>
      fetchJson<Customer>("/api/customers", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    /* خوش‌بینانه: عضو جدید همان لحظه در همه‌ی لیست‌ها + آمار ظاهر می‌شود */
    onMutate: async (data) => {
      await qc.cancelQueries({ queryKey: ["customers"] });
      const snap = snapshotCustomerCaches(qc);
      const tempId = `temp-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      const iso = new Date().toISOString();
      const temp: Customer = {
        id: tempId,
        memberCode: null,
        name: data.name,
        company: data.company ?? null,
        email: data.email ?? null,
        phone: data.phone ?? null,
        status: (data.status as Customer["status"]) || "lead",
        source: data.source || "other",
        address: data.address ?? null,
        notes: data.notes ?? null,
        createdAt: iso,
        updatedAt: iso,
        deals: [],
        tasks: [],
        activities: [],
        callLogs: [],
      };
      setEveryCustomersCache(qc, (list) => [temp, ...list]);
      adjustStatsForCustomer(qc, "create", undefined, data);
      return { snap, tempId, data };
    },
    onSuccess: (created, _vars, ctx) => {
      /* رکورد موقت با نسخه‌ی واقعی سرور (آیدی/آیدی عضویت واقعی) جایگزین می‌شود */
      if (ctx?.tempId) {
        setEveryCustomersCache(qc, (list) =>
          list.map((c) => (c.id === ctx.tempId ? { ...created } : c))
        );
      }
      toast({ title: "مشتری جدید ثبت شد", description: "مشتری با موفقیت اضافه شد." });
    },
    onError: (e: Error, _vars, ctx) => {
      if (ctx) rollbackCustomerCaches(qc, ctx.snap);
      toast({ title: "خطا", description: e.message, variant: "destructive" });
    },
    onSettled: () => invalidateAfterCustomerMutation(qc),
  });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CustomerInput> }) =>
      fetchJson<Customer>(`/api/customers/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    /* خوش‌بینانه: ویرایش همان لحظه در لیست‌ها + آمار وضعیت‌ها */
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ["customers"] });
      const snap = snapshotCustomerCaches(qc);
      const prev = findCachedCustomer(qc, id);
      setEveryCustomersCache(qc, (list) =>
        list.map((c) =>
          c.id === id
            ? {
                ...c,
                ...data,
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      );
      adjustStatsForCustomer(qc, "update", prev, data);
      return { snap };
    },
    onSuccess: (updated, vars) => {
      setEveryCustomersCache(qc, (list) =>
        list.map((c) => (c.id === vars.id ? { ...c, ...updated } : c))
      );
      qc.invalidateQueries({ queryKey: ["customer", vars.id] });
      toast({ title: "ذخیره شد", description: "اطلاعات مشتری به‌روزرسانی شد." });
    },
    onError: (e: Error, _vars, ctx) => {
      if (ctx) rollbackCustomerCaches(qc, ctx.snap);
      toast({ title: "خطا", description: e.message, variant: "destructive" });
    },
    onSettled: () => invalidateAfterCustomerMutation(qc),
  });
}

export function useDeleteCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson(`/api/customers/${id}`, { method: "DELETE" }),
    /* خوش‌بینانه: عضو «همان لحظه» از همه‌ی لیست‌ها + شمارنده‌ی داشبورد حذف می‌شود —
       بدون هیچ رفرشی؛ اگر سرور خطا داد رکورد برمی‌گردد و خطا نمایش داده می‌شود */
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["customers"] });
      const snap = snapshotCustomerCaches(qc);
      const prev = findCachedCustomer(qc, id);
      setEveryCustomersCache(qc, (list) => list.filter((c) => c.id !== id));
      adjustStatsForCustomer(qc, "delete", prev);
      return { snap };
    },
    onSuccess: () => {
      toast({ title: "حذف شد", description: "مشتری حذف شد." });
    },
    onError: (e: Error, _id, ctx) => {
      if (ctx) rollbackCustomerCaches(qc, ctx.snap);
      toast({ title: "خطا", description: e.message, variant: "destructive" });
    },
    onSettled: () => invalidateAfterCustomerMutation(qc),
  });
}

/* ---------------- Deals ---------------- */

export function useDeals() {
  return useQuery<Deal[]>({
    queryKey: ["deals"],
    queryFn: () => fetchJson("/api/deals"),
  });
}

export type DealInput = {
  title: string;
  value?: number;
  stage?: string;
  probability?: number;
  customerId?: string | null;
  expectedClose?: string | null;
  notes?: string;
};

export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: DealInput) =>
      fetchJson<Deal>("/api/deals", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deals"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({ title: "معامله ثبت شد", description: "معامله جدید اضافه شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useUpdateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DealInput> }) =>
      fetchJson<Deal>(`/api/deals/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deals"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/deals/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deals"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({ title: "حذف شد", description: "معامله حذف شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/* ---------------- Tasks ---------------- */

export function useTasks(status?: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  const qs = params.toString();
  return useQuery<Task[]>({
    queryKey: ["tasks", status ?? ""],
    queryFn: () => fetchJson(`/api/tasks${qs ? `?${qs}` : ""}`),
  });
}

export type TaskInput = {
  title: string;
  description?: string;
  details?: string;
  /** نام و نام خانوادگی شخصِ مرتبط با تسک */
  personName?: string;
  /** سمت آن شخص */
  personPosition?: string;
  priority?: string;
  status?: string;
  dueDate?: string | null;
  customerId?: string | null;
  assigneeId?: string | null;
  durationMinutes?: number | null;
  /** امتیاز مدیر به این تسک — ۱ تا ۱۰؛ null = حذف امتیاز (تسک ۵۸) */
  rating?: number | null;
  /** یادداشت اختیاری مدیریت کنار امتیاز */
  ratingNote?: string | null;
};

/** One row of the تسک‌دهی page (multi-record submission — per-row recipient). */
export type TaskBatchRow = {
  title: string;
  description?: string;
  details?: string;
  /** نام و نام خانوادگی شخصِ مرتبط با تسک */
  personName?: string;
  /** سمت آن شخص */
  personPosition?: string;
  /** خالی = خودکار — سرور همین روز/ساعت/ثانیه‌ی ارسال را ثبت می‌کند */
  dueDate?: string | null;
  durationMinutes?: number | null;
  /** گیرنده‌ی همین ردیف — پیش‌فرض: مسئول IT */
  assigneeId?: string;
};

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: TaskInput) =>
      fetchJson<Task>("/api/tasks", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({ title: "تسک ثبت شد", description: "تسک جدید برای گیرنده ارسال شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/** تسک‌دهی — manager submits several rows at once; each row can have its own recipient. */
export function useCreateTaskBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ items, assigneeId }: { items: TaskBatchRow[]; assigneeId?: string }) =>
      fetchJson<{ batchId: string; count: number; tasks: Task[] }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ items, assigneeId }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({
        title: "تسک‌ها ارسال شد",
        description: `${res.count} تسک برای گیرنده‌ها فرستاده شد.`,
      });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/** IT forwards a task it received (from management) to an employee. */
export function useForwardTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceId, assigneeId }: { sourceId: string; assigneeId: string }) =>
      fetchJson<Task>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ forwardOf: sourceId, assigneeId }),
      }),
    onSuccess: (task) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({
        title: "تسک ارسال شد",
        description: `برای ${task.assignee?.fullName ?? "کارمند"} فرستاده شد.`,
      });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/** ارسال کلِ یک قالب (batch) با یک کلیک برای فرد مورد نظر —
 *  همه‌ی تسک‌های قالب یک‌جا کپی می‌شوند و برای گیرنده یک قالبِ یکپارچه دیده می‌شود. */
export function useForwardTaskBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      sourceBatchId,
      assigneeId,
    }: {
      sourceBatchId: string;
      assigneeId: string;
    }) =>
      fetchJson<{ batchId: string; count: number; tasks: Task[] }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ forwardBatchOf: sourceBatchId, assigneeId }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({
        title: "کل قالب ارسال شد",
        description: `${res.count} تسکِ این قالب یک‌جا برای گیرنده فرستاده شد.`,
      });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/** Active teammates — usable by every role (task pickers, forwarding). */
export function useColleagues() {
  return useQuery<Colleague[]>({
    queryKey: ["colleagues"],
    queryFn: () => fetchJson("/api/colleagues"),
    staleTime: 60_000,
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<TaskInput> }) =>
      fetchJson<Task>(`/api/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/tasks/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({ title: "حذف شد", description: "وظیفه حذف شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/* ---------------- Call log (ثبت تماس) ---------------- */

export function useCallLogs() {
  return useQuery<CallLog[]>({
    queryKey: ["calls"],
    queryFn: () => fetchJson("/api/calls"),
  });
}

export type CallInput = {
  contactName: string;
  phone?: string;
  callDate?: string | null;
  durationMinutes?: number | null;
  result?: string;
  /** کانال ارتباطی — تلفن، تلگرام، ایمیل و... (تسک ۴۲) */
  channel?: string;
  notes?: string;
};

export function useCreateCallLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CallInput) =>
      fetchJson<CallLog>("/api/calls", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["calls"] });
      toast({ title: "تماس ثبت شد", description: "گزارش تماس جدید ذخیره شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteCall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson(`/api/calls?id=${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["calls"] });
      toast({ title: "حذف شد", description: "تماس حذف شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/* ---------------- Meetings (جلسات) ---------------- */

export function useMeetings() {
  return useQuery<Meeting[]>({
    queryKey: ["meetings"],
    queryFn: () => fetchJson("/api/meetings"),
  });
}

export type MeetingInput = {
  subject: string;
  meetingDate: string;
  time?: string;
  quality?: string;
  company?: string;
  customerId?: string | null;
  notes?: string;
};

export function useCreateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: MeetingInput) =>
      fetchJson<Meeting>("/api/meetings", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["meetings"] });
      toast({ title: "جلسه ثبت شد", description: "جلسه‌ی برگزارشده ذخیره شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson(`/api/meetings?id=${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["meetings"] });
      toast({ title: "حذف شد", description: "جلسه حذف شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/* ---------------- Activities ---------------- */

export function useActivities(type?: string) {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  const qs = params.toString();
  return useQuery<Activity[]>({
    queryKey: ["activities", type ?? ""],
    queryFn: () => fetchJson(`/api/activities${qs ? `?${qs}` : ""}`),
  });
}

export type ActivityInput = {
  type?: string;
  title: string;
  description?: string;
  customerId?: string | null;
};

export function useCreateActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ActivityInput) =>
      fetchJson<Activity>("/api/activities", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["activities"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({ title: "فعالیت ثبت شد", description: "فعالیت جدید اضافه شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/* ---------------- Stats ---------------- */

export function useStats() {
  return useQuery<Stats>({
    queryKey: ["stats"],
    queryFn: () => fetchJson("/api/stats"),
  });
}

/* ---------------- Users (admin) ---------------- */

export interface CrmUser {
  id: string;
  username: string;
  fullName: string;
  role: "admin" | "agent";
  color: string;
  active: boolean;
  createdAt: string;
}

export function useUsers() {
  return useQuery<CrmUser[]>({
    queryKey: ["users"],
    queryFn: () => fetchJson("/api/users"),
  });
}

/* ---------------- Attendance (ورود/خروج) ---------------- */

export function useAttendance() {
  return useQuery<AttendanceRow[]>({
    queryKey: ["attendance"],
    queryFn: () => fetchJson("/api/attendance"),
  });
}

/** حذف رکورد حضور و غیاب — فقط مدیریت شرکت و مدیر بخش (تسک ۴۵) */
export function useDeleteAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson(`/api/attendance?id=${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      toast({ title: "حذف شد", description: "رکورد حضور و غیاب حذف شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/* ---------------- Internal chat ---------------- */

export function useChatThreads() {
  return useQuery<ChatThread[]>({
    queryKey: ["chat-threads"],
    queryFn: () => fetchJson("/api/chat"),
    refetchInterval: 4000,
  });
}

export function useChatMessages(withId: string | null) {
  return useQuery<ChatMessage[]>({
    queryKey: ["chat", withId],
    queryFn: () => fetchJson(`/api/chat?with=${withId}`),
    enabled: !!withId,
    refetchInterval: 3000,
  });
}

export function useSendChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ toId, body }: { toId: string; body: string }) =>
      fetchJson<ChatMessage>("/api/chat", {
        method: "POST",
        body: JSON.stringify({ toId, body }),
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["chat", vars.toId] });
      qc.invalidateQueries({ queryKey: ["chat-threads"] });
    },
  });
}

/* ---------------- Personal box (باکس شخصی) ---------------- */

export function useNotes() {
  return useQuery<PersonalNote[]>({
    queryKey: ["notes"],
    queryFn: () => fetchJson("/api/notes"),
  });
}

export type NoteInput = {
  title: string;
  content?: string;
  color?: string;
  pinned?: boolean;
};

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: NoteInput) =>
      fetchJson<PersonalNote>("/api/notes", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notes"] });
      toast({ title: "یادداشت ثبت شد", description: "به باکس شخصی شما اضافه شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useUpdateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<NoteInput> }) =>
      fetchJson<PersonalNote>(`/api/notes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/notes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notes"] });
      toast({ title: "حذف شد", description: "یادداشت از باکس شخصی پاک شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export type NewUserInput = {
  username: string;
  fullName: string;
  password: string;
  role: "admin" | "agent";
};

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: NewUserInput) =>
      fetchJson<CrmUser>("/api/users", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast({ title: "کاربر ساخته شد", description: "کاربر جدید اضافه شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export type UpdateUserInput = {
  fullName?: string;
  role?: "admin" | "agent";
  active?: boolean;
  password?: string;
};

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserInput }) =>
      fetchJson<CrmUser>(`/api/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast({ title: "ذخیره شد", description: "اطلاعات کاربر به‌روزرسانی شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson(`/api/users/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast({ title: "حذف شد", description: "کاربر حذف شد." });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

/* ---------------- Customer Club Excel ---------------- */

export interface ImportResult {
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export function useImportCustomers() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File): Promise<ImportResult> => {
      const form = new FormData();
      form.append("file", file);
      const token =
        typeof window !== "undefined" ? localStorage.getItem("crm_token") || "" : "";
      const res = await fetch(apiUrl("/api/customers/import"), {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (res.status === 401 && typeof window !== "undefined") {
        localStorage.removeItem("crm_token");
        window.dispatchEvent(new CustomEvent("crm-session-expired"));
        throw new Error("نشست شما منقضی شده — دوباره وارد شوید");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || "خطا در ورود اطلاعات");
      }
      return data as ImportResult;
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({
        title: "ورود اکسل انجام شد",
        description: `${result.created} مشتری جدید · ${result.updated} به‌روزرسانی · ${result.skipped} رد صرف‌شده`,
      });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useImportAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File): Promise<ImportResult> => {
      const form = new FormData();
      form.append("file", file);
      const token =
        typeof window !== "undefined" ? localStorage.getItem("crm_token") || "" : "";
      const res = await fetch(apiUrl("/api/attendance/import"), {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (res.status === 401 && typeof window !== "undefined") {
        localStorage.removeItem("crm_token");
        window.dispatchEvent(new CustomEvent("crm-session-expired"));
        throw new Error("نشست شما منقضی شده — دوباره وارد شوید");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || "خطا در ورود اطلاعات");
      }
      return data as ImportResult;
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      toast({
        title: "ورود اکسل انجام شد",
        description: `${result.created} رکورد جدید · ${result.updated} تکمیل خروج · ${result.skipped} رد صرف‌شده`,
      });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export async function downloadCustomersExcel(template: boolean) {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("crm_token") || "" : "";
  const res = await fetch(
    `/api/customers/export${template ? "?template=1" : ""}`,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} }
  );
  if (!res.ok) throw new Error("خطا در دریافت فایل");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = template ? "customer-template.xlsx" : "customers.xlsx";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------------- Site content (تسک ۵۹ — پنل محتوا) ---------------- */

export type SiteContentMap = Record<string, SiteContentEntry>;

export function useSiteContent() {
  return useQuery({
    queryKey: ["site-content"],
    queryFn: () => fetchJson<SiteContentMap>("/api/site-content"),
    staleTime: 30_000,
  });
}

export function useSaveSectionContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      data,
    }: {
      key: string;
      data: { title?: string; body?: string; enabled?: boolean };
    }) =>
      fetchJson<SiteContentEntry>(`/api/site-content/${key}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["site-content"] });
      toast({ title: "ذخیره شد", description: `محتوای بخش به‌روز شد (${vars.key})` });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}

export function useResetSectionContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key }: { key: string }) =>
      fetchJson<{ ok: boolean; key: string }>(`/api/site-content/${key}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["site-content"] });
      toast({ title: "بازنشانی شد", description: "بخش به متن پیش‌فرض برگشت" });
    },
    onError: (e: Error) =>
      toast({ title: "خطا", description: e.message, variant: "destructive" }),
  });
}
