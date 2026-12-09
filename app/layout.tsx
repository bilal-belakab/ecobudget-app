import type { Metadata } from "next";
import {
  Geist_Mono,
  IBM_Plex_Sans_Arabic,
  Inter,
  Manrope,
  Public_Sans,
} from "next/font/google";
import "./globals.css";

import { ThemeProvider } from "@/components/theme-provider";
import { MotionProvider } from "@/components/motion/motion-provider";
import { LanguageProvider } from "@/context/language-context";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "EcoBudget",
  description: "Track expenses, set budgets, and reach your savings goals.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

/**
 * Inline scripts that run before React hydrates.
 * 1) Reads the saved theme from localStorage (or falls back to OS preference)
 *    and applies `dark` to <html> immediately — no flash.
 * 2) Reads the saved language from localStorage (or falls back to browser
 *    language) and sets `lang` and `dir` on <html> immediately — no RTL flash.
 */
const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('theme');
    if (!t) t = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
    if (t === 'dark') document.documentElement.classList.add('dark');
  } catch(e){}
})();
`;

const localeScript = `
(function(){
  try {
    var l = localStorage.getItem('lang');
    if (!l) {
      var nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
      l = (nav === 'fr' || nav === 'ar') ? nav : 'en';
    }
    if (l !== 'en' && l !== 'fr' && l !== 'ar') l = 'en';
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  } catch(e){}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} ${manrope.variable} ${publicSans.variable} ${ibmPlexArabic.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: localeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <LanguageProvider>
          <MotionProvider>
            <ThemeProvider>{children}</ThemeProvider>
          </MotionProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
