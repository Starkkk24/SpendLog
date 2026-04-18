import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SpendLog",
  description: "Personal finance tracker with lend/borrow",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0a0a0a] text-[#ededed]">
        {children}
      </body>
    </html>
  );
}
