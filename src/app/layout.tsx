import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { LocaleProvider } from "@/i18n/locale-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "SANDI | سندي — إدارة أعمالك بوضوح",
  description: "مساحة عمل مكتبية تجريبية لإدارة المنشآت والفوترة الإلكترونية.",
  applicationName: "SANDI"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <LocaleProvider>
          <AppShell>{children}</AppShell>
        </LocaleProvider>
      </body>
    </html>
  );
}
