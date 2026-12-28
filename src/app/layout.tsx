import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/crm/theme-provider";

/**
 * تسک ۶۴ — سئوی کامل (SEO):
 * - متادیتای کامل: عنوان/توضیح/کلیدواژه/کانونیکال/OG/Twitter/ربات‌ها
 * - OpenGraph و Twitter Card برای اشتراک‌گذاری خوش‌ظاهر در تلگرام/واتساپ
 * - manifest (PWA) + سبیوت‌ها + sitemap.xml + robots.txt در public/
 * - JSON-LD (WebApplication) در بدنه برای گوگل
 * - preconnect به بک‌اند Render برای سرعتِ اولین درخواست API
 * - هر بخش موقع باز شدن، عنوان مرورگر (document.title) همان بخش می‌شود —
 *   تاریخچه/تب‌ها همیشه گویا هستند (در page.tsx).
 */

const SITE_URL = "https://amiralisite.github.io/CRM-Pro-Frontend";
const SITE_NAME = "CRM Pro — هلدینگ مهر";
const SITE_DESC =
  "سیستم مدیریت ارتباط با مشتریان (CRM) حرفه‌ای هلدینگ مهر: باشگاه مشتریان، فروش و معاملات، تسک‌ها و گزارش‌های مدیریتی، تماس‌ها و جلسات، چت و حضور و غیاب — همه در یک پنل سریع و امن. طراحی و توسعه: امیرعلی محمدی.";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0d9488" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "CRM Pro | سامانه مدیریت ارتباط با مشتریان — هلدینگ مهر",
    template: "%s | CRM Pro",
  },
  description: SITE_DESC,
  keywords: [
    "CRM",
    "مدیریت مشتریان",
    "باشگاه مشتریان",
    "مدیریت فروش",
    "هلدینگ مهر",
    "سامانه فروش",
    "تسک مدیریت",
    "امیرعلی محمدی",
    "Amir Ali Mohammadi",
  ],
  authors: [{ name: "امیرعلی محمدی", url: SITE_URL }],
  creator: "امیرعلی محمدی",
  publisher: "هلدینگ مهر",
  applicationName: "CRM Pro",
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "CRM Pro | سامانه مدیریت ارتباط با مشتریان — هلدینگ مهر",
    description: SITE_DESC,
  },
  twitter: {
    card: "summary_large_image",
    title: "CRM Pro | سامانه مدیریت ارتباط با مشتریان",
    description: SITE_DESC,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
    apple: [{ url: "/logo.svg" }],
  },
  manifest: "/manifest.webmanifest",
  category: "business",
  other: {
    // Prevent browser auto-translation (Google Translate) from mutating the DOM
    // and crashing React (insertBefore NotFoundError)
    google: "notranslate",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "CRM Pro",
  alternateName: "سامانه مدیریت ارتباط با مشتریان هلدینگ مهر",
  url: SITE_URL,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "fa-IR",
  description: SITE_DESC,
  offers: { "@type": "Offer", price: "0", priceCurrency: "IRR" },
  author: { "@type": "Person", name: "امیرعلی محمدی", alternateName: "Amir Ali Mohammadi" },
};

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      translate="no"
      className="notranslate"
      suppressHydrationWarning
    >
      <head>
        {/* سرعت: اتصال اولیه به بک‌اند قبل از اولین فراخوانی API (DNS+TLS warm) */}
        {API_ORIGIN && (
          <>
            <link rel="preconnect" href={API_ORIGIN} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={API_ORIGIN} />
          </>
        )}
      </head>
      <body className="antialiased bg-background text-foreground">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
