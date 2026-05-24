import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taskly",
  description: "A clean task management app with Next.js and MySQL"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
