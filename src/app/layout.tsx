import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import SocialSidebar from "@/components/shared/SocialSidebar";
import { Analytics } from "@vercel/analytics/react";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Steam Energy Challenge",
  description: "Official Steam Energy Quiz & Spin Game",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${montserrat.variable} antialiased font-sans`}>
        <SocialSidebar />
        {children}
        <Analytics />
      </body>
    </html>
  );
}