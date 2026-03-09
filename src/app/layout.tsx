import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TuneCatch - ค้นหาเพลงด้วยเสียง",
  description: "แอปจดจำเพลงคล้าย Shazam - บันทึกเสียงเพื่อค้นหาชื่อเพลงและศิลปิน",
  keywords: ["music recognition", "tune catch", "shazam clone", "audio fingerprint", "ค้นหาเพลง"],
  authors: [{ name: "TuneCatch Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "TuneCatch - ค้นหาเพลงด้วยเสียง",
    description: "แอปจดจำเพลงคล้าย Shazam - บันทึกเสียงเพื่อค้นหาชื่อเพลงและศิลปิน",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
