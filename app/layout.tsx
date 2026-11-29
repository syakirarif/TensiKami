import type { Metadata, Viewport } from "next";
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
  // iOS reads these, not the manifest, for Add to Home Screen (PRD §13 US9).
  appleWebApp: { capable: true, title: "TensiKami" },
  icons: { apple: "/icons/icon-192.png" },
};

// cover: lets the bottom nav pad itself with env(safe-area-inset-bottom) on notched phones.
export const viewport: Viewport = { viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Per-request nonce from proxy.ts (D25).
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="id" className={plusJakarta.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider nonce={nonce}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
