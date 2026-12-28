/**
 * تسک ۶۱ — موتور CMS زنده: آدرس‌دهی پایدار متن‌ها و اعمال تغییرات.
 *
 * ایده: هر گره‌ی متنی داخل `[data-cms-root="view"]` یک «آدرس» دارد:
 *   مسیر از ریشه تا والد متن + ایندکس گره‌ی متنی، مثل
 *   `DIV.header>H2.title@0:0`
 * تغییرات (addr → متن جدید) سمت سرور ذخیره می‌شوند و این موتور بعد از
 * هر رندر همان‌ها را روی DOM اعمال می‌کند — بدون دست زدن به کد هیچ بخشی.
 *
 * گارد اطمینان: هر override «متن اصلی» (orig) را هم دارد؛ اگر متن فعلی DOM
 * نه orig باشد نه خود override (یعنی کد/داده عوض شده و آدرس دیگر همان
 * متن نیست)، اعمال رد می‌شود تا هیچ‌وقت متن اشتباهی جایگزین نشود.
 */

export type OverrideEntry = { text: string; orig: string; dyn?: boolean };
export type OverrideMap = Record<string, Record<string, OverrideEntry>>;

const SKIP_SELECTOR =
  "script,style,noscript,template,[data-cms-skip],[data-testid^='section-note-']";

/** آیا این گره متنی داخل ریشه‌ی CMS است و نباید نادیده گرفته شود؟ */
function skipText(el: Element): boolean {
  return !!el.closest(SKIP_SELECTOR);
}

/** امضای یک المنت در همان سطح: TAG.klass */
function seg(el: Element): string {
  const cls = (el.className && typeof el.className === "string"
    ? el.className.trim().split(/\s+/)[0]
    : "") || "";
  return `${el.tagName}${cls ? "." + cls : ""}`;
}

/** ایندکس المنت بین خواهربرادرهای هم‌امضا (هم‌تگ و هم‌کلاس اول) */
function signatureIndex(el: Element): number {
  const tag = el.tagName;
  const cls = seg(el);
  let i = 0;
  for (const sib of Array.from(el.parentElement?.children || [])) {
    if (sib === el) return i;
    if (seg(sib) === cls && sib.tagName === tag) i++;
  }
  return i;
}

/**
 * ساخت آدرس پایدار یک گره‌ی متنی نسبت به ریشه‌ی CMS.
 * خروجی: `SEG@i>SEG@i:idxText` — اگر ریشه پیدا نشود null.
 */
export function textAddr(root: Element, node: Node): string | null {
  if (node.nodeType !== Node.TEXT_NODE) return null;
  const parts: string[] = [];
  // ایندکس گره‌ی متنی بین گره‌های متنیِ هم‌والد
  let textIdx = 0;
  const parent = node.parentElement;
  if (!parent) return null;
  for (const sib of Array.from(parent.childNodes)) {
    if (sib === node) break;
    if (sib.nodeType === Node.TEXT_NODE) textIdx++;
  }
  let el: Element | null = parent;
  while (el && el !== root) {
    parts.unshift(`${seg(el)}@${signatureIndex(el)}`);
    el = el.parentElement;
  }
  if (!el || parts.length === 0) return null; // بیرون ریشه بود
  return `${parts.join(">")}:${textIdx}`;
}

export type Applied = { addr: string; node: Text; entry: OverrideEntry };

/**
 * اعمال همه‌ی override های یک view روی ریشه‌اش.
 * فایل «در انتظار» (pending) اولویت دارد: null یعنی بازگردانی به orig/پیش‌فرض.
 * خروجی: نقشه‌ی addr → گره‌ی متنِ فعلاً قابل‌ویرایش (برای ویرایش زنده).
 */
export function applyOverrides(
  root: Element,
  entries: Record<string, OverrideEntry>,
  pending: Record<string, OverrideEntry | null> = {}
): Map<string, Applied> {
  const editable = new Map<string, Applied>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const seen = new Set<string>(); // آدرس‌های تکراری — اولین گره برنده است
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    const parent = node.parentElement;
    if (!parent || skipText(parent)) continue;
    const raw = node.nodeValue || "";
    if (!raw.trim()) continue;
    const addr = textAddr(root, node);
    if (!addr || seen.has(addr)) continue;

    const pend = pending[addr];
    const entry = pend !== undefined ? pend : entries[addr];
    if (entry === null) {
      // بازگردانی: اگر همین override روی DOM هست، متن اصلی را برگردان
      const saved = entries[addr];
      if (saved && raw.trim() === saved.text) node.nodeValue = saved.orig || raw;
      continue;
    }
    if (!entry) continue;
    const cur = raw.trim();
    // گارد اطمینان (تسک ۶۴): برای متن‌های «داینامیک» (dyn=true — درصدها،
    // شمارنده‌ها، تاریخ‌ها) گارد اعمال نمی‌شود؛ وگرنه با هر تغییر داده، تغییرِ
    // کدنویس روی صفحه «برمی‌گشت». برای متن‌های ثابت گارد سرِ جایش است تا اگر
    // کد عوض شد، متن اشتباهی جایگزین نشود.
    if (!entry.dyn && entry.orig && cur !== entry.orig && cur !== entry.text) continue;
    if (raw !== entry.text) node.nodeValue = entry.text;
    seen.add(addr);
    editable.set(addr, { addr, node, entry });
  }
  return editable;
}

/** ریشه‌ی CMS یک view — اگر صفحه هنوز رندر نشده null */
export function cmsRoot(view: string): Element | null {
  return document.querySelector(`[data-cms-root="${view}"]`);
}

/**
 * تسک ۶۲ — برداشت کامل موجودی متن‌های یک ریشه (برای فهرست «عناصر صفحه»
 * در استودیو). ترتیب خروجی همان ترتیب بالابه‌پایین صفحه است و آدرس‌ها
 * با همان الگوریتمی ساخته می‌شوند که موتور اعمال استفاده می‌کند.
 */
export function collectTexts(root: Element): { addr: string; text: string }[] {
  const out: { addr: string; text: string }[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  const seen = new Set<string>();
  for (const node of nodes) {
    const parent = node.parentElement;
    if (!parent || skipText(parent)) continue;
    const raw = node.nodeValue || "";
    if (!raw.trim()) continue;
    const addr = textAddr(root, node);
    if (!addr || seen.has(addr)) continue;
    seen.add(addr);
    out.push({ addr, text: raw.trim() });
  }
  return out;
}
