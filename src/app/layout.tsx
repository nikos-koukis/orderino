import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Condensed } from "next/font/google";
import type { ReactNode } from "react";
import { el } from "@/i18n/el";
import "./globals.css";

const sofia = Sofia_Sans({ subsets: ["greek", "latin"], variable: "--font-sofia" });
const sofiaCondensed = Sofia_Sans_Condensed({ subsets: ["greek", "latin"], variable: "--font-sofia-condensed" });

export const metadata: Metadata = {
  title: { default: el.common.appName, template: `%s | ${el.common.appName}` },
  description: el.common.appDescription,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="el" className={`${sofia.variable} ${sofiaCondensed.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
