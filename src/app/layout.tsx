import type { Metadata } from "next";
import "@shared/zod/zod-error-map";
import "./globals.css";

export const metadata: Metadata = {
  title: "Foodobox",
  description: "Foodobox web application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
