import type { Metadata } from "next";
import { Geist, Geist_Mono, IBM_Plex_Mono, Tomorrow } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { TopBar } from "@/components/top-bar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const displayFont = IBM_Plex_Mono({
  variable: "--font-campus-display",
  subsets: ["latin"],
  weight: "700",
});

const labelFont = Tomorrow({
  variable: "--font-campus-label",
  subsets: ["latin"],
  weight: "600",
});

export const metadata: Metadata = {
  title: "Campus Clash",
  description: "Campus Clash",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${displayFont.variable} ${labelFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>
          <TopBar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
