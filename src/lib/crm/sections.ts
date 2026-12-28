/**
 * تسک ۵۹ — ریجستری بخش‌های CRM برای پنل محتوای سفارشی.
 *
 * هر بخش (view) یک کلید دارد؛ کدنویس از «استودیوی محتوا» (#/studio — تسک ۶۰) می‌تواند برای هر کلید
 * عنوان سفارشی + متن سفارشی تعیین کند. خالی/ناموجود بودن یعنی همان پیش‌فرضِ
 * کد — پس هیچ بخشی بدون محتوا نمی‌ماند و چیزی هم نمی‌شکند.
 *
 * کلیدها باید با CrmView در src/lib/crm/store.ts هم‌خوان باشند.
 */

export type SectionMeta = {
  key: string;
  /** نام بخش برای نمایش در پنل */
  fa: string;
  /** عنوان پیش‌فرض همان بخش (وقتی عنوان سفارشی خالی است) */
  defaultTitle: string;
  /** یک خط توضیح در پنل: این متن کجا نمایش داده می‌شود */
  hint: string;
};

export const SECTIONS: SectionMeta[] = [
  { key: "dashboard", fa: "داشبورد", defaultTitle: "داشبورد", hint: "اولین صفحه بعد از ورود" },
  { key: "customers", fa: "باشگاه مشتریان", defaultTitle: "باشگاه مشتریان", hint: "لیست مشتریان و پروفایل‌ها" },
  { key: "activities", fa: "فعالیت‌ها", defaultTitle: "فعالیت‌ها", hint: "تمام فعالیت‌های ثبت‌شده" },
  { key: "calls-today", fa: "تماس‌های روز", defaultTitle: "تماس‌های امروز", hint: "تماس‌های امروز مدیران" },
  { key: "calls-month", fa: "تماس‌های ماه", defaultTitle: "تماس‌های این ماه", hint: "تماس‌های ماه جاری" },
  { key: "calls", fa: "ثبت تماس", defaultTitle: "ثبت تماس", hint: "فرم ثبت تماس تلفنی" },
  { key: "meetings", fa: "جلسات", defaultTitle: "جلسات", hint: "جلسات با مشتریان" },
  { key: "tasks", fa: "تسک‌ها", defaultTitle: "تسک‌ها", hint: "تابلوی تسک‌های هر همکار" },
  { key: "task-assignment", fa: "تسک‌دهی", defaultTitle: "تسک‌دهی", hint: "ثبت و توزیع تسک برای مدیران" },
  { key: "task-reports", fa: "گزارش تسک‌ها", defaultTitle: "گزارش تسک‌ها", hint: "گزارش پیشرفت + امتیازدهی مدیر" },
  { key: "chat", fa: "چت کارمندان", defaultTitle: "چت", hint: "پیام‌رسان داخلی تیم" },
  { key: "attendance", fa: "حضور و غیاب", defaultTitle: "حضور و غیاب", hint: "ورود/خروج و گزارش حضور" },
  { key: "mybox", fa: "باکس شخصی", defaultTitle: "باکس شخصی من", hint: "یادداشت‌های شخصی هر کارمند" },
  { key: "reports", fa: "گزارش‌ها", defaultTitle: "گزارش‌ها", hint: "گزارش‌های مدیریتی و فروش" },
  { key: "users", fa: "ویرایش کاربران", defaultTitle: "ویرایش کاربران", hint: "مدیریت کاربران سیستم" },
  { key: "procurement", fa: "کارتابل تامین اجناس", defaultTitle: "کارتابل تامین اجناس", hint: "درخواست‌های خرید و تامین" },
  { key: "settings", fa: "تنظیمات", defaultTitle: "تنظیمات", hint: "تنظیمات شخصی و ظاهر" },
  { key: "rules", fa: "قوانین و مقررات", defaultTitle: "قوانین و مقررات", hint: "متن قوانین شرکت برای همه — مثل بقیه بخش‌ها از همین‌جا ویرایش می‌شود" },
];

export const SECTION_KEYS = SECTIONS.map((s) => s.key);

export function isSectionKey(key: unknown): key is string {
  return typeof key === "string" && SECTION_KEYS.includes(key);
}

export function sectionMeta(key: string): SectionMeta | undefined {
  return SECTIONS.find((s) => s.key === key);
}