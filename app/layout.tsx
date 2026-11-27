import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { headers } from "next/headers";
import { ThemeProvider } from "@/components/shell/theme-provider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TensiKami",
  other: { "text-scale": "scale" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Nonce dari proxy.ts (T1.4); sebelum itu kosong.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="id" className={plusJakarta.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider nonce={nonce}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
