import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { OscarProvider } from "@/lib/context";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Oscar Tracker",
  description: "Track Oscar nominations and predictions with your partner",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <OscarProvider>
          {children}
        </OscarProvider>
      </body>
    </html>
  );
}
