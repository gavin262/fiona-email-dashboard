import type { Metadata } from "next";
import { Noto_Sans_SC } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const noto = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto",
});

export const metadata: Metadata = {
  title: "Syrebo 海外客户销售跟进",
  description: "上海司羿智能海外客户销售跟进管理网站",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`${noto.variable} antialiased`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
