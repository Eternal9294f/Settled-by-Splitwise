import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SettledBy — AI Discovery Engine",
  description:
    "Prompted LLM discovery engine analyzing Splitwise user feedback with survivorship bias correction.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#F8FAFC] text-[#0F172A]">{children}</body>
    </html>
  );
}
