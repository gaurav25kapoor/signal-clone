import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "../components/providers";

export const metadata: Metadata = {
  title: "Signal Messenger",
  description: "A private, secure messaging platform - Signal Desktop Clone.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-white text-black dark:bg-[#121212] dark:text-[#f5f5f5] antialiased select-none">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
