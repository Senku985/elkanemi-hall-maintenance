import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";

import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});
const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600"],
});

export const metadata: Metadata = {
  title: { default: "Elkanemi Hall Maintenance", template: "%s | Elkanemi Hall Maintenance" },
  description: "Report a problem in your room or hall and follow it until it is fixed.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable} antialiased`}>
      <body className="min-h-dvh font-sans">
        <SiteHeader />
        <main className="mx-auto w-full max-w-2xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
