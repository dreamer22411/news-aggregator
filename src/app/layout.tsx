import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tin Tức Tổng Hợp - Vietnamese News Aggregator",
  description:
    "Tổng hợp tin tức từ các báo lớn: VnExpress, Dân Trí, Thanh Niên, Tuổi Trẻ, VietnamNet",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50">{children}</body>
    </html>
  );
}
