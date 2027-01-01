import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SettledBy — Splitwise Settlement Brief",
  description:
    "AI-native settlement brief for Friends & Trip Crews on Splitwise.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
