import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QR Attendance SaaS | Multi-Tenant Portal",
  description: "Enterprise QR Code Attendance & Access Verification System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
